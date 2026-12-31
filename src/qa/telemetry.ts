import {powerAt} from '../scene/stones/powers'
import type {WebGLRenderer} from 'three'
import type {Machine} from '../interaction/stateMachine'
import {tiers,tierIndex} from '../interaction/velocityTracker'
import {controls} from '../interaction/controls'
import {config} from '../app/config'
export function telemetry(r:WebGLRenderer,m:Machine,graphics?:import('../app/graphics').Graphics){
 const frames:number[]=[]
 let last=0,reduced=false,wasLimited=false
 return (ms:number,time:number,limited:boolean,orbit?:{x:number,y:number,focal:number,distance:number,matrix:number[]},returnTarget?:{x:number,y:number,index:number,time:number})=>{
  if(ms<=0||document.hidden)return
  if(wasLimited!==limited){
   wasLimited=limited
   frames.length=0
   return
  }
  frames.push(ms);if(frames.length>240)frames.shift()
  if(time-last<250)return
  last=time
  const sorted=[...frames].sort((a,b)=>a-b),avg=frames.reduce((a,b)=>a+b)/frames.length
  const s=m.state
  if(graphics!=='quality'&&!limited&&!reduced&&config.target!=='web-desktop'&&frames.length>=60&&sorted[Math.floor(sorted.length*.6)]>22){
   r.setPixelRatio(Math.max(.75,r.getPixelRatio()*.72));reduced=true
   document.documentElement.dataset.economy='true'
  }
  const data={target:config.target,graphics,limited,frames:frames.length,fps:1000/avg,p1:1000/sorted[Math.floor(.99*sorted.length)],
   frameMs:avg,drawCalls:r.info.render.calls,triangles:r.info.render.triangles,...r.info.memory,dpr:r.getPixelRatio(),
   tier:tiers[tierIndex(s.velocity)],radPerSec:s.velocity,sector:m.angleSector,angle:((Math.round(m.viewYaw*180/Math.PI)%360)+360)%360,
   zoom:s.zoom,assembly:m.assembly,auto:s.auto,rest:s.rest,zone:s.motion.zone,action:s.motion.action,handPose:m.handPose,clicks:s.count,focus:s.focus,
   power:powerAt(s.focus,s.time-s.start),orbitTime:s.orbitTime,orbitRate:m.orbitRate,returnTarget:m.held?returnTarget:undefined,aimedStone:m.aimedStone,orbit,held:m.held?.zone,seated:[...m.seated]}
  r.domElement.dataset.telemetry=JSON.stringify(data)
  controls.dispatchEvent(new CustomEvent('status',{detail:data}))
 }
}
