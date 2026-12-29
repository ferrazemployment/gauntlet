import * as T from 'three'
import type {Machine} from '../../interaction/stateMachine'
import manifest from '../manifest.json'
import type {Jewel} from './gems'
import {orbit,isNear} from './orbit'

const {damp,clamp}=T.MathUtils
const front=new T.Vector3(0,0,1)
const specs=manifest.stones.map(s=>({
 ...s,zone:'stone:'+s.id,center:new T.Vector3().fromArray(s.position),
 rotation:new T.Quaternion().setFromUnitVectors(front,new T.Vector3().fromArray(s.normal).normalize())
}))

// Tint the existing metal inside the bezels. It stays on the moving plate
// through disassembly and cannot create a second, floating socket.
function darkenSockets(model:T.Group){
 const p=new T.Vector3()
 for(const spec of specs){
  if(spec.id==='time')continue // Its new recessed seat already has a dark lining.
  const plate=model.getObjectByName('back') as T.Mesh
  const {position,color}=plate.geometry.attributes
  const inverse=spec.rotation.clone().invert()
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i).sub(spec.center).applyQuaternion(inverse)
   if(Math.abs(p.z)>.034)continue
   const r=Math.hypot(p.x/spec.radii[0],p.y/spec.radii[1])
   if(r>=1.15)continue
   const f=.12+.88*T.MathUtils.smoothstep(r,.78,1.15)
   color.setXYZ(i,color.getX(i)*f,color.getY(i)*f,color.getZ(i)*f)
  }
 }
}

// Use one instance per stone. Positions are converted back into the rig's
// local frame, so picking, lighting and occlusion share the rendered geometry.
export function desktopStones(model:T.Group,root:T.Group,camera:T.PerspectiveCamera,m:Machine){
 darkenSockets(model)
 const motions=specs.map(()=>({
  last:new T.Vector3(),rot:new T.Quaternion(),scale:new T.Vector3(),
  mode:'',blend:1
 }))
 const ring=new T.Mesh(new T.RingGeometry(.9,1,48),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide
 }))
 ring.raycast=()=>{}
 ring.visible=false
 model.add(ring)
 const inverse=new T.Matrix4(),rotation=new T.Quaternion()
 const pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion()
 const axis=new T.Vector3(),local=new T.Vector3(),spin=new T.Quaternion()
 const target={x:0,y:0,radius:0,zone:''}
 const near=(x:number,y:number)=>target.zone===m.held?.zone&&isNear(x,y,target.x,target.y,target.radius)
 function update(jewels:Jewel[],dt:number,width:number,height:number,left:number,top:number){
  const s=m.state
  inverse.copy(model.matrixWorld).invert()
  rotation.copy(root.quaternion).invert()
  const focal=height*.5*camera.projectionMatrix.elements[5]
  const unit=camera.position.z/focal
  const halfW=Math.min(width*.5-left,width*.5+left)
  const halfH=height*.5-Math.abs(top)
  const radius=clamp(.063/unit,11,23)
  const reach=Math.max(1,Math.min(.76/unit,Math.min(halfW,halfH)-radius-13))
  const held=m.held
  target.zone=''
  ring.visible=false
  for(let i=0;i<jewels.length;i++){
   const {mesh,illuminate}=jewels[i],spec=specs[i],motion=motions[i]
   const grabbed=held?.zone===spec.zone
   const seated=m.seated.has(spec.zone)
   const mode=grabbed?'held':seated?'seated':'free'
   const path=orbit(i,s.time)
   const active=s.focus===spec.zone
   const pulse=m.docked?.zone===spec.zone?Math.exp(-4*(s.time-m.docked.time)):0
   if(grabbed){
    local.copy(spec.center).applyMatrix4(model.matrixWorld)
    const pixels=focal/(camera.position.z-local.z)*root.scale.x
    local.project(camera)
    target.x=left+(local.x+1)*width*.5
    target.y=top+(1-local.y)*height*.5
    target.radius=spec.radii[1]*pixels
    target.zone=spec.zone
    ring.visible=true
    ring.position.copy(spec.center)
    ring.quaternion.copy(spec.rotation)
    ring.scale.fromArray(spec.radii).multiplyScalar(1.22+.07*Math.sin(7*s.time))
    ring.material.color.set(spec.color)
    ring.material.opacity=near(held.x,held.y)?1:.8
   }
   if(mode==='seated'){
    // The rig already supplies the mounted position, including disassembly.
    pos.copy(mesh.position).applyMatrix4(model.matrixWorld)
    q.copy(root.quaternion).multiply(spec.rotation)
    scale.copy(mesh.scale).multiplyScalar(root.scale.x)
    if(pulse>.001)illuminate(s.time,1.9*pulse)
   }else{
    const z=grabbed?1.45:path.z*1.03
    const pixel=(camera.position.z-z)/focal
    const x=grabbed?held.x-left-width*.5:path.x*reach
    const y=grabbed?height*.5+top-held.y:path.y*reach
    pos.set(x*pixel,y*pixel,z)
    const r=radius*pixel*(grabbed?1.34:active?1.23:1+.14*path.z)
    scale.set(r*.87,r*1.07,r*.76)
    q.setFromAxisAngle(axis.set(0,0,1),.45*Math.sin(s.time*.47+i*1.8))
    q.multiply(spin.setFromAxisAngle(axis.set(0,1,0),s.time*.38+i))
    if(grabbed)illuminate(s.time,near(held.x,held.y)?1.65:.92)
   }
   if(motion.mode!==mode){
    motion.blend=motion.mode&&mode!=='held'?0:1
    motion.mode=mode
   }
   if(motion.blend<1){
    motion.blend=damp(motion.blend,1,mode==='seated'?12:7,dt)
    if(motion.blend>.999)motion.blend=1
    pos.lerp(motion.last,1-motion.blend)
    scale.lerp(motion.scale,1-motion.blend)
    q.slerp(motion.rot,1-motion.blend)
   }
   motion.last.copy(pos)
   motion.rot.copy(q)
   motion.scale.copy(scale)
   mesh.position.copy(pos).applyMatrix4(inverse)
   mesh.scale.copy(scale).divideScalar(root.scale.x)
   mesh.quaternion.copy(rotation).multiply(q)
  }
 }
 return {update,near}
}
