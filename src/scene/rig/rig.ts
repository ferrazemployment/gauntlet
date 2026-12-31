import {bindFingerBends} from './fingerBends'
import {bindThumb} from './thumb'
import type {AuraUniforms} from '../stones/aura'
import {brushedGold,type SocketLight} from './metal'
import * as T from 'three'
import manifest from '../manifest.json'
import type {HandPose} from '../../interaction/handPose'
import type {Machine} from '../../interaction/stateMachine'
import {tierIndex} from '../../interaction/velocityTracker'
import {smooth,spread} from '../animations/autoAssembly'
import {gripProgress,mechanism,waveFlex,wristMotion} from '../animations/choreography'
import {articulation,poseCurl,poseSplay,snapPhases} from './poses'
import {gems} from '../stones/gems'

export function buildRig(model:T.Group,aura:AuraUniforms,light:SocketLight,initialPose:HandPose='open'){
 const parts=new Map<string,T.Mesh>()
 model.traverse(o=>{if(o instanceof T.Mesh)parts.set(o.name,o)})
 const source=parts.get('back')!.material as T.MeshStandardMaterial
 const gold=brushedGold(source.map,aura,light)
 const edge=new T.MeshStandardMaterial({color:0xe5ba6a,metalness:.94,roughness:.258,vertexColors:true,side:T.DoubleSide})
 for(const part of parts.values())part.material=part.name==='edge'?edge:gold
 source.dispose()
 const normals=manifest.stones.map(s=>new T.Vector3().fromArray(s.normal).normalize())
 const jewels=gems();model.add(...jewels.map(j=>j.mesh))
 const plates=[
  ['back',.02,.07,.34,1],['palm',0,.02,-.28,2],['edge',-.18,.02,-.22,2],
  ['crest',-.64,-.20,.33,1],['arch',.69,-.16,.22,1.65],
  ['cuff',0,-.09,0,4],['base',.02,-.34,0,5]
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
   const grip=poseCurl[initialPose][i]
   const splay=j===0?(poseSplay[initialPose]?.[i]??0):0
   return {joint,rest:joint.position.clone(),j,grip,from:grip,splay,fromSplay:splay,previousX:0,previousZ:0}
  })
  const bend=id==='thumb'?undefined:bindFingerBends(parts,id,pivots,joints)
  return {id,joints,i,bend}
 })
 const thumbIndex=manifest.digits.findIndex(d=>d.id==='thumb')
 const adjustThumb=bindThumb(parts,manifest.digits[thumbIndex].pivots)
 let previousPose=initialPose
 let previousMotion:Machine['state']['motion']|undefined
 return (machine:Machine,dt:number)=>{
  const s=machine.state,elapsed=s.time-s.start,t=s.time-s.cycle
  const {zone,action,gain}=s.motion,sector=machine.angleSector
  const pulse=Math.sin(Math.PI*Math.min(1,elapsed/.88))**2
  const energy=tierIndex(s.velocity)
  const handPose=machine.handPose
  const poseChanged=handPose!==previousPose
  const snap=snapPhases(action==='snap'?elapsed: -10)
  const unfold=spread(t,0)
  const poseScale=1-smooth(unfold*1.65)
  const changed=previousMotion&&previousMotion!==s.motion
  const blend=previousMotion?smooth(elapsed/.115):1
  previousMotion=s.motion
  for(const {id,pivot,center,offset,layer} of sockets){
   const {distance,arc,twist}=mechanism(t,layer)
   // Lift out of the seat before sliding sideways. Reverse the path to
   // align the two prongs before the last stroke back into the bell.
   if(id==='crest'||id==='arch'){
    const slide=smooth((distance-.18)/.82)
    pivot.position.copy(center).addScaledVector(offset,slide)
    pivot.position.z=center.z+offset.z*smooth(distance/.65)
    pivot.rotation.set(0,(id==='crest'?.3:-.25)*slide,(id==='crest'?-.1:.1)*arc)
    continue
   }
   pivot.position.copy(center).addScaledVector(offset,distance)
   // Clear the wrist lip before the side plates fan out.
   pivot.position.y+=(id==='base'?-.045:id==='cuff'?-.026:.038)*arc
   pivot.position.x+=(id==='edge'?-.054:id==='back'?.048:-.018)*arc
   pivot.rotation.y=(id==='base'?-.12:id==='cuff'?.14:id==='palm'?-.19:.18)*twist
   pivot.rotation.x=(id==='palm'?.21:id==='back'?-.17:0)*distance
   pivot.rotation.z=(id==='edge'?-.18:id==='back'?.12:0)*arc
  }
  for(const {id,joints,i,bend} of fingers){
   const thumb=id==='thumb'
   const direct=zone==='finger:'+id
   const curl=poseCurl[handPose][i],splay=poseSplay[handPose]?.[i]??0
   for(const link of joints){
    const {joint,rest,j}=link
    if(changed){
     link.previousX=joint.rotation.x
     link.previousZ=joint.rotation.z
    }
    if(poseChanged){
     link.from=link.grip
     link.fromSplay=link.splay
    }
    const progress=gripProgress(s.time-s.gripStart,i,j,curl===1)
    link.grip=T.MathUtils.lerp(link.from,curl,progress)
    link.splay=T.MathUtils.lerp(link.fromSplay,j===0?splay:0,progress)
    const wave=action==='wave'?waveFlex(elapsed,s.view,i,j,gain):0
    const local=(direct&&action==='flex'?pulse:wave)*gain
    const flex=poseScale*T.MathUtils.clamp(link.grip+(1-2*link.grip)*local*.68,0,1)
    const {distance:k,arc}=mechanism(t,1.5+(2-j)*.9+i*.31)
    joint.position.copy(rest)
    joint.position.y+=k*(j===0?.16:.105)
    joint.position.x+=k*(i-1.5)*(j===0?.1:.028)
    joint.position.z+=k*(thumb?-.09:.044)+arc*(thumb?-.025:.021)
    const pose=articulation(i,j,flex,snap.weight,snap.strike)
    joint.rotation.set(T.MathUtils.lerp(link.previousX,pose.x-.13*arc,blend),
     (i-2)*.055*k,T.MathUtils.lerp(link.previousZ,pose.z+link.splay*poseScale+k*(1.5-i)*.046,blend))
   }
   bend?.(poseScale)
  }
  adjustThumb(fingers[thumbIndex].joints,poseScale)
  previousPose=handPose
  jewels.forEach(({mesh:gem,illuminate},i)=>{
   const spec=manifest.stones[i],active=s.focus===gem.name, k=spread(t,i*.14)
   const wave=action==='wave'?Math.sin(Math.PI*smooth((elapsed-i*.12)/.58)):0
   const flash=snap.flash
   const focus=active?smooth(elapsed/.34)*(1-smooth((elapsed-2.8)/.6)):0
   const v=gain*(wave+flash+focus+(zone===gem.name?pulse:0))+.11*energy
   gem.position.fromArray(spec.position).addScaledVector(normals[i],.56*k)
   gem.position.x+=(spec.position[0]*.86)*k
   gem.position.y+=k*(i%2?.10:-.04)
   gem.scale.fromArray(spec.radii)
   illuminate(s.time,v)
  })
  gold.roughness=T.MathUtils.damp(gold.roughness,.235-energy*.009,6,dt)
  return {explode:unfold,wrist:wristMotion(elapsed,action,s.closed,gain),energy,sector,jewels}
 }
}
