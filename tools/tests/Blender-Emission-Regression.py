"""Integration checks using the installed importer and synthetic glTF fixtures.

Run Blender --background --factory-startup --python-exit-code 1 --python this.py.
Fixtures are temporary; the AeroLens model and materials are never modified.
"""
import base64
import bpy
import json
from pathlib import Path
import struct
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blender_emission import compare_constant_emission

assert bpy.app.background and bpy.app.version[:2] == (4, 5)
cases = [
    {'name': 'zero-omitted'},
    {'name': 'grayscale', 'emissiveFactor': [.25, .25, .25]},
    {'name': 'colored', 'emissiveFactor': [.2, .4, .8]},
    {'name': 'extension-colored', 'emissiveFactor': [.2, .4, .8], 'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': 5}}},
    {'name': 'extension-grayscale', 'emissiveFactor': [.25] * 3, 'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': 5}}},
    {'name': 'extension-strength-omitted', 'emissiveFactor': [.2, .4, .8], 'extensions': {'KHR_materials_emissive_strength': {}}},
]
data = struct.pack('<9f', 0, 0, 0, 1, 0, 0, 0, 1, 0)
fixture = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_materials_emissive_strength'],
    'buffers': [{'byteLength': len(data), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(data).decode()}],
    'bufferViews': [{'buffer': 0, 'byteLength': len(data)}],
    'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': 3, 'type': 'VEC3', 'min': [0, 0, 0], 'max': [1, 1, 0]}],
    'materials': cases, 'meshes': [{'primitives': [{'attributes': {'POSITION': 0}, 'material': i}]} for i in range(len(cases))],
    'nodes': [{'mesh': i} for i in range(len(cases))], 'scenes': [{'nodes': list(range(len(cases)))}], 'scene': 0}
results = []
with tempfile.TemporaryDirectory(prefix='aerolens-emission-') as directory:
    path = Path(directory) / 'emission-regression.gltf'
    path.write_text(json.dumps(fixture), encoding='utf-8')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    for case in cases:
        mat = bpy.data.materials[case['name']]
        node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        color = node.inputs['Emission Color']
        strength = node.inputs['Emission Strength']
        result = compare_constant_emission(case, list(color.default_value)[:3], strength.default_value,
            color_linked=color.is_linked, strength_linked=strength.is_linked)
        results.append({'case': case['name'], **result})
    # Intentionally corrupt only the synthetic zero fixture to prove failure.
    node = next(n for n in bpy.data.materials['zero-omitted'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    node.inputs['Emission Strength'].default_value = .1
    try:
        compare_constant_emission(cases[0], list(node.inputs['Emission Color'].default_value)[:3], node.inputs['Emission Strength'].default_value)
    except AssertionError as error:
        assert 'Effective linear emission differs' in str(error)
        results.append({'case': 'incorrect-synthetic-emission', 'status': 'correctly rejected'})
    else:
        raise AssertionError('Incorrect emission was accepted')
print('BLENDER_EMISSION_REGRESSION ' + json.dumps({'blender': bpy.app.version_string, 'checks': results}))
