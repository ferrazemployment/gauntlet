import type {FingertipFilter} from '../tracking/fingertips.ts'
import type {Machine,StoneZone} from './stateMachine.ts'

const dwellMs=1500,lossMs=400,aimMs=250,aimRadius=26
type Point={x:number,y:number}
type Action=StoneZone|'socket'|'orbit'
type Attempt={action:Action,finger:number,anchor:Point,since:number}
type Hit={zone:StoneZone,distance:number}

export class DwellControls{
 private source?:FingertipFilter
 private seen?:FingertipFilter['frame']
 private attempt?:Attempt
 private held?:Machine['held']
 private finger=0
 private liftFrom?:Point
 private released?:StoneZone

 private clear(m:Machine){
  this.attempt=undefined
  m.aimedStone=undefined
 }

 update(m:Machine,source:FingertipFilter|undefined,now:number,width:number,height:number,
  pick:(x:number,y:number)=>Hit|undefined,socket:(x:number,y:number)=>boolean,
  orbit:(x:number,y:number)=>boolean,blocked=false){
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
  const points=frame.points.map(({x,y})=>({x:x*width,y:y*height}))
  if(!source?.present||now-frame.at>=aimMs){
   this.clear(m)
   return this.held?{points,finger:this.finger,holding:true,progress:0,action:undefined}:undefined
  }
  const previous=this.seen
  if(previous===frame)return this.feedback(points,frame.at)
  if(previous&&frame.at-previous.at>=aimMs)this.clear(m)
  if(this.held&&previous&&frame.at-previous.at>=lossMs){
   m.drop(false,true)
   this.released=this.held.zone
   this.held=this.liftFrom=undefined
   this.clear(m)
  }
  this.seen=frame

  if(this.held){
   const point=points[this.finger]
   m.moveStone(point.x,point.y)
   if(this.liftFrom&&Math.hypot(point.x-this.liftFrom.x,point.y-this.liftFrom.y)>aimRadius)this.liftFrom=undefined
   const action=orbit(point.x,point.y)?'orbit':!this.liftFrom&&socket(point.x,point.y)?'socket':undefined
   if(action&&this.dwell(action,this.finger,point,frame.at)){
    this.released=this.held.zone
    m.drop(action==='socket')
    this.held=this.liftFrom=undefined
    this.clear(m)
   }else if(!action)this.clear(m)
  }else if(!m.held&&!m.pointerActive&&!m.pressedStone&&!m.pending&&m.assembly==='locked'){
   const hits=points.map(p=>pick(p.x,p.y))
   if(this.released&&!hits.some(hit=>hit?.zone===this.released))this.released=undefined
   let finger=this.attempt?.finger??-1
   if(finger<0||hits[finger]?.zone!==this.attempt?.action){
    let distance=Infinity
    finger=-1
    hits.forEach((hit,i)=>{
     if(hit&&hit.zone!==this.released&&hit.distance<distance){finger=i;distance=hit.distance}
    })
   }
   const hit=hits[finger]
   if(hit){
    const point=points[finger]
    m.aimedStone=hit.zone
    if(this.dwell(hit.zone,finger,point,frame.at)){
     this.finger=finger
     this.liftFrom=m.seated.has(hit.zone)?point:undefined
     if(m.hold(hit.zone,point.x,point.y,'dwell')){
      this.held=m.held
      m.moveStone(point.x,point.y)
     }
     this.clear(m)
    }
   }else this.clear(m)
  }else this.clear(m)

  return this.feedback(points,frame.at)
 }

 private dwell(action:Action,finger:number,point:Point,at:number){
  const current=this.attempt
  if(!current||current.action!==action||current.finger!==finger||
   Math.hypot(point.x-current.anchor.x,point.y-current.anchor.y)>aimRadius){
   this.attempt={action,finger,anchor:point,since:at}
   return false
  }
  return at-current.since>=dwellMs
 }

 private feedback(points:Point[],at:number){
  const attempt=this.attempt
  return {points,finger:this.held?this.finger:attempt?.finger,holding:!!this.held,
   progress:attempt?Math.min(1,(at-attempt.since)/dwellMs):0,action:attempt?.action}
 }
}
