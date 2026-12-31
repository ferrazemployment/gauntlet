import {test} from 'node:test'
import assert from 'node:assert/strict'
import {HandFilter,normalize,wrap} from '../src/tracking/filter.ts'
import {mockHand} from '../src/tracking/mock.ts'
import {capture,cameraError} from '../src/tracking/camera.ts'
import {HandControls} from '../src/interaction/handControls.ts'
import {Machine} from '../src/interaction/stateMachine.ts'
import {bind} from '../src/interaction/controls.ts'

const digits=['thumb','index','middle','ring','little']
test('cada dedo dobra isoladamente, com a palma girada, espelhada ou sem coordenadas mundiais',()=>{
 for(const [i,name] of digits.entries()){
  const input=mockHand(6500,digits.map(d=>Number(d===name)))
  const mirror=point=>({...point,x:-point.x})
  for(const hand of [input,{...input,world:input.world.map(mirror)},{...input,world:[]}]){
   const {fingers}=normalize(hand,4/3)
   for(const id of digits){
    assert.ok(fingers[id].every(v=>id===name?v>.75&&v<=1:v===0),name+' / '+id)
   }
  }
 }
})
test('a ponta do indicador pode dobrar com a base estendida, sem alterar os vizinhos',()=>{
 const pose=mockHand(0)
 const [tip,hinge]=[pose.world[8],pose.world[7]]
 tip.y=hinge.y
 tip.z=hinge.z-.024
 const {fingers}=normalize(pose,4/3)
 assert.deepEqual(fingers.index,[0,0,1])
 assert.deepEqual(fingers.middle,[0,0,0])
 pose.world[8]={...hinge}
 assert.equal(normalize(pose,4/3),undefined)
})
test('calibração por sessão requer pose estável e aproveita a amplitude de cada dedo',()=>{
 const f=new HandFilter()
 f.config.smoothing=0
 const closed=mockHand(0,digits.map(()=>.82))
 f.sample(closed,0)
 assert.equal(f.calibrateFingers('fechada'),false)
 f.sample(closed,50);f.sample(closed,100)
 assert.equal(f.calibrateFingers('aberta'),false)
 assert.ok(f.target.fingers.middle[1]<.9)
 assert.equal(f.calibrateFingers('fechada'),true)
 f.sample(closed,150)
 assert.deepEqual(f.target.fingers.middle,[1,1,1])
 f.sample(undefined,200)
 assert.equal(f.calibrateFingers('fechada'),false)
 const other=new HandFilter()
 other.sample(closed,0)
 assert.ok(other.target.fingers.middle[1]<.9)
})
test('profundidade relativa respeita rotação, escala, limite e calibração neutra',()=>{
 const f=new HandFilter()
 f.config.smoothing=0
 f.sample(mockHand(0),0)
 f.sample(mockHand(6500),50)
 assert.equal(Math.abs(f.target.depth),0)
 f.sample(mockHand(3500),100)
 assert.ok(f.target.depth>.06)
 f.calibrate()
 assert.equal(f.target.depth,0)
 const distant=mockHand(0)
 for(const p of distant.points){p.x*=.4;p.y*=.4;p.z*=.4}
 f.sample(distant,150)
 assert.equal(f.target.depth,-.12)
 f.config.depth=0
 assert.equal(Math.abs(f.target.depth),0)
})
test('apontar mantém o indicador livre e devolve o controle a um estalo manual',()=>{
 const {a,tick,m}=setup()
 tick(5500,12)
 assert.ok(a.fingers.index.every(v=>v<.05))
 assert.ok(a.fingers.little.every(v=>v>.95))
 assert.equal(m.state.closed,false)
 m.command('snap')
 tick(5500,8)
 assert.equal(a.fingers,undefined)
 assert.equal(m.state.motion.action,'snap')
 tick(5500,25)
 assert.ok(a.fingers.little[0]>.95)
 tick(9300,6)
 assert.equal(a.fingers,undefined)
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
 window.dispatchEvent(Object.assign(new Event('keydown'),{key:'e'}))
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
 vision(v,'CPU',controller.signal,()=>received++,()=>{},assert.fail)
 assert.deepEqual(sent,[{backend:'CPU'}])
 worker.onmessage({data:{ready:true}})
 return {worker,sent,v,controller,tick:()=>callback(),status:()=>({received,terminated,closed,callback})}
}
test('apenas um quadro em voo, sem fila e com descarte na desativação',async t=>{
 const {worker,sent,v,controller,tick:callback,status}=await fakeVision(t)
 await callback()
 for(let i=1;i<5;i++){v.currentTime=i;await callback()}
 assert.equal(sent.length,2)
 worker.onmessage({data:{at:sent[1].at,ms:2,blocked:0}})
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
  worker.onmessage({data:{at,ms,hand,blocked:0}})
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
