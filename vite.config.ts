import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import manifest from './src/scene/manifest.json'

const target=process.env.VITE_TARGET ?? 'web-desktop'
if(!Object.hasOwn(manifest.lod,target))throw Error('VITE_TARGET inválido')
const models=[manifest.lod[target as keyof typeof manifest.lod]]
if(target==='tauri-avatar')models.push(manifest.lod['web-desktop'])
export default defineConfig({
 plugins:[react(),tailwind(),{
  name:'manopla-model',
  apply:'build',
  generateBundle(){
   for(const {path:glb} of models)this.emitFile({type:'asset',fileName:glb.slice(1),source:readFileSync('public'+glb)})
  }
 }],
 cacheDir:'.cache/vite-'+target,
 define:{'import.meta.env.VITE_TARGET':JSON.stringify(target)},
 server:{host:'127.0.0.1',strictPort:true,port:target==='mobile'?5174:target==='tauri-avatar'?1420:5173},
 build:{outDir:'dist/'+target,copyPublicDir:false}
})
