import {useEffect,useRef,useState} from 'react'
import {createRoot,type Root} from 'react-dom/client'
import {handControls} from '../interaction/handControls'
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

function skeleton(canvas:HTMLCanvasElement,hand?:Hand){
 const c=canvas.getContext('2d')!
 c.clearRect(0,0,canvas.width,canvas.height)
 if(!hand)return
 const p=hand.points
 c.strokeStyle='#f4c477';c.lineWidth=4;c.fillStyle='#fff6de'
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

function TrackingDebug({simulate}:{simulate:boolean}){
 const video=useRef<HTMLVideoElement>(null),canvas=useRef<HTMLCanvasElement>(null)
 const session=useRef<AbortController|null>(null)
 const [config]=useState(()=>({...defaults}))
 const [devices,list]=useState<MediaDeviceInfo[]>([])
 const [id,choose]=useState('')
 const [backend,select]=useState<Backend>('CPU')
 const [mode,setMode]=useState<'mock'|'camera'|'off'>('off')
 const [mini,minimize]=useState(false)
 const [error,warn]=useState('')
 const [stats,report]=useState(initial)
 const [summary,setSummary]=useState<string>()
 const [limits,setLimits]=useState({aberta:false,fechada:false})
 function release(){
  session.current?.abort()
  session.current=null
  handControls.source=undefined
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
  stop()
  setLimits({aberta:false,fechada:false})
  const controller=session.current=new AbortController()
  const {signal}=controller
  const v=video.current!,c=canvas.current!
  const hand=handControls.source=new HandFilter()
  hand.config=config
  handControls.resetTiming()
  setMode(source)
  void runSession({source,video:v,id,backend,hand,signal,error:stop,
   draw:result=>{if(!c.closest('[hidden]'))skeleton(c,result)},
   connected:()=>void enumerate(signal),
   report:values=>{
    const scene=document.querySelector<HTMLCanvasElement>('canvas[data-telemetry]')
    const fps=scene&&JSON.parse(scene.dataset.telemetry!).fps
    const sceneDelay=handControls.samples?handControls.totalDelay/handControls.samples:null
    const pose=hand.present&&hand.pose?.fingers
    const bends=pose?[pose.thumb,pose.index,pose.middle,pose.ring,pose.little]
     .map(([a,b,c])=>Math.round(100*(a+b+c)/3)):[]
    report({...values,fps:fps??0,sceneDelay,active:handControls.active,bends})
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
 const camera=mode==='camera',off=mode==='off'
 const state=stats.grip?stats.grip:stats.count?'Sem mão':camera?'Iniciando…':'Aguardando'
 return <aside className="hand-panel" aria-label="Rastreamento experimental" data-mode={mode} data-stats={JSON.stringify(stats)}>
  <div className="hand-head"><strong>{off?'RASTREAMENTO':camera?'● CÂMERA':'● SIMULAÇÃO'}</strong>
   {!off&&<button onClick={finish}>Parar</button>}
   {!off&&<button aria-label={mini?'Expandir':'Recolher'} onClick={()=>minimize(!mini)}>{mini?'+':'−'}</button>}
   <button aria-label="Fechar e desligar" onClick={close}>×</button></div>
  <div hidden={mini}>
   <div hidden={off} className="hand-image"><video muted playsInline ref={video}/><canvas width="640" height="480" ref={canvas}/></div>
   {off?<><p>Uma mão · processamento local · sem gravação</p>
    <div className="hand-line"><select aria-label="Dispositivo" value={id} onFocus={()=>void enumerate()} onChange={e=>choose(e.target.value)}>
     <option value="">Câmera padrão</option>
     {devices.map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||'Câmera '+(i+1)}</option>)}
    </select><select aria-label="Processador" value={backend} onChange={e=>select(e.target.value as Backend)}>
     <option>CPU</option><option>GPU</option></select></div>
    <div className="hand-line"><button onClick={()=>start('mock')}>Simular</button>
     <button onClick={()=>start('camera')}>Ativar câmera</button></div>
    {summary&&<p role="status" className="whitespace-pre-line"><b>Última sessão · inferência média</b><br/>{summary}</p>}
    {error&&<p role="alert">{error}</p>}
   </>:<>
    <div className="hand-line"><b>{state}</b><span>{stats.side&&((stats.side==='Right'?'Direita':stats.side==='Left'?'Esquerda':'Indefinida')+' · '+Math.round(stats.score*100)+'%')}</span></div>
    <dl>{[
     ['Manopla',stats.fps.toFixed(1)+' FPS'],['Rastreamento',stats.hz.toFixed(1)+' Hz'],
     ['Câmera',camera?stats.camera.toFixed(1)+' FPS':'—'],['Resolução',camera?stats.width+' × '+stats.height:'—'],
     ['Inferência recente',camera?duration(stats.recentMs):'—'],['Até a resposta',camera?duration(stats.recentDelay):'—'],
     ['Motor',camera?backend+' · Worker':'Simulado'],['Perdas',stats.losses]
    ].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <div className="hand-bends" aria-label="Flexão dos dedos">
     {['Polegar','Indicador','Médio','Anelar','Mínimo'].map((name,i)=>
      <div key={name}>{name}<meter min="0" max="100" aria-label={name}
       value={stats.bends[i]??0}/>{stats.bends.length?stats.bends[i]+'%':'—'}</div>)}
    </div>
    <button disabled={!stats.grip} onClick={()=>handControls.source?.calibrate()}>Calibrar posição neutra</button>
    <div className="hand-line">Calibrar dedos
     {(['aberta','fechada'] as const).map(grip=><button key={grip} disabled={stats.grip!==grip}
      onClick={()=>{if(handControls.source?.calibrateFingers(grip))setLimits({...limits,[grip]:true})}}>
      {limits[grip]?'✓ ':''}{grip==='aberta'?'Aberta':'Fechada'}</button>)}
    </div>
   </>}
   {([['sensitivity','Sensibilidade',.2,2,.1],['smoothing','Suavização',0,.9,.01],['dead','Zona morta',0,.04,.001],['depth','Profundidade',0,1,.05]] as const).map(([key,name,min,max,step])=>
    <label key={key}>{name}<input type="range" min={min} max={max} step={step} defaultValue={config[key]}
     onChange={e=>{config[key]=e.target.valueAsNumber}}/></label>)}
  </div>
 </aside>
}
const initial={...empty,sceneDelay:null as number|null,fps:0,active:false,bends:[] as number[]}
