// Curved ulnar plate. Each loop follows the wrist and narrows towards the
// little finger. Paired bevels and flutes catch the same studio lights as the cuff.
export function sidePlate(add){
 const loops=[
  [.80,-.115,.42],[.97,-.036,.53],[.985,-.012,.70],[.96,.004,.96],
  [.938,.010,1],[.916,.01,.89],[.90,.003,.52],[.89,.003,.55],
  [.878,.013,1],[.85,.018,1],[.81,.016,.88],[.79,.01,.53],[.775,.01,.50],
  [.758,.016,.92],[.68,.017,1],[.56,.017,1],[.43,.017,.96],[.31,.017,.98],
  [.29,.015,.60],[.275,.015,.58],[.25,.019,.87],[.22,.021,.99],
  [.18,.023,1],[.12,.026,1],[.065,.027,1],[.001,.028,1],
 ]
 const steps=56
 const point=(theta,[r,raise])=>{
  const h=r*Math.sign(Math.cos(theta))*Math.abs(Math.cos(theta))**.66
  const width=r*Math.sign(Math.sin(theta))*Math.abs(Math.sin(theta))**.66
  const y=1.14+.259*h
  const z=.026+.031*h+.151*width*(1-.12*h)
  const x=-.211-.31*z-(.039*(1-r*r)+raise)-.014*(1-h*h)+.011*h-.024*Math.max(0,-h)**3
  return [x,y,z]
 }
 const ring=(i,j)=>point(j*2*Math.PI/steps,loops[i])
 const normals=(i,j)=>{
  const a=ring(i,j-1),b=ring(i,j+1),c=ring(Math.max(0,i-1),j),d=ring(Math.min(loops.length-1,i+1),j)
  const [u,v,w]=b.map((n,k)=>n-a[k]),[x,y,z]=d.map((n,k)=>n-c[k])
  const normal=[w*y-v*z,u*z-w*x,v*x-u*y]
  const len=Math.hypot(...normal)
  return normal.map(n=>n/len)
 }
 const vertices=loops.map((loop,i)=>Array.from({length:steps},(_,j)=>[...ring(i,j),...normals(i,j),loop[2],0]))
 for(let i=1;i<vertices.length;i++){
  const prev=vertices[i-1],curr=vertices[i]
  for(let j=0;j<steps;j++){
   const k=(j+1)%steps
   add('edge',[prev[j],curr[j],curr[k]])
   add('edge',[prev[j],curr[k],prev[k]])
  }
 }
 const close=(row,front)=>{
  const [x]=row[0],y=1.14,z=.026
  const center=[front?x:-.12,y,z,front?-1:1,0,0,.6,0]
  for(let j=0;j<steps;j++){
   add('edge',front?[center,row[(j+1)%steps],row[j]]:[center,row[j],row[(j+1)%steps]])
  }
 }
 close(vertices.at(-1),true);close(vertices[0],false)
}
