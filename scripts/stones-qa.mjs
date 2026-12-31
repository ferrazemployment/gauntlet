import {resolve} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {Matrix4,Vector3} from 'three'
import assert from 'node:assert/strict'
import {orbit,orbitPeriod} from '../src/scene/stones/orbit.ts'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const web=process.argv.includes('--web')
const folder='reports/marco-5/'+(web?'polegar/web':process.argv.includes('--tempo')?'polegar':'encaixe')
const viewport=web?{width:1280,height:800}:{width:396,height:600}
const midX=viewport.width/2,midY=viewport.height/2
mkdirSync(folder,{recursive:true})
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const before=process.argv.includes('--before'),label=before?'antes':process.argv.includes('--quick')?'gestos':'depois'
const log={frames:[],errors:[]}
try{
 const p=await browser.newPage({viewport,deviceScaleFactor:1})
 const dir=resolve('dist',web?'web-desktop':'tauri-avatar')
 p.on('pageerror',e=>log.errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error'){console.log(e.text());log.errors.push(e.text())}})
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
  return route.fulfill({path:file})
 })
 const moves=[],stages=[]
 await p.exposeFunction('ipc',async(cmd,args)=>{
  if(cmd==='move_avatar')moves.push(args)
  if(cmd==='stone_stage')stages.push(args.active)
  return null
 })
 if(!web)await p.addInitScript(()=>{window.__TAURI__={core:{invoke:window.ipc}}})
 await p.goto('https://manopla.test/')
 if(web)await p.getByRole('button',{name:/^Explorar a manopla/}).click()
 await p.waitForSelector('canvas[data-telemetry]')
 await p.keyboard.press('r');await p.keyboard.press('c')
 const snap=async name=>{
  const img=await p.screenshot({omitBackground:true})
  await sharp(img).flatten({background:'#111016'}).webp({quality:95}).toFile(folder+'/'+name+'.webp')
 }
 if(web){
  await p.getByRole('button',{name:'Teclado e mouse',exact:true}).click()
  assert.ok(await p.locator('dialog[open]').getByText(/Segure uma joia/).isVisible())
  await snap('guia')
  await p.keyboard.press('Escape')
 }
 await snap(label)
 if(!process.argv.includes('--quick')){
  log.perf=await p.evaluate(async()=>{
   const samples=[]
   let prev=await new Promise(requestAnimationFrame)
   for(let i=0;i<110;i++){
    const now=await new Promise(requestAnimationFrame)
    if(i>=10)samples.push(now-prev)
    prev=now
   }
   const ms=samples.reduce((a,b)=>a+b)/samples.length
   const {triangles,drawCalls,graphics,dpr}=JSON.parse(document.querySelector('canvas').dataset.telemetry)
   return {fps:1000/ms,p1:1000/Math.max(...samples),ms,triangles,drawCalls,graphics,dpr}
  })
  console.log(log.perf)
 }
 if(!before){
  assert.equal(await p.locator('.avatar-stones,dialog').count(),0)
  await p.evaluate(async()=>{
   const real=requestAnimationFrame,queue=[]
   window.requestAnimationFrame=fn=>queue.push(fn)
   let now=await new Promise(r=>real(r))
   window.tick=ms=>{
    now+=ms
    for(const fn of queue.splice(0))fn(now)
    return JSON.parse(document.querySelector('canvas').dataset.telemetry)
   }
  })
  let time=0,frame
  const tick=async ms=>{
   time+=ms*.001
   const state=await p.evaluate(ms=>window.tick(ms),ms)
   frame=state.orbit
   log.frames.push({time,orbit:frame,held:state.held,seated:state.seated,angle:state.angle,assembly:state.assembly})
   return state
  }
  const ids=['power','space','reality','soul','mind','time']
  const reset=async()=>{
   for(const key of ['r','c','s'])await p.keyboard.press(key)
   time=0
   await tick(550)
   await tick(350)
  }
  const project=(i,offset=0)=>{
   const path=orbit(i,time,offset)
   const matrix=new Matrix4().fromArray(frame.matrix)
   const point=new Vector3(path.x,path.y,path.z).applyMatrix4(matrix)
   const pixels=frame.focal/(frame.distance-point.z)
   return [frame.x+point.x*pixels,frame.y-point.y*pixels,point.z-frame.matrix[14]]
  }
  const hold=async i=>{
   // A stone behind the wrist cannot be picked until it returns to the front.
   for(let n=0;n<32&&project(i)[2]<.15;n++)await tick(500)
   const [x,y]=project(i)
   await p.mouse.move(x,y)
   await p.mouse.down()
   assert.equal((await tick(360)).held,undefined)
   await p.mouse.move(x+15,y-18)
   const state=await tick(360)
   assert.equal(state.held,'stone:'+ids[i])
   await tick(550)
   await tick(400)
  }
  await reset()
  await snap('orbita')
  if(process.argv.includes('--tempo')||web){
   await p.keyboard.press('6')
   await tick(850)
   await tick(2900)
   if(web)await p.mouse.wheel(0,-1100)
   else for(let i=0;i<4;i++)await p.keyboard.press('+')
   await tick(900)
   await snap('polegar-vazio')
   await reset()
  }
  const [px,py]=project(0)
  await p.mouse.move(px,py)
  await p.mouse.down()
  assert.equal((await tick(650)).held,undefined)
  await p.mouse.up()
  assert.equal((await tick(340)).focus,'stone:power')
  assert.equal(stages.length,0)
  await reset()
  // Diagnostic overlay only. Trace the instantaneous ellipse, not a trail
  // through different orbital inclinations. Rear segments go behind WebGL.
  const {stones}=JSON.parse(readFileSync('src/scene/manifest.json'))
  const paths=stones.map(({color},i)=>({
   color,points:Array.from({length:181},(_,step)=>project(i,step*Math.PI/90))
  }))
  await p.evaluate(paths=>{
   const canvas=document.querySelector('canvas')
   for(const front of [false,true]){
    const layer=document.createElementNS('http://www.w3.org/2000/svg','svg')
    layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
    layer.setAttribute('class','qa-orbit')
    if(front)canvas.after(layer)
    else canvas.before(layer)
    for(const {points,color} of paths){
     const path=document.createElementNS(layer.namespaceURI,'path')
     const d=points.map(([x,y,z],i)=>((!i||(z>0)!==front)?'M':'L')+x+' '+y).join(' ')
     path.setAttribute('d',d)
     path.setAttribute('stroke',color)
     path.setAttribute('stroke-width','1.4')
     path.setAttribute('fill','none')
     path.setAttribute('opacity',front?'.86':'.57')
     layer.append(path)
    }
   }
  },paths)
  await snap('trajetorias')
  await p.locator('.qa-orbit').evaluateAll(nodes=>nodes.forEach(n=>n.remove()))
  if(!web&&(process.argv.includes('--clip')||process.argv.includes('--dock'))){
   const clip=async(name,count,step)=>{
    const frames=[],delay=[]
    const width=396,height=600
    for(let i=0;i<count;i++){
     await step(i)
     const {url,offset}=await p.evaluate(()=>{
      window.tick(62.5)
      const c=document.querySelector('canvas')
      return {url:c.toDataURL().split(',')[1],offset:Math.round(c.getBoundingClientRect().left)}
     })
     time+=.0625
     const raw=await sharp(Buffer.from(url,'base64')).flatten({background:'#111016'})
      .extract({left:0,top:0,width:width-offset,height})
      .extend({left:offset,background:'#111016'}).raw().toBuffer()
     frames.push(raw)
     delay.push(i%2?62:63)
    }
    const raw={width,height:height*frames.length,pageHeight:height,channels:3}
    await sharp(Buffer.concat(frames),{raw}).webp({quality:86,delay,loop:0}).toFile(folder+'/'+name+'.webp')
   }
   let fromX=0,fromY=0
   await clip('orbita-e-encaixe',82,async i=>{
    if(i===28){
     ;[fromX,fromY]=project(0)
     await p.mouse.move(fromX,fromY);await p.mouse.down()
    }
    if(i===30)await p.mouse.move(fromX+15,fromY-18)
    if(i>=40&&i<=57){
     const a=.5-.5*Math.cos(Math.PI*(i-40)/17)
     await p.mouse.move((fromX+15)*(1-a)+198*a,(fromY-18)*(1-a)+300*a)
    }
    if(i===60)await p.mouse.up()
   })
   assert.deepEqual((await tick(400)).seated,['stone:power'])
   await reset()
   if(process.argv.includes('--clip')){
    const startMatrix=frame.matrix
    await p.mouse.move(217,251)
    await p.mouse.down()
    await clip('inclinacao',96,async i=>{
     const angle=2*Math.PI*i/95
     await p.mouse.move(217+145*Math.sin(angle),251+86*(1-Math.cos(angle)))
    })
    await p.mouse.up()
    await tick(500)
    await reset()
    for(let i=0;i<2;i++){
     await p.mouse.move(217,251)
     await p.mouse.down()
     await p.mouse.move(217-(Math.PI-.45)/.018,251-.22/.018)
     await p.mouse.up()
     await tick(450)
    }
    for(let i=0;i<4;i++)await p.keyboard.press('+')
    const palm=await tick(1200)
    assert.ok(Math.abs(palm.angle-180)<2)
    assert.ok(startMatrix[0]>0&&frame.matrix[0]<0,'o eixo X da órbita deve girar com a palma')
    await snap('palma')
    await clip('volta',orbitPeriod*16,async()=>{})
    await reset()
   }
  }
  await tick(9000)
  await snap('orbita-9s')
  await reset()
  for(const i of [0,1,2,3,4,5]){
   await hold(i)
   if(i===0||i===5)await snap('alvo-'+ids[i])
   await p.mouse.move(midX,midY,{steps:4})
   await tick(350)
   if(i===0)await snap('poder')
   await p.mouse.up()
   const state=await tick(450)
   assert.ok(state.seated.includes('stone:'+ids[i]))
   await tick(650)
   console.log(ids[i],state.seated)
   if(i===0)await snap('encaixada')
  }
  if(!web){
   await p.mouse.move(217,251);await p.mouse.down()
   const last=log.frames.at(-1)
   const dy=Math.asin(stones[5].normal[1])/-.009
   await p.mouse.move(217+(360-last.angle)/.009*Math.PI/180,251+dy)
   await p.mouse.up();await tick(900)
   await snap('completa')
   const timeTest=process.argv.includes('--tempo')
   if(timeTest){
    await p.keyboard.press('f')
    await tick(1250)
    await snap('punho')
    for(let i=0;i<4;i++)await p.keyboard.press('+')
    await tick(1100)
    await snap('punho-zoom')
    await p.keyboard.press('0')
    await tick(900)
    await p.keyboard.press('f')
    await tick(1250)
   }
   // Derive the seated position in the same model coordinates as the cuff.
   const matrix=new Matrix4().fromArray(frame.matrix)
   const seat=new Vector3(...stones[timeTest?5:0].position).sub(new Vector3(-.01,.757,.035))
   seat.applyMatrix4(new Matrix4().extractRotation(matrix)).add(new Vector3().setFromMatrixPosition(matrix))
   const pixels=frame.focal/(frame.distance-seat.z)
   const x=frame.x+seat.x*pixels,y=frame.y-seat.y*pixels
   await p.mouse.move(x,y)
   await p.mouse.down()
   if(timeTest){
    const heldStill=await tick(750)
    assert.equal(heldStill.held,undefined)
    assert.equal(heldStill.seated.length,6)
    await snap('pressionada')
    await p.mouse.up()
    assert.equal((await tick(350)).focus,'stone:time')
    const active=await tick(780)
    assert.equal(active.seated.length,6)
    await snap('ativada')
    await tick(2700)
    await snap('apos-efeito')
   }else{
    const pressed=await tick(650)
    assert.equal(pressed.held,undefined)
    assert.equal(pressed.seated.length,6)
    await snap('pressionada')
    await p.mouse.move(39,45,{steps:4})
    assert.equal((await tick(400)).held,'stone:power')
    await snap('puxando')
    await p.mouse.up()
    assert.equal((await tick(550)).seated.length,5)
    await snap('retirada')
    await p.keyboard.press('a');await tick(1800);await tick(2000)
    const restored=await tick(1000)
    assert.equal(restored.assembly,'locked')
    assert.equal(restored.seated.length,5)
   }
  }else await snap('completa')
  await reset()
  await tick(450)
  await snap('reset')
  await hold(0)
  await p.mouse.move(42,52);await tick(300)
  await p.mouse.up()
  assert.deepEqual((await tick(500)).seated,[])
  assert.equal(moves.length,0)
  log.stages=stages
  assert.equal(stages.includes(true),!web)
 }
 assert.deepEqual(log.errors,[])
}finally{
 writeFileSync(folder+'/'+label+'.json',JSON.stringify(log,null,2)+'\n')
 await browser.close()
}
