import {chromium} from 'playwright-core'
import {createServer} from 'vite'
const server=await createServer({server:{port:5284}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 await page.goto(server.resolvedUrls.local[0])
 await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {relief}=await import('/src/core/relief.ts')
  const {garden}=await import('/data/layers/garden.ts')
  const renderer=new T.WebGLRenderer({antialias:true})
  renderer.setSize(1440,960)
  const scene=new T.Scene()
  const ground=relief('surface')
  ground.position.set(0,0,0)
  const sun=new T.DirectionalLight(0xffe8bd,2.25)
  sun.position.set(5,9,5)
  scene.add(ground,sun,new T.HemisphereLight(0xfff9ea,0xb8bacf,1.85))
  scene.background=new T.Color(0xd4ebdf)
  scene.fog=new T.Fog(0xd4ebdf,32,76)
  renderer.setScissorTest(true)
  for(const [i,site] of garden.slice(0,4).entries()){
   const {x,z,name}=site
   const camera=new T.PerspectiveCamera(46,1.5,.1,150)
   const front=-Math.sign(z)
   const range=[17,21,27,19][i]
   camera.position.set(x+range*.28,range*(i===3?.78:.54),z+front*range)
   camera.lookAt(x,[3,3.7,8,1][i],z)
   const a=i%2*720,b=i<2?480:0
   renderer.setViewport(a,b,719,479)
   renderer.setScissor(a,b,719,479)
   renderer.render(scene,camera)
  }
  const img=document.createElement('img')
  img.src=renderer.domElement.toDataURL()
  img.style='position:fixed;inset:0;z-index:99999;width:1440px;height:960px'
  document.body.append(img)
  await img.decode()
 })
 await page.screenshot({path:'reports/garden/views.png'})
}finally{await browser.close();await server.close()}
