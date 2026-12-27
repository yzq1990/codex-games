import * as T from 'three'

// All block centres are in local metres, feet on Y=0.
function blocks() {
  const matrices: T.Matrix4[] = [],
    colors: T.Color[] = []
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
    tilt = 0,
  ) => {
    matrices.push(
      new T.Matrix4()
        .makeRotationY(angle)
        .multiply(new T.Matrix4().makeRotationZ(tilt))
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z),
    )
    colors.push(new T.Color(color))
  }
  function finish() {
    const batch = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.88 }),
      matrices.length,
    )
    matrices.forEach((m, i) => {
      batch.setMatrixAt(i, m)
      batch.setColorAt(i, colors[i])
    })
    return batch
  }
  return { box, finish }
}

const signs = [-1, 1],
  amber = 0xffb848,
  ink = 0x251d32
export function monster(kind: 'bud' | 'wolf' | 'elder') {
  const root = new T.Group()
  root.name = kind
  const { box, finish } = blocks()
  if (kind === 'wolf') {
    const fur = 0x5c5048,
      pale = 0xbda58f
    box(0, 0.69, 0, 0.65, 0.62, 1.45, fur)
    box(0, 0.96, -0.41, 0.83, 0.46, 0.74, pale)
    box(0, 0.98, -0.82, 0.65, 0.63, 0.73, fur)
    box(0, 0.83, -1.21, 0.43, 0.25, 0.4, pale)
    box(0, 0.91, -1.42, 0.28, 0.16, 0.1, ink)
    for (const s of signs) {
      for (const z of [-0.46, 0.52]) {
        box(0.26 * s, 0.36, z, 0.22, 0.61, 0.27, fur)
        box(0.26 * s, 0.105, z - 0.05, 0.26, 0.21, 0.36, ink)
      }
      box(0.24 * s, 1.36, -0.78, 0.18, 0.42, 0.2, ink, 0, -s * 0.25)
      box(0.2 * s, 1.06, -1.2, 0.19, 0.085, 0.06, 0x432217, 0, s * 0.22)
      box(0.17 * s, 0.68, -1.3, 0.06, 0.16, 0.08, 0xffefbe)
      box(0.37 * s, 1.11, -0.31, 0.15, 0.25, 0.51, 0xc83543, 0, -s * 0.55)
    }
    for (let i = 0; i < 5; i++)
      box(
        0.06 * i,
        0.76 + 0.12 * i,
        0.77 + i * 0.164,
        0.26,
        0.26,
        0.28,
        i > 2 ? pale : fur,
      )
  } else {
    const boss=kind==='elder'
    const coat=boss?0x852c22:0x584037, iron=boss?0x394656:0x353039,
      scarf=boss?0xe8a536:0xb43126, leather=0x462a20, skin=0xda9365
    // Wrapped boots, padded coat, crossed belt and lamellar chest armour.
    for(const sign of signs){
      box(sign*.153,.34,0,.248,.55,.285,coat)
      box(sign*.153,.19,-.015,.25,.34,.3,leather)
      box(sign*.153,.088,-.068,.27,.176,.39,ink)
      box(sign*.153,.32,0,.263,.05,.314,scarf)
      box(sign*.405,.983,0,.19,.47,.284,coat,0,sign*.12)
      box(sign*.44,.78,-.042,.2,.206,.296,iron)
      box(sign*.44,.636,-.089,.17,.167,.203,skin)
      box(sign*.376,1.213,0,.248,.196,.42,iron,0,-sign*.18)
      box(sign*.374,1.153,-.002,.259,.036,.433,scarf,0,-sign*.18)
    }
    box(0,.678,0,.64,.306,.427,coat)
    box(0,1.049,0,.576,.514,.394,iron)
    for(let i=0;i<4;i++)box(0,.94+i*.078,0,.59,.03,.412,boss?0xa87432:0x625450)
    box(0,1.08,-.226,.094,.585,.048,leather,0,.847)
    box(0,.846,0,.631,.11,.47,leather)
    box(0,.846,-.243,.163,.104,.046,amber)
    box(0,1.334,0,.495,.149,.45,scarf)
    box(0,1.565,-.02,.464,.424,.434,skin)
    box(0,1.63,.16,.516,.378,.168,ink)
    box(0,1.775,0,.513,.135,.493,ink)
    box(0,1.884,.047,.22,.132,.217,ink)
    box(0,1.732,0,.516,.083,.502,scarf)
    box(0,1.453,-.23,.47,.154,.099,boss?ink:iron)
    for(const sign of signs){
      box(sign*.114,1.615,-.24,.065,.055,.026,ink)
      box(sign*.115,1.667,-.249,.149,.03,.036,ink,0,sign*.19)
      box(sign*.229,1.61,-.102,.046,.238,.175,ink)
    }
    // Long handled axe for the captain, short dao for the skirmishers.
    box(-.458,.742,-.207,.068,boss?1.48:.45,.082,leather)
    if(boss){
      root.scale.setScalar(1.16)
      box(-.47,1.43,-.219,.24,.336,.101,iron)
      box(-.68,1.43,-.219,.232,.44,.085,0xb8c4c7)
      box(-.81,1.43,-.22,.058,.496,.052,0xe3e3d5)
      box(.096,1.93,.268,.066,2.45,.065,leather)
      box(.096,3.18,.268,.115,.15,.115,amber)
      box(.48,2.55,.268,.74,1.01,.052,0x962619)
      for(const y of [2.1,3])box(.48,y,.268,.74,.051,.066,amber)
      box(.48,2.55,.268,.41,.41,.083,amber,0,.785)
      box(.48,2.55,.268,.264,.264,.092,ink,0,.785)
    }else{
      box(-.466,.813,-.247,.278,.054,.144,amber)
      box(-.529,1.231,-.25,.121,.819,.071,0x9dabb3,0,.15)
      box(-.643,1.243,-.25,.033,.83,.061,0xe0e8df,0,.15)
      box(-.616,1.68,-.25,.085,.146,.061,0xe0e8df,0,.38)
    }
  }
  root.add(finish())
  return root
}

export function grove(scene: T.Scene) {
  const oldFog = scene.fog,
    oldSky = scene.background
  const root = new T.Group()
  root.name = '黑风寨'
  scene.add(root)
  scene.background = new T.Color(0x8bcbc1)
  scene.fog = new T.FogExp2(0x68b8ad, 0.024)
  const sun = new T.DirectionalLight(0xffe6ad, 2.15)
  sun.position.set(-6, 11, 5)
  root.add(sun, new T.HemisphereLight(0xe9fffb, 0xa0a1b7, 1.95))
  const { box, finish } = blocks()
  let n = 932
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647
  // Dark staggered paving with mottled stone and moss.
  const floor = new T.Mesh(
    new T.PlaneGeometry(110, 110),
    new T.ShaderMaterial({
      fog: true,
      uniforms: T.UniformsUtils.clone(T.UniformsLib.fog),
      vertexShader: `
  #include <fog_pars_vertex>
  varying vec2 p;
  void main(){
    p=position.xy;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`,
      fragmentShader: `
  #include <fog_pars_fragment>
  varying vec2 p;
  float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.005837))));}
  float grain(vec2 v){
    vec2 a=floor(v),s=smoothstep(vec2(0.),vec2(1.),fract(v));
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),s.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),s.x),s.y);
  }
  void main(){
   vec2 t=p/vec2(1.82,1.15);
   t.x+=.5*mod(floor(t.y),2.);
   float r=length(p);
   float f=grain(p*.73)+.42*grain(p*3.)+.17*grain(p*13.);
   vec2 line=abs(fract(t)-.5);
   float v=.64+.27*hash(floor(t))+.24*f-.3*smoothstep(.482,.5,max(line.x,line.y));
   vec3 col=mix(vec3(.062,.166,.165),vec3(.157,.282,.222),f*.74)*v;
   col*=1.-.57*smoothstep(5.,13.,r);
   col=mix(col,vec3(.028,.09,.053)*f,smoothstep(12.5,13.2,r));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`,
    }),
  )
  floor.rotation.x = -Math.PI / 2
  root.add(floor)
  const gold = 0xffd177,
    jade = 0x72fadc
  function ring(radius: number, width: number, color: number) {
    const mesh = new T.Mesh(
      new T.RingGeometry(radius - width, radius, 144),
      new T.MeshBasicMaterial({ color }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = 0.008
    root.add(mesh)
  }
  ring(12, 0.085, gold)
  ring(12.38, 0.034, jade)
  ring(11.72, 0.024, gold)
  // Timber palisade, sentry platforms and the chief's pennants.
  for(let i=0;i<90;i++){
    const a=i*Math.PI/45,x=Math.sin(a)*14,z=Math.cos(a)*14
    if(z>2 || Math.abs(x)<3.4)continue
    const height=2.47+Math.sin(i*4.5)*.22
    box(x,height/2,z,.905,height,.36,i%2?0x6a412c:0x795039,a)
    for(const y of [.64,1.95])box(x*.98,y,z*.98,1.04,.153,.186,0x493328,a)
    if(i%9===0){
     box(x,2,z,.146,4,.14,0x56301e)
     box(x,3.2,z,.95,1.32,.089,0x942f23,a)
     box(x,3.2,z,.452,.452,.103,amber,a,.785)
    }
  }
  for(const sign of signs){
    for(const side of signs)for(const d of signs)
      box(sign*7+side*1.13,2.5,-13+d*1.12,.274,5,.274,0x572d1e)
    box(sign*7,3,-13,3,.39,3,0x71452c)
    for(let k=0;k<4;k++)box(sign*7,5+.23*k,-13,3.72-.66*k,.25,3.73-.66*k,0x29303e)
    box(sign*7,3.65,-11.875,2.8,.24,.22,0x603822)
  }
  // Keep the southern foreground low for the chase camera.
  for (let i = 0; i < 960; i++) {
    const a = rand() * 6.283,
      r = 12.64 + rand() * 12,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    const h = 0.16 + rand() * 0.41
    box(
      x,
      h * 0.35,
      z,
      0.12,
      h,
      0.13,
      rand() < 0.6 ? 0x427f52 : 0x75ab55,
      a,
      0.4,
    )
    if (i % 4 === 0)
      box(x, h * 0.75, z, 0.17, 0.13, 0.17, i % 8 ? gold : 0xd58888, a)
  }
  for (let i = 0; i < 210; i++) {
    const a = rand() * 6.283,
      r = 14 + rand() * 26,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    if ((z > 0 && Math.abs(x) < 15) || (Math.abs(x) < 4 && z < 0)) continue
    const h = 5 + rand() * 11
    if (i % 4 === 0) {
      box(x, h * 0.5, z, 1.4, h, 1.4, 0x442e30, a)
      for (let j = 0; j < 8; j++)
        box(
          x + rand() * 5 - 2.5,
          h * 0.8 + rand() * 3,
          z + rand() * 4 - 2,
          4,
          2.3,
          3.6,
          j % 2 ? 0x15543c : 0x277548,
          a,
        )
    } else {
      box(x, h * 0.5, z, 0.21, h, 0.21, 0x557938)
      for (let j = 1; j < h; j++) {
        box(x, j, z, 0.24, 0.09, 0.24, 0x293e21)
        if (j > 3)
          box(x + 0.51 * Math.sin(j), j, z, 1.23, 0.14, 0.52, 0x528d4b, a, 0.38)
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = 13.1 * Math.sin(a),
      z = 13.1 * Math.cos(a)
    const y = z > 0 ? 0.35 : 1.52
    box(x, y / 2, z, 0.4, y, 0.4, 0x455352, a)
    box(x, y, z, 0.71, 0.16, 0.71, 0x222e34, a)
    box(x, y + 0.3, z, 0.41, 0.5, 0.41, amber, a)
    box(x, y + 0.6, z, 0.82, 0.16, 0.82, 0x293d44, a)
    box(x, y + 0.74, z, 0.48, 0.18, 0.48, 0x293d44, a)
  }
  for (const s of signs) {
    box(s * 3, 3, -16, 0.68, 6, 0.68, 0x913524)
    for (const y of [0.51, 4.42, 5.7])
      box(s * 3, y, -16, 0.83, 0.33, 0.83, amber)
    box(s * 4, 3.57, -16, 0.59, 0.86, 0.59, 0xef6424)
    box(s * 4, 3.04, -16, 0.28, 0.27, 0.28, amber)
  }
  for (const y of [4.3, 5.6]) box(0, y, -16, 9, 0.38, 0.61, 0xa6402a)
  for (let i = -13; i <= 13; i++) {
    const y = 6 + 0.004 * i * i
    box(i * 0.41, y, -16, 0.42, 0.3, 2.76, 0x1d3845)
    box(i * 0.41, y - 0.17, -14.6, 0.42, 0.12, 0.22, amber)
  }
  box(0, 5.03, -15.67, 2.1, 1.18, 0.22, 0x203331)
  box(0, 5.03, -15.52, 0.65, 0.65, 0.12, amber, 0, 0.785)
  root.add(finish())
  return () => {
    scene.background = oldSky
    scene.fog = oldFog
    root.removeFromParent()
    root.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose()
        obj.material.dispose()
      }
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (obj instanceof T.DirectionalLight) obj.dispose()
    })
  }
}
