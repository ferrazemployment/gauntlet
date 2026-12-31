import type {SocketLight} from '../rig/metal'
import * as T from 'three'
import type {Machine,StoneZone,Zone} from '../../interaction/stateMachine'
import manifest from '../manifest.json'
import type {Jewel} from './gems'
import {trails} from './trails'
import {orbit,orbitRadius,isNear} from './orbit'

const {damp,clamp}=T.MathUtils
const front=new T.Vector3(0,0,1)
const specs=manifest.stones.map(s=>({
 ...s,zone:`stone:${s.id}` as StoneZone,center:new T.Vector3().fromArray(s.position),
 rotation:new T.Quaternion().setFromUnitVectors(front,new T.Vector3().fromArray(s.normal).normalize())
}))

// Tint the existing metal inside the bezels. It stays on the moving plate
// through disassembly and cannot create a second, floating socket.
function darkenSockets(model:T.Group){
 const p=new T.Vector3()
 for(const spec of specs){
  const plate=model.getObjectByName(spec.id==='time'?'palm':'back') as T.Mesh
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
export function desktopStones(model:T.Group,root:T.Group,camera:T.PerspectiveCamera,m:Machine,light:SocketLight){
 darkenSockets(model)
 const motions=specs.map(()=>({
  last:new T.Vector3(),rot:new T.Quaternion(),scale:new T.Vector3(),
  mode:'',blend:1
 }))
 const wake=trails(specs.map(s=>s.color))
 wake.points.position.set(-.01,.757,.035)
 model.add(wake.points)
 const inverse=new T.Matrix4(),rotation=new T.Quaternion()
 const pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion()
 const axis=new T.Vector3(),local=new T.Vector3(),spin=new T.Quaternion()
 const wrist=new T.Vector3()
 const orbitWorld=wake.points.matrixWorld
 const frame={matrix:orbitWorld.elements,x:0,y:0,focal:0,distance:0}
 const target={x:0,y:0,radius:0,zone:''}
 const returnTarget={x:0,y:0,radius:38,color:'',index:-1,time:0}
 const near=(x:number,y:number,margin=0)=>target.zone===m.held?.zone&&isNear(x,y,target.x,target.y,target.radius+margin)
 const projections=specs.map(({zone})=>({zone,x:0,y:0,radius:0,visible:undefined as boolean|undefined}))
 function pick(x:number,y:number,hit:(x:number,y:number)=>Zone){
  let closest:typeof projections[number]|undefined
  let distance=Infinity
  for(const candidate of projections){
   if(!candidate.radius)continue
   const gap=Math.hypot(x-candidate.x,y-candidate.y)
   if(gap>candidate.radius+(m.aimedStone===candidate.zone?12:0)||gap>=distance)continue
   candidate.visible??=hit(candidate.x,candidate.y)===candidate.zone
   if(candidate.visible){closest=candidate;distance=gap}
  }
  if(closest)return {zone:closest.zone,distance}
 }
 function update(jewels:Jewel[],dt:number,width:number,height:number,left:number,top:number,aiming=false){
  const s=m.state
  inverse.copy(model.matrixWorld).invert()
  rotation.copy(root.quaternion).invert()
  const focal=height*.5*camera.projectionMatrix.elements[5]
  const unit=camera.position.z/focal
  // Build the orbit in the collar's local frame. Only the viewport
  // clearance is measured in pixels, so drag and idle share the same axes.
  wrist.copy(wake.points.position).applyMatrix4(model.matrixWorld)
  const distance=camera.position.z-wrist.z
  const radius=clamp(.063/unit,11,23)
  const margin=radius+13
  const roomX=width*.5-Math.abs(left+wrist.x*focal/distance)-margin
  const roomY=height*.5-Math.abs(top-wrist.y*focal/distance)-margin
  const reach=Math.max(1,Math.min(orbitRadius*root.scale.x*focal/distance,roomX,roomY))
  wake.points.scale.setScalar(reach*distance/(focal*root.scale.x))
  wake.points.updateMatrixWorld()
  frame.x=width*.5+left
  frame.y=height*.5+top
  frame.focal=focal
  frame.distance=camera.position.z
  const held=m.held
  if(held){
   const index=specs.findIndex(spec=>spec.zone===held.zone)
   const slot=orbit(index,s.orbitTime)
   returnTarget.index=index
   returnTarget.time=s.orbitTime
   local.set(slot.x,slot.y,slot.z).applyMatrix4(orbitWorld).project(camera)
   returnTarget.x=left+(local.x+1)*width*.5
   returnTarget.y=top+(1-local.y)*height*.5
   returnTarget.color=specs[index]?.color??'#ffffff'
  }else returnTarget.index=-1
  target.zone=''
  light.seatRadius.value=0
  for(let i=0;i<jewels.length;i++){
   const {mesh,illuminate}=jewels[i],spec=specs[i],motion=motions[i]
   const grabbed=held?.zone===spec.zone
   const seated=m.seated.has(spec.zone)
   const mode=grabbed?'held':seated?'seated':'free'
   const path=orbit(i,s.orbitTime)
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
    const proximity=1-T.MathUtils.smoothstep(Math.hypot(held.x-target.x,held.y-target.y),target.radius,Math.max(65,target.radius*4))
    light.seatCenter.value.copy(spec.center)
    light.seatRadius.value=Math.max(spec.radii[0],spec.radii[1])*1.24
    light.seatTint.value.set(spec.color).multiplyScalar(.84+1.35*proximity)
   }
   if(mode==='seated'){
    // The rig already supplies the mounted position, including disassembly.
    pos.copy(mesh.position).applyMatrix4(model.matrixWorld)
    q.copy(root.quaternion).multiply(spec.rotation)
    scale.copy(mesh.scale).multiplyScalar(root.scale.x)
    if(pulse>.001)illuminate(s.time,1.9*pulse)
   }else{
    if(grabbed){
     const pixel=(camera.position.z-1.45)/focal
     pos.set((held.x-frame.x)*pixel,(frame.y-held.y)*pixel,1.45)
    }else pos.set(path.x,path.y,path.z).applyMatrix4(orbitWorld)
    const pixel=(camera.position.z-pos.z)/focal
    const r=radius*pixel*(grabbed?1.34:active?1.23:1+.14*(pos.z-wrist.z)/orbitRadius)
    scale.set(r*.87,r*1.07,r*.76)
    q.setFromAxisAngle(axis.set(0,0,1),.45*Math.sin(s.time*.47+i*1.8))
    q.multiply(spin.setFromAxisAngle(axis.set(0,1,0),s.orbitTime*.38+i))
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
   const projected=projections[i]
   projected.visible=undefined
   projected.radius=0
   if(aiming&&!grabbed&&m.assembly==='locked'){
    const pixels=focal/(camera.position.z-pos.z)
    local.copy(pos).project(camera)
    projected.x=left+(local.x+1)*width*.5
    projected.y=top+(1-local.y)*height*.5
    projected.radius=clamp(scale.y*pixels+12,23,36)
   }
   if(m.aimedStone===spec.zone)illuminate(s.time,1.3)
   motion.last.copy(pos)
   motion.rot.copy(q)
   motion.scale.copy(scale)
   mesh.position.copy(pos).applyMatrix4(inverse)
   mesh.scale.copy(scale).divideScalar(root.scale.x)
   mesh.quaternion.copy(rotation).multiply(q)
  }
  const heldIndex=held?specs.findIndex(spec=>spec.zone===held.zone):-1
  wake.update(s.orbitTime,radius,motions,!!document.documentElement.dataset.economy,s.time,
   heldIndex>=0?{index:heldIndex,highlight:m.aimedStone===held?.zone}:undefined)
 }
 return {update,near,pick,frame,returnTarget}
}
