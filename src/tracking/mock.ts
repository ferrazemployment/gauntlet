import type {Hand,Point} from './types.ts'

// Milliseconds from session start. A whole cycle is exactly twelve seconds.
// Optional curls in MediaPipe order for reproducible, isolated movements.
export function mockHand(ms:number,curls?:readonly number[]):Hand|undefined{
 const t=ms%12000/1000
 if(t>=9&&t<10.2)return
 const wave=(start:number,end:number)=>t<start||t>end?0:Math.sin((t-start)*Math.PI*2/(end-start))
 const x=.5+.235*wave(1,3)+.002*Math.sin(t*41)
 const y=.59+.14*wave(3,5)
 const roll=.55*wave(5,7),tilt=.6*wave(6,8)
 const distance=1+.23*wave(3,5)
 const points:Point[]=[],world:Point[]=[]
 function add(u:number,v:number,z=0){
  const h=v*Math.cos(tilt)-z*Math.sin(tilt)
  const dx=u*Math.cos(roll)-h*Math.sin(roll),dy=h*Math.cos(roll)+u*Math.sin(roll)
  const depth=z*Math.cos(tilt)+v*Math.sin(tilt)
  points.push({x:x+dx*.75*distance,y:y+dy*distance,z:depth*.75*distance})
  world.push({x:dx*.4,y:dy*.4,z:depth*.4})
 }
 add(0,.17)
 const pulse=(start:number,end:number)=>Math.max(0,wave(start,end*2-start))
 const grip=t>=7?Math.min(1,(t-7)*1.75)*Math.min(1,Math.max(0,(10.8-t)*2)):0
 const point=pulse(4.5,6.7)
 const bends=curls??[Math.max(grip,point),Math.max(grip,pulse(1,2.5)),
  Math.max(grip,point,pulse(2.5,4)),Math.max(grip,point),Math.max(grip,point,pulse(3.5,4.5))]
 let tx=-.07,ty=.105,angle=-.91+1.25*bends[0]
 add(tx,ty,0)
 for(const [j,len] of [.102,.078,.068].entries()){
  if(j)angle+=bends[0]*(j===1?.89:1)
  tx+=len*Math.sin(angle);ty-=len*Math.cos(angle)
  add(tx,ty,-.015*(j+1))
 }
 for(let i=0;i<4;i++){
  const base=(i-1.5)*.082,curl=bends[i+1]
  let v=Math.abs(i-1)*.025-.065,z=0
  add(base,v,z)
  for(const [j,len] of [.115,.075,.06].entries()){
   const a=[1.35,3.02,4.09][j]*curl
   v-=len*Math.cos(a);z-=len*Math.sin(a)
   add(base,v,z)
  }
 }
 return {points,world,side:'Right',score:1}
}
