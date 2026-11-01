import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blender_emission import compare_constant_emission, compare_manifest_emission, gltf_constant_emission, UnsupportedEmission


class EmissionRegression(unittest.TestCase):
    def test_zero_emission_white_color_zero_strength_and_omitted_factor(self):
        result = compare_constant_emission({}, [1, 1, 1], 0)
        self.assertEqual(result['blenderEffectiveLinear'], [0, 0, 0])
        self.assertTrue(result['gltf']['factorWasOmitted'])
        compare_constant_emission({'emissiveFactor': [0, 0, 0]}, [1, 1, 1], 0)

    def test_grayscale_factor_folded_into_strength(self):
        result = compare_constant_emission({'emissiveFactor': [.25, .25, .25]}, [1, 1, 1], .25)
        self.assertEqual(result['gltf']['effectiveLinear'], [.25, .25, .25])

    def test_colored_emission(self):
        result = compare_constant_emission({'emissiveFactor': [.2, .4, .8]}, [.2, .4, .8], 1)
        self.assertEqual(result['maxError'], 0)

    def test_extension_strength_colored_and_folded_grayscale(self):
        for factor, color, strength in [([.2, .4, .8], [.2, .4, .8], 5), ([.25] * 3, [1] * 3, 1.25)]:
            compare_constant_emission({'emissiveFactor': factor, 'extensions': {
                'KHR_materials_emissive_strength': {'emissiveStrength': 5}}}, color, strength)

    def test_omitted_extension_strength_and_explicit_zero_strength(self):
        material = {'emissiveFactor': [.2, .4, .8], 'extensions': {'KHR_materials_emissive_strength': {}}}
        compare_constant_emission(material, [.2, .4, .8], 1)
        material['extensions']['KHR_materials_emissive_strength']['emissiveStrength'] = 0
        compare_constant_emission(material, [1, 1, 1], 0)
        self.assertEqual(gltf_constant_emission({'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': 9}}})['effectiveLinear'], [0, 0, 0])

    def test_incorrect_emission_must_fail(self):
        for material, color, strength in [({}, [1, 1, 1], .1), ({'emissiveFactor': [.2, .4, .8]}, [.2, .4, .7], 1),
                ({'emissiveFactor': [.25] * 3, 'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': 4}}}, [1] * 3, .25)]:
            with self.subTest(material=material), self.assertRaisesRegex(AssertionError, 'Effective linear emission differs'):
                compare_constant_emission(material, color, strength)

    def test_manifest_consistency_is_separate(self):
        compare_manifest_emission([0, 0, 0], gltf_constant_emission({})['factor'])
        with self.assertRaisesRegex(AssertionError, 'Manifest emissive factor differs'):
            compare_manifest_emission([.2, .2, .2], [0, 0, 0])

    def test_textures_links_and_indirect_surfaces_are_unsupported(self):
        for kwargs in [{'color_linked': True}, {'strength_linked': True}, {'direct_surface': False}]:
            with self.subTest(kwargs=kwargs), self.assertRaises(UnsupportedEmission):
                compare_constant_emission({}, [1] * 3, 0, **kwargs)
        with self.assertRaises(UnsupportedEmission):
            compare_constant_emission({'emissiveTexture': {'index': 0}}, [1] * 3, 0)

    def test_nonfinite_and_invalid_factors_are_rejected(self):
        for material in [{'emissiveFactor': [float('nan'), 0, 0]}, {'emissiveFactor': [2, 0, 0]},
                {'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': -1}}}]:
            with self.subTest(material=material), self.assertRaises(AssertionError):
                compare_constant_emission(material, [1] * 3, 0)


if __name__ == '__main__':
    unittest.main(verbosity=2)
