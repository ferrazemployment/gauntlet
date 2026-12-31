import type {Hand} from './types.ts'

const handednessConfidence=.65
const closeGap=.38,armGap=.46,releaseGap=.58
const releaseMs=150
export const pinchLossMs=400

export function selectHandRoles(hands:Hand[]):[Hand|undefined,Hand|undefined]{
 const reliable=hands.filter(hand=>hand.score>=handednessConfidence)
 // Two reports for the same side are ambiguous. Keep the grab at its last position.
 if(reliable.length===2&&reliable[0].side===reliable[1].side)return [undefined,undefined]
 return [reliable.find(hand=>hand.side==='Right'),reliable.find(hand=>hand.side==='Left')]
}

export class PinchFilter{
 samplePoint?:{x:number,y:number,closed:boolean,at:number}
 private armed=false
 private openSince?:number

 sample(hand:Hand|undefined,at:number,aspect:number){
  const previous=this.samplePoint
  const elapsed=at-(previous?.at??-Infinity)
  const p=hand?.points
  const world=hand?.world
  const spatial=world?.length===21?world:p
  if(p?.length!==21||spatial?.length!==21){
   this.miss(elapsed)
   return
  }

  const scale=spatial===p?1/aspect:1
  const distance=(a:number,b:number)=>Math.hypot(spatial[a].x-spatial[b].x,
   (spatial[a].y-spatial[b].y)*scale,spatial[a].z-spatial[b].z)
  const gap=distance(4,8)/distance(0,9)
  const x=1-(p[4].x+p[8].x)/2,y=(p[4].y+p[8].y)/2
  if(!Number.isFinite(gap+x+y)){
   this.miss(elapsed)
   return
  }

  if(elapsed>=pinchLossMs)this.miss(elapsed)
  if(gap>armGap)this.armed=true
  if(this.samplePoint?.closed&&previous&&gap>=releaseGap){
   if(elapsed>releaseMs)this.openSince=undefined
   this.openSince??=at
   // Opening the fingers shifts their midpoint. Hold the last drag
   // position so that this motion cannot pull a stone off its socket.
   this.samplePoint={x:previous.x,y:previous.y,closed:at-this.openSince<releaseMs,at}
   return
  }

  this.openSince=undefined
  const closed=!!this.samplePoint?.closed||(this.armed&&gap<=closeGap)
  this.samplePoint={x,y,closed,at}
 }

 private miss(elapsed:number){
  this.openSince=undefined
  if(this.samplePoint?.closed&&elapsed<pinchLossMs)return
  this.armed=false
  this.samplePoint=undefined
 }
}
