import {brushedGold} from './metal'
import * as T from 'three'
import manifest from '../manifest.json'
import type {Machine} from '../../interaction/stateMachine'
import {tierIndex} from '../../interaction/velocityTracker'
import {smooth,spread} from '../animations/autoAssembly'
import {articulation,snapPhases} from './poses'
import {gems} from '../stones/gems'

export function buildRig(model:T.Group,closedAtStart=false){
 const parts=new Map<string,T.Mesh>()
 model.traverse(o=>{if(o instanceof T.Mesh)parts.set(o.name,o)})
 const source=parts.get('back')!.material as T.MeshStandardMaterial
 const gold=brushedGold(source.map)
 const edge=new T.MeshStandardMaterial({color:0xe5ba6a,metalness:.94,roughness:.258,vertexColors:true,side:T.DoubleSide})
 for(const part of parts.values())part.material=part.name==='edge'?edge:gold
 source.dispose()
 const normals=manifest.stones.map(s=>new T.Vector3().fromArray(s.normal).normalize())
 const jewels=gems();model.add(...jewels)
 const plates=[
  ['back',.02,.07,.34,1],['palm',0,.02,-.28,2],['edge',-.18,.02,-.22,2],
  ['cuff',-.06,-.12,0,4],['base',.04,-.34,0,5]
 ] as const
 // Rotate plates about their sockets instead of the model origin.
 const sockets=plates.map(([id,x,y,z,layer])=>{
  const part=parts.get(id)!
  const pivot=new T.Group(),center=new T.Vector3()
  part.geometry.computeBoundingBox()
  part.geometry.boundingBox!.getCenter(center)
  model.add(pivot);pivot.add(part);part.position.copy(center).negate()
  return {id,pivot,center,offset:new T.Vector3(x,y,z),layer}
 })
 const fingers=manifest.digits.map(({id,pivots},i)=>{
  let parent=model,previous=new T.Vector3()
  const joints=pivots.map((xyz,j)=>{
   const pivot=new T.Vector3().fromArray(xyz)
   const joint=new T.Group()
   joint.position.copy(pivot).sub(previous);parent.add(joint)
   const mesh=parts.get(id+'_'+j)!
   joint.add(mesh);mesh.position.copy(pivot).negate()
   parent=joint;previous=pivot
   return {joint,rest:joint.position.clone(),j}
  })
  return {id,joints,i}
 })
 let curl=closedAtStart?1:0
 return (machine:Machine,dt:number)=>{
  const s=machine.state,elapsed=s.time-s.start,t=s.time-s.cycle
  const {zone,action,gain}=s.motion,sector=machine.angleSector
  const pulse=Math.sin(Math.PI*Math.min(1,elapsed/.88))**2
  const energy=tierIndex(s.velocity)
  const snap=snapPhases(action==='snap'?elapsed: -10)
  const unfold=spread(t,0)
  const poseScale=1-smooth(unfold*1.65)
  curl=T.MathUtils.damp(curl,s.closed?1:0,6,dt)
  for(const {id,pivot,center,offset,layer} of sockets){
   const k=spread(t,layer)
   pivot.position.copy(center).addScaledVector(offset,k)
   pivot.rotation.y=(id==='base'?-.38:id==='cuff'?.24:.14)*k
   pivot.rotation.x=(id==='palm'?.17:id==='back'?-.12:0)*k
  }
  for(const {id,joints,i} of fingers){
   const thumb=id==='thumb'
   const direct=zone==='finger:'+id
   const wave=action==='wave'?Math.sin(Math.PI*smooth((elapsed-i*.105)/.72)):0
   const local=(direct&&action==='flex'?pulse:wave)*gain
   // The thumb closes last and opens first, so it clears the index.
   const start=i*.065
   const closed=smooth((curl-start)/.74)
   const flex=poseScale*T.MathUtils.clamp(closed+(1-2*closed)*local*.68,0,1)
   for(const {joint,rest,j} of joints){
    const k=spread(t,1.5+(2-j)*.9+i*.31)
    joint.position.copy(rest)
    joint.position.y+=k*(j===0?.16:.105)
    joint.position.x+=k*(i-1.5)*(j===0?.1:.028)
    joint.position.z+=k*(thumb?-.09:.044)
    const pose=articulation(i,j,flex,snap.weight,snap.strike)
    joint.rotation.set(pose.x,(i-2)*.055*k,pose.z+k*(1.5-i)*.046)
   }
  }
  jewels.forEach((gem,i)=>{
   const spec=manifest.stones[i],active=s.focus===gem.name, k=spread(t,i*.14)
   const wave=action==='wave'?Math.sin(Math.PI*smooth((elapsed-i*.12)/.58)):0
   const flash=snap.flash
   const focus=active?smooth(elapsed/.34)*(1-smooth((elapsed-2.8)/.6)):0
   const v=gain*(wave+flash+focus+(zone===gem.name?pulse:0))+.11*energy
   gem.position.fromArray(spec.position).addScaledVector(normals[i],.56*k+.038*focus)
   gem.position.x+=(spec.position[0]*.86)*k
   gem.position.y+=k*(i%2?.10:-.04)
   gem.scale.fromArray(spec.radii).multiplyScalar(1+.18*focus)
   gem.material.emissiveIntensity=.38+.09*Math.sin(s.time*2+i)+v*.72
   const lamp=gem.children[0] as T.PointLight
   lamp.intensity=.006+v*.022
   gem.children[1].scale.setScalar(4.4+v)
   ;(gem.children[1] as T.Sprite).material.opacity=.25+.32*v
  })
  gold.roughness=T.MathUtils.damp(gold.roughness,.235-energy*.009,6,dt)
  return {explode:unfold,flash:snap.flash,energy,sector}
 }
}
