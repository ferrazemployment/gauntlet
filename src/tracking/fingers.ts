import {Vector3} from 'three'
import type {Point} from './types.ts'

// Three local bends per digit, from palm to tip. The rig uses the opposite
// finger order to MediaPipe, so the correspondence is always by mesh name.
export type Bends=[number,number,number]
export type Fingers=Record<'thumb'|'index'|'middle'|'ring'|'little',Bends>
const range=(v:number,min:number,max:number)=>Math.max(0,Math.min(1,(v-min)/(max-min)))

export function measureFingers(points:Point[]):Fingers|undefined{
 const v=(i:number)=>new Vector3().copy(points[i])
 const across=v(17).sub(points[5])
 const width=across.length()
 const normal=v(5).sub(points[0]).cross(v(17).sub(points[0]))
 if(width<1e-5||normal.length()<width*width*.05)return
 normal.normalize()
 across.normalize()
 const forward=across.clone().cross(normal)
 const bone=(i:number)=>v(i+1).sub(points[i])
 function digit(i:number):Bends{
  const a=bone(i),b=bone(i+1),c=bone(i+2)
  // Ignore finger spread in the palm plane. Absolute depth also works
  // with mirrored video or the opposite hand.
  const base=Math.atan2(Math.abs(a.dot(normal)),a.dot(forward))
  return [range(base,.14,1.32),range(a.angleTo(b),.16,1.65),range(b.angleTo(c),.12,1.05)]
 }
 for(const base of [1,5,9,13,17]){
  for(let j=base;j<base+3;j++){
   if(v(j).distanceToSquared(points[j+1])<(width*.025)**2)return
  }
 }
 // Thumb opposition moves across the palm even with a straight tip.
 const opposition=v(3).sub(points[5]).dot(across)/width
 return {
  thumb:[range(opposition,-.28,.53),range(bone(1).angleTo(bone(2)),.18,1.05),
   range(bone(2).angleTo(bone(3)),.14,1.1)],
  index:digit(5),middle:digit(9),ring:digit(13),little:digit(17)
 }
}

export class FingerCalibration{
 private open?:Fingers
 private closed?:Fingers
 set(grip:'aberta'|'fechada',pose:Fingers){
  if(grip==='aberta')this.open=pose
  else this.closed=pose
 }
 // Map to the user's comfortable range, with a minimum span to avoid
 // amplifying noise when a joint was obscured during calibration.
 apply(raw:Fingers,previous:Fingers|undefined,gain:number,dead:number){
  const filtered={} as Fingers
  for(const name of Object.keys(raw) as (keyof Fingers)[]){
   const values:Bends=[0,0,0]
   for(let i=0;i<3;i++){
    const lo=Math.min(.35,this.open?.[name][i]??0)
    const hi=Math.max(.65,this.closed?.[name][i]??1)
    const value=range(raw[name][i],lo,hi)
    const prior=previous?.[name][i]??value
    const delta=value-prior
    values[i]=Math.abs(delta)<dead*3?prior:prior+delta*gain
   }
   filtered[name]=values
  }
  return filtered
 }
}
