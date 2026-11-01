"""Run only in a fresh background Blender process. See docs/BLENDER_VALIDATION.md.

No master is written unless the import, regrouping and movement assertions pass.
The resulting CANDIDATE master still requires human visual approval.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import struct
import sys
import traceback

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_emission import compare_constant_emission, compare_manifest_emission, gltf_constant_emission
from blender_normals import source_corner_normals, normal_metrics, use_source_free_normals


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'assets/blender/turbofan-validation')
    parser.add_argument('--render', action='store_true', help='Render three evidence views with Cycles CPU')
    parser.add_argument('--normal-storage', choices=['imported', 'source-free-v1'], default='imported',
        help='Keep strict original import, or apply the documented versioned GLB-normal storage correction to failing meshes')
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    return parser.parse_args(argv)


def glb_accessors(raw):
    magic, version, size, json_size, chunk_type = struct.unpack_from('<5I', raw)
    assert (magic, version, size, chunk_type) == (0x46546C67, 2, len(raw), 0x4E4F534A)
    document = json.loads(raw[20:20 + json_size])
    start = 20 + json_size + 8
    assert struct.unpack_from('<I', raw, start - 4)[0] == 0x004E4942

    def accessor(index):
        a = document['accessors'][index]
        b = document['bufferViews'][a['bufferView']]
        assert not a.get('sparse') and not a.get('normalized') and b['buffer'] == 0
        width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        code = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}[a['componentType']]
        fmt = '<' + code * width
        stride = b.get('byteStride', struct.calcsize(fmt))
        offset = start + b.get('byteOffset', 0) + a.get('byteOffset', 0)
        return [struct.unpack_from(fmt, raw, offset + i * stride) for i in range(a['count'])]
    return document, accessor


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def run(args, report):
    import bpy
    from mathutils import Matrix, Vector

    assert bpy.app.background, 'Use a new --background --factory-startup process, not a working UI scene'
    assert not bpy.data.filepath, 'Do not run against an existing .blend'
    assert bpy.app.version[:2] == (4, 5), 'Prepared for Blender 4.5 LTS; review API/conversion before using another series'
    report['blenderVersion'] = bpy.app.version_string
    report['blenderExecutable'] = bpy.app.binary_path
    glb = ROOT / 'assets/generated/turbofan/turbofan.glb'
    manifest_path = glb.with_name('turbofan.components.json')
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    raw = glb.read_bytes()
    assert len(raw) == manifest['artifact']['bytes'] and sha(glb) == manifest['artifact']['sha256']
    document, accessor = glb_accessors(raw)
    assert not document.get('animations'), 'Animated defaults are outside this static import audit'
    report['artifact'] = manifest['artifact']
    report['manifestSha256'] = sha(manifest_path)
    report['coordinates'] = {
        'source': 'right-handed Y up, +X exhaust, -X inlet, provisional meters',
        'blender': 'right-handed Z up, +X exhaust, -X inlet, provisional meters',
        'conversion': 'C = Rx(+90 degrees): (x,y,z) -> (x,-z,y); W_blender=C*W_gltf*C^-1',
        'scaleApplied': 1.0,
    }
    # Exact axis conversion avoids trigonometric residuals and double conversion.
    C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    Ci = C.inverted()

    def matrix(values):
        return Matrix(tuple(tuple(values[c * 4 + r] for c in range(4)) for r in range(4)))

    def flat(m):
        return [m[r][c] for c in range(4) for r in range(4)]

    def error(a, b):
        return max(abs(a[r][c] - b[r][c]) for r in range(4) for c in range(4))

    def same(actual, expected, label):
        value = error(actual, expected)
        assert value <= manifest['tolerances']['matrix'], f'{label}: matrix error {value}'
        return value

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    result = bpy.ops.import_scene.gltf(filepath=str(glb), merge_vertices=False, import_shading='NORMALS',
        import_merge_material_slots=False)
    assert 'FINISHED' in result
    bpy.context.view_layer.update()
    imported = list(scene.objects)
    by_id = {}
    for obj in imported:
        stable_id = obj.get('stableId')
        assert stable_id, f'Importer lost identity: {obj.name}'
        assert stable_id not in by_id, f'Duplicate imported identity: {stable_id}'
        by_id[stable_id] = obj
    expected_ids = {n['id'] for n in manifest['nodes']}
    assert set(by_id) == expected_ids, 'Imported node inventory differs'
    max_error = 0
    for node in manifest['nodes']:
        obj = by_id[node['id']]
        assert (obj.parent.get('stableId') if obj.parent else None) == node['parentId'], node['id']
        max_error = max(max_error, same(obj.matrix_world, C @ matrix(node['worldMatrix']) @ Ci, node['id']))
        same(obj.matrix_local, C @ matrix(node['localMatrix']) @ Ci, node['id'] + ' local')
        obj['aerolens.sourceParentId'] = node['parentId'] or ''
        obj['aerolens.sourceRestWorld'] = node['worldMatrix']
        obj['aerolens.restWorldBlender'] = flat(obj.matrix_world)
    report['maxWorldMatrixError'] = max_error
    report['identityHierarchyTransformCheck'] = 'passed'
    mesh_objects = [o for o in imported if o.type == 'MESH']
    assert len(mesh_objects) == len(manifest['pieces'])
    meshes = {o.data.as_pointer(): o.data for o in mesh_objects}
    materials = {s.material.as_pointer(): s.material for o in mesh_objects for s in o.material_slots if s.material}
    assert len(materials) == len(manifest['materials']), 'Material inventory changed'
    material_lookup = {m.get('stableId', m.name): m for m in materials.values()}
    material_results = []
    report['materials'] = material_results  # Persist diagnostics even if a material check fails.
    for expected in manifest['materials']:
        mat = material_lookup[expected['id']]
        bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        gltf_material = document['materials'][expected['gltfMaterialIndex']]
        assert gltf_material.get('extras', {}).get('stableId', gltf_material.get('name')) == expected['id']
        color_socket, strength_socket = bsdf.inputs['Emission Color'], bsdf.inputs['Emission Strength']
        outputs = [n for n in mat.node_tree.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output]
        surface_links = list(outputs[0].inputs['Surface'].links) if len(outputs) == 1 else []
        direct_surface = not bsdf.mute and len(surface_links) == 1 and surface_links[0].from_node == bsdf and surface_links[0].from_socket == bsdf.outputs['BSDF']
        item = {'id': expected['id'], 'gltfMaterialIndex': expected['gltfMaterialIndex'],
            'manifestEmissive': expected['emissive'], 'gltfMaterial': gltf_material,
            'blenderEmissionColor': list(color_socket.default_value), 'blenderEmissionStrength': strength_socket.default_value,
            'colorLinked': color_socket.is_linked, 'strengthLinked': strength_socket.is_linked, 'directSurface': direct_surface,
            'nodeLinks': [{'fromNode': l.from_node.name, 'fromSocket': l.from_socket.name,
                'toNode': l.to_node.name, 'toSocket': l.to_socket.name} for l in mat.node_tree.links]}
        material_results.append(item)
        print('EMISSION_CHECK ' + json.dumps(item))
        # Raw factor agreement is a manifest contract; effective emission is an importer contract.
        item['manifestEmissionCheck'] = compare_manifest_emission(expected['emissive'], gltf_constant_emission(gltf_material)['factor'])
        item['effectiveEmissionCheck'] = compare_constant_emission(gltf_material, list(color_socket.default_value)[:3],
            strength_socket.default_value, color_linked=color_socket.is_linked, strength_linked=strength_socket.is_linked,
            direct_surface=direct_surface)
        actual = list(bsdf.inputs['Base Color'].default_value)
        assert max(abs(a - b) for a, b in zip(actual, expected['baseColor'])) < 1e-5
        for field, socket in [('metallic', 'Metallic'), ('roughness', 'Roughness')]:
            assert abs(bsdf.inputs[socket].default_value - expected[field]) < 1e-5
        assert mat.use_backface_culling == (not expected['doubleSided'])
        assert expected['alphaMode'] == 'OPAQUE', 'Review alpha handling if transparency is introduced'
        item.update({'baseColor': actual, 'backfaceCulling': mat.use_backface_culling})
    report['materialCheck'] = 'passed'

    def key(v):
        return tuple(round(float(x), 5) for x in v)

    def triangle_key(points):
        # Cyclic permutation preserves winding; a reversed triangle does not match.
        return min(tuple(points[i:] + points[:i]) for i in range(3))

    checked = set()
    geometry = []
    report['geometry'] = geometry
    normal_failures = []
    report['normalFailures'] = normal_failures
    report['normalStoragePolicy'] = args.normal_storage
    report['normalCorrections'] = []
    max_normal_error = 0.0
    for piece in manifest['pieces']:
        obj = by_id[piece['id']]
        assert obj.type == 'MESH' and obj.get('componentId') == piece['componentId']
        actual_materials = [s.material.get('stableId', s.material.name) for s in obj.material_slots]
        assert actual_materials == piece['materialIds'], piece['id'] + ' material assignment'
        mesh = obj.data
        pair = (piece['meshIndex'], mesh.as_pointer())
        if pair in checked:
            continue
        checked.add(pair)
        primitive = document['meshes'][piece['meshIndex']]['primitives'][0]
        positions = [(p[0], -p[2], p[1]) for p in accessor(primitive['attributes']['POSITION'])]
        normals = [(n[0], -n[2], n[1]) for n in accessor(primitive['attributes']['NORMAL'])]
        indices = [i[0] for i in accessor(primitive['indices'])] if 'indices' in primitive else list(range(len(positions)))
        mesh.calc_loop_triangles()
        assert len(mesh.loop_triangles) * 3 == len(indices), 'Imported topology count changed'
        expected_triangles = Counter(triangle_key([key(positions[i]) for i in indices[j:j + 3]]) for j in range(0, len(indices), 3))
        actual_triangles = Counter(triangle_key([key(mesh.vertices[i].co) for i in t.vertices]) for t in mesh.loop_triangles)
        assert actual_triangles == expected_triangles, piece['id'] + ' positions/topology/winding'
        expected_normals, mapping, proof = source_corner_normals(mesh, primitive, accessor)
        metrics = normal_metrics(mesh, expected_normals)
        if metrics['status'] == 'failed' and args.normal_storage == 'source-free-v1':
            baseline = {k: v for k, v in metrics.items() if k != 'failures'}
            correction = use_source_free_normals(mesh, expected_normals)
            mesh.name += '.source-free-v1'
            metrics = normal_metrics(mesh, expected_normals)
            report['normalCorrections'].append({'id': piece['id'], 'gltfMeshIndex': piece['meshIndex'],
                'objectUses': sum(o.data == mesh for o in mesh_objects), 'baseline': baseline,
                'correction': correction, 'after': {k: v for k, v in metrics.items() if k != 'failures'}})
        max_normal_error = max(metrics['maxVectorError'], max_normal_error)
        if metrics['status'] == 'failed':
            normal_failures.append({'id': piece['id'], 'gltfMeshIndex': piece['meshIndex'],
                'nonUnitCorners': metrics['nonUnit'], 'nonUnitCornersOnNondegenerateFaces': metrics['nonUnitOnNondegenerateFaces'],
                'sourceNormalMismatches': metrics['mismatches'], 'maxVectorError': metrics['maxVectorError'],
                'angularDegrees': metrics['angularDegrees'], 'examples': metrics['failures'][:8],
                'objectUses': sum(o.data == mesh for o in mesh_objects),
                'treatment': 'Unresolved import normal discrepancy retained as a failed check; no source/mesh/normal modification or master approval'})
        geometry.append({'gltfMeshIndex': piece['meshIndex'], 'blenderMesh': mesh.name,
            'vertices': len(mesh.vertices), 'polygons': len(mesh.polygons), 'triangles': len(mesh.loop_triangles),
            'normalCorrespondence': proof, 'normalMaxVectorError': metrics['maxVectorError'], 'normalAngularDegrees': metrics['angularDegrees']})
    report['maxCornerNormalVectorError'] = max_normal_error
    report['normalCheck'] = 'failed' if normal_failures else 'passed'
    report['topologyWindingCheck'] = 'passed'

    def bounds(objects):
        points = [obj.matrix_world @ Vector(corner) for obj in objects for corner in obj.bound_box]
        return {'min': [min(p[i] for p in points) for i in range(3)], 'max': [max(p[i] for p in points) for i in range(3)]}

    actual_bounds = bounds(mesh_objects)
    source_bounds = manifest['geometrySummary']['bounds']
    expected_bounds = {'min': [source_bounds['min'][0], -source_bounds['max'][2], source_bounds['min'][1]],
        'max': [source_bounds['max'][0], -source_bounds['min'][2], source_bounds['max'][1]]}
    for side in ('min', 'max'):
        assert max(abs(x - y) for x, y in zip(actual_bounds[side], expected_bounds[side])) <= manifest['tolerances']['boundsMeters']
    report['boundsCheck'] = 'passed'
    logical_triangles = sum(len(o.data.loop_triangles) for o in mesh_objects)
    assert logical_triangles == manifest['geometrySummary']['logicalTriangles']
    report['statistics'] = {'importedObjects': len(imported), 'meshObjects': len(mesh_objects),
        'uniqueMeshDatablocks': len(meshes), 'materialDatablocks': len(materials),
        'logicalTriangles': logical_triangles, 'storedTriangles': sum(len(m.loop_triangles) for m in meshes.values()),
        'boundsBlender': actual_bounds, 'dimensionsBlender': [b - a for a, b in zip(actual_bounds['min'], actual_bounds['max'])]}

    # Retain all imported transforms, add functional inspection parents at centerline pivots.
    root = by_id['tf01']
    before = {identity: obj.matrix_world.copy() for identity, obj in by_id.items()}
    assemblies = {}
    for component in manifest['components']:
        label = {'shaft': 'Shafts', 'nozzle': 'Exhaust'}.get(component['id'], component['id'].title())
        collection = bpy.data.collections.new('Assembly.' + label)
        scene.collection.children.link(collection)
        pivot = bpy.data.objects.new('AeroLens.' + label + '.InspectionPivot', None)
        collection.objects.link(pivot)
        pivot.parent = root
        x = sum(component['bounds'][side][0] for side in ('min', 'max')) / 2
        pivot.matrix_world = Matrix.Translation((x, 0, 0))
        pivot['aerolens.assemblyId'] = component['id']
        pivot['aerolens.pivotReview'] = 'Centerline inspection/disassembly pivot, not a reviewed mechanical joint'
        child = by_id[component['nodeId']]
        rest = child.matrix_world.copy()
        child.parent = pivot
        child.matrix_world = rest
        pivot['aerolens.restWorldBlender'] = flat(pivot.matrix_world)
        assemblies[component['id']] = pivot
        members = [o for o in imported if o.get('componentId') == component['id']]
        for obj in members:
            for old_collection in list(obj.users_collection):
                old_collection.objects.unlink(obj)
            collection.objects.link(obj)
        report.setdefault('assemblies', []).append({'id': component['id'], 'pivotBlender': [x, 0, 0],
            'originalRootId': component['nodeId'], 'objects': len(members), 'collection': collection.name})
    bpy.context.view_layer.update()
    for identity, obj in by_id.items():
        same(obj.matrix_world, before[identity], identity + ' after grouping')
    report['assemblyRestTransformCheck'] = 'passed'

    # Exercise each assembly parent and existing stage pivot, then restore EXACT local bases.
    movement_checks = []
    for pivot in list(assemblies.values()) + [by_id[p['nodeId']] for p in manifest['pivots']]:
        descendants = [o for o in pivot.children_recursive if o.type == 'MESH']
        assert descendants
        old_basis, old_world = pivot.matrix_basis.copy(), pivot.matrix_world.copy()
        old_descendants = {o.name: o.matrix_world.copy() for o in descendants}
        pivot.matrix_basis = old_basis @ Matrix.Translation((0.12, 0.07, 0.03)) @ Matrix.Rotation(0.23, 4, 'X')
        bpy.context.view_layer.update()
        delta = pivot.matrix_world @ old_world.inverted()
        for obj in descendants:
            same(obj.matrix_world, delta @ old_descendants[obj.name], obj.name + ' pivot movement')
        assert error(descendants[0].matrix_world, old_descendants[descendants[0].name]) > 1e-4
        pivot.matrix_basis = old_basis
        bpy.context.view_layer.update()
        for obj in descendants:
            same(obj.matrix_world, old_descendants[obj.name], obj.name + ' restored')
        movement_checks.append({'pivot': pivot.name, 'descendantMeshes': len(descendants), 'passed': True})
    decorations = [p for p in manifest['pieces'] if p['kind'] == 'decorative']
    for host_id in {p['attachedTo'] for p in decorations}:
        host = by_id[host_id]
        attached = [by_id[p['id']] for p in decorations if p['attachedTo'] == host_id]
        for obj in attached:
            ancestor = obj.parent
            while ancestor is not None and ancestor != host:
                ancestor = ancestor.parent
            assert ancestor == host, 'Liner marking detached from host'
        old_basis, old_world = host.matrix_basis.copy(), host.matrix_world.copy()
        old_marks = {obj.name: obj.matrix_world.copy() for obj in attached}
        host.matrix_basis = old_basis @ Matrix.Translation((0, 0.11, 0.04)) @ Matrix.Rotation(0.17, 4, 'X')
        bpy.context.view_layer.update()
        delta = host.matrix_world @ old_world.inverted()
        for obj in attached:
            same(obj.matrix_world, delta @ old_marks[obj.name], 'marking follows liner')
        host.matrix_basis = old_basis
        bpy.context.view_layer.update()
        for obj in attached:
            same(obj.matrix_world, old_marks[obj.name], 'marking restored')
    report['movementChecks'] = movement_checks
    report['decorativeHostMovement'] = {'passed': True, 'markings': len(decorations)}
    for identity, obj in by_id.items():
        same(obj.matrix_world, before[identity], identity + ' final rest')
    report['finalRestTransformCheck'] = 'passed'
    # Run independent topology/material/bounds/assembly/host checks even after a
    # normal defect, but retain the failure and prohibit candidate generation.
    if normal_failures:
        report['automatedImportChecks'] = 'failed: shading normals; all other independent import/movement checks completed'
        raise AssertionError(f'Imported shading normals failed on {len(normal_failures)} meshes; see normalFailures. No candidate master saved.')

    # Bundle provenance/manifest in the master; external originals remain unmodified.
    for filename in ['turbofan.components.json', 'mechanica.LICENSE', 'three.LICENSE']:
        text = bpy.data.texts.new(filename)
        text.write((glb.parent / filename).read_text(encoding='utf-8'))
    scene['aerolens.sourceGlbSha256'] = manifest['artifact']['sha256']
    scene['aerolens.visualApproval'] = 'PENDING: generated evidence must be reviewed against upstream'
    scene['aerolens.coordinateConversion'] = report['coordinates']['conversion']
    scene['aerolens.normalStorageRevision'] = args.normal_storage
    scene['aerolens.mechanicalReview'] = 'Generic illustrative geometry; no calibrated commercial-engine or coupled-spool claim'
    assert sha(glb) == report['artifact']['sha256'], 'Original GLB changed'
    report['automatedImportChecks'] = 'passed'
    report['visualReview'] = 'pending'

    # Separate evidence rig; no imported mesh, material or visibility is permanently edited.
    rig = bpy.data.collections.new('EvidenceRig')
    scene.collection.children.link(rig)
    camera_data = bpy.data.cameras.new('EvidenceCamera')
    camera = bpy.data.objects.new('EvidenceCamera', camera_data)
    rig.objects.link(camera)
    scene.camera = camera
    camera_data.type = 'ORTHO'
    for name, location, energy, size in [('Key', (-3, -7, 9), 2800, 7), ('Fill', (1, 6, 4), 2200, 6), ('Rim', (5, -2, 7), 2600, 5)]:
        light_data = bpy.data.lights.new(name, 'AREA')
        light_data.energy, light_data.shape, light_data.size = energy, 'DISK', size
        light = bpy.data.objects.new(name, light_data)
        rig.objects.link(light)
        light.location = location
        light.rotation_euler = (Vector((0.5, 0, 0)) - light.location).to_track_quat('-Z', 'Y').to_euler()
    scene.world = bpy.data.worlds.new('EvidenceWorld')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.12, 0.14, 0.18, 1)
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5
    scene.render.engine = 'CYCLES'
    scene.cycles.device, scene.cycles.samples = 'CPU', 32
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 1600, 1000, 100
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = -0.5
    scene.render.film_transparent = False

    def aim(location, target, scale):
        camera.location = location
        camera.rotation_euler = (Vector(target) - camera.location).to_track_quat('-Z', 'Y').to_euler()
        camera_data.ortho_scale = scale

    aim((-9, -13, 8), (0.5, 0, 0), 12.5)
    report['renders'] = []
    if args.render:
        hidden = {o.name: o.hide_render for o in imported}
        views = [('assembled', (-9, -13, 8), (0.5, 0, 0), 12.5, set()),
            ('interior-casing-hidden', (-5, -11, 6), (0.4, 0, 0), 10.8, {'casing'}),
            ('combustor-closeup-casing-hidden', (0, -7, 3.8), (1.5, 0, 0), 3.6, {'casing'})]
        try:
            for name, location, target, scale, hidden_components in views:
                for obj in imported:
                    obj.hide_render = hidden[obj.name] or obj.get('componentId') in hidden_components
                aim(location, target, scale)
                output = args.output / (name + '.png')
                scene.render.filepath = str(output)
                bpy.ops.render.render(write_still=True)
                assert output.is_file()
                report['renders'].append({'file': output.name, 'sha256': sha(output),
                    'hiddenComponents': sorted(hidden_components), 'visualReview': 'pending',
                    'colorManagement': {'viewTransform': scene.view_settings.view_transform, 'exposure': scene.view_settings.exposure},
                    'camera': {'location': location, 'target': target, 'orthographicScale': scale}})
        finally:
            for obj in imported:
                obj.hide_render = hidden[obj.name]
            aim((-9, -13, 8), (0.5, 0, 0), 12.5)
    report['status'] = 'automated checks passed; candidate master requires visual review'
    filename = 'AeroLens_TF01_EditableMaster_SourceFreeNormals_v001_CANDIDATE.blend' if args.normal_storage == 'source-free-v1' else 'AeroLens_TF01_EditableMaster_CANDIDATE.blend'
    master = args.output / filename
    bpy.ops.wm.save_as_mainfile(filepath=str(master), compress=True)
    assert master.is_file()
    # Reopen actual saved bytes, rather than equating a successful save with persistence.
    bpy.ops.wm.open_mainfile(filepath=str(master))
    reopened = {o.get('stableId'): o for o in bpy.context.scene.objects if o.get('stableId')}
    assert set(reopened) == expected_ids, 'Saved master lost identities'
    for identity, obj in reopened.items():
        same(obj.matrix_world, before[identity], identity + ' saved/reopened')
    assert len([o for o in reopened.values() if o.type == 'MESH']) == len(manifest['pieces'])
    assert len([o for o in bpy.context.scene.objects if o.get('aerolens.assemblyId')]) == 7
    # Verify decoded vectors after persistence too, not only the written attribute.
    checked_reopened = set()
    reopen_normal_error = 0.0
    for piece in manifest['pieces']:
        mesh = reopened[piece['id']].data
        if mesh.as_pointer() in checked_reopened:
            continue
        checked_reopened.add(mesh.as_pointer())
        expected, _, _ = source_corner_normals(mesh, document['meshes'][piece['meshIndex']]['primitives'][0], accessor)
        metrics = normal_metrics(mesh, expected)
        assert metrics['status'] == 'passed', piece['id'] + ' saved/reopened normal mismatch'
        reopen_normal_error = max(reopen_normal_error, metrics['maxVectorError'])
    report['saveReopenNormalCheck'] = {'status': 'passed', 'meshes': len(checked_reopened), 'maxVectorError': reopen_normal_error}
    assert bpy.data.texts['turbofan.components.json'].as_string() == manifest_path.read_text(encoding='utf-8')
    assert sha(glb) == report['artifact']['sha256']
    report['saveReopenChecks'] = 'passed: identities, world transforms, mesh count, assembly parents, embedded manifest, original GLB hash'
    report['master'] = {'file': master.name, 'sha256': sha(master), 'bytes': master.stat().st_size,
        'reviewStatus': 'CANDIDATE: no visual approval implied'}


def main():
    args = arguments()
    args.output = args.output.resolve()
    assert args.output.is_relative_to(ROOT / 'assets/blender'), 'Output must stay under assets/blender'
    assert not args.output.exists(), 'Choose a NEW output directory; never overwrite an existing master/evidence'
    # Check bpy availability before creating any output in a normal Python process.
    import bpy  # noqa: F401
    args.output.mkdir(parents=True)
    report = {'recordedAt': datetime.now(timezone.utc).isoformat(), 'scriptSha256': sha(Path(__file__)),
        'emissionHelperSha256': sha(Path(__file__).with_name('blender_emission.py')),
        'normalHelperSha256': sha(Path(__file__).with_name('blender_normals.py')),
        'status': 'failed', 'visualReview': 'not performed', 'master': None, 'renders': []}
    try:
        run(args, report)
    except Exception:
        report['error'] = traceback.format_exc()
        raise
    finally:
        (args.output / 'blender-audit.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
