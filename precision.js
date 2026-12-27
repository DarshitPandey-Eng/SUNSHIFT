// Steering response is independent of the camera pedal scheme.
const profiles=[
 {name:'Comfortable',range:40,dead:4,smooth:84,fast:11,rate:55,grip:1.18,follow:7.2},
 {name:'Sport',range:28,dead:2,smooth:48,fast:4,rate:112,grip:1.55,follow:10.8},
 {name:'Competitive',range:20,dead:1,smooth:26,fast:2,rate:185,grip:1.76,follow:13}
]
function responseProfile(){return profiles[options.precision]||profiles[1]}
function useProfile(i){
 const p=profiles[i]
 options.precision=i;options.range=p.range;options.deadzone=p.dead;options.sensitivity=100
 applySettings()
}
let telemetry
function resetCapture(){
 telemetry={history:[],samples:0,t0:performance.now(),fps:0,width:options.captureMode===1?384:options.captureMode===2?768:640,slow:0,fast:0,frameTime:0,wait:false,ms:0,latest:0}
}
function measureCapture(now){
 const t=telemetry
 if(!t)return
 if(lag>0&&lag<400){
  t.history.push(lag);if(t.history.length>36)t.history.shift()
  if(t.history.length>=12&&t.samples%10===0){
   const sorted=t.history.slice().sort((a,b)=>a-b)
   t.p90=Math.round(sorted[Math.floor(.9*sorted.length)])
   t.advice=t.p90>68?'Quick turns':t.p90<29?'Extra detail':'Adaptive'
  }
 }
 t.samples++
 if(now-t.t0>=800){
  t.fps=Math.round(t.samples*1000/(now-t.t0));t.samples=0;t.t0=now
 }
 t.frameTime=sent;t.wait=false
 t.slow=lag>55?t.slow+1:0
 t.fast=lag<29?t.fast+1:0
 if(t.slow>=4||t.fast>=65){
  t.width=clamp(t.width+(t.slow?-128:128),384,[640,384,768][options.captureMode]||640)
  t.fast=t.slow=0
 }
}
const capture=typeof OffscreenCanvas!=='undefined'&&typeof OffscreenCanvas.prototype.transferToImageBitmap==='function'?new OffscreenCanvas(384,288):document.createElement('canvas'),captureCtx=capture.getContext('2d',{alpha:false})
function freshFrame(){
 const w=Math.min(telemetry.width,video.videoWidth)
 if(!w||w===video.videoWidth)return video
 const h=Math.max(1,Math.round(w*video.videoHeight/video.videoWidth))
 if(w!==capture.width||h!==capture.height){capture.width=w;capture.height=h}
 captureCtx.drawImage(video,0,0,w,h)
 return capture
}
function sampleApplied(){
 if(!telemetry?.wait)return
 telemetry.wait=false
 const ms=performance.now()-telemetry.frameTime
 telemetry.ms=Math.round(ms)
 telemetry.latest=performance.now()
}
let lab=null
const stations=[[-2.6,85],[2.6,153],[-2.6,221],[0,298],[4.15,361],[-.5,423],[-4,510],[3.9,589],[-3.95,683]]
function stageName(i){return ['Slalom','Lane changes','Evasive turns'][Math.min(2,Math.floor(i/3))]}
function openLab(){
 const buttons=profiles.map((p,i)=>'<button data-preset="'+i+'" class="'+(i===options.precision?'selected':'')+'">'+p.name+'<small>'+p.range+'°</small></button>').join('')
 modal('driver','PRECISION   /   720 M','Steering lab',
 '<p>Follow the mint lines between the cones. The car holds 108 km/h so you can focus on steering. The last three openings appear late.</p><main class="presets">'+buttons+'</main><p id="presetHint">Select a preset to reset its range and sensitivity. Your current settings are used otherwise.</p><button id="compare">Try keys or touch</button>',
 'AI Wheel',()=>startLab(true),'Garage',garage)
 for(const b of document.querySelectorAll('[data-preset]'))b.onclick=()=>{
  useProfile(+b.dataset.preset)
  for(const o of document.querySelectorAll('[data-preset]'))o.classList.toggle('selected',o===b)
  $('presetHint').textContent=responseProfile().name+' saved. Full steering at '+options.range+'°, dead zone '+options.deadzone+'°.'
 }
 $('compare').onclick=()=>startLab(false)
}
$('lab').onclick=openLab
function startLab(camera){
 lab={index:0,cleared:0,under:0,over:0,loss:0,handGap:false,samples:[],}
 begin(camera)
}
const markers=[]
function marker(){
 const g=new T.Group(),orange=new T.MeshBasicMaterial({color:0xff5720}),stripe=new T.MeshBasicMaterial({color:0xfafffc}),mint=new T.MeshBasicMaterial({color:0x6dffca})
 for(const d of [-1,1]){
  const x=2.07*d
  box(g,0x202335,x,.065,0,.67,.13,.67)
  part(g,new T.CylinderGeometry(.055,.28,.92,8),orange,x,.58,0)
  part(g,new T.CylinderGeometry(.14,.19,.18,8),stripe,x,.64,0)
  box(g,mint,x,.04,1.4,.13,.04,2.6)
 }
 box(g,mint,0,.043,0,4.12,.038,.2)
 const barrier=new T.Group()
 box(barrier,0x222e42,0,.6,0,8.1,1.2,.38)
 for(let i=-4;i<=4;i++){
  const slash=box(barrier,orange,i*.88,.62,.225,.37,1.1,.052)
  slash.rotation.z=-.44
 }
 for(const x of [-3.7,0,3.7])box(barrier,stripe,x,1.29,0,.42,.2,.22)
 g.add(barrier);g.userData.barrier=barrier
 g.visible=false;scene.add(g);return g
}
function showMarkers(){
 for(const g of markers)g.visible=false
 if(!lab||mode!=='run')return
 for(let j=0;j<3;j++){
  const i=lab.index+j,station=stations[i]
  if(!station||station[1]-player.s>(i>=6?46:150))continue
  const g=markers[j]??(markers[j]=marker())
  g.visible=true;orient(g,station[1],station[0])
  g.userData.barrier.visible=i>=6
  g.userData.barrier.position.x=-Math.sign(station[0])*6.18
 }
}
function labTick(dt){
 const l=lab,p=player
 if(hand.active&&hand.partial&&!l.handGap)l.loss++
 l.handGap=!!hand.partial
 if(hand.active&&telemetry?.latest&&telemetry.latest!==l.last){
  l.last=telemetry.latest;l.samples.push(telemetry.ms)
 }
 const station=stations[l.index]
 if(station&&p.s>=station[1]){
  const error=p.x-station[0]
  const pass=abs(error)<1.05
  if(pass)l.cleared++
  else if(Math.sign(error)===Math.sign(station[0]-(stations[l.index-1]?.[0]||0)))l.over++
  else l.under++
  notify(pass?'CLEAN':'MISSED',.56);beep(pass?650:175,.1,pass?930:90)
  l.index++
 }
 if(p.s>=720)finishLab()
}
function labHud(){
 const l=lab,next=stations[l.index],gap=next?next[1]-player.s:0
 $('rank').textContent=l.cleared+' / 9'
 $('gap').textContent=stageName(l.index).toUpperCase()
 $('remaining').textContent=Math.ceil(720-player.s)+' m'
 $('progress').firstElementChild.style.width=player.s/720*100+'%'
 $('goal').hidden=true
 $('warning').hidden=true
 $('notice').textContent=count>0?Math.ceil(count):expiry>elapsed?msg:!next?'FINISH':l.index>=6&&gap>46?'GET READY':(next[0]-player.x>1?'RIGHT':player.x-next[0]>1?'LEFT':'HOLD')+'  '+Math.ceil(gap)+' m'
 const percent=x=>Math.round(x*100)+'%'
 $('labRead').textContent=hand.active?(options.hands===1?'HAND '+percent(hand.raw/.61):'TILT '+Math.round(hand.raw*180/PI)+'°')+'  ·  WHEEL '+percent(steering):'STEERING  '+percent(steering)
 $('labMotion').textContent='LATERAL '+(player.lateral>0?'+':'')+player.lateral.toFixed(1)+' m/s'
 $('labTime').textContent=hand.active?(hand.partial?'PARTIAL TRACKING':(telemetry?.fps||'–')+' Hz  ·  '+(telemetry?.ms||'–')+' ms to physics'):'KEYS / TOUCH'
}
function finishLab(){
 const l=lab,cam=hand.active
 stopWheel();showLabResult()
 function showLabResult(){
  const values=l.samples.sort((a,b)=>a-b),median=values[Math.floor(values.length/2)]
  const i=options.precision
  let next=i,tip='Keep this steering profile and practise the missed openings.'
  if(!cam)tip='Try the same course with AI Wheel to compare your control.'
  else if(median>100)tip='Camera processing exceeded 100 ms on typical frames. Try Performance graphics and brighter lighting.'
  else if(l.loss>=3)tip='Tracking dropped repeatedly. Keep both wrists in view during turns.'
  else if(l.over>l.under&&l.over>=2&&i>0){next=i-1;tip='You often went past the opening. Try a wider steering range.'}
  else if(l.under>l.over&&l.under>=2&&i<2){next=i+1;tip='You often fell short. Try a shorter steering range.'}
  else if(l.cleared===9)tip='All nine openings cleared. Keep your current settings.'
  modal('finish','STEERING LAB   /   '+(cam?responseProfile().name.toUpperCase():'MANUAL'),l.cleared+' / 9 clean',
   '<p>'+tip+'</p>'+(cam?'<p>'+ (median?median+' ms median from frame sampling to physics. ':'')+l.loss+' tracking gaps.</p>':'')+(next!==i?'<button id="adopt">Apply '+profiles[next].name+'</button>':''),
   'Try again',()=>startLab(cam),'Garage',garage)
  if($('adopt'))$('adopt').onclick=()=>{useProfile(next);$('adopt').textContent='Saved';$('adopt').disabled=true}
 }
}
