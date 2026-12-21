'use strict'
let rushMode=false,throttle=0,mode='menu',choice=0,solo=false,orbit=0,drag=null,hood=false,muted=false
let depleted=false,player,pack=[],elapsed,count,energy,steering,boosting,braking,drifting,damage,driftMeters,gate,msg='',expiry,ghost=[],replay=[],oldBest,rank,penalty
const keys={},stepSize=1/120
function format(t){
 if(!Number.isFinite(t))return '—'
 const cs=Math.round(100*t)
 return Math.floor(cs/6000)+':'+(cs%6000/100).toFixed(2).padStart(5,'0')
}
const storageKey=()=>rushMode?'sunshift45.rush.'+course+'.'+choice:'sunshift4.'+(current<0?'free':current)+'.'+course+'.'+choice+'.'+Number(solo)
function record(){
 try{return JSON.parse(localStorage.getItem(storageKey()))||{}}catch{return {}}
}
function modal(state,tag,title,copy,button,action,other,callback){
 $('veil').querySelector('.confetti')?.remove();$('veil').dataset.state=state;$('veil').scrollTop=0;mode=state;$('garage').hidden=$('hud').hidden=true;$('veil').hidden=false
 $('heading').textContent=title;$('eyebrow').textContent=tag;$('copy').innerHTML=copy
 $('primary').textContent=button;$('primary').onclick=action;$('secondary').textContent=other;$('secondary').onclick=callback
}
function hideCars(){for(let c of [...models,...rivals,ghostCar])c.group.visible=false}
function garage(){
 $('work').hidden=true;$('selection').hidden=false;stopWheel();hideCars();trackMarks.count=0;mode='menu';orbit=0;drag=null;$('garage').hidden=false;$('hud').hidden=$('veil').hidden=true
 select(0)
}
function select(change){
 hideCars()
 do{choice=(choice+change+fleet.length)%fleet.length}while(change&&!available(choice))
 if(!available(choice))choice=0
 tune(choice)
 profile.choice=choice;saveDriver()
 const f=fleet[choice]
 $('name').textContent=f.name;$('model').textContent=f.type
 $('stats').innerHTML=[['TOP SPEED',Math.min(100,f.top/3)],['LAUNCH',f.acc*6.6],['GRIP',Math.min(f.grip*80,100)]].map(([n,v])=>'<div>'+n+'<span><i style="width:'+v+'%"></i></span></div>').join('')
 $('race').classList.toggle('selected',!solo);$('trial').classList.toggle('selected',solo&&!rushMode)
 $('detail').textContent=solo?'Race your best ghost through three timed sectors. Set a clean first run to create a ghost.':'Draft behind rivals to charge boost. Pass cleanly for another 12%.'
 $('record').textContent='BEST　'+format(record().time)
 $('rush').classList.toggle('selected',rushMode)
 if(rushMode){
  $('detail').textContent='Gold scores more. Cyan refills boost. Chain 24 gates for up to 3× points.'
  $('record').textContent='BEST　'+(record().points||0)+' PTS'
 }
 if(typeof setupControls==='function')setupControls()
 
 $('profile').textContent='LV '+level()+'　★ '+totalStars()
 $('tour').textContent=current<0?'World Tour':'Tour '+(current+1)+'/12'
 $('routeTabs').hidden=$('modes').hidden=current>=0
 $('mission').hidden=current<0
 if(current>=0){
  const ev=events[current]
  $('mission').innerHTML='<small>WORLD TOUR　 /　 '+(current+1)+' OF 12　 ↗</small>'+ev[0]+'　'+starsUI(profile.stars[current])
  $('detail').textContent=ev[4]+' • '+(solo?'Solo':'Sprint')+' • '+starText(current)
 }
 place(models[choice],route().garage,0,0,0,0)
}
$('prev').onclick=()=>select(-1);$('next').onclick=()=>select(1)
$('race').onclick=()=>{rushMode=solo=false;select(0)};$('trial').onclick=()=>{rushMode=false;solo=true;select(0)}
$('rush').onclick=()=>{rushMode=solo=true;select(0)}
$('garage').onpointerdown=e=>{if(!e.target.closest('button,select,input')){drag=e.clientX;$('garage').setPointerCapture(e.pointerId)}}
$('garage').onpointermove=e=>{if(drag!==null){orbit+=(e.clientX-drag)*.009;drag=e.clientX}}
$('garage').onlostpointercapture=()=>drag=null
$('help').onclick=()=>modal('help','QUICK GUIDE','Driving guide','<b>Hold W, ↑, GAS or grip your hands to accelerate.</b> Release to coast. Select Auto in the garage for automatic throttle. Steer with A / D or arrows. Hold S or ↓ to brake. Use Space while turning to drift and B to boost. Follow a rival closely to charge boost. In Gate Rush, aim your car centre between the posts. Gold gives 350 points, cyan gives 150 and boost. Drift or boost through a gate for a bonus.<p>C switches view, Esc pauses, R restarts and M toggles sound. Touch buttons appear on mobile.</p><b>AI wheel</b> uses your camera locally. Tilt two gripped hands like a wheel. A loose fist is enough for gas. Give a thumbs-up from your fist to boost, using either hand. Open your palms to brake. Settings also supports pinch boost, one hand and reversed pedals. A hard turn starts a drift.','Got it',garage,'Drive now',()=>begin(false))
let audio,master,motor,second,engine,wind,shift=0
function soundInit(){
 if(audio){audio.resume();return}
 try{
  audio=new AudioContext();master=audio.createGain();master.connect(audio.destination)
  engine=audio.createGain();engine.gain.value=0
  const delay=audio.createDelay(.4),echo=audio.createGain()
  delay.delayTime.value=.14;echo.gain.value=0
  engine.connect(delay).connect(echo).connect(master);engine.echo=echo
  const filter=audio.createBiquadFilter();filter.frequency.value=470;engine.connect(filter).connect(master)
  motor=audio.createOscillator();motor.type='sawtooth';motor.connect(engine);motor.start()
  second=audio.createOscillator();second.type='triangle';second.connect(engine);second.start()
  const buf=audio.createBuffer(1,audio.sampleRate,audio.sampleRate),samples=buf.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const noise=audio.createBufferSource(),band=audio.createBiquadFilter()
  noise.buffer=buf;noise.loop=true;band.type='bandpass';band.frequency.value=1100
  wind=audio.createGain();wind.gain.value=0;noise.connect(band).connect(wind).connect(master);noise.start()
 }catch{muted=true}
}
function beep(hz,duration=.16,end=hz){
 if(!master||muted)return
 const o=audio.createOscillator(),g=audio.createGain(),s=audio.currentTime
 o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,s+duration);g.gain.value=.08;g.gain.exponentialRampToValueAtTime(.0001,s+duration)
 o.connect(g).connect(master);o.start();o.stop(s+duration)
}
function mix(){
 if(!master)return
 const time=audio.currentTime,live=mode==='run',speed=player?.v||0,gear=Math.min(6,1+Math.floor(speed/12)),pitch=43+speed*1.1+(speed-(gear-1)*12)*4
 engine.echo.gain.setTargetAtTime(live&&tunnel(player.s)?.36:0,time,.08)
 master.gain.setTargetAtTime(muted?0:.67,time,.025)
 motor.frequency.setTargetAtTime(pitch,time,.056);second.frequency.setTargetAtTime(pitch*2.02,time,.05)
 engine.gain.setTargetAtTime(live?(gear!==shift?.012:.046):0,time,.04)
 wind.gain.setTargetAtTime(live?drifting?.23:boosting?.175:speed*.0009+(course===1&&!tunnel(player.s)?.045:0):0,time,.045);shift=gear
}
function begin(cam){
 throttle=0;peak=0;runSettled=false;soundInit();hideCars();stopWheel();trackMarks.count=0;lastSkid=null
 player={s:0,x:0,v:0,lateral:0,yaw:0};elapsed=damage=steering=driftMeters=penalty=0
 boosting=braking=drifting=false;depleted=false;energy=65;gate=1;msg='';expiry=0
 pack=solo?[]:rivals.map((car,i)=>({car,s:9+i*8,x:i%2?2.35:-2.35,v:0,lane:i%2?2.35:-2.35,think:.17*i,driver:drivers[i],finished:false,charge:1,burst:0,passed:false}))
 rank=1+pack.length;const saved=record();oldBest=saved.time||Infinity;ghost=solo?saved.samples||[]:[];replay=[]
 startSkills(saved)
 $('rankLabel').textContent=rushMode?'POINTS':solo?'SECTOR':'POSITION'
 $('touch').hidden=cam||(!matchMedia('(pointer:coarse)').matches&&innerWidth>700)
 if(cam)calibrationStart();else resume()
}
function calibrationStart(){$('garage').hidden=true;enableWheel()}
function resume(){
 mode='run';count=elapsed===0?3:2;$('garage').hidden=$('veil').hidden=true;$('hud').hidden=false;camBox.hidden=!hand.active
 $('touch').hidden=hand.active||(!matchMedia('(pointer:coarse)').matches&&innerWidth>700)
 for(let k in keys)keys[k]=false
}
function pause(){
 if(mode!=='run')return
 camBox.hidden=true
 modal('paused',route().name.toUpperCase()+'　 /　 '+format(elapsed),'Paused','Press R to restart or C to change the camera.','Resume',()=>hand.active?calibration():resume,'Garage',garage)
}
function notify(str,duration=1.25){msg=str;expiry=elapsed+duration}
function finish(){
 if(runSettled)return
 if(rushMode){finishRush();return}
 const pb=elapsed<oldBest
 let saved=true
 if(pb)try{localStorage.setItem(storageKey(),JSON.stringify({time:elapsed,samples:solo?replay:[]}))}catch{saved=false}
 const cam=hand.active;stopWheel();beep(392,.66,990)
 const reward=award(pb)
 if(reward)showResults(reward,saved,pb,cam)
}
function hit(){if(rushMode)skills.chain=0;damage=.52;penalty++;beep(110,.28,28);notify('CONTACT',.55)}
function step(dt){
 if(mode!=='run')return
 if(count>0){
  const before=Math.ceil(count);count-=dt
  if(Math.ceil(count)!==before)beep(count>0?380:760)
  return
 }
 elapsed+=dt;damage=Math.max(0,damage-dt)
 const p=player,f=fleet[choice],axis=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
 steering=lerp(steering,axis||hand.axis,1-Math.exp(-dt*(hand.active?17:8)))
 braking=!!(keys.KeyS||keys.ArrowDown||hand.brake)
 if(energy<.3)depleted=true
 if(energy>=12)depleted=false
 // Hard hand steering starts a drift on its own, unless the driver is asking for boost.
 const wantsBoost=hand.boost&&!depleted&&energy>.1
 drifting=!!((keys.Space||hand.active&&abs(steering)>.74&&!wantsBoost)&&abs(steering)>.19&&p.v>20&&!braking)
 boosting=!depleted&&!!((keys.KeyB||hand.boost)&&energy>.1&&!braking&&!drifting)
 if(drifting)driftMeters+=p.v*dt
 energy=clamp(energy+dt*(boosting?-29:drifting?25:3.2),0,100)
 const top=f.top/3.6,grade=height(p.s+.5)-height(p.s-.5)
 const gas=!options.manual||keys.KeyW||keys.ArrowUp||hand.gas||boosting
 throttle=braking?0:lerp(throttle,gas?1:0,1-Math.exp(-dt*(gas?12:24)))
 const drive=throttle*f.acc*(1-(p.v/top)**2)-(1-throttle)*(3+p.v*.075)-grade*9.8
 p.v=clamp(p.v+dt*(braking?-f.braking*route().grip:drive+(boosting?20:0)-(drifting?4:0)-(abs(p.x)>5.3?Math.min(15,p.v*.38):0)),0,top+18)
 const k=bend(p.s),grip=f.grip*route().grip*(drifting?.64:braking?.85:1),slip=clamp(p.v*p.v*k,-50,50)
 // Lateral velocity relative to the road. Grip limits how fast it can change.
 const aim=steering*Math.min(13,p.v*.65)*(1.18-.0038*p.v)*(drifting?1.2:1)
 const limit=47*grip
 const demand=(aim-p.lateral)*5.4*grip
 const force=limit*Math.tanh(demand/limit)
 p.lateral+=(force-slip*(drifting?.65:.45))*dt
 p.lateral=clamp(p.lateral,-16,16)
 p.x+=p.lateral*dt
 p.yaw=lerp(p.yaw,clamp(p.lateral/(14+p.v),-.22,.22)+steering*(drifting?.32:.058),dt*9)
 if(abs(p.x)>5.83){
  p.x=Math.sign(p.x)*5.69;p.lateral=-Math.sign(p.x)*Math.max(2,abs(p.lateral)*.45)
  if(!damage){p.v*=.74;hit()}
 }
 p.s+=p.v*dt*Math.max(.88,cos(p.yaw))
 peak=Math.max(peak,Math.floor(p.v*3.6));rivalsStep(dt);skillStep(dt)
 if(solo&&!rushMode&&elapsed<900&&replay.length<=elapsed*12)replay.push([+p.s.toFixed(2),+p.x.toFixed(2),+p.yaw.toFixed(3)])
 if(gate<3&&p.s>=gate*1600){
  const ref=ghost.findIndex(x=>x[0]>=gate*1600),delta=elapsed-ref/12
  if(!rushMode)notify('S'+gate+'　'+(ref<0?format(elapsed):(delta>0?'+':'')+delta.toFixed(2)+' s'),2)
  beep(580,.23,880);gate++
 }
 if(p.s>=END)finish()
}
const map=$('map').getContext('2d')
let lastMap=-1
function drawMap(){
 if(elapsed>=lastMap&&elapsed-lastMap<.066)return
 lastMap=elapsed
 map.clearRect(0,0,220,300)
 const p=player,dir=heading(p.s),anchor=at(p.s)
 function xy(s,x){
  const pt=at(s,x).sub(anchor)
  return [110+(pt.x*cos(dir)+pt.z*sin(dir))*.53,252-(pt.x*sin(dir)-pt.z*cos(dir))*.57]
 }
 map.beginPath()
 for(let i=-60;i<390&&p.s+i<=END;i+=4)map.lineTo(...xy(p.s+i,0))
 map.lineCap='round';map.lineWidth=17;map.strokeStyle='#0c142dbb';map.stroke();map.lineWidth=6;map.strokeStyle='#ffffffbd';map.stroke()
 for(let r of [...pack,p]){
  map.beginPath();map.arc(...xy(r.s,r.x),r===p?10:6,0,PI*2)
  map.fillStyle=r===p?'#d6ff45':'#ff7347';map.fill()
 }
}
function hud(){
 $('goal').hidden=current<0
 if(current>=0){
  const ev=events[current],dynamic={drift:Math.floor(driftMeters)+' m',speed:peak+' km/h',hits:penalty+' hits'}
  $('goal').textContent=ev[4]+(dynamic[ev[2]]?'　•　'+dynamic[ev[2]]:'')
 }
 const next=pack.filter(r=>r.s>player.s).sort((a,b)=>a.s-b.s)[0]
 $('gap').textContent=solo?(oldBest<Infinity?'PB  '+format(oldBest):'FIRST RUN'):next?next.driver.name.toUpperCase()+'  +'+Math.round(next.s-player.s)+' m':'LEADING'
 $('remaining').textContent=Math.max(0,(END-player.s)/1000).toFixed(2)+' KM'
 
 $("hud").classList.toggle('boost',boosting);$("hud").classList.toggle('hit',damage>.28)
 $('cockpit').hidden=!hood;$('steering').style.transform='rotate('+(steering*75)+'deg)'
 const v=player.v,gear=Math.min(6,1+Math.floor(v/12))
 $('rank').textContent=solo?gate+' / 3':rank+' / 6'
 $('time').textContent=format(elapsed);$('km').textContent=Math.round(v*3.6)
 $('gear').textContent='G'+gear;$('rpm').style.width=Math.min(100,20+(v-12*(gear-1))*6.6)+'%'
 $('charge').style.width=energy+'%';$('nitro').textContent=(boosting?'BOOSTING':drifting?'DRIFT +':'BOOST')+'　'+Math.floor(energy)+'%'
 $('progress').firstElementChild.style.width=player.s/END*100+'%'
 $('notice').textContent=count>0?Math.ceil(count):elapsed<.75?'GO!':expiry>elapsed?msg:drifting?'DRIFT':boosting?'BOOST':hand.active&&hand.boost&&depleted&&!braking?'BOOST EMPTY':''
 skillsHud();drawMap()
}
function render(dt,now){
 const menuView=['menu','help','settings','tour','driver'].includes(mode)
 visibleRoad(menuView?route().garage:player.s,menuView)
 if(menuView){
  const mobile=innerWidth<=700,a=orbit+1.01+.095*sin(now*.00042),l=mobile?Math.max(7.8,5.95/camera.aspect):Math.max(6.95,11.8/camera.aspect)
  camera.position.copy(at(route().garage+cos(a)*l,sin(a)*l,2.06+.25*sin(now*.00045)))
  const centre=at(route().garage,0,.68)
  camera.fov=mobile?51:39
  camera.lookAt(centre)
  camera.updateProjectionMatrix()
  camera.projectionMatrix.elements[8]=mobile?0:-.385
  camera.projectionMatrix.elements[9]=mobile?-.414:.07
 }else if(player){
  const p=player
  place(models[choice],p.s,p.x,p.yaw,p.v,dt,steering,boosting,braking)
  models[choice].group.visible=!hood
  for(let r of pack){
   if(r.finished||r.s<p.s-10||r.s>p.s+450){r.car.group.visible=false;continue}
   place(r.car,r.s,r.x,r.yaw,r.v,dt,0,r.boost)
  }
  ghostCar.group.visible=false
  let f=elapsed*12,i=Math.floor(f)
  if(solo&&ghost[i+1]){
   const [s,x,y]=ghost[i].map((n,j)=>lerp(n,ghost[i+1][j],f-i))
   if(abs(s-p.s)>3&&s<p.s+400&&s>p.s-6)place(ghostCar,s,x,y,p.v,dt)
  }
  const distance=hood?.8:innerWidth<650?-8.5:-7.3,shake=damage*.09*sin(now*.113)
  camera.position.copy(at(p.s+distance,p.x*(hood?1:.94)+shake,hood?1.19:3.06))
  camera.lookAt(at(p.s+(hood?21:14),p.x*.84+steering*.8,hood?.97:.76))
  camera.rotateZ(bank(p.s)*.36-steering*.017)
  const target=(hood?73:59)+Math.min(12,p.v*.17)+(boosting?6:0)+(innerWidth<650?9:0)
  camera.fov=lerp(camera.fov,target,count>2?1:1-Math.exp(-7*dt))
  camera.updateProjectionMatrix()
  if(mode==='run'&&count>1.25&&elapsed===0&&!hood){
   const intro=(count-1.25)/1.25,smooth=intro*intro*(3-2*intro)
   camera.position.copy(at(-7.3+smooth*4.5,4.4*smooth,3.06-smooth*1.9))
   camera.lookAt(at(14-smooth*14,0,.76))
  }
  if(mode==='run')hud()
 }
 renderGates(now);lighting();atmosphere(now);smokeStep(dt);sky.position.copy(camera.position);renderer.render(scene,camera)
}
$('drive').onclick=()=>begin(false);$('hands').onclick=()=>begin(true)
$('pause').onclick=pause
$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'OFF':'♪'}
$('view').onclick=()=>hood=!hood
onkeydown=e=>{
 if(mode!=='run'&&mode!=='paused')return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 keys[e.code]=true;if(e.repeat)return
 if(e.code==='Escape'){if(mode==='paused')$('primary').click();else pause()}
 if(e.code==='KeyC')$('view').click()
 if(e.code==='KeyM')$('mute').click()
 if(e.code==='KeyR')begin(hand.active)
}
onkeyup=e=>keys[e.code]=false
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true}
 b.onlostpointercapture=()=>keys[b.dataset.key]=false
 b.oncontextmenu=e=>e.preventDefault()
}
onblur=pause;document.onvisibilitychange=()=>{if(document.hidden)pause()}
let prev=performance.now(),acc=0,renderedAt=-1000,renderedMode,skippedDt=0
function frame(now){
 const dt=clamp((now-prev)/1000,0,.15);prev=now
 track(now)
 if(mode==='run'){
  adapt(dt)
  acc+=dt
  while(acc>=stepSize){step(stepSize);acc-=stepSize}
 }else acc=0
 skippedDt+=dt
 // The camera worker runs independently of background scene redraws.
 const interval=mode==='run'?0:mode==='menu'?(drag!==null?0:32):mode==='align'?120:220
 if(mode!==renderedMode||now-renderedAt>=interval){
  render(Math.min(.15,skippedDt),now);mix()
  renderedAt=now;renderedMode=mode;skippedDt=0
 }
 requestAnimationFrame(frame)
}
choice=Number.isInteger(profile.choice)&&profile.choice>=0&&profile.choice<fleet.length?profile.choice:0;garage();requestAnimationFrame(frame)
