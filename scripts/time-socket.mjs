import {Euler,Quaternion,Vector3} from 'three'

// The thumb in the source has an eccentric raised pad under the green gem.
// Relax that small patch along its existing edges, welding UV duplicates only
// for the smoothing calculation. The surrounding thumb plate remains fixed.
function levelTimeSeat(vertices,indices){
 // These coordinates identify the old pad on the original palm only.
 const center=new Vector3(.321,.925,-.106)
 const n=new Vector3(.67,-.45,-.62).normalize()
 const face=new Quaternion().setFromEuler(new Euler(Math.asin(n.y),-Math.atan2(n.x,n.z),0))
 const nodes=new Map()
 const byIndex=vertices.map(v=>{
  const pos=new Vector3().fromArray(v)
  if(pos.distanceToSquared(center)>.15**2)return
  const key=pos.toArray().map(x=>Math.round(x*1e6)).join(',')
  let node=nodes.get(key)
  if(!node){
   const {x,y,z}=pos.clone().sub(center).applyQuaternion(face)
   const radius=Math.hypot((x-.022)/.061,(y+.013)/.046)
   const weight=z>-.053?Math.min(1,Math.max(0,(1.34-radius)/.26)):0
   node={pos,weight,adjacent:new Set(),verts:[],normal:new Vector3()}
   nodes.set(key,node)
  }
  node.verts.push(v)
  return node
 })
 const faces=[]
 for(let i=0;i<indices.length;i+=3){
  const face=[byIndex[indices[i]],byIndex[indices[i+1]],byIndex[indices[i+2]]]
  if(!face.every(Boolean))continue
  faces.push(face)
  for(const node of face)for(const other of face)if(node!==other)node.adjacent.add(other)
 }
 const patch=[...nodes.values()].filter(n=>n.weight&&n.adjacent.size)
 for(let step=0;step<26;step++){
  for(const node of patch){
   const mean=new Vector3()
   for(const other of node.adjacent)mean.add(other.pos)
   node.next=node.pos.clone().lerp(mean.divideScalar(node.adjacent.size),.54*node.weight)
  }
  for(const n of patch)n.pos=n.next
 }
 // Blend away the original embossed boss. Fit the shoulder to the
 // surrounding gold on both sides instead of leaving a second recess.
 for(const node of nodes.values()){
  const {x,y,z}=node.pos.clone().sub(center).applyQuaternion(face)
  const r=Math.hypot((x-.023)/.079,(y+.013)/.058)
  const w=Math.min(1,Math.max(0,(1.25-r)/.52))
  if(z<-.09||!w)continue
  const surface=-.016+.42*y-4.4*y*y-3.5*(x-.054)**2
  const blend=w*w*(3-2*w)
  node.pos.addScaledVector(n,(surface-z)*blend)
  node.weight=Math.max(node.weight,blend)
  if(!patch.includes(node))patch.push(node)
 }
 for(const [a,b,c] of faces){
  const normal=b.pos.clone().sub(a.pos).cross(c.pos.clone().sub(a.pos))
  for(const node of [a,b,c])node.normal.add(normal)
 }
 for(const node of patch){
  node.normal.normalize()
  for(const v of node.verts){
   node.pos.toArray(v)
   new Vector3().fromArray(v,3).lerp(node.normal,node.weight).normalize().toArray(v,3)
  }
 }
}

// The seat belongs to the thumb root. Its depth axis points outwards
// and towards the back of the hand, exposing the gem in dorsal views.
export const timeMount={
 position:[.379,1.018,-.015],normal:[.81,-.32,.49],radii:[.039,.050,.025]
}

// Refine the original skin of the thumb only. Each split depends on the
// shared edge, so neighbouring triangles agree even across seams in the UVs.
export function sculptThumb(vertices,source){
 levelTimeSeat(vertices,source)
 const center=new Vector3(...timeMount.position)
 const n=new Vector3(...timeMount.normal).normalize()
 const face=new Quaternion().setFromUnitVectors(n,new Vector3(0,0,1))
 function measure(v){
  const p=new Vector3().fromArray(v).sub(center).applyQuaternion(face)
  return {r:Math.hypot(p.x/timeMount.radii[0],p.y/timeMount.radii[1]),z:p.z}
 }
 const mids=new Map(),result=[]
 function refine(a,b,c){
  const tri=[a,b,c]
  let best=0,edge=-1
  for(let j=0;j<3;j++){
   const u=vertices[tri[j]],v=vertices[tri[(j+1)%3]]
   if(Math.max(u[0],v[0])<.25||Math.min(u[1],v[1])>1.18||Math.max(u[1],v[1])<.86)continue
   const length=Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2])
   if(length<=best||length<.006)continue
   const mid=measure([(u[0]+v[0])/2,(u[1]+v[1])/2,(u[2]+v[2])/2])
   if(mid.z<-.105||mid.r>2.25)continue
   if(length>(mid.r<1.24?.006:.014)){edge=j;best=length}
  }
  if(edge<0){result.push(a,b,c);return}
  const i=tri[edge],j=tri[(edge+1)%3],k=tri[(edge+2)%3]
  const key=Math.min(i,j)*65536+Math.max(i,j)
  if(!mids.has(key)){
   const v=vertices[i].map((value,axis)=>(value+vertices[j][axis])*.5)
   mids.set(key,vertices.push(v)-1)
  }
  const mid=mids.get(key)
  refine(i,mid,k)
  refine(mid,j,k)
 }
 for(let i=0;i<source.length;i+=3)refine(source[i],source[i+1],source[i+2])
 const smooth=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)}
 const changed=new Map(),normals=new Map()
 for(const [i,v] of vertices.entries()){
  const {r,z}=measure(v)
  const weight=smooth((2.25-r)/1.04)*smooth((z+.107)/.043)
  if(!weight)continue
  // One shallow rolled lip, continuous with the gold, and a concave bed.
  const surface=-.031+.028*smooth((r-.63)/.39)-.011*smooth((r-1.02)/.36)-.009*Math.max(0,r-1.3)
  const pos=new Vector3().fromArray(v).addScaledVector(n,(surface-z)*weight)
  pos.toArray(v)
  const key=pos.toArray().map(x=>Math.round(x*1e6)).join(',')
  if(!normals.has(key))normals.set(key,new Vector3())
  changed.set(i,{weight,normal:normals.get(key)})
 }
 for(let j=0;j<result.length;j+=3){
  const ids=result.slice(j,j+3)
  if(!ids.some(i=>changed.has(i)))continue
  const [a,b,c]=ids.map(i=>new Vector3().fromArray(vertices[i]))
  const normal=b.sub(a).cross(c.sub(a))
  for(const i of ids)changed.get(i)?.normal.add(normal)
 }
 for(const [i,{weight,normal}] of changed){
  const v=vertices[i]
  new Vector3().fromArray(v,3).lerp(normal.normalize(),weight).normalize().toArray(v,3)
 }
 return Uint32Array.from(result)
}

// The source also bakes a white highlight into several separate UV islands
// at the old pad. Map that patch back into the atlas before brushing the metal.
export function thumbFinish(part,width,height){
 const mask=new Uint8Array(width*height)
 const {indices,points}=part
 const center=new Vector3(.321,.925,-.106)
 const axis=new Vector3(.67,-.45,-.62).normalize()
 const face=new Quaternion().setFromEuler(new Euler(Math.asin(axis.y),-Math.atan2(axis.x,axis.z),0))
 const samples=points.map(v=>{
  const p=new Vector3().fromArray(v).sub(center).applyQuaternion(face)
  const r=Math.hypot((p.x-.018)/.072,(p.y+.011)/.055)
  const t=p.z<-.076?0:Math.max(0,Math.min(1,(1.15-r)/.52))
  return [v[6]*width,v[7]*height,t*t*(3-2*t)]
 })
 for(let k=0;k<indices.length;k+=3){
  const a=samples[indices[k]],b=samples[indices[k+1]],c=samples[indices[k+2]]
  if(!(a[2]||b[2]||c[2]))continue
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const steps=Math.max(1,Math.ceil(Math.max(length(a,b),length(b,c),length(c,a))))
  for(let i=0;i<=steps;i++)for(let j=0;j<=steps-i;j++){
   const at=d=>(a[d]*i+b[d]*j+c[d]*(steps-i-j))/steps
   const x=Math.floor(at(0)),y=Math.floor(at(1)),weight=Math.round(255*at(2))
   for(let v=y-1;v<=y+1;v++)for(let u=x-1;u<=x+1;u++){
    const idx=v*width+u
    mask[idx]=Math.max(mask[idx],weight)
   }
  }
 }
 return mask
}
