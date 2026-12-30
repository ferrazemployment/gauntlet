import {test} from 'node:test'
import assert from 'node:assert/strict'
import {avatarHitTest} from '../src/app/avatarHitTest.ts'
import {bind} from '../src/interaction/controls.ts'
import {Machine} from '../src/interaction/stateMachine.ts'

function setup(t,native=true){
 const positions=[],canvas=new EventTarget()
 canvas.style={}
 canvas.setPointerCapture=()=>{}
 globalThis.window=Object.assign(new EventTarget(),{
  setTimeout, __TAURI__:native?{core:{invoke:async (cmd,args)=>{
    if(cmd==='move_avatar')positions.push(args)
    return null
  }}}:undefined
 })
 const ray=(x,y)=>x<10?'void':y>180?'cuff':'back'
 const avatar=avatarHitTest(canvas,ray)
 const m=new Machine('still',32)
 const unbind=bind(canvas,m,ray,avatar.move)
 t.after(()=>{unbind();avatar.dispose();delete globalThis.window})
 const send=(type,x,y,shiftKey=false,screenX=x+500,screenY=y+300)=>{
  canvas.dispatchEvent(Object.assign(new Event('pointer'+type,{cancelable:true}),{
   clientX:x,clientY:y,screenX,screenY,shiftKey,button:0,pointerId:1
  }))
 }
 return {m,positions,send}
}
for(const [name,y,shift] of [['Shift sobre o dorso',100,true],['Punho sem modificador',210,false]]){
 test(name+' move a janela sem girar nem disparar clique',async t=>{
  const {m,positions,send}=setup(t)
  const yaw=m.state.yaw
  send('down',120,y,shift)
  send('move',140,y+25,shift)
  // The pointer stays on the same local pixel as the window follows it.
  send('move',120,y,shift,680,350+y)
  send('up',120,y,false,710,400+y)
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(positions,[{x:520,y:325},{x:590,y:400}])
  assert.equal(m.state.yaw,yaw);assert.equal(m.state.dragging,false)
  assert.equal(m.pending,undefined)
 })
}
test('toque curto no punho preserva a montagem',t=>{
 const {m,positions,send}=setup(t)
 send('down',110,210);send('up',112,209);m.advance(.31)
 assert.equal(m.assembly,'disassembling');assert.deepEqual(positions,[])
})
test('vazio, cancelamento e perda de foco não deixam o arrasto preso',t=>{
 const {m,positions,send}=setup(t)
 send('down',0,60,true);send('move',110,60);send('up',140,60)
 send('down',110,210);send('cancel',110,210);send('move',175,210)
 send('down',110,210);window.dispatchEvent(new Event('blur'));send('move',175,210)
 assert.deepEqual(positions,[]);assert.equal(m.state.dragging,false)
})
for(const native of [false,true]){
 test(native?'arrastar pelo dorso gira a peça':'prévia sem Tauri mantém rotação pela base',t=>{
  const {m,positions,send}=setup(t,native)
  const y=native?100:210, yaw=m.state.yaw
  send('down',110,y);send('move',140,y);send('up',140,y)
  assert.notEqual(m.state.yaw,yaw);assert.deepEqual(positions,[])
 })
}

test('uma peça antes interna pode definir o zoom após a deformação',async()=>{
 const T=await import('three')
 const {fitAvatar}=await import('../src/scene/fitAvatar.ts')
 const camera=new T.PerspectiveCamera(31,1,.1,20)
 camera.position.z=4.12
 const root=new T.Group(),inner=new T.Mesh(new T.BoxGeometry(.1,.1,.1))
 root.add(new T.Mesh(new T.BoxGeometry(1,1,1)),inner)
 const fit=fitAvatar(root,camera)
 fit(.016,4)
 const initial=camera.zoom
 const position=inner.geometry.attributes.position
 position.setY(0,1.5)
 position.needsUpdate=true
 fit(.016,4)
 assert.ok(camera.zoom<initial)
 assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(position,0).project(camera).y-.93)<1e-10)
})

test('enquadramento preserva todos os cantos das peças mesmo em rotações e escalas extremas',async()=>{
 const T=await import('three')
 const {fitAvatar}=await import('../src/scene/fitAvatar.ts')
 const camera=new T.PerspectiveCamera(31,260/320,.1,20)
 camera.position.z=4.12
 const root=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(.85,1.8,.62))
 mesh.position.set(.15,.08,.1);root.add(mesh)
 const fit=fitAvatar(root,camera)
 for(const zoom of [.68,1,1.7]){
  root.scale.setScalar(zoom)
  for(let step=0;step<72;step++){
   root.rotation.set(Math.sin(step*.4)*1.54,step*Math.PI/36,-.09)
   fit(.016)
   for(const x of [-.425,.425])for(const y of [-.9,.9])for(const z of [-.31,.31]){
    const v=new T.Vector3(x,y,z).applyMatrix4(mesh.matrixWorld).project(camera)
    assert.ok(Math.abs(v.x)<.931&&Math.abs(v.y)<.931)
   }
  }
 }
})
