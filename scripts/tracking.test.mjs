import {test} from 'node:test'
import assert from 'node:assert/strict'
import {HandFilter,normalize,wrap} from '../src/tracking/filter.ts'
import {handShape,rockOutline,victoryOutline} from './fixtures/handShapes.mjs'
import {poseCurl,articulation} from '../src/scene/rig/poses.ts'
import {mockHand} from '../src/tracking/mock.ts'
import {capture,cameraError} from '../src/tracking/camera.ts'
import {HandControls} from '../src/interaction/handControls.ts'
import {Machine} from '../src/interaction/stateMachine.ts'
import {bind} from '../src/interaction/controls.ts'
import {selectHandRoles,PinchFilter,pinchLossMs} from '../src/tracking/pinch.ts'
import {PinchControls} from '../src/interaction/pinchControls.ts'
import {Gestures} from '../src/tracking/gestures.ts'

test('giro em ambos os sentidos separa inclinações, face e profundidade',()=>{
 for(const ms of [0,6500,8100]){
  const reference=normalize(mockHand(ms,0),4/3)
  for(const angle of [0,.45,Math.PI/2,-Math.PI/2,Math.PI,-2.6]){
   const hand=mockHand(ms,angle)
   for(const sample of [hand,{...hand,world:[]}]){
    const pose=normalize(sample,4/3)
    assert.ok(Math.abs(wrap(pose.yaw-angle))<1e-6)
    assert.ok(Math.abs(pose.tilt-reference.tilt)<1e-6)
    assert.ok(Math.abs(pose.roll-reference.roll)<1e-6)
    assert.equal(pose.grip,reference.grip)
   }
  }
 }
})
test('giro espelhado e calibração preservam a face e a meia-volta',()=>{
 const f=new HandFilter()
 f.config.smoothing=0
 f.config.sensitivity=.25
 const left=angle=>{
  const h=mockHand(0,angle)
  h.side='Left'
  for(const p of h.world)p.x=-p.x
  for(const p of h.points)p.x=1-p.x
  return h
 }
 f.sample(left(.12),0)
 assert.ok(Math.abs(f.target.yaw+.12)<1e-6)
 f.calibrate()
 assert.ok(Math.abs(f.target.yaw)<1e-6)
 f.sample({...left(.12+Math.PI/2),side:'Right'},50)
 assert.ok(Math.abs(f.target.yaw+Math.PI/2)<1e-6)
 f.sample(left(.12+Math.PI),100)
 assert.ok(Math.abs(Math.abs(f.target.yaw)-Math.PI)<1e-6)
 f.sample(mockHand(0,0),1500)
 assert.ok(Math.abs(f.target.yaw)<1e-6)
})
test('a palma cruza 180° pelo caminho curto e tolera uma leitura sem largura',()=>{
 const f=new HandFilter()
 f.sample(mockHand(0,Math.PI-.04),0)
 f.sample(mockHand(0,-Math.PI+.04),50)
 assert.ok(Math.abs(f.target.yaw)>3.1)
 const yaw=f.target.yaw,hand=mockHand(0)
 for(const i of [5,13,17])hand.world[i]={...hand.world[9]}
 f.sample(hand,100)
 assert.equal(f.target.yaw,yaw)
 assert.ok(f.present)
})
test('a cena acompanha o giro, segura o perfil na perda breve e cede ao arraste',()=>{
 const {a,m,tick}=setup()
 tick(6500,12)
 assert.equal(m.angleSector,'Polegar')
 assert.ok(Math.abs(m.viewYaw+Math.PI/2)<.04)
 const profile=m.viewYaw
 tick(9500,9)
 assert.ok(Math.abs(m.viewYaw-profile)<.04)
 tick(7500,15)
 assert.equal(m.angleSector,'Dorso')
 const palm=m.viewYaw
 m.drag(.15,0)
 tick(0)
 assert.ok(Math.abs(m.viewYaw-palm-.15)<1e-6)
 assert.equal(m.state.handYaw,0)
 m.release()
 tick(0,50)
 assert.equal(m.angleSector,'Palma')
 a.source=undefined
 tick(0,35)
 assert.equal(m.state.handYaw,0)
 assert.equal(a.moving,false)
})

test('simulação aciona uma onda, um estalo e o punho sem controlar falanges',()=>{
 for(const interval of [33,49,50,70,100]){
  const a=new HandControls(),m=new Machine('slow-spin',32)
  const f=a.source=new HandFilter()
  const actions=[]
  for(let ms=0;ms<9000;ms+=interval){
   const before=m.state.motion
   f.sample(mockHand(ms),ms)
   a.update(m,ms,interval/1000)
   m.advance(interval/1000,a.active)
   if(m.state.motion!==before)actions.push(m.state.motion.action)
   assert.equal('fingers' in f.target,false)
  }
  assert.deepEqual(actions,['wave','snap','close'])
 }
})

test('onda exige mão aberta e duas inversões e respeita a pausa entre gestos',()=>{
 const series=(xs,step,grip='aberta')=>{
  const detector=new Gestures()
  return xs.map((x,i)=>detector.sample({grip,x,span:.2,gap:1,reach:2},i*step)).filter(Boolean)
 }
 const wave=[.5,.66,.34,.67]
 assert.deepEqual(series(wave,100),['wave'])
 assert.deepEqual(series([...wave,...wave],100),['wave'])
 assert.deepEqual(series(wave,100,'fechada'),[])
 assert.deepEqual(series(wave,620),[])
 assert.deepEqual(series([.3,.45,.6,.7,.62,.46,.3],100),[])
 assert.deepEqual(series([.5,.51,.48,.52,.47,.5],100),[])
})

test('estalo exige contato confirmado e soltura rápida em direção à palma',()=>{
 const contact={grip:'parcial',gap:.12,reach:1.22,span:.2,x:.5}
 const release={...contact,gap:.7,reach:.58}
 for(const kind of ['rápido','lento','invertido','perda','isolado']){
  const detector=new Gestures()
  if(kind!=='isolado')detector.sample(contact,0)
  detector.sample(contact,50)
  if(kind==='perda')detector.reset()
  const result=detector.sample(kind==='invertido'?{...release,reach:1.8}:release,kind==='lento'?400:120)
  assert.equal(result,kind==='rápido'?'snap':undefined)
 }
})

test('uma tecla interrompe a detecção, sem disparar o gesto atrasado',()=>{
 const {a,m,tick}=setup()
 tick(4500,4)
 m.command('wave')
 tick(4700,2)
 assert.equal(m.state.motion.action,'wave')
 assert.equal(a.gesture,undefined)
 tick(4700,32)
 assert.equal(m.state.motion.action,'wave')
 tick(4500,3)
 tick(4700)
 assert.equal(m.state.motion.action,'snap')
 tick(8100,18)
 assert.equal(m.state.motion.action,'snap')
 tick(8100,15)
 assert.equal(m.state.closed,true)
})

test('21 pontos, centro, inclinação e rotação nos dois espaços',()=>{
 const hand=mockHand(6500)
 assert.equal(hand.points.length,21)
 assert.equal(hand.world.length,21)
 const pose=normalize(hand,4/3)
 const fallback=normalize({...hand,world:[]},4/3)
 assert.ok(Math.abs(pose.tilt-fallback.tilt)<1e-6)
 assert.ok(pose.tilt<-.5&&pose.roll<-.5)
 assert.ok(Math.abs(normalize(mockHand(0),4/3).x-.5)<1e-6)
 assert.ok(Math.abs(wrap(Math.PI*2-.02)+.02)<1e-5)
 assert.equal(normalize({...hand,points:[]},1),undefined)
 hand.points[1].z=NaN
 assert.equal(normalize(hand,1),undefined)
})
test('ciclo simulado reproduzível inclui abertura parcial, perda e recuperação',()=>{
 assert.deepEqual(mockHand(1500),mockHand(13500))
 assert.deepEqual([0,7300,8100,9300,11400].map(t=>{
  const hand=mockHand(t)
  return hand&&normalize(hand,4/3).grip
 }),['aberta','parcial','fechada',undefined,'aberta'])
 assert.ok(normalize(mockHand(1500),4/3).x>.7)
 assert.ok(normalize(mockHand(3500),4/3).y>.7)
})
test('EMA, zona morta, sensibilidade e calibração',()=>{
 const f=new HandFilter()
 f.config.smoothing=.5
 f.sample(mockHand(0),0)
 f.sample(mockHand(200),50)
 assert.equal(f.target.x,0)
 const raw=normalize(mockHand(1500),4/3)
 f.sample(mockHand(1500),100)
 assert.ok(Math.abs(f.target.x-(.5-raw.x)/2)<1e-7)
 const x=f.target.x
 f.config.sensitivity=2
 assert.equal(f.target.x,2*x)
 f.calibrate()
 assert.equal(f.target.x,0)
})
test('a palma responde igual em 100 ms com leituras regulares, irregulares ou um quadro perdido',()=>{
 const move=times=>{
  const f=new HandFilter()
  f.sample(mockHand(0),0)
  // A fixed displacement makes the filter response independent of the path.
  for(const at of times)f.sample(mockHand(1500),at)
  return f.target.x
 }
 const reference=move([50,100])
 assert.ok(reference<-.18)
 for(const times of [[100],[33,100],[25,50,75,100]]){
  assert.ok(Math.abs(reference-move(times))<1e-8)
 }
})
test('o filtro trata a reentrada como nova pose e mantém a confirmação do punho',()=>{
 const f=new HandFilter()
 f.sample(mockHand(0),0)
 f.sample(mockHand(8100),50)
 f.sample(mockHand(8100),100)
 f.sample(mockHand(8100),380)
 assert.equal(f.target.grip,'parcial')
 f.sample(mockHand(8100),460)
 f.sample(mockHand(8100),530)
 assert.equal(f.target.grip,'fechada')
})
function setup(){
 const a=new HandControls(),m=new Machine('slow-spin',32)
 const f=a.source=new HandFilter()
 let now=0
 const tick=(t,n=1)=>{
  for(let i=0;i<n;i++){
   now+=50
   if(a.source)f.sample(mockHand(t),now)
   a.update(m,now,.05)
   m.advance(.05,a.active)
  }
 }
 tick(0,4)
 return {a,m,f,tick}
}
test('três amostras estáveis e nenhum redisparo enquanto o punho não mudar',()=>{
 const {m,tick}=setup()
 tick(8100,2);tick(0)
 assert.equal(m.state.closed,false)
 tick(8100,3)
 assert.equal(m.state.closed,true)
 const start=m.state.gripStart
 tick(8100,12);tick(7200,4);tick(8100,4)
 assert.equal(m.state.gripStart,start)
 tick(0,3)
 assert.equal(m.state.motion.action,'open')
})
test('perda breve conserva a pose, perda longa e desligamento devolvem a vista',()=>{
 const {a,m,f,tick}=setup()
 tick(1500,10)
 assert.ok(a.x<-.19)
 tick(9500,3)
 assert.equal(a.active,true)
 assert.equal(f.present,false)
 tick(9500,3)
 assert.equal(a.active,false)
 assert.equal(f.losses,1)
 tick(8100,5)
 assert.equal(a.active,true)
 assert.equal(m.state.closed,true)
 a.source=undefined
 tick(0,30)
 assert.equal(a.moving,false)
 assert.equal(m.state.closed,false)
 assert.equal(a.x,0)
})
test('mouse, zoom e teclado prevalecem sobre a pose e não mudam o modo de repouso',t=>{
 const {a,m,tick}=setup()
 globalThis.window=new EventTarget()
 globalThis.document={querySelector:()=>null}
 const canvas=Object.assign(new EventTarget(),{style:{},setPointerCapture(){}})
 const unbind=bind(canvas,m,()=> 'back')
 t.after(()=>{unbind();delete globalThis.window;delete globalThis.document})
 const pointer=(type,x)=>canvas.dispatchEvent(Object.assign(new Event('pointer'+type),{
  button:0,pointerId:1,clientX:x,clientY:10,screenX:x,screenY:10
 }))
 pointer('down',10);pointer('move',30)
 tick(8100,6)
 assert.ok(!a.active&&!m.state.closed&&m.state.dragging)
 pointer('up',30)
 for(const [key,action] of [['v','wave'],['f','fist'],['F','fist'],['e','snap']]){
  window.dispatchEvent(Object.assign(new Event('keydown'),{key}))
  tick(8100)
  assert.equal(m.state.motion.action,action)
  assert.equal(a.active,false)
 }
 tick(8100,20)
 assert.equal(m.state.motion.action,'snap')
 tick(8100,15)
 assert.equal(m.state.closed,true)
 canvas.dispatchEvent(Object.assign(new Event('wheel'),{deltaY:-100}))
 tick(0,5)
 assert.ok(!a.active&&m.state.zoom>1)
 assert.equal(m.state.rest,'slow-spin')
})
test('joia pressionada, órbita, poder, montagem e contagem de cliques',()=>{
 const {a,m,tick}=setup()
 const yaw=m.state.yaw
 tick(0,680)
 assert.equal(m.state.yaw,yaw)
 assert.equal(m.assembly,'locked')
 assert.ok(m.state.orbitTime>32)
 m.pressStone('stone:time')
 tick(8100,5)
 assert.equal(a.active,false)
 m.pressedStone=undefined
 m.command('stone:time')
 tick(8100,40)
 assert.equal(m.state.focus,'stone:time')
 assert.equal(m.state.closed,false)
 m.command('assembly')
 tick(8100,30)
 assert.equal(m.assembly,'disassembling')
 tick(0,68)
 m.click('back');m.click('back')
 tick(0,10)
 assert.equal(m.state.motion.action,'fist')
 assert.equal(m.state.closed,true)
})
function fakeCamera(t){
 let options,stopped=0,played=0
 const track=Object.assign(new EventTarget(),{stop(){stopped++}})
 const stream={getTracks:()=>[track],getVideoTracks:()=>[track]}
 const video={srcObject:null,async play(){played++},pause(){}}
 const devices={async getUserMedia(opts){options=opts;return stream}}
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:devices})
 t.after(()=>delete navigator.mediaDevices)
 const controller=new AbortController()
 const start=()=>capture(video,'virtual',controller.signal,()=>controller.abort())
 return {start,controller,devices,video,track,options:()=>options,stopped:()=>stopped,played:()=>played}
}
test('câmera somente após ativação, sem áudio e com liberação no encerramento',async t=>{
 const camera=fakeCamera(t)
 assert.equal(camera.options(),undefined)
 await camera.start()
 const {audio,video}=camera.options()
 assert.equal(audio,false)
 assert.equal(video.deviceId.exact,'virtual')
 assert.deepEqual([video.width.ideal,video.height.ideal,video.frameRate.max],[640,480,30])
 camera.track.dispatchEvent(new Event('ended'))
 camera.controller.abort()
 assert.equal(camera.stopped(),1)
 assert.equal(camera.video.srcObject,null)
})
test('permissão resolvida depois de Parar libera a trilha sem iniciar vídeo',async t=>{
 const camera=fakeCamera(t)
 const waiting=camera.start()
 camera.controller.abort()
 await waiting
 assert.equal(camera.stopped(),1)
 assert.equal(camera.played(),0)
})
test('falha de reprodução, câmera ocupada, ausente e permissão negada',async t=>{
 const camera=fakeCamera(t)
 camera.video.play=async()=>{throw new DOMException('','NotReadableError')}
 await assert.rejects(camera.start(),e=>cameraError(e).includes('ocupada'))
 assert.equal(camera.stopped(),1)
 assert.equal(camera.video.srcObject,null)
 for(const [name,label] of [['NotAllowedError','negada'],['NotFoundError','encontrada']]){
  camera.devices.getUserMedia=async()=>{throw new DOMException('',name)}
  await assert.rejects(camera.start(),e=>cameraError(e).includes(label))
 }
})

test('perda não dispara ciclo automático acumulado nem desfaz um comando manual',()=>{
 const {m,a,tick}=setup()
 tick(0,660)
 tick(9600,10)
 assert.equal(m.assembly,'locked')
 tick(8100,5)
 m.command('fist')
 a.source=undefined
 tick(0,50)
 assert.equal(m.state.closed,false)
 assert.equal(m.state.motion.action,'fist')
 assert.equal(m.assembly,'locked')
})

async function fakeVision(t){
 const {vision}=await import('../src/tracking/vision.ts')
 const controller=new AbortController()
 let worker,callback,closed=0,terminated=0,received=0
 const sent=[]
 class FakeWorker{
  constructor(){worker=this}
  postMessage(data){sent.push(data)}
  terminate(){terminated++}
 }
 globalThis.Worker=FakeWorker
 globalThis.window={setTimeout}
 globalThis.createImageBitmap=async()=>({close(){closed++}})
 t.after(()=>{controller.abort();delete globalThis.Worker;delete globalThis.window;delete globalThis.createImageBitmap})
 const v={currentTime:0,readyState:4,requestVideoFrameCallback(fn){callback=fn;return 10},
  cancelVideoFrameCallback(id){assert.equal(id,10);callback=undefined}}
 vision(v,'CPU',true,controller.signal,()=>received++,()=>{},assert.fail)
 assert.deepEqual(sent,[{backend:'CPU',twoHands:true}])
 worker.onmessage({data:{ready:true}})
 return {worker,sent,v,controller,tick:()=>callback(),status:()=>({received,terminated,closed,callback})}
}
test('apenas um quadro em voo, sem fila e com descarte na desativação',async t=>{
 const {worker,sent,v,controller,tick:callback,status}=await fakeVision(t)
 await callback()
 for(let i=1;i<5;i++){v.currentTime=i;await callback()}
 assert.equal(sent.length,2)
 worker.onmessage({data:{at:sent[1].at,ms:2,hands:[],blocked:0}})
 assert.equal(status().received,1)
 await new Promise(resolve=>setTimeout(resolve,60))
 v.currentTime++
 const pending=callback()
 controller.abort()
 await pending
 assert.equal(status().terminated,1)
 assert.equal(status().closed,1)
 assert.equal(sent.length,2)
 assert.equal(status().callback,undefined)
})

test('busca cara só faz pausa após dois segundos sem mão e retoma ao detectar a palma',async t=>{
 let now=0
 t.mock.method(performance,'now',()=>now)
 const {worker,sent,v,tick}=await fakeVision(t)
 async function frame(at,expected,ms=45,hand){
  now=at
  v.currentTime=at/1000
  const before=sent.length
  await tick()
  assert.equal(sent.length-before,Number(expected),'quadro em '+at+' ms')
  if(!expected)return
  now+=ms
  worker.onmessage({data:{at,ms,hands:hand?[hand]:[],blocked:0}})
 }
 await frame(0,true)
 await frame(50,true)
 await frame(2000,true,20)
 await frame(2050,true)
 await frame(2100,false)
 await frame(2150,true,45,mockHand(0))
 await frame(2200,true,45,mockHand(0))
 await frame(2250,true)
 await frame(2300,true)
})

test('hit-test do avatar inclui apenas controles do painel sobre o fundo vazio',async t=>{
 const {avatarHitTest}=await import('../src/app/avatarHitTest.ts')
 const probes=[]
 let next,control=false
 globalThis.window=Object.assign(new EventTarget(),{
  __TAURI__:{core:{invoke:async(name,args)=>{assert.equal(name,'probe');probes.push(args);return [2,2]}}},
  setTimeout:callback=>{next=callback;return 0}
 })
 globalThis.document={elementFromPoint:()=>({closest:selector=>control&&selector.includes('.hand-panel button')})}
 const avatar=avatarHitTest(new EventTarget(),()=> 'void')
 t.after(()=>{avatar.dispose();delete globalThis.window;delete globalThis.document})
 await new Promise(resolve=>setImmediate(resolve))
 control=true;await next()
 control=false;await next()
 await next()
 assert.deepEqual(probes.map(p=>p.hit),[false,false,true,false])
})

test('direita controla a manopla e esquerda faz a pinça em qualquer ordem',()=>{
 const right=mockHand(0),left={...mockHand(0),side:'Left'}
 assert.deepEqual(selectHandRoles([left]),[undefined,left])
 assert.deepEqual(selectHandRoles([right,left]),[right,left])
 assert.deepEqual(selectHandRoles([left,right]),[right,left])
 assert.deepEqual(selectHandRoles([right]),[right,undefined])
 assert.deepEqual(selectHandRoles([right,{...left,score:.5}]),[right,undefined])
 assert.deepEqual(selectHandRoles([right,{...left,side:'Right'}]),[undefined,undefined])
})

function pinchFixture(){
 const filter=new PinchFilter(),controls=new PinchControls(),m=new Machine('still',30)
 const hand=mockHand(0)
 const size=Math.hypot(...['x','y','z'].map(k=>hand.world[9][k]-hand.world[0][k]))
 const zone='stone:power'
 let at=0
 const update=()=>controls.update(m,filter,at,800,600,()=>zone,x=>x===400)
 const sample=(gap,x=.75,step=50)=>{
  at+=step
  if(gap!==undefined){
   hand.world[8]={...hand.world[4],x:hand.world[4].x+gap*size}
   hand.points[4]=hand.points[8]={x,y:.5,z:0}
  }
  filter.sample(gap===undefined?undefined:hand,at,4/3)
  return update()
 }
 const wait=ms=>{at+=ms;return update()}
 return {m,zone,sample,wait}
}

test('pinça pega com os dedos próximos e tolera oscilação e perda breve durante o arraste',()=>{
 const {m,zone,sample,wait}=pinchFixture()
 assert.equal(sample(.1).closed,false)
 sample(.5)
 assert.equal(sample(.35).x,200)
 assert.equal(m.held?.zone,zone)
 assert.equal(m.held?.input,'pinch')
 assert.equal(sample(.49,.5).closed,true)
 assert.equal(m.held?.x,400)
 assert.equal(sample(.75,.7).closed,true)
 assert.equal(m.held?.x,400)
 sample(undefined)
 wait(220)
 assert.equal(m.held?.zone,zone)
 assert.equal(m.held?.x,400)
 assert.equal(sample(.51,.6).closed,true)
 assert.equal(m.held?.x,320)
})

test('encaixe exige abertura sustentada e usa a posição anterior à abertura',()=>{
 const {m,zone,sample}=pinchFixture()
 sample(.65)
 sample(.35)
 sample(.35,.5)
 for(let i=0;i<3;i++){
  assert.equal(sample(.7,.6).closed,true)
  assert.equal(m.held?.x,400)
 }
 assert.equal(sample(.7,.6).closed,false)
 assert.equal(m.held,undefined)
 assert.ok(m.seated.has(zone))
})

test('uma perda curta interrompe a confirmação de abertura',()=>{
 const {m,zone,sample}=pinchFixture()
 sample(.65)
 sample(.35)
 sample(.76)
 sample(.78)
 sample(undefined)
 sample(.75)
 sample(.75)
 assert.equal(m.held?.zone,zone)
})

test('perda prolongada cancela a pinça e exige nova abertura',()=>{
 const {m,zone,sample,wait}=pinchFixture()
 m.seated.add(zone)
 sample(.65)
 sample(.35)
 wait(pinchLossMs)
 assert.equal(m.held,undefined)
 assert.ok(m.seated.has(zone))
 assert.equal(sample(.35).closed,false)
 sample(.65)
 m.pointerActive=true
 sample(.35)
 assert.equal(m.held,undefined)
})

const fixedPoses=['victory','horns','horns-thumb']

test('três silhuetas da mão principal mantêm a classificação com dobras e ângulos diferentes',()=>{
 for(const pose of fixedPoses){
  for(const yaw of [0,.72,Math.PI/2,Math.PI,-2.3]){
   for(const bend of [.4,.8,1.12]){
    const hand=handShape(pose,bend,yaw)
    assert.equal(normalize(hand,4/3).grip,pose)
    assert.equal(normalize({...hand,world:[]},4/3).grip,pose)
   }
  }
 }
})

test('o contato entre polegar e médio continua disponível para o estalo',()=>{
 const hand=handShape('victory')
 hand.world[4]={...hand.world[12]}
 assert.notEqual(normalize(hand,4/3).grip,'victory')
})

test('cada pose especial usa a dobra completa do punho nos dedos recolhidos',()=>{
 const closed={
  victory:[1,1,0,0,1],
  horns:[0,1,1,0,1],
  'horns-thumb':[0,1,1,0,0]
 }
 for(const pose of fixedPoses){
  for(const [digit,curl] of poseCurl[pose].entries()){
   assert.equal(curl,closed[pose][digit])
   for(let joint=0;joint<3;joint++){
    const target=articulation(digit,joint,curl,0,0)
    assert.deepEqual(target,articulation(digit,joint,poseCurl[curl?'fist':'open'][digit],0,0))
   }
  }
 }
})

test('a câmera trava, troca e restaura poses inteiras com a mesma confirmação do punho',()=>{
 const a=new HandControls(),m=new Machine('still',32),f=a.source=new HandFilter()
 let now=0
 const frame=(hand)=>{
  now+=50
  if(a.source)f.sample(hand,now)
  a.update(m,now,.05)
  m.advance(.05,a.active)
 }
 for(const pose of fixedPoses){
  const hand=handShape(pose)
  frame(hand)
  frame(hand)
  assert.notEqual(m.handPose,pose)
  frame(hand)
  assert.equal(m.handPose,pose)
  assert.equal(m.state.motion.action,'pose')
  const locked=m.state.gripStart
  for(const bend of [.4,.82,1.12,.65])frame(handShape(pose,bend))
  frame(undefined)
  assert.equal(m.state.gripStart,locked)
  assert.equal(m.handPose,pose)
 }
 for(let i=0;i<3;i++)frame(mockHand(8100))
 assert.equal(m.handPose,'fist')
 for(let i=0;i<3;i++)frame(handShape('victory'))
 assert.equal(m.handPose,'victory')
 a.source=undefined
 frame(undefined)
 assert.equal(m.handPose,'open')
})


test('rock de frente e em diagonal é reconhecido quando a profundidade perde a extensão',()=>{
 for(const view of ['front','angled']){
  const hand=rockOutline(view)
  for(const change of [h=>h,h=>{
   // Mirror the entire outline to exercise either face of the hand.
   for(const p of h.points)p.x=1-p.x
   for(const p of h.world)p.x=1-p.x
   return h
  }]){
   const sample=change(structuredClone(hand))
   assert.equal(normalize(sample,4/3).grip,'horns-thumb')
  }
  const filtered=new HandFilter()
  for(const at of [0,70,143])filtered.sample(hand,at)
  assert.equal(filtered.target.grip,'horns-thumb')
 }
})

test('o contorno aceita dobras leves e separa as duas variantes sem confundir um dedo apontado',()=>{
 const hand=rockOutline('front')
 const p=hand.points
 for(const i of [9,13]){
  p[i+3]={x:p[i+1].x,y:p[i].y+(p[i+1].y-p[i].y)*1.35,z:0}
 }
 assert.equal(normalize(hand,4/3).grip,'horns-thumb')
 p[4]={...p[10]}
 assert.equal(normalize(hand,4/3).grip,'horns')
 p[20]={...p[17]}
 assert.notEqual(normalize(hand,4/3).grip,'horns')
 assert.equal(normalize(mockHand(0),4/3).grip,'aberta')
 assert.equal(normalize(mockHand(8100),4/3).grip,'fechada')
})


test('contorno do V confirma a mão de frente mesmo com profundidade irregular',()=>{
 const hand=victoryOutline(),m=new Machine('still',32),a=new HandControls()
 const filter=a.source=new HandFilter()
 for(const at of [0,71,145]){
  filter.sample(hand,at)
  assert.equal(normalize(hand,4/3).grip,'victory')
  a.update(m,at,.071)
  m.advance(.071,a.active)
 }
 assert.equal(m.handPose,'victory')
 const started=m.state.gripStart
 const p=hand.points
 // The two folded fingers can sit a little farther from the palm.
 for(const i of [13,17])p[i+3]={x:p[i+1].x,y:p[i].y+1.35*(p[i+1].y-p[i].y),z:0}
 for(const at of [215,285,355]){
  filter.sample(hand,at)
  assert.equal(normalize(hand,4/3).grip,'victory')
  a.update(m,at,.071)
  m.advance(.071,a.active)
 }
 assert.equal(m.handPose,'victory')
 assert.equal(m.state.gripStart,started)
})

test('o V pelo contorno preserva o estalo e as duas versões de Rock',()=>{
 const hand=victoryOutline()
 hand.world[4]={...hand.world[12]}
 assert.notEqual(normalize(hand,4/3).grip,'victory')
 for(const view of ['front','angled']){
  const rock=rockOutline(view)
  assert.equal(normalize(rock,4/3).grip,'horns-thumb')
  rock.points[4]={...rock.points[10]}
  assert.equal(normalize(rock,4/3).grip,'horns')
 }
})
