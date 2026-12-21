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
const hand={gas:false,active:false,axis:0,brake:false,boost:false,last:0,confidence:0}
let sent=0,prior=0,priorAt=0,lag=0,spread=0
let worker,ready,busy,lastFrame,stable,neutral,filteredAngle,openFrames,pinchFrames,loadingTimer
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
 hand.active=hand.gas=hand.brake=hand.boost=false;hand.axis=hand.last=0
 camBox.hidden=true;document.body.classList.remove('setup');document.body.append(camBox)
}
function calibration(){
 priorAt=spread=0;stable=neutral=openFrames=pinchFrames=0;filteredAngle=euro(1.35,3.3)
 hand.axis=0;hand.last=0;hand.gas=hand.brake=hand.boost=false
 const setup=options.hands===1?'Hold one fist still near the centre for 1.5 seconds, then move it sideways.':'Hold two loose fists level and shoulder-width apart for 1.5 seconds. Tilt to steer.'
 $('latency').textContent=''
 modal('align','AI WHEEL　 /　 LOCAL CAMERA','Find centre',setup+(options.manual?' Close your hand(s) to accelerate. Relax to coast.':'')+(options.swap?' Open to boost, pinch to brake.':' Open to brake, pinch to boost.'),'Use keys / touch',()=>{stopWheel();resume()},'Garage',garage)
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
function processHands(h,now){
 ctx.clearRect(0,0,320,240)
 const p=h.map(a=>[0,5,9,13,17].reduce(([x,y],i)=>[x+(1-a[i].x)*64,y+a[i].y*48],[0,0])).sort((a,b)=>a[0]-b[0])
 for(const a of h){
  ctx.strokeStyle='#61e5ff';ctx.lineWidth=2
  for(const chain of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]){
   ctx.beginPath()
   for(const i of chain)ctx.lineTo(320-320*a[i].x,240*a[i].y)
   ctx.stroke()
  }
  for(const j of a){
   ctx.beginPath();ctx.arc(320-320*j.x,240*j.y,3,0,7);ctx.fillStyle='#b1ffec';ctx.fill()
  }
 }
 const single=options.hands===1
 if(p.length!==options.hands||(!single&&p[1][0]-p[0][0]<38)){
  hand.gas=false;stable=openFrames=pinchFrames=0;$('signal').textContent=single?'SHOW ONE HAND':'SHOW TWO HANDS';return
 }
 const [[x,y],[u,v]=[x,y]]=p,ratio=(video.videoHeight||480)/(video.videoWidth||640)*4/3
 const angle=single?(x-160)/155:Math.atan2((v-y)*ratio,u-x)
 const radius=single?43:Math.hypot(v-y,u-x)*.5
 ctx.save();ctx.translate((x+u)/2,(y+v)/2);ctx.rotate(single?angle-neutral:angle)
 ctx.strokeStyle='#d6ff45';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,radius,0,7);ctx.moveTo(-radius,0);ctx.lineTo(radius,0);ctx.moveTo(0,0);ctx.lineTo(0,radius);ctx.stroke();ctx.restore()
 if(mode==='align'){
  const off=abs(angle)>(single?.38:.23)
  if(!stable||off||abs(angle-neutral)>.1){neutral=angle;stable=now;spread=0}
  spread=lerp(spread,abs(angle-neutral),.14);neutral=lerp(neutral,angle,.15)
  $('signal').textContent=off?(single?'CENTRE YOUR HAND':'LEVEL YOUR HANDS'):'HOLD　'+Math.min(100,Math.floor((now-stable)/15))+'%'
  if(now-stable>=1500){document.body.append(camBox);document.body.classList.remove('setup');hand.last=now;resume();if(video.paused)video.play().catch(()=>{if(hand.active)cameraError('preview')})}
  return
 }
 hand.last=now
 let a=filteredAngle(angle-neutral,now*.001)
 const dt=now-priorAt,slope=(a-prior)/Math.max(12,dt)
 priorAt=now;prior=a
 if(options.predict&&dt>0&&dt<200)a+=clamp(slope*Math.min(lag*.55,48),-.07,.07)
 const dead=Math.max(options.deadzone*PI/180,Math.min(.075,spread*2.4))
 const range=single?.61:options.range*PI/180
 hand.axis=Math.sign(a)*clamp((abs(a)-dead)*options.sensitivity*.01/(range-dead),0,1)
 const dist=(m,i,j)=>Math.hypot(m[i].x-m[j].x,(m[i].y-m[j].y)*ratio*.75)
 const open=h.every(m=>[8,12,16,20].filter(j=>dist(m,j,0)>dist(m,j-2,0)*1.16).length>=3)
 const fist=h.every(m=>[8,12,16,20].filter(j=>dist(m,j,0)<dist(m,j-2,0)*.96).length>=3)
 const pinch=!fist&&h.every(m=>dist(m,4,8)<.35*dist(m,5,17))
 openFrames=open?openFrames+1:0;pinchFrames=pinch?pinchFrames+1:0
 const pinching=pinchFrames>=2,opening=!pinching&&openFrames>=2
 hand.boost=options.swap?opening:pinching;hand.brake=options.swap?pinching:opening
 hand.gas=fist&&!hand.brake&&!hand.boost
 $('signal').textContent=hand.brake?'BRAKE':hand.boost?'BOOST':hand.gas&&options.manual?'GAS':'STEER　'+Math.round(hand.axis*100)+'%'
}
function track(now){
 if(!hand.active||mode==='paused'||document.hidden)return
 const interval=localTracker?83:quality===0?55:40
 if(ready&&!busy&&video.readyState>=2&&lastFrame!==video.currentTime&&now-sent>=interval){
  sent=performance.now();busy=true;lastFrame=video.currentTime
  const owner=worker,id=session
  if(localTracker){
   try{incoming(localTracker.detectForVideo(video,sent).landmarks)}
   catch(e){cameraError('tracking',e.message);return}
  }else{
   stall=setTimeout(()=>{if(owner===worker&&session===id)compatibility(id)},9000)
   createImageBitmap(video).then(frame=>{
    if(owner!==worker||id!==session){frame.close();return}
    try{owner.postMessage(frame,[frame])}catch(e){frame.close();throw e}
   }).catch(()=>{if(id===session&&owner===worker)compatibility(id)})
  }
 }
 if(mode==='run'&&now-hand.last>300){
  hand.gas=false;hand.axis*=.8;hand.brake=true;hand.boost=false;trackingStatus('TRACKING LOST')
  if(now-hand.last>950)calibration()
 }
}
window.addEventListener('pagehide',()=>{if(hand.active)garage()})
