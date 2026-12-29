import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const folder='reports/punho'
mkdirSync(folder,{recursive:true})
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const log=[],errors=[]
try{
 const before=process.argv.includes('--before')
 for(const [target,width,height] of [['web-desktop',820,940],['mobile',390,844],['tauri-avatar',540,600]]){
  if(before&&target!=='web-desktop')continue
  const p=await browser.newPage({viewport:{width,height}})
  const dir=resolve('dist',target)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',route=>{
   const url=new URL(route.request().url())
   const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
   if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
   return route.fulfill({path:file})
  })
  await p.goto('https://manopla.test/')
  await p.waitForSelector('canvas[data-telemetry]')
  // Drive the WebGL loop in fixed steps. Read the actual render buffer before
  // presentation so the saved frames contain only the transparent scene.
  await p.evaluate(async()=>{
   const real=requestAnimationFrame,queue=new Map()
   let id=100000
   window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id}
   window.cancelAnimationFrame=id=>queue.delete(id)
   let now=await new Promise(r=>real(r))
   const canvas=document.querySelector('canvas')
   window.tick=(delta,save)=>{
    now+=delta
    const tasks=[...queue.values()]
    queue.clear()
    tasks.forEach(fn=>fn(now))
    return save?canvas.toDataURL().split(',')[1]:JSON.parse(canvas.dataset.telemetry)
   }
  })
  const tick=ms=>p.evaluate(ms=>window.tick(ms,false),ms)
  const prefix=before?'antes':'depois'
  const capture=async (label,ms,crop)=>{
   const url=await p.evaluate(dt=>window.tick(dt,true),ms)
   const frame=sharp(Buffer.from(url,'base64'))
   if(target!=='web-desktop'){
    const {data,info}=await frame.clone().ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true})
    assert.ok(data.some(a=>a===255))
    // A transparent stone halo can reach the edge. Solid metal cannot.
    let edgeAlpha=0
    for(let i=0;i<info.height;i++)edgeAlpha=Math.max(edgeAlpha,data[i*info.width],data[(i+1)*info.width-1])
    assert.ok(edgeAlpha<13,target+' alpha na margem '+edgeAlpha)
    console.log(target,{edgeAlpha})
   }
   frame.flatten({background:'#141315'})
   if(crop)frame.extract(crop)
   await frame.webp({quality:94}).toFile(folder+'/'+prefix+'-'+label+'.webp')
   const {angle,assembly,drawCalls,triangles}=await tick(1)
   log.push({target,label,angle,assembly,drawCalls,triangles})
  }
  await p.keyboard.press('r')
  await p.keyboard.press('s')
  await tick(600)
  if(target!=='web-desktop'){
   assert.equal(await p.locator('dialog').count(),0)
   await p.keyboard.press('a')
   for(let i=0;i<10;i++)await tick(200)
   await capture(target,100)
   assert.equal(log.at(-1).assembly,'disassembling')
   // Sample the return before the renderer switches to idle telemetry.
   assert.equal((await tick(1800)).assembly,'assembling')
   assert.equal((await tick(900)).assembly,'locked')
   await p.close()
   continue
  }
  await capture('montada',350,{left:170,top:402,width:480,height:485})
  await p.keyboard.press('a')
  await tick(520)
  await capture('soltura',300,{left:95,top:360,width:630,height:545})
  await tick(520)
  await capture('aberta',780)
  await p.mouse.move(240,400);await p.mouse.down();await p.mouse.move(290,400);await p.mouse.up()
  await capture('frente',290,{left:90,top:360,width:640,height:540})
  await p.mouse.move(290,400);await p.mouse.down();await p.mouse.move(410,380);await p.mouse.up()
  await capture('perfil',350)
  await tick(730)
  await capture('retorno',350)
  const state=await tick(1100)
  assert.equal(state.assembly,'locked')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(folder+'/'+(process.argv.includes('--before')?'antes':'depois')+'.json',JSON.stringify({log,errors},null,2))
 await browser.close()
}
