import type {FixedHandPose} from '../interaction/handPose.ts'
import {fingerShape,fixedHandShape,projectedHandShape,type FingerShape} from './handShape.ts'
import type {Hand,Point} from './types.ts'
import {Gestures,type Gesture} from './gestures.ts'
import {wrap} from '../scene/animations/angleSectors.ts'
export {wrap}
export const defaults={sensitivity:1,smoothing:.38,dead:.006}
export type Grip='aberta'|'fechada'|'parcial'|FixedHandPose
const length=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)

// Project the knuckle line into the plane perpendicular to the wrist
// axis. The two coordinates stay signed even when the hand is edge-on.
function orientation(p:Point[]){
 const offset=(key:keyof Point)=>(p[5][key]+p[9][key]+p[13][key]+p[17][key])/4-p[0][key]
 const x=offset('x'),y=offset('y'),z=offset('z')
 const flat=Math.hypot(x,y),size=Math.hypot(flat,z)
 if(size<1e-5)return
 if(flat<size*.16)return {yaw:undefined,tilt:Math.atan2(z,flat),roll:undefined}
 const across=(key:keyof Point)=>3*(p[17][key]-p[5][key])+p[13][key]-p[9][key]
 const a=across('x'),b=across('y'),c=across('z')
 const lateral=(x*b-y*a)/flat
 const depth=(flat*c-z*(x*a+y*b)/flat)/size
 const yaw=Math.hypot(lateral,depth)>size*.45?Math.atan2(-depth,lateral):undefined
 return {yaw,tilt:Math.atan2(z,flat),roll:Math.atan2(x,-y)}
}
export function normalize(hand:Hand,aspect:number){
 const p=hand.points
 if(p.length!==21||!p.every(v=>Number.isFinite(v.x+v.y+v.z)))return
 const spatial=hand.world.length===21?hand.world:p.map(v=>({...v,y:v.y/aspect}))
 if(!spatial.every(v=>Number.isFinite(v.x+v.y+v.z)))return
 const wrist=spatial[0],middle=spatial[9],size=length(wrist,middle)
 if(size<1e-5)return
 const center=[0,5,9,13,17].reduce((c,i)=>({x:c.x+p[i].x/5,y:c.y+p[i].y/5}),{x:0,y:0})
 const angles=orientation(spatial)
 if(!angles)return
 let extended=0,folded=0
 const shapes:FingerShape[]=[]
 for(const i of [5,9,13,17]){
  const reach=(length(spatial[i+3],wrist)-length(spatial[i+1],wrist))/size
  shapes.push(fingerShape(spatial[i],spatial[i+1],spatial[i+3],reach))
  if(reach>.18)extended++
  if(reach<-.06)folded++
 }
 const spatialPose=fixedHandShape(spatial,size,shapes[0],shapes[1],shapes[2],shapes[3])
 const fixed=spatialPose==='victory'||spatialPose==='horns-thumb'?spatialPose:projectedHandShape(p,aspect)??spatialPose
 const gap=length(spatial[4],spatial[12])/size,reach=length(spatial[12],wrist)/size
 const baseGrip=extended>=3?'aberta':folded>=3?'fechada':'parcial'
 // Keep thumb-to-middle contact available to the snap detector.
 const grip:Grip=fixed==='victory'&&gap<.27&&reach>.85?baseGrip:fixed??baseGrip
 const signals={grip,x:(p[9].x+p[12].x)/2,
  span:Math.hypot(p[9].x-p[0].x,(p[9].y-p[0].y)/aspect,p[9].z-p[0].z),
  gap,reach}
 return {...center,...angles,grip,signals}
}
type Pose=Omit<NonNullable<ReturnType<typeof normalize>>,'signals'|'roll'>&{roll:number}
export class HandFilter{
 config={...defaults}
 private gestures=new Gestures()
 gesture?:Gesture
 pose?:Pose
 private neutral?:Pose
 private side?:string
 private yawBias=0
 private candidate:Grip='parcial'
 private count=0
 last=-Infinity
 losses=0
 present=false
 cancelGesture(){
  this.gestures.reset()
  this.gesture=undefined
 }
 calibrate(){
  if(this.present&&this.pose){
   this.neutral=this.pose
   const yaw=this.pose.yaw
   if(yaw!==undefined&&Math.abs(Math.cos(yaw))>.8)this.yawBias=yaw-Math.round(yaw/Math.PI)*Math.PI
  }
  this.cancelGesture()
 }
 sample(hand:Hand|undefined,at:number,aspect=4/3){
  const measured=hand&&normalize(hand,aspect)
  if(!measured){
   this.cancelGesture()
   if(this.present)this.losses++
   this.present=false
   this.count=0
   return
  }
  const elapsed=at-this.last
  const prev=elapsed<250?this.pose:undefined
  const raw={...measured,roll:measured.roll??prev?.roll??this.neutral?.roll??0}
  // Handedness can flip briefly in profile. Lock it for the same tracked
  // hand, including short gaps as it turns past the camera.
  if((!this.side||elapsed>1000)&&hand&&(hand.side==='Left'||hand.side==='Right')&&hand.score>=.65){
   if(this.side!==hand.side)this.yawBias=0
   this.side=hand.side
  }
  if(raw.yaw!==undefined&&this.side==='Left')raw.yaw+=Math.PI
  if(!prev)this.cancelGesture()
  this.gesture=this.gestures.sample(raw.signals,at)
  this.present=true
  this.last=at
  this.neutral??=raw
  const {dead,smoothing}=this.config
  // Preserve the tuned response at 20 Hz even when camera frames arrive unevenly.
  const gain=1-Math.pow(smoothing,elapsed/50)
  const mix=(key:'x'|'y'|'tilt'|'roll',angular=false)=>{
   const value=raw[key]
   if(!prev)return value
   const diff=angular?wrap(value-prev[key]):value-prev[key]
   return prev[key]+(Math.abs(diff)<dead*(angular?3:1)?0:diff*gain)
  }
  this.count=prev&&this.candidate===raw.grip?this.count+1:1
  this.candidate=raw.grip
  let yaw=raw.yaw
  if(yaw===undefined)yaw=prev?.yaw
  else if(prev?.yaw!==undefined){
   const delta=wrap(yaw-prev.yaw)
   yaw=prev.yaw+(Math.abs(delta)<dead*4?0:delta*gain)
  }
  this.pose={x:mix('x'),y:mix('y'),tilt:mix('tilt',true),roll:mix('roll',true),yaw,
   grip:this.count>=3?raw.grip:prev?.grip??'parcial'}
 }
 get target(){
  const p=this.pose,n=this.neutral
  if(!p||!n)return
  const scale=(v:number,max:number)=>Math.min(max,Math.max(-max,v*this.config.sensitivity))
  return {yaw:p.yaw===undefined?undefined:wrap(p.yaw-this.yawBias),
   x:scale(n.x-p.x,.34),y:scale(n.y-p.y,.24),tilt:scale(p.tilt-n.tilt,.65),
   roll:scale(wrap(p.roll-n.roll),.85),grip:p.grip}
 }
}
