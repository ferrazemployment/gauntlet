import type {Machine,Zone} from '../interaction/stateMachine'
type Frame=[number,number,number,number]
type Bridge={__TAURI__?:{core:{invoke:<T>(name:string,args?:object)=>Promise<T>}}}
export type MoveWindow=(x:number,y:number)=>void

export function avatarHitTest(canvas:HTMLCanvasElement,ray:(x:number,y:number)=>Zone,machine?:Machine){
 const invoke=(window as Bridge).__TAURI__?.core.invoke
 if(!invoke)return {move:undefined,frame:()=>null,dispose:()=>{}}
 let active=true,hit=false,dragging=false,timer=0,staged=false
 let frame:Frame|null=null,restoreAt=0
 const abort=new AbortController(),opt={signal:abort.signal}
 let pending:{x:number,y:number}|undefined
 let busy=false
 // Send the newest absolute position, including the release point. Never queue
 // a long series of small relative moves behind a slow IPC round trip.
 const move:MoveWindow=async (x,y)=>{
  pending={x,y}
  if(busy)return
  busy=true
  try{
   while(active&&pending){
    const next=pending
    pending=undefined
    await invoke('move_avatar',next)
   }
  }catch(error){
   console.error('Falha ao mover o avatar',error)
  }finally{busy=false}
 }
 canvas.addEventListener('gotpointercapture',()=>{dragging=true},opt)
 canvas.addEventListener('lostpointercapture',()=>{dragging=false},opt)
 window.addEventListener('blur',()=>{dragging=false;canvas.style.cursor=''},opt)
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!dragging&&!machine?.held)void invoke('quit_avatar')
  if(e.key==='Shift')canvas.style.cursor='move'
 },opt)
 window.addEventListener('keyup',e=>{if(e.key==='Shift')canvas.style.cursor=''},opt)
 canvas.addEventListener('pointermove',e=>{
  if(!e.buttons)canvas.style.cursor=e.shiftKey||ray(e.clientX,e.clientY)==='cuff'?'move':''
 },opt)
 async function poll(){
  if(!active||!invoke)return
  try{
   const held=machine?.held?.input==='pointer'?machine.held:undefined
   // Keep the compact window until the pointer actually drags the gem.
   if(held)restoreAt=performance.now()+460
   const stage=held&&machine?machine.state.dragging:
    staged&&!dragging&&performance.now()<restoreAt
   const changed=stage!==staged
   if(changed){
    frame=await invoke<Frame|null>('stone_stage',{active:stage})
    staged=stage
   }
   const pos=await invoke<[number,number]|null>('probe',{hit,dragging:dragging||!!held})
   if(!active)return
   if(changed&&pos&&held&&held===machine?.held){
    // Window coordinates changed, but the pointer did not move.
    ;[held.x,held.y]=pos
   }
   const button=pos&&document.elementFromPoint(...pos)?.closest('.graphics-menu,.hand-panel button,.hand-panel select,.hand-panel input')
   hit=!!pos&&(!!button||ray(...pos)!=='void')
   timer=window.setTimeout(poll,pos?16:48)
  }catch{
   hit=false
   if(active)timer=window.setTimeout(poll,250)
  }
 }
 void poll()
 return {move,frame:()=>frame,dispose:()=>{
  active=false;abort.abort();clearTimeout(timer)
  if(staged||machine?.held)void invoke('stone_stage',{active:false})
  void invoke('probe',{hit:false,dragging:false})
 }}
}
