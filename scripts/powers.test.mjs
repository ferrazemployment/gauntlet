import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Machine} from '../src/interaction/stateMachine.ts'
import {powerAt,powers,powerDuration} from '../src/scene/stones/powers.ts'

test('cada joia carrega, ativa, dissipa e libera o giro',()=>{
 for(const [index,id] of powers.entries()){
  const m=new Machine('slow-spin',32)
  const zone='stone:'+id
  m.click(zone)
  m.advance(.3)
  assert.equal(m.state.focus,zone)
  assert.equal(powerAt(zone,0).level,0)
  assert.equal(powerAt(zone,.2).phase,'charging')
  assert.equal(powerAt(zone,1).index,index)
  assert.equal(powerAt(zone,1).level,1)
  assert.equal(powerAt(zone,3).phase,'fading')
  assert.equal(powerAt(zone,powerDuration),null)
  m.advance(powerDuration+.01)
  assert.equal(m.state.focus,'')
 }
})
test('Tempo inverte a órbita com a mesma fase final em quadros grandes e pequenos',()=>{
 const run=n=>{
  const m=new Machine('still',32)
  m.command('stone:time')
  for(let i=0;i<n;i++)m.advance(4/n)
  return m.state
 }
 const slow=run(1),fast=run(240)
 assert.ok(Math.abs(slow.orbitTime-fast.orbitTime)<1e-9)
 assert.ok(slow.orbitTime<0)
 assert.equal(slow.time,4)
 assert.equal(slow.focus,'')
})
test('troca de poder, arraste, montagem e reset interrompem o efeito',()=>{
 const m=new Machine('still',32)
 m.command('stone:time')
 m.advance(1)
 m.command('stone:soul')
 const start=m.state.orbitTime
 m.advance(.6)
 assert.equal(m.state.focus,'stone:soul')
 assert.equal(m.state.orbitTime,start+.6)
 m.drag(1,0)
 assert.equal(m.state.focus,'')
 m.release()
 m.command('stone:mind')
 m.command('assembly')
 assert.equal(m.state.focus,'')
 m.command('reset')
 assert.equal(m.state.orbitTime,0)
 assert.equal(m.state.focus,'')
})

test('toque e clique ativam as seis joias sem alterar os encaixes nas três versões',async t=>{
 const {bind}=await import('../src/interaction/controls.ts')
 globalThis.window=new EventTarget()
 t.after(()=>{delete globalThis.window})
 for(const target of ['mobile','web-desktop','tauri-avatar']){
  const m=new Machine('still',32),canvas=new EventTarget()
  canvas.style={}
  canvas.setPointerCapture=()=>{}
  let zone
  const unbind=bind(canvas,m,()=>zone,undefined,target==='tauri-avatar',undefined,
   target==='mobile'?undefined:()=>true)
  for(const seated of [false,true]){
   for(const id of powers){
    zone='stone:'+id
    if(seated)m.seated.add(zone)
    for(const type of ['pointerdown','pointerup']){
     canvas.dispatchEvent(Object.assign(new Event(type),{
      button:0,pointerId:1,pointerType:target==='mobile'?'touch':'mouse',
      screenX:150,screenY:200,clientX:150,clientY:200
     }))
     assert.equal(m.held,undefined)
     assert.equal(m.state.dragging,false)
     assert.equal(m.seated.has(zone),seated)
    }
    m.advance(.3)
    assert.equal(m.state.focus,zone)
    assert.equal(m.pressedStone,undefined)
   }
  }
  unbind()
 }
})
