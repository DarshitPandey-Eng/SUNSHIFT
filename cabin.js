// Interior surfaces use a separate short-range projection so the dashboard
// stays in focus while the road camera changes its field of view.
const views=['Chase','Cockpit','Bonnet','Far chase']
let viewIndex=0,driverCabin=null,viewUntil=0
function setView(i){
 viewIndex=i
 viewUntil=performance.now()+1350
 $('view').title=views[i]+' · C to switch'
 if(typeof options!=='undefined'){
  options.view=i
  try{localStorage.setItem('sunshift4.prefs',JSON.stringify(options))}catch{}
 }
}
function cabinRender(now){
 if(mode!=='run'||keys.KeyZ||(viewIndex!==1&&viewIndex!==2))return
 if(!driverCabin)driverCabin=makeInterior()
 driverCabin.draw(now)
}
function makeInterior(){
 const interior=new T.Scene(),lens=new T.PerspectiveCamera(53.130102,1,.03,3)
 const base=new T.Group(),wheel=new T.Group()
 interior.add(base,wheel)
 interior.add(new T.HemisphereLight(0xc9defe,0x394155,1.08))
 const key=new T.DirectionalLight(0xfff4d8,1.24);key.position.set(-2,4,3);interior.add(key)
 const leather=new T.MeshPhongMaterial({color:0x202531,shininess:11,specular:0x515561})
 const metal=new T.MeshPhongMaterial({color:0x8894a3,shininess:42})
 const trim=new T.MeshBasicMaterial({color:0x6bfbd7})
 const dark=0x0b0f18
 const tube=(g,r,t,m,z,start=0,arc=2*PI)=>part(g,new T.TorusGeometry(r,t,12,80,arc),m,0,0,z)
 tube(wheel,.92,.092,leather,0)
 tube(wheel,.866,.009,metal,.058)
 for(const a of [0,PI]){
  const grip=tube(wheel,.911,.113,leather,.007,0,.8);grip.rotation.z=a-.4
  const seam=tube(wheel,.906,.015,trim,.106,0,.07);seam.rotation.z=a+.352
 }
 const mark=tube(wheel,.921,.096,trim,.009,0,.093);mark.rotation.z=PI/2-.0465
 for(const k of [-1,1]){
  box(wheel,metal,k*.55,-.024,-.026,.72,.196,.08).rotation.z=.12*k
  box(wheel,leather,k*.55,-.019,.028,.698,.153,.08).rotation.z=.12*k
  box(wheel,metal,k*.61,.29,-.123,.15,.37,.05).rotation.z=-k*.4
  for(let i=0;i<3;i++)box(wheel,i===1?trim:0x566577,k*(.45+.088*i),-.033+i*.013,.08,.053,.042,.022)
  box(wheel,metal,.185*k,-.52,-.022,.12,.76,.05).rotation.z=k*.15
 }
 const hub=(r,z,m)=>part(wheel,new T.CylinderGeometry(r,r,.06,10),m,0,0,z).rotation.x=PI/2
 hub(.36,.01,metal);hub(.33,.062,leather);hub(.184,.1,dark)
 for(let i=-1;i<=1;i++)box(wheel,trim,i*.057,0,.14,.035,.124,.018).rotation.z=-.37
 // Live mirrored rear view. Only refresh the small target at a fixed cadence.
 const gloves=[]
 const knuckle=new T.SphereGeometry(1,10,8)
 for(const side of [-1,1]){
  const g=new T.Group();wheel.add(g);gloves.push(g)
  g.position.set(.79*side,.445,.085);g.rotation.z=side*.51
  const pad=(x,y,z,w,h,d,m)=>{
   const piece=part(g,knuckle,m,x*side,y,z);piece.scale.set(w,h,d);return piece
  }
  pad(.035,-.04,.02,.163,.235,.126,leather)
  for(let i=0;i<4;i++)pad(-.032,.118-i*.065,.062,.121,.041,.076,i===0?metal:leather)
  pad(-.122,-.04,.13,.064,.139,.066,leather).rotation.z=-side*.36
  pad(.055,-.065,.133,.079,.073,.015,trim)
  pad(.116,-.31,-.015,.166,.26,.092,leather).rotation.z=side*.32
  box(g,trim,.094*side,-.225,.081,.24,.028,.032).rotation.z=side*.23
 }
 const skippedChunks=[]
 const rear=new T.PerspectiveCamera(32,4,.14,150)
 const target=new T.WebGLRenderTarget(384,96,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const mirror=part(base,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:target.texture}),0,0,-.955)
 const uv=mirror.geometry.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))
 const sides=[-1,1].map(side=>{
  const pane=part(base,new T.PlaneGeometry(1,1),mirror.material,0,0,-.96)
  const uv=pane.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(side<0?1:.34)-uv.getX(i)*.34,.17+.65*uv.getY(i))
  return pane
 })
 const surface=(w,h,depth)=>{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const tex=new T.CanvasTexture(canvas);tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
  const mesh=part(base,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),0,0,-depth)
  mesh.renderOrder=depth>1?1:2
  return {c:canvas.getContext('2d'),tex,mesh,depth}
 }
 const frame=surface(1600,900,1.2),display=surface(1000,205,1.04)
 const drawBox=(c,x,y,w,h,r,fill)=>{
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
 }
 const poly=(c,color,...points)=>{
  c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
  c.closePath();c.fill()
 }
 const grad=(c,a,b,...colors)=>{
  const g=c.createLinearGradient(0,a,0,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 let last='',lastRear=-Infinity,lastDash=-Infinity,accent,wx,wy,wr,compact
 function buildFrame(aspect){
  const c=frame.c,W=1600,H=900
  const night=isNight()
  const paint='#'+build(choice).paint.toString(16).padStart(6,'0')
  accent=boosting?'#64eaff':route().color
  trim.color.set(accent)
  const cabinColor=['#242638','#232933','#422427','#4a302b','#283743','#151c24','#412127','#243341','#172731','#403329','#333443','#253831'][choice]
  leather.color.set(cabinColor)
  const truck=choice===9,open=choice===11
  compact=aspect<1.28
  wx=compact?.5:.387;wy=compact?.918:.947
  wr=Math.min(.286,aspect*.242)
  const X=W*wx
  c.clearRect(0,0,W,H)
  frame.mesh.scale.set(aspect*1.2,1.2,1)
  const bonnet=viewIndex===2
  const h=bonnet?724:577
  poly(c,grad(c,h,900,paint,night?'#16182d':'#293346',paint),0,h+97,230,h+34,550,h,1050,h,1370,h+34,1600,h+97,1600,900,0,900)
  for(const n of [-1,1]){
   c.save();if(n===1){c.translate(W,0);c.scale(-1,1)}
   poly(c,'#ffffff50',80,900,354,h+24,392,h+20,255,900)
   poly(c,'#09122466',255,900,392,h+20,295,900)
   if(choice===6||choice===8||choice===2){
    for(let i=0;i<5;i++)poly(c,'#131824',390-i*9,h+54+i*17,600-i*4,h+50+i*17,590-i*4,h+60+i*17,380-i*9,h+65+i*17)
   }
   c.restore()
  }
  if(bonnet)return
  const dash=cabinColor
  // Roof, rubber seals, sloping A-pillars and door caps.
  if(!open)poly(c,grad(c,0,64,'#080b11','#252932'),0,0,W,0,W,84,1310,42,780,29,290,42,0,84)
  for(let side=0;side<2;side++){
   c.save();if(side){c.translate(W,0);c.scale(-1,1)}
   poly(c,'#070b13',-4,0,230,0,0,567)
   poly(c,grad(c,0,547,'#313642','#0d1018','#343b46'),0,0,204,0,0,530)
   poly(c,'#59606b',13,414,174,52,0,466)
   poly(c,'#161c29',0,486,222,636,248,900,0,900)
   poly(c,'#4f5c6d',0,512,170,623,0,535)
   c.restore()
  }
  const top=truck?590:612
  poly(c,grad(c,top,899,dash,'#151a24','#070a11'),0,top-32,220,top,780,top-10,1450,top-2,W,top-35,W,900,0,900)
  drawBox(c,0,top+81,W,198,0,grad(c,top+80,893,'#0b0e16','#252935','#10141b'))
  drawBox(c,0,top+82,W,4,0,'#858c96')
  drawBox(c,0,top+91,W,3,0,accent)
  c.setLineDash([6,5]);c.strokeStyle='#7a8899';c.lineWidth=2;c.beginPath();c.moveTo(0,top+61);c.lineTo(W,top+61);c.stroke();c.setLineDash([])
  for(const n of [110,1438]){
   drawBox(c,n-78,729,162,76,15,'#58606d');drawBox(c,n-74,733,154,68,12,'#060911')
   for(let j=0;j<5;j++)drawBox(c,n-65,742+j*11,136,4,2,'#333b46')
   drawBox(c,n-7,748,19,36,3,'#86919e')
  }
  if(!compact){
   const cw=clamp(420/aspect,192,324)
   poly(c,'#0a0d14',X-cw-64,765,X-cw-12,623,X-cw*.73,588,X+cw*.73,588,X+cw+12,623,X+cw+64,765)
   poly(c,'#596170',X-cw-18,633,X-cw*.73,586,X+cw*.73,586,X+cw+18,633,X+cw*.7,593,X-cw*.7,593)
  }
  if(!compact){
   for(const [i,side] of [-1,1].entries()){
    const x=800+side*678
    drawBox(c,x-105,465,210,98,20,paint)
    drawBox(c,x-99,471,198,87,14,'#071221')
    sides[i].position.set(side*678/W*aspect*.96,(.5-514/H)*.96,-.96)
    sides[i].scale.set(180/W*aspect*.96,74/H*.96,1)
   }
   const shine=c.createLinearGradient(0,510,0,580)
   shine.addColorStop(0,'#ffffff00');shine.addColorStop(1,'#ffffff15')
   poly(c,shine,267,565,475,521,1234,552,1310,577)
  }
  const mw=Math.min(395,1800*.32/aspect),mh=mw*aspect*900/6400
  const mx=compact?800:932
  drawBox(c,mx-13,0,26,83,4,'#181e28')
  drawBox(c,mx-mw/2-10,55,mw+20,mh+20,14,'#070910')
  drawBox(c,mx-mw/2-6,59,mw+12,mh+12,9,'#414954')
  mirror.position.set((mx/W-.5)*aspect*.955,(.5-(65+mh/2)/H)*.955,-.955)
  mirror.scale.set(mw/W*aspect*.955,mh/H*.955,1)
 }
 function text(c,s,x,y,size,color='#f1f8ff',align='center'){
  c.fillStyle=color;c.font='bold '+size+'px Arial';c.textAlign=align;c.fillText(s,x,y)
 }
 function dial(c,x,ratio,label,read){
  const y=96
  for(let j=0;j<49;j++){
   const a=2.45+j*.095
   c.strokeStyle=j>=40?'#ff573b':j<=ratio*48?accent:'#435060'
   c.lineWidth=j%4?2:4;c.beginPath()
   for(const r of [j%4?70:61,79])c.lineTo(x+cos(a)*r,y+sin(a)*r)
   c.stroke()
  }
  text(c,read,x,y+10,31);text(c,label,x,y+37,14,'#b9cada')
  const a=2.45+clamp(ratio,0,1)*4.56
  poly(c,'#ff693c',x+cos(a)*49,y+sin(a)*49,x+cos(a+.045)*82,y+sin(a+.045)*82,x+cos(a-.045)*82,y+sin(a-.045)*82)
 }
 function instruments(){
  const c=display.c,p=player
  c.clearRect(0,0,1000,205)
  drawBox(c,0,0,534,198,24,'#485462');drawBox(c,5,5,524,188,20,'#070e17')
  const rpm=p.rpm||900
  if([1,4,5,7,8,10].includes(choice)){
   for(let j=0;j<13;j++)drawBox(c,44+j*35,13,30,8,2,j<rpm/630?(j>10?'#ff5543':accent):'#29364a')
   text(c,Math.round(rpm/100)*100,105,107,36);text(c,'RPM',105,135,18,accent)
   text(c,Math.round(energy)+'%',426,107,35);text(c,'BOOST',426,135,18,accent)
  }else{
  dial(c,104,rpm/8200,'RPM',Math.round(rpm/100)*100)
  dial(c,430,energy/100,'BOOST',Math.floor(energy)+'%')
  }
  text(c,(options.stick&&!lab?'M':'D')+(p.gear||1),267,49,30,accent)
  text(c,Math.round(p.v*3.6),267,120,73)
  text(c,'KM/H',267,144,16,'#aab8c9')
  drawBox(c,191,160,152,7,3,'#243544')
  drawBox(c,191,160,152*(braking?p.pressure:throttle),7,3,braking?'#ff6841':'#68efac')
  if(p.lock>.05||p.spin>.06||p.scars)text(c,p.lock>.05?'LOCK':p.spin>.06?'SLIP':'HIT ×'+p.scars,421,174,17,'#ffad70')
  if(compact)return
  drawBox(c,617,19,381,184,15,'#4d5661');drawBox(c,622,24,371,174,12,'#091220')
  text(c,fleet[choice].name.toUpperCase(),640,64,20,accent,'left')
  text(c,route().name,640,93,16,'#d5ddea','left')
  text(c,(p.s/1000+(flow&&endless&&!lab?flow.laps*4.8:0)).toFixed(2)+' KM',640,142,19,'#fff','left')
  text(c,drives[choice]+'   /   '+(drifting?'SLIDE':boosting?'BOOST':'DRIVE'),640,171,13,'#aebbc6','left')
  c.save();c.beginPath();c.rect(810,28,177,165);c.clip()
  for(let j=0;j<7;j++){drawBox(c,810,29+27*j,176,1,0,'#22303f');drawBox(c,810+j*28,29,1,170,0,'#22303f')}
  c.beginPath();let dx=0
  for(let s=0;s<=150;s+=3){dx+=sin(heading(p.s+s)-heading(p.s))*1.35;c.lineTo(894+dx,164-s)}
  c.strokeStyle='#344657';c.lineWidth=18;c.stroke();c.strokeStyle=accent;c.lineWidth=5;c.stroke()
  for(const r of pack){
   const ds=r.s-p.s
   if(ds>0&&ds<145&&!r.finished){
    let lateral=0
    for(let i=0;i<ds;i+=3)lateral+=sin(heading(p.s+i)-heading(p.s))*1.35
    drawBox(c,890+lateral+r.x*4,159-ds,8,11,2,'#ff8064')
   }
  }
  poly(c,'white',894,137,881,168,894,163,907,168);c.restore()
 }
 function draw(now){
  const a=camera.aspect,p=player
  const id=[choice,course,a,viewIndex,boosting,build(choice).paint].join('/')
  if(last!==id){buildFrame(a);frame.tex.needsUpdate=true;last=id;lastDash=-Infinity}
  lens.aspect=a;lens.updateProjectionMatrix()
  const cab=viewIndex===1
  mirror.visible=wheel.visible=display.mesh.visible=cab
  for(const m of sides)m.visible=cab&&!compact
  for(const g of gloves)g.visible=options.gloves
  gloves[1].position.y=.445-.15*sin(PI*clamp(p.shiftTime/.13,0,1))
  if(cab){
   const d=.63,r=wr*d
   wheel.position.set((wx-.5)*a*d,(.5-wy)*d,-d)
   wheel.scale.setScalar(r);wheel.rotation.set(-.19,0,-steering*1.6,'XYZ')
   const width=Math.min(.43,a*.475)
   display.mesh.scale.set(width*1000/534*1.04,width*205/534*1.04,1)
   display.mesh.position.set(((wx-.5)*a+width*(500-267)/534)*1.04,-(compact?.251:.285)*1.04,-1.04)
   if(now-lastDash>33){instruments();display.tex.needsUpdate=true;lastDash=now}
   if(now-lastRear>(quality===0||scale<.85?185:hand.active?130:90)||now<lastRear){
    rear.position.copy(at(p.s-.9,p.x,1.41));rear.lookAt(at(p.s-19,p.x,1.08));rear.rotateZ(-bank(p.s))
    const sh=renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate=false
    // Rear camera only needs the two road sections immediately behind the driver.
    for(const chunk of ground.children){
     let delta=chunk.userData.end-p.s
     if(looping&&delta>END/2)delta-=END
     if(looping&&delta< -END/2)delta+=END
     if(chunk.visible&&(delta>235||delta< -150)){
      skippedChunks.push(chunk);chunk.visible=false
     }
    }
    sky.scale.setScalar(.095);renderer.setRenderTarget(target);renderer.render(scene,rear);renderer.setRenderTarget(null)
    for(const chunk of skippedChunks)chunk.visible=true
    skippedChunks.length=0
    sky.scale.setScalar(1);renderer.shadowMap.autoUpdate=sh;lastRear=now
   }
  }
  renderer.autoClear=false;renderer.clearDepth();renderer.render(interior,lens);renderer.autoClear=true
 }
 return {draw,frame}
}
