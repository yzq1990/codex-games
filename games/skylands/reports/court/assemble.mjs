import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'

const server = await createServer({ server: { port: 5329 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const temp = mkdtempSync(tmpdir() + '/skylands-')
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + '?trial')
  await page.waitForSelector('#hint[data-layer]')
  const layouts = await page.evaluate(async () => {
    const { relief } = await import('/src/core/relief.ts')
    const {court}=await import('/data/layers/court.ts')
    const {x,z,width,depth,main,wings}=court
    const root=relief('sky',()=>{})
    root.userData.refresh({position:{x,z}})
    const layout=Object.fromEntries([main,...wings].map(h=>[h.name,[]]))
    layout['宫墙与庭院']=[]
    for (const mesh of [root,...root.children]){
      for(let j=0;j<mesh.count;j++){
        const m=Array.from(mesh.instanceMatrix.array.subarray(16*j,16*j+16))
        m[12]-=x
        const hall=[main,...wings].find(h=>Math.abs(h.x-m[12])<h.width/2 && Math.abs(h.z-m[14])<h.depth/2)
        m[14]-=z
        if(Math.abs(m[12])>width/2 || Math.abs(m[14])>depth/2 || (mesh===root && m[13]<-.15))continue
        const color=mesh===root?Array.from(mesh.instanceColor.array.subarray(j*3,j*3+3)):null
        layout[hall?.name??'宫墙与庭院'].push([mesh.name.replace(/Far$/,''),m,color])
      }
    }
    return layout
  })
  const input = temp + '/layout.json'
  writeFileSync(input, JSON.stringify(layouts))
  execFileSync(
    '/Applications/Blender.app/Contents/MacOS/Blender',
    [
      '-b',
      '-t',
      '2',
      '--python-exit-code',
      '1',
      '-P',
      'reports/court/assemble.py',
      '--',
      input,
    ],
    { stdio: 'inherit' },
  )
} finally {
  await browser.close()
  await server.close()
  rmSync(temp, { recursive: true })
}
