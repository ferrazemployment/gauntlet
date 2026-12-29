import * as T from 'three'
import manifest from '../manifest.json'
export function gems(){
 const pixels=new Uint8Array(64*64*4)
 for(let i=0;i<4096;i++){
  const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
  pixels.set([255,255,255,Math.round(255*Math.max(0,1-r)**2)],i*4)
 }
 const texture=new T.DataTexture(pixels,64,64)
 texture.magFilter=T.LinearFilter;texture.needsUpdate=true
 return manifest.stones.map(s=>{
  const geometry=new T.IcosahedronGeometry(1,2)
  const colors=[]
  for(let i=0;i<geometry.attributes.position.count/3;i++){
   const v=.26+.74*Math.sin(i*127.63)**2
   for(let j=0;j<3;j++)colors.push(v,v,v)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const color=new T.Color(s.color)
  const mesh=new T.Mesh(geometry,new T.MeshPhysicalMaterial({color,emissive:color,emissiveIntensity:.55,roughness:.14,metalness:.64,flatShading:true,vertexColors:true,clearcoat:.38}))
  mesh.name='stone:'+s.id;mesh.position.fromArray(s.position);mesh.scale.fromArray(s.radii)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3().fromArray(s.normal).normalize())
  const light=new T.PointLight(color,.007,.19,2);light.position.set(0,0,1.6);mesh.add(light)
  const halo=new T.Sprite(new T.SpriteMaterial({map:texture,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  halo.position.z=1.18;mesh.add(halo)
  return mesh
 })
}
