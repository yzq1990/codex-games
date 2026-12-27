"""Run using Blender -b -t 2 -P assets/models/architecture.py."""
from math import cos, sin, pi
from pathlib import Path
import bpy
from mathutils import Vector

folder = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
material = bpy.data.materials.new("Painted timber and glazed clay")
material.use_nodes = True
nodes = material.node_tree.nodes
bsdf = nodes.get("Principled BSDF")
bsdf.inputs["Roughness"].default_value = 0.69
attribute = nodes.new('ShaderNodeVertexColor')
attribute.layer_name = "COLOR_0"
material.node_tree.links.new(attribute.outputs["Color"],bsdf.inputs["Base Color"])
material.use_backface_culling=False

verts,faces,colors=[],[],[]
tile,light,deep = 0x345861,0x517b80,0x193339
red,wood,gold = 0xb94025,0x652e24,0xe8b260
stone,ash = 0x758381,0xa0a89d

def face(c,*points):
    faces.append(tuple(range(len(verts),len(verts)+len(points))))
    verts.extend(points)
    colors.extend([c]*len(points))

def finish(name,offset=0):
    lo=[min(row) for row in zip(*verts)]
    hi=[max(row) for row in zip(*verts)]
    data=bpy.data.meshes.new(name)
    points=[tuple((v[i]-lo[i])/(hi[i]-lo[i])-(.5 if i<2 else offset) for i in range(3)) for v in verts]
    data.from_pydata(points,[],faces)
    data.update()
    color=data.color_attributes.new(name="COLOR_0", type='BYTE_COLOR',domain='POINT')
    for attr,c in zip(color.data,colors):
        attr.color_srgb=(*[(c>>i & 255)/255 for i in (16,8,0)],1)
    data.materials.append(material)
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    print(name,sum(len(f)-2 for f in faces),'triangles')
    verts.clear()
    faces.clear()
    colors.clear()

def lathe(n,profile,x=0,y=0):
    def ring(z,r):
        return [(x+cos(2*pi*i/n+pi/n)*r,y+sin(2*pi*i/n+pi/n)*r,z) for i in range(n)]
    a=ring(*profile[0][:2])
    face(profile[0][2],*a[::-1])
    for z,r,c in profile[1:]:
        b=ring(z,r)
        for i in range(n):
            face(c,a[i-1],a[i],b[i],b[i-1])
        a=b
    face(profile[-1][2],*a)

def beam(a,b,r,c):
    # Rectangular prism aligned to a ridge, with four planar faces.
    a,b=Vector(a),Vector(b)
    dx=(b-a).normalized()
    up=Vector((0,0,1)) if abs(dx.z)<.95 else Vector((0,1,0))
    dy=up.cross(dx).normalized()*r
    dz=dx.cross(dy)
    ends=[[p-dy-dz,p+dy-dz,p+dy+dz,p-dy+dz] for p in (a,b)]
    l,h=ends
    for i in range(4):
        face(c,l[i-1],l[i],h[i],h[i-1])
    face(c,*l[::-1])
    face(c,*h)

def roof(long):
    ridge=.32 if long else .205
    hip=.75 if long else .64
    def height(t,u):
        return .04+.23*t+.54*t*t+.25*abs(u)**5*(1-t)**3
    def point(t,u,side,sign,lift=0):
        w=.5-(.5-ridge)*min(t/hip,1)
        d=.5*(1-t)
        if side:
            return (sign*w,sign*u*d,height(t,u)+lift)
        return (sign*u*w,-sign*d,height(t,u)+lift)
    for sign in [-1,1]:
        for side in [False,True]:
            rows=[0,.17,.36,hip] if side else [0,.17,.36,hip,.88,1]
            count=8 if side else (19 if long else 15)
            def row(t):
                return [point(t,i/count-1,side,sign,.019 if i%2 else 0) for i in range(count*2+1)]
            a=row(0)
            for i in range(1,len(a)):
                p,q=a[i-1],a[i]
                face(gold if i%2 else wood,q,p,(*p[:2],p[2]-.035),(*q[:2],q[2]-.035))
            for t in rows[1:]:
                b=row(t)
                for i in range(1,len(a)):
                    face(tile if i%2 else light,a[i-1],a[i],b[i],b[i-1])
                a=b
            if side:
                face(red,point(hip,-1,True,sign),point(hip,1,True,sign),(sign*ridge,0,.81))
                beam((sign*ridge,0,height(hip,0)),(sign*ridge,0,.81),.012,gold)
            for t,u in zip(rows,rows[1:]):
                beam(point(t,1,side,sign,.016),point(u,1,side,sign,.016),.017,deep)
            x,y,z=point(0,1,side,sign)
            lathe(5,[(z,.022,gold),(z+.07,.023,gold),(z+.14,.005,gold)],x,y)
        # Carved lintels and corbel blocks along each eave.
        beam((-.41,sign*.405,.012),(.41,sign*.405,.012),.023,wood)
        beam((sign*.405,-.41,.012),(sign*.405,.41,.012),.023,wood)
        for i in [-.36,-.18,0,.18,.36]:
            beam((i,sign*.36,-.01),(i,sign*.455,.016),.023,red)
            beam((i-.046,sign*.413,-.02),(i+.046,sign*.413,-.02),.012,gold)
        beam((sign*ridge,0,.85),(sign*(ridge+.04),0,.95),.022,gold)
        beam((sign*(ridge+.04),0,.95),(sign*(ridge+.048),0,1),.014,deep)
    beam((-ridge,0,.832),(ridge,0,.832),.034,deep)
    beam((-ridge,0,.87),(ridge,0,.87),.011,gold)
    finish("roofLong" if long else "roof")

roof(False)
roof(True)
lathe(10,[(0,.5,stone),(.045,.5,ash),(.06,.4,stone),(.085,.44,ash),(.105,.32,stone),(.12,.335,gold),(.126,.31,wood),(.84,.276,red),(.85,.307,gold),(.866,.32,wood),(.88,.29,gold),(.94,.34,red)],)
lathe(4,[(.93,.48,wood),(.96,.6,deep),(.97,.6,gold),(1,.69,wood)])
finish("pillar")
lathe(10,[(-.5,.045,red),(-.28,.025,gold),(-.27,.19,wood),(-.24,.19,gold),(-.2,.26,red),(-.09,.345,0xf35422),(.095,.345,0xff702c),(.21,.265,0xf34b1d),(.24,.2,red),(.26,.2,gold),(.29,.2,wood),(.305,.03,gold),(.5,.016,deep)])
finish("lantern",.5)
lathe(8,[(0,.43,stone),(.07,.43,ash),(.11,.25,stone),(.16,.22,ash),(.42,.155,stone),(.49,.31,ash),(.52,.39,stone),(.56,.39,ash),(.58,.28,deep),(.75,.28,0xffd784),(.77,.5,deep),(.82,.39,stone),(.91,.14,ash),(.93,.08,deep),(.96,.11,gold),(1,.04,gold)])
for x in [-.19,.19]:
    for y in [-.19,.19]:
        beam((x,y,.56),(x,y,.76),.03,deep)
finish("lamp")

# Sliding window panels, carved rails and a turned roof finial.
for name,frame in [('window',0x763a28),('cloudWindow',0x244f66)]:
    for x in [-.48,.48]:
        beam((x,0,0),(x,0,2),.044,frame)
    for z in [0,.28,1.72,2]:
        beam((-.5,0,z),(.5,0,z),.04,frame)
    for i in range(1,6):
        x=i/6-.5
        beam((x,0,.28),(x,0,1.72),.012,frame)
    for z in [.48,.63,1.37,1.52]:
        beam((-.48,0,z),(.48,0,z),.015,frame)
    for y in [-.025,.025]:
        for i in range(4):
            def tip(j):return (.29*cos(j*pi/2),y,1+.36*sin(j*pi/2))
            beam(tip(i),tip(i+1),.019,gold)
    finish(name)
lathe(16,[(0,.45,deep),(.08,.5,gold),(.14,.36,wood),(.21,.28,gold),(.24,.36,deep),(.3,.23,gold),(.4,.25,gold),(.47,.12,wood),(.51,.3,gold),(.59,.11,wood),(.65,.22,gold),(.72,.09,wood),(.76,.14,gold),(1,.001,gold)])
finish('finial')
lathe(10,[(0,.45,deep),(.08,.46,wood),(.11,.36,gold),(.76,.32,red),(.80,.44,wood),(.84,.5,gold),(.89,.28,deep),(.94,.4,gold),(1,.09,gold)])
finish('post')
bpy.ops.export_scene.gltf(filepath=str(folder/'architecture.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE')
for i,obj in enumerate(bpy.context.scene.objects):obj.location.x=i*1.4
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'architecture.blend'))
