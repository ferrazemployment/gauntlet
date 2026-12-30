import {smooth,duration} from './autoAssembly.ts'
import type {sector} from './angleSectors.ts'

type Sector=ReturnType<typeof sector>

// Times are measured from the command. A change of direction starts from
// the current joint angles, including when a gesture is interrupted.
export function gripProgress(t:number,digit:number,joint:number,closing:boolean){
 const thumb=digit===4
 const delay=closing
  ? (thumb?.23:digit*.033)+(2-joint)*.034
  : (thumb?0:.1+(3-digit)*.024)+joint*.029
 const travel=closing?.38:.32
 return smooth((t-delay)/travel)
}

// Freeze the viewing sector at the start so turning during the wave cannot
// reorder joints that are already moving. Each entry gives the five start ranks.
const waveRank:Record<Sector,number[]>={
 Dorso:[0,1,2,3,4],
 Palma:[4,3,2,1,0],
 Lateral:[0,1,2,3,1],
 Polegar:[3,2,1,0,2],
 Topo:[2,1,0,1,2],
 Base:[0,1,2,1,0]
}
export function waveFlex(t:number,view:Sector,digit:number,joint:number,gain:number){
 const speed=1+.28*(gain-1)
 const local=t*speed-waveRank[view][digit]*.119-joint*.038
 return smooth(local/.28)*(1-smooth((local-.34)/.38))
}

// Release each latch before the plate travels, then seat it with a short
// independent stroke. The mechanism retraces the same path on the way in.
export function mechanism(t:number,layer:number){
 const local=Math.min(t,duration-t)-layer*.15
 const latch=smooth(local/.21)
 const travel=smooth((local-.14)/.93)
 const returning=t>duration/2
 // During return, decelerate at the socket, then make a small damped
 // correction while the latch closes. The offset vanishes at both ends.
 const settle=returning?.018*Math.sin(Math.PI*latch)*Math.sin(2*Math.PI*latch):0
 const distance=.095*latch+.905*travel+settle
 const arc=4*travel*(1-travel)
 return {distance,arc,twist:.45*latch+.55*travel+settle*.5}
}

export function wristMotion(t:number,action:string,closed:boolean,gain:number){
 const pulse=(start:number,length:number)=>Math.sin(Math.PI*smooth((t-start)/length))
 if(action==='snap')return gain*(-.075*pulse(0,.59)+.16*pulse(.55,.26)-.038*pulse(.8,.32))
 if(action==='wave')return -.062*gain*pulse(0,1.26)
 if(action==='fist'||action==='close'||action==='open'){
  return (closed?1:-1)*gain*(-.047*pulse(0,.32)+.097*pulse(.24,.48)-.019*pulse(.68,.23))
 }
 return 0
}
