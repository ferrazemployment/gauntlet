import * as T from 'three'

// Local boxes stay valid through rigid motion. Only deformed parts need
// fresh bounds, signalled by the same update that uploads their vertices.
const blockSize=96
function projectionBlocks(mesh:T.Mesh){
 const position=mesh.geometry.getAttribute('position')
 const source=position instanceof T.InterleavedBufferAttribute?position.data:position
 const blocks=Array.from({length:Math.ceil(position.count/blockSize)},(_,i)=>({
  start:i*blockSize,end:Math.min(position.count,(i+1)*blockSize),
  center:new T.Vector3(),half:new T.Vector3()
 }))
 const box=new T.Box3(),point=new T.Vector3()
 let version=-1
 return ()=>{
  if(version!==source.version){
   for(const block of blocks){
    box.makeEmpty()
    for(let i=block.start;i<block.end;i++)box.expandByPoint(point.fromBufferAttribute(position,i))
    box.getCenter(block.center)
    box.getSize(block.half).multiplyScalar(.5)
   }
   version=source.version
  }
  return blocks
 }
}

// Loose gems have their own orbit bounds.
export function fitAvatar(root:T.Group,camera:T.PerspectiveCamera,measure?:(halfHeight:number)=>void){
 const pieces:{mesh:T.Mesh,blocks:ReturnType<typeof projectionBlocks>}[]=[]
 root.traverse(o=>{
  if(o instanceof T.Mesh&&!o.name.startsWith('stone:'))pieces.push({mesh:o,blocks:projectionBlocks(o)})
 })
 const matrix=new T.Matrix4()
 let started=false
 return (dt:number,requested=1,hLimit=.93,vLimit=.93)=>{
  root.updateMatrixWorld()
  camera.updateMatrixWorld()
  const tangent=Math.tan(T.MathUtils.degToRad(camera.fov*.5))
  let left=0,right=0,vertical=0
  for(const {mesh,blocks} of pieces){
   const e=matrix.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements
   const position=mesh.geometry.getAttribute('position')
   for(const {start,end,center:c,half:h} of blocks()){
    // Use the nearest depth for a conservative projection. A box may
    // exclude a block but never sets the zoom itself.
    const near=-(e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14])
     -Math.abs(e[2])*h.x-Math.abs(e[6])*h.y-Math.abs(e[10])*h.z
    const cx=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12]
    const rx=Math.abs(e[0])*h.x+Math.abs(e[4])*h.y+Math.abs(e[8])*h.z
    const maxY=Math.abs(e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13])
     +Math.abs(e[1])*h.x+Math.abs(e[5])*h.y+Math.abs(e[9])*h.z
    if(near>0&&cx-rx>=left*near&&cx+rx<=right*near&&maxY<=vertical*near)continue
    for(let i=start;i<end;i++){
     const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
     const depth=-1/(e[2]*x+e[6]*y+e[10]*z+e[14])
     const u=(e[0]*x+e[4]*y+e[8]*z+e[12])*depth
     const v=(e[1]*x+e[5]*y+e[9]*z+e[13])*depth
     left=Math.min(left,u)
     right=Math.max(right,u)
     vertical=Math.max(vertical,Math.abs(v))
    }
   }
  }
  const safe=tangent/Math.max(vertical/vLimit,Math.max(-left,right)/(camera.aspect*hLimit))
  const target=Math.min(safe,requested)
  // Ease scroll steps in projection space, without resizing the WebView.
  const zoom=started?Math.min(safe,T.MathUtils.damp(camera.zoom,target,7,dt)):target
  started=true
  if(Math.abs(zoom-camera.zoom)>1e-6){
   camera.zoom=zoom
   camera.updateProjectionMatrix()
  }
  measure?.(vertical*camera.zoom/tangent)
  return right*camera.zoom/(tangent*camera.aspect)
 }
}
