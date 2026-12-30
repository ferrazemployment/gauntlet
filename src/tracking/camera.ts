export function cameraError(e:unknown){
 const names:Record<string,string>={
  NotAllowedError:'Permissão de câmera negada.',NotFoundError:'Nenhuma câmera encontrada.',
  NotReadableError:'Câmera ocupada ou indisponível.',OverconstrainedError:'Câmera ou formato indisponível.',
  SecurityError:'Acesso bloqueado neste contexto.'
 }
 return e instanceof Error?names[e.name]??e.message:'Falha na câmera.'
}

export async function capture(video:HTMLVideoElement,id:string,signal:AbortSignal,ended:()=>void){
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Câmera indisponível. Use HTTPS ou localhost.')
 const stream=await navigator.mediaDevices.getUserMedia({
  audio:false,video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:30,max:30},
   ...(id?{deviceId:{exact:id}}:{facingMode:'user'})}
 })
 let released=false
 const release=()=>{
  if(released)return
  released=true
  for(const track of stream.getTracks())track.stop()
  if(video.srcObject===stream){video.pause();video.srcObject=null}
 }
 if(signal.aborted){release();return}
 signal.addEventListener('abort',release,{once:true})
 try{
  stream.getVideoTracks()[0].addEventListener('ended',ended,{signal})
  video.srcObject=stream
  await video.play()
 }catch(e){release();throw e}
}
