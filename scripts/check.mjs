import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const folder='reports/marco-3/qa/'
mkdirSync(folder,{recursive:true})
const {chromium}=await import('playwright')
const graphics=process.argv.includes('--metal')?['--enable-gpu','--use-gl=angle','--use-angle=metal']:['--enable-unsafe-swiftshader']
const browser=await chromium.launch({args:[...graphics,'--disable-crash-reporter','--disable-breakpad']})
const metrics={},errors=[]
try{
for(const [name,target,width,height] of [['web','web-desktop',1360,860],['mobile','mobile',390,844],['avatar','tauri-avatar',396,600]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:name==='mobile'})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,350))})
 const dir=resolve('dist',target)
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
  return route.fulfill({path:file})
 })
 await p.goto('https://manopla.test/')
 if(name==='web')await p.getByRole('button',{name:/^Explorar a manopla/}).click()
 const state=()=>p.locator('canvas').evaluate(el=>JSON.parse(el.dataset.telemetry))
 const snap=async(label,alpha=false)=>sharp(await p.screenshot({omitBackground:alpha})).webp({quality:90}).toFile(folder+label+'.webp')
 await p.waitForSelector('canvas[data-telemetry]',{timeout:15000})
 await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).frames>=8)
 const renderer=await p.locator('canvas').evaluate(canvas=>{
   const gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
 })
 if(process.argv.includes('--side')){
  await p.keyboard.press('s')
  await p.mouse.wheel(0,-600)
  let prev=-.45
  for(const [angle,label] of [[Math.PI*.48,'lateral'],[Math.PI*.75,'tres-quartos'],[Math.PI,'palma'],[.91,'perfil']]){
   await p.mouse.move(570,400);await p.mouse.down()
   await p.mouse.move(570+(angle-prev)/.009,400,{steps:3})
   await p.mouse.up()
   await p.waitForTimeout(640)
   prev=angle
   const img=await p.screenshot({clip:{x:390,y:60,width:580,height:490}})
   await sharp(img).webp({quality:94}).toFile(folder+'detalhe-'+label+'.webp')
  }
  break
 }
 await snap(name,name==='avatar')
 const initial=await state()
 if(name==='web'){
  const guide=p.getByRole('button',{name:'Teclado e mouse',exact:true})
  const waitPose=pose=>p.waitForFunction(expected=>
   JSON.parse(document.querySelector('canvas').dataset.telemetry).handPose===expected,pose)
  for(const [key,pose,label] of [
   ['7','victory','Vitória'],
   ['8','horns','Rock com polegar dobrado'],
   ['9','horns-thumb','Rock com polegar aberto']
  ]){
   await guide.click()
   await p.getByRole('dialog').getByRole('button',{name:label,exact:true}).click()
   await p.waitForSelector('dialog[open]',{state:'hidden'})
   await waitPose(pose)
   await p.keyboard.press(key)
   await waitPose('open')
   await p.keyboard.press(key)
   await waitPose(pose)
   await guide.click()
   await p.getByRole('dialog').getByRole('button',{name:label,exact:true}).click()
   await waitPose('open')
  }
  await p.keyboard.press('s')
  await p.keyboard.press('a')
  await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).assembly==='disassembling')
  await p.waitForTimeout(1820);await snap('montagem')
  await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).assembly==='locked')
  await p.keyboard.press('f');await p.waitForTimeout(850);await snap('punho')
  await p.keyboard.press('r');await p.waitForTimeout(500)
  if(await p.getByRole('button',{name:'Teclado e mouse',exact:true}).count()){
    await p.getByRole('button',{name:'Teclado e mouse',exact:true}).click()
    await p.waitForSelector('dialog[open]');await snap('guia')
    await p.keyboard.press('Escape')
  }
 }else assert.equal(await p.locator('dialog').count(),0)
 if(name==='avatar'){
   const {data,info}=await sharp(folder+'avatar.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true})
   assert.equal(await p.locator('.avatar-stones').count(),0)
   assert.equal(data[3],0);assert.equal(data[4*(info.width*height/2+width/2)+3],255)
 }
 if(name==='web'){
   await p.getByRole('button',{name:'Tempo',exact:true}).click()
   await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).focus==='stone:time')
   await p.waitForTimeout(800);await snap('tempo')
   await p.keyboard.press('r')
   await p.mouse.dblclick(width/2,height/2)
   await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).clicks===2)
   await p.keyboard.press('r')
   await p.mouse.move(400,300);await p.mouse.down();await p.mouse.move(800,300,{steps:5});await p.mouse.up()
   await p.waitForTimeout(450);await snap('palma')
 }
 if(name==='mobile'){
   const cosmic=p.getByRole('button',{name:'Espaço cósmico'})
   assert.equal(await cosmic.getAttribute('aria-pressed'),'true')
   await cosmic.tap()
   assert.equal(await cosmic.getAttribute('aria-pressed'),'false')
   await p.keyboard.press('s')
   const before=await state()
   const input=await p.context().newCDPSession(p)
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:110,y:height/2}]})
   await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:220,y:height/2}]})
   await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await p.waitForFunction(angle=>{
     const current=JSON.parse(document.querySelector('canvas').dataset.telemetry).angle
     return Math.abs((current-angle+540)%360-180)>30
   },before.angle)
 }
 await p.keyboard.press('r')
 await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).frames>=65)
 const steady=await p.evaluate(async()=>{
   const samples=[]
   let last=await new Promise(requestAnimationFrame)
   for(let i=0;i<120;i++){
     const time=await new Promise(requestAnimationFrame)
     samples.push(time-last);last=time
   }
   const frameMs=samples.reduce((a,b)=>a+b)/samples.length
   return {frames:samples.length,fps:1000/frameMs,p1:1000/samples.sort((a,b)=>b-a)[1],frameMs}
 })
 const end=await state()
 metrics[name]={renderer,width,height,initial,end,steady}
 console.log(name,renderer,steady)
 await p.close()
}
assert.deepEqual(errors,[])
if(!process.argv.includes('--side'))writeFileSync(folder+'telemetry.json',JSON.stringify({browser:browser.version(),metrics},null,2)+'\n')
}finally{await browser.close()}
