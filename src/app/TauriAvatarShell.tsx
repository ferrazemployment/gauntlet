import {GraphicsMenu} from './GraphicsMenu'
import {readGraphics} from './graphics'
import {useState} from 'react'
import {ManoplaScene} from '../scene/ManoplaScene'

export default function TauriAvatarShell(){
 const [graphics,setGraphics]=useState(readGraphics)
 return <main className="avatar-layout">
  <ManoplaScene graphics={graphics} onFallback={setGraphics}/>
  <GraphicsMenu value={graphics} choose={setGraphics}/>
 </main>
}
