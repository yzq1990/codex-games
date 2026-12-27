import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const server = await createServer({ server: { port: 5284 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 1650, height: 1200 },
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#levels button')
  for (const plan of [false, true]) {
    await page.evaluate(async (plan) => {
      const T = await import('/node_modules/three/build/three.module.js')
      const { relief } = await import('/src/core/relief.ts')
      const { court } = await import('/data/layers/court.ts')
      const renderer = new T.WebGLRenderer({ antialias: true })
      renderer.setSize(1650, 1200)
      const scene = new T.Scene()
      scene.background = new T.Color(0xc7dfeb)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      const { x, z } = court
      const ground = relief('sky', () => {})
      ground.position.set(0, 0, 0)
      const sun = new T.DirectionalLight(0xffecc9, 2.5)
      sun.position.set(x - 50, 90, z + 26)
      sun.target.position.set(x, 0, z)
      sun.castShadow = true
      sun.shadow.mapSize.set(2048, 2048)
      sun.shadow.normalBias = 0.05
      Object.assign(sun.shadow.camera, {
        left: -80,
        right: 80,
        top: 80,
        bottom: -80,
      })
      sun.shadow.camera.updateProjectionMatrix()
      scene.add(
        ground,
        sun,
        sun.target,
        new T.HemisphereLight(0xd6ebff, 0xc9b8a9, 1.7),
      )
      const h = plan ? 46 : 49,
        w = (h * 1650) / 1200
      const camera = new T.OrthographicCamera(-w, w, h, -h, 0.1, 350)
      camera.position.set(x + (plan ? 0 : 29), 130, z + (plan ? 0.001 : 110))
      camera.lookAt(x, plan ? 0 : 5, z)
      ground.userData.refresh({ position: { x, z } })
      renderer.render(scene, camera)
      const canvas = document.createElement('canvas')
      canvas.width = 1650
      canvas.height = 1200
      const ctx = canvas.getContext('2d')
      ctx.drawImage(renderer.domElement, 0, 0)
      if (plan) {
        ctx.textAlign = 'center'
        ctx.font = 'bold 22px sans-serif'
        for (const hall of [court.main, ...court.wings]) {
          const px = 825 + (hall.x * 825) / w,
            py = 600 + ((hall.z - z) * 600) / h
          ctx.fillStyle = hall === court.main ? '#822d1c' : '#102e33'
          ctx.fillRect(px - 58, py - 22, 116, 44)
          ctx.strokeStyle = '#f5c477'
          ctx.strokeRect(px - 58, py - 22, 116, 44)
          ctx.fillStyle = '#fff1cb'
          ctx.fillText(hall.name, px, py + 8)
        }
      }
      canvas.style =
        'position:fixed;inset:0;z-index:99999;width:1650px;height:1200px'
      document.body.append(canvas)
      renderer.dispose()
    }, plan)
    await page.screenshot({
      path: 'reports/court/' + (plan ? 'plan' : 'view') + '.png',
    })
  }
} finally {
  await browser.close()
  await server.close()
}
