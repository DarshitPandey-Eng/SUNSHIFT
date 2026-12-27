// Relay shares the traffic simulation, with separate clocks and records.
let relay=false
function relayStep(){
 const f=flow
 if(elapsed>=f.deadline&&player.s<END){finishTraffic();return true}
 const stage=f.splits.length+1
 if(player.s<stage*1600)return false
 const clean=penalty===f.lastHit
 f.lastHit=penalty
 f.splits.push({time:elapsed,clean})
 if(stage<3){
  const gain=clean?29:25
  f.deadline+=gain
  notify((clean?'CLEAN STAGE':'CHECKPOINT')+'  +'+gain+'s')
  beep(480,.25,890)
 }
 return false
}
function relayReport(){
 const table=document.createElement('div')
 table.className='splits'
 table.innerHTML=flow.splits.map((r,i)=>'<div><small>STAGE 0'+(i+1)+'</small><b>'+format(r.time-(flow.splits[i-1]?.time||0))+'</b>'+(r.clean?'Clean':'Contact')+'</div>').join('')
 $('copy').append(table)
}
const duskSky=new T.Color(0x282053),duskFog=new T.Color(0xed808d)
let lightStep=-1,lightCourse=-1,twilight=0
function horizonLight(){
 const day=course!==1&&course!==5
 const x=mode==='run'&&options.cycle&&day&&!lab?player.s/END:0
 const factor=endless?(.5-.5*cos(x*PI*2)):clamp(x*1.36-.18,0,1)
 const level=Math.round(factor*120)
 if(lightCourse===course&&level===lightStep)return
 lightCourse=course;lightStep=level;twilight=level/120
 const u=sky.material.uniforms,r=route()
 u.zenith.value.setHex(r.sky).lerp(duskSky,twilight)
 u.haze.value.setHex(r.haze).lerp(duskFog,twilight)
 u.night.value=day?.68*twilight:1
 scene.fog.color.copy(u.haze.value)
 sun.intensity=course===1?.52:.86-.40*twilight
 ambient.intensity=course===1?.74:.96-.21*twilight
}
const corner=document.createElement('div')
corner.id='corner';corner.hidden=true;$('hud').append(corner)
let guideTime=-1
function driverGuide(){
 if(!options.guide||lab||keys.KeyZ||count>0||player.v<18){corner.hidden=true;return}
 if(elapsed>=guideTime&&elapsed-guideTime<.09)return
 guideTime=elapsed
 const p=player
 let peak=0,dist=0
 for(let i=12;i<Math.min(165,p.v*2.2)&& (endless||p.s+i<END);i+=6){
  const k=bend(p.s+i)
  if(abs(k)>abs(peak)){peak=k;dist=i}
 }
 corner.hidden=abs(peak)<.005
 if(corner.hidden)return
 const safe=Math.sqrt(19*route().grip/abs(peak))
 const slow=p.v>safe+3
 corner.classList.toggle('slow',slow)
 corner.textContent=(peak<0?'↰ LEFT':'↱ RIGHT')+'   '+(Math.round(dist/5)*5)+' m'+(slow?'  •  LIFT':'')
}
// Glass effects run on a small canvas, independently of the steering detector.
const glass=document.createElement('canvas'),glassBrush=glass.getContext('2d')
glass.id='glass';glass.width=800;glass.height=320;glass.hidden=true
$('hud').prepend(glass)
const glassDrops=Array.from({length:180},(_,i)=>({x:i*193%800,y:i*113%320,t:i*.618%1,r:.6+i%5*.26}))
let lastGlass=-1
function rainGlass(now){
 const wet=course===1&&viewIndex===1&&!keys.KeyZ&&quality>0&&options.motion&&mode==='run'
 glass.hidden=!wet
 if(!wet||now-lastGlass<42)return
 lastGlass=now
 const t=elapsed,wipe=1.02-1.22*cos(t*3.7),c=glassBrush
 c.clearRect(0,0,800,320)
 c.save()
 c.beginPath();c.moveTo(112,18);c.lineTo(690,18);c.lineTo(780,302);c.lineTo(20,302);c.closePath()
 c.rect(569,96,-203,-78);c.clip('evenodd')
 if(!tunnel(player.s)){
  c.fillStyle='#ccf4ff80'
  for(const d of glassDrops){
   const y=(d.y+t*15)%320
   const a=Math.atan2(340-y,d.x-280)
   if(a<wipe&&a>0&&Math.hypot(340-y,d.x-280)<355)continue
   if((t*.45+d.t)%1>.6)continue
   c.beginPath();c.ellipse(d.x,y,d.r,d.r*1.4,.2,0,PI*2);c.fill()
  }
  c.translate(280,340);c.rotate(-wipe)
  c.strokeStyle='#101624';c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.lineTo(170,0);c.stroke()
  c.lineWidth=7;c.beginPath();c.moveTo(110,0);c.lineTo(352,0);c.stroke()
 }
 c.restore()
}
