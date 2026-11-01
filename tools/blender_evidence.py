"""Explicitly labeled Blender diagnostic views, independent of audit approval."""
import hashlib
from mathutils import Vector
import bpy


def evidence_rig(scene, width=1200, samples=16):
    collection = bpy.data.collections.new('EvidenceRig_UNAPPROVED')
    scene.collection.children.link(collection)
    data = bpy.data.cameras.new('DiagnosticCamera')
    camera = bpy.data.objects.new('DiagnosticCamera', data)
    collection.objects.link(camera)
    data.type = 'ORTHO'
    scene.camera = camera
    for name, location, energy, size, size_y in [('StripKey', (-4, -6, 6), 2000, 8, .65),
            ('StripRim', (3, 4, 5), 2600, 7, .45), ('SoftFill', (1, -2, -4), 900, 5, 3)]:
        light = bpy.data.lights.new(name, 'AREA')
        light.energy, light.shape, light.size, light.size_y = energy, 'RECTANGLE', size, size_y
        obj = bpy.data.objects.new(name, light)
        collection.objects.link(obj)
        obj.location = location
        obj.rotation_euler = (Vector((.5, 0, 0)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    scene.world = bpy.data.worlds.new('DiagnosticWorld')
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = (.08, .1, .13, 1)
    background.inputs['Strength'].default_value = .35
    scene.render.engine = 'CYCLES'
    scene.cycles.device, scene.cycles.samples = 'CPU', samples
    scene.render.resolution_x, scene.render.resolution_y = width, round(width * .625)
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform = 'Standard'
    scene.render.film_transparent = False
    scene.render.use_stamp = True
    for prop in ['date', 'time', 'render_time', 'frame', 'frame_range', 'camera', 'lens', 'scene', 'marker', 'filename', 'sequencer_strip']:
        if hasattr(scene.render, 'use_stamp_' + prop):
            setattr(scene.render, 'use_stamp_' + prop, False)
    scene.render.use_stamp_note = True
    scene.render.stamp_font_size = 14
    return camera


def aim(camera, location, target, scale):
    camera.location = location
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat('-Z', 'Y').to_euler()
    camera.data.ortho_scale = scale


def render_view(scene, camera, geometry, output, location, target, scale, label, show=None, hide_components=()):
    previous = {o: o.hide_render for o in geometry}
    try:
        for obj in geometry:
            obj.hide_render = obj not in show if show is not None else obj.get('componentId') in hide_components or bool(obj.get('aerolens.diagnosticOnly'))
        aim(camera, location, target, scale)
        scene.render.stamp_note_text = label
        scene.render.filepath = str(output)
        bpy.ops.render.render(write_still=True)
        assert output.is_file()
        return {'file': output.name, 'sha256': hashlib.sha256(output.read_bytes()).hexdigest(),
            'label': label, 'camera': {'location': list(location), 'target': list(target), 'orthoScale': scale},
            'hiddenComponents': list(hide_components), 'visualApproval': 'pending'}
    finally:
        for obj, hidden in previous.items():
            obj.hide_render = hidden


def normal_lines(collection, name, segments, color):
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = '3D', .0016, 0
    for start, end in segments:
        spline = curve.splines.new('POLY')
        spline.points.add(1)
        spline.points[0].co = (*start, 1)
        spline.points[1].co = (*end, 1)
    material = bpy.data.materials.new(name + '.Color')
    material.diffuse_color = (*color, 1)
    material.use_nodes = True
    node = material.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value = (*color, 1)
    node.inputs['Emission Color'].default_value = (*color, 1)
    node.inputs['Emission Strength'].default_value = 1
    curve.materials.append(material)
    obj = bpy.data.objects.new(name, curve)
    collection.objects.link(obj)
    obj['aerolens.diagnosticOnly'] = True
    obj.hide_render = True
    return obj
