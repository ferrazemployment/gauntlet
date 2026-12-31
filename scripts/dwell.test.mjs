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
 const sample=(x,y=300,finger=1,step=50)=>{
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

test('só o indicador desacelera a órbita e captura a joia aos 500 ms',()=>{
 const {m,zone,sample,pass}=scene()
 for(const finger of [0,2,3,4]){
  pass(200,300,finger,15)
  assert.equal(m.orbitRate,1)
  assert.equal(m.held,undefined)
 }
 sample(200)
 assert.equal(m.aimedStone,zone)
 m.advance(.1)
 assert.ok(Math.abs(m.state.orbitTime-.04)<1e-8)
 pass(200,300,1,9)
 sample(200,300,1,49)
 assert.equal(m.held,undefined)
 assert.equal(sample(206,300,1,1).holding,true)
 assert.equal(m.held?.zone,zone)
 assert.equal(m.orbitRate,1)
 sample(420,300,2)
 assert.notEqual(m.held?.x,420)
})

test('a permanência reinicia ao mover o indicador ou perder o rastreamento',()=>{
 const {m,sample,pass,lose}=scene()
 pass(172,300,1,8)
 sample(225)
 pass(225,300,1,7)
 assert.equal(m.held,undefined)
 lose(65)
 assert.equal(m.orbitRate,1)
 pass(225,300,1,10)
 assert.equal(m.held,undefined)
 sample(225)
 assert.ok(m.held)
})

test('pausar no meio do trajeto conserva a joia e soquete e órbita exigem confirmação',()=>{
 const {m,zone,pass,lose}=scene()
 pass(200,300,1,11)
 pass(310,300,1,40)
 assert.equal(m.held?.zone,zone)
 lose(180)
 assert.equal(m.held?.zone,zone)
 pass(400,300,1,10)
 assert.ok(m.held)
 pass(400,300,1,1)
 assert.ok(m.seated.has(zone))
 assert.equal(m.held,undefined)

 pass(310,300,1,1)
 pass(200,300,1,45)
 pass(600,70,1,11)
 assert.ok(m.held)
 pass(600,70,1,1)
 assert.equal(m.held,undefined)
 assert.equal(m.seated.has(zone),false)
})

test('perda prolongada cancela o arraste e restaura a joia ao estado anterior',()=>{
 const {m,zone,pass,lose}=scene()
 m.seated.add(zone)
 pass(200,300,1,11)
 assert.ok(m.held)
 lose(400)
 assert.equal(m.held,undefined)
 assert.ok(m.seated.has(zone))
})

test('o mouse conserva prioridade enquanto o dedo mira',()=>{
 const {m,pass}=scene()
 m.pointerActive=true
 pass(200,300,1,45)
 assert.equal(m.held,undefined)
 assert.equal(m.orbitRate,1)
})

test('reinicia apenas após 500 ms no alvo e exige afastar o indicador para novo reinício',()=>{
 const m=new Machine('still',32),filter=new FingertipFilter(),dwell=new DwellControls(),hand=mockHand(0)
 let now=0
 const frame=(inside,step=50)=>{
  now+=step
  hand.points[8]={x:inside?.5:.2,y:.1,z:0}
  filter.sample(hand,now)
  return dwell.update(m,filter,now,800,600,()=>undefined,()=>false,()=>false,false,
   (x,y)=>x>380&&x<420&&y<100)
 }
 frame(false)
 for(let i=0;i<10;i++)assert.equal(frame(true).restart,undefined)
 assert.equal(frame(true).restart,true)
 for(let i=0;i<20;i++)assert.equal(frame(true).restart,undefined)
 frame(false)
 for(let i=0;i<10;i++)frame(true)
 assert.equal(frame(true).restart,true)
})

test('a joia não retorna se a órbita passar pelo indicador logo depois da captura',()=>{
 const m=new Machine('still',32),filter=new FingertipFilter(),dwell=new DwellControls(),hand=mockHand(0)
 let at=0,x=200
 const update=()=>{
  at+=50
  hand.points[8]={x:1-x/800,y:.5,z:0}
  filter.sample(hand,at)
  return dwell.update(m,filter,at,800,600,()=>({zone:'stone:power',distance:0}),
   ()=>false,(px)=>Math.abs(px-200)<35)
 }
 for(let i=0;i<11;i++)update()
 assert.equal(m.held?.zone,'stone:power')
 for(let i=0;i<20;i++)update()
 assert.equal(m.held?.zone,'stone:power')
 x=300;update()
 x=200
 for(let i=0;i<11;i++)update()
 assert.equal(m.held,undefined)
})


test('a joia presa reduz tremor e acompanha movimentos deliberados',()=>{
 const {m,sample,pass}=scene()
 pass(200,300,1,11)
 const positions=[]
 for(let i=0;i<40;i++){
  sample(200+(i%2?8:-8),300)
  positions.push(m.held.x)
 }
 const variation=Math.max(...positions)-Math.min(...positions)
 assert.ok(variation<8,'variação observada: '+variation)
 for(let i=0;i<5;i++)sample(400)
 assert.ok(m.held.x>390)
})

test('aproximar a joia da poeira desacelera a órbita e afastar restaura a velocidade',()=>{
 const {m,sample,pass}=scene()
 pass(200,300,1,11)
 assert.ok(m.held)
 pass(350,300,1,8)
 assert.equal(m.orbitRate,1)
 pass(600,70,1,3)
 assert.equal(m.orbitRate,.4)
 assert.equal(m.aimedStone,'stone:power')
 sample(400,500,1)
 assert.equal(m.orbitRate,1)
 assert.equal(m.aimedStone,undefined)
})
