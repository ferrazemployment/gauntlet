import * as T from 'three'
// HDR light cards in a private reflection map. The canvas stays clear.
export function studio(renderer:T.WebGLRenderer, scene:T.Scene){
 const w=512,h=256, pixels=new Float32Array(w*h*4)
 for(let i=0;i<w*h;i++){
  const u=(i%w)/w,v=Math.floor(i/w)/h
  const strip=(x:number,y:number,a:number,b:number)=>Math.exp(-(((u-x)/a)**6+((v-y)/b)**4))
  const warm=strip(.06,.55,.022,.27)*4+strip(.71,.22,.11,.04)*5+strip(.49,.61,.025,.30)*3
  const cold=strip(.88,.67,.03,.20)*4+strip(.29,.5,.026,.25)*7+strip(.64,.83,.13,.033)*6
  // Broad overhead softbox and a narrow, slanted reflection along the wrist.
  const softbox=strip(.45,.81,.21,.087)*1.65
  const ribbon=strip(.17+.065*(v-.5),.50,.013,.31)*5.5
  const ambient=.017+v*.082+softbox+ribbon
  pixels.set([ambient+warm+cold*.82,ambient+warm*.88+cold*.96,ambient+warm*.61+cold,1],4*i)
 }
 const map=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType)
 map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true
 const pmrem=new T.PMREMGenerator(renderer)
 const env=pmrem.fromEquirectangular(map);scene.environment=env.texture
 pmrem.dispose();map.dispose()
 const key=new T.DirectionalLight(0xffedce,2.85)
 key.position.set(-3,4,3);scene.add(key)
 const rim=new T.DirectionalLight(0xc5ddff,2.1)
 rim.position.set(4,2,-3);scene.add(rim)
 return ()=>env.dispose()
}
