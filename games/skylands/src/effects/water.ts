import * as T from 'three'
import { river, valley } from '../../data/layers/valley.ts'

// One ribbon follows the banks, the other bends over the lip of the cliff.
// Coordinates stay local when the lift aligns the two islands.
function ribbons() {
  const points: number[] = [],
    coords: number[] = [],
    indices: number[] = []
  function row(
    first: boolean,
    x: number,
    y: number,
    z: number,
    half: number,
    fall: number,
  ) {
    const i = points.length / 3
    for (const s of [-1, 1]) {
      points.push(
        x + (fall >= 0 ? s * half : 0),
        y,
        z + (fall >= 0 ? 0 : s * half),
      )
      coords.push(s, half, fall)
    }
    if (!first) indices.push(i - 2, i - 1, i, i - 1, i + 1, i)
  }
  for (let x = valley.riverStart; x <= valley.riverEnd; x += 0.25) {
    const { z, half } = river(x)
    row(x === valley.riverStart, x, 0.055, z, half, -1)
  }
  for (let i = 0; i <= 48; i++) {
    const t = i / 48
    row(
      i === 0,
      -100,
      21 * (1 - t * t),
      -76 + 7 * t,
      3.5 + 0.29 * Math.sin(7 * t) + 0.55 * t,
      t,
    )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('bank', new T.Float32BufferAttribute(coords, 3))
  geo.setIndex(indices)
  return geo
}

const noise = `
  float hash(vec2 p) {
    vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float grain(vec2 p) {
    vec2 a=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
               mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
  }
`

// Sky and distant ridge reflections from the perturbed view ray. No second scene pass.
const fragment = `
  uniform float clock;
  varying vec3 site, eye, shore;
  #include <fog_pars_fragment>
  ${noise}
  vec3 current() {
    vec2 p=site.xz;
    float distanceToBank=(1.-abs(shore.x))*shore.y;
    float depth=smoothstep(0.,5.,distanceToBank);
    vec2 flow=p-vec2(clock*.72,0.);
    float flowNoise=grain(flow*vec2(.58,2.7));
    float sparkle=grain(flow*vec2(2.3,10.)+flowNoise*.7);
    float slant=sin(p.x*.94+sin(p.y*3.-clock*1.4));
    vec3 n=normalize(vec3(.12*(flowNoise-.5)+.028*slant,1.,
       .17*(sparkle-.5)+.048*cos(p.y*6.+clock*2.+flowNoise*3.)));
    vec3 view=normalize(eye);
    vec3 reflected=reflect(-view,n);
    float facing=clamp(dot(n,view),0.,1.);
    float fresnel=.055+.85*pow(1.-facing,3.);
    float ridge=.26*grain(reflected.xz*8.)+.14*grain(reflected.xz*31.);
    vec3 sky=mix(vec3(.68,.83,.93),vec3(.22,.49,.79),smoothstep(.3,1.,reflected.y));
    vec3 env=mix(vec3(.066,.17,.16),sky,smoothstep(ridge-.1,ridge+.03,reflected.y));
    vec3 bed=mix(vec3(.20,.54,.39),vec3(.013,.225,.232),depth);
    bed*=.77+.24*grain(p*.32)+.18*flowNoise;
    vec3 color=mix(bed,env,fresnel);
    vec3 sun=normalize(vec3(-.59,.83,-.37));
    color+=vec3(1.,.95,.72)*pow(max(dot(reflected,sun),0.),260.)*2.;
    color+=.20*smoothstep(.76,1.,sparkle)*vec3(.62,.95,1.);
    float wash=distanceToBank+.25*flowNoise+.1*slant;
    float foam=(1.-smoothstep(.14,.54,wash))*smoothstep(.15,.8,sparkle);
    float pool=length((p-vec2(-100.,-69.))*vec2(.64,1.));
    float splash=pool+.47*flowNoise+.6*sparkle;
    foam+=1.-smoothstep(2.5,4.1,splash);
    foam+=.55*(1.-smoothstep(3.,6.,pool))*smoothstep(.65,1.,sin(pool*9.-clock*6.+flowNoise));
    return mix(color,vec3(.73,.97,.96),clamp(foam,0.,.97));
  }
  vec3 cascade() {
    vec2 p=vec2(site.x+.07*sin(site.y*.87+clock),shore.z-clock*.42);
    float strands=grain(p*vec2(6.,5.));
    float sheet=grain(p*vec2(1.4,2.))+.24*strands;
    if(abs(shore.x)>.925+.1*strands)discard;
    vec3 water=mix(vec3(.075,.40,.49),vec3(.67,.90,.92),sheet);
    return mix(water,vec3(1.),.64*smoothstep(.57,.96,strands)+.32*smoothstep(.7,1.,shore.z));
  }
  void main() {
    gl_FragColor=vec4(shore.z<0.?current():cascade(),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

export function water(root: T.InstancedMesh): void {
  const clock = { value: 0 }
  const uniforms = { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock }
  const material = new T.ShaderMaterial({
    uniforms,
    fog: true,
    side: T.DoubleSide,
    fragmentShader: fragment,
    vertexShader: `
      attribute vec3 bank;
      varying vec3 site, eye, shore;
      #include <fog_pars_vertex>
      void main(){
        shore=bank;
        site=position;
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
  })
  const mesh = new T.InstancedMesh(ribbons(), material, 1)
  mesh.name = 'river'
  // Reuse time in the spray pass. Small billboards rise and vanish at the foot.
  const sprayMaterial = new T.ShaderMaterial({
    uniforms,
    fog: true,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float clock;
      varying vec2 vUv;
      varying float fade;
      #include <fog_pars_vertex>
      void main(){
        float id=float(gl_InstanceID);
        float phase=fract(clock*.47+id*.618);
        vec3 anchor=vec3(-100.+3.65*sin(id*2.6)+phase*sin(id),
          .27+phase*(1.62+sin(id*.77)), -69.+phase*1.75+cos(id*3.2));
        vec4 mvPosition=modelViewMatrix*vec4(anchor,1.);
        mvPosition.xy+=position.xy*(1.4+2.6*phase);
        gl_Position=projectionMatrix*mvPosition;
        fade=sin(phase*3.14159);
        vUv=uv;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float fade;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(.85,.98,1.,.29*fade*(1.-smoothstep(.05,.5,length(vUv-.5))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const mist = new T.InstancedMesh(new T.PlaneGeometry(), sprayMaterial, 42)
  mist.name = 'mist'
  mist.boundingSphere = new T.Sphere(new T.Vector3(-100, 1, -68), 8)
  mesh.add(mist)
  root.add(mesh)
  mesh.onBeforeRender = mist.onBeforeRender = () => {
    clock.value = performance.now() * 0.001
  }
  root.addEventListener('dispose', () => {
    mesh.removeFromParent()
    for (const pass of [mist, mesh]) {
      pass.geometry.dispose()
      pass.material.dispose()
      pass.dispose()
    }
  })
}
