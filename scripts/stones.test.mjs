import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Euler,Vector3} from 'three'
import {Machine} from '../src/interaction/stateMachine.ts'
import {bind} from '../src/interaction/controls.ts'
import {isNear,orbit,socketAngles} from '../src/scene/stones/orbit.ts'

const {stones}=JSON.parse(readFileSync('src/scene/manifest.json'))

test('cada normal aponta para a câmera, inclusive no polegar',()=>{
 for(const s of stones){
  const {pitch,yaw}=socketAngles(s.normal)
  const n=new Vector3(...s.normal).normalize().applyEuler(new Euler(pitch,yaw,0))
  assert.ok(n.distanceTo(new Vector3(0,0,1))<1e-6)
 }
 assert.ok(isNear(198,301,198,300,9))
 assert.ok(!isNear(156,300,198,300,9))
})

test('as seis órbitas mudam de plano, passam à frente e atrás e respeitam os limites',()=>{
 for(let i=0;i<6;i++){
  let min=0,max=0,prev=orbit(i,0)
  for(let step=1;step<=3600;step++){
   const p=orbit(i,step*.05)
   assert.ok(Math.abs(Math.hypot(p.x,p.y,p.z)-1)<1e-6)
   assert.ok(Math.hypot(p.x-prev.x,p.y-prev.y)<.03)
   min=Math.min(min,p.z);max=Math.max(max,p.z);prev=p
  }
  assert.ok(min<-.4&&max>.4)
  const period=[36,42,39,45,43,38][i]
  const a=orbit(i,0),b=orbit(i,period)
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>.25)
 }
})

test('segurar interrompe o giro e a montagem, encaixar é reversível e R solta todas',()=>{
 const m=new Machine('slow-spin',6)
 const yaw=m.state.yaw
 for(const {id} of stones){
  const zone='stone:'+id
  assert.ok(m.hold(zone,330,110))
  m.advance(8)
  m.command('assembly')
  assert.equal(m.assembly,'locked')
  assert.equal(m.state.yaw,yaw)
  m.moveStone(198,300)
  m.drop(true)
  assert.ok(m.seated.has(zone))
 }
 assert.equal(m.seated.size,6)
 m.advance(6.5)
 assert.equal(m.assembly,'disassembling')
 assert.equal(m.hold('stone:power',200,200),false)
 m.advance(4.7)
 assert.equal(m.seated.size,6)
 m.hold('stone:power',200,200)
 m.moveStone(30,30);m.drop(false,true)
 assert.equal(m.seated.size,6)
 m.hold('stone:power',200,200)
 m.moveStone(30,30);m.drop(false)
 assert.equal(m.seated.size,5)
 m.command('reset')
 assert.equal(m.seated.size,0)
})

test('clique simples mantém foco, arraste encaixa e perda de captura restaura o estado',t=>{
 const m=new Machine('still',32),canvas=new EventTarget()
 globalThis.window=new EventTarget()
 canvas.style={};canvas.setPointerCapture=()=>{}
 const unbind=bind(canvas,m,()=> 'stone:power',()=>assert.fail('moveu a janela'),true,undefined,
  (x,y)=>isNear(x,y,200,300,12))
 t.after(()=>{unbind();delete globalThis.window})
 const evt=(type,x,y)=>canvas.dispatchEvent(Object.assign(new Event(type),{
  clientX:x,clientY:y,screenX:x,screenY:y,button:0,pointerId:11
 }))
 evt('pointerdown',350,90);evt('pointerup',350,90)
 m.advance(.3)
 assert.equal(m.state.focus,'stone:power')
 evt('pointerdown',350,90);evt('pointermove',200,300);evt('pointerup',200,300)
 assert.equal(m.seated.size,1)
 for(const end of ['lostpointercapture','pointercancel','blur']){
  evt('pointerdown',200,300);evt('pointermove',30,30)
  if(end==='blur')window.dispatchEvent(new Event('blur'))
  else evt(end,30,30)
  assert.ok(!m.held&&!m.state.dragging)
  assert.equal(m.seated.size,1)
 }
 evt('pointerdown',200,300);evt('pointermove',20,30);evt('pointerup',20,30)
 assert.equal(m.seated.size,0)
})
