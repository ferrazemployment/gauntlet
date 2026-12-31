import type {HandPose} from '../../interaction/handPose.ts'
import {smooth} from '../animations/autoAssembly.ts'

// Order follows the rig: little, ring, middle, index, thumb.
export const poseCurl:Record<HandPose,readonly number[]>={
 open:[0,0,0,0,0],
 fist:[1,1,1,1,1],
 victory:[1,1,0,0,1],
 horns:[0,1,1,0,1],
 'horns-thumb':[0,1,1,0,0]
}
export const poseSplay:Partial<Record<HandPose,readonly number[]>>={
 victory:[0,0,.12,-.17,0],
 horns:[.09,0,0,-.075,0],
 'horns-thumb':[.09,0,0,-.075,-.32]
}

export const snapTime={contact:.42,release:.58,impact:.665,finish:1.18}

// Angles in radians for the three local joints, starting at the palm.
// Opposition turns the thumb in the plane of the palm as it flexes.
const closed=[
 [1.28,.81,.40],[1.24,.79,.37],[1.22,.76,.35],[1.18,.72,.33],
]
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t

export function snapPhases(seconds:number){
 const load=smooth(seconds/snapTime.contact)
 const strike=smooth((seconds-snapTime.release)/.105)
 const recover=smooth((seconds-.78)/(snapTime.finish-.78))
 const flash=Math.exp(-(((seconds-snapTime.impact)/.09)**2))
 return {weight:load*(1-recover),strike,flash}
}

export function articulation(digit:number,joint:number,curl:number,weight:number,strike:number){
 if(digit===4){
  const x=-[.26,.16,.09][joint]*curl
  const z=[.74,.31,.17][joint]*curl
  return {
   x:lerp(x,[-.15,-.05,0][joint]-.06*strike,weight),
   z:lerp(z,[.41,.23,.09][joint]-[.24,.13,.05][joint]*strike,weight)
  }
 }
 const x=-closed[digit][joint]*curl
 if(digit===2){
  // The middle fingertip stays against the thumb, then slips toward the palm.
  return {
   x:lerp(x,lerp(-[.98,.43,.14][joint],-[1.36,.84,.32][joint],strike),weight),
   z:joint===0?-.17*weight*(1-strike):0
  }
 }
 const bend=digit===3?.08:.87
 return {x:lerp(x,-closed[digit][joint]*bend,weight),z:digit===3&&joint===0?-.12*weight:0}
}
