import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Machine} from '../src/interaction/stateMachine.ts'
import {DwellControls} from '../src/interaction/dwellControls.ts'
import {FingertipFilter} from '../src/tracking/fingertips.ts'
import {mockHand} from '../src/tracking/mock.ts'

function scene(){
 const m=new Machine('still',32),filter=new FingertipFilter(),dwell=new DwellControls()
 const hand=mockHand(0),zone='stone:power'
 const pick=(x,y)=>Math.abs(x-200)<33&&Math.abs(y-300)<33?{zone,distance:Math.hypot(x-200,y-300)}:undefined
 const socket=(x,y)=>Math.abs(x-400)<24&&Math.abs(y-300)<24
 const orbit=(x,y)=>Math.abs(x-600)<48&&Math.abs(y-70)<20
 let now=0
 const sample=(x,y=300,finger=2,step=50)=>{
  now+=step
  for(const [i,index] of [4,8,12,16,20].entries()){
   hand.points[index]={x:i===finger?1-x/800:.96,y:i===finger?y/600:.92,z:0}
  }
  filter.sample(hand,now)
  return dwell.update(m,filter,now,800,600,pick,socket,orbit)
 }
 const pass=(x,y,finger,n)=>{for(let i=0;i<n;i++)sample(x,y,finger)}
 const lose=(step)=>{
  now+=step
  filter.sample(undefined,now)
  return dwell.update(m,filter,now,800,600,pick,socket,orbit)
 }
 return {m,zone,sample,pass,lose}
}

test('qualquer ponta desacelera a órbita em 60% e captura somente após 1,5 s',()=>{
 for(let finger=0;finger<5;finger++){
  const {m,zone,sample,pass}=scene()
  sample(200,300,finger)
  assert.equal(m.aimedStone,zone)
  m.advance(.1)
  assert.ok(Math.abs(m.state.orbitTime-.04)<1e-8)
  pass(200,300,finger,29)
  assert.equal(m.held,undefined)
  assert.equal(sample(206,300,finger).holding,true)
  assert.equal(m.held?.zone,zone)
  assert.equal(m.held?.input,'dwell')
  assert.equal(m.orbitRate,1)
  sample(420,300,(finger+1)%5)
  assert.notEqual(m.held?.x,420)
 }
})

test('a permanência reinicia ao mover o dedo, trocar de dedo ou perder o rastreamento',()=>{
 const {m,sample,pass,lose}=scene()
 pass(172,300,0,24)
 sample(225,300,0)
 pass(225,300,0,13)
 sample(225,300,1)
 pass(225,300,1,25)
 lose(65)
 assert.equal(m.orbitRate,1)
 pass(225,300,1,20)
 assert.equal(m.held,undefined)
 pass(225,300,1,11)
 assert.ok(m.held)
})

test('pausar no meio do trajeto conserva a joia e soquete e órbita exigem confirmação',()=>{
 const {m,zone,pass,lose}=scene()
 pass(200,300,2,31)
 pass(310,300,2,40)
 assert.equal(m.held?.zone,zone)
 lose(180)
 assert.equal(m.held?.zone,zone)
 pass(400,300,2,30)
 assert.ok(m.held)
 pass(400,300,2,1)
 assert.ok(m.seated.has(zone))
 assert.equal(m.held,undefined)

 pass(310,300,2,1)
 pass(200,300,2,45)
 pass(600,70,2,30)
 assert.ok(m.held)
 pass(600,70,2,1)
 assert.equal(m.held,undefined)
 assert.equal(m.seated.has(zone),false)
})

test('perda prolongada cancela o arraste e restaura a joia ao estado anterior',()=>{
 const {m,zone,pass,lose}=scene()
 m.seated.add(zone)
 pass(200,300,4,31)
 assert.ok(m.held)
 lose(400)
 assert.equal(m.held,undefined)
 assert.ok(m.seated.has(zone))
})

test('o mouse conserva prioridade enquanto o dedo mira',()=>{
 const {m,pass}=scene()
 m.pointerActive=true
 pass(200,300,0,45)
 assert.equal(m.held,undefined)
 assert.equal(m.orbitRate,1)
})
