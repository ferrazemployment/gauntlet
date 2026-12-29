import {resolve} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const folder='reports/graficos/'
const manifest=JSON.parse(readFileSync('src/scene/manifest.json'))
mkdirSync(folder,{recursive:true})
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const log={mode:'Chromium com ponte Tauri simulada, eventos reais de ponteiro e janela fixa',frames:[],errors:[]}
try{
 const p=await browser.newPage({viewport:{width:396,height:600},deviceScaleFactor:2})
 const dir=resolve('dist/tauri-avatar')
 p.on('pageerror',e=>log.errors.push(e.message))
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.pathname.endsWith('.glb'))console.log(url.pathname)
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
  if(cmd==='quit_avatar')log.errors.push('quit');if(cmd==='resize_avatar')log.errors.push('redimensionamento durante zoom')
  if(cmd==='move_avatar')moves.push(args)
  return null
 })
 await p.addInitScript(()=>{window.__TAURI__={core:{invoke:window.ipc}}})
 const state=async mode=>{
  await p.waitForFunction(mode=>JSON.parse(document.querySelector('canvas')?.dataset.telemetry||'{}').graphics===mode,mode,{timeout:20000})
  const s=await p.locator('canvas').evaluate(c=>JSON.parse(c.dataset.telemetry))
  const model=manifest.lod[mode==='quality'?'web-desktop':'tauri-avatar']
  assert.equal(s.triangles,model.triangles+1092)
  if(mode==='quality')assert.equal(s.dpr,2)
  else assert.ok(s.dpr<=1.5)
  console.log(mode,s.triangles,s.dpr);log.frames.push(s)
  return s
 }
 const snap=async name=>{
  await sharp(await p.screenshot({omitBackground:true})).flatten({background:'#151415'}).webp({quality:93}).toFile(folder+name+'.webp')
 }
 await p.goto('https://manopla.test/')
 await state('quality')
 await p.keyboard.press('g')
 await p.getByText('Desempenho máximo',{exact:true}).click()
 await state('performance')
 await p.keyboard.press('s')
 await p.mouse.move(182,300)
 await p.mouse.wheel(0,-1100)
 await p.waitForTimeout(1300)
 await snap('desempenho')
 await p.mouse.click(175,300,{button:'right'})
 const panel=p.locator('.graphics-menu')
 await panel.waitFor({timeout:5000})
 await snap('menu')
 const box=await panel.boundingBox()
 cursor=[box.x+box.width-8,box.y+box.height-8]
 await waitHit(true)
 await p.keyboard.press('Escape')
 await panel.waitFor({state:'hidden'})
 await p.keyboard.press('g')
 await p.getByText('Qualidade máxima',{exact:true}).click()
 const quality=await state('quality')
 assert.equal(quality.rest,'still')
 await p.waitForTimeout(850)
 await snap('qualidade')
 await p.reload()
 await state('quality')
 await p.keyboard.press('g')
 assert.ok(await p.getByRole('radio',{name:'Qualidade máxima'}).isChecked())
 await p.getByText('Desempenho máximo',{exact:true}).click()
 await state('performance')
 await p.reload()
 await state('performance')
 await p.keyboard.press('g')
 await panel.waitFor()
 await p.keyboard.press('ArrowDown')
 await state('quality')
 await p.route('**/manopla-512.glb',r=>r.abort())
 await p.keyboard.press('g')
 await p.getByText('Desempenho máximo',{exact:true}).click()
 await p.getByRole('alert').waitFor({timeout:5000})
 await state('quality')
 assert.equal(moves.length,0)
 assert.deepEqual(log.errors,[])
}finally{
 writeFileSync(folder+'telemetry.json',JSON.stringify(log,null,2))
 await browser.close()
}
