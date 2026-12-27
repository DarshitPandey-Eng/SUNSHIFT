const options={eco:false,learnRange:true,stick:false,absBrake:true,tcs:true,gloves:true,seatHeight:0,cabinFov:68,cleanCam:false,guide:true,cycle:true,captureMode:0,view:0,precision:1,motion:matchMedia("(prefers-reduced-motion: reduce)").matches?0:2,response:1,scheme:0,skipLearn:false,autoDrift:false,lanes:false,warnings:true,emergency:false,corner:true,recovery:true,gasHand:0,hybrid:false,metrics:false,assist:40,grip:1,trigger:0,manual:true,skill:1,quality:1,hands:2,sensitivity:100,deadzone:2,swap:false,predict:true,range:28}
try{const saved=JSON.parse(localStorage.getItem('sunshift4.prefs'))||{};for(const k of Object.keys(options))if(typeof saved[k]===typeof options[k])options[k]=saved[k]}catch{}
try{
 const old=JSON.parse(localStorage.getItem('sunshift4.prefs')||'{}')
 if(old.precision===undefined&&old.range===36&&old.deadzone===3){options.range=28;options.deadzone=2}
}catch{}
options.hands=options.scheme===3?1:2
function applySettings(){
 viewIndex=views[options.view]?options.view:0
 options.hands=options.scheme===3?1:2
 quality=options.eco?0:options.quality;resize()
 try{localStorage.setItem('sunshift4.prefs',JSON.stringify(options))}catch{}
}
function field(key,label,choices,min,max,suffix){
 const control=choices?'<select id="opt'+key+'">'+choices.map(([value,name])=>'<option value="'+value+'" '+(options[key]===value?'selected':'')+'>'+name+'</option>').join('')+'</select>':'<input type="range" min="'+min+'" max="'+max+'" id="opt'+key+'" value="'+options[key]+'"><output id="val'+key+'">'+options[key]+suffix+'</output>'
 return '<label>'+label+control+'</label>'
}
function preferences(){
 const toggle=(key,label)=>field(key,label,[[true,'On'],[false,'Off']])
 const group=(title,body)=>'<details class="adjust"><summary>'+title+'</summary>'+body+'</details>'
 const form=field('scheme','AI Wheel',wheelNames.map((s,i)=>[i,s]))+'<p id="schemeHint"></p>'+
 field('precision','Steering profile',profiles.map((p,i)=>[i,p.name+' · '+p.range+'°']))+
 toggle('cleanCam','Hide preview during play')+field('captureMode','Camera sampling',[[0,'Adaptive'],[1,'Quick turns'],[2,'Extra detail']])+field('hybrid','Camera pedals',[[false,'Use preset'],[true,'Keys or touch']])+
 field('manual','Keys / touch throttle',[[true,'Manual'],[false,'Automatic']])+
 group('Transmission and cockpit',field('stick','Gearbox',[[false,'Automatic'],[true,'Manual · Q / E']])+toggle('absBrake','Anti-lock brakes')+toggle('tcs','Traction control')+toggle('gloves','Driver gloves')+field('seatHeight','Seat height',null,-12,15,' cm')+field('cabinFov','Field of view',null,54,88,'°'))+
 group('Driving and speed',field('view','Camera view',views.map((v,i)=>[i,v]))+toggle('guide','Corner calls')+toggle('cycle','Changing light')+field('response','Key response',[[0,'Smooth'],[1,'Balanced'],[2,'Quick']])+field('motion','Speed effects',[[0,'Off'],[1,'Subtle'],[2,'Full']]))+
 group('Steering and gestures',field('range','Full turn',null,20,55,'°')+field('sensitivity','Sensitivity',null,55,150,'%')+field('deadzone','Dead zone',null,0,10,'°')+toggle('predict','Motion prediction')+toggle('learnRange','Learn left / right range')+
 field('gasHand','Classic throttle hand',[[0,'Either'],[1,'Left'],[2,'Right']])+field('grip','Gesture detection',[[0,'Forgiving'],[1,'Normal'],[2,'Precise']])+field('trigger','Boost gesture',[[0,'Preset'],[1,'Thumb out'],[2,'Pinch'],[3,'Either']])+field('swap','Open palm',[[false,'Brake'],[true,'Boost']]))+
 group('Driver assists',field('assist','Bend assist',null,0,100,'%')+toggle('lanes','Lane centring')+toggle('warnings','Collision warnings')+toggle('emergency','Emergency braking')+toggle('corner','Corner speed')+toggle('recovery','Slide recovery')+toggle('autoDrift','Camera auto drift'))+
 group('Race and display',toggle('eco','Low power · 30 FPS')+field('skill','Rivals',[[0,'Club'],[1,'Pro'],[2,'Expert']])+field('quality','Graphics',[[0,'Performance'],[1,'Balanced'],[2,'High']])+toggle('metrics','Performance display'))
 modal('settings','DRIVER SETUP','Settings',form+'<button id="offlineBtn">Save offline · 13 MB</button><p>Changing profile resets full turn, dead zone and sensitivity. Fine-tune them under Steering and gestures.</p>','Save',()=>{
  for(const key of Object.keys(options)){
   if(!$('opt'+key))continue;const value=$('opt'+key).value
   options[key]=typeof options[key]==='boolean'?value==='true':Number(value)
  }
  applySettings();garage()
 },'Cancel',garage)
 $('offlineBtn').onclick=()=>enableOffline($('offlineBtn'))
 $('optprecision').onchange=()=>{
  const p=profiles[+$('optprecision').value]
  for(const [k,v] of Object.entries({range:p.range,deadzone:p.dead,sensitivity:100})){
   $('opt'+k).value=v;$('opt'+k).oninput()
  }
 }
 const explain=()=>{$('schemeHint').textContent=['Automatic gas. Open either palm to brake. Extend a thumb to boost.','Move both hands closer for gas, back to coast. Open either palm to brake.','Grip for gas. Open both palms to brake. Pinch to boost.','Steer sideways. Make a fist for gas, open to brake and extend your thumb to boost.'][Number($('optscheme').value)]}
 $('optscheme').onchange=explain;explain()
 for(const key of ['range','sensitivity','deadzone','assist','seatHeight','cabinFov'])$('opt'+key).oninput=()=>$('val'+key).textContent=$('opt'+key).value+(key==='seatHeight'?' cm':['assist','sensitivity'].includes(key)?'%':'°')
}
$('settings').onclick=preferences
const tabs=[...$('routeTabs').children].slice(1)
$('atlas').onclick=()=>{
 let layout=technical
 const cards=routes.map((r,i)=>'<button data-world="'+i+'" style="--accent:'+r.color+'" class="'+(i===course?'selected':'')+'"><b>'+r.name+'</b><small>'+r.label+'</small></button>').join('')
 modal('driver','VELOCITY   /   12 WORLDS','Select world','<div id="routes7" class="pair"><button>Main</button><button>Technical</button></div><p id="routeInfo"></p><main id="worlds">'+cards+'</main>','Back',garage,'Drive now',()=>begin(false))
 const labels=[...$('routes7').children]
 const refresh=()=>{
  labels.forEach((b,i)=>b.classList.toggle('selected',i===Number(layout)))
  $('routeInfo').textContent=layout?'Tighter bends and extra elevation. Separate best scores.':'Original roads. Pick a world to enter the garage.'
 }
 labels.forEach((b,i)=>b.onclick=()=>{layout=!!i;refresh()})
 refresh()
 const enter=(i,run)=>{
  const changed=layout!==technical
  technical=layout
  chooseRoute(i,changed);garage()
  if(run)begin(false)
 }
 $('secondary').onclick=()=>enter(course,true)
 for(const b of document.querySelectorAll('[data-world]'))b.onclick=()=>enter(+b.dataset.world,false)
}
function chooseRoute(i,force=false){
 if(force||i!==course){course=i;rebuild()}
 const r=route()
 document.documentElement.style.setProperty('--lime',r.color)
 $('conditions').textContent=String(course+1).padStart(2,'0')+' / 12　 •　'+r.label+'　 •　4.80 KM'
 const [one,two]=r.name.toUpperCase().split(' ')
 $('destination').innerHTML=one+'<br><em>'+two+'</em>'
 tabs.forEach((b,j)=>{b.classList.toggle('selected',i%6===j);b.textContent=['Coast','City','Alpine','Canyon','Sakura','Ember','Mumbai','Tokyo','Swiss','Dubai','Nordic','Riviera'][j+(i>=6?6:0)];b.setAttribute('aria-pressed',i%6===j)})
 const path=Array.from({length:241},(_,i)=>[i*.94+7,27+heading(i*20)*22])
 $('outline').innerHTML='<polyline points="'+path.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="white" stroke-width="2"/>'+[0,240].map(i=>'<circle cx="'+path[i][0]+'" cy="'+path[i][1]+'" r="4.5" fill="'+r.color+'"/>').join('')
 orbit=0;select(0)
}
tabs.forEach((el,i)=>el.onclick=()=>chooseRoute(i+(course>=6?6:0)))
chooseRoute(0);applySettings();$('endless').click()

$('pedal').onclick=()=>{options.manual=!options.manual;applySettings();select(0)}
$('difficulty').onclick=()=>{options.skill=(options.skill+1)%3;applySettings();select(0)}
function setupControls(){
 $('pedal').textContent=options.manual?'Throttle · Manual':'Throttle · Auto'
 $('difficulty').textContent=trafficMode?'Traffic · '+['Light','Busy','Dense'][options.skill]:'Rivals · '+['Club','Pro','Expert'][options.skill]
 $('difficulty').disabled=solo&&!trafficMode
 $('gasKey').hidden=!options.manual
}

$('tryCam').onclick=()=>begin(true,true)
$('centre').onclick=()=>{if(mode==='run'&&hand.active)calibration()}
