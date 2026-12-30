import * as T from 'three'
import {smooth} from '../animations/autoAssembly.ts'

// Keep the back plate fixed. At the base, only the first segment bends.
// Further up, the two sides of each seam share the rotation equally.
export function bindFingerBends(parts:Map<string,T.Mesh>,id:string,pivots:number[][],joints:{joint:T.Group}[]){
 const width=id==='little'?.025:.035
 const rotation=new T.Quaternion(),point=new T.Vector3()
 const hinges=pivots.map((pivot,j)=>{
  const center=new T.Vector3(...pivot)
  const previous=new T.Quaternion()
  const patches=[]
  for(let segment=Math.max(0,j-1);segment<=j;segment++){
   const geometry=parts.get(id+'_'+segment)!.geometry
   const {position,normal}=geometry.attributes
   const vertices=[]
   for(let k=0;k<position.count;k++){
    const p=new T.Vector3().fromBufferAttribute(position,k).sub(center)
    const progress=j===0?smooth(p.y/(width*1.35)):smooth(.5+.5*p.y/width)
    // The child already inherits the full joint rotation from the rig.
    const weight=segment===j?progress-1:progress
    if(weight===0)continue
    vertices.push({k,p,n:new T.Vector3().fromBufferAttribute(normal,k),weight})
   }
   patches.push({position,normal,vertices})
  }
  return {center,patches,previous,joint:joints[j].joint}
 })
 for(let j=0;j<pivots.length;j++){
  const geometry=parts.get(id+'_'+j)!.geometry
  geometry.computeBoundingSphere()
  if(geometry.boundingSphere)geometry.boundingSphere.radius+=.10
 }
 return (assembled:number)=>{
  for(const {center,patches,previous,joint} of hinges){
   rotation.identity().slerp(joint.quaternion,assembled)
   if(previous.equals(rotation))continue
   previous.copy(rotation)
   for(const {position,normal,vertices} of patches){
    for(const {k,p,n,weight} of vertices){
     rotation.identity().slerp(previous,weight)
     point.copy(p).applyQuaternion(rotation).add(center)
     position.setXYZ(k,point.x,point.y,point.z)
     point.copy(n).applyQuaternion(rotation)
     normal.setXYZ(k,point.x,point.y,point.z)
    }
    position.needsUpdate=normal.needsUpdate=true
   }
  }
 }
}
