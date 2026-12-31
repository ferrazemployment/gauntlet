import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const wrist=process.argv.includes('--punho')
const landing=process.argv.includes('--landing')
const folder=landing?'reports/landing/media':wrist?'reports/punho':'reports/marco-4'
mkdirSync(folder,{recursive:true})
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const {chromium}=await import('playwright')
const metal=landing&&process.platform==='darwin'?['--enable-gpu','--use-gl=angle','--use-angle=metal']:[]
const browser=await chromium.launch({args:[...metal,'--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const log=[],errors=[]
try{
 const width=440,height=560
 const scale=landing?2:1
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale})
 const dir=resolve('dist/web-desktop')
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
  return route.fulfill({path:file})
 })
 await p.goto('https://manopla.test/')
 await p.getByRole('button',{name:'Explorar a manopla'}).click()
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
 const face=async palm=>{
  await p.keyboard.press('r');await p.keyboard.press('s')
  if(palm){
   await p.mouse.move(20,280);await p.mouse.down()
   await p.mouse.move(419,280,{steps:3});await p.mouse.up()
  }
  if(landing){
   await p.mouse.move(width/2,height/2)
   await p.mouse.wheel(0,215)
  }
  await tick(550)
  const state=await tick(350)
  assert.equal(state.sector,palm?'Palma':'Dorso')
 }
 const strips=[]
 const frameWidth=width*scale,frameHeight=height*scale
 async function capture(delta){
  const url=await p.evaluate(step=>window.tick(step,true),delta)
  const image=sharp(Buffer.from(url,'base64'))
  if(landing){
   const {data,info}=await image.clone().ensureAlpha().raw().toBuffer({resolveWithObject:true})
   assert.equal(info.width,frameWidth)
   assert.equal(info.height,frameHeight)
   const margin=12
   for(let y=0;y<frameHeight;y++){
    const sideOnly=y>=margin&&y<frameHeight-margin
    for(let x=0;x<frameWidth;x++){
     if(sideOnly&&x===margin)x=frameWidth-margin
     assert(data[(y*frameWidth+x)*4+3]<16,'A manopla entrou na margem de segurança')
    }
   }
  }
  return image.flatten({background:'#121212'})
 }
 async function still(name){
  await (await capture(40)).webp({lossless:true}).toFile(folder+'/'+name+'.webp')
 }
 async function clip(name,events,frames,indices,posterFrame=-1){
  const pixels=[]
  for(let i=0;i<frames;i++){
   const event=events[i]
   if(typeof event==='function')await event()
   else if(event)await p.keyboard.press(event)
   const raw=await (await capture(62.5)).raw().toBuffer()
   pixels.push(raw)
   if(i===posterFrame)await sharp(raw,{raw:{width:frameWidth,height:frameHeight,channels:3}})
    .webp({lossless:true}).toFile(folder+'/'+name+'-capa.webp')
   if(indices.includes(i))strips.push(await sharp(raw,{raw:{width:frameWidth,height:frameHeight,channels:3}}).resize(220*scale).png().toBuffer())
  }
  const raw={width:frameWidth,height:frameHeight*frames,pageHeight:frameHeight,channels:3}
  const path=folder+'/'+name+'.webp'
  const delay=Array.from({length:frames},(_,i)=>i%2?62:63)
  await sharp(Buffer.concat(pixels),{raw}).webp({quality:landing?96:83,loop:0,delay}).toFile(path)
  const meta=await sharp(path,{animated:true}).metadata()
  // WebP may combine identical consecutive frames. Verify playback time.
  assert.equal(meta.delay.reduce((a,b)=>a+b,0),Math.round(frames*62.5))
  console.log(name,frames)
  log.push({name,frames,bytes:meta.size,state:await tick(300)})
 }
 if(landing){
  await face(false)
  await still('inteira')
  const orbitEvents={}
  for(const start of [4,38]){
   orbitEvents[start]=async()=>{await p.mouse.move(24,280);await p.mouse.down()}
   for(let i=1;i<=30;i++)orbitEvents[start+i]=()=>p.mouse.move(24+13*i,280)
   orbitEvents[start+31]=()=>p.mouse.up()
  }
  await clip('giro',orbitEvents,74,[])
  await face(false)
  await p.keyboard.press('1')
  await tick(550)
  await clip('joias',{5:'1'},42,[],18)
  await face(true)
  await still('palma')
 }
 if(!wrist){
  await face(true)
  await clip('punho-estalo',{4:'f',20:'f',34:'e'},58,[8,16,41,44],landing?16:-1)
 }
 await face(false)
 if(wrist){
  await p.mouse.move(145,230);await p.mouse.down();await p.mouse.move(195,230);await p.mouse.up()
  await tick(400)
 }
 await clip('armadura',{4:'a'},82,[15,39,63,81],landing?39:-1)
 assert.equal(log.at(-1).state.assembly,'locked')
 if(!wrist){
  await face(true)
  await clip('onda',{2:'v'},28,[6,9,12,16])
  await sharp({create:{width:880*scale,height:840*scale,channels:3,background:'#121212'}})
   .composite(strips.map((input,i)=>({input,left:i%4*220*scale,top:Math.floor(i/4)*280*scale})))
   .webp({quality:landing?98:90}).toFile(folder+'/sequencia.webp')
 }
 // Check that the cycle does not stretch when the renderer runs at 5 FPS.
 await face(false)
 await p.keyboard.press('a')
 let state
 for(let i=0;i<22;i++)state=await tick(200)
 assert.equal(state.assembly,'assembling')
 state=await tick(250)
 assert.equal(state.assembly,'locked')
 log.push({name:'5 FPS',state})
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(folder+'/movimentos.json',JSON.stringify({log,errors},null,2)+'\n')
 await browser.close()
}
