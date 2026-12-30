import {createRoot} from 'react-dom/client'
import {target} from './app/config'
import './style.css'
document.documentElement.dataset.target=target
const shell=import.meta.env.VITE_TARGET==='tauri-avatar'?import('./app/TauriAvatarShell'):
 import.meta.env.VITE_TARGET==='mobile'?import('./app/MobileShell'):import('./app/WebShell')
if(import.meta.env.VITE_TRACKING!=='0'){
 const mode=new URLSearchParams(location.search).get('tracking')
 const open=()=>import('./tracking/TrackingDebug').then(m=>m.toggle(mode))
 if(mode==='mock'||mode==='camera'||mode==='debug')void open()
 window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='h'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!document.querySelector('dialog[open]'))void open()
 })
}
shell.then(({default:Shell})=>createRoot(document.getElementById('root')!).render(<Shell/>))
