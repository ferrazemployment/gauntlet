const stars=Array.from({length:170},(_,i)=>`${((i*73.321)%100).toFixed(2)}vw ${((i*i*13.247)%100).toFixed(2)}vh ${i%3}px ${i%13===0?1:0}px rgba(255,240,255,${.3+i%7*.1})`)
export function CosmicSpace(){
 return <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden" style={{background:'radial-gradient(ellipse at 80% 72%,#7d288166,transparent 45%),radial-gradient(ellipse at 13% 22%,#44276699,transparent 45%),#080510'}}>
  <div className="size-px rounded-full" style={{boxShadow:stars.join(',')}}/>
 </div>
}
