"""Measure raw imported normals and save/render a separate UNAPPROVED scene."""
import argparse
from datetime import datetime, timezone
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from blender_normals import source_corner_normals, normal_metrics, use_source_free_normals, convert
from blender_evidence import evidence_rig, render_view, normal_lines, aim


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    output = args.output.resolve()
    assert output.is_relative_to(ROOT / 'assets/blender') and not output.exists()
    assert bpy.app.background and not bpy.data.filepath and bpy.app.version[:2] == (4, 5)
    output.mkdir(parents=True)
    report = {'recordedAt': datetime.now(timezone.utc).isoformat(), 'blender': bpy.app.version_string,
        'scriptSha256': sha(Path(__file__)), 'approval': 'UNAPPROVED diagnostics, no audit gate bypassed',
        'meshes': [], 'renders': []}
    spec = importlib.util.spec_from_file_location('audit', ROOT / 'tools/Blender-Audit-Turbofan.py')
    audit = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(audit)
    bundle = ROOT / 'assets/generated/turbofan'
    manifest = json.loads((bundle / 'turbofan.components.json').read_text())
    report['artifact'] = manifest['artifact']
    assert sha(bundle / 'turbofan.glb') == manifest['artifact']['sha256']
    doc, accessor = audit.glb_accessors((bundle / 'turbofan.glb').read_bytes())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(bundle / 'turbofan.glb'), merge_vertices=False, import_shading='NORMALS', import_merge_material_slots=False)
    scene = bpy.context.scene
    scene.unit_settings.system, scene.unit_settings.scale_length = 'METRIC', 1
    scene['aerolens.visualApproval'] = 'UNAPPROVED diagnostic scene; raw baseline plus isolated labeled correction previews'
    scene['aerolens.sourceGlbSha256'] = manifest['artifact']['sha256']
    by_id = {o.get('stableId'): o for o in scene.objects}
    pieces_by_mesh = {}
    for piece in manifest['pieces']:
        pieces_by_mesh.setdefault(piece['meshIndex'], []).append(piece)
    measured = {}
    for index, pieces in pieces_by_mesh.items():
        representative = pieces[0]
        obj = by_id[representative['id']]
        mesh = obj.data
        print('NORMAL_MAPPING_MESH', index, representative['id'], flush=True)
        try:
            expected, mapping, proof = source_corner_normals(mesh, doc['meshes'][index]['primitives'][0], accessor)
        except Exception as error:
            report['error'] = {'meshIndex': index, 'id': representative['id'], 'message': str(error)}
            (output / 'normal-investigation.json').write_text(json.dumps(report, indent=2) + '\n')
            raise
        metrics = normal_metrics(mesh, expected)
        row = {'meshIndex': index, 'id': representative['id'], 'sourceMeshId': representative['sourceMeshId'],
            'component': representative['componentId'], 'role': representative['name'], 'instances': len(pieces),
            'correspondence': proof, 'customNormalType': mesh.attributes['custom_normal'].data_type,
            'sharpFaces': sum(not p.use_smooth for p in mesh.polygons), 'sharpEdges': sum(e.use_edge_sharp for e in mesh.edges),
            'baseline': metrics}
        if metrics['status'] == 'failed':
            copy = mesh.copy()
            correction = use_source_free_normals(copy, expected)
            corrected_metrics = normal_metrics(copy, expected)
            assert corrected_metrics['status'] == 'passed'
            row['copyExperiment'] = {'correction': correction, 'metrics': corrected_metrics,
                'geometryCountsUnchanged': len(copy.vertices) == len(mesh.vertices) and len(copy.polygons) == len(mesh.polygons)}
            bpy.data.meshes.remove(copy)
        report['meshes'].append(row)
        measured[index] = (obj, expected, metrics)
    # Every transform is examined; source and Blender inverse-transpose normals
    # are compared without assuming scale is uniform or determinant is positive.
    C = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
    mirrored, nonuniform, max_error = [], [], 0
    for piece in manifest['pieces']:
        obj = by_id[piece['id']]
        values = piece['home']['worldMatrix']
        source_world = Matrix(tuple(tuple(values[c * 4 + r] for c in range(4)) for r in range(4))).to_3x3()
        world = obj.matrix_world.to_3x3()
        scales = [world.col[i].length for i in range(3)]
        if world.determinant() < 0: mirrored.append(piece['id'])
        if max(scales) - min(scales) > 1e-6: nonuniform.append(piece['id'])
        n = Vector(accessor(doc['meshes'][piece['meshIndex']]['primitives'][0]['attributes']['NORMAL'])[0])
        actual = (world.inverted().transposed() @ C @ n).normalized()
        expected = (C @ source_world.inverted().transposed() @ n).normalized()
        max_error = max(max_error, (actual - expected).length)
    assert max_error < 1e-5
    report['transforms'] = {'objects': len(manifest['pieces']), 'mirroredObjects': mirrored,
        'nonuniformScaleObjects': nonuniform, 'inverseTransposeBasisMaxVectorError': max_error,
        'normalBasis': '(x,y,z)_glTF -> (x,-z,y)_Blender; corner comparison in local object space'}
    report['failedSharedMeshes'] = sum(row['baseline']['status'] == 'failed' for row in report['meshes'])
    report['affectedInstances'] = sum(row['instances'] for row in report['meshes'] if row['baseline']['status'] == 'failed')
    (output / 'normal-investigation.json').write_text(json.dumps(report, indent=2) + '\n')

    # Original imported datablocks remain unchanged. Only two explicit previews
    # have copied mesh data and the versioned free-normal correction.
    diagnostic_collection = bpy.data.collections.new('CorrectionPreviews_UNAPPROVED')
    scene.collection.children.link(diagnostic_collection)
    previews, direction_objects = {}, {}
    for index, tag in [(5, 'Blade'), (1, 'Spinner')]:
        obj, expected, metrics = measured[index]
        preview = obj.copy()
        preview.data = obj.data.copy()
        preview.name = tag + '_SOURCE_FREE_V1_PREVIEW_UNAPPROVED'
        rest = obj.matrix_world.copy()
        preview.parent = None
        preview.matrix_world = rest
        diagnostic_collection.objects.link(preview)
        preview['aerolens.diagnosticSourceId'] = obj['stableId']
        del preview['stableId']
        preview['aerolens.diagnosticOnly'] = True
        preview.hide_render = True
        use_source_free_normals(preview.data, expected)
        previews[index] = preview
        # Same start points, green source direction vs orange imported vector;
        # raw vector magnitude retained to expose near-zero imported normals.
        failures = metrics['failures']
        selected = failures[::max(1, len(failures) // 36)][:36]
        source_segments, actual_segments = [], []
        normal_matrix = obj.matrix_world.to_3x3().inverted().transposed()
        for failure in selected:
            start = obj.matrix_world @ Vector(failure['position'])
            source_vector = (normal_matrix @ Vector(failure['expected'])).normalized()
            actual_vector = normal_matrix @ Vector(failure['actual'])
            length = .12 if index == 1 else .055
            source_segments.append((start, start + source_vector * length))
            actual_segments.append((start, start + actual_vector * length))
        direction_objects[index] = [normal_lines(diagnostic_collection, tag + '_SourceNormals_GREEN', source_segments, (.05, 1, .1)),
            normal_lines(diagnostic_collection, tag + '_ImportedNormals_ORANGE', actual_segments, (1, .15, .02))]
    geometry = [o for o in scene.objects if o.type in {'MESH', 'CURVE'}]
    camera = evidence_rig(scene)
    for filename, location, target, scale, show, hide, label in [
        ('assembled-imported.png', (-9, -13, 8), (.5, 0, 0), 12.5, None, (), 'UNAPPROVED diagnostic: imported legacy normals'),
        ('interior-imported.png', (-5, -11, 6), (.4, 0, 0), 10.8, None, ('casing',), 'UNAPPROVED diagnostic: casing hidden; imported legacy normals')]:
        report['renders'].append(render_view(scene, camera, geometry, output / filename, location, target, scale, label, show, hide))
    for index, tag in [(5, 'blade'), (1, 'spinner')]:
        obj = measured[index][0]
        points = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        center = sum(points, Vector()) / len(points)
        size = max((max(p[i] for p in points) - min(p[i] for p in points)) for i in range(3))
        location = center + Vector((size * 1.6, -size * 2.5, size * .55))
        for suffix, show, label in [('imported', {obj}, 'original imported normals'),
                ('source-free-v1', {previews[index]}, 'source normals in free vector storage'),
                ('directions', {obj, *direction_objects[index]}, 'GREEN source; ORANGE imported (raw length)')]:
            filename = f'{tag}-closeup-{suffix}.png'
            report['renders'].append(render_view(scene, camera, geometry, output / filename, location, center, size * 2.05,
                'UNAPPROVED diagnostic: ' + label, show))
    aim(camera, (-9, -13, 8), (.5, 0, 0), 12.5)
    scene.render.stamp_note_text = 'UNAPPROVED diagnostic: original GLB baseline; previews in separate collection'
    for name in ['turbofan.components.json', 'mechanica.LICENSE', 'three.LICENSE']:
        bpy.data.texts.new(name).write((bundle / name).read_text())
    bpy.data.texts.new('NORMAL_DIAGNOSTICS_UNAPPROVED.json').write(json.dumps(report, indent=2))
    master = output / 'AeroLens_TF01_NormalDiagnostics_v001_UNAPPROVED.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(master), compress=True)
    report['diagnosticBlend'] = {'file': master.name, 'sha256': sha(master), 'bytes': master.stat().st_size, 'approval': 'UNAPPROVED'}
    assert sha(bundle / 'turbofan.glb') == manifest['artifact']['sha256']
    (output / 'normal-investigation.json').write_text(json.dumps(report, indent=2) + '\n')
    print('NORMAL_INVESTIGATION_OUTPUT ' + str(output))


if __name__ == '__main__':
    main()
