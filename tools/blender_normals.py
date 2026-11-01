"""GLB-to-Blender normal correspondence independent of vertex/face array order.

Match oriented triangles by position AND UV seam identity. Never use normals
themselves to pick a match. No source topology or tolerance is changed here.
"""
from collections import defaultdict
import math
import struct
import hashlib
import json

VECTOR_TOLERANCE = 1e-3


def convert(v):
    return (v[0], -v[2], v[1])


def corner_key(position, uv=None):
    return (tuple(round(float(x), 6) for x in position), None if uv is None else tuple(round(float(x), 6) for x in uv))


def canonical(corners):
    return min(tuple(corners[i:] + corners[:i]) for i in range(3))


def match_corners(source_positions, source_indices, source_uvs, imported_triangles):
    """Return imported loop -> source vertex, with no array-order assumption.

    imported triangles: [(loop_index, position, uv_or_None), ...]. Degenerate
    positions are disambiguated by source UVs. Ambiguities are explicit failures.
    """
    source = defaultdict(list)
    for start in range(0, len(source_indices), 3):
        indices = source_indices[start:start + 3]
        keys = [corner_key(convert(source_positions[i]), None if source_uvs is None else
            (source_uvs[i][0], struct.unpack('<f', struct.pack('<f', 1 - source_uvs[i][1]))[0])) for i in indices]
        source[canonical(keys)].append((indices, keys))
    mapping = {}
    duplicate_equivalent_faces = 0
    for triangle in imported_triangles:
        keys = [corner_key(position, uv) for _, position, uv in triangle]
        key = canonical(keys)
        assert source.get(key), 'Unmatched triangle position/UV/winding'
        candidates = source[key]
        choices = []
        for candidate, candidate_keys in candidates:
            for shift in range(3):
                if all(keys[k] == candidate_keys[(k + shift) % 3] for k in range(3)):
                    choices.append(tuple(candidate[(k + shift) % 3] for k in range(3)))
        assert choices and len(set(choices)) == 1, 'Ambiguous face/corner correspondence; distinct source vertices share the same position/UV signature'
        matched = choices[0]
        if len(candidates) > 1:
            duplicate_equivalent_faces += 1
        chosen = next(i for i, (indices, _) in enumerate(candidates) if set(indices) == set(matched))
        candidates.pop(chosen)
        for corner, source_index in zip(triangle, matched):
            loop_index = corner[0]
            assert loop_index not in mapping, 'Loop appears in more than one triangle'
            mapping[loop_index] = source_index
    assert not any(source.values()), 'Missing imported source triangles'
    return mapping, {'method': 'oriented triangle + corner position + UV; normals excluded from matching',
        'loops': len(mapping), 'duplicateEquivalentFaces': duplicate_equivalent_faces}


def vector_length(v):
    return math.sqrt(sum(float(x) ** 2 for x in v))


def angle_degrees(actual, expected):
    la, le = vector_length(actual), vector_length(expected)
    if la < 1e-6 or le < 1e-6:
        return None  # Direction is undefined for nearly-zero vectors.
    cosine = sum(a * b for a, b in zip(actual, expected)) / (la * le)
    return math.degrees(math.acos(max(-1, min(1, cosine))))


def distribution(values):
    values = sorted(v for v in values if v is not None)
    if not values:
        return {'count': 0}
    def percentile(q):
        return values[round((len(values) - 1) * q)]
    return {'count': len(values), 'min': values[0], 'median': percentile(.5), 'p95': percentile(.95),
        'p99': percentile(.99), 'max': values[-1],
        'histogramDegrees': {label: sum(lo <= v < hi for v in values) for label, lo, hi in
            [('0-.01', 0, .01), ('.01-.0573', .01, .0573), ('.0573-.1', .0573, .1), ('.1-1', .1, 1), ('1-10', 1, 10), ('10-180', 10, 181)]}}


def source_corner_normals(mesh, primitive, accessor):
    positions = accessor(primitive['attributes']['POSITION'])
    normals = accessor(primitive['attributes']['NORMAL'])
    uvs = accessor(primitive['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in primitive['attributes'] else None
    indices = [i[0] for i in accessor(primitive['indices'])] if 'indices' in primitive else list(range(len(positions)))
    assert all(len(p.loop_indices) == 3 for p in mesh.polygons), 'Only original triangle topology is supported'
    assert not uvs or mesh.uv_layers.active is not None, 'Imported UV identity missing'
    triangles = [[(i, tuple(mesh.vertices[mesh.loops[i].vertex_index].co),
        tuple(mesh.uv_layers.active.data[i].uv) if uvs else None) for i in p.loop_indices] for p in mesh.polygons]
    mapping, proof = match_corners(positions, indices, uvs, triangles)
    assert len(mapping) == len(mesh.loops)
    expected = [convert(normals[mapping[i]]) for i in range(len(mesh.loops))]
    return expected, mapping, proof


def normal_metrics(mesh, expected):
    lengths, angles, errors = [], [], []
    failures, face_angles = [], {'degenerate': [], 'nondegenerate': []}
    face_for_loop = {i: p for p in mesh.polygons for i in p.loop_indices}
    for i, source in enumerate(expected):
        actual = tuple(mesh.corner_normals[i].vector)
        assert all(math.isfinite(v) for v in actual + tuple(source)), 'Non-finite normal'
        length = vector_length(actual)
        delta = vector_length(tuple(a - b for a, b in zip(actual, source)))
        angle = angle_degrees(actual, source)
        polygon = face_for_loop[i]
        a, b, c = [mesh.vertices[v].co for v in polygon.vertices]
        degenerate = (b - a).cross(c - a).length_squared < 1e-20
        lengths.append(length); angles.append(angle); errors.append(delta)
        face_angles['degenerate' if degenerate else 'nondegenerate'].append(angle)
        if abs(length - 1) >= VECTOR_TOLERANCE or delta > VECTOR_TOLERANCE:
            failures.append({'loop': i, 'vertex': mesh.loops[i].vertex_index, 'polygon': polygon.index,
                'position': list(mesh.vertices[mesh.loops[i].vertex_index].co), 'actual': actual, 'expected': source,
                'length': length, 'vectorError': delta, 'angleDegrees': angle, 'degenerateFace': degenerate})
    return {'corners': len(expected), 'mismatches': sum(e > VECTOR_TOLERANCE for e in errors),
        'nonUnit': sum(abs(n - 1) >= VECTOR_TOLERANCE for n in lengths),
        'nonUnitOnNondegenerateFaces': sum(abs(f['length'] - 1) >= VECTOR_TOLERANCE and not f['degenerateFace'] for f in failures),
        'maxVectorError': max(errors), 'lengthMin': min(lengths), 'lengthMax': max(lengths),
        'angularDegrees': distribution(angles), 'undefinedAngles': sum(a is None for a in angles),
        'degenerateFaceAngles': distribution(face_angles['degenerate']),
        'nondegenerateFaceAngles': distribution(face_angles['nondegenerate']),
        'failures': failures, 'status': 'failed' if failures else 'passed', 'vectorTolerance': VECTOR_TOLERANCE}


def use_source_free_normals(mesh, expected):
    """Versioned representation correction, never a normal recalculation.

    Replaces only Blender's INT16_2D fan-space encoding with Blender 4.5's
    supported FLOAT_VECTOR corner storage, retaining the GLB's linear vectors.
    Caller must retain the baseline and label the derivative separately.
    """
    assert len(expected) == len(mesh.loops)
    assert all(abs(vector_length(n) - 1) < VECTOR_TOLERANCE for n in expected), 'Invalid GLB source normal'
    old = mesh.attributes.get('custom_normal')
    old_kind = old.data_type if old else None
    assert old_kind == 'INT16_2D', f'Unexpected original normal encoding: {old_kind}'
    before = geometry_signature(mesh)
    mesh.attributes.remove(old)
    attribute = mesh.attributes.new('custom_normal', 'FLOAT_VECTOR', 'CORNER')
    attribute.data.foreach_set('vector', [v for n in expected for v in n])
    mesh.update()
    assert geometry_signature(mesh) == before, 'Normal storage correction changed topology/UVs/sharpness/material indices'
    actual = [tuple(n.vector) for n in mesh.corner_normals]
    assert_normal_vectors(actual, expected)
    mesh['aerolens.normalStorageRevision'] = 'source-free-v1'
    mesh['aerolens.normalStorageNote'] = 'Exact GLB corner normals, mapped by oriented triangle position/UV; no topology or smooth/sharp flags changed'
    return {'revision': 'source-free-v1', 'from': old_kind, 'to': 'FLOAT_VECTOR', 'domain': 'CORNER', 'corners': len(expected),
        'geometryUvSharpnessSha256BeforeAndAfter': before}


def geometry_signature(mesh):
    value = {'positions': [tuple(v.co) for v in mesh.vertices],
        'faces': [(tuple(p.vertices), p.use_smooth, p.material_index) for p in mesh.polygons],
        'edges': [(tuple(e.vertices), e.use_edge_sharp) for e in mesh.edges],
        'uvLayers': [[tuple(u.uv) for u in layer.data] for layer in mesh.uv_layers]}
    return hashlib.sha256(json.dumps(value, separators=(',', ':')).encode()).hexdigest()


def assert_normal_vectors(actual, expected):
    assert len(actual) == len(expected), 'Corner normal count changed'
    max_error = 0.0
    for a, e in zip(actual, expected):
        assert all(math.isfinite(v) for v in tuple(a) + tuple(e)), 'Non-finite normal'
        assert abs(vector_length(a) - 1) < VECTOR_TOLERANCE, 'Non-unit imported normal'
        error = vector_length(tuple(x - y for x, y in zip(a, e)))
        assert error <= VECTOR_TOLERANCE, f'Corner normal differs from source: {error}'
        max_error = max(error, max_error)
    return max_error
