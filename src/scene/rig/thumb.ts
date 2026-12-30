import * as T from 'three'
import {smooth} from '../animations/autoAssembly.ts'

// The thumb cut wraps up the side of the palm past the first knuckle.
// Both sides of that cut must use the same weights in the assembled pose.
export function thumbWeights(x:number,y:number,z:number,palm:boolean){
 const base=smooth((y-1.007)/.158)*smooth((x-.135)/.125)*smooth((.041-z)/.155)
 const second=smooth((y-1.17)/.066)
 // Fade into the palm or the rigid middle segment beyond the last shared edge.
 const end=smooth((y-1.205)/.065)
 const root=base*(1-end)+(palm?0:end)
 return [root,root*second]
}

export function bindThumb(parts:Map<string,T.Mesh>,pivots:number[][]){
 const centers=pivots.map(p=>new T.Vector3(...p))
 const transforms=[new T.Matrix4(),new T.Matrix4(),new T.Matrix4()]
 const offset=new T.Vector3(),inverse=new T.Matrix4()
 const rest=new T.Vector3(),first=new T.Vector3(),second=new T.Vector3()
 const pieces=['palm','thumb_0','thumb_1'].map((id,depth)=>{
  const geometry=parts.get(id)!.geometry
  const {position,normal}=geometry.attributes
  const patch=[]
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const [w0,w1]=thumbWeights(x,y,z,depth===0)
   if(w0===Number(depth>0)&&w1===Number(depth>1))continue
   patch.push({i,w0,w1,p:new T.Vector3(x,y,z),n:new T.Vector3().fromBufferAttribute(normal,i)})
  }
  geometry.computeBoundingSphere()
  if(geometry.boundingSphere)geometry.boundingSphere.radius+=.15
  return {position,normal,patch,depth}
 })
 const previous=[new T.Quaternion(),new T.Quaternion()]
 let lastBlend=0
 return (joints:{joint:T.Group}[],assembled:number)=>{
  // Leave the rigid shells and their inner liners intact when separated.
  const blend=assembled*(joints[0].joint.rotation.z===0&&joints[0].joint.rotation.x===0?0:1)
  if(lastBlend===blend&&(!blend||previous.every((q,i)=>q.equals(joints[i].joint.quaternion))))return
  lastBlend=blend
  for(let i=0;i<2;i++){
   const q=previous[i].copy(joints[i].joint.quaternion),center=centers[i]
   offset.copy(center).applyQuaternion(q).negate().add(center)
   transforms[i+1].makeRotationFromQuaternion(q).setPosition(offset).premultiply(transforms[i])
  }
  for(const {position,normal,patch,depth} of pieces){
   inverse.copy(transforms[depth]).invert()
   for(const {i,w0,w1,p,n} of patch){
    first.copy(p).applyMatrix4(transforms[1])
    second.copy(p).applyMatrix4(transforms[2])
    rest.copy(p).multiplyScalar(1-w0).addScaledVector(first,w0-w1).addScaledVector(second,w1)
    rest.applyMatrix4(inverse).lerp(p,1-blend)
    position.setXYZ(i,rest.x,rest.y,rest.z)
    first.copy(n).transformDirection(transforms[1])
    second.copy(n).transformDirection(transforms[2])
    rest.copy(n).multiplyScalar(1-w0).addScaledVector(first,w0-w1).addScaledVector(second,w1)
    rest.transformDirection(inverse).lerp(n,1-blend).normalize()
    normal.setXYZ(i,rest.x,rest.y,rest.z)
   }
   position.needsUpdate=normal.needsUpdate=true
  }
 }
}
