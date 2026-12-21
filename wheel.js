// One Euro filter. Sample timestamps are in seconds.
function euro(minCutoff,beta){
 let last,filtered,velocity=0,time
 return (x,t)=>{
  if(time===undefined||t-time>.45){time=t;velocity=0;return last=filtered=x}
  const dt=clamp(t-time,.001,.4),alpha=f=>1/(1+1/(2*PI*f*dt))
  velocity=lerp(velocity,(x-last)/dt,alpha(1))
  time=t;last=x
  return filtered=lerp(filtered,x,alpha(minCutoff+beta*abs(velocity)))
 }
}
const camBox=$('cam'),video=camBox.querySelector('video'),ctx=$('overlay').getContext('2d')
const hand={gas:false,active:false,axis:0,brake:false,boost:false,last:0,steered:0,confidence:0}
let sent=0,prior=0,priorAt=0,lag=0,spread=0,calib=0,gripBase=0
const reader=Gestures.reader()
let worker,ready,busy,lastFrame,stable,neutral,filteredAngle,loadingTimer
let session=0,localTracker=null,controller=null,stall,previewTimer
function disposeEngine(){
 clearTimeout(loadingTimer);clearTimeout(stall)
 worker?.terminate();worker=null
 controller?.abort();controller=null
 localTracker?.close();localTracker=null
 ready=busy=false
}
function stopWheel(){
 session++;disposeEngine();clearTimeout(previewTimer)
 video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null
 hand.active=hand.gas=hand.brake=hand.boost=false;hand.axis=hand.last=hand.steered=0;reader.reset()
 camBox.hidden=true;document.body.classList.remove('setup');document.body.append(camBox)
}
function calibration(){
 priorAt=spread=calib=0;stable=neutral=0;filteredAngle=euro(1.35,3.3);reader.reset()
 hand.axis=0;hand.last=hand.steered=0;hand.gas=hand.brake=hand.boost=false
 const setup=options.hands===1?'Hold one fist still near the centre for 1.5 seconds, then move it sideways.':'Hold two loose fists level and shoulder-width apart for 1.5 seconds. Tilt to steer.'
 $('latency').textContent=''
 modal('align','AI WHEEL　 /　 LOCAL CAMERA','Find centre',setup+(options.manual?' Grip to accelerate.':'')+(options.swap?' Open your palms to boost':' Open your palms to brake')+(options.boost==='pinch'?(options.swap?', pinch to brake.':', pinch to boost.'):options.swap?', give a thumbs-up to brake.':', give a thumbs-up from your fist to boost.'),'Use keys / touch',()=>{stopWheel();resume()},'Garage',garage)
 $('copy').append(camBox);camBox.hidden=false;document.body.classList.add('setup');$('signal').textContent=ready?'SHOW HANDS':'WAITING FOR CAMERA'
}
function cameraError(reason,details=''){
 const info={
  protocol:['Open the secure site','Open the HTTPS game address directly or use the local launcher.'],
  frame:['Open in a new tab','This preview cannot access the camera. Open the game directly in a browser tab.'],
  NotAllowedError:['Permission blocked','Allow camera access for this site in the browser and in your device privacy settings.'],
  NotReadableError:['Camera busy','Close other apps or tabs using this camera, then retry.'],
  NotFoundError:['No camera found','Connect or enable a camera and retry.'],
  preview:['Video unavailable','The camera did not supply a live video stream. Try another camera or browser.'],
  tracking:['Tracking unavailable','Camera access worked. The hand tracker could not start.'],
  ended:['Camera disconnected','The video stream stopped. Reconnect the camera or check your browser settings.']
 }[reason]||['Camera unavailable','Check that your browser can start video capture.']
 stopWheel()
 modal('error','AI WHEEL　 /　 '+(reason==='tracking'?'HAND TRACKING':'CAMERA'),info[0],info[1]+'<p id="problem"></p><button id="useKeys">Continue with keys or touch</button>','Retry',enableWheel,'Garage',garage)
 $('problem').textContent=String(details).slice(0,240)
 $('useKeys').onclick=resume
 if(reason==='frame'){
  const a=document.createElement('a');a.href=location.href;a.target='_blank';a.rel='noopener';a.textContent='Open game in new tab ↗';a.style.color='var(--lime)';$('problem').append(a)
 }
}
function trackingStatus(text){
 if(text!==$('signal').textContent)$('signal').textContent=text
}
function incoming(data){
 clearTimeout(stall);busy=false
 if(mode!=='run'&&mode!=='align')return
 lag=performance.now()-sent
 $('latency').textContent=(localTracker?'COMPATIBILITY':'WORKER')+' • '+Math.round(lag)+' ms'
 processHands(data,performance.now())
}
function startTracking(owner){
 const id=session
 function fallback(e){
  if(id!==session||worker!==owner)return
  console.warn('Worker tracking failed',e)
  compatibility(id)
 }
 try{
  owner=worker=new Worker(new URL('tracker.js',document.baseURI))
  owner.onerror=e=>{e.preventDefault();fallback(e.message)}
  owner.onmessageerror=()=>fallback('Unreadable worker response')
  owner.onmessage=({data})=>{
   if(id!==session||owner!==worker)return
   if(data.progress){trackingStatus(data.progress);return}
   if(data.error){
    if(/\.bin (returned|is incomplete)/.test(data.error))cameraError('tracking',data.error)
    else fallback(data.error)
    return
   }
   if(data==='ready'){clearTimeout(loadingTimer);ready=true;trackingStatus('SHOW HANDS');return}
   incoming(data)
  }
  loadingTimer=setTimeout(()=>fallback('Worker startup timed out'),90000)
  owner.postMessage(null)
 }catch(e){compatibility(id)}
}
async function compatibility(id){
 if(id!==session)return
 disposeEngine()
 trackingStatus('Switching to compatibility mode…')
 controller=new AbortController()
 const signal=controller.signal
 loadingTimer=setTimeout(()=>{if(id===session)cameraError('tracking','Model loading timed out. Check your connection and retry.')},90000)
 try{
  const {loadTracker}=await import('./vision-loader.mjs')
  if(id!==session)return
  const local=await loadTracker(t=>{if(id===session)trackingStatus(t)},signal)
  if(id!==session){local.close();return}
  clearTimeout(loadingTimer);localTracker=local;ready=true;trackingStatus('SHOW HANDS')
 }catch(e){if(id===session)cameraError('tracking',e.message)}
}
async function enableWheel(){
 stopWheel();const id=session
 if(!isSecureContext||!navigator.mediaDevices?.getUserMedia){cameraError('protocol');return}
 if(self!==top&&document.featurePolicy?.allowsFeature('camera')===false){cameraError('frame');return}
 hand.active=true;calibration()
 try{
  let stream
  try{
   stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30},facingMode:{ideal:'user'}},audio:false})
  }catch(e){
   if(id!==session)return
   if(e.name!=='OverconstrainedError')throw e
   stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false})
  }
  if(id!==session){stream.getTracks().forEach(t=>t.stop());return}
  const cameraTrack=stream.getVideoTracks()[0]
  if(!cameraTrack){stream.getTracks().forEach(t=>t.stop());cameraError('NotFoundError');return}
  cameraTrack.onended=()=>{if(id===session)cameraError('ended')}
  video.muted=true;video.playsInline=true;video.srcObject=stream;lastFrame=-1;sent=0
  trackingStatus('OPENING VIDEO')
  previewTimer=setTimeout(()=>{if(id===session)cameraError('preview')},15000)
  await video.play()
  if(id!==session)return
  clearTimeout(previewTimer);trackingStatus('CAMERA READY • LOADING AI')
  if(typeof Worker==='undefined'||typeof createImageBitmap!=='function'||typeof OffscreenCanvas==='undefined')compatibility(id)
  else startTracking()
 }catch(e){if(id===session)cameraError(video.srcObject?'preview':e.name,e.message)}
}
const PALM=[0,5,9,13,17],BONES=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]
const gestureConfig=()=>({grip:options.grip,boost:options.boost,swap:options.swap,base:gripBase})
// Camera preview: hand outline tinted by the current action, plus a grip meter on the left edge.
// Fill shows how tightly you grip. The green tick is where gas starts and the red tick is where brake starts.
function drawHands(items,state){
 ctx.clearRect(0,0,320,240)
 const tone=state?.brake?'#ff7a6b':state?.boost?'#ffd84a':state?.gas?'#60ffae':'#61e5ff'
 ctx.lineWidth=2;ctx.strokeStyle=tone
 for(const {m} of items){
  for(const chain of BONES){
   ctx.beginPath()
   for(const i of chain)ctx.lineTo(320-320*m[i].x,240*m[i].y)
   ctx.stroke()
  }
  for(const j of m){ctx.beginPath();ctx.arc(320-320*j.x,240*j.y,3,0,7);ctx.fillStyle='#b1ffec';ctx.fill()}
 }
 if(!state)return
 const L=state.limits,top=34,span=172
 ctx.fillStyle='#0b1626d9';ctx.fillRect(6,top-4,14,span+8)
 ctx.fillStyle=tone;ctx.fillRect(9,top+span*(1-state.grip),8,span*state.grip)
 for(const [v,c] of [[L.gasOn,'#60ffae'],[L.brakeOn,'#ff7a6b']]){ctx.fillStyle=c;ctx.fillRect(4,top+span*(1-v)-1,18,3)}
 const shown=items.filter(i=>i.shape)
 ctx.font='bold 22px Arial';ctx.textAlign='center';ctx.fillStyle='#ffd84a'
 state.hands.forEach((s,i)=>{if(shown[i]&&(s.thumb||s.pinch))ctx.fillText('BOOST',shown[i].x,Math.max(24,shown[i].y-34))})
}
function processHands(res,now){
 const raw=res.landmarks||[],aspect=(video.videoHeight||480)/(video.videoWidth||640),ratio=aspect*4/3
 const items=raw.map((m,i)=>{
  let x=0,y=0
  for(const j of PALM){x+=(1-m[j].x)*64;y+=m[j].y*48}
  return {m,x,y,shape:Gestures.shape(Gestures.points(m,res.world?.[i],aspect))}
 }).sort((a,b)=>a.x-b.x)
 const single=options.hands===1
 const steerable=items.length===options.hands&&(single||items[1].x-items[0].x>=38)
 const state=mode==='run'?reader.update(items.map(i=>i.shape).filter(Boolean),now,gestureConfig()):null
 drawHands(items,state)
 const apply=()=>{if(state){hand.gas=state.gas;hand.brake=state.brake;hand.boost=state.boost}}
 const status=extra=>{
  const tags=[]
  if(state.brake)tags.push('BRAKE')
  else if(state.boost)tags.push(depleted?'BOOST EMPTY':'BOOST')
  else if(state.gas&&options.manual)tags.push('GAS')
  trackingStatus(tags.concat(extra).join(' · '))
 }
 if(!steerable){
  if(mode==='align'){stable=0;calib=0;$('signal').textContent=single?'SHOW ONE HAND':'SHOW TWO HANDS';return}
  // Gestures keep working for the short grace period before tracking counts as lost.
  apply();if(now-hand.steered>250)hand.axis*=.8
  if(state)status([single?'SHOW ONE HAND':'SHOW TWO HANDS'])
  return
 }
 const [{x,y},{x:u,y:v}=items[0]]=items
 const angle=single?(x-160)/155:Math.atan2((v-y)*ratio,u-x)
 const radius=single?43:Math.hypot(v-y,u-x)*.5
 ctx.save();ctx.translate((x+u)/2,(y+v)/2);ctx.rotate(single?angle-neutral:angle)
 ctx.strokeStyle='#d6ff45';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,radius,0,7);ctx.moveTo(-radius,0);ctx.lineTo(radius,0);ctx.moveTo(0,0);ctx.lineTo(0,radius);ctx.stroke();ctx.restore()
 if(mode==='align'){
  const off=abs(angle)>(single?.38:.23)
  const grip=items.reduce((sum,i)=>sum+(i.shape?.curl||0),0)/items.length
  if(!stable||off||abs(angle-neutral)>.1){neutral=angle;stable=now;spread=0;calib=grip}
  spread=lerp(spread,abs(angle-neutral),.14);neutral=lerp(neutral,angle,.15);calib=lerp(calib,grip,.15)
  $('signal').textContent=off?(single?'CENTRE YOUR HAND':'LEVEL YOUR HANDS'):'HOLD　'+Math.min(100,Math.floor((now-stable)/15))+'%'
  if(now-stable>=1500){
   // Your relaxed grip sets where gas starts. Open hands are ignored.
   gripBase=calib>.3?calib:0
   document.body.append(camBox);document.body.classList.remove('setup');hand.last=now;resume();if(video.paused)video.play().catch(()=>{if(hand.active)cameraError('preview')})
  }
  return
 }
 hand.last=hand.steered=now
 let a=filteredAngle(angle-neutral,now*.001)
 const dt=now-priorAt,slope=(a-prior)/Math.max(12,dt)
 priorAt=now;prior=a
 if(options.predict&&dt>0&&dt<200)a+=clamp(slope*Math.min(lag*.55,48),-.07,.07)
 const dead=Math.max(options.deadzone*PI/180,Math.min(.075,spread*2.4))
 const range=single?.61:options.range*PI/180
 hand.axis=Math.sign(a)*clamp((abs(a)-dead)*options.sensitivity*.01/(range-dead),0,1)
 apply()
 status(['STEER '+Math.round(hand.axis*100)+'%'])
}
function track(now){
 if(!hand.active||mode==='paused'||document.hidden)return
 const interval=localTracker?83:quality===0?55:40
 if(ready&&!busy&&video.readyState>=2&&lastFrame!==video.currentTime&&now-sent>=interval){
  sent=performance.now();busy=true;lastFrame=video.currentTime
  const owner=worker,id=session
  if(localTracker){
   try{const found=localTracker.detectForVideo(video,sent);incoming({landmarks:found.landmarks,world:found.worldLandmarks})}
   catch(e){cameraError('tracking',e.message);return}
  }else{
   stall=setTimeout(()=>{if(owner===worker&&session===id)compatibility(id)},9000)
   createImageBitmap(video).then(frame=>{
    if(owner!==worker||id!==session){frame.close();return}
    try{owner.postMessage(frame,[frame])}catch(e){frame.close();throw e}
   }).catch(()=>{if(id===session&&owner===worker)compatibility(id)})
  }
 }
 if(mode==='run'&&now-hand.last>420){
  hand.gas=false;hand.axis*=.8;hand.brake=true;hand.boost=false;trackingStatus('TRACKING LOST')
  if(now-hand.last>1100)calibration()
 }
}
window.addEventListener('pagehide',()=>{if(hand.active)garage()})
