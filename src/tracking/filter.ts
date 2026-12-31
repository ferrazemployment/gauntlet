import type {Hand,Point} from './types.ts'
import {Gestures,type Gesture} from './gestures.ts'
export const defaults={sensitivity:1,smoothing:.38,dead:.006}
export type Grip='aberta'|'fechada'|'parcial'
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const length=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export function normalize(hand:Hand,aspect:number){
 const p=hand.points
 if(p.length!==21||!p.every(v=>Number.isFinite(v.x+v.y+v.z)))return
 const spatial=hand.world.length===21?hand.world:p.map(v=>({...v,y:v.y/aspect}))
 if(!spatial.every(v=>Number.isFinite(v.x+v.y+v.z)))return
 const wrist=spatial[0],middle=spatial[9],size=length(wrist,middle)
 if(size<1e-5)return
 const center=[0,5,9,13,17].reduce((c,i)=>({x:c.x+p[i].x/5,y:c.y+p[i].y/5}),{x:0,y:0})
 const tilt=Math.asin(Math.max(-1,Math.min(1,(middle.z-wrist.z)/size)))
 const roll=Math.atan2((p[9].x-p[0].x)*aspect,p[0].y-p[9].y)
 let extended=0,folded=0
 for(const i of [5,9,13,17]){
  const reach=(length(spatial[i+3],wrist)-length(spatial[i+1],wrist))/size
  if(reach>.18)extended++
  if(reach<-.06)folded++
 }
 const grip:Grip=extended>=3?'aberta':folded>=3?'fechada':'parcial'
 const signals={grip,x:(p[9].x+p[12].x)/2,
  span:Math.hypot(p[9].x-p[0].x,(p[9].y-p[0].y)/aspect,p[9].z-p[0].z),
  gap:length(spatial[4],spatial[12])/size,reach:length(spatial[12],wrist)/size}
 return {...center,roll,tilt,grip,signals}
}
type Pose=Omit<NonNullable<ReturnType<typeof normalize>>,'signals'>
export class HandFilter{
 config={...defaults}
 private gestures=new Gestures()
 gesture?:Gesture
 pose?:Pose
 private neutral?:Pose
 private candidate:Grip='parcial'
 private count=0
 last=-Infinity
 losses=0
 present=false
 cancelGesture(){
  this.gestures.reset()
  this.gesture=undefined
 }
 calibrate(){if(this.present)this.neutral=this.pose;this.cancelGesture()}
 sample(hand:Hand|undefined,at:number,aspect=4/3){
  const raw=hand&&normalize(hand,aspect)
  if(!raw){
   this.cancelGesture()
   if(this.present)this.losses++
   this.present=false
   this.count=0
   return
  }
  const elapsed=at-this.last
  const prev=elapsed<250?this.pose:undefined
  if(!prev)this.cancelGesture()
  this.gesture=this.gestures.sample(raw.signals,at)
  this.present=true
  this.last=at
  this.neutral??=raw
  const {dead,smoothing}=this.config
  // Preserve the tuned response at 20 Hz even when camera frames arrive unevenly.
  const gain=1-Math.pow(smoothing,elapsed/50)
  const mix=(key:'x'|'y'|'tilt'|'roll',angular=false)=>{
   if(!prev)return raw[key]
   const diff=angular?wrap(raw[key]-prev[key]):raw[key]-prev[key]
   return prev[key]+(Math.abs(diff)<dead*(angular?3:1)?0:diff*gain)
  }
  this.count=prev&&this.candidate===raw.grip?this.count+1:1
  this.candidate=raw.grip
  this.pose={x:mix('x'),y:mix('y'),tilt:mix('tilt',true),roll:mix('roll',true),
   grip:this.count>=3?raw.grip:prev?.grip??'parcial'}
 }
 get target(){
  const p=this.pose,n=this.neutral
  if(!p||!n)return
  const scale=(v:number,max:number)=>Math.min(max,Math.max(-max,v*this.config.sensitivity))
  return {x:scale(n.x-p.x,.34),y:scale(n.y-p.y,.24),tilt:scale(p.tilt-n.tilt,.65),
   roll:scale(wrap(p.roll-n.roll),.85),grip:p.grip}
 }
}
