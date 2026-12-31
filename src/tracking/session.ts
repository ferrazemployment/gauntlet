import {capture,cameraError} from './camera'
import {vision} from './vision'
import {mockHand} from './mock'
import {HandFilter} from './filter'
import {selectHandRoles} from './pinch'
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
 hand:HandFilter,secondaryInput?:{sample:(hand:Hand|undefined,at:number,aspect:number)=>void},draw:(hand?:Hand,secondary?:Hand)=>void,report:(stats:typeof empty)=>void,
 connected:()=>void,error:(message:string)=>void
}

// One signal owns capture, inference and both clocks. Nothing here depends on React or Three.
export async function runSession({source,video,backend,id,signal,hand,secondaryInput,draw,report,connected,error}:Options){
 let latest:Hand|undefined,latestSecondary:Hand|undefined,lastSampleAt=-Infinity
 let count=0,frames=0,ms=0,latency=0,blocked=0
 let start=performance.now(),last=start,frameCount=0,sampleCount=0
 let firstMs=0,firstAt=0,firstDelay=0,discarded=0
 let previousMs=0,previousDelay=0
 let withHand=0,withoutHand=0,withCost=0,withoutCost=0
 const fail=(message:string)=>{if(!signal.aborted)error(message)}
 function receive(hands:Hand[],at:number,cost=0,denied=0){
  if(signal.aborted)return
  const now=performance.now(),delay=now-at
  if(!count){firstMs=cost;firstAt=now;firstDelay=delay}
  if(delay>=250)discarded++
  count++;ms+=cost;latency+=delay;blocked=denied
  const usable=delay>=250?[]:hands
  const [result,secondary]=secondaryInput?selectHandRoles(usable):[usable[0]]
  const aspect=video.videoWidth/video.videoHeight||4/3
  hand.sample(result,at,aspect)
  secondaryInput?.sample(secondary,at,aspect)
  latest=hand.present?result:undefined
  latestSecondary=secondary?.points.length===21?secondary:undefined
  lastSampleAt=at
  // Compare warm, usable camera results without retaining images or coordinates.
  if(source==='camera'&&count>1&&delay<250){
   if(latest||latestSecondary){withHand++;withCost+=cost}
   else{withoutHand++;withoutCost+=cost}
  }
  draw(latest,latestSecondary)
 }
 const timer=setInterval(()=>{
  const now=performance.now(),dt=now-last,samples=count-sampleCount
  if(now-lastSampleAt>=250&&(latest||latestSecondary)){
   hand.sample(undefined,now)
   secondaryInput?.sample(undefined,now,1)
   latest=latestSecondary=undefined
   draw()
  }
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
  const mock=setInterval(()=>{const now=performance.now();const result=mockHand(now-start);receive(result?[result]:[],now)},49)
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
  vision(video,backend,!!secondaryInput,signal,receive,()=>frames++,fail)
 }catch(e){fail(cameraError(e))}
}
