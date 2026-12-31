import {Icon} from '../components/Icon'
import {handControls as hand} from '../interaction/handControls'
import {DwellControls} from '../interaction/dwellControls'
import {PinchControls} from '../interaction/pinchControls'
import {socketLight} from './rig/metal'
import {createAura} from './stones/aura'
import {avatarBounds} from '../interaction/avatarZoom'
import {profiles,saveGraphics,type Graphics} from '../app/graphics'
import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {config} from '../app/config'
import manifest from './manifest.json'
import {studio} from './studio'
import {fitAvatar} from './fitAvatar'
import {buildRig} from './rig/rig'
import {desktopStones} from './stones/desktop'
import {socketAngles} from './stones/orbit'
import {Machine} from '../interaction/stateMachine'
import {bind,controls} from '../interaction/controls'
import {raycastZones} from '../interaction/raycastZones'
import {avatarHitTest} from '../app/avatarHitTest'
import {telemetry} from '../qa/telemetry'

function release(root:T.Object3D){
 const resources=new Set<{dispose:()=>void}>()
 root.traverse(o=>{
  if(o instanceof T.Mesh||o instanceof T.Sprite||o instanceof T.Points){
   if(o instanceof T.Mesh||o instanceof T.Points)resources.add(o.geometry)
   resources.add(o.material)
   if(o.material.map)resources.add(o.material.map)
  }
 })
 resources.forEach(res=>res.dispose())
}
type Props={graphics?:Graphics,onFallback?:(mode:Graphics)=>void}
export function ManoplaScene({graphics,onFallback}:Props){
 const load=useRef<((mode?:Graphics)=>void)|null>(null)
 const ref=useRef<HTMLCanvasElement>(null)
 const cursor=useRef<HTMLSpanElement>(null)
 const dwellUI=useRef<HTMLDivElement>(null)
 const [error,setError]=useState('')
 useEffect(()=>{
  const canvas=ref.current!
  const r=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  r.setClearColor(0,0);r.setPixelRatio(Math.min(devicePixelRatio,config.dpr))
  r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.95
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.1,20)
  const disposeStudio=studio(r,scene)
  const aura=createAura(scene)
  const root=new T.Group();scene.add(root)
  const resize=()=>{
   const width=canvas.parentElement!.clientWidth,height=canvas.parentElement!.clientHeight
   if(!width||!height)return
   camera.aspect=width/height;camera.position.z=(config.showTutorialModal?4.43:4.12)*Math.max(1,.59/camera.aspect)
   camera.updateProjectionMatrix();r.setSize(width,height)
  }
  resize();window.addEventListener('resize',resize)
  const m=new Machine(config.restMode,config.autoAssemblyInterval,
   config.target==='mobile'?manifest.stones.map(({id})=>'stone:'+id):[])
  const pinch=new PinchControls(),dwell=new DwellControls(),marker=cursor.current!
  const tips=dwellUI.current!
  const dot=tips.querySelector('span')!
  const dust=Array.from(tips.querySelectorAll<HTMLElement>('i'))
  const history:{x:number,y:number,at:number}[]=[]
  const returning=(x:number,y:number)=>{
   const target=stones?.returnTarget
   return !!target&&Math.hypot(x-target.x,y-target.y)<=target.radius
  }
  const near=(x:number,y:number)=>stones?.near(x,y)??false
  const ray=raycastZones(root,camera,canvas)
  const avatar=import.meta.env.VITE_TARGET==='tauri-avatar'?avatarHitTest(canvas,ray,m):undefined
  let halfHeight=0,shiftY=0,room=0,baseY=0
  const panY=(dy:number)=>{shiftY=T.MathUtils.clamp(baseY+shiftY+dy,-room,room)-baseY}
  let enableStones:(()=>void)|undefined
  let stones:ReturnType<typeof desktopStones>|undefined
  const unbind=bind(canvas,m,ray,avatar?.move,!!avatar,avatar?.move?panY:undefined,
   config.target==='mobile'?undefined:near)
  const aim=new T.Vector3()
  const screenAxis=new T.Vector3(0,0,1)
  let centering=0,focusX=0,focusY=0,baseRoll=0
  let request=0,active:Graphics|undefined
  let current:T.Group|undefined
  let animate:ReturnType<typeof buildRig>|undefined
  let frame:ReturnType<typeof fitAvatar>|undefined
  let report=telemetry(r,m)
  let last=0,rendered=0,lastZoom=1,wakeUntil=0
  let errorTimer=0,viewZoom=1,wrist=0
  const resetClock=()=>{last=rendered=0}
  document.addEventListener('visibilitychange',resetClock)
  load.current=mode=>{
   const id=++request
   if(current&&mode===active)return
   const profile=mode&&profiles[mode]
   const lod=profile?.lod??config.target
   new GLTFLoader().load(manifest.lod[lod].path,({scene:model})=>{
    if(id!==request){release(model);return}
    const light=socketLight()
    const next=buildRig(model,aura.uniforms,light,m.handPose)
    // Keep the camera, interaction clock and previous mesh alive until ready.
    if(current){root.remove(current);release(current)}
    current=model
    active=mode
    model.position.y=-.883;root.add(model)
    animate=next
    frame=import.meta.env.VITE_TARGET==='tauri-avatar'?fitAvatar(root,camera,value=>{halfHeight=value}):undefined
    stones=undefined
    enableStones=()=>{stones??=desktopStones(model,root,camera,m,light)}
    if(config.target!=='mobile'||hand.pinch||hand.fingertips||m.held||m.seated.size<manifest.stones.length)enableStones()
    delete document.documentElement.dataset.economy
    r.setPixelRatio(Math.min(devicePixelRatio,profile?.dpr??config.dpr))
    report=telemetry(r,m,mode)
    rendered=0
    setError('')
    if(mode)saveGraphics(mode)
   },undefined,()=>{
    if(id!==request)return
    if(active||mode==='quality'){
     onFallback?.(active??'performance')
     setError('Falha na troca de qualidade.')
     clearTimeout(errorTimer)
     errorTimer=window.setTimeout(()=>setError(''),3000)
    }else setError('Falha ao carregar a manopla. Recarregue a página.')
   })
  }
  r.setAnimationLoop(t=>{
    if(!animate||document.hidden)return
    // Use elapsed time for the gesture timeline even on slow frames.
    // Hidden windows reset the clock instead of skipping a whole cycle.
    const elapsed=last?(t-last)*.001:0
    if(hand.pinch||hand.fingertips)enableStones?.()
    if(hand.fingertips||!tips.hidden){
     const resetTarget=document.querySelector<HTMLElement>('[data-camera-reset]')
     const view=dwell.update(m,hand.fingertips,t,window.innerWidth,window.innerHeight,
      (x,y)=>stones?.pick(x,y,ray),(x,y)=>stones?.near(x,y,8)??false,returning,
      !!document.querySelector('dialog[open]'),(x,y)=>{
       if(!resetTarget)return false
       const rect=resetTarget.getBoundingClientRect()
       return x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom
      })
     if(resetTarget)resetTarget.dataset.active=String(view?.action==='restart')
     if(view&&'restart' in view&&view.restart)controls.dispatchEvent(new Event('restart-camera'))
     tips.hidden=!view
     if(!view)history.length=0
     if(view){
      const {x,y}=view.point
      dot.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`
      dot.style.setProperty('--progress',String(view.progress))
      dot.dataset.selected=String(view.holding||!!view.action)
      dot.dataset.holding=String(view.holding)
      if(!history.length||t-history[history.length-1].at>=55)history.push({x,y,at:t})
      while(history.length&&t-history[0].at>400)history.shift()
      dust.forEach((particle,i)=>{
       const sample=history[Math.max(0,history.length-1-(i+1)*2)]
       particle.hidden=!sample||t-sample.at>400
       if(sample){
        particle.style.transform=`translate(${sample.x}px,${sample.y}px) translate(-50%,-50%)`
        particle.style.opacity=String(Math.max(0,(1-(t-sample.at)/400)*.65))
       }
      })
     }
    }
    if(hand.pinch||!marker.hidden){
     const point=pinch.update(m,hand.pinch,t,window.innerWidth,window.innerHeight,ray,near,
      !!document.querySelector('dialog[open]'))
     marker.hidden=!point
     if(point){
      marker.style.transform=`translate(${point.x}px,${point.y}px) translate(-50%,-50%)`
      marker.dataset.closed=String(point.closed)
      marker.dataset.holding=String(point.holding)
     }
    }
    if(hand.source||hand.moving)hand.update(m,t,elapsed)
    m.advance(elapsed,hand.active)
    last=t
    const s=m.state,focus=manifest.stones.find(f=>'stone:'+f.id===(m.held?.zone??s.focus))
    // Keep time and input at display cadence. In still mode only the glow
    // needs repainting once camera easing and joint motion have settled.
    if(s.zoom!==lastZoom||s.dragging||focus||m.assembly!=='locked')wakeUntil=t+1250
    lastZoom=s.zoom
    const limited=!m.aimedStone&&!hand.moving&&s.rest==='still'&&s.time-s.lastInput>1.6&&t>wakeUntil&&!m.pending
    const ms=rendered?t-rendered:0
    if(limited&&rendered!==0&&ms<49)return
    rendered=t
    const dt=ms*.001
    if(focus){
     const {yaw,pitch}=socketAngles(focus.normal)
     const angle=yaw+(m.held?0:.08*Math.sin((s.time-s.start)*2))
     const delta=angle-s.yaw
     s.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*6))
     s.pitch=T.MathUtils.damp(s.pitch,pitch,6,dt)
    }
    const pose=animate(m,dt)
    const {explode,energy,sector}=pose
    wrist=T.MathUtils.damp(wrist,pose.wrist,32,dt)
    const clock=s.rest==='still'?0:s.time
    const rock=Math.sin(clock*1.75)
    const roll=sector==='Polegar'?.05:sector==='Lateral'?-.05:sector==='Palma'?.03:-.09
    baseRoll=T.MathUtils.damp(baseRoll,m.held?0:roll+energy*.025,7,dt)
    root.rotation.set(s.pitch+wrist+hand.tilt,m.viewYaw,baseRoll,'XYZ')
    if(hand.roll)root.rotateOnWorldAxis(screenAxis,hand.roll)
    // Keep the native surface fixed. Only the camera interpolates wheel input.
    const scale=frame?1:s.zoom
    // The wrist panels slide sideways beyond the fingers on narrow screens.
    const clearance=frame?0:.22*(1-T.MathUtils.smoothstep(camera.aspect,.59,.74))
    root.scale.setScalar(T.MathUtils.damp(root.scale.x,scale*(focus?1.065:1)/(1+(.48+clearance)*explode),7,dt))
    // Face the socket and center its projected position, including the thumb.
    centering=T.MathUtils.damp(centering,m.held?1:0,9,dt)
    aim.set(0,-.016*rock,0)
    if(m.held&&focus&&current){
     aim.fromArray(focus.position).add(current.position).multiply(root.scale).applyQuaternion(root.quaternion)
    }
    focusX=T.MathUtils.damp(focusX,-aim.x,10,dt)
    focusY=T.MathUtils.damp(focusY,-aim.y,10,dt)
    root.position.set(focusX+hand.x,focusY+hand.y,0)
    const reflection=rock*.055+energy*.09+(sector==='Topo'?.5:sector==='Base'?-.5:0)
    scene.environmentRotation.y=T.MathUtils.damp(scene.environmentRotation.y,reflection,5,dt)
    let offsetX=0,offsetY=0
    if(frame){
     viewZoom=T.MathUtils.damp(viewZoom,s.zoom,9,dt)
     const width=canvas.clientWidth,height=canvas.clientHeight
     const [originX,originY,w,h]=avatar?.frame()??[0,0,width,height]
     const bounds=avatarBounds(w,h,viewZoom)
     frame(dt,bounds.requested,bounds.horizontal*w/width,bounds.vertical*h/height)
     baseY=bounds.y
     room=Math.max(0,h*.5-Math.max(halfHeight*height*.5+8,128))
     const y=(T.MathUtils.clamp(baseY+shiftY,-room,room)+originY+(h-height)*.5)*(1-centering)
     const x=(bounds.x+originX+(w-width)*.5)*(1-centering)
     offsetX=x;offsetY=y
     canvas.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px)'
     stones?.update(pose.jewels,dt,width,height,x,y,!!hand.fingertips?.present)
    }else if(stones){
     root.updateMatrixWorld()
     camera.updateMatrixWorld()
     stones.update(pose.jewels,dt,canvas.clientWidth,canvas.clientHeight,0,0,!!hand.fingertips?.present)
    }
    aura.update(s.focus,s.time-s.start,camera,root.scale.x,offsetX,offsetY,canvas.clientWidth,canvas.clientHeight)
    r.render(scene,camera)
    report(ms,t,limited,stones?.frame,stones?.returnTarget)
  })
  return ()=>{request++;load.current=null;clearTimeout(errorTimer);avatar?.dispose();unbind();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',resetClock);r.setAnimationLoop(null);release(root);aura.dispose();disposeStudio();r.dispose()}
 },[onFallback])
 useEffect(()=>{load.current?.(graphics)},[graphics,onFallback])
 return <><canvas className="cursor-grab active:cursor-grabbing" ref={ref} aria-label="Manopla 3D"/>
 <span ref={cursor} className="pinch-cursor" hidden aria-hidden="true"/>
 <div ref={dwellUI} className="dwell-fingers" hidden aria-hidden="true">
  <span/>{[0,1,2].map(i=><i key={i}/>)}
 </div>
 {config.target!=='web-desktop'&&import.meta.env.VITE_TRACKING!=='0'&&<button className="tool camera-reset camera-reset-floating" data-camera-reset aria-label="Reiniciar câmera" title="Reiniciar câmera" onClick={()=>controls.dispatchEvent(new Event('restart-camera'))}><Icon name="cameraReset"/></button>}
 {error&&<p role="alert" className="pointer-events-none fixed inset-0 grid place-items-center">{error}</p>}</>
}
