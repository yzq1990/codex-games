// Rasterise the original vector at each native size. No upsampling.
import { chromium } from 'playwright-core'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const art = fileURLToPath(new URL('./art/', import.meta.url))
await mkdir(art,{recursive:true})
const svg = await readFile(new URL('./emblem.svg', import.meta.url),'utf8')
const browser = await chromium.launch({channel:'chrome'})
const png = new Map()
try {
  const page = await browser.newPage()
  await page.setContent('<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>'+svg)
  for(const size of [16,24,32,48,64,128,256,512,1024]) {
    await page.setViewportSize({width:size,height:size})
    png.set(size, await page.screenshot({omitBackground:true}))
  }
  await page.setViewportSize({width:184,height:184})
  await page.addStyleTag({content:'body{background:#102b33}'})
  await page.screenshot({type:'jpeg',quality:97,path:art+'community.jpg'})
} finally { await browser.close() }

await writeFile(art+'icon.png',png.get(512))
const sizes = [16,24,32,48,64,128,256]
const header = Buffer.alloc(6 + sizes.length * 16)
header.writeUInt16LE(1,2)
header.writeUInt16LE(sizes.length,4)
let offset = header.length
for (const [i, s] of sizes.entries()) {
  const at = 6 + i * 16
  header[at] = header[at+1] = s % 256
  header.writeUInt16LE(1,at+4)
  header.writeUInt16LE(32,at+6)
  header.writeUInt32LE(png.get(s).length,at+8)
  header.writeUInt32LE(offset,at+12)
  offset += png.get(s).length
}
await writeFile(art+'Skylands.ico',Buffer.concat([header,...sizes.map(s=>png.get(s))]))

function chunk(name, bytes) {
  const tag = Buffer.alloc(8)
  tag.write(name)
  tag.writeUInt32BE(bytes.length+8,4)
  return Buffer.concat([tag,bytes])
}
const icons = {icp4:16,icp5:32,icp6:64,ic07:128,ic08:256,ic09:512,ic10:1024,ic11:32,ic12:64,ic13:256,ic14:512}
await writeFile(art+'Skylands.icns',chunk('icns',Buffer.concat(
  Object.entries(icons).map(([name,s])=>chunk(name,png.get(s)))
)))
