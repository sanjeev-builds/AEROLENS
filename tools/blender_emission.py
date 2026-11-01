"""Constant linear-emission audit; no bpy dependency and no material mutation.

glTF defaults: emissiveFactor=[0,0,0], emissiveStrength=1 (including an empty
KHR_materials_emissive_strength object). Factors and socket values are linear.
Textures, linked sockets and indirect material surfaces require a graph audit.
"""
import math

TOLERANCE = 1e-5


class UnsupportedEmission(ValueError):
    pass


def scalar(value, label, maximum=None):
    assert isinstance(value, (int, float)) and not isinstance(value, bool), f'{label}: numeric value required'
    assert math.isfinite(value) and value >= 0, f'{label}: finite nonnegative value required'
    assert maximum is None or value <= maximum, f'{label}: exceeds {maximum}'
    return float(value)


def rgb(value, label, maximum=None):
    assert isinstance(value, (list, tuple)) and len(value) == 3, f'{label}: three channels required'
    return [scalar(v, label, maximum) for v in value]


def gltf_constant_emission(material):
    if 'emissiveTexture' in material:
        raise UnsupportedEmission('glTF emissiveTexture requires texture/UV/color-space graph inspection')
    if 'KHR_materials_unlit' in material.get('extensions', {}):
        raise UnsupportedEmission('KHR_materials_unlit requires its own surface semantics audit')
    factor = rgb(material.get('emissiveFactor', [0, 0, 0]), 'glTF emissiveFactor', maximum=1)
    extension = material.get('extensions', {}).get('KHR_materials_emissive_strength', {})
    strength = scalar(extension.get('emissiveStrength', 1), 'glTF emissiveStrength')
    effective = [v * strength for v in factor]
    assert all(math.isfinite(v) for v in effective), 'glTF effective emission overflow'
    return {'factor': factor, 'strength': strength, 'effectiveLinear': effective,
        'factorWasOmitted': 'emissiveFactor' not in material,
        'strengthWasOmitted': 'emissiveStrength' not in extension}


def compare_manifest_emission(manifest_emissive, gltf_factor):
    # v0.1.0's emissive field records source linear RGB factors, not a Blender socket.
    values = rgb(manifest_emissive, 'manifest emissive')
    delta = max(abs(a - b) for a, b in zip(values, gltf_factor))
    assert delta < TOLERANCE, f'Manifest emissive factor differs from GLB: {values} vs {gltf_factor} (error {delta})'
    return {'status': 'passed', 'linearFactor': values, 'maxError': delta}


def compare_constant_emission(material, color, strength, *, color_linked=False, strength_linked=False, direct_surface=True):
    if color_linked or strength_linked or not direct_surface:
        raise UnsupportedEmission('Linked emission sockets or indirect/ambiguous surface shader: defaults are not evaluated output')
    expected = gltf_constant_emission(material)
    color = rgb(color, 'Blender Emission Color')
    strength = scalar(strength, 'Blender Emission Strength')
    actual = [v * strength for v in color]
    assert all(math.isfinite(v) for v in actual), 'Blender effective emission overflow'
    delta = max(abs(a - b) for a, b in zip(actual, expected['effectiveLinear']))
    assert delta < TOLERANCE, f'Effective linear emission differs: Blender {actual} vs GLB {expected["effectiveLinear"]} (error {delta})'
    return {'status': 'passed', 'gltf': expected, 'blenderColor': color, 'blenderStrength': strength,
        'blenderEffectiveLinear': actual, 'maxError': delta, 'tolerance': TOLERANCE}
