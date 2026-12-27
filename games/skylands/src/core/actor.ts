import { model } from './models.ts'
import * as T from 'three'

export function buildActor(scene: T.Scene, civilian = false) {
  const actor = new T.Group()
  const cube = new T.BoxGeometry()
  const material = new T.MeshStandardMaterial({ roughness: 0.87 })
  const ink = 0x211d30,
    jade = 0x124749,
    gold = civilian ? 0xd8b47c : 0xffc452
  const silk = civilian ? 0x387580 : 0xe2331c,
    shade = civilian ? 0x224455 : 0x9e1b21,
    skin = 0xffbd88
  const leather = new T.MeshStandardMaterial({ color: ink })
  const boots = [-1, 1].map((side) => {
    const boot = new T.Mesh(cube, leather)
    boot.scale.set(0.23, 0.38, 0.33)
    boot.position.set(side * 0.155, 0.19, 0)
    actor.add(boot)
    return boot
  })

  // 角色面向 -Z，背面朝 +Z。固定衣饰共享一次绘制。
  const blocks: T.Matrix4[] = []
  const colors: T.Color[] = []
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    tilt = 0,
  ) {
    blocks.push(
      new T.Matrix4()
        .makeRotationZ(tilt)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z),
    )
    colors.push(new T.Color(color))
  }

  // 交领、腰封与外袍
  part(0, 0.46, 0, 0.68, 0.28, 0.48, silk)
  part(0, 0.34, 0, 0.69, 0.055, 0.49, gold)
  part(0, 0.8, 0, 0.55, 0.46, 0.41, silk)
  part(0, 0.63, 0, 0.62, 0.125, 0.46, ink)
  part(0, 0.63, -0.24, 0.14, 0.1, 0.04, gold)
  part(0, 1.01, 0, 0.69, 0.105, 0.52, shade)
  part(0, 0.9, -0.22, 0.065, 0.38, 0.035, 0xffebc2, -0.78)
  for (const side of [-1, 1]) {
    part(side * 0.365, 0.8, 0, 0.205, 0.39, 0.37, silk)
    part(side * 0.365, 0.61, 0, 0.215, 0.09, 0.38, shade)
    part(side * 0.365, 0.57, 0, 0.22, 0.035, 0.39, gold)
    part(side * 0.365, 0.5, -0.04, 0.14, 0.11, 0.18, skin)
  }

  // 墨发、金冠与垂带。髻顶高 1.70 米。
  part(0, 1.24, -0.06, 0.61, 0.41, 0.49, skin)
  part(0, 1.28, 0.165, 0.69, 0.44, 0.33, ink)
  part(0, 1.435, 0, 0.7, 0.15, 0.67, ink)
  for (const side of [-1, 1]) {
    part(side * 0.134, 1.23, -0.31, 0.055, 0.1, 0.03, ink)
    part(side * 0.31, 1.27, -0.14, 0.085, 0.29, 0.29, ink)
  }
  part(0, 1.405, 0, 0.72, 0.05, 0.69, gold)
  part(0, 1.61, 0.055, 0.255, 0.18, 0.245, ink)
  part(0, 1.56, 0.055, 0.295, 0.08, 0.285, gold)
  part(0, 1.6, 0.055, 0.5, 0.035, 0.05, gold)
  part(-0.21, 1.24, 0.358, 0.085, 0.42, 0.035, silk, -0.45)

  // 入鞘长剑，从左腰斜跨至右肩。
  const angle = 0.91
  function sword(offset: number, width: number, length: number, color: number) {
    part(
      Math.sin(angle) * offset,
      0.776 + Math.cos(angle) * offset,
      0.405,
      width,
      length,
      0.095,
      color,
      -angle,
    )
  }
  if (civilian) {
    // Woven bamboo creel and shoulder straps.
    for (const side of [-1, 1]) {
      part(side*.205, .91, .25, .055, .37, .085, 0x513422, side*.18)
      part(side*.22, .72, .52, .035, .5, .035, 0x714323)
    }
    for (let row=0; row<8; row++)
      part(0, .5+row*.06, .4, .44+row*.019, .062, .31+row*.01,
        row%2 ? 0xc49355 : 0x95562f)
    part(0, .97, .4, .61, .06, .41, 0xe4b26a)
    part(0, 1, .4, .53, .012, .33, 0x533622)
  } else {
    sword(-0.19, 0.118, 1.12, jade)
    sword(-0.75, 0.13, 0.105, gold)
    sword(0.34, 0.13, 0.09, gold)
    sword(0.445, 0.36, 0.075, gold)
    sword(0.625, 0.085, 0.285, ink)
    sword(0.8, 0.115, 0.08, gold)
  }
  const produce = new T.InstancedMesh(cube, material, 9)
  for (let i=0; i<9; i++) {
    produce.setMatrixAt(i,new T.Matrix4().makeRotationZ((1-i%3)*.45)
      .scale(new T.Vector3(.12,.19+.07*(i%2),.1))
      .setPosition((i%3-1)*.162,1.055,.35+Math.floor(i/3)*.11))
    produce.setColorAt(i,new T.Color(i%2 ? 0x96bf49 : 0x4f8b39))
  }
  produce.visible = false
  actor.add(produce)
  const body = new T.InstancedMesh(cube, material, blocks.length)
  blocks.forEach((matrix, index) => {
    body.setMatrixAt(index, matrix)
    body.setColorAt(index, colors[index])
  })
  const hero = civilian ? null : model('hero')
  if (hero) {
    actor.add(hero)
    for (const boot of boots) {
      const shoe = model('boot')!
      boot.scale.set(1, 1, 1)
      boot.position.y = 0
      boot.geometry = shoe.geometry as T.BoxGeometry
      boot.material = shoe.material as T.MeshStandardMaterial
      boot.castShadow = true
      shoe.dispose()
    }
  } else actor.add(body)
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.53, 12),
    new T.MeshBasicMaterial({
      color: 0x172440,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  scene.add(actor, shadow)
  return {
    actor,
    produce,
    boots,
    shadow,
    dispose() {
      scene.remove(actor, shadow)
      shadow.geometry.dispose()
      shadow.material.dispose()
      if (hero) {
        hero.dispose()
        hero.geometry.dispose()
        ;(hero.material as T.Material).dispose()
        for (const boot of boots) {
          boot.geometry.dispose()
          boot.material.dispose()
        }
      }
      produce.dispose()
      body.dispose()
      material.dispose()
      leather.dispose()
      cube.dispose()
    },
  }
}
