import * as T from 'three'

// Project each vertex in camera space. Reusing the matrix coefficients avoids
// allocations per vertex. Loose gems have their own orbit bounds.
export function fitAvatar(root:T.Group,camera:T.PerspectiveCamera,measure?:(halfHeight:number)=>void){
 const pieces:T.Mesh[]=[]
 root.traverse(o=>{if(o instanceof T.Mesh&&!o.name.startsWith('stone:'))pieces.push(o)})
 const matrix=new T.Matrix4()
 let started=false
 return (dt:number,requested=1,hLimit=.93,vLimit=.93)=>{
  root.updateMatrixWorld()
  camera.updateMatrixWorld()
  const tangent=Math.tan(T.MathUtils.degToRad(camera.fov*.5))
  let left=0,right=0,vertical=0
  for(const mesh of pieces){
   const e=matrix.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements
   const position=mesh.geometry.getAttribute('position')
   for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const depth=-1/(e[2]*x+e[6]*y+e[10]*z+e[14])
    const u=(e[0]*x+e[4]*y+e[8]*z+e[12])*depth
    const v=(e[1]*x+e[5]*y+e[9]*z+e[13])*depth
    left=Math.min(left,u)
    right=Math.max(right,u)
    vertical=Math.max(vertical,Math.abs(v))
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
