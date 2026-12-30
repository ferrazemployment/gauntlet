// Keep the stones one sixth of a turn apart so they never bunch up.
export const orbitPeriod=26
export const orbitRadius=.54
export function orbit(index:number,time:number,phaseOffset=0){
 const turn=time*2*Math.PI/orbitPeriod
 const phase=.45+(2-index)*Math.PI/3+turn+phaseOffset
 const tilt=.17+.045*Math.sin(turn+index*1.7)
 const node=.083*Math.sin(turn+index*2.4)
 const u=-Math.cos(phase),v=Math.sin(phase)
 // The front half of each shallow ellipse dips below the wrist.
 const x=u*Math.cos(node)+v*Math.sin(tilt)*Math.sin(node)
 const y=u*Math.sin(node)-v*Math.sin(tilt)*Math.cos(node)
 const z=v*Math.cos(tilt)
 return {x,y,z}
}

export function socketAngles([x,y,z]:number[]){
 return {yaw:-Math.atan2(x,z),pitch:Math.atan2(y,Math.hypot(x,z))}
}

export function isNear(x:number,y:number,centerX:number,centerY:number,radius:number){
 return Math.hypot(x-centerX,y-centerY)<=Math.max(25,radius*1.5)
}
