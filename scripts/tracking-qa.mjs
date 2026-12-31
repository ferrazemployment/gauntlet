import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:[...(process.platform==='darwin'?['--enable-gpu','--use-gl=angle','--use-angle=metal']:[]),'--disable-crash-reporter','--disable-breakpad','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const gestures=process.argv.includes('--gestures')
const turn=process.argv.includes('--turn')
const output=turn?'reports/tracking/giro/':gestures?'reports/tracking/gestos/':process.argv.includes('--motion')?'reports/tracking/poc-01/movimento/':'reports/tracking/poc-01/'
mkdirSync(output,{recursive:true})
const base=process.argv.includes('--before')
const duration=Number(process.argv.find(v=>v.startsWith('--seconds='))?.split('=')[1]??10)
const data={duration,external:[],errors:[]}
try{
 const p=await browser.newPage({viewport:{width:986,height:1055}})
 const client=await p.context().newCDPSession(p)
 const system=await browser.newBrowserCDPSession()
 await client.send('Performance.enable')
 const cpu=async()=> (await system.send('SystemInfo.getProcessInfo')).processInfo
 const dir=resolve(base?'.cache/tracking-base':'.','dist/web-desktop')
 async function memory(){
  const totals=new Map()
  const collect=({value})=>{
   for(const event of value){
    const bytes=event.args?.dumps?.process_totals?.private_footprint_bytes
    if(bytes)totals.set(event.pid,parseInt(bytes,16))
   }
  }
  system.on('Tracing.dataCollected',collect)
  await system.send('Tracing.start',{categories:'-*,disabled-by-default-memory-infra'})
  await system.send('Tracing.requestMemoryDump',{levelOfDetail:'light'})
  const done=new Promise(resolve=>system.once('Tracing.tracingComplete',resolve))
  await system.send('Tracing.end')
  await done
  system.off('Tracing.dataCollected',collect)
  return [...totals.values()].reduce((a,b)=>a+b,0)
 }
 const requests=[]
 await p.context().route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/')){
   data.external.push(url.origin)
   return route.abort()
  }
  requests.push(url.pathname)
  return route.fulfill({path:file})
 })
 p.on('pageerror',e=>data.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
 await p.addInitScript(()=>{
  window.streams=[]
  const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
  navigator.mediaDevices.getUserMedia=async opts=>{
   const stream=await get(opts)
   window.streams.push(stream)
   return stream
  }
  new MutationObserver((entries,observer)=>{
   if(document.querySelector('canvas[data-telemetry]')){
    window.firstReport=performance.now()
    observer.disconnect()
   }
  }).observe(document,{attributes:true,subtree:true,attributeFilter:['data-telemetry']})
 })
 await p.goto('https://manopla.test/')
 await p.getByRole('button',{name:'Explorar a manopla'}).click()
 await p.waitForSelector('canvas[data-telemetry]')
 data.firstReportMs=await p.evaluate(()=>window.firstReport)
 data.renderer=await p.evaluate(()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
 })
 const measure=async seconds=>{
  const before=await cpu(),start=performance.now()
  await p.waitForTimeout(seconds*1000)
  const after=await cpu(),dt=performance.now()-start
  const cpuPercent=after.reduce((sum,v)=>sum+v.cpuTime-(before.find(u=>u.id===v.id)?.cpuTime??v.cpuTime),0)*100000/dt
  const {metrics}=await client.send('Performance.getMetrics')
  const jsHeapBytes=metrics.find(v=>v.name==='JSHeapUsedSize')?.value
  const result=await p.evaluate(({cpuPercent,jsHeapBytes})=>{
   const {fps,p1,frameMs,triangles,drawCalls,dpr,frames}=JSON.parse(document.querySelector('canvas').dataset.telemetry)
   const stats=document.querySelector('[data-stats]')?.dataset.stats
   return {fps,p1,frameMs,triangles,drawCalls,dpr,frames,cpuPercent,jsHeapBytes,tracking:stats&&JSON.parse(stats)}
  },{cpuPercent,jsHeapBytes})
  result.privateBytes=await memory()
  return result
 }
 await p.keyboard.press('c')
 data.off=await measure(6)
 assert.equal(await p.evaluate(()=>window.streams.length),0)
 assert(!requests.some(x=>/tracking|worker|wasm|vision/i.test(x)))
 console.log(data)
 if(!base)await exercise()
 assert.deepEqual(data.errors,[])
 assert.deepEqual(data.external,[])
 async function exercise(){
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  const panel=p.locator('.hand-panel')
  const stop=async()=>{
   await click('Parar')
   await p.waitForSelector('[data-mode=off]')
   assert(await p.evaluate(()=>window.streams.every(s=>!s.active)))
  }
  await p.keyboard.press('h')
  await click('Simular')
  await p.waitForFunction(()=>JSON.parse(document.querySelector('[data-stats]').dataset.stats).active)
  if(turn){
   data.turn=[]
   for(const [angle,name] of [[180,'palma'],[-90,'perfil'],[0,'dorso'],[180,'retorno']]){
    const frame=await p.waitForFunction(expected=>{
     const {angle,sector,fps,action}=JSON.parse(document.querySelector('canvas').dataset.telemetry)
     if(Math.abs((angle-expected+540)%360-180)<7)return {angle,sector,fps,action}
    },angle,{timeout:11000})
    data.turn.push(await frame.jsonValue())
    if(name!=='retorno')await p.screenshot({path:output+name+'.png',style:'.hand-panel { visibility: hidden }'})
   }
   assert.deepEqual(data.turn.map(x=>x.sector),['Palma','Polegar','Dorso','Palma'])
   await stop()
   await click('Simular')
  }
  if(gestures){
   data.actions=[]
   for(const [action,name] of [['wave','onda'],['snap','estalo'],['close','punho']]){
    await p.waitForFunction(expected=>JSON.parse(document.querySelector('canvas').dataset.telemetry).action===expected,action)
    await p.waitForTimeout(action==='close'?600:420)
    const state=await p.evaluate(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry))
    assert.equal(state.action,action)
    data.actions.push({action,state:state.assembly,fps:state.fps})
    await p.screenshot({path:output+name+'.png'})
   }
   await stop()
   await click('Simular')
  }
  data.mock=await measure(5)
  await click('Calibrar posição neutra')
  await p.keyboard.press('f')
  await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).action==='fist')
  await p.keyboard.press('r')
  await p.keyboard.press('c')
  await p.waitForFunction(()=>JSON.parse(document.querySelector('[data-stats]').dataset.stats).grip==='fechada')
  await p.waitForTimeout(470)
  if(!turn)await p.screenshot({path:output+'simulacao.png'})
  assert.equal(await p.evaluate(()=>window.streams.length),0)
  assert(!requests.some(x=>/worker|wasm|vision|task$/i.test(x)))
  await p.waitForFunction(()=>JSON.parse(document.querySelector('[data-stats]').dataset.stats).losses===1)
  await p.waitForFunction(()=>JSON.parse(document.querySelector('[data-stats]').dataset.stats).grip==='aberta')
  await stop()
  assert.equal(await panel.getByRole('status').count(),0)
  for(const backend of ['CPU','GPU']){
   await panel.getByLabel('Processador').selectOption(backend)
   await click('Ativar câmera')
   await p.waitForFunction(()=>document.querySelector('[role=alert]')||JSON.parse(document.querySelector('[data-stats]').dataset.stats).count>8)
   const error=await panel.locator('[role=alert]').allTextContents()
   if(error.length){data.errors.push(...error);console.error(error);continue}
   data[backend]=await measure(duration)
   const {tracking}=data[backend]
   assert(tracking.count>8)
   assert.equal(tracking.withHand,0)
   assert(tracking.withoutHand>0&&tracking.withoutHandMs>0)
   assert.equal(await panel.getByRole('status').count(),0)
   console.log(backend,data[backend])
   await stop()
   const summary=await panel.getByRole('status').innerText()
   assert.match(summary,/Com mão —/)
   assert.match(summary,/Sem mão [\d.]+ ms/)
   if(!turn&&backend==='CPU')await panel.screenshot({path:output+'resumo.png'})
  }
  await click('Fechar e desligar')
  assert.equal(await panel.count(),0)
  data.released=await measure(5)
 }
}finally{
 writeFileSync(output+(base?'web-antes':'web-depois')+'.json',JSON.stringify(data,null,2)+'\n')
 await browser.close()
}
