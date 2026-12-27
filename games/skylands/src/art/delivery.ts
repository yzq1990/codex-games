import * as T from 'three'

// Schedule in village time, so waiting, reloading and leaving the region agree.
export function deliveryAt(minutes: number, delivered: boolean) {
  if (delivered || minutes < 1020 || minutes >= 1140) return null
  const loaded = minutes < 1080
  const along = 1 - Math.abs(minutes - 1080) / 60
  return { x: -35.15, z: -12 - 37 * along, loaded }
}

export function porter(root: T.InstancedMesh) {
  // Use the terrain's shared geometry and material, with greens last so the
  // return trip can reuse the same instance buffer with a smaller draw count.
  const mesh = new T.InstancedMesh(root.geometry, root.material, 64)
  mesh.name = '桂婶家的阿满'
  mesh.visible = false
  mesh.castShadow = mesh.receiveShadow = true
  const matrix = new T.Matrix4()
  let count = 0
  function part(x:number, y:number, z:number, w:number, h:number, d:number, color:number) {
    mesh.setMatrixAt(count, matrix.makeScale(w,h,d).setPosition(x,y,z))
    mesh.setColorAt(count++, new T.Color(color))
  }
  const ink = 0x30273a, coat = 0x875238, rope = 0x5e3520
  for (const s of [-1,1]) {
    part(.135*s,.25,0,.19,.5,.25,ink)
    part(.135*s,.08,.04,.22,.14,.34,0x28202b)
    part(.14*s,1.37,.245,.055,.09,.04,ink)
    part(.34*s,1.01,0,.18,.29,.34,coat)
    part(.36*s,1.12,.16,.13,.14,.14,0xd9935e)
    const x = .98*s
    for (const side of [-1,1]) part(x+.21*side,.87,.08,.028,.74,.036,rope)
    for (let i=0;i<5;i++) {
      const width = .45 + i*.036
      part(x,.31+i*.067,.08,width,.074,width,i%2 ? 0xaa6934 : 0xd99b47)
    }
    part(x,.65,.08,.57,.02,.57,rope)
  }
  part(0,.79,0,.57,.75,.4,coat)
  part(0,.73,0,.59,.1,.42,0x282e40)
  part(0,1.35,0,.5,.45,.47,0xe4a26e)
  part(0,1.55,0,.55,.14,.51,ink)
  part(0,1.65,0,.29,.12,.35,ink)
  part(0,1.65,0,.32,.05,.37,0x9f4930)
  part(0,1.21,.08,2.6,.06,.09,0xdfa34f)
  const empty = count
  for (const s of [-1,1])
    for (let i=-1;i<=1;i++)
      for (let j=-1;j<=1;j++)
        part(.98*s+i*.17,.72,.08+j*.17,.16,(i+j)%2?.16:.25,.17,i*j?0x59903d:0x97b946)
  root.add(mesh)
  root.addEventListener('dispose', () => {
    mesh.removeFromParent()
    mesh.dispose()
    delete root.userData.delivery
  })
  root.userData.delivery = (minutes:number, delivered:boolean) => {
    const trip = deliveryAt(minutes, delivered)
    mesh.visible = !!trip
    if (!trip) return
    mesh.position.set(trip.x,.06+.043*Math.abs(Math.sin(minutes*2.8)),trip.z)
    mesh.rotation.y = trip.loaded ? Math.PI : 0
    mesh.rotation.z = .035*Math.sin(minutes*2.8)
    mesh.count = trip.loaded ? count : empty
    return trip
  }
}
