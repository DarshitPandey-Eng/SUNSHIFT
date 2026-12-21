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
function stopWheel(){
 clearTimeout(loadingTimer);worker?.terminate();worker=null
 video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null
 hand.active=ready=busy=hand.gas=hand.brake=hand.boost=false;hand.axis=hand.last=0
 camBox.hidden=true;document.body.classList.remove('setup');document.body.append(camBox)
}
function calibration(){
 priorAt=spread=0;stable=neutral=openFrames=pinchFrames=0;filteredAngle=euro(1.35,3.3)
 hand.axis=0;hand.last=0;hand.gas=hand.brake=hand.boost=false
 const setup=options.hands===1?'Hold one fist still near the centre for 1.5 seconds, then move it sideways.':'Hold two loose fists level and shoulder-width apart for 1.5 seconds. Tilt to steer.'
 $('latency').textContent=''
 modal('align','AI WHEEL　 /　 LOCAL CAMERA','Find centre',setup+(options.manual?' Close your hand(s) to accelerate. Relax to coast.':'')+(options.swap?' Open to boost, pinch to brake.':' Open to brake, pinch to boost.'),'Use keys / touch',()=>{stopWheel();resume()},'Garage',garage)
 $('copy').append(camBox);camBox.hidden=false;document.body.classList.add('setup');$('signal').textContent=ready?'SHOW HANDS':'STARTING CAMERA'
}
function wheelError(){
 stopWheel()
 modal('error','CAMERA OFF','Try another input','Use localhost or HTTPS, allow camera access and check that the camera is free. Keyboard and touch are available immediately.','Use keys / touch',resume,'Garage',garage)
}
async function enableWheel(){
 hand.active=true;calibration()
 let owner
 try{
  owner=worker=new Worker('tracker.js')
  owner.onerror=()=>{if(worker===owner)wheelError()}
  owner.onmessage=({data})=>{
   if(worker!==owner)return
   busy=false
   if(data==='ready'){ready=true;return}
   if(typeof data==='string'){console.warn(data);wheelError();return}
   lag=performance.now()-sent
   $('latency').textContent='INFERENCE LOOP  '+Math.round(lag)+' ms'
   processHands(data,performance.now())
  }
  owner.postMessage(null)
  loadingTimer=setTimeout(()=>{if(worker===owner&&!ready)wheelError()},20000)
  const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false})
  if(owner!==worker){stream.getTracks().forEach(t=>t.stop());return}
  video.srcObject=stream;lastFrame=-1;await video.play()
 }catch{if(!owner||owner===worker)wheelError()}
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
  if(now-stable>=1500){document.body.append(camBox);document.body.classList.remove('setup');hand.last=now;resume()}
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
 if(!hand.active||mode==='paused')return
 if(ready&&!busy&&video.readyState>=2&&lastFrame!==video.currentTime){
  sent=performance.now();busy=true;lastFrame=video.currentTime;const owner=worker
  createImageBitmap(video).then(frame=>{if(owner===worker)owner.postMessage(frame,[frame]);else frame.close()}).catch(()=>{if(owner===worker)wheelError()})
 }
 if(mode==='run'&&now-hand.last>300){
  hand.gas=false;hand.axis*=.8;hand.brake=true;hand.boost=false;$('signal').textContent='TRACKING LOST'
  if(now-hand.last>950)calibration()
 }
}
