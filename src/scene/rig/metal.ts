import type {AuraUniforms} from '../stones/aura'
import * as T from 'three'

export function socketLight(){
 return {seatCenter:{value:new T.Vector3()},seatTint:{value:new T.Color()},seatRadius:{value:0}}
}
export type SocketLight=ReturnType<typeof socketLight>

// Reuse the sampled metal texture and baked cavity colors. Polished ridges
// keep a tight highlight, recesses scatter the same light across a wider lobe.
export function brushedGold(map:T.Texture|null,aura:AuraUniforms,light:SocketLight){
 const material=new T.MeshStandardMaterial({
  map,vertexColors:true,metalness:.94,roughness:.235,
  bumpMap:map,bumpScale:.0022,side:T.DoubleSide
 })
 material.onBeforeCompile=shader=>{
  const {level,kind,auraColor,clock,burst}=aura
  Object.assign(shader.uniforms,light,{level,kind,auraColor,clock,burst})
  const field=`
   uniform float level,clock,burst;
   uniform int kind;
   varying vec3 platePoint;
  `
  shader.vertexShader=field+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   platePoint=position;
   if(level>0. && kind==1){
    float bend=level*burst*.026*sin(position.y*10.-clock*5.);
    transformed.x+=bend;
    transformed.z+=bend*.55;
   }
  `)
  shader.fragmentShader=field+`
   uniform vec3 auraColor,seatCenter,seatTint;
   uniform float seatRadius;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   // The bezels and thumb share model-space coordinates. Let the light
   // fall off through their relief without drawing over empty pixels.
   if(seatRadius>0.){
    vec3 offset=(platePoint-seatCenter)/seatRadius;
    float glow=exp(-1.35*dot(offset,offset));
    outgoingLight+=seatTint*glow*(.55+.45*abs(normal.z));
   }
   if(level>0.){
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=auraColor*level*(rim*1.75+.024);
    if(kind==2){
     vec3 cell=floor(platePoint*51.);
     float h=fract(sin(dot(cell,vec3(18.49,57.13,26.91)))*4183.17);
     float cut=level*burst*.23;
     if(h<cut)discard;
     outgoingLight+=auraColor*level*burst*2.*(1.-smoothstep(cut,cut+.08,h));
    }
   }
   #include <opaque_fragment>
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float polish = smoothstep(0.10, 0.87, diffuseColor.g);
   roughnessFactor = clamp(roughnessFactor + 0.13 * (1.0 - polish) - 0.028 * polish, 0.18, 0.48);
  `)
 }
 return material
}
