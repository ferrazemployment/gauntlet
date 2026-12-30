import * as T from 'three'
import manifest from '../manifest.json'
import {powerAt,powers} from './powers'

// A depth-tested background layer. Its footprint is bounded by the visible
// canvas, including the translated transparent window at close zoom.
const vertexShader=`
 uniform vec2 extent;
 varying vec2 coord;
 void main(){
  coord=uv*2.-1.;
  gl_Position=vec4(coord*extent,.99999,1.);
 }
`
const fragmentShader=`
 varying vec2 coord;
 uniform sampler2D grain;
 uniform vec3 auraColor;
 uniform float clock,level,burst;
 uniform int kind;
 uniform bool economy;
 const float tau=6.2831853;
 mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float noiseAt(vec2 p){return texture2D(grain,p/128.).r;}
 float mist(vec2 p){
  float n=.5*noiseAt(p)+.27*noiseAt(p*2.25);
  if(!economy)n+=.15*noiseAt(p*5.1)+.08*noiseAt(p*13.);
  else n+=.115;
  return n;
 }
 float line(float d,float width){return width/(width+abs(d)*abs(d));}
 float sparks(vec2 p,float t){
  vec2 cell=floor(p);
  vec2 seed=texture2D(grain,(cell+.5)/128.).rg;
  vec2 q=fract(p)-.15-.7*seed;
  float glint=.55+.45*sin(t*4.+seed.x*117.);
  return smoothstep(.49,.93,seed.y)*glint*line(length(q),.0015+glint*.0017);
 }
 void main(){
  vec2 p=coord;
  float r=length(p),a=atan(p.y,p.x),t=clock;
  if(r>1.)discard;
  float envelope=1.-smoothstep(.70,1.,r);
  float wave=clamp((t-.48)/1.95,0.,1.);
  float radius=.29+.31*burst;
  vec2 flow=turn(.16*t)*p;
  if(kind==1)flow=turn(5.*r-1.4*t)*p;
  if(kind==3)flow.x+=.11*sin(6.*p.y+2.*t);
  float n=mist(flow*5.+vec2(.2,t*.78));
  float cloud=mist(flow*9.+n*3.-t*.42);
  float fog=smoothstep(.27,.79,cloud)*(.26+.74*n);
  float d=r-radius;
  float energy=0.,core=0.;
  if(kind==0){
   // A radial shock front breaks into narrow, irregular rays.
   float rays=pow(noiseAt(normalize(p+vec2(.0001))*49.+t*.28),5.);
   float front=r-.24-.66*sqrt(wave)+.08*(cloud-.5);
   energy=burst*(.7*rays+.78*line(front,.00038)+fog*.79);
   core=line(front,.000022)*burst;
  }else if(kind==1){
   float arc=d+.052*(n-.5);
   float spiral=sin(3.*a-17.*r+t*5.+n*4.);
   energy=1.18*line(arc,.0016)+.55*line(d+.055*spiral,.0003)+fog*.48;
   core=line(arc,.000044)*(.4+n);
  }else if(kind==2){
   // Fracture the field into cells that drift apart and re-form.
   vec2 q=turn(.18*t)*p*(24.-7.*burst*level);
   vec2 cell=floor(q);
   vec2 seed=texture2D(grain,(cell+.5)/128.).rg;
   vec2 shard=turn(seed.x*tau+t*(seed.y-.5))*(fract(q)-.5);
   shard.x*=1.15+1.8*seed.y;
   float edge=max(-shard.y*1.5,abs(shard.x)+.53*shard.y);
   float shards=smoothstep(.50,.93,seed.x)*(1.-smoothstep(.29,.335,edge));
   energy=shards*(.48+burst)+fog*.84;
   core=shards*line(edge-.27,.001);
  }else if(kind==3){
   float plume=mist(vec2(flow.x*14.+n*3.,p.y*3.+t*1.6));
   energy=.94*smoothstep(.39,.74,plume)*(.28+fog)+fog*.53;
   core=pow(plume,6.)*.91;
  }else if(kind==4){
   float rings=abs(fract(r*5.-t*1.32)-.5);
   energy=line(rings,.0024)*(.37+.65*n)+.36*fog;
   core=line(rings,.00037)*.71;
  }else{
   float dial=abs(fract(a/tau*60.+t*2.)-.5);
   float ticks=(1.-smoothstep(.06,.12,dial))*(1.-smoothstep(.021,.03,abs(d+.044)));
   float marks=abs(fract(a/tau*12.-t*.5)-.5);
   float spokes=(1.-smoothstep(.015,.035,marks))*(1.-smoothstep(.03,.051,abs(d-.07)));
   energy=line(d,.000075)+line(d+.092,.000041)+line(d-.12,.00003)+ticks+.9*spokes;
   core=.62*ticks+.8*spokes+.55*line(d,.000017);
  }
  float dust=sparks((flow-vec2(0.,t*.055))*24.,t);
  if(!economy)dust+=.7*sparks(p*47.+t*.45,t);
  float light=(fog*.83+energy*burst)*level;
  float flecks=dust*(.5+n)*sqrt(level);
  float alpha=envelope*min(1.,light+flecks);
  vec3 color=mix(auraColor,vec3(1.),clamp(core*burst+.64*flecks,0.,.95));
  gl_FragColor=vec4(color,alpha);
  #include <colorspace_fragment>
 }
`

export function createAura(scene:T.Scene){
 const data=new Uint8Array(128*128*2)
 let seed=271
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  data[i]=seed>>>24
 }
 const grain=new T.DataTexture(data,128,128,T.RGFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.minFilter=grain.magFilter=T.LinearFilter
 grain.needsUpdate=true
 const uniforms={
  grain:{value:grain},extent:{value:new T.Vector2()},auraColor:{value:new T.Color()},
  kind:{value:0},clock:{value:0},level:{value:0},burst:{value:0},economy:{value:false}
 }
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
  transparent:true,depthWrite:false,toneMapped:false})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),material)
 plane.frustumCulled=false
 plane.visible=false
 plane.renderOrder=-1
 plane.raycast=()=>{}
 scene.add(plane)
 const palette=powers.map(id=>new T.Color(manifest.stones.find(s=>s.id===id)!.color))
 function update(zone:string,t:number,camera:T.PerspectiveCamera,scale:number,x:number,y:number,width:number,height:number){
  const effect=powerAt(zone,t)
  uniforms.level.value=effect?.level??0
  plane.visible=!!effect
  if(!effect)return
  uniforms.auraColor.value.copy(palette[effect.index])
  uniforms.kind.value=effect.index
  uniforms.clock.value=t
  uniforms.burst.value=effect.burst
  uniforms.economy.value=!!document.documentElement.dataset.economy
  const focal=height*.5*camera.projectionMatrix.elements[5]
  const size=focal*scale*1.12/camera.position.z
  const w=Math.max(1,width*.5-Math.abs(x)),h=Math.max(1,height*.5-Math.abs(y))
  uniforms.extent.value.set(Math.min(size,w)*2/width,Math.min(size,h)*2/height)
 }
 return {uniforms,update,dispose(){plane.geometry.dispose();material.dispose();grain.dispose()}}
}
export type AuraUniforms=ReturnType<typeof createAura>['uniforms']
