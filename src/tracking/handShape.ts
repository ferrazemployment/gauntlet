import type {FixedHandPose} from '../interaction/handPose.ts'
import type {Point} from './types.ts'

export type FingerShape='extended'|'bent'|'uncertain'

export function fingerShape(base:Point,knuckle:Point,tip:Point,reach:number):FingerShape{
 const ux=knuckle.x-base.x,uy=knuckle.y-base.y,uz=knuckle.z-base.z
 const vx=tip.x-knuckle.x,vy=tip.y-knuckle.y,vz=tip.z-knuckle.z
 const span=Math.hypot(ux,uy,uz)*Math.hypot(vx,vy,vz)
 if(span<1e-8)return 'uncertain'
 const alignment=(ux*vx+uy*vy+uz*vz)/span
 if(reach>.18&&alignment>.89)return 'extended'
 if(reach<.13||alignment<.85)return 'bent'
 return 'uncertain'
}

export function fixedHandShape(p:Point[],size:number,index:FingerShape,middle:FingerShape,ring:FingerShape,little:FingerShape):FixedHandPose|undefined{
 if(index!=='extended'||ring!=='bent')return
 if(middle==='extended'&&little==='bent')return 'victory'
 if(middle!=='bent'||little!=='extended')return

 // Measure the thumb across the palm rather than along a camera axis.
 const a=p[5],b=p[17],tip=p[4],base=p[2]
 const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z
 const width=Math.hypot(x,y,z)
 if(width<size*.25)return
 const spread=((tip.x-base.x)*x+(tip.y-base.y)*y+(tip.z-base.z)*z)/(width*size)
 const clearance=Math.hypot(tip.x-a.x,tip.y-a.y,tip.z-a.z)/size
 return spread>.16&&clearance>.49?'horns-thumb':'horns'
}

// The projected outline can be clear even when the inferred depth bends
// an extended finger. Compare tip reach to each finger's own first joint.
export function projectedHandShape(p:Point[],aspect:number):FixedHandPose|undefined{
 const distance=(a:number,b:number)=>Math.hypot(p[a].x-p[b].x,(p[a].y-p[b].y)/aspect)
 const palm=distance(0,9)
 const width=distance(5,17)
 if(palm<1e-5||width<palm*.38)return
 const extended=(base:number,min:number)=>{
  const tip=distance(base,base+3)
  return tip>palm*min&&tip>1.23*distance(base,base+1)
 }
 const folded=(base:number)=>{
  const tip=distance(base,base+3)
  return tip<.61*palm&&tip<1.48*Math.max(.18*palm,distance(base,base+1))
 }
 if(!extended(5,.46)||!folded(13))return
 if(!extended(17,.31)||!folded(9)){
  if(extended(9,.50)&&folded(17))return 'victory'
  return
 }

 const widthX=p[5].x-p[17].x,widthY=(p[5].y-p[17].y)/aspect
 const thumbX=p[4].x-p[2].x,thumbY=(p[4].y-p[2].y)/aspect
 const spread=(thumbX*widthX+thumbY*widthY)/width
 return spread>.14*palm&&distance(4,5)>.45*palm?'horns-thumb':'horns'
}
