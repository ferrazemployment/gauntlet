import type {FixedHandPose,HandPose} from './handPose.ts'
import {powerDuration,rewind} from '../scene/stones/powers.ts'
import {phase} from '../scene/animations/autoAssembly.ts'
import {sector} from '../scene/animations/angleSectors.ts'
import {tiers,tierIndex,VelocityTracker} from './velocityTracker.ts'
export type Zone='palm'|'back'|'cuff'|'void'|`finger:${string}`|`stone:${string}`
export type Command='spin'|'auto'|'reset'|'assembly'|'snap'|'fist'|'wave'|FixedHandPose|`stone:${string}`
export type StoneZone=`stone:${string}`
type HeldStone={zone:StoneZone,x:number,y:number,input:'pointer'|'pinch'|'dwell'}
export function transition(count:number,zone:Zone,speed:number){
 const single=zone.startsWith('stone:')?'focus':zone.startsWith('finger:')?'flex':
  zone==='palm'?'close':zone==='back'?'open':zone==='cuff'?'assembly':'spin'
 const action=([single,'fist','snap','wave','assembly'] as const)[Math.min(5,Math.max(1,count))-1]
 const index=tierIndex(speed)
 return {action,zone,tier:tiers[index],gain:1+index*.26}
}
type Motion=ReturnType<typeof transition>

export function initial(rest:'slow-spin'|'still'){
 return {yaw:-.45,handYaw:0,pitch:.14,zoom:1,rest,auto:true,closed:false,dragging:false,velocity:0,
  time:0,orbitTime:0,lastTracking:0,lastInput:0,start:-100,cycle:-100,focus:'',motion:transition(1,'back',0) as Motion|(Omit<Motion,'action'>&{action:'pose'}),count:0,
  fixedPose:undefined as FixedHandPose|undefined,
  view:sector(-.45,.14) as ReturnType<typeof sector>,gripStart:-100}
}
export class Machine {
 state:ReturnType<typeof initial>
 readonly seated=new Set<string>()
 pointerActive=false
 pressedStone?:HeldStone['zone']
 held?:HeldStone
 aimedStone?:StoneZone
 get orbitRate(){return this.aimedStone ? .4 : 1}
 docked?:{zone:string,time:number}
 tracker=new VelocityTracker()
 private glide=0
 private lastTurn=0
 private turnedAt=-1
 pending?:{zone:Zone,count:number,until:number,speed:number}
 interval:number
 defaultRest:'slow-spin'|'still'
 private readonly defaultSeated:readonly string[]
 constructor(rest:'slow-spin'|'still',interval:number,defaultSeated:readonly string[]=[]){
  this.state=initial(rest);this.interval=interval;this.defaultRest=rest
  this.defaultSeated=defaultSeated
  defaultSeated.forEach(zone=>this.seated.add(zone))
 }
 get assembly(){return phase(this.state.time-this.state.cycle)}
 get handPose():HandPose{return this.state.fixedPose??(this.state.closed?'fist':'open')}
 get viewYaw(){return this.state.yaw+this.state.handYaw}
 get angleSector(){return sector(this.viewYaw,this.state.pitch)}
 pressStone(zone:HeldStone['zone']){
  if(this.assembly!=='locked'||this.held||this.pressedStone)return false
  this.pressedStone=zone
  return true
 }
 hold(zone:HeldStone['zone'],x:number,y:number,input:HeldStone['input']='pointer'){
  if(this.assembly!=='locked'||this.held)return false
  const s=this.state
  this.brake()
  s.focus=''
  s.lastInput=s.time
  this.pressedStone=undefined
  this.held={zone,x,y,input}
  return true
 }
 moveStone(x:number,y:number){
  if(!this.held)return
  this.held.x=x
  this.held.y=y
  this.pending=undefined
  this.state.dragging=true
 }
 drop(inside:boolean,cancel=false){
  if(!this.held)return
  const {zone}=this.held,s=this.state
  this.held=undefined
  s.lastInput=s.time
  if(!cancel&&s.dragging){
   if(inside){
    this.seated.add(zone)
    this.docked={zone,time:s.time}
   }else this.seated.delete(zone)
  }else if(!cancel)this.click(zone)
  s.dragging=false
 }
 brake(){
  this.glide=0
  this.turnedAt=-1
 }
 release(){
  const s=this.state
  if(s.dragging&&s.rest==='slow-spin'&&this.assembly==='locked'&&s.time-this.turnedAt<.09){
   this.glide=this.lastTurn*Math.min(.32,s.velocity*.031)
  }
  s.dragging=false
 }
 click(zone:Zone){
  this.brake()
  const s=this.state,p=this.pending
  const same=p&&p.zone===zone&&s.time<=p.until
  this.pending={zone,count:same?p.count+1:1,until:s.time+.285,speed:Math.max(s.velocity,same?p.speed:0)}
  s.lastInput=s.time
 }
 drag(x:number,y:number){
  this.pending=undefined
  const s=this.state;s.dragging=true;s.focus='';s.lastInput=s.time
  s.yaw+=x;s.pitch=Math.max(-1.54,Math.min(1.54,s.pitch+y))
  s.velocity=this.tracker.sample(s.time,Math.hypot(x,y))
  this.lastTurn=x/(Math.hypot(x,y)||1)
  this.turnedAt=s.time
 }
 command(c:Command){
  if((this.held||this.pressedStone)&&c!=='reset')return
  this.brake()
  this.pending=undefined
  const s=this.state
  s.lastInput=s.time
  if(c==='reset'){
   this.pressedStone=this.held=this.docked=this.aimedStone=undefined
   this.seated.clear()
   this.defaultSeated.forEach(zone=>this.seated.add(zone))
   this.state=initial(this.defaultRest);this.tracker=new VelocityTracker();return
  }
  if(c==='auto'){s.auto=!s.auto;return}
  if(c==='spin'){s.rest=s.rest==='still'?'slow-spin':'still';s.focus='';return}
  if(c==='victory'||c==='horns'||c==='horns-thumb'){
   this.setHandPose(this.handPose===c?'open':c)
   return
  }
  if(c.startsWith('stone:'))this.apply(1,c as Zone,s.velocity)
  else this.apply(c==='fist'?2:c==='snap'?3:c==='wave'?4:5,'back',s.velocity)
 }
 setHandPose(pose:HandPose){
  if(pose===this.handPose||this.assembly!=='locked')return
  if(pose==='open'||pose==='fist'){
   this.apply(1,pose==='fist'?'palm':'back',0)
   return
  }
  const s=this.state
  s.start=s.lastInput=s.time
  s.motion={...transition(1,'back',0),action:'pose'}
  s.count=0
  s.focus=''
  this.setGrip(pose)
 }
 private setGrip(pose:HandPose){
  if(pose===this.handPose)return
  const s=this.state
  s.closed=pose==='fist'
  s.fixedPose=pose==='open'||pose==='fist'?undefined:pose
  s.gripStart=s.time
 }
 apply(count:number,zone:Zone,speed:number){
  const s=this.state,move=transition(count,zone,speed)
  if(move.action==='spin'){this.command('spin');return}
  if(this.assembly!=='locked')return
  s.start=s.lastInput=s.time;s.motion=move;s.count=Math.min(count,5)
  s.view=this.angleSector
  s.focus=move.action==='focus'?zone:''
  if(move.action==='assembly')s.cycle=s.time
  if(move.action==='fist')this.setGrip(s.closed?'open':'fist')
  if(move.action==='open'||move.action==='close')this.setGrip(move.action==='close'?'fist':'open')
 }
 advance(dt:number,tracking=false){
  const s=this.state
  const elapsed=s.time-s.start
  const rewindStep=s.focus==='stone:time'?rewind(elapsed+dt)-rewind(elapsed):0
  s.orbitTime+=(dt-rewindStep)*this.orbitRate
  s.time+=dt
  const p=this.pending
  if(!this.held&&p&&p.until<=s.time){this.pending=undefined;this.apply(p.count,p.zone,p.speed)}
  if(s.focus&&s.time-s.start>=powerDuration)s.focus=''
  if(tracking)s.lastTracking=s.time
  const idle=!tracking&&!this.aimedStone&&!this.pressedStone&&!s.dragging&&!this.pending&&!s.focus&&!this.held
  if(idle&&Math.abs(this.glide)>.0001){
   const travel=this.glide*(1-Math.exp(-dt*9))
   s.yaw+=travel
   this.glide-=travel
  }
  if(idle&&s.auto&&s.time-Math.max(s.lastInput,s.lastTracking)>=this.interval&&this.assembly==='locked')this.command('assembly')
  const turn=idle&&s.rest==='slow-spin'&&s.time-s.lastInput>1.4&&this.assembly==='locked'
  if(turn)s.yaw+=.105*dt
  s.velocity=this.tracker.sample(s.time)+(turn?.105:0)
 }
}
