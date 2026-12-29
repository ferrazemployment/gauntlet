import * as T from 'three'

// Reuse the sampled metal texture and baked cavity colors. Polished ridges
// keep a tight highlight, recesses scatter the same light across a wider lobe.
export function brushedGold(map:T.Texture|null){
 const material=new T.MeshStandardMaterial({
  map,vertexColors:true,metalness:.94,roughness:.235,
  bumpMap:map,bumpScale:.0022,side:T.DoubleSide
 })
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float polish = smoothstep(0.10, 0.87, diffuseColor.g);
   roughnessFactor = clamp(roughnessFactor + 0.13 * (1.0 - polish) - 0.028 * polish, 0.18, 0.48);
  `)
 }
 return material
}
