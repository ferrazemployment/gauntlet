import type {Hand,Point} from './types.ts'
import {FingerCalibration,measureFingers,type Fingers} from './fingers.ts'
export const defaults={sensitivity:1,smoothing:.38,dead:.006,depth:.4}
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
 const fingers=measureFingers(spatial)
 if(!fingers)return
 // Relative scale from the image landmarks. World landmarks are centred
 // on the hand and cannot describe its absolute distance to the camera.
 const span=(i:number,j:number)=>Math.hypot(p[i].x-p[j].x,(p[i].y-p[j].y)/aspect,p[i].z-p[j].z)
 const extent=(span(0,9)+span(5,17))*.5
 if(!Number.isFinite(extent)||extent<1e-5)return
 const center=[0,5,9,13,17].reduce((c,i)=>({x:c.x+p[i].x/5,y:c.y+p[i].y/5}),{x:0,y:0})
 const tilt=Math.asin(Math.max(-1,Math.min(1,(middle.z-wrist.z)/size)))
 const roll=Math.atan2((p[9].x-p[0].x)*aspect,p[0].y-p[9].y)
 let extended=0,folded=0
 for(const [base,middle,tip] of [fingers.index,fingers.middle,fingers.ring,fingers.little]){
  const bend=.4*base+.4*middle+.2*tip
  if(bend<.22)extended++
  if(bend>.65)folded++
 }
 const grip:Grip=extended===4?'aberta':folded===4?'fechada':'parcial'
 return {...center,roll,tilt,grip,fingers,extent}
}
type Pose=NonNullable<ReturnType<typeof normalize>>
export class HandFilter{
 config={...defaults}
 pose?:Pose
 private neutral?:Pose
 private calibration=new FingerCalibration()
 private raw?:Fingers
 private candidate:Grip='parcial'
 private count=0
 last=-Infinity
 losses=0
 present=false
 calibrate(){if(this.present)this.neutral=this.pose}
 calibrateFingers(grip:'aberta'|'fechada'){
  if(!this.present||!this.raw||this.candidate!==grip||this.count<3)return false
  this.calibration.set(grip,this.raw)
  return true
 }
 sample(hand:Hand|undefined,at:number,aspect=4/3){
  const raw=hand&&normalize(hand,aspect)
  if(!raw){
   if(this.present)this.losses++
   this.present=false
   this.count=0
   return
  }
  const elapsed=at-this.last
  const prev=elapsed<250?this.pose:undefined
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
  this.raw=raw.fingers
  this.pose={x:mix('x'),y:mix('y'),tilt:mix('tilt',true),roll:mix('roll',true),
   extent:prev?prev.extent+(raw.extent-prev.extent)*gain:raw.extent,
   fingers:this.calibration.apply(raw.fingers,prev?.fingers,gain,dead),
   grip:this.count>=3?raw.grip:prev?.grip??'parcial'}
 }
 get target(){
  const p=this.pose,n=this.neutral
  if(!p||!n)return
  const scale=(v:number,max:number)=>Math.min(max,Math.max(-max,v*this.config.sensitivity))
  const change=p.extent/n.extent-1
  const depth=Math.sign(change)*Math.max(0,Math.abs(change)-.04)*this.config.depth
  return {fingers:p.fingers,depth:scale(depth,.12),x:scale(n.x-p.x,.34),y:scale(n.y-p.y,.24),tilt:scale(p.tilt-n.tilt,.65),
   roll:scale(wrap(p.roll-n.roll),.85),grip:p.grip}
 }
}
