// Above the knuckles the fingers are disconnected. Weld coincident positions
// for classification only, preserving the original UVs and normals on export.
export function classifyFingers(vertices,indices,height){
 const parent=vertices.map((_,i)=>i)
 const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 const join=(a,b)=>{parent[root(a)]=root(b)}
 const seen=new Map()
 for(const [i,v] of vertices.entries()){
  if(v[1]<height)continue
  const key=v.slice(0,3).map(x=>Math.round(x*1e5)).join(',')
  if(seen.has(key))join(i,seen.get(key))
  else seen.set(key,i)
 }
 for(let k=0;k<indices.length;k+=3){
  const [a,b,c]=indices.subarray(k,k+3)
  if([a,b,c].every(i=>vertices[i][1]>=height)){join(a,b);join(a,c)}
 }
 const groups=new Map()
 for(const i of seen.values()){
  const id=root(i)
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(vertices[i][0])
 }
 const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
 const fingers=[...groups].filter(([,xs])=>xs.length>100).sort((a,b)=>mean(a[1])-mean(b[1]))
 if(fingers.length!==4)throw Error('Falha ao identificar os quatro dedos acima das juntas')
 const digit=new Map(fingers.map(([id],i)=>[id,i]))
 return k=>{
  for(let j=k;j<k+3;j++){
   const id=digit.get(root(indices[j]))
   if(id!==undefined)return id
  }
  throw Error('Triângulo de falange sem grupo')
 }
}
