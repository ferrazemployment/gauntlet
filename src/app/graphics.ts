export type Graphics='performance'|'quality'
export const profiles={
 performance:{label:'Desempenho máximo',lod:'tauri-avatar',dpr:1.5},
 quality:{label:'Qualidade máxima',lod:'web-desktop',dpr:2}
} as const

const key='manopla.avatar.graphics'
export function readGraphics():Graphics{
 try{
  if(localStorage.getItem(key)==='performance')return 'performance'
 }catch{/* The preference still works for this session. */}
 return 'quality'
}
export function saveGraphics(value:Graphics){
 try{localStorage.setItem(key,value)}catch{/* Storage may be disabled. */}
}
