// The first gesture stops at a full view. Only a fresh gesture can enter
// the close-up, so trackpad inertia alone cannot cut off the fingertips.
export const fullView=1.7
export const closeView=2.4
export function avatarZoom(value:number,delta:number,pauseMs:number){
 const next=value*Math.exp(-delta*.001)
 if(value<fullView&&next>=fullView)return fullView
 if(value===fullView&&delta<0&&pauseMs<320)return fullView
 if(value>fullView&&next<=fullView)return fullView
 return Math.max(.68,Math.min(closeView,next))
}

// Interpolate a virtual compact frame inside the fixed native work area.
// Keeping the canvas backing size constant avoids repeated WebKit reallocations.
export function avatarBounds(width:number,height:number,zoom:number){
 const expand=Math.max(0,Math.min(1,(zoom-1)/(fullView-1)))
 const detail=Math.max(0,Math.min(1,(zoom-fullView)/(closeView-fullView)))
 const h=Math.max(0,height-600)*(1-expand)
 const w=Math.max(0,width-360)*(1-expand)
 const normal=.76*Math.pow(Math.min(zoom,fullView),.8)*(1-h/height)
 return {
  x:w*.5,y:h*.5,
  horizontal:.95*(1-w/width),vertical:.96*(1-h/height)+.42*detail,
  requested:normal+(1.7*4.12/4.43-normal)*detail
 }
}
