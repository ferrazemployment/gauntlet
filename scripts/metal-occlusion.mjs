// Approximate local ambient occlusion from nearby triangle solid angles.
// Bake once on the full mesh so all levels of detail share the same shading.
export function metalOcclusion(parts){
 const radius=.075,grid=new Map(),shading=new Map()
 const cell=n=>Math.floor(n/radius)
 const key=(x,y,z)=>x+128*y+16384*z
 for(const {points,indices} of parts.values()){
  for(let i=0;i<indices.length;i+=3){
   const a=points[indices[i]],b=points[indices[i+1]],c=points[indices[i+2]]
   const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3
   const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
   const l=c[0]-a[0],m=c[1]-a[1],n=c[2]-a[2]
   const nx=(v*n-w*m)*.5,ny=(w*l-u*n)*.5,nz=(u*m-v*l)*.5
   const area=Math.hypot(nx,ny,nz)
   if(area<1e-10)continue
   const id=key(cell(x),cell(y),cell(z))
   if(!grid.has(id))grid.set(id,[])
   grid.get(id).push({x,y,z,nx,ny,nz,area})
  }
 }
 for(const {points} of parts.values())for(const p of points){
  if(shading.has(p))continue
  const [x,y,z,nx,ny,nz]=p
  const index=key(cell(x),cell(y),cell(z))
  let obstruction=0
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
   const faces=grid.get(index+key(i,j,k))
   if(!faces)continue
   for(const f of faces){
    const dx=f.x-x,dy=f.y-y,dz=f.z-z
    const d2=dx*dx+dy*dy+dz*dz
    if(d2>radius*radius||d2<1e-8)continue
    const facing=dx*nx+dy*ny+dz*nz-.001
    if(facing<=0)continue
    const projected=Math.abs(dx*f.nx+dy*f.ny+dz*f.nz)
    obstruction+=facing*projected*(1-d2/(radius*radius))**2/(d2*(Math.PI*d2+f.area))
   }
  }
  shading.set(p,.44+.56*Math.exp(-2.1*obstruction))
 }
 return shading
}
