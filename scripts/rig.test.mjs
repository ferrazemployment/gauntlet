import {bindFingerBends} from '../src/scene/rig/fingerBends.ts'
import {fitAvatar} from '../src/scene/fitAvatar.ts'
import {PerspectiveCamera} from 'three'
import {bindThumb} from '../src/scene/rig/thumb.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {BufferAttribute,BufferGeometry,DoubleSide,Group,Matrix4,Mesh,MeshBasicMaterial,Quaternion,Raycaster,Vector3,Euler} from 'three'
import {articulation,snapPhases,snapTime} from '../src/scene/rig/poses.ts'

const manifest=JSON.parse(readFileSync('src/scene/manifest.json'))
function geometry(path){
 const data=readFileSync('public'+path)
 const length=data.readUInt32LE(12)
 const doc=JSON.parse(data.subarray(20,20+length))
 return (id,checkShell=false,asMesh=false)=>{
  const primitive=doc.meshes.find(mesh=>mesh.name===id).primitives[0]
  const a=doc.accessors[primitive.attributes.POSITION]
  const view=doc.bufferViews[a.bufferView]
  const offset=data.byteOffset+28+length+(view.byteOffset??0)+(a.byteOffset??0)
  const points=new Float32Array(data.buffer,offset,a.count*3)
  if(asMesh){
   const idx=doc.accessors[primitive.indices]
   const start=data.byteOffset+28+length+doc.bufferViews[idx.bufferView].byteOffset
   const shape=new BufferGeometry()
   shape.setAttribute('position',new BufferAttribute(points,3))
   shape.setIndex(new BufferAttribute(new Uint16Array(data.buffer,start,idx.count),1))
   return new Mesh(shape,new MeshBasicMaterial({side:DoubleSide}))
  }
  const vertices=Array.from({length:a.count},(_,i)=>new Vector3().fromArray(points,i*3))
  if(checkShell){
   const index=doc.accessors[primitive.indices]
   const start=data.byteOffset+28+length+doc.bufferViews[index.bufferView].byteOffset
   checkPanel(id,vertices,new Uint16Array(data.buffer,start,index.count))
  }
  return vertices
 }
}
function checkPanel(name,vertices,indices){
 // Weld only for the check. A bevel and a textured face have different normals.
 const keys=vertices.map(v=>v.toArray().map(x=>Math.round(x*1e6)).join(','))
 const graph=new Map(),edges=new Map()
 for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
  const a=keys[indices[i+j]],b=keys[indices[i+(j+1)%3]]
  if(a===b)continue
  const edge=a<b?a+'/'+b:b+'/'+a
  edges.set(edge,(edges.get(edge)??0)+1)
  if(!graph.has(a))graph.set(a,new Set())
  if(!graph.has(b))graph.set(b,new Set())
  graph.get(a).add(b);graph.get(b).add(a)
 }
 const connected=new Set([keys[0]])
 for(const a of connected)for(const b of graph.get(a))connected.add(b)
 assert.equal(connected.size,graph.size,name+' tem fragmentos soltos')
 if(name!=='base')assert.ok([...edges.values()].every(n=>n===2),name+' tem bordas abertas')
}
function tip(points,id,time){
 const digit=manifest.digits.findIndex(entry=>entry.id===id)
 const {weight,strike}=snapPhases(time)
 const world=new Matrix4()
 for(const [j,xyz] of manifest.digits[digit].pivots.entries()){
  const pivot=new Vector3().fromArray(xyz)
  const {x,z}=articulation(digit,j,0,weight,strike)
  world.multiply(new Matrix4().makeTranslation(pivot))
   .multiply(new Matrix4().makeRotationFromEuler(new Euler(x,0,z)))
   .multiply(new Matrix4().makeTranslation(pivot.negate()))
 }
 return points(id+'_2').map(p=>p.applyMatrix4(world))
}
function distance(points,time){
 const thumb=tip(points,'thumb',time),middle=tip(points,'middle',time)
 let min=Infinity
 for(const a of thumb)for(const b of middle)min=Math.min(min,a.distanceToSquared(b))
 return Math.sqrt(min)
}
for(const [name,lod] of Object.entries(manifest.lod)){
 test(name+' enquadra a flexão como a projeção completa de todos os vértices',()=>{
  const read=geometry(lod.path),root=new Group(),camera=new PerspectiveCamera(31,.65,.1,20)
  const {id,pivots}=manifest.digits[1],parts=new Map()
  camera.position.z=4.12
  let parent=root,origin=new Vector3(0,.883,0)
  const joints=pivots.map((xyz,i)=>{
   const key=id+'_'+i,mesh=read(key,false,true),joint=new Group()
   mesh.geometry.computeVertexNormals()
   parts.set(key,mesh)
   joint.position.fromArray(xyz).sub(origin)
   origin.fromArray(xyz)
   mesh.position.copy(origin).negate()
   parent.add(joint);joint.add(mesh);parent=joint
   return {joint}
  })
  const bend=bindFingerBends(parts,id,pivots,joints)
  let height
  const fit=fitAvatar(root,camera,h=>{height=h}),point=new Vector3()
  for(let i=0;i<72;i++){
   root.rotation.set(Math.sin(i*.3)*1.5,i*Math.PI/36,-.09)
   for(const [j,{joint}] of joints.entries()){
    const pose=articulation(1,j,Math.floor(i/6)%3*.5,0,0)
    joint.rotation.set(pose.x,0,pose.z)
   }
   bend(1)
   const right=fit(10,100)
   let maxY=0,maxX=0,maxRight=0
   for(const mesh of parts.values()){
    const pos=mesh.geometry.attributes.position
    for(let k=0;k<pos.count;k++){
     point.fromBufferAttribute(pos,k).applyMatrix4(mesh.matrixWorld).project(camera)
     maxX=Math.max(maxX,Math.abs(point.x))
     maxRight=Math.max(maxRight,point.x)
     maxY=Math.max(maxY,Math.abs(point.y))
    }
   }
   assert.ok(Math.abs(maxY-height)<1e-10&&Math.abs(maxRight-right)<1e-10)
   assert.ok(Math.abs(Math.max(maxX,maxY)-.93)<1e-6)
  }
 })
 test(name+' mantém as juntas dos quatro dedos alinhadas e libera as placas para desmontar',()=>{
  const read=geometry(lod.path)
  for(const [i,{id,pivots}] of manifest.digits.slice(0,4).entries()){
   const parts=new Map(),joints=pivots.map(()=>({joint:new Group()}))
   const rows=pivots.map((_,j)=>{
    const key=id+'_'+j,mesh=read(key,false,true)
    parts.set(key,mesh)
    mesh.geometry.computeVertexNormals()
    return mesh.geometry.attributes.position
   })
   const rest=rows.map(row=>row.clone())
   const bend=bindFingerBends(parts,id,pivots,joints)
   for(const [curl,weight,strike] of [[.42,0,0],[1,0,0],[0,1,0],[0,1,1]]){
    for(const [j,{joint}] of joints.entries()){
     const pose=articulation(i,j,curl,weight,strike)
     joint.rotation.set(pose.x,0,pose.z)
    }
    bend(1)
    for(const [j,xyz] of pivots.entries()){
     const center=new Vector3(...xyz)
     let matched=0
     for(let k=0;k<rows[j].count;k++){
      const base=new Vector3().fromBufferAttribute(rest[j],k)
      if(Math.abs(base.y-center.y)>1e-6)continue
      const actual=new Vector3().fromBufferAttribute(rows[j],k).sub(center)
       .applyQuaternion(joints[j].joint.quaternion).add(center)
      const expected=base.sub(center).applyQuaternion(new Quaternion()
       .slerp(joints[j].joint.quaternion,j===0?0:.5)).add(center)
      assert.ok(actual.distanceTo(expected)<.00001,id+' junta '+j)
      matched++
     }
     assert.ok(matched>3)
    }
    bend(0)
    for(const [j,row] of rows.entries())assert.deepEqual(row.array,rest[j].array)
   }
  }
 })
 test(name+' mantém a junção do polegar fechada na flexão, no estalo e no retorno',()=>{
  const read=geometry(lod.path),pivots=manifest.digits[4].pivots
  const parts=new Map(['palm','thumb_0','thumb_1'].map(id=>[id,read(id,false,true)]))
  const rows=[...parts.values()].map(({geometry:g})=>{
   g.computeVertexNormals()
   return g.attributes.position
  })
  const keys=row=>Array.from({length:row.count},(_,i)=>
   new Vector3().fromBufferAttribute(row,i).toArray().map(x=>Math.round(x*1e5)).join(','))
  const fixed=new Map(keys(rows[0]).map((k,i)=>[k,i]))
  const joints=[{joint:new Group()},{joint:new Group()}]
  const seams=rows.slice(1).map(row=>keys(row).map((k,i)=>[i,fixed.get(k)]).filter(([,j])=>j!==undefined))
  const adjust=bindThumb(parts,pivots)
  for(const [curl,snap,stroke] of [[.4,0,0],[1,0,0],[0,1,0],[0,1,1],[0,0,0]]){
   const transform=new Matrix4()
   for(let j=0;j<2;j++){
    const {x,z}=articulation(4,j,curl,snap,stroke)
    joints[j].joint.rotation.set(x,0,z)
   }
   adjust(joints,1)
   for(let j=0;j<2;j++){
    const pivot=new Vector3(...pivots[j])
    transform.multiply(new Matrix4().makeTranslation(pivot))
     .multiply(new Matrix4().makeRotationFromQuaternion(joints[j].joint.quaternion))
     .multiply(new Matrix4().makeTranslation(pivot.negate()))
    assert.ok(seams[j].length>3)
    for(const [i,k] of seams[j]){
     const a=new Vector3().fromBufferAttribute(rows[j+1],i).applyMatrix4(transform)
     const b=new Vector3().fromBufferAttribute(rows[0],k)
     assert.ok(a.distanceTo(b)<.00004,'abertura na base do polegar')
    }
   }
  }
 })
 test(name+' mantém a face verde desobstruída no dorso e na vista inicial',()=>{
  const points=geometry(lod.path)
  const pieces=Object.keys(manifest.counts).map(id=>points(id,false,true))
  const gem=manifest.stones.find(s=>s.id==='time')
  const center=new Vector3(...gem.position),normal=new Vector3(...gem.normal).normalize()
  const orientation=new Quaternion().setFromUnitVectors(new Vector3(0,0,1),normal)
  // The reference shows the gem in profile beyond the thumb, not on the back plate.
  assert.ok(center.x>manifest.digits[4].pivots[0][0]+gem.radii[0])
  assert.ok(normal.x>normal.z&&normal.z>0)
  for(const yaw of [-1.12,-.45,0,.2]){
   const eye=new Vector3(0,0,4.12).applyQuaternion(new Quaternion()
    .setFromEuler(new Euler(.14,yaw,-.09)).invert()).add(new Vector3(0,.883,0))
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const face=new Vector3(.65*Math.cos(a),.65*Math.sin(a),Math.sqrt(1-.65**2))
     .multiply(new Vector3(...gem.radii)).applyQuaternion(orientation).add(center)
    const ray=new Raycaster(eye,face.clone().sub(eye).normalize(),0,face.distanceTo(eye))
    assert.equal(ray.intersectObjects(pieces).length,0,'metal cobre a gema em '+yaw)
   }
  }
 })
 test(name+' solta o arco e a placa inteira, com as duas pontas do V e a moldura inferior',()=>{
  const points=geometry(lod.path)
  const crest=points('crest',true),arch=points('arch',true)
  points('cuff',true)
  assert.ok(points('base',true).some(p=>p.y<.01))
  assert.ok(crest.some(p=>p.y<.125))
  for(const side of [-1,1]){
   assert.ok(crest.some(p=>p.y>.665&&(p.x+.01)*side>.036))
   assert.ok(arch.some(p=>p.y<.60&&(p.x+.01)*side>.12))
  }
  assert.ok(crest.every(p=>Math.abs(p.x+.01)>.012||p.y<.615))
  assert.ok(arch.every(p=>Math.abs(p.x+.01)>.035||p.y>.69))
 })
 test(name+' mantém as pontas separadas no repouso e próximas no estalo',()=>{
  const points=geometry(lod.path)
  const touch=distance(points,.5),release=distance(points,.72),rest=distance(points,snapTime.finish)
  console.log(name,{touch,release,rest})
  assert.ok(touch<.006&&release>.05&&rest>release)
  assert.ok(points('thumb_2').every(v=>v.y<1.46))
  assert.ok(points('little_2').every(v=>v.y<1.65))
 })
}
test('estalo sustenta o contato e retorna à pose original',()=>{
 for(const t of [.42,.5,.58]){
  assert.equal(snapPhases(t).weight,1)
  assert.equal(snapPhases(t).strike,0)
 }
 assert.equal(snapPhases(snapTime.impact).flash,1)
 assert.equal(snapPhases(snapTime.finish).weight,0)
})
