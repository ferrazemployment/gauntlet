import type {Hand} from './types.ts'

export class FingertipFilter{
 frame?:{at:number,x:number,y:number}
 present=false

 sample(hand:Hand|undefined,at:number){
  const index=hand?.points[8]
  this.present=!!index&&Number.isFinite(index.x+index.y)
  if(this.present&&index)this.frame={at,x:1-index.x,y:index.y}
 }
}
