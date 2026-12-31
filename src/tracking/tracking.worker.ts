import {HandLandmarker,FilesetResolver} from '@mediapipe/tasks-vision'
import type {RequestFrame,Reply} from './types'

// Isolate the SDK's metrics transport inside this dedicated worker.
const local=(name:string)=>new URL('/tracking/'+name,location.href).href
const model=local('hand_landmarker.task')
const allowed=new Set([model,local('vision_wasm_module_internal.wasm')])
const load=globalThis.fetch.bind(globalThis)
let blocked=0
globalThis.fetch=async(input,init)=>{
 const request=new Request(input,init)
 if(request.method!=='GET'||!allowed.has(request.url)){
  blocked++
  throw Error('Acesso externo bloqueado')
 }
 return load(request,{redirect:'error'})
}
let tracker:HandLandmarker
const send=(data:Reply)=>postMessage(data)
self.onmessage=async({data}:MessageEvent<RequestFrame>)=>{
 try{
  if('backend' in data){
   const files=await FilesetResolver.forVisionTasks(local('').slice(0,-1),true)
   tracker=await HandLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:model,delegate:data.backend},
    runningMode:'VIDEO',numHands:data.twoHands?2:1,canvas:new OffscreenCanvas(1,1)
   })
   send({ready:true})
   return
  }
  const start=performance.now()
  const result=tracker.detectForVideo(data.frame,data.at)
  const hands=result.landmarks.map((points,i)=>{
   const category=result.handedness[i]?.[0]
   return {points,world:result.worldLandmarks[i]??[],side:category?.categoryName??'?',score:category?.score??0}
  })
  send({hands,ms:performance.now()-start,at:data.at,blocked})
 }catch(e){send({error:e instanceof Error?e.message:'Falha no Worker'})}
 finally{if('frame' in data)data.frame.close()}
}
