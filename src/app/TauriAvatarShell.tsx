import {GraphicsMenu} from './GraphicsMenu'
import {readGraphics} from './graphics'
import {useEffect,useState} from 'react'
import {controls,send} from '../interaction/controls'
import {ManoplaScene} from '../scene/ManoplaScene'
import manifest from '../scene/manifest.json'

export default function TauriAvatarShell(){
 const [graphics,setGraphics]=useState(readGraphics)
 const [focus,setFocus]=useState('')
 useEffect(()=>{
  const onStatus=(event:Event)=>setFocus((event as CustomEvent).detail.focus)
  controls.addEventListener('status',onStatus)
  return ()=>controls.removeEventListener('status',onStatus)
 },[])
 return <main className="avatar-layout">
  <div className="min-w-0 min-h-0 h-full"><ManoplaScene graphics={graphics} onFallback={setGraphics}/></div>
  <nav aria-label="Joias do infinito" className="avatar-stones">
   {manifest.stones.map(({id,name,color})=>
    <button key={id} aria-label={name} aria-pressed={focus==='stone:'+id} onClick={()=>send(`stone:${id}`)}>
     <span aria-hidden className="gem-icon" style={{color}}/>
    </button>
   )}
  </nav>
  <GraphicsMenu value={graphics} choose={setGraphics}/>
 </main>
}
