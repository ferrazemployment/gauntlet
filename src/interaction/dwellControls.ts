import type {FingertipFilter} from '../tracking/fingertips.ts'
import type {Machine,StoneZone} from './stateMachine.ts'

const dwellMs=500,lossMs=400,aimMs=250,aimRadius=26
type Point={x:number,y:number}
type Action=StoneZone|'socket'|'orbit'|'restart'
type Attempt={action:Action,anchor:Point,since:number}
type Hit={zone:StoneZone,distance:number}

export class DwellControls{
 private source?:FingertipFilter
 private seen?:FingertipFilter['frame']
 private attempt?:Attempt
 private held?:Machine['held']
 private liftFrom?:Point
 private orbitArmed=false
 private released?:StoneZone
 private restartArmed=false
 private restartReady=true

 private clear(m:Machine){
  this.attempt=undefined
  m.aimedStone=undefined
 }

 update(m:Machine,source:FingertipFilter|undefined,now:number,width:number,height:number,
  pick:(x:number,y:number)=>Hit|undefined,socket:(x:number,y:number)=>boolean,
  orbit:(x:number,y:number)=>boolean,blocked=false,restart:(x:number,y:number)=>boolean=()=>false){
  const frame=source?.frame
  if(source!==this.source||blocked||!frame||now-frame.at>=lossMs){
   if(this.held&&m.held===this.held)m.drop(false,true)
   this.source=source
   this.seen=undefined
   this.held=this.liftFrom=this.released=undefined
   this.clear(m)
   if(blocked||!frame||now-frame.at>=lossMs)return
  }
  if(this.held&&m.held!==this.held){
   this.released=this.held.zone
   this.held=this.liftFrom=undefined
   this.clear(m)
  }
  const raw={x:frame.x*width,y:frame.y*height}
  let point=raw
  if(!source?.present||now-frame.at>=aimMs){
   this.clear(m)
   return this.held?{point,holding:true,progress:0,action:undefined}:undefined
  }
  const previous=this.seen
  if(previous===frame){
   if(this.held)point={x:this.held.x,y:this.held.y}
   return this.feedback(point,frame.at)
  }
  if(previous&&frame.at-previous.at>=aimMs)this.clear(m)
  if(this.held&&previous&&frame.at-previous.at>=lossMs){
   m.drop(false,true)
   this.released=this.held.zone
   this.held=this.liftFrom=undefined
   this.clear(m)
  }
  this.seen=frame
  if(this.held&&previous){
   const dx=raw.x-this.held.x,dy=raw.y-this.held.y
   const distance=Math.hypot(dx,dy)
   // Filter small camera jitter more strongly while allowing deliberate
   // movements to catch up quickly. Gain uses the actual sample interval.
   const speed=Math.min(1,Math.max(0,(distance-3)/40))
   const rate=7+23*speed
   const gain=distance<=3?0:1-Math.exp(-rate*(frame.at-previous.at)/1000)
   point={x:this.held.x+dx*gain,y:this.held.y+dy*gain}
  }
  if(!restart(point.x,point.y)){this.restartReady=true;this.restartArmed=true}
  if(!this.held&&this.restartArmed&&this.restartReady&&restart(point.x,point.y)&&!m.pointerActive&&!m.pressedStone){
   m.aimedStone=undefined
   if(this.dwell('restart',point,frame.at)){
    this.restartReady=false
    this.restartArmed=false
    this.clear(m)
    return {...this.feedback(point,frame.at),restart:true}
   }
   return this.feedback(point,frame.at)
  }

  if(this.held){
   m.moveStone(point.x,point.y)
   if(this.liftFrom&&Math.hypot(point.x-this.liftFrom.x,point.y-this.liftFrom.y)>aimRadius)this.liftFrom=undefined
   if(!orbit(point.x,point.y))this.orbitArmed=true
   const action=this.orbitArmed&&orbit(point.x,point.y)?'orbit':!this.liftFrom&&socket(point.x,point.y)?'socket':undefined
   m.aimedStone=action==='orbit'?this.held.zone:undefined
   if(action&&this.dwell(action,point,frame.at)){
    this.released=this.held.zone
    m.drop(action==='socket')
    this.held=this.liftFrom=undefined
    this.clear(m)
   }else if(!action)this.clear(m)
  }else if(!m.held&&!m.pointerActive&&!m.pressedStone&&!m.pending&&m.assembly==='locked'){
   const hit=pick(point.x,point.y)
   if(hit?.zone!==this.released)this.released=undefined
   if(hit&&!this.released){
    m.aimedStone=hit.zone
    if(this.dwell(hit.zone,point,frame.at)){
     this.liftFrom=m.seated.has(hit.zone)?point:undefined
     this.orbitArmed=false
     if(m.hold(hit.zone,point.x,point.y,'dwell')){
      this.held=m.held
      m.moveStone(point.x,point.y)
     }
     this.clear(m)
    }
   }else this.clear(m)
  }else this.clear(m)

  return this.feedback(point,frame.at)
 }

 private dwell(action:Action,point:Point,at:number){
  const current=this.attempt
  if(!current||current.action!==action||
   Math.hypot(point.x-current.anchor.x,point.y-current.anchor.y)>aimRadius){
   this.attempt={action,anchor:point,since:at}
   return false
  }
  return at-current.since>=dwellMs
 }

 private feedback(point:Point,at:number){
  const attempt=this.attempt
  return {point,holding:!!this.held,
   progress:attempt?Math.min(1,(at-attempt.since)/dwellMs):0,action:attempt?.action}
 }
}
