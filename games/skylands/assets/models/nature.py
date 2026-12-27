"""Blender -b -t 2 -P assets/models/nature.py. Metres, Z up, rooted at zero."""
from math import cos, sin, tau
from pathlib import Path
from random import Random
import bpy
from mathutils import Vector as V

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
out = Path(__file__).resolve().parent
mat = bpy.data.materials.new("Mountain pigments")
mat.use_nodes = True
shader = mat.node_tree.nodes.get("Principled BSDF")
paint = mat.node_tree.nodes.new("ShaderNodeVertexColor")
paint.layer_name = "Tint"
mat.node_tree.links.new(paint.outputs[0], shader.inputs["Base Color"])
shader.inputs["Roughness"].default_value = .92
rng = Random(331)
rand = rng.uniform
up = V((0, 0, 1))
verts, faces, colors = [], [], []


def xy(a):
    return V((cos(a), sin(a), 0))


def vertex(p):
    verts.append(p)
    return len(verts)-1


def face(indices, pigment, light=1):
    faces.append(indices)
    colors.append(tuple(min(1, light*((pigment >> i) & 255)/255)
                        for i in [16, 8, 0]) + (1,))


def finish(name, width, height, limit):
    # Keep the trunk at zero and force the LODs to occupy the same envelope.
    scale = width/max(max(p[i] for p in verts)-min(p[i] for p in verts) for i in [0,1])
    bottom = min(p.z for p in verts)
    rise = height/(max(p.z for p in verts)-bottom)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(p.x*scale,p.y*scale,(p.z-bottom)*rise) for p in verts],[],faces)
    attr = mesh.color_attributes.new("Tint", 'BYTE_COLOR', 'CORNER')
    for poly,c in zip(mesh.polygons,colors):
        for k in poly.loop_indices:
            attr.data[k].color_srgb = c
    mesh.materials.append(mat)
    mesh.update()
    count = len(mesh.loop_triangles)
    print(name,count)
    assert count <= limit
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,mesh))
    verts.clear()
    faces.clear()
    colors.clear()


def tube(path, pigment, n=5, caps=False):
    axis = (path[-1][0]-path[0][0]).normalized()
    a = axis.orthogonal().normalized()
    b = axis.cross(a)
    prev = []
    for p,r in path:
        ring = [vertex(p+r*(a*cos(i*tau/n)+b*sin(i*tau/n))) for i in range(n)]
        if prev:
            for i in range(n):
                face([prev[i-1],prev[i],ring[i],ring[i-1]],pigment,rand(.78,1.12))
        elif caps:
            face(ring[::-1],pigment)
        prev = ring
    if caps:
        face(prev,pigment)


def crown(p, size, h, color, n=7, rough=.16):
    # Broken outer fans soften the faceted foliage against backlighting.
    if n in [6,8,9] and size>.2:
        state=rng.getstate()
        for j in range(22):
            a=rand(0,tau)
            u=xy(a); v=xy(a+tau/4)
            c=p+u*size*rand(.45,1.04)+up*h*rand(-.35,.67)
            tip=c+u*rand(.09,.23)+up*rand(-.14,.15)
            mid=(c+tip)*.5+up*.026
            w=rand(.025,.078)
            face([vertex(c),vertex(mid-v*w),vertex(tip),vertex(mid+v*w)], color,rand(.84,1.38))
        rng.setstate(state)
    bottom = vertex(p-up*h*.76)
    top = vertex(p+up*h)
    angle = rand(-3,3)
    ring = [vertex(p+xy(angle+i*tau/n)*size*rand(1-rough,1+rough)+up*h*rand(-.4,.3)) for i in range(n)]
    for i in range(n):
        face([bottom,ring[i],ring[i-1]],color,rand(.66,.84))
        face([top,ring[i-1],ring[i]],color,rand(.95,1.18))


# The pine carries horizontal, wind-pruned pads. The plum forks low and the
# ginkgo has more upright sheaves. Secondary sprays break up the silhouettes.
for species,palette,bark,aspect in [
    ('pine',[0x163e30,0x22563a,0x417443,0x638941],0x694332,.49),
    ('plum',[0x9d3542,0xc64e61,0xf87f87,0xffc3b2],0x543633,.8),
    ('ginkgo',[0xa1701a,0xcf941a,0xedb925,0xffdb51],0x67503d,1.05)]:
    pine = species == 'pine'
    trunk = [V((0,0,0)), V((.01,-.02,.32)),V((.12,.03,.96)),V((-.06,.04,1.54)),
             V((.08,0,2.11)), V((.18,-.05,2.65)), V((.06,.02,3.18)),V((.08,.03,3.73))]
    tube(list(zip(trunk,[.22,.153,.128,.108,.093,.075,.048,.013])),bark,7)
    for i in range(5):
        tube([(trunk[1],.085),(xy(i*1.25)*.38+up*.03,.033)],bark,4)
    for i in range(12):
        angle = i*2.4+.4
        u,side = xy(angle),xy(angle+tau/4)
        j = 2+i//3
        root = trunk[j].lerp(trunk[j+1],i%3*.3)
        length = (1-i*.04)*rand(.94,1.12)
        high = .51 if pine else (1.18 if species=='plum' else 1.44)
        elbow = root + u*length*.51+up*high*.24
        end = root + u*length+up*high*rand(.73,.99)
        tube([(root,.073),(elbow,.05),(end,.018)],bark,4)
        crown(end,.49,.49*aspect,palette[1+i//8],9)
        for k in range(3):
            offset = xy(angle+k*2.35)*rand(.24,.44)
            q = end+offset+up*rand(-.06,.21)
            tube([(elbow,.034),(q,.009)],bark,3)
            crown(q,rand(.25,.38),.31*aspect,palette[rng.choice([1,2,2,3])],6)
            crown(q+offset*.49+up*.093,.16,.12*aspect,palette[3],3)
    for i in range(5):
        crown(trunk[-1]+xy(i*1.24)*.27+up*rand(-.3,.03),.46,.39,palette[2+i%2],8)
    finish(species,2.75,4,4300)
    tube([(trunk[0],.15),(trunk[6],.06)],bark,5)
    for i in range(6):
        center=xy(i*2.4)*(.68-i*.091)+up*(1.45+i*.41)
        crown(center,.89-i*.04,.57 if pine else .85,palette[1+i//3],7)
    finish(species+'Far',2.75,4,100)


def blade(a,h,w,lean):
    direction = xy(a)
    side = xy(a+tau/4)*w
    p = direction*rand(.025,.14)
    q = p+direction*lean*.35+up*h*.61
    tip = q+direction*lean*.65+up*h*.39
    for winding in [1,-1]:
        ids = [vertex(v) for v in [p-side,p+side,q+side*.6,q-side*.6,tip]]
        for f,c in [([0,1,2,3],0x4c7028),([3,2,4],0x94ad47)]:
            face([ids[k] for k in f[::winding]],c,rand(.9,1.09))


for i in range(16):
    blade(i*2.4,rand(.12,.26),.019,rand(.055,.22))
finish('grass',.65,.25,100)
for i in range(5):
    blade(i*2.4,.22,.034,.2)
    p = xy(i*2.4)*rand(.15,.31)+up*rand(.25,.45)
    tube([(p*.53-up*p.z*.53,.012),(p,.009)],0x639034,3)
    crown(p,.08,.05,0xffead1 if i%2 else 0xffb359,4)
finish('flowers',.8,.45,100)
for j in range(3):
    p = xy(j*2.4)*(.27 if j else .04)
    size = [.47,.23,.18][j]
    prev = []
    for h,r in [(0,.97),(.78,1),(1.25,.68)]:
        ring=[vertex(p+xy(i*tau/6)*r*size*rand(.8,1.12)+up*h*size*rand(.87,1.1)) for i in range(6)]
        for i in range(6):
            if prev:
                face([prev[i-1],prev[i],ring[i],ring[i-1]],0x777366,rand(.82,1.19))
        prev=ring
    face(prev,0x989787)
finish('rock',1,.7,100)
for j in range(4):
    p = xy(j*2.4)*(.18 if j else 0)
    d = up*(1 if j==0 else rand(.48,.77))+p*.73
    tip = vertex(p+d)
    low = [vertex(p+xy(i*tau/6)*.12) for i in range(6)]
    high = [vertex(verts[k]+d*.73) for k in low]
    for i in range(6):
        face([low[i-1],low[i],high[i],high[i-1]],0x2aaea4,rand(.71,1.38))
        face([high[i-1],high[i],tip],0x92ffeb,rand(.79,1.16))
finish('crystal',.7,1,100)
bpy.ops.export_scene.gltf(filepath=str(out/'nature.glb'),export_vertex_color='ACTIVE',export_yup=True)
for i,obj in enumerate(bpy.context.scene.objects):obj.location.x=i*3.5
bpy.ops.wm.save_as_mainfile(filepath=str(out/'nature.blend'),compress=True)
