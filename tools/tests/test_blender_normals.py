import math
from pathlib import Path
import struct
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blender_normals import match_corners, convert, assert_normal_vectors, angle_degrees


class NormalCorrespondenceRegression(unittest.TestCase):
    def test_shuffled_faces_vertices_and_cyclic_corners(self):
        pos = [(0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0)]
        triangles = [[(90, convert(pos[3]), None), (12, convert(pos[2]), None), (4, convert(pos[1]), None)],
            [(8, convert(pos[1]), None), (16, convert(pos[2]), None), (7, convert(pos[0]), None)]]
        mapping, _ = match_corners(pos, [0, 1, 2, 1, 3, 2], None, triangles)
        self.assertEqual(mapping, {90: 3, 12: 2, 4: 1, 8: 1, 16: 2, 7: 0})

    def test_split_seam_vertices_and_degenerate_poles_use_uv_identity(self):
        pos = [(0, 0, 0), (0, 0, 0), (1, 1, 0)]
        uv = [(0, 0), (.25, 0), (.25, .5)]
        # Separate imported loop identities are mandatory even for coincident positions.
        tri = [[(li, convert(pos[i]), (uv[i][0], 1-uv[i][1])) for li, i in zip([4, 8, 12], [1, 2, 0])]]
        mapping, _ = match_corners(pos, [0, 1, 2], uv, tri)
        self.assertEqual(mapping, {4: 1, 8: 2, 12: 0})

    def test_uv_flip_uses_float32_importer_arithmetic(self):
        pos = [(0, 0, 0), (1, 0, 0), (0, 1, 0)]
        # Actual injector UV from the GLB: binary64 and importer float32 flips
        # round to opposite sides of the 6-decimal correspondence key.
        uv = [(0, .345491498708725)] * 3
        flip = struct.unpack('<f', struct.pack('<f', 1-uv[0][1]))[0]
        self.assertNotEqual(round(1-uv[0][1], 6), round(flip, 6))
        mapping, _ = match_corners(pos, [0, 1, 2], uv, [[(i, convert(p), (0, flip)) for i,p in enumerate(pos)]])
        self.assertEqual(mapping, {0: 0, 1: 1, 2: 2})

    def test_reversed_winding_and_ambiguous_duplicates_rejected(self):
        pos = [(0, 0, 0), (1, 0, 0), (0, 1, 0)]
        with self.assertRaisesRegex(AssertionError, 'Unmatched'):
            match_corners(pos, [0, 1, 2], None, [[(i, convert(pos[j]), None) for i,j in enumerate([0, 2, 1])]])
        with self.assertRaisesRegex(AssertionError, 'Ambiguous'):
            match_corners(pos+pos, [0, 1, 2, 3, 4, 5], None,
                [[(i, convert(p), None) for i,p in enumerate(pos)]])

    def test_corrupted_unit_normal_and_nonunit_normal_rejected(self):
        self.assertEqual(assert_normal_vectors([(0, 0, 1)], [(0, 0, 1)]), 0)
        with self.assertRaisesRegex(AssertionError, 'differs'):
            assert_normal_vectors([(0, .1, math.sqrt(.99))], [(0, 0, 1)])
        with self.assertRaisesRegex(AssertionError, 'Non-unit'):
            assert_normal_vectors([(0, 0, .01)], [(0, 0, 1)])

    def test_undefined_direction_and_normalized_angle_are_distinct_from_length(self):
        self.assertIsNone(angle_degrees((0, 0, 0), (0, 0, 1)))
        self.assertAlmostEqual(angle_degrees((0, 0, .2), (0, 0, 1)), 0)
        self.assertAlmostEqual(angle_degrees((0, 1, 0), (0, 0, 1)), 90)


if __name__ == '__main__':
    unittest.main(verbosity=2)
