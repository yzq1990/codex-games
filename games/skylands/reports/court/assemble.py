"""Assemble editable architectural studies from the live game matrices."""
import bpy, json, sys, math
from mathutils import Matrix, Vector
from pathlib import Path
out=Path(__file__).resolve().parent
base=out.parents[1]/'assets/models'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
layout=json.loads(Path(sys.argv[-1]).read_text())
meshes={}
for name in ['nature','architecture']:
    with bpy.data.libraries.load(str(base/(name+'.blend'))) as (src,dst):
        dst.meshes=src.meshes
    for mesh in dst.meshes:meshes[mesh.name]=mesh
bpy.ops.mesh.primitive_cube_add(size=1)
cube=bpy.context.object.data
bpy.data.objects.remove(bpy.context.object,do_unlink=True)
basis=Matrix.Rotation(math.pi/2,4,'X')
colors={}
assert len(layout)==11
for label,items in layout.items():
    group=bpy.data.collections.new(label)
    scene.collection.children.link(group)
    offset=Matrix.Identity(4)
    if label=='宫墙与庭院':
        slab=bpy.data.objects.new('100 m × 80 m',cube.copy())
        group.objects.link(slab)
        slab.scale=(100,80,.48)
        slab.location.z=-.23
        grass=bpy.data.materials.new('Lawn')
        grass.use_nodes=True
        grass.diffuse_color=(.15,.23,.09,1)
        grass.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=grass.diffuse_color
        slab.data.materials.append(grass)
    for name,values,color in items:
        if color:
            key=tuple(color)
            if key not in colors:
                geo=cube.copy()
                paint=bpy.data.materials.new('Pigment')
                paint.use_nodes=True
                paint.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*color,1.)
                paint.diffuse_color=(*color,1.)
                geo.materials.append(paint)
                colors[key]=geo
            geo=colors[key]
        else:geo=meshes[name]
        obj=bpy.data.objects.new(name or 'Timber',geo)
        group.objects.link(obj)
        trans=Matrix([values[i:i+4] for i in range(0,16,4)]).transposed()
        obj.matrix_world=offset@basis@trans@basis.inverted()
world=bpy.data.worlds.new('Daylight')
world.use_nodes=True
sky=world.node_tree.nodes.new('ShaderNodeTexSky')
world.node_tree.links.new(sky.outputs[0],world.node_tree.nodes.get('Background').inputs[0])
world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.28
scene.world=world
bpy.ops.object.light_add(type='SUN',rotation=(.42,-.55,-.36))
bpy.context.object.data.energy=2.2
bpy.ops.object.camera_add(location=(28,-109,126))
cam=bpy.context.object
cam.rotation_euler=(Vector((0,0,6))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=144
scene.render.resolution_x=1600
scene.render.resolution_y=1200
scene.camera=cam
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=102
            area.spaces.active.shading.color_type='MATERIAL'
print('Editable components',len(scene.objects))
bpy.ops.wm.save_as_mainfile(filepath=str(out/'SkyCourt.blend'),compress=True)
