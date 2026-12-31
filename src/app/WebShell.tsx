import {useEffect,useState} from 'react'
import {Icon,Mark} from '../components/Icon'
import {TutorialModal} from '../components/TutorialModal'
import {controls,send} from '../interaction/controls'
import {ManoplaScene} from '../scene/ManoplaScene'
import manifest from '../scene/manifest.json'
import {config} from './config'
export default function WebShell(){
 const [open,show]=useState(false)
 const [state,set]=useState({rest:config.restMode,auto:true,sector:'Dorso',angle:334,focus:'',assembly:'locked'})
 useEffect(()=>{
  const update=(e:Event)=>set((e as CustomEvent).detail)
  controls.addEventListener('status',update)
  return ()=>controls.removeEventListener('status',update)
 },[])
 const spin=state.rest==='slow-spin'
 return <main className="relative h-dvh w-screen text-stone-100">
  <ManoplaScene/>
  <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-5 sm:px-10 sm:py-8">
   <h1 className="flex items-center gap-3 text-sm font-semibold tracking-[.24em] sm:text-lg"><Mark/>MANOPLA</h1>
   <button className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/20 bg-neutral-900/70 px-4 py-3 text-sm hover:border-[#e5bf7a]" onClick={()=>show(true)}><Icon name="guide"/>Movimentos</button>
  </header>
  <nav className="jewels absolute top-1/2 left-4 flex -translate-y-1/2 flex-col gap-2 sm:left-10" aria-label="Joias do infinito">
   <h2 className="mb-3 hidden text-[10px] font-semibold tracking-[.24em] text-[#d9bb87] sm:block">JOIAS DO INFINITO</h2>
   {manifest.stones.map(({id,name,color})=><button key={id} aria-label={name} aria-pressed={state.focus==='stone:'+id} onClick={()=>send(`stone:${id}`)}
    className="group flex w-fit items-center gap-4 rounded-full py-2 pr-2 text-sm text-stone-400 hover:text-white aria-pressed:text-white">
    <span className="gem-icon group-hover:scale-125 group-aria-pressed:scale-125" style={{color}}/><span className="hidden sm:inline">{name}</span>
   </button>)}
  </nav>
  <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center p-5 sm:px-10 sm:py-7 md:justify-between">
   <span className="hidden w-48 items-center gap-2.5 text-xs text-stone-400 md:flex"><Icon name="mouse"/>Arraste para girar</span>
   <div className="pointer-events-auto flex gap-1 rounded-full border border-white/15 bg-[#1b1b1b]/90 p-1.5 shadow-lg">
    {([['spin',spin?'pause':'play',spin?'Pausar giro':'Girar lentamente'],['assembly','assembly','Desmontar e remontar'],['auto','auto','Ciclo automático'],['reset','reset','Restaurar vista']] as const).map(([cmd,icon,label])=>
     <button key={cmd} className="tool" aria-label={label} title={label} aria-pressed={cmd==='auto'?state.auto:cmd==='assembly'?state.assembly!=='locked':undefined} onClick={()=>send(cmd)}><Icon name={icon}/></button>)}
    {import.meta.env.VITE_TRACKING!=='0'&&<button className="tool camera-reset" data-camera-reset aria-label="Reiniciar câmera" title="Reiniciar câmera" onClick={()=>controls.dispatchEvent(new Event('restart-camera'))}><Icon name="cameraReset"/></button>}
   </div>
   <div className="hidden w-48 items-center justify-end gap-3 text-xs tracking-wider text-stone-400 md:flex">{state.sector}<span className="h-3 border-l border-white/25"/><span className="font-mono text-[#e5bf7a]">{String(state.angle).padStart(3,'0')}°</span></div>
  </footer>
  {config.showTutorialModal&&open&&<TutorialModal close={()=>show(false)}/>}
 </main>
}
