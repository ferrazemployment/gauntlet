import {Euler,Quaternion,Vector3} from 'three'

// The thumb in the source has an eccentric raised pad under the green gem.
// Relax that small patch along its existing edges, welding UV duplicates only
// for the smoothing calculation. The surrounding thumb plate remains fixed.
export function levelTimeSeat(vertices,indices,spec){
 const center=new Vector3().fromArray(spec.position)
 const n=new Vector3().fromArray(spec.normal).normalize()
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
 // Clear the inside of the seat as well. This keeps the old palm surface
 // from showing through the dark lining when the stone is in orbit.
 const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,0,1),n).invert()
 for(const node of nodes.values()){
  const p=node.pos.clone().sub(center).applyQuaternion(rotation)
  const r=Math.hypot(p.x/spec.radii[0],p.y/spec.radii[1])
  if(r<1.52&&p.z>-.024){
   const weight=Math.min(1,(1.52-r)/.38)
   node.pos.addScaledVector(n,weight*(-.024-p.z))
   node.weight=Math.max(node.weight,weight)
   if(!patch.includes(node))patch.push(node)
  }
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

// The seat, polished rolled edge and gem use the same local axes as the rig.
// Build into the palm mesh so the setting always travels with its plate.
export function timeBezel(add,spec){
 const center=new Vector3().fromArray(spec.position)
 const normal=new Vector3().fromArray(spec.normal).normalize()
 const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,0,1),normal)
 const [rx,ry]=spec.radii
 const profile=[
  [1.56,-.074,.42],[1.45,-.036,.73],[1.36,-.014,.84],
  [1.33,-.009,.92],[1.28,-.006,.98],[1.24,-.005,.63],
  [1.21,-.004,.68],[1.19,.000,1],[1.15,.004,1],
  [1.09,.005,1],[1.03,.004,.91],[.986,.001,.77],
  [.97,-.005,.4],[.90,-.012,.26],[.68,-.016,.19],[.22,-.019,.12]
 ]
 const count=48
 const rows=profile.map(([r,z,light],i)=>{
  const [r0,z0]=profile[Math.max(0,i-1)],[r1,z1]=profile[Math.min(i+1,profile.length-1)]
  return Array.from({length:count},(_,j)=>{
   const theta=j*2*Math.PI/count,x=Math.cos(theta),y=Math.sin(theta)
   const p=new Vector3(x*rx*r,y*ry*r,z).applyQuaternion(rotation).add(center)
   const n=new Vector3(x*(z1-z0)/rx,y*(z1-z0)/ry,r0-r1).normalize().applyQuaternion(rotation)
   return [...p.toArray(),...n.toArray(),.5,.5,light]
  })
 })
 const cap=(z,side)=>[...center.clone().addScaledVector(normal,z).toArray(),...normal.clone().multiplyScalar(side).toArray(),.5,.5,.12]
 const inside=cap(-.019,1),back=cap(-.074,-1)
 for(let j=0;j<count;j++){
  const k=(j+1)%count
  add('palm',[back,rows[0][k],rows[0][j]])
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i]
   add('palm',[a[j],a[k],b[j]])
   add('palm',[b[j],a[k],b[k]])
  }
  add('palm',[inside,rows.at(-1)[j],rows.at(-1)[k]])
 }
}
