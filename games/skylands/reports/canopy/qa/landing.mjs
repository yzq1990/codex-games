import {chromium} from 'playwright-core'
import {fileURLToPath} from 'node:url'
const browser=await chromium.launch({channel:'chrome'})
try{
for(const [width,height] of [[1440,900],[960,640]]){
 const page=await browser.newPage({viewport:{width,height}})
 await page.addInitScript(()=>sessionStorage.setItem('skylands.save',JSON.stringify({version:1,safeAnchor:{layer:'sky',id:'updraftLanding'},position:[238,0,0],yaw:0,openedChests:[],visitedRegions:[]})))
 await page.goto(process.argv[2]||'http://localhost:5306/?trial=lift')
 await page.locator('#hint[data-layer="sky"][data-state="接地"][data-x="238.000"]').waitFor({timeout:12000})
 await page.waitForTimeout(350)
 await page.screenshot({path:fileURLToPath(new URL(width+'-restore.png',import.meta.url))})
 await page.close()
}
}finally{await browser.close()}
