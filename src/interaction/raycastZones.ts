import * as T from 'three'
import type {Zone} from './stateMachine'
export function zoneFor(name:string):Zone {
 if(!name)return 'void'
 if(name.startsWith('stone:'))return name as Zone
 if(name.includes('_'))return `finger:${name.split('_')[0]}`
 if(['base','cuff','arch','crest'].includes(name))return 'cuff'
 return name==='back'?'back':'palm'
}
export function raycastZones(root:T.Group,camera:T.Camera,canvas:HTMLCanvasElement){
 const ray=new T.Raycaster(),ndc=new T.Vector2()
 return (x:number,y:number)=>{
  const bounds=canvas.getBoundingClientRect()
  if(x<bounds.left||x>=bounds.right||y<bounds.top||y>=bounds.bottom)return 'void'
  ndc.set((x-bounds.left)/bounds.width*2-1,1-(y-bounds.top)/bounds.height*2);ray.setFromCamera(ndc,camera)
  const hit=ray.intersectObject(root,true).find(h=>h.object instanceof T.Mesh)
  return zoneFor(hit?.object.name??'')
 }
}
