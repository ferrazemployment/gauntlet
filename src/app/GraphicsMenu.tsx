import {useEffect,useRef,useState} from 'react'
import {profiles,type Graphics} from './graphics'

type Props={value:Graphics,choose:(next:Graphics)=>void}

export function GraphicsMenu({value,choose}:Props){
 const [anchor,setAnchor]=useState<{x:number,y:number}|null>(null)
 const panel=useRef<HTMLFieldSetElement>(null)
 useEffect(()=>{
  const abort=new AbortController(),opt={signal:abort.signal}
  const close=()=>setAnchor(null)
  const center=()=>setAnchor({x:innerWidth/2-110,y:innerHeight/2-62})
  window.addEventListener('contextmenu',e=>{
   e.preventDefault()
   setAnchor({x:e.clientX,y:e.clientY})
  },opt)
  window.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return
   if(e.key.toLowerCase()==='g'||(e.shiftKey&&e.key==='F10')){
    if(!e.repeat)panel.current?close():center()
   }else if(panel.current&&e.key==='Escape')close()
   else return
   e.preventDefault()
   e.stopImmediatePropagation()
  },{...opt,capture:true})
  window.addEventListener('pointerdown',e=>{
   if(panel.current&&!panel.current.contains(e.target as Node))close()
  },{...opt,capture:true})
  window.addEventListener('blur',close,opt)
  window.addEventListener('resize',close,opt)
  return ()=>abort.abort()
 },[])
 useEffect(()=>{
  const el=panel.current
  if(!el||!anchor)return
  el.style.left=Math.max(6,Math.min(anchor.x,innerWidth-el.offsetWidth-6))+'px'
  el.style.top=Math.max(6,Math.min(anchor.y,innerHeight-el.offsetHeight-6))+'px'
  el.querySelector<HTMLInputElement>('input:checked')?.focus({preventScroll:true})
 },[anchor])
 if(!anchor)return null
 return <fieldset ref={panel} className="graphics-menu" aria-label="Gráficos">
  <div aria-hidden="true">GRÁFICOS</div>
  {(['performance','quality'] as const).map(mode=>
   <label key={mode}>
    <input type="radio" name="graphics" checked={value===mode}
     readOnly onClick={()=>{choose(mode);setAnchor(null)}}/>
    {profiles[mode].label}
   </label>
  )}
 </fieldset>
}
