import {readFileSync} from 'node:fs'
import {BufferAttribute,BufferGeometry,Group,Mesh,PerspectiveCamera} from 'three'
import {fitAvatar} from '../src/scene/fitAvatar.ts'
import {avatarBounds} from '../src/interaction/avatarZoom.ts'

// Use the actual metal vertex buffers. Omit materials, textures and GPU work.
const {lod}=JSON.parse(readFileSync('src/scene/manifest.json'))
for(const name of ['web-desktop','tauri-avatar']){
 const bytes=readFileSync('public'+lod[name].path)
 const size=bytes.readUInt32LE(12)
 const gltf=JSON.parse(bytes.subarray(20,20+size))
 const model=new Group(),root=new Group()
 root.add(model)
 model.position.y=-.883
 let vertices=0
 for(const mesh of gltf.meshes){
  const a=gltf.accessors[mesh.primitives[0].attributes.POSITION]
  const view=gltf.bufferViews[a.bufferView]
  const offset=bytes.byteOffset+28+size+(view.byteOffset??0)+(a.byteOffset??0)
  const points=new Float32Array(bytes.buffer,offset,a.count*3)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(points,3))
  model.add(new Mesh(geometry))
  vertices+=a.count
 }
 const camera=new PerspectiveCamera(31,986/1055,.1,20)
 camera.position.z=4.12
 const fit=fitAvatar(root,camera)
 const bounds=avatarBounds(986,1055,1)
 const sweep=()=>{
  for(let i=0;i<360;i++){
   root.rotation.set(.14,i*Math.PI/180,-.09)
   fit(1/60,bounds.requested,bounds.horizontal,bounds.vertical)
  }
 }
 sweep()
 const times=[]
 for(let i=0;i<9;i++){
  const start=performance.now()
  sweep()
  times.push((performance.now()-start)/360)
 }
 times.sort((a,b)=>a-b)
 console.log(JSON.stringify({name,vertices,medianMs:times[4],times}))
}
