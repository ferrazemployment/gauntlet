import {smooth} from '../animations/autoAssembly.ts'

export const powers=['power','space','reality','soul','mind','time'] as const
export const powerDuration=3.4
export function powerAt(zone:string,t:number){
 const index=powers.findIndex(id=>zone==='stone:'+id)
 if(index<0||t<0||t>=powerDuration)return null
 const charge=smooth(t/.62)
 const burst=smooth((t-.48)/.36)
 const fade=1-smooth((t-1.95)/(powerDuration-1.95))
 return {index,level:charge*fade,burst,phase:t<.48?'charging':t<1.95?'active':'fading'}
}

// Integral of a smooth speed change. Subtracting two samples also works
// when a slow frame crosses both the start and the end of the reversal.
function ramp(t:number){
 if(t<=0)return 0
 if(t>=.4)return t-.2
 const u=t/.4
 return .4*u*u*u*(1-.5*u)
}
export function rewind(t:number){
 return 2.5*(ramp(t-.35)-ramp(t-2.45))
}
