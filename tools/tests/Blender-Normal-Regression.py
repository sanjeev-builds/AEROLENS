"""Installed Blender tests of legacy encoding, free vectors and transforms.

Works on disposable copies imported from the preserved GLB. No file overwrites.
"""
import bpy
import importlib.util
import json
from pathlib import Path
import sys
from mathutils import Matrix, Vector, Euler

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from blender_normals import source_corner_normals, normal_metrics, use_source_free_normals, geometry_signature, assert_normal_vectors

assert bpy.app.background and bpy.app.version[:2] == (4, 5)
spec = importlib.util.spec_from_file_location('audit', ROOT / 'tools/Blender-Audit-Turbofan.py')
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)
bundle = ROOT / 'assets/generated/turbofan'
manifest = json.loads((bundle / 'turbofan.components.json').read_text())
doc, accessor = audit.glb_accessors((bundle / 'turbofan.glb').read_bytes())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(bundle / 'turbofan.glb'), merge_vertices=False, import_shading='NORMALS', import_merge_material_slots=False)
by_id = {o.get('stableId'): o for o in bpy.context.scene.objects}
checks = []
for index in [1, 5, 102]:
    piece = next(p for p in manifest['pieces'] if p['meshIndex'] == index)
    original = by_id[piece['id']]
    copy = original.data.copy()
    expected, _, proof = source_corner_normals(copy, doc['meshes'][index]['primitives'][0], accessor)
    baseline = normal_metrics(copy, expected)
    assert baseline['status'] == 'failed', 'Regression no longer exercises the reported encoding defect'
    before = geometry_signature(copy)
    use_source_free_normals(copy, expected)
    assert geometry_signature(copy) == before
    corrected = normal_metrics(copy, expected)
    assert corrected['status'] == 'passed' and corrected['maxVectorError'] == 0
    obj = original.copy()
    obj.data = copy
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    assert assert_normal_vectors([tuple(n.vector) for n in evaluated.corner_normals], expected) == 0
    # Intentionally wrong unit direction in the derivative, never in the original.
    value = Vector(expected[0])
    wrong = value.cross(Vector((1, 0, 0)))
    if wrong.length < .1: wrong = value.cross(Vector((0, 1, 0)))
    copy.attributes['custom_normal'].data[0].vector = wrong.normalized()
    copy.update()
    bad = normal_metrics(copy, expected)
    assert bad['status'] == 'failed'
    try:
        assert_normal_vectors([tuple(n.vector) for n in copy.corner_normals], expected)
    except AssertionError:
        pass
    else:
        raise AssertionError('Deliberately wrong corner normal was accepted')
    checks.append({'meshIndex': index, 'legacyMismatches': baseline['mismatches'], 'freeVectorError': corrected['maxVectorError'],
        'geometryPreserved': True, 'evaluatedRenderGeometryNormals': 'passed', 'wrongUnitNormal': 'correctly rejected'})

# Inverse transpose matters even though the actual asset contains no mirrored or
# nonuniformly scaled pieces. Verify both cases and reject forward-transform math.
n = Vector((.3, .4, .5)).normalized()
tangent = n.cross(Vector((1, 0, 0))).normalized()
for label, scale in [('nonuniform', (2, .6, 1.3)), ('mirrored-nonuniform', (-2, .6, 1.3))]:
    matrix = Euler((.2, .4, -.3)).to_matrix() @ Matrix.Diagonal(Vector(scale))
    correct = (matrix.inverted().transposed() @ n).normalized()
    transformed_tangent = (matrix @ tangent).normalized()
    wrong = (matrix @ n).normalized()
    assert abs(correct.dot(transformed_tangent)) < 1e-6
    assert abs(wrong.dot(transformed_tangent)) > .1
    checks.append({'transform': label, 'inverseTranspose': 'passed', 'incorrectForwardTransform': 'rejected'})
print('BLENDER_NORMAL_REGRESSION ' + json.dumps({'blender': bpy.app.version_string, 'checks': checks}))
