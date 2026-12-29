import {test} from 'node:test'
import assert from 'node:assert/strict'
import {avatarBounds,avatarZoom,fullView,closeView} from '../src/interaction/avatarZoom.ts'

test('a inércia para na vista inteira, e um novo gesto entra em detalhe',()=>{
 let z=avatarZoom(1,-1800,1000)
 assert.equal(z,fullView)
 for(let i=0;i<30;i++)z=avatarZoom(z,-60,16)
 assert.equal(z,fullView)
 assert.equal(avatarZoom(z,-1200,400),closeView)
 assert.equal(avatarZoom(closeView,1200,1000),fullView)
 assert.equal(avatarZoom(fullView,1500,500),.68)
})
test('enquadramento compacto e ampliado em telas de diferentes tamanhos',()=>{
 for(const height of [500,600,840,1080,1440,2160]){
  const width=.9*height
  const start=avatarBounds(width,height,1)
  assert.equal(start.x+width/2,width-180)
  assert.equal(start.y+height/2,height-Math.min(300,height/2))
  const fit=avatarBounds(width,height,fullView)
  assert.equal(fit.x+fit.y,0)
  assert.ok(fit.vertical<1)
  const detail=avatarBounds(width,height,closeView)
  assert.ok(detail.vertical>1)
  assert.ok(Math.abs(detail.requested/4.12-1.7/4.43)<1e-9)
  let previous=0
  for(let step=0;step<=170;step++){
   const z=.7+step*.01,b=avatarBounds(width,height,z)
   assert.ok(b.requested>=previous)
   assert.ok(b.horizontal+2*b.x/width<=1)
   if(z<=fullView)assert.ok(b.vertical+2*b.y/height<=1)
   previous=b.requested
  }
 }
})
