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
 return id=>{
  const primitive=doc.meshes.find(mesh=>mesh.name===id).primitives[0]
  const a=doc.accessors[primitive.attributes.POSITION]
  const view=doc.bufferViews[a.bufferView]
  const offset=data.byteOffset+28+length+(view.byteOffset??0)+(a.byteOffset??0)
  const points=new Float32Array(data.buffer,offset,a.count*3)
  return Array.from({length:a.count},(_,i)=>new Vector3().fromArray(points,i*3))
 }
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
