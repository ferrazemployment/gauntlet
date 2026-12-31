export const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))

export function sector(yaw:number,pitch:number){
 if(Math.abs(pitch)>1.06)return pitch>0?'Topo':'Base'
 const a=wrap(yaw)
 if(Math.abs(a)<.77)return 'Dorso'
 if(Math.abs(a)>2.36)return 'Palma'
 return a<0?'Polegar':'Lateral'
}
