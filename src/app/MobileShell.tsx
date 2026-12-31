import {useState} from 'react'
import {Icon} from '../components/Icon'
import {ManoplaScene} from '../scene/ManoplaScene'
import {CosmicSpace} from '../scene/backgrounds/CosmicSpace'
export default function MobileShell(){
 const [space,set]=useState(true)
 return <main className="relative isolate h-dvh w-screen">
  {space&&<CosmicSpace/>}<ManoplaScene/>
  {import.meta.env.VITE_TRACKING!=='0'&&<button className="tool absolute top-5 left-5 border border-white/20 bg-black/30"
   onClick={()=>void import('../tracking/TrackingDebug').then(m=>m.toggle(null))}>Rastreamento</button>}
  <button className="tool absolute top-5 right-5 border border-white/20 bg-black/30" onClick={()=>set(!space)} aria-label="Espaço cósmico" aria-pressed={space}><Icon name="stars"/></button>
 </main>
}
