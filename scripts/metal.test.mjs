import {test} from 'node:test'
import assert from 'node:assert/strict'
import {metalOcclusion} from './metal-occlusion.mjs'

test('sombreamento local depende da distância e orientação das placas',()=>{
 const front=[0,0,0,0,0,1],back=[0,0,0,0,0,-1]
 function sample(z){
  const points=[front,back,[-.02,-.01,z,0,0,-1],[.02,-.01,z,0,0,-1],[0,.02,z,0,0,-1]]
  const result=metalOcclusion(new Map([['joint',{points,indices:[2,3,4]}]]))
  for(const v of result.values())assert.ok(v>=.44&&v<=1)
  assert.equal(result.get(back),1)
  return result.get(front)
 }
 assert.equal(sample(.1),1)
 assert.ok(sample(.01)<sample(.04))
 assert.equal(sample(.01),sample(.01))
})
