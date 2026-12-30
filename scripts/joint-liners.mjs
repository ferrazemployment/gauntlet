// Join UV duplicates only while finding cut edges. Keep the textured outside
// intact and put the new bevels on their own normals inside the same draw call.
export function lineCuts(parts,add,digits){
 for(const [name,part] of parts){
  if(['edge','cuff','arch','crest'].includes(name))continue
  const [id,segment]=name.split('_')
  const digit=digits.find(d=>d.id===id)
  const key=v=>v.slice(0,3).map(x=>Math.round(x*1e5)).join(',')
  const edges=new Map()
  for(let j=0;j<part.indices.length;j+=3){
   for(let i=0;i<3;i++){
    const a=part.points[part.indices[j+i]],b=part.points[part.indices[j+(i+1)%3]]
    const ka=key(a),kb=key(b)
    if(ka===kb)continue
    const k=ka<kb?ka+'/'+kb:kb+'/'+ka
    if(!edges.delete(k))edges.set(k,[a,b])
   }
  }
  const rings=new Map()
  function profile(v){
   const k=key(v)
   if(rings.has(k))return rings.get(k)
   const [x,y,z,nx,ny,nz]=v
   const lower=digit?.pivots[Number(segment)],upper=digit?.pivots[Number(segment)+1]
   const near=(p)=>p&&Math.abs(p[1]-y)<1e-5
   let row
   if(near(lower)||near(upper)){
    const bottom=near(lower),[cx,,cz]=bottom?lower:upper
    const dx=x-cx,dz=z-cz
    const radius=Math.max(.015,Math.hypot(dx,dz))
    const rim=(r,offset,angle,value)=>{
     const c=Math.cos(angle),s=Math.sin(angle)*(bottom?-1:1)
     return [cx+r*dx,y+offset,cz+r*dz,c*dx/radius,s,c*dz/radius,.5,.5,value]
    }
    // A shallow rounded boss engages the neighbouring recessed socket.
    // The root of the thumb sits over the sloping Time bezel. A full-length
    // boss there protrudes through the palm just above the gem.
    const thumbRoot=id==='thumb'&&segment==='0'
    const depth=thumbRoot?.016:id==='thumb'?.057:.045
    row=bottom?[rim(1,0,.35,.95),rim(.86,thumbRoot?-.004:-.009,.77,.45),
      rim(thumbRoot?.48:.63,-depth*.78,.98,.72),rim(0,-depth,Math.PI/2,.42)]
     :[rim(1,0,.55,.96),rim(.86,-.006,1.2,.61),
       rim(.69,-.018,1.3,.29),rim(0,-.021,Math.PI/2,.18)]
   }else{
    const thickness=digit?.008:.015
    const inset=(t,light)=>[x-t*nx,y-t*ny,z-t*nz,-nx,-ny,-nz,.5,.5,light]
    row=[inset(0,.84),inset(thickness,.26)]
   }
   rings.set(k,row)
   return row
  }
  for(const [a,b] of edges.values()){
   const r=profile(a),s=profile(b)
   for(let j=1;j<Math.min(r.length,s.length);j++){
    add(name,[s[j-1],r[j-1],r[j]])
    if(j<3)add(name,[s[j-1],r[j],s[j]])
   }
  }
 }
}
