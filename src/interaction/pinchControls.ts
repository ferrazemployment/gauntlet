import {pinchLossMs,type PinchFilter} from '../tracking/pinch.ts'
import type {Machine,Zone} from './stateMachine.ts'

export class PinchControls{
 private held?:Machine['held']
 private seen?:PinchFilter['samplePoint']
 private source?:PinchFilter

 cancel(m:Machine){
  if(this.held&&m.held===this.held)m.drop(false,true)
  this.held=undefined
 }

 update(m:Machine,source:PinchFilter|undefined,now:number,width:number,height:number,
  hit:(x:number,y:number)=>Zone,near:(x:number,y:number)=>boolean,blocked=false){
  const sample=source?.samplePoint
  if(source!==this.source){
   this.cancel(m)
   this.seen=undefined
   this.source=source
  }
  const holding=!!this.held&&m.held===this.held
  if(!sample||now-sample.at>=(holding?pinchLossMs:250)||blocked){
   this.cancel(m)
   this.seen=undefined
   return
  }
  const x=sample.x*width,y=sample.y*height
  const previous=this.seen
  this.seen=sample
  if(sample!==previous){
   if(holding&&previous&&sample.at-previous.at>=pinchLossMs)this.cancel(m)
   if(this.held&&m.held===this.held){
    m.moveStone(x,y)
    if(!sample.closed){m.drop(near(x,y));this.held=undefined}
   }else if(sample.closed&&previous&&!previous.closed&&!m.pointerActive&&!m.pressedStone&&
    sample.at-previous.at<250){
    const zone=hit(x,y)
    if(zone.startsWith('stone:')&&m.hold(zone as `stone:${string}`,x,y,'pinch')){
     this.held=m.held
     m.moveStone(x,y)
    }
   }
  }
  return {x,y,closed:sample.closed,holding:!!this.held&&m.held===this.held}
 }
}
