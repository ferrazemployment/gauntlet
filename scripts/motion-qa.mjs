import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const folder='reports/marco-4'
mkdirSync(folder,{recursive:true})
const before=process.argv.includes('--before')
const name=before?'antes':'depois'
process.env.PLAYWRIGHT_BROWSERS_PATH=resolve('.cache/browsers')
process.env.TMPDIR=resolve('.cache/tmp')
const {chromium}=await import('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-crash-reporter','--disable-breakpad']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1080,height:720}})
 const dir=resolve('dist/web-desktop')
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(url.origin!=='https://manopla.test'||!file.startsWith(dir+'/'))return route.abort()
  return route.fulfill({path:file})
 })
 await p.goto('https://manopla.test/')
 await p.getByRole('button',{name:/^Explorar a manopla/}).click()
 await p.waitForSelector('canvas[data-telemetry]')
 const getState=()=>p.locator('canvas').evaluate(el=>JSON.parse(el.dataset.telemetry))
 await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).frames>=20)
 const perf=await p.evaluate(async()=>{
  const samples=[]
  let prev=await new Promise(requestAnimationFrame)
  for(let i=0;i<100;i++){
   const t=await new Promise(requestAnimationFrame)
   samples.push(t-prev)
   prev=t
  }
  const frameMs=samples.reduce((s,n)=>s+n,0)/samples.length
  return {frameMs,fps:1000/frameMs,p1:1000/Math.max(...samples),frames:samples.length}
 })
 const active=await getState()
 await p.keyboard.press('r')
 await p.keyboard.press('s')
 await p.keyboard.press('a')
 const start=Date.now()
 await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).assembly==='disassembling')
 await p.waitForFunction(()=>JSON.parse(document.querySelector('canvas').dataset.telemetry).assembly==='locked',null,{timeout:60000})
 const elapsed=(Date.now()-start)/1000
 const metrics={perf,active,elapsed,errors}
 writeFileSync(folder+'/'+name+'.json',JSON.stringify(metrics,null,2)+'\n')
 console.log(name,perf,elapsed)
 assert.deepEqual(errors,[])
 if(!before){
  await p.getByRole('button',{name:'Teclado e mouse',exact:true}).click()
  await p.waitForSelector('dialog[open]')
  await sharp(await p.screenshot()).webp({quality:89}).toFile(folder+'/guia.webp')
 }
}finally{await browser.close()}
