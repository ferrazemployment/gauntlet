import type {Backend,Hand,Reply} from './types'

export function vision(video:HTMLVideoElement,backend:Backend,twoHands:boolean,signal:AbortSignal,
 receive:(hands:Hand[],at:number,ms:number,blocked:number)=>void,
 cameraFrame:()=>void,fail:(message:string)=>void){
 const worker=new Worker(new URL('./tracking.worker.ts',import.meta.url),{type:'module'})
 let ready=false,busy=false,next=0,handle=0,lastVideo=-1,first=true
 let missingSince:number|undefined
 const native=typeof video.requestVideoFrameCallback==='function'
 let timeout=window.setTimeout(()=>fail('Tempo esgotado ao carregar o modelo.'),20000)
 function schedule(){
  handle=native?video.requestVideoFrameCallback(tick):requestAnimationFrame(tick)
 }
 async function tick(){
  if(signal.aborted)return
  schedule()
  if(video.readyState<2||lastVideo===video.currentTime)return
  lastVideo=video.currentTime
  cameraFrame()
  const at=performance.now()
  if(!ready||busy||at<next)return
  next=Math.max(at+15,Math.min(next+49,at+49))
  busy=true
  timeout=window.setTimeout(()=>fail('Inferência sem resposta. Tente CPU.'),first?20000:5000)
  let frame:ImageBitmap|undefined
  try{
   frame=await createImageBitmap(video)
   if(signal.aborted){frame.close();return}
   worker.postMessage({frame,at},[frame])
  }catch{frame?.close();if(!signal.aborted)fail('Falha ao transferir vídeo ao Worker.')}
 }
 worker.onmessage=({data}:MessageEvent<Reply>)=>{
  if(signal.aborted)return
  clearTimeout(timeout)
  if('error' in data)return fail(data.error)
  if('ready' in data){ready=true;next=performance.now();return}
  first=false
  busy=false
  // Give the renderer breathing room only during sustained, costly palm searches.
  // A detection restores the normal cadence immediately, even before grip confirmation.
  if(data.hands.length)missingSince=undefined
  else{
   missingSince??=data.at
   if(data.at-missingSince>=2000&&data.ms>=40)next=Math.max(next,performance.now()+50)
  }
  receive(data.hands,data.at,data.ms,data.blocked)
 }
 worker.onerror=e=>{if(!signal.aborted)fail(e.message||'Worker incompatível. Use a simulação.')}
 signal.addEventListener('abort',()=>{
  clearTimeout(timeout)
  if(native)video.cancelVideoFrameCallback(handle)
  else cancelAnimationFrame(handle)
  worker.terminate()
 },{once:true})
 worker.postMessage({backend,twoHands})
 schedule()
}
