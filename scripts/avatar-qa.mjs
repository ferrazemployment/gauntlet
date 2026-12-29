import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const folder='reports/graficos/avatar/'
mkdirSync(folder,{recursive:true})
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const log={mode:'Chromium com ponte Tauri simulada, eventos reais de ponteiro e janela fixa',frames:[],errors:[]}
try{
 const p=await browser.newPage({viewport:{width:396,height:600}})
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
 const snap=async(label)=>{
  const column=await p.locator('.avatar-stones').boundingBox()
  const img=await p.screenshot({omitBackground:true})
  const {data,info:{width:w,height:h}}=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  let x0=w,y0=h,x1=0,y1=0
  for(let i=0;i<w*h;i++)if(i%w<column.x&&data[i*4+3]>64){
   x0=Math.min(x0,i%w);x1=Math.max(x1,i%w);y0=Math.min(y0,Math.floor(i/w));y1=Math.max(y1,Math.floor(i/w))
  }
  const margin=[x0,y0,w-36-1-x1,h-1-y1]
  const gap=Math.round(column.x+7-x1)
  assert.ok(column.x+column.width<=w&&column.y>0&&column.y+column.height<h)
  assert.equal(w,396);assert.equal(h,600)
  log.frames.push({label,width:w,height:h,margin,gap,modelHeight:y1-y0+1})
  console.log(log.frames.at(-1))
  await sharp(img).webp({quality:94}).toFile(folder+'avatar-'+label+'.webp')
  await sharp(img).flatten({background:'#121212'}).png().toFile(folder+'desktop-'+label+'.png')
  assert.ok(y1>y0&&Math.min(...margin)>=4)
  if(label==='inicial')assert.ok(gap>=5&&gap<20&&y1-y0>325)
 }
 await snap('inicial')
 const drag=async(x,y,dx,dy)=>{
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x+dx,y+dy,{steps:5});await p.mouse.up()
  await p.waitForTimeout(300)
 }
 await drag(180,409,55,-31)
 assert.ok(moves.length>0)
 log.cuff=moves.at(-1)
 await p.keyboard.down('Shift')
 await drag(180,250,-42,18)
 await p.keyboard.up('Shift')
 log.shift=moves.at(-1)
 assert.deepEqual([log.shift.x-log.cuff.x,log.shift.y-log.cuff.y],[-97,0])
 const count=moves.length
 await p.mouse.move(180,300)
 await p.evaluate(()=>{
  window.samples=[]
  const sample=()=>{
   window.samples.push(parseFloat(document.querySelector('.avatar-layout').style.getPropertyValue('--stones-x')))
   if(window.samples.length<60)requestAnimationFrame(sample)
  }
  document.querySelector('canvas').addEventListener('wheel',sample,{once:true})
 })
 await p.mouse.wheel(0,-1200)
 await p.waitForFunction(()=>window.samples.length>=16)
 log.zoomTrack=await p.evaluate(()=>window.samples.slice(0,16))
 assert.ok(new Set(log.zoomTrack).size>=5)
 await p.waitForTimeout(450)
 await snap('zoom-maximo')
 assert.ok(log.frames[1].modelHeight>1.39*log.frames[0].modelHeight)
 await drag(180,225,140,140)
 assert.equal(moves.length,count)
 await snap('zoom-topo')
 await p.keyboard.press('a')
 await p.waitForTimeout(2070)
 await snap('zoom-desmontagem')
 await p.keyboard.press('r')
 await p.waitForTimeout(1100)
 await snap('restaurado')
 log.stones=[]
 for(const b of await buttons.all()){
  const box=await b.boundingBox()
  const name=await b.getAttribute('aria-label')
  const icon=await b.locator('.gem-icon').boundingBox()
  assert.ok(name&&icon.x>180&&icon.x+icon.width<396)
  cursor=[box.x+box.width/2,box.y+box.height/2]
  assert.ok(await p.evaluate(pos=>!!document.elementFromPoint(...pos)?.closest('.avatar-stones button'),cursor))
  await waitHit(true)
  await b.click()
  await p.waitForFunction(el=>el.getAttribute('aria-pressed')==='true',await b.elementHandle(),{timeout:3000})
  log.stones.push(name)
  await p.keyboard.press('r');await p.waitForTimeout(650)
 }
 cursor=[280,5];await waitHit(false)
 await p.keyboard.press('r')
 await p.mouse.move(180,300);await p.mouse.wheel(0,1200)
 await p.waitForTimeout(1100)
 await snap('zoom-minimo')
 assert.ok((await buttons.last().boundingBox()).y<568)
 assert.equal(await p.locator('dialog').count(),0)
 assert.deepEqual(log.errors,[])
}finally{
 writeFileSync(folder+'avatar-qa.json',JSON.stringify(log,null,2)+'\n')
 await browser.close()
}
