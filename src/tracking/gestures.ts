import type {Grip} from './filter.ts'

export type Gesture='wave'|'snap'
type Signals={
 grip:Grip
 x:number
 span:number
 gap:number
 reach:number
}

// All distances except x and span are in palm lengths. Only completed
// gestures leave this detector. The rig owns the entire animation.
export class Gestures{
 private turn?:{x:number,at:number,direction:number,legs:number}
 private contact?:{at:number,reach:number,confirmed:boolean}
 private until=0

 reset(){
  this.turn=undefined
  this.contact=undefined
 }

 sample({grip,x,span,gap,reach}:Signals,at:number):Gesture|undefined{
  if(grip!=='aberta'&&grip!=='fechada'&&grip!=='parcial'){
   this.reset()
   return
  }
  if(at<this.until)return
  const touch=this.contact
  // A snap starts with thumb and middle fingertip together, followed
  // by a quick release of the middle finger towards the palm.
  if(gap<.27&&reach>.85&&grip!=='fechada'){
   this.contact={at,reach,confirmed:!!touch&&at>touch.at&&at-touch.at<180}
   this.turn=undefined
   return
  }
  if(touch){
   if(at-touch.at>200)this.contact=undefined
   else if(touch.confirmed&&gap>.45&&touch.reach-reach>.24)return this.fire('snap',at)
   else return
  }

  // Require two reversals with an open hand. An isolated swipe or a
  // slow change of position must not play a wave.
  if(grip!=='aberta'){
   this.turn=undefined
   return
  }
  const turn=this.turn
  if(!turn||at-turn.at>520){
   this.turn={x,at,direction:0,legs:0}
   return
  }
  const dx=x-turn.x
  if(turn.direction*dx>0){
   turn.x=x
   return
  }
  if(Math.abs(dx)<Math.max(.055,.48*span))return
  if(at-turn.at<60)return
  if(turn.legs===2)return this.fire('wave',at)
  this.turn={x,at,direction:Math.sign(dx),legs:turn.legs+1}
 }

 private fire(gesture:Gesture,at:number){
  this.reset()
  this.until=at+1500
  return gesture
 }
}
