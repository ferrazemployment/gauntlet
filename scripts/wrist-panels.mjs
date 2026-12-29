// Measured on the unwrapped wrist of the pinned GLB. Heights are in mm
// of model space and angles in milliradians from the dorsal centre line.
const azimuth=([x,,z])=>Math.abs(Math.atan2(x+.01,z-.035))*1000

function profile(knots){
 return u=>{
  for(let i=1;i<knots.length;i++){
   const [x,y]=knots[i-1],[end,v]=knots[i]
   if(u<=end)return y+(v-y)*Math.max(0,(u-x)/(end-x))
  }
  return knots.at(-1)[1]
 }
}

// The bell rises under the central arch, dips at the two side lugs, then
// rises again around the palm. Its rolled lower rim belongs to the bell.
const bell=profile([[0,713],[165,711],[330,703],[460,690],[575,666],
 [680,632],[745,599],[830,574],[965,582],[1160,626],[1350,674],
 [1530,711],[1740,739],[1980,754],[2400,764],[3142,767]])
const collar=profile([[0,856],[170,850],[310,825],[490,837],[700,861],
 [900,899],[1060,889],[1290,863],[1570,849],[1980,837],[2500,846],[3142,856]])
const clasp=profile([[550,975],[589,943],[640,864],[695,771],
 [748,809],[807,873],[880,939],[930,947]])
// Follow both prongs of the V and the lower return around the embossed panel.
const crown=profile([[0,578],[50,589],[110,616],[170,659],[223,681],
 [350,682],[445,677],[505,652],[554,615],[610,548],[900,526]])
const foot=profile([[0,114],[180,120],[345,124],[475,131],[600,143],
 [660,156],[709,183],[762,235],[830,255]])
const rail=profile([[100,708],[186,759],[260,742],[370,705],
 [500,655],[535,641],[580,678],[639,638],[700,495]])

export const wristParts=['cuff','arch','crest','base']
export function splitWrist(poly,clip,emit){
 const [hand,wrist]=clip(poly,p=>p[1]-collar(azimuth(p))*.001)
 if(!wrist.length)return hand
 const [band,shell]=clip(wrist,p=>p[1]-bell(azimuth(p))*.001)
 const [arch,cuff]=clip(band,p=>clasp(p[1]*1000)-azimuth(p))
 emit('arch',arch)
 emit('cuff',cuff)
 const [crest,base]=clip(shell,p=>{
  const u=azimuth(p),h=1000*p[1]
  return Math.min(crown(u)-h,h-foot(u),.24*(rail(h)-u),1000*p[2]-144)
 })
 emit('crest',crest)
 emit('base',base)
 return hand
}

// The source is a single skin. A matching recessed seat stays on the bell
// when the relief is lifted off. Give the loose panels a darker inner wall.
export function wristLining(parts,add,simplifier){
 for(const name of wristParts){
  if(name==='base')continue
  const part=parts.get(name)
  const vertices=part.points.slice()
  const faces=part.indices.slice()
  const relief=name==='crest'
  // A continuous curved seat, without a second copy of the engraving.
  const seat=([x,y],front)=>{
   const u=x+.01,v=.68-y
   const z=.208+.055*v+.053*v*v-.72*u*u
   const nx=1.44*u,ny=.055+.106*v
   const r=(front?1:-1)/Math.hypot(nx,ny,1)
   return [x,y,z+(front?0:.008),r*nx,r*ny,r,.5,.5,front?.64:.37]
  }
  const inset=vertices.map(p=>{
   if(relief)return seat(p,false)
   const [x,y,z,nx,ny,nz]=p
   return [x*.935,y,.035+(z-.035)*.917,-nx,-ny,-nz,.5,.5,.34]
  })
  const bed=relief?vertices.map(p=>seat(p,true)):[]
  // The inside has no engraved detail. Retain the perimeter exactly while
  // reducing the hidden faces, even in the highest quality model.
  const xyz=Float32Array.from(inset.flatMap(p=>p.slice(0,3)))
  const [lining]=simplifier.simplify(Uint32Array.from(faces),xyz,3,
   Math.floor(faces.length/15)*3,.005,['LockBorder'])
  for(let i=0;i<lining.length;i+=3){
   const [a,b,c]=lining.subarray(i,i+3)
   add(name,[inset[c],inset[b],inset[a]])
   if(relief)add('base',[bed[a],bed[b],bed[c]])
  }
  const key=vertices.map(v=>v.slice(0,3).map(x=>Math.round(x*1e6)).join(','))
  const borders=new Map()
  for(let i=0;i<faces.length;i+=3){
   const [a,b,c]=faces.slice(i,i+3)
   const edges=[[a,b],[b,c],[c,a]]
   for(const [a,b] of edges){
    if(key[a]===key[b])continue
    const edge=key[a]<key[b]?key[a]+'/'+key[b]:key[b]+'/'+key[a]
    if(!borders.delete(edge))borders.set(edge,[a,b])
   }
  }
  for(const [a,b] of borders.values()){
   const wall=(part,outer,inner)=>{
    const [x,y,z]=outer[a],u=outer[b],v=inner[a]
    const dx=u[0]-x,dy=u[1]-y,dz=u[2]-z
    const nx=dz*(v[1]-y)-dy*(v[2]-z),ny=dx*(v[2]-z)-dz*(v[0]-x),nz=dy*(v[0]-x)-dx*(v[1]-y)
    const len=Math.hypot(nx,ny,nz)
    if(len<1e-12)return
    const side=(p,t)=>[...p.slice(0,3),nx/len,ny/len,nz/len,.5,.5,t]
    const A=side(outer[a],.85),B=side(outer[b],.85),C=side(inner[a],.36),D=side(inner[b],.36)
    add(part,[B,A,C]);add(part,[B,C,D])
   }
   wall(name,vertices,inset)
   if(relief)wall('base',bed,vertices)
  }
 }
}
