import {powers} from '../scene/stones/powers.ts'
import {avatarZoom} from './avatarZoom.ts'
import {fixedPoseShortcuts} from './handPose.ts'
import type {Machine,Command} from './stateMachine'
import type {Zone} from './stateMachine'
import type {MoveWindow} from '../app/avatarHitTest'
export const controls=new EventTarget()
export const send=(command:Command)=>controls.dispatchEvent(new CustomEvent('command',{detail:command}))
export function bind(canvas:HTMLCanvasElement,m:Machine,hit:(x:number,y:number)=>Zone,move?:MoveWindow,avatar=!!move,panY?:(dy:number)=>void,nearSocket?:(x:number,y:number)=>boolean){
 const abort=new AbortController(),opt={signal:abort.signal}
 const keys:Record<string,Command>={r:'reset',a:'assembly',s:'spin',c:'auto',f:'fist',e:'snap',v:'wave'}
 powers.forEach((id,i)=>{keys[i+1]=`stone:${id}`})
 for(const [key,pose] of fixedPoseShortcuts)keys[key]=pose
 window.addEventListener('keydown',e=>{
  if(m.held||m.pressedStone){
   if(e.key==='Escape'){e.preventDefault();finish()}
   return
  }
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return
  if(avatar&&['+','=','-','0'].includes(e.key)){
   e.preventDefault()
   m.state.zoom=e.key==='0'?1:avatarZoom(m.state.zoom,e.key==='-'?120:-120,Infinity)
   return
  }
  const key=keys[e.key.toLowerCase()]
  if(key)m.command(key)
 },opt)
 controls.addEventListener('command',e=>m.command((e as CustomEvent).detail),opt)
 let pointer=-1,x=0,y=0,sx=0,sy=0
 let anchor:{x:number,y:number,sx:number,sy:number,previousY:number,shift:boolean}|undefined
 function finish(){
  m.pressedStone=undefined
  m.drop(false,true)
  m.pointerActive=false
  pointer=-1;anchor=undefined;m.state.dragging=false;canvas.style.cursor=''
 }
 canvas.addEventListener('pointerdown',e=>{
  if(pointer!==-1||m.held||e.button!==0||(move&&e.ctrlKey))return
  x=e.clientX;y=e.clientY;sx=e.screenX;sy=e.screenY
  if(avatar||nearSocket){
   const zone=hit(x,y)
   if(move&&zone==='void')return
   if(move&&(e.shiftKey||zone==='cuff')){
    anchor={x,y,sx:e.screenX,sy:e.screenY,previousY:e.screenY,shift:e.shiftKey}
    canvas.style.cursor='move'
    e.preventDefault()
   }else if(zone.startsWith('stone:')&&nearSocket){
    if(!m.pressStone(zone as `stone:${string}`))return
    e.preventDefault()
   }
  }
  m.pointerActive=true
  pointer=e.pointerId
  m.brake()
  m.state.lastInput=m.state.time
  canvas.setPointerCapture(pointer)
 },opt)
 function follow(e:PointerEvent){
  if(!anchor||!move)return
  if(!m.state.dragging&&Math.hypot(e.screenX-anchor.sx,e.screenY-anchor.sy)<5)return
  m.pending=undefined
  m.state.dragging=true;m.state.lastInput=m.state.time
  // The canvas fills the borderless window. Use screen coordinates because
  // clientX/clientY change when the window itself moves below the pointer.
  if(panY){
   // macOS keeps the top of a work-area-height window on screen.
   // Move the contents vertically and keep the native origin on that axis.
   panY(e.screenY-anchor.previousY)
   anchor.previousY=e.screenY
   move(e.screenX-anchor.x,anchor.sy-anchor.y)
  }else move(e.screenX-anchor.x,e.screenY-anchor.y)
 }
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer)return
  if(anchor){follow(e);return}
  const stone=m.pressedStone
  if(stone){
   // A stationary press never detaches the stone. Ignore hand tremor and
   // movement within the visible face of a seated gem, even at high zoom.
   if(Math.hypot(e.screenX-sx,e.screenY-sy)<8)return
   if(m.seated.has(stone)&&hit(e.clientX,e.clientY)===stone)return
   if(!m.hold(stone,e.clientX,e.clientY))return
   canvas.style.cursor='grabbing'
  }
  if(m.held){
   m.moveStone(e.clientX,e.clientY)
   return
  }
  const dx=e.clientX-x,dy=e.clientY-y
  if(!m.state.dragging&&Math.hypot(dx,dy)<5)return
  m.drag(dx*.009,dy*.009);x=e.clientX;y=e.clientY
 },opt)
 canvas.addEventListener('pointerup',e=>{
  if(pointer!==e.pointerId)return
  if(m.pressedStone){
   // Use the original hit even if a free stone has moved along its orbit.
   m.click(m.pressedStone)
   finish()
   return
  }
  if(m.held){
   m.moveStone(e.clientX,e.clientY)
   m.drop(!!nearSocket?.(e.clientX,e.clientY))
   finish()
   return
  }
  if(anchor)follow(e)
  if(!m.state.dragging&&!anchor?.shift)m.click(hit(e.clientX,e.clientY))
  if(!anchor)m.release()
  finish()
 },opt)
 for(const event of ['lostpointercapture','pointercancel'] as const){
  canvas.addEventListener(event,e=>{if(e.pointerId===pointer)finish()},opt)
 }
 window.addEventListener('blur',finish,opt)
 let lastWheel=-Infinity
 canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  if(!e.deltaY||m.held||m.pressedStone)return
  m.state.zoom=avatar?avatarZoom(m.state.zoom,e.deltaY,e.timeStamp-lastWheel):
   Math.max(.68,Math.min(1.7,m.state.zoom*Math.exp(-e.deltaY*.001)))
  lastWheel=e.timeStamp
 },{...opt,passive:false})
 return ()=>abort.abort()
}
