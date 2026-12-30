import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import manifest from './src/scene/manifest.json'

const target=process.env.VITE_TARGET ?? 'web-desktop'
if(!Object.hasOwn(manifest.lod,target))throw Error('VITE_TARGET inválido')
const models=[manifest.lod[target as keyof typeof manifest.lod]]
if(target==='tauri-avatar')models.push(manifest.lod['web-desktop'])
const tracking=process.env.VITE_TRACKING!=='0'
const sdk='node_modules/@mediapipe/tasks-vision/'
const files=new Map([
 ['hand_landmarker.task','public/tracking/hand_landmarker.task'],
 ...['vision_wasm_module_internal.js','vision_wasm_module_internal.wasm'].map(name=>[name,sdk+'wasm/'+name] as const),
 ['LICENSE.txt',sdk+'LICENSE'],['NOTICE.txt',sdk+'NOTICE']
])
function asset(name:string){
 const bytes=readFileSync(files.get(name)!)
 if(name==='hand_landmarker.task'&&createHash('sha256').update(bytes).digest('hex')!=='fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1')
  throw Error('Modelo de mão inválido')
 return bytes
}
export default defineConfig({
 worker:{format:'es'},
 optimizeDeps:{include:tracking?['@mediapipe/tasks-vision']:[]},
 plugins:[react(),tailwind(),{
  name:'tracking',
  configureServer(server){
   server.middlewares.use('/tracking/',(req,res,next)=>{
    const name=req.url?.slice(1)??''
    if(!tracking||!files.has(name))return next()
    res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.wasm')?'application/wasm':'application/octet-stream')
    res.end(asset(name))
   })
  },
  generateBundle(){
   if(tracking)for(const name of files.keys())this.emitFile({type:'asset',fileName:'tracking/'+name,source:asset(name)})
  }
 },{
  name:'manopla-model',
  apply:'build',
  generateBundle(){
   for(const {path:glb} of models)this.emitFile({type:'asset',fileName:glb.slice(1),source:readFileSync('public'+glb)})
  }
 }],
 cacheDir:'.cache/vite-'+target,
 define:{'import.meta.env.VITE_TRACKING':JSON.stringify(tracking?'1':'0'),'import.meta.env.VITE_TARGET':JSON.stringify(target)},
 server:{host:'127.0.0.1',strictPort:true,port:target==='mobile'?5174:target==='tauri-avatar'?1420:5173},
 build:{outDir:'dist/'+target,copyPublicDir:false}
})
