import type {Hand} from './types.ts'

export class FingertipFilter{
 frame?:{at:number,points:{x:number,y:number}[]}
 present=false

 sample(hand:Hand|undefined,at:number){
  const tips=hand&&[4,8,12,16,20].map(i=>hand.points[i])
  this.present=!!tips?.every(p=>p&&Number.isFinite(p.x+p.y))
  if(this.present&&tips)this.frame={at,points:tips.map(({x,y})=>({x:1-x,y}))}
 }
}
