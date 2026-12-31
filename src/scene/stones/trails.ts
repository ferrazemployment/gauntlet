import * as T from 'three'
import {orbit,orbitPeriod} from './orbit.ts'

const steps=56,dust=36
const lifetime=orbitPeriod/9
const vertexShader=`
 attribute vec4 tint;
 attribute float diameter;
 uniform float pixelRatio;
 varying vec4 light;
 void main(){
  light=tint;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_PointSize=diameter*pixelRatio;
 }
`
const fragmentShader=`
 varying vec4 light;
 void main(){
  vec2 p=2.*gl_PointCoord-1.;
  float r=dot(p,p);
  float glow=.23*exp(-4.*r)+.77*exp(-32.*r);
  gl_FragColor=vec4(light.rgb,light.a*glow);
  #include <colorspace_fragment>
 }
`

// Sample past phases in wrist space, so even a rapid drag cannot leave a
// streak across the desktop. All six wakes share a single transparent draw.
export function trails(colors:string[]){
 const capacity=colors.length*(steps+dust)
 const geometry=new T.BufferGeometry()
 function attribute(name:string,size:number){
  const buffer=new T.BufferAttribute(new Float32Array(capacity*size),size).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute(name,buffer)
  return buffer
 }
 const position=attribute('position',3),tint=attribute('tint',4),diameter=attribute('diameter',1)
 const palette=colors.map(hex=>new T.Color(hex))
 const material=new T.ShaderMaterial({
  vertexShader,fragmentShader,uniforms:{pixelRatio:{value:1}},
  transparent:true,depthWrite:false,toneMapped:false
 })
 const points=new T.Points(geometry,material)
 points.frustumCulled=false
 points.raycast=()=>{}
 points.onBeforeRender=renderer=>{material.uniforms.pixelRatio.value=renderer.getPixelRatio()}
 // Samples retain the actual orbit direction across a reversal, cancellation
 // or restart. Interpolate just once per age, shared by all six trails.
 const ages=new Float64Array(steps+dust),times=new Float64Array(steps+dust)
 const history:{clock:number,time:number}[]=[]
 function update(time:number,radius:number,motions:{mode:string,blend:number}[],economy:boolean,clock=time,held?:{index:number,highlight:boolean}){
  if(history.length&&clock<=history[history.length-1].clock)history.length=0
  history.push({clock,time})
  while(history.length>2&&history[1].clock<clock-lifetime)history.shift()
  function past(age:number){
   const at=clock-age*lifetime
   let lo=0,hi=history.length-1
   if(at<=history[0].clock)return history[0].time+at-history[0].clock
   while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(history[mid].clock<at)lo=mid
    else hi=mid
   }
   const a=history[lo],b=history[hi]
   return a.time+(b.time-a.time)*(at-a.clock)/(b.clock-a.clock)
  }
  const count=economy?dust/3:dust
  const samples=steps+count
  for(let j=0;j<samples;j++){
   const cycle=(j-steps)/count+clock/lifetime
   ages[j]=j>=steps?cycle-Math.floor(cycle):j/steps
   times[j]=past(ages[j])
  }
  let n=0
  for(let i=0;i<motions.length;i++){
   const {mode,blend}=motions[i]
   const marker=mode==='held'&&held?.index===i
   if(!marker&&(mode!=='free'||blend<.9))continue
   const color=palette[i]
   for(let j=0;j<samples;j++){
    const grain=j>=steps
    // Each mote stays near its emission point, then drifts and fades.
    const age=ages[j]
    if(marker&&!grain)continue
    const p=orbit(i,times[j])
    const seed=j*137.51+i*31.7
    const spread=grain?.02+.13*age:0
    const fade=(1-age)**1.45
    const intensity=marker&&held.highlight?2.2:1
    const alpha=grain?Math.min(1,age*9)*fade*(1.4+.6*Math.sin(seed+time*5))*intensity:.58*fade
    const size=grain?(5.8+2*Math.cos(seed))*(marker&&held.highlight?1.45:1):radius*(1.36-.62*age)
    position.setXYZ(n,p.x+spread*Math.sin(seed),p.y+spread*Math.cos(seed*1.8),p.z+spread*Math.sin(seed*.7))
    const white=grain?.31:.072
    tint.setXYZW(n,color.r+white,color.g+white,color.b+white,alpha)
    diameter.setX(n,size)
    n++
   }
  }
  points.visible=n>0
  geometry.setDrawRange(0,n)
  position.needsUpdate=tint.needsUpdate=diameter.needsUpdate=true
 }
 return {points,update}
}
