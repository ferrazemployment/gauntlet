import * as T from 'three'
import manifest from '../manifest.json'

// Sample a twisting field inside the crystal in object space. The facets
// refract the filaments while the highlights follow the viewing direction.
const vertexShader = `
 varying vec3 local, eye, surface;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   local=position;
   eye=-p.xyz;
   surface=normalMatrix*normal;
   gl_Position=projectionMatrix*p;
 }
`
const fragmentShader = `
 uniform vec3 tint;
 uniform float clock, charge;
 varying vec3 local, eye, surface;

 float flow(vec3 p, float t){
   p+=.48*sin(p.zxy*1.71+t)+.29*cos(p.yzx*2.63-t*.68);
   return dot(sin(p+sin(p.zxy*1.83-t)),cos(p.yzx*.9+t))*.46;
 }
 void main(){
   vec3 view=normalize(eye);
   vec3 facet=normalize(cross(dFdx(eye),dFdy(eye)));
   vec3 n=normalize(mix(normalize(surface),facet,.32));
   float facing=clamp(dot(view,n),0.,1.);
   float t=clock*.66;
   vec3 p=local*3.+.42*facet;
   float a=flow(p,t), b=flow(p*1.64+a*.67,-t*.71);
   float plasma=clamp(.47+.51*a+.25*b,0.,1.);
   float veins=exp(-10.*abs(a+.36*b))+.46*exp(-17.*abs(b-.2));
   float core=pow(facing,4.)*(.72+.28*sin(t*2.4+a*3.));
   float edge=pow(1.-facing,2.2);
   vec3 glow=mix(tint,sqrt(tint),.16);
   vec3 c=tint*(.04+.57*plasma+veins*.67);
   c+=glow*(core*1.5+.45*edge+charge*.29);
   c+=mix(glow,vec3(1.),.84)*(veins*.42+core*core*.95)*(.24+plasma+charge*.4);
   vec3 refl=reflect(-view,n);
   float glint=pow(max(0.,dot(refl,normalize(vec3(-.62,.75,.32)))),22.);
   float band=exp(-160.*pow(abs(refl.y+.32*refl.x-.64),2.))*smoothstep(-.3,.6,refl.z);
   c+=vec3(1.,.93,1.)*(glint*.95+band*.53+edge*.14);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }
`

// A single reusable radial texture keeps the outer glow transparent even
// when composited over the macOS desktop, without a fullscreen bloom pass.
function aura(){
 const size=192,pixels=new Uint8Array(size*size*4)
 for(let i=0;i<size*size;i++){
  const x=(i%size+.5)/size*2-1,y=(Math.floor(i/size)+.5)/size*2-1
  const r=Math.hypot(x,y),a=Math.atan2(y,x)
  const rays=(.5+.5*Math.cos(17*a+2*Math.sin(9*a)))**5
  const streak=Math.exp(-Math.abs(y)*91-2*Math.abs(x))
  const intensity=(1+.52*rays)*Math.exp(-4.7*r)+.48*streak
  const alpha=Math.min(1,intensity*1.42)*Math.max(0,1-r*r)
  pixels.set([255,255,255,Math.round(255*alpha)],i*4)
 }
 const texture=new T.DataTexture(pixels,size,size)
 texture.magFilter=T.LinearFilter
 texture.needsUpdate=true
 return texture
}

export function gems(){
 const texture=aura()
 const geometry=new T.IcosahedronGeometry(1,2)
 return manifest.stones.map((s,i)=>{
  const color=new T.Color(s.color)
  const material=new T.ShaderMaterial({
   vertexShader,fragmentShader,toneMapped:false,
   uniforms:{tint:{value:color},clock:{value:i*1.7},charge:{value:0}}
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='stone:'+s.id
  mesh.position.fromArray(s.position)
  mesh.scale.fromArray(s.radii)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3().fromArray(s.normal).normalize())
  const light=new T.PointLight(color,.007,.26,2)
  light.position.set(0,0,1.45)
  const halo=new T.Sprite(new T.SpriteMaterial({
   map:texture,color,transparent:true,toneMapped:false,depthWrite:false
  }))
  halo.raycast=()=>{}
  mesh.add(light,halo)
  const illuminate=(time:number,energy:number)=>{
   const pulse=Math.sin(time*2.1+i*1.78)*.5+.5
   const charge=Math.min(2,energy+.12*pulse)
   material.uniforms.clock.value=time+i*1.7
   material.uniforms.charge.value=charge
   light.intensity=.007+charge*.025
   halo.scale.setScalar(7.8+charge*2.5)
   halo.material.opacity=Math.min(1,.65+charge*.24)
  }
  return {mesh,illuminate}
 })
}
export type Jewel=ReturnType<typeof gems>[number]
