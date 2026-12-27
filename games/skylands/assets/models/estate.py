"""Assemble editable architectural studies from the live game matrices."""
import bpy, json, sys, math
from mathutils import Matrix, Vector
from pathlib import Path
base=Path(__file__).resolve().parent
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
for idx,(label,items) in enumerate(zip(['凌霄殿','万松殿','望岳阁','流云廊','听松亭'],layout)):
    group=bpy.data.collections.new(label)
    scene.collection.children.link(group)
    offset=Matrix.Translation(([-25,25,-30,0,30][idx],0 if idx<2 else -38,0))
    for height,color,extra in [(-.24,(.115,.186,.064,1),0),(-.74,(.088,.125,.14,1),.18)]:
        geo=cube.copy()
        material=bpy.data.materials.new('Terrace')
        material.use_nodes=True
        material.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=color
        material.diffuse_color=color
        geo.materials.append(material)
        slab=bpy.data.objects.new('Garden',geo)
        group.objects.link(slab)
        slab.location=offset.translation+Vector((0,0,height))
        slab.scale=((43 if idx<2 else 23)+extra,(33 if idx<2 else 25)+extra,.49)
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
bpy.ops.object.camera_add(location=(34,-134,73))
cam=bpy.context.object
cam.rotation_euler=(Vector((0,-12,8))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=37
scene.camera=cam
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=102
            area.spaces.active.shading.color_type='MATERIAL'
print('Editable components',len(scene.objects))
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Skylands.blend'),compress=True)
