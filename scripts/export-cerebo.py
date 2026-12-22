"""Run from Blender in background with the supplied v37 .blend loaded.

Usage: blender -b CEREBO_v37_reference_match.blend --python export-cerebo.py -- output.glb camera-views.json
The original Blender file is read-only; this script never saves the scene.
"""
import bpy
import json
import sys
from mathutils import Matrix, Vector
from pathlib import Path

args = sys.argv[sys.argv.index('--') + 1:]
output = Path(args[0]).resolve()
metadata_path = Path(args[1]).resolve()
output.parent.mkdir(parents=True, exist_ok=True)
assert Path(bpy.data.filepath).name == 'CEREBO_v37_reference_match.blend'

scene = bpy.context.scene
source_objects = [obj for obj in scene.objects if obj.type in {'MESH', 'CURVE'} and not obj.hide_render]
assert source_objects and not any(obj.name == 'Studio ground' for obj in source_objects)

# Use the final render subdivision level, and evaluate all visible product
# modifiers. This keeps molded radii, the sensor assembly and vector lettering.
for obj in source_objects:
    for modifier in obj.modifiers:
        if modifier.type == 'SUBSURF' and modifier.show_render:
            modifier.levels = modifier.render_levels
        modifier.show_viewport = modifier.show_render
bpy.context.view_layer.update()
depsgraph = bpy.context.evaluated_depsgraph_get()

unit_scale = scene.unit_settings.scale_length
scale = Matrix.Scale(unit_scale, 4)
collection = bpy.data.collections.new('CEREBO v37 web export')
scene.collection.children.link(collection)
export_objects = []
points = []
triangles = 0
for obj in source_objects:
    evaluated = obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=depsgraph)
    mesh.calc_loop_triangles()
    triangles += len(mesh.loop_triangles)
    copied = bpy.data.objects.new(obj.name + ' | web', mesh)
    collection.objects.link(copied)
    copied.matrix_world = scale @ evaluated.matrix_world
    export_objects.append(copied)
    points.extend(copied.matrix_world @ Vector(corner) for corner in copied.bound_box)

minimum = Vector(tuple(min(point[i] for point in points) for i in range(3)))
maximum = Vector(tuple(max(point[i] for point in points) for i in range(3)))
center = (minimum + maximum) / 2

# Carry original camera directions into the viewer without bundling studio
# lights or five unused camera objects. glTF uses Y-up (x, z, -y).
def y_up(v):
    return [v.x, v.z, -v.y]

views = {}
for name in ('01_side_three_quarter', '02_display', '03_sensor', '04_side_profile', '05_opposite'):
    camera = bpy.data.objects[name]
    direction = (camera.matrix_world.translation * unit_scale - center).normalized()
    views[name] = y_up(direction)

# Emission-only artwork and the LCD are intentionally unlit on the reference.
# Preserve the source emission factors and embedded screen texture; the glTF
# exporter represents them with emissive PBR materials and a dark base.
bpy.ops.object.select_all(action='DESELECT')
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = export_objects[0]
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', use_selection=True, use_active_scene=True,
                         export_apply=False, export_yup=True, export_animations=False,
                         export_cameras=False, export_lights=False, export_materials='EXPORT',
                         export_texcoords=True, export_normals=True, export_extras=False,
                         export_image_format='AUTO')

metadata = {'source': Path(bpy.data.filepath).name, 'sourceUnitMeters': unit_scale,
            'exportedObjects': len(export_objects), 'sourceEvaluatedTriangles': triangles,
            'boundsMeters': {'min': [minimum.x, minimum.z, -maximum.y],
                             'max': [maximum.x, maximum.z, -minimum.y]},
            'views': views}
metadata_path.write_text(json.dumps(metadata, indent=2), encoding='utf-8')
print(json.dumps(metadata, indent=2))
