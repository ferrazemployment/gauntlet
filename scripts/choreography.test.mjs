import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Machine} from '../src/interaction/stateMachine.ts'
import {gripProgress,mechanism,waveFlex} from '../src/scene/animations/choreography.ts'
import {duration} from '../src/scene/animations/autoAssembly.ts'

test('o polegar fecha por último e libera o indicador na abertura',()=>{
 assert.ok(gripProgress(.22,3,2,true)>0)
 assert.equal(gripProgress(.22,4,2,true),0)
 assert.ok(gripProgress(.09,4,0,false)>0)
 assert.equal(gripProgress(.09,3,0,false),0)
 for(const closing of [true,false])for(let i=0;i<5;i++)for(let j=0;j<3;j++){
  assert.equal(gripProgress(0,i,j,closing),0)
  assert.equal(gripProgress(.72,i,j,closing),1)
 }
})

test('a onda preserva o setor de partida durante um giro',()=>{
 const signatures=new Set()
 const m=new Machine('still',32)
 for(const [yaw,pitch] of [[0,0],[Math.PI,0],[1.6,0],[-1.6,0],[0,1.4],[0,-1.4]]){
  Object.assign(m.state,{yaw,pitch})
  m.command('wave')
  const view=m.angleSector
  m.drag(.9,-.7)
  assert.equal(m.state.view,view)
  const times=[.16,.32,.48,.64]
  signatures.add(JSON.stringify(times.map(t=>Array.from({length:5},(_,i)=>waveFlex(t,view,i,0,1)))))
  for(let i=0;i<5;i++)assert.equal(waveFlex(1.4,view,i,2,1),0)
 }
 assert.equal(signatures.size,6)
})

test('travas giram antes da saída, e todas as peças voltam ao encaixe',()=>{
 for(const layer of [1,2,3,4,5]){
  const t=layer*.15+.1
  const {distance,twist}=mechanism(t,layer)
  assert.ok(twist>distance&&distance>0)
  assert.equal(mechanism(duration/2,layer).distance,1)
  for(let step=0;step<46;step++){
   const t=step/10
   const outward=mechanism(t,layer)
   const inward=mechanism(duration-t,layer)
   assert.ok(Math.abs(outward.distance-inward.distance)<1e-10)
  }
  assert.deepEqual(mechanism(duration,layer),{distance:0,arc:0,twist:0})
 }
})

test('a inércia preserva direção, respeita o repouso e para ao tocar',()=>{
 function afterDrag(distance,rest,frames,wait=0){
  const m=new Machine(rest,32)
  m.drag(distance,0)
  m.advance(wait)
  m.release()
  const start=m.state.yaw
  for(let i=0;i<frames;i++)m.advance(.5/frames)
  return m.state.yaw-start
 }
 const turn=afterDrag(1,'slow-spin',30)
 assert.ok(turn>.1&&turn<.33)
 assert.ok(Math.abs(afterDrag(-1,'slow-spin',2)+turn)<1e-10)
 assert.equal(afterDrag(1,'still',30),0)
 assert.equal(afterDrag(1,'slow-spin',30,.15),0)
 const m=new Machine('slow-spin',32)
 m.drag(-1,0);m.release();m.click('palm')
 const yaw=m.state.yaw
 m.advance(.4)
 assert.equal(m.state.yaw,yaw)
})
