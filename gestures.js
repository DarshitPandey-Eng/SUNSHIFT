'use strict'
// Hand gesture reading for the AI wheel. This file only does maths, so it also runs in Node for tests.
//
// Gas      grip a hand (a loose fist is enough). A short loss of grip is forgiven.
// Brake    open the palm(s).
// Boost    flick the thumb out of a fist, or pinch. Either hand works.
//
// Gestures are read from 3D points so they look the same however the hand is turned to the camera.
const Gestures=(()=>{
 const clamp01=x=>x<0?0:x>1?1:x,mix=(a,b,f)=>a+(b-a)*f
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 // Knuckle, middle joint, far joint, tip and how much each finger counts towards the grip.
 const FINGERS=[[5,6,7,8,.3],[9,10,11,12,.3],[13,14,15,16,.25],[17,18,19,20,.15]]
 // Timing in milliseconds. A change must show in two frames in a row. Gas lets go slowly so a wobble does not stall the car.
 const TIME={gasOn:30,gasOff:150,openOn:90,openOff:60,actOn:30,actOff:80,hold:220,boostMin:320}
 // Easy, normal and strict detection.
 const LEVELS=[{gas:-.06,thumb:.85,pinch:.4},{gas:0,thumb:1,pinch:.34},{gas:.1,thumb:1.15,pinch:.28}]

 // World landmarks are metres around the hand centre and are the most reliable.
 // Without them, image points are used with depth in the same units as width.
 function points(image,world,ratio=.75){
  if(world&&world.length===21)return world.map(p=>[p.x,p.y,p.z])
  return image.map(p=>[p.x,p.y*ratio,p.z||0])
 }
 // grip: 0 for an open hand, 1 for a tight fist. thumb: how far the thumb tip sits past the index
 // knuckle, in palm widths (negative when tucked over the fingers). pinch: thumb to index tip gap.
 function shape(pts){
  const palm=gap(pts[0],pts[9]),width=gap(pts[5],pts[17])
  if(!(palm>1e-5&&width>1e-5))return null
  let curl=0
  for(const [m,p,q,t,w] of FINGERS){
   const chain=gap(pts[m],pts[p])+gap(pts[p],pts[q])+gap(pts[q],pts[t])
   if(chain>1e-6)curl+=w*clamp01((1-gap(pts[t],pts[m])/chain)/.6)
  }
  const across=sub(pts[5],pts[17])
  return {curl,thumb:dot(sub(pts[4],pts[5]),across)/(width*width),pinch:gap(pts[4],pts[8])/palm}
 }
 function limits(cfg){
  const s=LEVELS[cfg.grip===0||cfg.grip===2?cfg.grip:1]
  // A grip a little looser than the calibration pose still counts as gas.
  const gasOn=cfg.base>.3?Math.min(.66,Math.max(.34,cfg.base-.12+s.gas*.6)):.48+s.gas
  return {
   gasOn,gasOff:Math.max(.34,gasOn-.12),brakeOn:.2,brakeOff:.3,
   thumbOn:s.thumb,thumbOff:s.thumb-.3,pinchOn:s.pinch,pinchOff:s.pinch+.1,armed:.35
  }
 }
 // Waits for a change to hold for a set time before accepting it.
 function latch(){
  let state=false,since=-1
  const f=(want,now,rise,fall)=>{
   if(want===state){since=-1;return state}
   if(since<0)since=now
   if(now-since>=(want?rise:fall)){state=want;since=-1}
   return state
  }
  f.get=()=>state
  return f
 }
 function reader(){
  const gas=latch(),open=latch(),act=latch()
  let smooth=[],seen=-1e9,boostUntil=0,out={gas:false,brake:false,boost:false,grip:0,hands:[],limits:limits({})}
  return {
   reset(){smooth=[];seen=-1e9;boostUntil=0;out={gas:false,brake:false,boost:false,grip:0,hands:[],limits:limits({})};gas(false,0,0,0);open(false,0,0,0);act(false,0,0,0)},
   // shapes: results of shape() for the visible hands, in any order.
   update(shapes,now,cfg={}){
    const L=limits(cfg)
    if(!shapes.length){
     if(now-seen<TIME.hold)return out
    }else seen=now
    if(smooth.length!==shapes.length)smooth=[]
    const hands=shapes.map((s,i)=>smooth[i]=smooth[i]?{curl:mix(smooth[i].curl,s.curl,.6),thumb:mix(smooth[i].thumb,s.thumb,.7),pinch:mix(smooth[i].pinch,s.pinch,.8)}:{...s})
    const live=hands.length>0,grip=live?Math.max(...hands.map(h=>h.curl)):0
    const wantGas=live&&grip>=(gas.get()?L.gasOff:L.gasOn)
    const held=act.get(),boostStyle=cfg.boost||'both'
    const thumbOut=hands.map(h=>boostStyle!=='pinch'&&h.curl>=L.armed&&h.thumb>=(held?L.thumbOff:L.thumbOn))
    const pinched=hands.map(h=>boostStyle!=='thumb'&&h.curl<.5&&h.pinch<=(held?L.pinchOff:L.pinchOn))
    const wantAct=thumbOut.some(Boolean)||pinched.some(Boolean)
    // A pinch or thumb flick is never an open palm.
    const wantOpen=live&&!wantAct&&grip<(open.get()?L.brakeOff:L.brakeOn)
    const isOpen=open(wantOpen,now,TIME.openOn,TIME.openOff),isAct=act(wantAct,now,TIME.actOn,TIME.actOff),isGas=gas(wantGas,now,TIME.gasOn,TIME.gasOff)
    // A quick flick still gives a useful burst of boost.
    if(isAct&&!out.act)boostUntil=now+TIME.boostMin
    const action=isAct||(!cfg.swap&&now<boostUntil)
    const boost=cfg.swap?isOpen:action,brake=cfg.swap?action:isOpen
    out={gas:isGas&&!brake&&!boost,brake,boost:boost&&!brake,act:isAct,grip,limits:L,
     hands:hands.map((h,i)=>({curl:h.curl,thumb:thumbOut[i],pinch:pinched[i]}))}
    return out
   }
  }
 }
 const api={points,shape,limits,reader,TIME}
 if(typeof module!=='undefined')module.exports=api
 return api
})()
