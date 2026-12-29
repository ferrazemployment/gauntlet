import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const folder='reports/zoom-desktop/'
mkdirSync(folder,{recursive:true})
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const log={mode:'Chromium com ponte Tauri simulada, eventos reais de ponteiro e janela fixa',frames:[],errors:[]}
try{
 const p=await browser.newPage({viewport:{width:792,height:840}})
 const dir=resolve('dist/tauri-avatar')
 p.on('pageerror',e=>log.errors.push(e.message))
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
  return route.fulfill({path:file})
 })
 const moves=[]
 let cursor=null,lastHit=false
 async function waitHit(expected){
  for(let i=0;i<50&&lastHit!==expected;i++)await p.waitForTimeout(60)
  assert.equal(lastHit,expected)
 }
 await p.exposeFunction('ipc',async (cmd,args)=>{
  if(cmd==='probe'){lastHit=args.hit;return cursor}
  if(cmd==='resize_avatar')log.errors.push('redimensionamento durante zoom')
  if(cmd==='move_avatar')moves.push(args)
  return null
 })
 await p.addInitScript(()=>{window.__TAURI__={core:{invoke:window.ipc}}})
 await p.goto('https://manopla.test/')
 await p.waitForSelector('canvas[data-telemetry]')
 await p.keyboard.press('s')
 await p.waitForTimeout(450)
 assert.equal(await p.locator('.avatar-stones').innerText(),'')
 const buttons=p.locator('.avatar-stones button')
 assert.equal(await buttons.count(),6)
 const snap=async label=>{
  const column=await p.locator('.avatar-stones').boundingBox()
  const img=await p.screenshot({omitBackground:true})
  const {data,info:{width:w,height:h}}=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  let x0=w,y0=h,x1=0,y1=0
  for(let i=0;i<w*h;i++)if(i%w<column.x&&data[i*4+3]>64){
   x0=Math.min(x0,i%w);x1=Math.max(x1,i%w);y0=Math.min(y0,Math.floor(i/w));y1=Math.max(y1,Math.floor(i/w))
  }
  const margin=[x0,y0,w-36-1-x1,h-1-y1]
  const state=await p.locator('canvas').evaluate(c=>JSON.parse(c.dataset.telemetry))
  const modelHeight=y1-y0+1
  log.frames.push({label,margin,modelHeight,column,state})
  console.log(label,modelHeight,margin)
  await sharp(img).flatten({background:'#141313'}).webp({quality:94}).toFile(folder+label+'.webp')
  assert.ok(column.x+column.width<=w&&column.y>0&&column.y+column.height<h)
  assert.equal(data[3],0)
  assert.equal(w,792);assert.equal(h,840)
  if(label!=='detalhe')assert.ok(Math.min(...margin)>3)
  return modelHeight
 }
 const settle=()=>p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).limited===true,null,{timeout:30000})
 const wheel=async(x,y,dy)=>{
  await p.mouse.move(x,y)
  await p.mouse.wheel(0,dy)
  await p.waitForFunction(()=>!JSON.parse(document.querySelector('canvas').dataset.telemetry).limited)
  await settle()
 }
 await settle()
 const initial=await snap('compacta')
 assert.ok(initial>345&&initial<375)
 cursor=[576,540];await waitHit(true)
 await p.mouse.move(576,649);await p.mouse.down()
 await p.mouse.move(602,638,{steps:2});await p.mouse.up()
 assert.ok(moves.length)
 await settle()
 const dragged=await p.locator('canvas').boundingBox()
 assert.ok(Math.abs(dragged.y-109)<2)
 await wheel(576,540,-1200)
 const full=await snap('inteira')
 assert.ok(full>=755&&full<840)
 cursor=[378,420];await waitHit(true)
 await wheel(378,420,-1200)
 assert.equal(await snap('detalhe'),840)
 await p.keyboard.press('0')
 await p.waitForFunction(()=>!JSON.parse(document.querySelector('canvas').dataset.telemetry).limited)
 await settle()
 const reset=await snap('restaurada')
 assert.ok(Math.abs(reset-initial)<5)
 cursor=[25,22];await waitHit(false)
 assert.deepEqual(log.errors,[])
}finally{
 writeFileSync(folder+'zoom.json',JSON.stringify(log,null,2))
 await browser.close()
}
