const options={manual:true,skill:1,quality:1,hands:2,sensitivity:100,deadzone:3,swap:false,predict:true,range:36,boost:'both',grip:1}
try{Object.assign(options,JSON.parse(localStorage.getItem('sunshift4.prefs'))||{})}catch{}
function applySettings(){
 quality=options.quality;resize()
 try{localStorage.setItem('sunshift4.prefs',JSON.stringify(options))}catch{}
}
function field(key,label,choices,min,max,suffix){
 const control=choices?'<select id="opt'+key+'">'+choices.map(([value,name])=>'<option value="'+value+'" '+(options[key]===value?'selected':'')+'>'+name+'</option>').join('')+'</select>':'<input type="range" min="'+min+'" max="'+max+'" id="opt'+key+'" value="'+options[key]+'"><output id="val'+key+'">'+options[key]+suffix+'</output>'
 return '<label>'+label+control+'</label>'
}
function preferences(){
 const form=field('manual','Throttle',[[true,'Manual'],[false,'Automatic']])+field('skill','Rivals',[[0,'Club'],[1,'Pro'],[2,'Expert']])+field('quality','Graphics',[[0,'Performance'],[1,'Balanced'],[2,'High']])+field('hands','Camera steering',[[2,'Two hands'],[1,'One hand']])+field('swap','Open palm',[[false,'Brake'],[true,'Boost']])+field('boost','Boost gesture',[['both','Thumb out or pinch'],['thumb','Thumb out'],['pinch','Pinch']])+field('grip','Gesture detection',[[0,'Forgiving'],[1,'Balanced'],[2,'Precise']])+field('predict','Motion prediction',[[true,'On'],[false,'Off']])+field('range','Full turn',null,20,55,'°')+field('sensitivity','Sensitivity',null,55,150,'%')+field('deadzone','Dead zone',null,0,10,'°')
 modal('settings','DRIVER SETUP','Settings',form+'<p>Manual throttle uses W, ↑, GAS or a gripped hand. Give a thumbs-up from your fist to boost. Open palms brake. Forgiving detection triggers sooner, Precise needs clearer shapes. One hand steers by moving sideways from its starting position. Full turn applies to two hands.</p>','Save',()=>{
  for(const key of Object.keys(options)){
   const value=$('opt'+key).value
   options[key]=typeof options[key]==='boolean'?value==='true':typeof options[key]==='string'?value:Number(value)
  }
  applySettings();garage()
 },'Cancel',garage)
 for(const key of ['range','sensitivity','deadzone'])$('opt'+key).oninput=e=>$('val'+key).textContent=e.target.value+(key==='sensitivity'?'%':'°')
}
$('settings').onclick=preferences
const tabs=[...$('routeTabs').children]
function chooseRoute(i){
 if(i!==course){course=i;rebuild()}
 const r=route()
 document.documentElement.style.setProperty('--lime',r.color)
 $('conditions').textContent='0'+(course+1)+' / 06　 •　'+r.label+'　 •　4.80 KM'
 const [one,two]=r.name.toUpperCase().split(' ')
 $('destination').innerHTML=one+'<br><em>'+two+'</em>'
 tabs.forEach((b,j)=>{b.classList.toggle('selected',i===j);b.setAttribute('aria-pressed',i===j)})
 const path=Array.from({length:241},(_,i)=>[i*.94+7,27+heading(i*20)*22])
 $('outline').innerHTML='<polyline points="'+path.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="white" stroke-width="2"/>'+[0,240].map(i=>'<circle cx="'+path[i][0]+'" cy="'+path[i][1]+'" r="4.5" fill="'+r.color+'"/>').join('')
 orbit=0;select(0)
}
tabs.forEach((el,i)=>el.onclick=()=>chooseRoute(i))
chooseRoute(0);applySettings()

$('pedal').onclick=()=>{options.manual=!options.manual;applySettings();select(0)}
$('difficulty').onclick=()=>{options.skill=(options.skill+1)%3;applySettings();select(0)}
function setupControls(){
 $('pedal').textContent=options.manual?'Throttle · Manual':'Throttle · Auto'
 $('difficulty').textContent='Rivals · '+['Club','Pro','Expert'][options.skill]
 $('difficulty').disabled=solo
 $('gasKey').hidden=!options.manual
}
