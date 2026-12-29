import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const log=[],errors=[],folder='reports/marco-3'
mkdirSync(folder,{recursive:true})
try{
 const p=await browser.newPage({viewport:{width:980,height:820}})
 const dir=resolve('dist/web-desktop')
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
  return route.fulfill({path:file})
 })
 await p.goto('https://manopla.test/')
 await p.waitForSelector('canvas[data-telemetry]')
 await p.keyboard.press('s')
 await p.mouse.move(355,405);await p.mouse.down();await p.mouse.move(750,388,{steps:4});await p.mouse.up()
 // Freeze only this test page, advancing the actual WebGL animation in
 // deterministic steps so captures always coincide with finger contact.
 await p.evaluate(async()=>{
  const real=window.requestAnimationFrame,queue=new Map()
  let now=0,id=100000
  window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id}
  window.cancelAnimationFrame=id=>queue.delete(id)
  now=await new Promise(r=>real(r))
  window.step=delta=>{
   while(delta>0){
    const ms=Math.min(delta,90);now+=ms;delta-=ms
    const tasks=[...queue.values()]
    queue.clear()
    tasks.forEach(fn=>fn(now))
   }
  }
 })
 const step=ms=>p.evaluate(ms=>window.step(ms),ms)
 const capture=async(name,delay,wide=false)=>{
  await step(delay)
  const clip=wide?{x:200,y:46,width:580,height:680}:{x:294,y:55,width:392,height:390}
  const frame=await p.screenshot({clip})
  await sharp(frame).webp({quality:94}).toFile(folder+'/'+name+'.webp')
  const state=await p.evaluate(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry))
  log.push({name,delay,action:state.action,assembly:state.assembly,angle:state.angle,triangles:state.triangles})
  return frame
 }
 const open=await capture('palma',600)
 await p.keyboard.press('f')
 const closed=await capture('punho',850)
 await p.keyboard.press('f');await step(900)
 await p.keyboard.press('e')
 const touch=await capture('contato',480)
 const strike=await capture('soltura',190)
 await capture('retorno',600)
 await p.keyboard.press('r');await p.keyboard.press('s')
 await step(500)
 await p.keyboard.press('a')
 await capture('separacao',820,true)
 await capture('desmontada',1250,true)
 await capture('remontagem',1650,true)
 await capture('travada',1230,true)
 await sharp({create:{width:784,height:780,channels:3,background:'#121212'}})
  .composite([open,closed,touch,strike].map((input,i)=>({input,left:392*(i%2),top:390*Math.floor(i/2)})))
  .png().toFile(folder+'/gestos.png')
 assert.equal(log.at(-1).assembly,'locked')
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(folder+'/rig.json',JSON.stringify({log,errors},null,2)+'\n')
 await browser.close()
}
