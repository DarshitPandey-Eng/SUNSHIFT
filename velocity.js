// Velocity vehicle systems
const paddles=document.createElement('div')
paddles.id='shiftPair'
paddles.innerHTML='<button aria-label="Downshift">−</button><button aria-label="Upshift">+</button>'
$('hud').append(paddles)
for(const [i,b] of [...paddles.children].entries())b.onpointerdown=e=>{e.preventDefault();changeGear(i?1:-1)}
function changeGear(delta){
 if(!options.stick||lab||mode!=='run'||count>0||player.shiftTime>0)return
 const p=player,next=clamp(p.gear+delta,1,6)
 if(next===p.gear)return
 if(p.v*3.6/fleet[choice].top*7600/gearRedlines[next-1]>8050){notify('RPM TOO HIGH',.5);return}
 p.gear=next;p.shiftTime=.13
}
function surfaceGrip(s){
 const phase=s%1200
 if(course===10&&phase>500&&phase<800)return .55
 if(course===6&&s%960>600&&!tunnel(s))return .76
 return route().grip
}
function suspension(p,dt){
 const curb=abs(p.x)>5.18
 const road=(curb?.039:.004)*sin(p.s*(curb?2.1:.62))+.007*sin(p.s*.21)
 p.heave??=0;p.spring??=0
 p.spring+=((road-p.heave)*360-23*p.spring)*dt
 p.heave+=p.spring*dt
}
function motionAudio(noise,filter){
 const hiss=(frequency,Q)=>{
  const f=audio.createBiquadFilter(),g=audio.createGain()
  f.type='bandpass';f.frequency.value=frequency;f.Q.value=Q;g.gain.value=0
  noise.connect(f).connect(g).connect(master)
  return {f,g}
 }
 const turbo=hiss(1900,6),rubber=hiss(970,2),rain=hiss(3800,.6),clunk=hiss(146,.9)
 const traffic=audio.createOscillator(),pass=audio.createGain(),pan=audio.createStereoPanner()
 traffic.type='triangle';pass.gain.value=0;traffic.connect(pass).connect(pan).connect(master);traffic.start()
 let lastGas=0
 return (now,live,speed,gear)=>{
  const cab=viewIndex===1,gas=live?throttle:0
  const level=(node,v,t=.04)=>node.gain.setTargetAtTime(live?v:0,now,t)
  filter.frequency.setTargetAtTime((cab?390:690)+gas*290,now,.07)
  level(rubber.g,live?Math.min(.15,Math.max(player.lock||0,player.spin||0,player.slide||0)*.19):0)
  level(rain.g,live&&isRain()&&!tunnel(player.s)?(cab?.042:.075):0)
  level(turbo.g,gas*speed*.00064+Math.max(0,lastGas-gas)*.21,.085)
  turbo.f.frequency.setTargetAtTime(1000+speed*28,now,.07)
  lastGas=gas
  if(live&&gear!==shift&&elapsed>.2){clunk.g.gain.setValueAtTime(.31,now)}
  level(clunk.g,0,.04)
  let nearest=null,d=24
  if(live)for(const r of pack)if(!r.finished&&abs(r.s-player.s)<d){d=abs(r.s-player.s);nearest=r}
  level(pass,nearest?(1-d/24)**2*(cab?.026:.048):0)
  if(nearest){
   pan.pan.setTargetAtTime(clamp((nearest.x-player.x)/4,-1,1),now,.036)
   traffic.frequency.setTargetAtTime(61+nearest.v*2.1+Math.sign(nearest.s-player.s)*(speed-nearest.v)*.42,now,.05)
  }
 }
}
let soundLayers
const train=new T.Group()
scene.add(train)
for(let j=0;j<4;j++){
 const z=j*12
 box(train,0xc1d4f5,0,1.57,z,3,2.9,11.8)
 box(train,0x112138,0,1.96,z,3.07,1.14,11.9)
 box(train,0xfa488c,0,.98,z,3.1,.28,11.94)
 for(let k=-2;k<=2;k++)box(train,0x89eeff,-1.55,1.99,z+k*2.1,.03,.76,1.72)
}
function worldMotion(){
 train.visible=course===7&&mode==='run'
 if(train.visible){
  const s=player.s+205-(elapsed*22)%310
  train.visible=!tunnel(s)&&!tunnel(s-36)&&s<END
  if(train.visible)orient(train,s,12.5,4.1,0)
 }
 if(course===9)scene.fog.density=mode==='run'?.0025+.007*Math.max(0,sin(player.s*.006-.6))**4:.0025
 paddles.hidden=!options.stick||!!lab
}

// A single instanced mesh replaces distant car assemblies.
const farShell=new T.InstancedMesh(boxGeo,new T.MeshLambertMaterial(),128)
farShell.frustumCulled=false
farShell.count=0
scene.add(farShell)
const proxyRoot=new T.Object3D(),proxyPart=new T.Object3D(),proxyColor=new T.Color()
proxyRoot.add(proxyPart)
function proxyCar(r){
 orient(proxyRoot,r.s,r.x,0,r.yaw||0)
 proxyRoot.updateMatrixWorld()
 const paint=trafficMode?r.car.paintColor:r.car.painted.color
 const add=(x,y,z,w,h,d,color)=>{
  proxyPart.position.set(x,y,z);proxyPart.scale.set(w,h,d);proxyPart.updateMatrixWorld()
  farShell.setMatrixAt(farShell.count,proxyPart.matrixWorld)
  farShell.setColorAt(farShell.count++,proxyColor.set(color))
 }
 add(0,.56,0,2,.84,4.32,paint);add(0,1.1,.12,1.74,.53,2.35,0x212338)
 add(0,1.39,.12,1.75,.09,2.12,paint)
 for(const x of [-.72,.72])add(x,.78,2.17,.46,.17,.055,0xff1242)
}
const jetliner=new T.Group()
scene.add(jetliner)
box(jetliner,0xfafafa,0,0,0,2,2,21)
box(jetliner,0xe0e4f4,0,.2,1,24,.42,3)
box(jetliner,0xff6142,0,2,9,.44,4,3)
box(jetliner,0xd8ecff,0,.4,9,9,.32,2)
function airTraffic(){
 jetliner.visible=mode==='run'&&(course===6||course===9)
 if(jetliner.visible){
  jetliner.position.copy(at(player.s+195,0,43))
  jetliner.position.x+=(elapsed*30)%800-400
  jetliner.rotation.set(.05,-1.57,-.16)
 }
}
async function enableOffline(button){
 if(!isSecureContext||!navigator.serviceWorker){button.textContent='Use localhost or HTTPS';return}
 button.disabled=true;button.textContent='Saving game…'
 try{
  const reg=await navigator.serviceWorker.register('./offline.js')
  await reg.update()
  const sw=reg.installing||reg.waiting||reg.active
  if(sw&&sw.state!=='activated')await new Promise((resolve,reject)=>{
   sw.addEventListener('statechange',()=>{if(sw.state==='activated')resolve();if(sw.state==='redundant')reject()})
  })
  const data=await caches.open('sunshift-velocity-7.0')
  if(!(await data.match('./index.html')))throw Error()
  button.textContent='Saved for offline play'
 }catch{button.textContent='Save failed · Retry';button.disabled=false}
}
