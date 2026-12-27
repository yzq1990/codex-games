import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const server = await createServer({ server: { port: 5284 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#levels button')
  await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { relief } = await import('/src/core/relief.ts')
    const { palaces } = await import('/src/core/palaces.ts')
    const renderer = new T.WebGLRenderer({ antialias: true })
    renderer.setSize(1600, 900)
    const scene = new T.Scene()

    const { atmosphere } = await import('/src/effects/atmosphere.ts')
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.setScissorTest(true)
    for (const [i, layer] of ['surface'].entries()) {
      const { x, z } = palaces[layer]
      const ground = relief(layer, () => {})
      ground.position.set(0, 0, 0)
      scene.add(ground)
      const camera = new T.PerspectiveCamera(46, 16 / 9, 0.1, 220)
      camera.position.set(-9, 38, -6)
      camera.lookAt(-44, 6, -86)
      ground.userData.refresh(camera)
      const release = atmosphere(scene, camera, layer)
      scene.fog.density = 0.006
      const sun = scene.children.find((o) => o.isDirectionalLight)
      Object.assign(sun.shadow.camera, {
        left: -78,
        right: 78,
        bottom: -78,
        top: 78,
      })
      sun.shadow.camera.updateProjectionMatrix()
      renderer.setViewport(0, 0, 1600, 900)
      renderer.setScissor(0, 0, 1600, 900)
      renderer.render(scene, camera)
      release()
      scene.remove(ground)
    }
    const img = document.createElement('img')
    img.src = renderer.domElement.toDataURL()
    img.style = 'position:fixed;inset:0;z-index:99999;width:1600px;height:900px'
    document.body.append(img)
    await img.decode()
  })
  await page.screenshot({ path: 'reports/valley/view.png' })
} finally {
  await browser.close()
  await server.close()
}
