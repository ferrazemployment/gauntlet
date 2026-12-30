import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {powers} from '../src/scene/stones/powers.ts'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const folder='reports/marco-5'
mkdirSync(folder,{recursive:true})
try{
 for(const [target,width,height] of [['tauri-avatar',396,600],['web-desktop',960,680],['mobile',390,760]]){
  const dir=resolve('dist',target)
  const p=await browser.newPage({viewport:{width,height}})
  const errors=[],states=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(-900))}})
  await p.route('**/*',route=>{
   const url=new URL(route.request().url())
   const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
   if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
   return route.fulfill({path:file})
  })
  await p.goto('https://manopla.test/')
  await p.waitForSelector('canvas[data-telemetry]',{timeout:60000})
  await p.keyboard.press('r')
  await p.keyboard.press('c')
  await p.evaluate(async()=>{
   const real=requestAnimationFrame,queue=[]
   window.requestAnimationFrame=fn=>queue.push(fn)
   let now=await new Promise(r=>real(r))
   window.nextFrame=()=>new Promise(resolve=>real(resolve))
   window.tick=ms=>{
    now+=ms
    for(const fn of queue.splice(0))fn(now)
    const {focus,power,drawCalls,triangles,orbitTime}=JSON.parse(document.querySelector('canvas').dataset.telemetry)
    return {focus,power,drawCalls,triangles,orbitTime}
   }
  })
  const tick=async ms=>p.evaluate(ms=>window.tick(ms),ms)
  const idle=await tick(500)
  const clips=[]
  for(const [i,id] of powers.entries()){
   await p.keyboard.press(String(i+1))
   const start=await tick(330)
   const peak=await tick(900)
   assert.equal(peak.focus,'stone:'+id)
   assert.equal(peak.power.index,i)
   assert.equal(peak.power.phase,'active')
   if(i===5)assert.ok(peak.orbitTime<start.orbitTime)
   const image=await p.screenshot({omitBackground:true})
   if(target==='tauri-avatar'){
    const raw=await sharp(image).ensureAlpha().raw().toBuffer()
    assert.equal(raw[3],0)
    assert.equal(await p.locator('dialog').count(),0)
    clips.push({input:await sharp(image).flatten({background:'#100e15'}).resize(280,424).png().toBuffer(),left:i%3*280,top:Math.floor(i/3)*424})
   }
   await sharp(image).webp({quality:92}).toFile(folder+'/'+target+'-'+id+'.webp')
   const fade=await tick(1450)
   const end=await tick(900)
   assert.equal(fade.power.phase,'fading')
   assert.equal(end.power,null)
   states.push({id,start,peak,fade,end})
   assert.deepEqual(errors,[])
   console.log(target,id,peak.drawCalls,peak.triangles)
  }
  if(clips.length)await sharp({create:{width:840,height:848,channels:3,background:'#100e15'}}).composite(clips).webp({quality:94}).toFile(folder+'/poderes.webp')
  let perf
  if(process.argv.includes('--perf')&&target==='tauri-avatar'){
   // Measure actual frame delivery separately from the stepped gesture clock.
   const measure=()=>p.evaluate(async()=>{
    const samples=[]
    let last=await window.nextFrame()
    for(let i=0;i<24;i++){
     window.tick(40)
     const t=await window.nextFrame()
     if(i>=4)samples.push(t-last)
     last=t
    }
    const ms=samples.reduce((sum,v)=>sum+v,0)/samples.length
    return {count:samples.length,ms,fps:1000/ms,p1:1000/Math.max(...samples)}
   })
   const rest=await measure()
   await p.keyboard.press('1')
   await tick(840)
   perf={rest,power:await measure()}
   console.log(perf)
  }
  writeFileSync(folder+'/'+target+'.json',JSON.stringify({idle,states,errors,perf},null,2)+'\n')
  await p.close()
 }
}finally{await browser.close()}
