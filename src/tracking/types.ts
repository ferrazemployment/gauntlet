export type Point={x:number,y:number,z:number}
export type Hand={points:Point[],world:Point[],side:string,score:number}
export type Backend='CPU'|'GPU'
export type RequestFrame={frame:ImageBitmap,at:number}|{backend:Backend,twoHands:boolean}
export type Reply={ready:true}|{error:string}|{hands:Hand[],ms:number,at:number,blocked:number}
