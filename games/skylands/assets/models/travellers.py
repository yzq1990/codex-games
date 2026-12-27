"""Build the travelling swordsman, locals and shrine props in metres."""
import bpy, math, os
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
material=bpy.data.materials.new("Silk and metal")
material.use_nodes=True
nodes=material.node_tree.nodes
colors_node=nodes.new('ShaderNodeVertexColor')
colors_node.layer_name="Col"
material.node_tree.links.new(colors_node.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
base=os.path.dirname(os.path.realpath(__file__))
verts=[];faces=[];colors=[]
def face(ids,c):
    faces.append(ids);colors.append(tuple(((c>>i)&255)/255 for i in (16,8,0))+(1,))
def lathe(rings,c,n=20):
    start=len(verts)
    for y,rx,rz,x,z in rings:
        for i in range(n):
            a=i*2*pi/n
            verts.append((x+rx*cos(a),-z-rz*sin(a),y))
    face([start+i for i in range(n)],c)
    for j in range(len(rings)-1):
        for i in range(n):
            a=start+j*n+i;b=start+j*n+(i+1)%n
            face([b,a,a+n,b+n],c)
    face([start+len(rings)*n-1-i for i in range(n)],c)
def ball(x,y,z,w,h,d,c):
    lathe([(y+h*sin(a),w*cos(a),d*cos(a),x,z) for a in [-1.55,-1.1,-.7,-.3,0,.3,.7,1.1,1.55]],c,14)
def rod(p,q,r,c,r2=None,n=12):
    a,b=[Vector((x,-z,y)) for x,y,z in [p,q]]
    v=(b-a).normalized();u=v.orthogonal().normalized();w=v.cross(u)
    start=len(verts)
    for pos,rad in [(a,r),(b,r2 or r)]:
        for i in range(n):
            ang=2*pi*i/n
            verts.append(tuple(pos+rad*(cos(ang)*u+sin(ang)*w)))
    for i in range(n):
        j=(i+1)%n
        face([start+i,start+j,start+j+n,start+i+n],c)
    face([start+n-1-i for i in range(n)],c)
    face([start+n+i for i in range(n)],c)
def finish(name):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    attr=mesh.color_attributes.new(name='Col',type='BYTE_COLOR',domain='CORNER')
    for poly,c in zip(mesh.polygons,colors):
        for i in poly.loop_indices:attr.data[i].color_srgb=c
    mesh.materials.append(material)
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    verts.clear();faces.clear();colors.clear()
ink=0x201c29; gold=0xedb458; skin=0xedba91;red=0xab2520
for name,silk,trim,hair in [('hero',0xa82b22,0x174549,ink),('elder',0x4b6575,0xe8d9b7,0xeae1d6),('villager',0x388173,0xffdaa2,ink)]:
    player=name=='hero'
    if not player:
        for s in [-1,1]:ball(.12*s,.11,0,.09,.13,.16,ink)
    for rings,c in [([(.25,.37,.26),(.53,.32,.22),(.91,.20,.15)],trim),([(.32,.36,.26),(.73,.26,.19),(.95,.19,.15),(1.27,.29,.17),(1.38,.19,.13)],silk),([(.32,.365,.265),(.35,.36,.26)],gold),([(.85,.245,.18),(.97,.214,.172)],ink),([(.88,.243,.185),(.9,.24,.18)],gold),([(1.31,.2,.16),(1.45,.13,.12)],trim)]:
        lathe([(y,w,d,0,0) for y,w,d in rings],c)
    for s in [-1,1]:
        rod((s*.13,1.37,-.11),(-s*.08,1.1,-.167),.032,trim)
        rod((s*.203,1.27,0),(s*.35,.81,-.065),.11,silk,.156)
        rod((s*.34,.86,-.06),(s*.36,.78,-.07),.161,trim)
        rod((s*.35,.82,-.065),(s*.36,.8,-.07),.164,gold)
        ball(s*.36,.735,-.07,.059,.086,.06,skin)
        ball(s*.062,1.566,-.139,.026,.012,.01,ink)
        rod((s*.034,1.586,-.15),(s*.092,1.602,-.12),.01,hair)
    ball(0,1.572,0,.156,.197,.156,skin)
    ball(0,1.65,.038,.176,.162,.177,hair)
    ball(0,1.54,.107,.159,.169,.12,hair)
    ball(0,1.824,.055,.096,.103,.098,hair)
    rod((0,1.75,.055),(0,1.8,.055),.102,gold)
    rod((-.15,1.817,.06),(.16,1.837,.06),.013,gold)
    if name=='elder':rod((0,1.49,-.11),(0,1.14,-.22),.107,hair,.018)
    if player:
        for a,b,r,c in [(-.82,.38,.054,trim),(-.84,-.78,.06,gold),(.32,.39,.061,gold),(.4,.75,.031,ink),(.73,.8,.04,gold)]:
            rod((a*.64,.99+a*.77,.266),(b*.64,.99+b*.77,.266),r,c)
        rod((.13,1.39,.266),(.39,1.19,.266),.032,gold)
    finish(name)
rod((0,.08,0),(0,.46,0),.077,ink,.093)
ball(0,.097,-.045,.095,.083,.161,ink)
rod((0,.195,0),(0,.22,0),.082,gold)
finish('boot')
for name,c in [('jade',0x49fac6),('ore',0xb684fb)]:
    for x in [-.21,0,.21]:
        rod((0,.13,0),(x,.94-abs(x),0),.08,c,.14,6)
        rod((x,.94-abs(x),0),(1.4*x,1.31-abs(x),0),.14,c,.001,6)
    finish(name)
for name,c in [('altar',0x197f75),('seal',red)]:
    lathe([(0,.92,.92,0,0),(.15,.92,.92,0,0),(.25,.68,.68,0,0),(.5,.64,.64,0,0)],0x414c55,8)
    for y in [.18,.5]:rod((0,y,0),(0,y+.04,0),.79,gold,n=8)
    for i in range(24):
        p=lambda a:(.47*cos(a),1.03+.47*sin(a),0)
        rod(p(pi*i/12),p(pi*(i+1)/12),.048,gold)
    lathe([(.65,.01,.01,0,0),(1.03,.28,.28,0,0),(1.41,.01,.01,0,0)],c,6)
    finish(name)
for name in ['chest','tablet']:
    if name=='chest':
        lathe([(0,.81,.55,0,0),(.58,.81,.55,0,0),(.75,.78,.44,0,0),(.86,.75,.22,0,0)],0x923823,4)
        for y in [.08,.56,.63]:rod((0,y,0),(0,y+.045,0),.74,gold,n=12)
        ball(0,.53,.56,.08,.11,.03,gold)
    else:
        lathe([(0,.64,.36,0,0),(.21,.64,.36,0,0),(.3,.48,.21,0,0),(1.48,.48,.21,0,0),(1.68,.34,.18,0,0)],0x445052,8)
        for y in [.6,.9,1.2]:ball(0,y,.21,.08,.11,.02,gold)
    finish(name)
for i in range(9):
    a=i*pi*2/9
    rod((0,0,0),(.34*cos(a),.46+.19*cos(3*a),.34*sin(a)),.06,0x35b878,.008)
    ball(.22*cos(a),.57,.22*sin(a),.06,.08,.06,0xffd799)
finish('herb')
bpy.ops.export_scene.gltf(filepath=base+'/travellers.glb',export_vertex_color='ACTIVE',export_materials='NONE')
for i,o in enumerate(bpy.context.scene.objects):o.location.x=i*2
bpy.ops.wm.save_as_mainfile(filepath=base+'/travellers.blend')
