import {metalOcclusion} from './metal-occlusion.mjs'
// Offline, pinned source. Never extract paths or run content supplied by the archive.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import meshopt from 'meshoptimizer'
import {lineCuts} from './joint-liners.mjs'
const {MeshoptSimplifier:simplifier}=meshopt
await simplifier.ready
import {classifyFingers} from './digit-islands.mjs'
import {sidePlate} from './side-plate.mjs'
import {splitWrist,wristParts,wristLining} from './wrist-panels.mjs'
import {sculptThumb,timeMount,thumbFinish} from './time-socket.mjs'
const hash = data => createHash('sha256').update(data).digest('hex')
const archive='modelos/manopla-infinito-3d-model.zip'
const describe=(path,b)=>({path,bytes:b.length,sha256:hash(b)})
const sources=readdirSync('modelos').sort().map(n=>describe('modelos/'+n,readFileSync('modelos/'+n)))
assert.equal(sources.find(f=>f.path===archive).sha256,'9c3a24670175a2d9c8b4fa939299465af691bfcb450ce0e7ba4bcb2f12fd02e9')
const unpack=path=>execFileSync('unzip',['-p',archive,path],{maxBuffer:5e6})
const files=execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trim().split('\n').map(n=>describe(n,unpack(n)))
const glb=unpack('source/manoplainfinitoglb.glb')
assert.equal(glb.readUInt32LE(8),glb.length)
const len=glb.readUInt32LE(12), doc=JSON.parse(glb.subarray(20,20+len)),bin=glb.subarray(28+len)
const data=i=>{const v=doc.bufferViews[i];return bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)}
const floats=i=>new Float32Array(data(i).buffer,data(i).byteOffset,data(i).length/4)
const p=floats(0),n=floats(1),uv=floats(2),sourceIndices=new Uint16Array(data(3).buffer,data(3).byteOffset,data(3).length/2)
const frames=[]
const imageFile=/\.(webp|jpe?g|png)$/i
for(const f of sources.filter(f=>imageFile.test(f.path))){
  const px=await sharp(f.path).resize(128).raw().toBuffer()
  let light=0,color=0
  for(let i=0;i<px.length;i+=3){
    const high=Math.max(px[i],px[i+1],px[i+2])
    light+=high; color+=high-Math.min(px[i],px[i+1],px[i+2])
  }
  frames.push({...f,brightness:Math.round(light/16384),chroma:Math.round(color/16384)})
}
frames.sort((a,b)=>b.brightness+b.chroma-a.brightness-a.chroma)
const knuckle=1.43
const digits=[
 ['little','Mínimo',[[-.216,knuckle,.081],[-.225,1.49,.061],[-.227,1.56,.033]]],
 ['ring','Anelar',[[-.105,knuckle,.083],[-.107,1.525,.058],[-.109,1.63,-.009]]],
 ['middle','Médio',[[.031,knuckle,.089],[.028,1.55,.063],[.027,1.665,-.005]]],
 ['index','Indicador',[[.177,knuckle,.074],[.191,1.535,.035],[.199,1.62,-.014]]],
 ['thumb','Polegar',[[.30,1.055,-.15],[.326,1.17,-.17],[.329,1.295,-.202]]],
].map(([id,name,pivots])=>({id,name,pivots,joints:id==='thumb'?['CMC','MCP','IP']:['MCP','PIP','DIP']}))
const stones=[
 ['power','Poder','#c848ff',[.182,1.304,.213],[.039,.05,.025],[.43,0,.9]],
 ['space','Espaço','#168aff',[.052,1.327,.244],[.039,.052,.026],[.14,.1,1]],
 ['reality','Realidade','#ff163b',[-.10,1.332,.241],[.039,.05,.024],[-.2,.1,1]],
 ['soul','Alma','#ff7816',[-.196,1.308,.208],[.037,.047,.025],[-.42,.05,.9]],
 ['mind','Mente','#ffd524',[-.012,1.10,.283],[.075,.093,.039],[-.04,0,1]],
 ['time','Tempo','#16f787',timeMount.position,timeMount.radii,timeMount.normal]
].map(([id,name,color,position,radii,normal])=>({id,name,color,position,radii,normal}))
const parts=new Map()
function add(name,tri){
 if(!parts.has(name))parts.set(name,{points:[],indices:[],map:new Map()})
 const {points,indices,map}=parts.get(name)
 for(const v of tri){
  if(!map.has(v)){map.set(v,points.length);points.push(v)}
  indices.push(map.get(v))
 }
}
// Rest coordinates after the Blender node rotation. Trim the reflected extra thumb
// against the ulnar edge of the palm and close the cut with a gold side plate.
const vertices=Array.from({length:p.length/3},(_,i)=>[p[i*3],-p[i*3+2],p[i*3+1],n[i*3],-n[i*3+2],n[i*3+1],uv[i*2],uv[i*2+1]])
const indices=sculptThumb(vertices,sourceIndices)
// Recess the remaining mirrored socket into the palm, fading into the wrist.
const clamp=t=>Math.max(0,Math.min(1,t))
for(const vertex of vertices){
 const [x,y,z]=vertex
 const amount=clamp((-x-.072)/.079)*clamp((y-.846)/.065)*clamp((1.27-y)/.12)
 const surface=-.121+Math.max(0,-x-.114)*.30
 if(z<surface)vertex[2]+=amount*(surface-z)
}
function distance([x,y,z]){
 return x+.205+.35*z+Math.max(0,.928-y)*2.4+Math.max(0,y-1.36)*3
}
// Interpolate UVs and normals along joint planes instead of assigning entire
// crossing triangles to one plate. Adjacent pieces keep coincident seams at rest.
function clip(poly,dist){
 const inside=[],outside=[],cut=[]
 for(let j=0;j<poly.length;j++){
  const v=poly[j],w=poly[(j+1)%poly.length],a=dist(v),b=dist(w)
  ;(a>=0?inside:outside).push(v)
  if((a>=0)!==(b>=0)){
   const mid=v.map((s,i)=>s+(w[i]-s)*a/(a-b))
   cut.push(mid);inside.push(mid);outside.push(mid)
  }
 }
 return [inside,outside,cut]
}
function emit(name,poly){
 for(let j=2;j<poly.length;j++)add(name,[poly[0],poly[j-1],poly[j]])
}
function sliceY(poly,y){return clip(poly,v=>v[1]-y)}
function splitDigit(poly,digit){
 const [higher,proximal]=sliceY(poly,digit.pivots[1][1])
 const [tip,middle]=sliceY(higher,digit.pivots[2][1])
 emit(digit.id+'_0',proximal);emit(digit.id+'_1',middle);emit(digit.id+'_2',tip)
}
const fingerFor=classifyFingers(vertices,indices,1.425)
for(let k=0;k<indices.length;k+=3){
 const tri=Array.from(indices.subarray(k,k+3),i=>vertices[i])
 const [poly]=clip(tri,distance)
 const hand=splitWrist(poly,clip,emit)
 if(!hand.length)continue
 const [above,below]=sliceY(hand,1.055)
 const [thumb,main]=clip(above,([x,y,z])=>Math.min(x-.222,-z-.065,1.46-y))
 splitDigit(thumb,digits[4])
 const [fingers,knuckles]=sliceY(main,knuckle)
 if(fingers.length){
  splitDigit(fingers,digits[fingerFor(k)])
 }
 for(const section of [below,knuckles]){
  const [back,palm]=clip(section,v=>v[2]-.046)
  emit('back',back);emit('palm',palm)
 }
}
// Keep the wrist lip and the mirrored mounting flange inside the new shell.
// Apply after clipping so new boundary vertices use the same envelope.
const adjusted=new Set()
for(const {points} of parts.values())for(const v of points){
 if(adjusted.has(v))continue
 adjusted.add(v)
 const [x,y,z]=v
 if(x>=-.09||y<.85||y>1.23)continue
 const heel=clamp((y-.85)/.044)*clamp((.961-y)/.033)*clamp((.112-z)/.08)
 v[0]+=Math.max(0,-.212-.23*z-x)*heel
 const inner=clamp((y-.864)/.052)*clamp((1.23-y)/.06)*clamp((-x-.09)/.075)
 v[2]+=Math.max(0,-.095+.35*(-x-.14)-z)*inner
}
sidePlate(add)
wristLining(parts,add,simplifier)
lineCuts(parts,add,digits)
const shade=metalOcclusion(parts)
const counts=Object.fromEntries([...parts].map(([name,p])=>[name,p.indices.length/3]))
const tex=await sharp(data(4)).removeAlpha().raw().toBuffer({resolveWithObject:true})
// Fine directional finish in the existing atlas. Seed by pixel so asset
// hashes stay stable across builds. The same grain drives the bump map.
const thumbMask=thumbFinish(parts.get('palm'),tex.info.width,tex.info.height)
const grain=n=>((Math.imul(n^(n>>>13),0x45d9f3b)>>>8)/16777216)-.5
for(let i=0;i<tex.data.length;i+=3){
 const [r,g,b]=tex.data.subarray(i,i+3)
 const l=Math.min(1,(r*.48+g*.42+b*.1)/215)
 const x=i/3%tex.info.width,y=Math.floor(i/3/tex.info.width)
 const streak=grain(Math.imul(y,7919)+Math.floor(x/19)*3571)
 const mix=thumbMask[i/3]/255
 const v=Math.pow(l*(1-mix)+.21*mix,.66)+.034*grain(Math.imul(i,131071))+.037*streak
 tex.data[i]=Math.min(255,84+220*v);tex.data[i+1]=Math.min(255,46+216*v);tex.data[i+2]=Math.min(255,13+136*v)
}
const u32=v=>{const b=Buffer.alloc(4);b.writeUInt32LE(v);return b}
const lod={}
for(const [target,width,ratio] of [['web-desktop',2048,1],['mobile',1024,.69],['tauri-avatar',512,.46]]){
const out={asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[],materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0}}}],textures:[{source:0}],images:[]}
const blocks=[]
let offset=0
function block(bytes){
 const i=out.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1
 const pad=(4-bytes.length%4)%4;blocks.push(bytes,Buffer.alloc(pad));offset+=bytes.length+pad;return i
}
function accessor(values,size,type){
 const int=size===1,arr=int?new Uint16Array(values):new Float32Array(values)
 const a={bufferView:block(Buffer.from(arr.buffer)),count:values.length/size,type,componentType:int?5123:5126}
 if(type==='VEC3'){
  const groups=[0,1,2].map(i=>values.filter((_,j)=>j%3===i))
  a.min=groups.map(r=>Math.min(...r));a.max=groups.map(r=>Math.max(...r))
 }
 return out.accessors.push(a)-1
}
let triangles=0
for(const [name,original] of parts){
 let {points,indices}=original
 if(ratio<1){
  // Preserve the open boundaries between plates while decimating interiors.
  const positions=Float32Array.from(points.flatMap(p=>p.slice(0,3)))
  const [result]=simplifier.simplify(Uint32Array.from(indices),positions,3,
   Math.floor(indices.length/3*ratio)*3,ratio<.6?.018:.009,['LockBorder'])
  const [remap,total]=simplifier.compactMesh(result)
  points=new Array(total)
  remap.forEach((dst,src)=>{if(dst<total)points[dst]=original.points[src]})
  indices=result
 }
 const attr=(s,l)=>accessor(points.flatMap(v=>v.slice(s,s+l)),l,'VEC'+l)
 triangles+=indices.length/3
 const attributes={POSITION:attr(0,3),NORMAL:attr(3,3),TEXCOORD_0:attr(6,2)}
 const colors=points.flatMap(p=>{
  const value=(name==='edge'?p[6]:p[8]??1)*shade.get(p)
  return [value,value**1.4,value**1.7].map(x=>Math.round(x*255))
 })
 attributes.COLOR_0=out.accessors.push({bufferView:block(Buffer.from(colors)),componentType:5121,
  count:points.length,type:'VEC3',normalized:true})-1
 out.scenes[0].nodes.push(out.nodes.length)
 out.nodes.push({name,mesh:out.meshes.length})
 out.meshes.push({name,primitives:[{attributes,indices:accessor(indices,1,'SCALAR'),material:0}]})
}

 const jpg=await sharp(tex.data,{raw:tex.info}).resize(width).jpeg({quality:92}).toBuffer()
 out.images=[{bufferView:block(jpg),mimeType:'image/jpeg'}]
 out.buffers=[{byteLength:offset}]
 const str=JSON.stringify(out)
 const json=Buffer.from(str.padEnd(Math.ceil(Buffer.byteLength(str)/4)*4))
 const bytes=Buffer.concat([Buffer.from('glTF'),u32(2),u32(28+json.length+offset),u32(json.length),Buffer.from('JSON'),json,u32(offset),Buffer.from('BIN\0'),...blocks])
 const path='/models/manopla-'+width+'.glb'
 writeFileSync('public'+path,bytes)
 lod[target]={...describe(path,bytes),texture:width,triangles}

}
const manifest={sources:sources.filter(f=>!imageFile.test(f.path)),files,frames,original:{meshes:doc.meshes.length,vertices:p.length/3,triangles:sourceIndices.length/3,skins:doc.skins?.length??0},lod,counts,stones,digits,palm:['palm','edge'],dorsal:['back'],cuff:wristParts}
writeFileSync('src/scene/manifest.json',JSON.stringify(manifest,null,2)+'\n')
console.log(manifest.original,counts,lod)
