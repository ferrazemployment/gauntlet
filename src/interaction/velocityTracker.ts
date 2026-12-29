export const tiers=['drift','brisk','surge','overdrive'] as const
export function tierIndex(speed:number){return speed<.6?0:speed<2.4?1:speed<5?2:3}
export class VelocityTracker {
 samples:{time:number,distance:number}[]=[]
 sample(time:number,distance=0){
  if(distance)this.samples.push({time,distance})
  while(this.samples.length && this.samples[0].time<=time-.16)this.samples.shift()
  return this.samples.reduce((sum,s)=>sum+s.distance,0)/.16
 }
}
