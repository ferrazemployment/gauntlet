import type {FingertipFilter} from '../tracking/fingertips.ts'
import type {PinchFilter} from '../tracking/pinch.ts'
import type {HandPose} from './handPose.ts'
import type {HandFilter} from '../tracking/filter.ts'
import type {Gesture} from '../tracking/gestures.ts'
import type {Machine} from './stateMachine.ts'
import {wrap} from '../scene/animations/angleSectors.ts'

export class HandControls{
 source?:HandFilter
 pinch?:PinchFilter
 fingertips?:FingertipFilter
 x=0
 y=0
 tilt=0
 roll=0
 active=false
 moving=false
 gesture?:Gesture
 private previous?:HandPose
 private ownedMotion?:Machine['state']['motion']
 private zoom=1
 private manualUntil=0
 private grip=''
 private state?:Machine['state']
 private seen=-Infinity
 samples=0
 totalDelay=0
 resetTiming(){
  this.seen=-Infinity
  this.samples=this.totalDelay=0
 }
 update(m:Machine,now:number,dt:number){
  const hand=this.source,s=m.state
  if(this.state&&this.state!==s)this.manualUntil=now+1500
  this.state=s
  const fresh=hand&&now-hand.last<250
  const own=this.ownedMotion===s.motion
  if(!own){this.previous=undefined;this.ownedMotion=undefined}
  if(s.zoom!==this.zoom){this.manualUntil=now+900;this.zoom=s.zoom}
  const manual=s.dragging||m.held||m.pressedStone||m.pending||s.focus||m.assembly!=='locked'||
    now<this.manualUntil||(s.time-s.lastInput<1.5&&(!own||s.lastInput!==s.start)&&s.lastInput>0)
  const target=fresh&&!manual?hand.target:undefined
  if(manual){
   // Start dragging or focusing a stone at the angle already on screen.
   s.yaw=m.viewYaw
   s.handYaw=0
  }else if(target?.yaw!==undefined){
   // Show the opposite face without reversing the tracked turn.
   s.handYaw=wrap(s.handYaw+wrap(target.yaw+Math.PI-m.viewYaw)*(1-Math.exp(-dt*20)))
  }else if(!hand||now-hand.last>650){
   s.handYaw*=Math.exp(-dt*9)
   if(Math.abs(s.handYaw)<.0001)s.handYaw=0
  }
  this.active=!!target
  const playing=own&&s.time-s.start<1.35&&(s.motion.action==='wave'||s.motion.action==='snap')
  this.gesture=playing?s.motion.action as Gesture:undefined
  if(target&&hand){
   if(hand.last!==this.seen){
    this.seen=hand.last
    this.totalDelay+=Math.max(0,performance.now()-hand.last)
    this.samples++
    if(hand.gesture&&hand.present&&!playing){
     this.gesture=hand.gesture
     m.command(hand.gesture)
     this.ownedMotion=s.motion
    }
   }
   if(!this.gesture&&target.grip!=='parcial'&&target.grip!==this.grip&&hand.present){
    this.grip=target.grip
    const pose=target.grip==='fechada'?'fist':target.grip==='aberta'?'open':target.grip
    if(m.handPose!==pose){
     this.previous??=m.handPose
     m.setHandPose(pose)
     this.ownedMotion=s.motion
    }
   }
  }else{
   hand?.cancelGesture()
   this.grip=''
   if(!fresh&&own&&this.previous!==undefined&&!manual){
    m.setHandPose(this.previous)
    this.previous=this.ownedMotion=undefined
   }
  }
  const k=1-Math.exp(-dt*(target?24:9))
  for(const key of ['x','y','tilt','roll'] as const){
   this[key]+=((target?.[key]??0)-this[key])*k
   if(!target&&Math.abs(this[key])<.0001)this[key]=0
  }
  this.moving=!!target||this.previous!==undefined||!!(this.x||this.y||this.tilt||this.roll||s.handYaw)
 }
}
export const handControls=new HandControls()
