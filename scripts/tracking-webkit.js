;(async()=>{
 const canvas=document.querySelector('canvas[data-telemetry]')
 if(!canvas||window.measuring)return
 window.measuring=true
 const state=()=>JSON.parse(canvas.dataset.telemetry)
 const key=key=>window.dispatchEvent(new KeyboardEvent('keydown',{key}))
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const panel=()=>document.querySelector('.hand-panel')
 const stats=()=>JSON.parse(panel().dataset.stats)
 const button=text=>[...panel().querySelectorAll('button')].find(b=>b.textContent===text).click()
 const until=async ready=>{
  for(let i=0;i<350;i++){
   const error=panel()?.querySelector('[role=alert]')
   if(error)throw Error(error.textContent)
   if(ready())return
   await sleep(100)
  }
  throw Error('Timeout '+ready)
 }
 const data={width:innerWidth,height:innerHeight,errors:[],secure:isSecureContext,
  camera:typeof navigator.mediaDevices?.getUserMedia,worker:typeof Worker,wasm:typeof WebAssembly,offscreen:typeof OffscreenCanvas,
  alpha:canvas.getContext('webgl2').getContextAttributes().alpha,modal:!!document.querySelector('dialog')}
 window.addEventListener('error',e=>data.errors.push(e.message))
 const sample=async ms=>{
  const list=[]
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  let last=await frame(),start=last
  const before=panel()?stats():null
  while(last-start<ms){
   const now=await frame()
   list.push(now-last)
   last=now
  }
  const {drawCalls,triangles,dpr,graphics}=state()
  list.sort((a,b)=>a-b)
  const frameMs=(last-start)/list.length
  const after=panel()?stats():null
  return {drawCalls,triangles,dpr,graphics,frameMs,fps:1000/frameMs,p1:1000/list[Math.floor(.99*list.length)],
   hz:after&&1000*(after.count-before.count)/(after.elapsed-before.elapsed),after}
 }
 try{
  key('r');key('c')
  await until(()=>state().frames>=60&&!state().auto)
  data.off=await sample(3000)
  key('h')
  await until(panel)
  button('Simular')
  await until(()=>stats().active)
  data.actions=[]
  data.turn=[]
  const observer=new MutationObserver(()=>{
   const {action,sector,angle}=state()
   if(['wave','snap','close'].includes(action)&&data.actions.at(-1)!==action)data.actions.push(action)
   if(data.turn.at(-1)?.sector!==sector)data.turn.push({sector,angle})
  })
  observer.observe(canvas,{attributes:true,attributeFilter:['data-telemetry']})
  try{data.mock=await sample(12000)}finally{observer.disconnect()}
  if(data.actions.join(',')!=='wave,snap,close')data.errors.push('Gestos inesperados '+data.actions.join(','))
  if(data.turn.map(v=>v.sector).join(',')!=='Dorso,Lateral,Palma,Lateral,Dorso')data.errors.push('Giro incompleto')
  button('Parar')
  await sleep(600)
  const camera=document.createElement('canvas')
  camera.width=640;camera.height=480
  const ctx=camera.getContext('2d')
  let n=0,stream
  setInterval(()=>{
   ctx.fillStyle='#222'
   ctx.fillRect(0,0,640,480)
   ctx.fillStyle='#999'
   ctx.fillRect(n++%590,150,50,50)
  },33)
  Object.defineProperty(navigator,'mediaDevices',{value:{enumerateDevices:async()=>[],
    getUserMedia:async()=>stream=camera.captureStream(30)}})
  for(const backend of window.soak?['CPU']:['CPU','GPU']){
   try{
    const select=panel().querySelector('[aria-label=Processador]')
    select.value=backend
    select.dispatchEvent(new Event('change',{bubbles:true}))
    await sleep(150)
    button('Ativar câmera')
    await until(()=>stats().count>=15)
    if(window.soak){
     data.minutes=[]
     for(let i=0;i<15;i++){
      const minute=await sample(60000)
      if(!minute.hz||!stream.active)throw Error(panel().querySelector('[role=alert]')?.textContent||'Fluxo interrompido')
      data.minutes.push(minute)
      await window.__TAURI__.core.invoke('progress',{minute:i+1,fps:minute.fps,hz:minute.hz})
     }
    }else data[backend]=await sample(10000)
   }catch(e){data.errors.push(backend+' '+String(e))}
   if(panel().dataset.mode!=='off')button('Parar')
   await sleep(500)
   if(stream?.active)throw Error('Vídeo ativo após parar')
  }
 }catch(e){data.errors.push(String(e))}
 await window.__TAURI__.core.invoke('result',{data:JSON.stringify(data),success:!data.errors.length})
})()
