import {createRoot} from 'react-dom/client'
import {target} from './app/config'
import './style.css'
document.documentElement.dataset.target=target
const shell=import.meta.env.VITE_TARGET==='tauri-avatar'?import('./app/TauriAvatarShell'):
 import.meta.env.VITE_TARGET==='mobile'?import('./app/MobileShell'):import('./app/WebShell')
shell.then(({default:Shell})=>createRoot(document.getElementById('root')!).render(<Shell/>))
