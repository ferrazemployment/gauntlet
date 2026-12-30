// Invoked only by the incognito Tauri example, without a real pointer.
;(async()=>{
 const canvas=document.querySelector('canvas')
 if(!canvas?.dataset.telemetry||window.measuring)return
 window.measuring=true
 const state=()=>JSON.parse(canvas.dataset.telemetry)
 const key=key=>window.dispatchEvent(new KeyboardEvent('keydown',{key}))
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const until=async (ready,label)=>{
  for(let i=0;i<100;i++){
   if(ready(state()))return
   await sleep(80)
  }
  throw Error(label)
 }
 const sample=async duration=>{
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const samples=[]
  let last=await frame(),start=last
  while(last-start<duration){
   const now=await frame()
   samples.push(now-last)
   last=now
  }
  samples.sort((a,b)=>a-b)
  const frameMs=(last-start)/samples.length
  const {graphics,drawCalls,triangles,dpr,action,focus}=state()
  return {graphics,drawCalls,triangles,dpr,action,focus,count:samples.length,
   fps:1000/frameMs,p1:1000/samples[Math.floor(samples.length*.99)],frameMs}
 }
 const data={width:innerWidth,height:innerHeight,errors:[]}
 window.addEventListener('error',e=>data.errors.push(e.message))
 try{
  if(document.querySelector('dialog')||!canvas.getContext('webgl2')?.getContextAttributes().alpha)
   throw Error('Modal ou contexto opaco')
  key('r');key('c')
  await until(s=>s.graphics==='quality'&&s.frames>=45&&!s.auto,'qualidade')
  data.rotation=await sample(3000)
  key('1')
  await until(s=>s.power?.phase==='active','poder')
  data.power=await sample(1650)
  await until(s=>!s.power,'dissipação')
  key('f')
  await until(s=>s.action==='fist','punho')
  key('a')
  await until(s=>s.assembly==='disassembling','desmontagem')
  await until(s=>s.assembly==='locked','remontagem')
  data.assembly=state().assembly
  key('r');key('c');key('g')
  await sleep(250)
  document.querySelector('.graphics-menu input').click()
  await until(s=>s.graphics==='performance'&&s.frames>=75,'desempenho')
  data.performance=await sample(3000)
  key('s')
  await until(s=>s.limited&&s.frames>=32,'repouso')
  const {fps,p1,frameMs,drawCalls,triangles,dpr}=state()
  data.still={fps,p1,frameMs,drawCalls,triangles,dpr}
 }catch(error){data.errors.push(String(error))}
 await window.__TAURI__.core.invoke('result',{data:JSON.stringify(data),success:!data.errors.length})
})()
