import type {Hand,Point} from './types.ts'

// Milliseconds from session start. A whole cycle is exactly twelve seconds.
export function mockHand(ms:number,turn?:number):Hand|undefined{
 const t=ms%12000/1000
 if(t>=9&&t<10.2)return
 const wave=(start:number,end:number)=>t<start||t>end?0:Math.sin((t-start)*Math.PI*2/(end-start))
 const x=.5+.235*(wave(1.25,2.25)+wave(2.25,3.25))+.002*Math.sin(t*41)
 const y=.59+.14*wave(3,5)
 const roll=.55*wave(5,7),tilt=.6*wave(6,8)
 const ramp=(start:number)=>Math.min(1,Math.max(0,(t-start)/.5))
 const yaw=turn??Math.PI*(.5*ramp(5.55)+.5*ramp(6.65)-ramp(8.35))
 const points:Point[]=[],world:Point[]=[]
 function add(u:number,v:number,z=0){
  const lateral=u*Math.cos(yaw)+z*Math.sin(yaw)
  const back=z*Math.cos(yaw)-u*Math.sin(yaw)
  const h=v*Math.cos(tilt)-back*Math.sin(tilt)
  const dx=lateral*Math.cos(roll)-h*Math.sin(roll),dy=h*Math.cos(roll)+lateral*Math.sin(roll)
  const depth=back*Math.cos(tilt)+v*Math.sin(tilt)
  points.push({x:x+dx*.75,y:y+dy,z:depth*.75})
  world.push({x:dx*.4,y:dy*.4,z:depth*.4})
 }
 add(0,.17)
 const curl=t>=7.8&&t<10.7?1:t>=7&&t<7.8?.35:0
 const snap=t>=4&&t<4.92
 const release=t>=4.62
 for(let i=1;i<=4;i++){
  if(snap)add(-.06-(release?.034:.006)*i,.14-i*.047,-.024*i)
  else add(-.06-i*.045+curl*i*.075,.14-i*.047,-.02*i)
 }
 for(let i=0;i<4;i++){
  const base=(i-1.5)*.082,v=Math.abs(i-1)*.025-.065
  add(base,v)
  if(snap&&i===1){
   add(-.041,-.135,-.078)
   add(-.055,release?-.036:-.112,-.13)
   add(-.08,release?.074:-.052,-.10)
   continue
  }
  add(base*1.07,v-.115,-.065*curl)
  add(base*1.12,v-.19+.17*curl,-.1*curl)
  add(base*1.16,v-.25+.35*curl,-.075*curl)
 }
 return {points,world,side:'Right',score:1}
}
