import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const folder='reports/marco-5/articulacao/'+(process.argv.includes('--before')?'antes':'depois')
mkdirSync(folder,{recursive:true})
try{
 const dir=resolve('dist/mobile')
 const p=await browser.newPage({viewport:{width:760,height:820}})
 const errors=[],states=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
  return route.fulfill({path:file})
 })
 await p.goto('https://manopla.test/')
 await p.waitForSelector('canvas[data-telemetry]',{timeout:60000})
 await p.locator('button').click()
 await p.evaluate(async()=>{
  const real=requestAnimationFrame,queue=[]
  window.requestAnimationFrame=fn=>queue.push(fn)
  let now=await new Promise(r=>real(r))
  window.tick=ms=>{
   now+=ms
   for(const fn of queue.splice(0))fn(now)
   const {angle,action,assembly,triangles,drawCalls}=JSON.parse(document.querySelector('canvas').dataset.telemetry)
   return {angle,action,assembly,triangles,drawCalls}
  }
 })
 const tick=ms=>p.evaluate(ms=>window.tick(ms),ms)
 async function snap(name,ms=950){
  const state=await tick(ms)
  states.push({name,...state})
  await sharp(await p.screenshot({omitBackground:true})).flatten({background:'#141219'}).webp({quality:96}).toFile(folder+'/'+name+'.webp')
  console.log(name,state.angle)
 }
 const key=k=>p.keyboard.press(k)
 for(const [name,yaw,pitch] of [['palma',-3.13,.05],['diagonal',-2.28,-.1],['perfil',-1.55,-.29],['dorso',0,0],['tres-quartos',-.67,.08]]){
  for(const k of ['r','c','s'])await key(k)
  await tick(800)
  await p.mouse.move(380,350)
  await p.mouse.down()
  await p.mouse.move(380+(yaw+.45)/.009,350+(pitch-.14)/.009)
  await p.mouse.up()
  await p.mouse.wheel(0,-1300)
  await snap(name)
  await key('f')
  if(name==='diagonal')await snap('meia-flexao',310)
  await snap(name+'-punho')
  if(name==='dorso'){
   await key('a')
   await snap('separada',2150)
   await tick(2600)
   await snap('remontada',450)
   assert.equal(states.at(-1).assembly,'locked')
  }
  if(name==='palma'){
   await key('f');await tick(1000)
   await key('e');await snap('estalo',480)
  }
 }
 assert.deepEqual(errors,[])
 writeFileSync(folder+'/estados.json',JSON.stringify({states,errors},null,2)+'\n')
}finally{await browser.close()}

// Same camera and crop in both runs, with the full frames retained above.
if(!process.argv.includes('--before')){
 const path='reports/marco-5/articulacao'
 const tiles=[]
 for(const [i,name] of ['diagonal-punho','palma-punho'].entries()){
  for(const [j,version] of ['antes','depois'].entries()){
   const input=await sharp(path+'/'+version+'/'+name+'.webp')
    .extract({left:i===0?144:77,top:96,width:440,height:340}).png().toBuffer()
   tiles.push({input,left:j*444,top:i*344})
  }
 }
 await sharp({create:{width:884,height:684,channels:3,background:'#39332a'}})
  .composite(tiles).webp({quality:97}).toFile(path+'/comparacao.webp')
}
