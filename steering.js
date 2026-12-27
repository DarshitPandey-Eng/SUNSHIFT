// All angles are radians. Filter tremor near rest but bypass the slow path on a flick.
function responsiveAngle(){
 let value=0,previous=0,stamp=null,velocity=0
 return (raw,now)=>{
  const dt=stamp===null?0:now-stamp
  const diff=raw-value,p=responseProfile()
  const rate=dt>0&&dt<200?(raw-previous)*1000/dt:0
  const reversing=raw*value<0&&abs(diff)>.083
  const snap=abs(diff)>.092&&abs(rate)>1.65||reversing||abs(diff)>.18||abs(rate)>2.4&&abs(diff)>.065
  const tau=lerp(p.smooth,p.fast,clamp((abs(diff)-.012)/.135,0,1))
  const alpha=snap||dt<=0||dt>200?1:1-Math.exp(-dt/tau)
  value+=diff*alpha
  let lead=0
  if(options.predict&&!snap&&rate*velocity>0&&abs(rate)>.36&&abs(raw)>.04)
   lead=clamp((.7*rate+.3*velocity)*Math.min(.03,lag*.00052),-.042,.042)
  velocity=rate;previous=raw;stamp=now
  return value+lead
 }
}
let anchor=null,training=null,depthBase=0,depthNow=0
const wheelNames=['Assisted','Realistic','Classic','One-handed']
function trainingKey(){return 'sunshift51.wheel.'+options.scheme}
function savedWheel(){
 try{return JSON.parse(localStorage.getItem(trainingKey()))||{}}catch{return {}}
}
let learnt={}
function resetSteering(){
 anchor=null;depthBase=depthNow=0;learnt=savedWheel()
 hand.raw=0;hand.partial=false;hand.power=0;hand.hardSince=null;hand.hard=false;hand.axis=0;hand.full=0
 filteredAngle=responsiveAngle()
}
function steerSample(raw,now,partial=false){
 if(telemetry)telemetry.wait=true
 hand.raw=raw;hand.partial=partial
 const single=options.hands===1
 const dead=Math.max(options.deadzone*PI/180,Math.min(.072,spread*2.6))
 // Re-centre only inside the dead zone. Deliberate steering stays held.
 if(!partial&&abs(raw)<dead*.63&&abs(hand.axis)<.015)neutral+=raw*clamp(.32/(telemetry?.fps||30),.004,.04)
 const a=filteredAngle(raw,now)
 const range=single?.61*options.range/28:options.range*PI/180
 const symmetry=options.learnRange&&learnt?.balance?clamp(learnt.balance,.82,1.18):1
 const linear=clamp((abs(a)-dead)*options.sensitivity*.01/((range-dead)*(a<0?symmetry:2-symmetry)),0,1)
 hand.axis=Math.sign(a)*linear*lerp([.78,.96,1][options.precision],1,linear)
 if(abs(hand.axis)>.85){
  if(hand.hardSince===null)hand.hardSince=now
  hand.hard=now-hand.hardSince>=260
 }else{hand.hardSince=null;hand.hard=false}
 if(practising)$('testSteer').textContent='Steering  '+Math.round(hand.axis*100)+'%'
}
function partialWheel(p,now,ratio){
 if(!anchor||options.hands!==2||p.length!==1||now-hand.full>clamp(150+lag*.63,185,245)||training)return false
 const [x,y]=p[0],dx=x-anchor.x
 if(abs(dx)<anchor.r*.21||abs(dx)>anchor.r*1.8)return false
 const angle=Math.atan2((y-anchor.y)*Math.sign(dx)*ratio,abs(dx))
 steerSample(angle-neutral,now,true)
 // Don't invent a missing pedal gesture or refresh the full-pair timestamp.
 hand.boost=false
 trackingStatus('ONE HAND LOST')
 return true
}
function guide(now,raw,poses){
 const t=training
 if(!t)return false
 if(now-t.prev>500)t.since=null
 t.prev=now
 const single=options.hands===1
 const labels=[single?'Move left':'Turn left comfortably',single?'Move right':'Turn right comfortably','Open your palm'+(single?'':'s'),'Extend one thumb from a fist']
 const test=[raw<-(single?.18:.21),raw>(single?.18:.21),poses.every(p=>p.grip<.29),poses.some(p=>p.grip>.26&&p.extension>.31)]
 const i=t.index
 if(!test[i])t.since=null
 else if(t.since===null)t.since=now
 const held=t.since===null?0:now-t.since
 $('heading').textContent=(i+2)+' / 5'
 trackingStatus(labels[i]+'  '+Math.min(100,Math.round(held/4))+'%')
 if(held<400)return true
 if(i<2)t.turns.push(abs(raw))
 if(i===2)t.open=clamp(Math.max(...poses.map(p=>p.grip))+.08,.13,.29)
 if(i===3)t.thumb=clamp(Math.max(...poses.map(p=>p.extension))*.77,.38,.94)
 t.index++;t.since=null
 if(t.index===4){
  const range=(t.turns[0]+t.turns[1])/2
  if(single)options.sensitivity=clamp(Math.round(61/range),65,150)
  else options.range=clamp(Math.round(range*180/PI*responseProfile().range/36),20,55)
  learnt={balance:t.turns[0]/range,thumb:t.thumb,open:t.open,grip:gripBase}
  try{localStorage.setItem(trainingKey(),JSON.stringify(learnt))}catch{}
  applySettings();training=null;calibration()
 }
 return true
}
function wheelGuide(){
 const link=document.createElement('button')
 link.id='learnWheel'
 link.textContent=training?'Skip guided setup':'Personalise wheel'
 link.onclick=()=>{
  if(training){options.skipLearn=true;applySettings()}
  training=training?null:{index:0,since:null,turns:[]}
  calibration()
 }
 $('copy').append(link)
}
function learntBefore(){return !!savedWheel().thumb||options.skipLearn}
