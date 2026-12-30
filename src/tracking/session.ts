import {capture,cameraError} from './camera'
import {vision} from './vision'
import {mockHand} from './mock'
import {HandFilter} from './filter'
import type {Backend,Hand} from './types'

export const empty={
 firstMs:0,firstAt:0,discarded:0,steadyMs:0,steadyDelay:0,rate:0,
 hz:0,camera:0,width:0,height:0,ms:0,latency:0,side:'',score:0,grip:'',
 losses:0,count:0,blocked:0,elapsed:0,
 recentMs:null as number|null,recentDelay:null as number|null,
 withHand:0,withoutHand:0,withHandMs:0,withoutHandMs:0
}
type Options={
 source:'mock'|'camera',video:HTMLVideoElement,backend:Backend,id:string,signal:AbortSignal,
 hand:HandFilter,draw:(hand?:Hand)=>void,report:(stats:typeof empty)=>void,
 connected:()=>void,error:(message:string)=>void
}

// One signal owns capture, inference and both clocks. Nothing here depends on React or Three.
export async function runSession({source,video,backend,id,signal,hand,draw,report,connected,error}:Options){
 let latest:Hand|undefined,count=0,frames=0,ms=0,latency=0,blocked=0
 let start=performance.now(),last=start,frameCount=0,sampleCount=0
 let firstMs=0,firstAt=0,firstDelay=0,discarded=0
 let previousMs=0,previousDelay=0
 let withHand=0,withoutHand=0,withCost=0,withoutCost=0
 const fail=(message:string)=>{if(!signal.aborted)error(message)}
 function receive(result:Hand|undefined,at:number,cost=0,denied=0){
  if(signal.aborted)return
  const now=performance.now(),delay=now-at
  if(!count){firstMs=cost;firstAt=now;firstDelay=delay}
  if(delay>=250)discarded++
  count++;ms+=cost;latency+=delay;blocked=denied
  hand.sample(delay>=250?undefined:result,at,video.videoWidth/video.videoHeight||4/3)
  latest=hand.present?result:undefined
  // Compare warm, usable camera results without retaining images or coordinates.
  if(source==='camera'&&count>1&&delay<250){
   if(latest){withHand++;withCost+=cost}
   else{withoutHand++;withoutCost+=cost}
  }
  draw(latest)
 }
 const timer=setInterval(()=>{
  const now=performance.now(),dt=now-last,samples=count-sampleCount
  if(now-hand.last>250&&hand.present){hand.sample(undefined,now);latest=undefined;draw()}
  report({
   hz:samples*1000/dt,camera:(frames-frameCount)*1000/dt,
   recentMs:samples?(ms-previousMs)/samples:null,recentDelay:samples?(latency-previousDelay)/samples:null,
   withHand,withoutHand,withHandMs:withCost/(withHand||1),withoutHandMs:withoutCost/(withoutHand||1),
   width:video.videoWidth,height:video.videoHeight,ms:ms/(count||1),latency:latency/(count||1),
   side:latest?.side??'',score:latest?.score??0,grip:hand.present?hand.pose?.grip??'':'',
   firstMs,firstAt:firstAt?firstAt-start:0,discarded,
   steadyMs:(ms-firstMs)/Math.max(1,count-1),steadyDelay:(latency-firstDelay)/Math.max(1,count-1),
   rate:count>1?(count-1)*1000/(now-firstAt):0,
   losses:hand.losses,count,blocked,elapsed:now-start
  })
  frameCount=frames;sampleCount=count;last=now;previousMs=ms;previousDelay=latency
 },500)
 signal.addEventListener('abort',()=>clearInterval(timer))
 if(source==='mock'){
  const mock=setInterval(()=>{const now=performance.now();receive(mockHand(now-start),now)},49)
  signal.addEventListener('abort',()=>clearInterval(mock))
  return
 }
 try{
  if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||
     typeof WebAssembly==='undefined'||typeof createImageBitmap==='undefined'){
   throw Error('O navegador não suporta o processamento em Worker. Use a simulação.')
  }
  await capture(video,id,signal,()=>fail('Câmera desconectada.'))
  if(signal.aborted)return
  start=last=performance.now()
  connected()
  vision(video,backend,signal,receive,()=>frames++,fail)
 }catch(e){fail(cameraError(e))}
}
