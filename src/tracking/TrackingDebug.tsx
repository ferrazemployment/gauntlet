import {controls} from '../interaction/controls'
import {useEffect,useRef,useState} from 'react'
import {createRoot,type Root} from 'react-dom/client'
import {fixedPoseNames} from '../interaction/handPose'
import {handControls} from '../interaction/handControls'
import {FingertipFilter} from './fingertips'
import {PinchFilter} from './pinch'
import {HandFilter,defaults} from './filter'
import {empty,runSession} from './session'
import type {Backend,Hand} from './types'
import './tracking.css'

let root:Root|undefined
const duration=(ms:number|null)=>ms===null?'—':ms.toFixed(1)+' ms'
function close(){
 root?.unmount()
 root=undefined
 document.getElementById('hand-lab')?.remove()
}
export function toggle(mode:string|null){
 if(root)return close()
 const host=document.createElement('div')
 host.id='hand-lab'
 document.body.append(host)
 root=createRoot(host)
 root.render(<TrackingDebug simulate={mode==='mock'}/>)
}

function skeleton(canvas:HTMLCanvasElement,hand?:Hand,secondary?:Hand){
 const c=canvas.getContext('2d')!
 c.clearRect(0,0,canvas.width,canvas.height)
 if(hand)drawHand(hand,'#f4c477')
 if(secondary)drawHand(secondary,'#83e9e4')
 function drawHand(hand:Hand,color:string){
  const p=hand.points
  c.strokeStyle=color;c.lineWidth=4;c.fillStyle=color
  c.beginPath()
  for(const chain of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]){
   for(const [i,key] of chain.entries()){
    const {x,y}=p[key]
    if(i)c.lineTo(x*640,y*480)
    else c.moveTo(x*640,y*480)
   }
  }
  c.stroke()
  for(const {x,y} of p){c.beginPath();c.arc(x*640,y*480,7,0,2*Math.PI);c.fill()}
 }
}

function TrackingDebug({simulate}:{simulate:boolean}){
 const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null)
 const session=useRef<AbortController|null>(null)
 const [config]=useState(()=>({...defaults}))
 const [devices,list]=useState<MediaDeviceInfo[]>([])
 const [id,choose]=useState('')
 const [gemInput,setGemInput]=useState<'dwell'|'pinch'|'off'>('dwell')
 const twoHands=gemInput!=='off'
 const [backend,select]=useState<Backend>('CPU')
 const [mode,setMode]=useState<'mock'|'camera'|'off'>('off')
 const [mini,minimize]=useState(false)
 const [error,warn]=useState('')
 const [stats,report]=useState(initial)
 const [summary,setSummary]=useState<string>()
 function release(){
  session.current?.abort()
  session.current=null
  handControls.source=undefined
  handControls.pinch=undefined
  handControls.fingertips=undefined
 }
 function stop(message=''){
  release()
  setSummary(undefined)
  setMode('off');warn(message);report(initial);minimize(false)
  if(canvas.current)skeleton(canvas.current)
 }
 function finish(){
  stop()
  if(mode!=='camera'||!stats.count)return
  const average=(count:number,ms:number)=>count?duration(ms)+' · '+count+(count===1?' leitura':' leituras'):'—'
  setSummary('Com mão '+average(stats.withHand,stats.withHandMs)+'\nSem mão '+
   average(stats.withoutHand,stats.withoutHandMs)+'\nDescartes '+stats.discarded)
 }
 function start(source:'mock'|'camera'){
  const wasMini=mini
  stop()
  if(source==='camera')minimize(wasMini)
  const controller=session.current=new AbortController()
  const {signal}=controller
  const v=video.current!,c=canvas.current!
  const hand=handControls.source=new HandFilter()
  const pinch=handControls.pinch=source==='camera'&&gemInput==='pinch'?new PinchFilter():undefined
  const fingertips=handControls.fingertips=source==='camera'&&gemInput==='dwell'?new FingertipFilter():undefined
  hand.config=config
  handControls.resetTiming()
  setMode(source)
  void runSession({source,video:v,id,backend,hand,secondaryInput:fingertips??pinch,signal,error:stop,
   draw:(result,secondary)=>{if(!c.closest('[hidden]'))skeleton(c,result,secondary)},
   connected:()=>void enumerate(signal),
   report:values=>{
    const scene=document.querySelector<HTMLCanvasElement>('canvas[data-telemetry]')
    const fps=scene&&JSON.parse(scene.dataset.telemetry!).fps
    const sceneDelay=handControls.samples?handControls.totalDelay/handControls.samples:null
    const gesture=handControls.gesture
    report({...values,fps:fps??0,sceneDelay,active:handControls.active,
     gesture:gesture==='wave'?'Onda':gesture==='snap'?'Estalo':''})
   }
  })
 }
 async function enumerate(signal?:AbortSignal){
  try{
   const inputs=await navigator.mediaDevices?.enumerateDevices()
   if(signal?.aborted)return
   const cameras=inputs?.filter(d=>d.kind==='videoinput'&&d.deviceId)??[]
   list(cameras)
   choose(previous=>cameras.some(d=>d.deviceId===previous)?previous:'')
  }catch{ /* Some browsers hide the list before permission. */ }
 }
 useEffect(()=>{
  const hide=()=>{if(document.hidden)stop()}
  const leave=()=>stop()
  window.addEventListener('pagehide',leave)
  document.addEventListener('visibilitychange',hide)
  if(simulate)start('mock')
  return ()=>{release();window.removeEventListener('pagehide',leave);document.removeEventListener('visibilitychange',hide)}
 },[])
 useEffect(()=>{
  if(mode!=='camera')return
  const restart=()=>start('camera')
  controls.addEventListener('restart-camera',restart)
  return ()=>controls.removeEventListener('restart-camera',restart)
 },[mode,id,backend,gemInput,mini])
 const camera=mode==='camera',off=mode==='off'
 const grip=stats.grip in fixedPoseNames?fixedPoseNames[stats.grip as keyof typeof fixedPoseNames]:stats.grip
 const state=stats.gesture||grip||(camera&&twoHands&&stats.count?'Direita fora do quadro':stats.count?'Sem mão':camera?'Iniciando…':'Aguardando')
 return <aside className="hand-panel" aria-label="Rastreamento experimental" data-mode={mode} data-stats={JSON.stringify(stats)}>
  <div className="hand-head"><strong>{off?'RASTREAMENTO':camera?'● CÂMERA':'● SIMULAÇÃO'}</strong>
   {!off&&<button onClick={finish}>Parar</button>}
   {!off&&<button aria-label={mini?'Expandir':'Recolher'} onClick={()=>minimize(!mini)}>{mini?'+':'−'}</button>}
   <button aria-label="Fechar e desligar" onClick={close}>×</button></div>
  <div hidden={mini}>
   <div hidden={off} className="hand-image"><video muted playsInline ref={video}/><canvas width="640" height="480" ref={canvas}/></div>
   {off?<><p>Processamento local · sem gravação</p>
    <div className="hand-line"><select aria-label="Dispositivo" value={id} onFocus={()=>void enumerate()} onChange={e=>choose(e.target.value)}>
     <option value="">Câmera padrão</option>
     {devices.map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||'Câmera '+(i+1)}</option>)}
    </select><select aria-label="Processador" value={backend} onChange={e=>select(e.target.value as Backend)}>
     <option>CPU</option><option>GPU</option></select></div>
    <label>Mão esquerda<select value={gemInput} onChange={e=>setGemInput(e.target.value as typeof gemInput)}>
     <option value="dwell">Pausa sobre a joia</option><option value="pinch">Pinça</option><option value="off">Desligada</option>
    </select></label>
    <div className="hand-line"><button onClick={()=>start('mock')}>Simular</button>
     <button onClick={()=>start('camera')}>Ativar câmera</button></div>
    {summary&&<p role="status" className="whitespace-pre-line"><b>Última sessão · inferência média</b><br/>{summary}</p>}
    {error&&<p role="alert">{error}</p>}
   </>:<>
    <div className="hand-line"><b>{state}</b><span>{stats.side&&((stats.side==='Right'?'Direita':stats.side==='Left'?'Esquerda':'Indefinida')+' · '+Math.round(stats.score*100)+'%')}</span></div>
    {camera&&gemInput==='dwell'&&<p>Mire a joia com a ponta do indicador esquerdo por 0,5 s. Para soltar, faça a mesma pausa sobre o soquete ou sobre a energia colorida da órbita. Para reiniciar a câmera, mire o ícone de câmera.</p>}
    {camera&&gemInput==='pinch'&&<p>Gire a manopla com a direita. Mire com a esquerda e aproxime o polegar do indicador para pegar uma joia. Abra bem os dois dedos por um instante para soltar ou encaixar no soquete iluminado.</p>}
    <dl>{[
     ['Manopla',stats.fps.toFixed(1)+' FPS'],['Rastreamento',stats.hz.toFixed(1)+' Hz'],
     ['Câmera',camera?stats.camera.toFixed(1)+' FPS':'—'],['Resolução',camera?stats.width+' × '+stats.height:'—'],
     ['Inferência recente',camera?duration(stats.recentMs):'—'],['Até a resposta',camera?duration(stats.recentDelay):'—'],
     ['Motor',camera?backend+' · Worker':'Simulado'],['Perdas',stats.losses]
    ].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <button disabled={!stats.grip} onClick={()=>handControls.source?.calibrate()}>Calibrar posição neutra</button>
   </>}
   {([['sensitivity','Sensibilidade',.2,2,.1],['smoothing','Suavização',0,.9,.01],['dead','Zona morta',0,.04,.001]] as const).map(([key,name,min,max,step])=>
    <label key={key}>{name}<input type="range" min={min} max={max} step={step} defaultValue={config[key]}
     onChange={e=>{config[key]=e.target.valueAsNumber}}/></label>)}
  </div>
 </aside>
}
const initial={...empty,sceneDelay:null as number|null,fps:0,active:false,gesture:''}
