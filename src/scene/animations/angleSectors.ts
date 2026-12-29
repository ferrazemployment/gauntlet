export function sector(yaw:number,pitch:number){
 if(Math.abs(pitch)>1.06)return pitch>0?'Topo':'Base'
 const a=Math.atan2(Math.sin(yaw),Math.cos(yaw))
 if(Math.abs(a)<.77)return 'Dorso'
 if(Math.abs(a)>2.36)return 'Palma'
 return a<0?'Polegar':'Lateral'
}
