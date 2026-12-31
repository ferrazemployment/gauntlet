import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Machine,transition} from '../src/interaction/stateMachine.ts'
import {zoneFor} from '../src/interaction/raycastZones.ts'
import {VelocityTracker,tiers} from '../src/interaction/velocityTracker.ts'
import {spread} from '../src/scene/animations/autoAssembly.ts'
import {sector} from '../src/scene/animations/angleSectors.ts'
const manifest=JSON.parse(readFileSync('src/scene/manifest.json'))
const zones=[
 ...manifest.stones.map(s=>['stone:'+s.id,'focus']),
 ...manifest.digits.map(d=>['finger:'+d.id,'flex']),
 ['back','open'],['palm','close'],['cuff','assembly'],['void','spin']
]
test('15 regiões × 5 contagens × 4 velocidades',()=>{
 for(const [zone,one] of zones){
  for(const count of [1,2,3,4,5]){
   for(const [index,v] of [0,.8,3,6].entries()){
    const result=transition(count,zone,v)
    assert.equal(result.tier,tiers[index])
    assert.equal(result.zone,zone)
    assert.equal(result.action,[one,'fist','snap','wave','assembly'][count-1])
    const m=new Machine('still',32)
    m.state.velocity=v
    for(let i=0;i<count;i++)m.click(zone)
    m.advance(.29)
    if(result.action==='spin')assert.equal(m.state.rest,'slow-spin')
    else assert.deepEqual(m.state.motion,result)
   }
  }
 }
})
test('agrupa 5+, separa zonas e cancela cliques durante arrasto',()=>{
 const m=new Machine('still',10)
 m.click('palm');m.click('back');m.advance(.3);assert.equal(m.state.closed,false)
 m.click('palm');m.drag(.5,0);m.advance(.4);assert.equal(m.state.closed,false)
 m.state.dragging=false
 for(let i=0;i<8;i++)m.click('cuff')
 m.advance(.3);assert.equal(m.assembly,'disassembling')
 m.command('fist');assert.equal(m.state.closed,false)
})
test('ciclo automático escalonado, reversível e independente do repouso',()=>{
 const m=new Machine('still',10)
 m.advance(10);assert.equal(m.assembly,'disassembling')
 assert.ok(spread(.7,0)>spread(.7,3))
 m.command('spin');m.advance(2.6);assert.equal(m.assembly,'assembling')
 m.advance(2.1);assert.equal(m.assembly,'locked')
 m.command('auto');m.advance(11);assert.equal(m.assembly,'locked')
 assert.equal(spread(4.6,0),0)
})
test('comandos manuais alternam as três poses sem interromper uma montagem ou o arraste da joia',()=>{
 const m=new Machine('still',32)
 m.click('palm')
 m.command('victory')
 m.advance(.3)
 assert.equal(m.handPose,'victory')
 assert.equal(m.state.motion.action,'pose')
 m.command('horns')
 assert.equal(m.handPose,'horns')
 m.command('horns-thumb')
 assert.equal(m.handPose,'horns-thumb')
 m.command('horns-thumb')
 assert.equal(m.handPose,'open')
 m.command('assembly')
 m.command('victory')
 assert.equal(m.assembly,'disassembling')
 assert.equal(m.handPose,'open')
 m.advance(5)
 assert.ok(m.hold('stone:power',0,0))
 m.command('horns')
 assert.equal(m.handPose,'open')
 assert.equal(m.held.zone,'stone:power')
})
test('velocidade em janela e cobertura angular',()=>{
 const v=new VelocityTracker()
 assert.equal(v.sample(0,.16),1);assert.equal(v.sample(.17),0)
 assert.deepEqual([0,1.57,-1.57,Math.PI].map(x=>sector(x,0)),['Dorso','Lateral','Polegar','Palma'])
 assert.equal(sector(0,1.4),'Topo');assert.equal(sector(0,-1.4),'Base')
})
test('derivados, originais e roteamento de todas as peças',()=>{
 for(const f of [...manifest.frames,...manifest.sources,...Object.values(manifest.lod)]){
  const data=readFileSync(f.path.startsWith('/')?'public'+f.path:f.path)
  assert.equal(data.length,f.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),f.sha256)
 }
 assert.equal(manifest.stones.length,6);assert.equal(manifest.digits.length,5)
 assert.deepEqual(manifest.cuff,['cuff','arch','crest','base'])
 for(const name of manifest.cuff)assert.equal(zoneFor(name),'cuff')
 const expected=[...manifest.digits.flatMap(d=>d.pivots.map((_,i)=>d.id+'_'+i)),
  ...manifest.palm,...manifest.dorsal,...manifest.cuff]
 assert.deepEqual(Object.keys(manifest.counts).sort(),expected.sort())
 for(const name of Object.keys(manifest.counts)){
  assert.ok(zones.some(([zone])=>zone===zoneFor(name)))
  assert.ok(manifest.counts[name]>0)
 }
})
