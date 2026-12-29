// Screen angle, foreshortening, phase and signed period (seconds).
// Each pair of axes spans a different plane through the center of the gauntlet.
const planes=[
 [ 55,.29, .06,36], // Poder
 [-71,.34,3.81,-42], // Espaço
 [-47,.31, .22,39], // Realidade
 [-11,.32,3.60,45], // Alma
 [ 12,.25, .98,-43], // Mente
 [ 35,.34,3.55,38]  // Tempo
]

export function orbit(index:number,time:number,phaseOffset=0){
 const [angle,ratio,start,period]=planes[index]
 const phase=start+time*(2*Math.PI/period)+phaseOffset
 const node=angle*Math.PI/180+time*.022+.12*(Math.sin(time*.044+index)-Math.sin(index))
 const minor=ratio+.07*Math.sin(time*.064+index*1.7)
 const u=Math.cos(phase),v=Math.sin(phase)
 // The minor axis tilts into depth. At either crossing of the silhouette
 // normal depth testing hides the far pass and reveals the near pass.
 const x=u*Math.cos(node)-v*minor*Math.sin(node)
 const y=u*Math.sin(node)+v*minor*Math.cos(node)
 const z=v*Math.sqrt(1-minor*minor)
 return {x,y,z}
}

export function socketAngles([x,y,z]:number[]){
 return {yaw:-Math.atan2(x,z),pitch:Math.atan2(y,Math.hypot(x,z))}
}

export function isNear(x:number,y:number,centerX:number,centerY:number,radius:number){
 return Math.hypot(x-centerX,y-centerY)<=Math.max(25,radius*1.5)
}
