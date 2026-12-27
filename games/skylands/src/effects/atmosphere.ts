import { court } from '../../data/layers/court.ts'
import { valley } from '../../data/layers/valley.ts'
import * as T from 'three'
import { climate, worldMinutes } from './weather.ts'
import type { LayerId } from '../../contracts/world.ts'

// Render at the far plane after opaque terrain. Only gaps between the islands
// need to shade the cloud sea. World-space sampling gives it parallax.
function horizon(layer: LayerId, direction: T.Vector3) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      sunDirection: { value: direction },
      day: { value: 1 },
      dusk: { value: 0 },
      overcast: { value: 0 },
      wind: { value: new T.Vector2() },
      island: { value: layer === 'sky' },
      cave: { value: layer === 'depths' },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.)).xyww;
      }
    `,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 sunDirection;
      uniform bool island, cave;
      uniform float day, dusk, overcast;
      uniform vec2 wind;
      float hash(vec2 p) {
        vec3 v = fract(p.xyx * vec3(.1031,.1030,.0973));
        v += dot(v, v.yzx + 33.33);
        return fract((v.x + v.y) * v.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                   mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
      }
      float mist(vec2 p) {
        float v=0., gain=.52;
        for(int i=0;i<5;i++) {
          v += gain * noise(p);
          p = mat2(1.6,1.25,-1.25,1.6)*p+17.3;
          gain *= .49;
        }
        return v;
      }
      vec3 landscape(vec3 d) {
        if(cave) {
          float stone=mist(vec2(atan(d.z,d.x)*8.,d.y*5.));
          return mix(vec3(.006,.02,.035),vec3(.012,.046,.057),stone);
        }
        float glare = max(dot(d,sunDirection),0.);
        vec3 tint = mix(vec3(.14,.22,.45), vec3(1.), day);
        tint = mix(tint, vec3(1.,.52,.32), dusk*.7);
        tint = mix(tint, vec3(.43,.55,.63), overcast);
        vec3 haze = island ? vec3(.81,.83,.71) : vec3(.82,.83,.69);
        haze = mix(vec3(.025,.055,.14), haze, day);
        haze = mix(haze,vec3(1.,.38,.15),dusk);
        haze = mix(haze,vec3(.31,.43,.55),overcast);
        vec3 high = mix(vec3(.002,.006,.036),vec3(.075,.31,.65),day);
        high = mix(high,vec3(.17,.25,.33),overcast);
        vec3 col = mix(haze,high,smoothstep(-.1,.72,d.y));
        if(day < 1. && d.y>0.) {
          vec2 coord = d.xz / (d.y + 1.) * 136.;
          float seed = hash(floor(coord));
          float stars = smoothstep(.91,.99,seed) *
            (1.-smoothstep(.015,.104,length(fract(coord)-.5)));
          col += vec3(.68,.8,1.)*stars*smoothstep(.01,.18,d.y)*(1.-day);
        }
        vec3 glow = mix(vec3(.4,.66,1.),vec3(1.,.76,.43),day);
        glow = mix(glow,vec3(1.,.38,.07),dusk);
        float disc = smoothstep(.9974,.9979,glare);
        col += (1.-overcast) * (
          glow * (.2*pow(glare,9.) + .51*pow(glare,145.)) +
          mix(vec3(.59,.88,1.),vec3(1.35,1.04,.59),max(day,dusk))*disc);
        if(d.y>0.) {
          vec2 uv = d.xz / (d.y+.09) + cameraPosition.xz * .002 + wind;
          float cloud = mist(uv*1.45);
          vec3 vapor = mix(vec3(.04,.072,.14),vec3(1.,.98,.94),day);
          vapor = mix(vapor,vec3(1.,.62,.39),dusk);
          vapor = mix(vapor,vec3(.13,.19,.29),overcast);
          col = mix(col,vapor,.82*smoothstep(.46-overcast*.28,.78,cloud));
        }
        if(d.y<.15 && d.y>-.5) {
          vec2 p = d.xz + cameraPosition.xz*.00025;
          for(int i=0;i<3;i++) {
            float k = float(i);
            float ridge = .25*mist(p*7.+k*57.)-.14-.085*k;
            float veil = smoothstep(0.,.32,ridge-d.y);
            vec3 rock = mix(vec3(.37,.56,.67),vec3(.13,.29,.33),k*.4);
            col = mix(col,mix(rock*tint,haze,veil),smoothstep(ridge-.005,ridge,d.y)*-1.+1.);
          }
        }
        if(d.y<-.06) {
          vec2 uv = (cameraPosition.xz + d.xz * (cameraPosition.y+50.) / -d.y)*.026;
          float n = mist(uv);
          vec3 base = vec3(.089,.22,.195);
          vec3 bank = mix(base, vec3(.26,.38,.195),smoothstep(.26,.74,n));
          float shade = n - mist(uv+.11*sunDirection.xz);
          bank += .5 * shade;
          col = mix(col,bank*tint,smoothstep(.06,.46,-d.y));
        }
        return col;
      }
      void main() {
        gl_FragColor = vec4(landscape(normalize(ray)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const dome = new T.Mesh(new T.BoxGeometry(2, 2, 2), material)
  dome.frustumCulled = false
  dome.renderOrder = 1000
  return dome
}

// One batch wraps around the camera. World-space streaks move with the wind,
// retaining parallax while walking. Keep a fixed geometry count in fair weather.
function shower(island: boolean) {
  const roofs = island
    ? [court.main, ...court.wings].map((h) => ({ ...h, x: court.x + h.x }))
    : [valley.summit]
  const shelter = roofs
    .map(
      ({ x, z, width, depth }) =>
        `if(all(lessThan(abs(world.xz-vec2(${x.toFixed(3)},${z.toFixed(3)})),vec2(${(width / 2).toFixed(3)},${(depth / 2).toFixed(3)}))) && world.y < ${island ? '9.5' : '33.0'}) alpha=0.;`,
    )
    .join('\n')

  const points = new Float32Array(1800 * 6)
  let seed = 243
  const next = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (let i = 0; i < points.length; i += 6) {
    const x = next() * 32,
      y = next() * 20,
      z = next() * 32
    points.set([x, y, z, x, y, z], i)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(points, 3))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: { value: 0 }, strength: { value: 0 } },
    vertexShader: `
      uniform float clock, strength;
      varying float alpha;
      void main() {
        vec3 span = vec3(32.,20.,32.);
        vec3 velocity = vec3(2.3,-17.,.9);
        vec3 p = mod(position + velocity*clock - cameraPosition + span*.5,span)-span*.5;
        float distanceFade = smoothstep(1.,3.,length(p))*(1.-smoothstep(12.,16.,length(p)));
        float end = float(gl_VertexID % 2);
        alpha = strength * distanceFade * mix(.075,.47,end);
        vec3 world = cameraPosition + p + velocity * (.027 * end);
        ${shelter}
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        gl_FragColor = vec4(.78,.9,1.,alpha);
        #include <colorspace_fragment>
      }`,
  })
  const rain = new T.LineSegments(geometry, material)
  rain.name = '初夏阵雨'
  rain.frustumCulled = false
  return rain
}

export function atmosphere(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  layer: LayerId,
) {
  const cave = layer === 'depths'
  const island = layer === 'sky'
  const sun = new T.DirectionalLight(
    cave ? 0xffcc8a : island ? 0xffedcf : 0xffdda8,
    cave ? 1.55 : island ? 2.35 : 2.55,
  )
  const fill = new T.HemisphereLight(
    cave ? 0xd2c0aa : 0xd6ebff,
    cave ? 0x756bb7 : island ? 0xc9b8a9 : 0xb99a78,
    cave ? 1.1 : 1.65,
  )
  const direction = new T.Vector3(-0.59, 0.83, -0.37).normalize()
  const orbit = direction.clone()
  const dome = horizon(layer, orbit)
  const rain = cave ? null : shower(island)
  if (rain) scene.add(rain)
  const torch = cave ? new T.PointLight(0xffcc91, 24, 13, 1.6) : null
  if (torch) scene.add(torch)
  const previousFog = scene.fog
  const previousRender = scene.onBeforeRender
  const fog = (scene.fog = new T.FogExp2(
    cave ? 0x143640 : island ? 0xd6edff : 0xe6e6cc,
    cave ? 0.027 : island ? 0.011 : 0.008,
  ))
  sun.castShadow = true
  const shadow = sun.shadow
  const span = 50
  shadow.mapSize.set(1024, 1024)
  shadow.bias = -0.00022
  shadow.normalBias = 0.034
  Object.assign(shadow.camera, {
    left: -span / 2,
    right: span / 2,
    top: span / 2,
    bottom: -span / 2,
    near: 1,
    far: 145,
  })
  shadow.camera.updateProjectionMatrix()

  // Quantize in light space. Camera movement smaller than one shadow texel
  // must not keep changing the sample location on stationary roof tiles.
  const side = new T.Vector3()
    .crossVectors(T.Object3D.DEFAULT_UP, direction)
    .normalize()
  const up = new T.Vector3().crossVectors(direction, side)
  const texel = span / shadow.mapSize.x
  const center = sun.target.position
  const daylightFog = fog.color.clone()
  const nightFog = new T.Color(0x253755)
  const mist = new T.Color(0xa6bfca)
  const peach = new T.Color(0xffb689)
  const amber = new T.Color(0xff9d58)
  const silver = new T.Color(0xadc9ef)
  const sunDay = sun.color.clone()
  const skyDay = fill.color.clone()
  const clearDensity = fog.density
  let last = -1
  function illuminate() {
    const n = worldMinutes()
    if (!rain || last === n) return
    last = n
    const c = climate(n, layer)
    const a = (n * Math.PI) / 720
    const uniforms = dome.material.uniforms
    uniforms.day.value = c.daylight
    uniforms.dusk.value = c.twilight
    uniforms.overcast.value = c.rain
    uniforms.wind.value.set(Math.cos(a) * 1.7, Math.sin(a) * 1.2)
    // The noon sun and midnight moon share a low arc above the mountains.
    const altitude = -Math.cos(a)
    const rise = Math.abs(altitude)
    orbit.set(-Math.sin(a), rise * 0.42, -1.5).normalize()
    direction.set(-Math.sin(a), 0.55 + rise, -0.55).normalize()
    side.crossVectors(T.Object3D.DEFAULT_UP, direction).normalize()
    up.crossVectors(direction, side)
    sun.color.copy(silver).lerp(sunDay, c.daylight).lerp(amber, c.twilight)
    sun.intensity =
      (1.1 + c.daylight * (island ? 1.25 : 1.45)) * (1 - c.rain * 0.72)
    fill.color.copy(silver).lerp(skyDay, c.daylight)
    fill.intensity = 1.05 + 0.6 * c.daylight
    fog.color
      .copy(nightFog)
      .lerp(daylightFog, c.daylight)
      .lerp(peach, c.twilight)
      .lerp(mist, c.fog)
    fog.density = clearDensity + c.fog * 0.016
    rain.material.uniforms.strength.value = c.rain
  }
  function follow() {
    illuminate()
    if (rain) rain.material.uniforms.clock.value = performance.now() / 1000
    camera.getWorldDirection(center)
    if (torch) {
      torch.position.copy(center).multiplyScalar(9).add(camera.position)
      torch.position.y = 3
    }
    center.multiplyScalar(14).add(camera.position)
    center.y = cave || island ? 0 : Math.max(0, camera.position.y - 6)
    for (const axis of [side, up]) {
      const offset = center.dot(axis)
      center.addScaledVector(axis, Math.round(offset / texel) * texel - offset)
    }
    sun.position.copy(center).addScaledVector(direction, 80)
    sun.target.updateMatrixWorld()
    sun.updateMatrixWorld()
  }
  scene.add(dome, sun, sun.target, fill)
  follow()
  const before: T.Scene['onBeforeRender'] = function (...args) {
    previousRender.apply(scene, args)
    follow()
  }
  scene.onBeforeRender = before

  return () => {
    if (scene.onBeforeRender === before) scene.onBeforeRender = previousRender
    scene.fog = previousFog
    scene.remove(dome, sun, sun.target, fill)
    if (rain) {
      scene.remove(rain)
      rain.geometry.dispose()
      rain.material.dispose()
    }
    dome.geometry.dispose()
    dome.material.dispose()
    if (torch) {
      scene.remove(torch)
      torch.dispose()
    }
    sun.dispose()
    fill.dispose()
  }
}
