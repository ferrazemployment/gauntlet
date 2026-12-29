export const duration=4.6
export function smooth(x:number){
 const t=Math.max(0,Math.min(1,x))
 return t*t*(3-2*t)
}
export function phase(t:number){
 if(t<0||t>=duration)return 'locked'
 return t<duration/2?'disassembling':'assembling'
}
export function spread(t:number,layer:number){
 return smooth((Math.min(t,duration-t)-layer*.15)/1.08)
}
