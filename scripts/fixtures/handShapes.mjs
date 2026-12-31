import {mockHand} from '../../src/tracking/mock.ts'

const folded={
 victory:[13,17],
 horns:[9,13],
 'horns-thumb':[9,13]
}

export function handShape(pose,bend=.8,yaw=0){
 const hand=mockHand(0)
 const world=hand.world
 for(const digit of folded[pose]){
  const links=[.046,.030,.024]
  const start=world[digit]
  let x=start.x,y=start.y,z=start.z
  for(const [joint,angle] of [bend*.68,bend*1.84,bend*2.39].entries()){
   y-=links[joint]*Math.cos(angle)
   z-=links[joint]*Math.sin(angle)
   world[digit+joint+1]={x,y,z}
  }
 }
 if(pose!=='horns-thumb'){
  const thumb=world[2]
  world[3]={x:thumb.x+.025,y:thumb.y-.021,z:thumb.z-.018}
  world[4]={x:thumb.x+.055,y:thumb.y-.031,z:thumb.z-.022}
 }
 const cos=Math.cos(yaw),sin=Math.sin(yaw)
 for(const [i,point] of world.entries()){
  const x=point.x*cos+point.z*sin,z=point.z*cos-point.x*sin,y=point.y
  world[i]={x,y,z}
  hand.points[i]={x:.5+1.875*x,y:.59+2.5*y,z:1.875*z}
 }
 return hand
}

// Overlay landmarks approximated in screen pixels from the front-facing
// and foreshortened examples. No camera images or inferred depth are stored.
export function rockOutline(view){
 const coordinates=view==='front'?[
  [914,235],
  [894,231],[876,221],[863,214],[846,210],
  [885,192],[875,172],[867,160],[863,151],
  [896,193],[894,180],[892,174],[892,205],
  [909,192],[908,180],[910,177],[905,205],
  [922,192],[928,178],[932,170],[934,159]
 ]:[
  [930,242],
  [937,233],[945,218],[954,205],[966,197],
  [933,202],[932,181],[931,176],[930,166],
  [921,208],[917,199],[916,191],[918,202],
  [910,213],[909,202],[908,198],[909,208],
  [901,210],[897,205],[893,202],[890,196]
 ]
 const points=coordinates.map(([x,y])=>({x:(1100-x)/260,y:(y-69)/195,z:0}))
 // Simulate a depth estimate that bends the extended fingers out of the
 // image plane. The projected points still show the intended silhouette.
 const world=points.map(({x,y})=>({x,y:y*.75,z:0}))
 for(const i of [6,18])world[i].z=.07
 return {points,world,side:'Right',score:.99}
}

// Approximate joint positions from the frontal V shown in the panel.
export function victoryOutline(){
 const coordinates=[
  [889,229],
  [874,223],[866,208],[871,195],[880,184],
  [864,186],[854,168],[848,157],[843,149],
  [874,182],[875,156],[874,143],[875,131],
  [883,185],[885,171],[888,166],[885,199],
  [898,192],[894,183],[892,179],[895,191]
 ]
 const points=coordinates.map(([x,y])=>({x:(1070-x)/260,y:(y-68)/195,z:0}))
 const world=points.map(({x,y})=>({x,y:y*.75,z:0}))
 for(const i of [6,10])world[i].z=.07
 return {points,world,side:'Right',score:.99}
}
