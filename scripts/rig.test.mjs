import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3,Euler} from 'three'
import {articulation,snapPhases,snapTime} from '../src/scene/rig/poses.ts'

const manifest=JSON.parse(readFileSync('src/scene/manifest.json'))
function geometry(path){
 const data=readFileSync('public'+path)
 const length=data.readUInt32LE(12)
 const doc=JSON.parse(data.subarray(20,20+length))
 return (id,checkShell=false)=>{
  const primitive=doc.meshes.find(mesh=>mesh.name===id).primitives[0]
  const a=doc.accessors[primitive.attributes.POSITION]
  const view=doc.bufferViews[a.bufferView]
  const offset=data.byteOffset+28+length+(view.byteOffset??0)+(a.byteOffset??0)
  const points=new Float32Array(data.buffer,offset,a.count*3)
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
