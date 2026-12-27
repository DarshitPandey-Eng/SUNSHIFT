// One input format for touch, keys, steering-only camera and full gestures.
function controlsForTick(){
 const axis=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))||touchTurn||(!hand.active?pad.turn:0)
 const wheel=hand.active&&!axis,gestures=hand.active&&!options.hybrid
 const boost=!!(keys.KeyB||keys.ShiftLeft||keys.ShiftRight||!hand.active&&pad.boost||gestures&&hand.boost)
 const brake=!!(keys.KeyS||keys.ArrowDown||!hand.active&&pad.brake>.06||hand.active&&hand.brake)
 const manualPower=keys.KeyW||keys.ArrowUp
 const power=manualPower?1:gestures?hand.power:options.manual&&!hand.active?pad.gas:Number(!options.manual)
 return {brakePower:!hand.active&&!keys.KeyS&&!keys.ArrowDown?pad.brake:1,turn:axis||(wheel?hand.axis:0),wheel,boost,brake,
  drift:!!(keys.Space||!hand.active&&pad.drift||gestures&&!boost&&options.autoDrift&&hand.hard&&(options.scheme!==1||brake)),
  gas:power}
}
const drives=['AWD','FWD','RWD','RWD','AWD','RWD','RWD','AWD','RWD','AWD','FWD','RWD']
const gearRedlines=[.245,.39,.55,.71,.87,1.03]
function transmission(p,top,dt){
 p.gear??=1;p.rpm??=900
 p.shiftTime=Math.max(0,(p.shiftTime||0)-dt)
 const revs=g=>p.v/top*7600/gearRedlines[g-1]
 const rpm=revs(p.gear)
 if(!p.shiftTime&&(!options.stick||lab)){
  if(p.gear<6&&rpm>7100+throttle*250){p.gear++;p.shiftTime=.115}
  else if(p.gear>1&&rpm<3400+throttle*1050&&revs(p.gear-1)<6900){p.gear--;p.shiftTime=.095}
 }
 const target=clamp(Math.max(900+throttle*1500,revs(p.gear)),900,8100)
 p.rpm=lerp(p.rpm,target,1-Math.exp(-dt*24))
}
function driveTick(p,f,cmd,dt){
 const type=drives[choice],rear=type==='RWD',front=type==='FWD'
 const speed=clamp(p.v/86,0,1),k=bend(p.s)
 const assist=options.assist*.01
 const lane=clamp(Math.round(p.x/4.22),-1,1)*4.22
 const nudge=options.lanes&&abs(cmd.turn)<.04&&p.v>8?clamp((lane-p.x)*.12-p.lateral*.04,-.15,.15):0
 const centre=nudge+clamp(p.v*p.v*k*.007,-.3,.3)*(1-abs(cmd.turn))*assist
 // A quick tap trims the line. Hold for full lock. Reverse immediately to catch a slide.
 const direction=Math.sign(cmd.turn)
 if(p.direction!==direction){p.direction=direction;p.held=0}
 p.held=(p.held||0)+dt
 const keyTurn=cmd.wheel||touchTurn||pad.turn||!direction?cmd.turn:cmd.turn*lerp([.38,.52,.78][options.response],1,clamp(p.held/[.26,.165,.09][options.response],0,1))
 const target=clamp(keyTurn+centre,-1,1)
 const quick=abs(target-steering)>.18||target*steering<0
 const tune=responseProfile()
 const rate=cmd.wheel?(quick?tune.rate:tune.rate*.62)*(1-.12*speed):(target*steering<0?24:!cmd.turn?19:[10,14,19][options.response])*(1-.2*speed)
 steering=cmd.wheel&&quick&&options.precision>0?target:lerp(steering,target,1-Math.exp(-dt*rate))
 if(cmd.wheel)sampleApplied()
 let danger=Infinity
 if(options.warnings||options.emergency){
  for(const r of pack){
   const dz=r.s-p.s,closing=p.v-r.v
   if(!r.finished&&dz>0&&closing>2&&abs(r.x-p.x)<2.05)danger=Math.min(danger,(dz-4.4)/closing)
  }
 }
 p.alert=options.warnings&&danger<1.15
 p.autoStop=options.emergency&&danger<.65&&abs(cmd.turn)<.38
 braking=cmd.brake||p.autoStop
 const pressure=p.autoStop?1:braking?(cmd.brakePower??1):0
 p.pressure+=clamp(pressure-p.pressure,-dt*8,dt*4.6)
 drifting=cmd.drift&&abs(steering)>.19&&p.v>20&&!p.autoStop&&(!braking||cmd.wheel&&options.scheme===1)
 if(energy<.3)depleted=true
 if(energy>=12)depleted=false
 boosting=cmd.boost&&!depleted&&energy>.1&&!braking&&!drifting
 if(drifting)driftMeters+=p.v*dt
 energy=clamp(energy+dt*(boosting?-29:drifting?25:3.2),0,100)
 const top=f.top/3.6,grade=height(p.s+.5)-height(p.s-.5)
 const corner=options.corner&&cmd.wheel&&!boosting&&p.v>34?clamp((abs(steering)-.58)*2.15,0,.9):0
 const gas=boosting?1:cmd.gas*(1-corner)
 throttle=braking?0:lerp(throttle,Number(gas),1-Math.exp(-dt*(gas?9:21)))
 transmission(p,top,dt)
 const torque=(p.shiftTime>0?.46:1)*(1-.13*((p.rpm-4900)/4300)**2)
 const launch=type==='AWD'?1+.06*(1-speed):1
 const draft=skills.drafting?1.045:1
 // Reserve grip for steering when the driven axle is loaded.
 const load=clamp(abs(steering)*speed+abs(p.lateral)*.025,0,1)
 const roadGrip=surfaceGrip(p.s)
 const loss=Math.max(0,1-roadGrip)
 const spin=clamp((throttle+(boosting?.45:0))*(load+.54*(1-speed)+loss)-(type==='AWD'?1.06:.78),0,1)
 p.spin=spin*(options.tcs?.27:1)
 p.lock=options.absBrake?0:clamp((p.pressure-.78)*4*(load+loss+.15),0,.89)
 const traction=(1-p.spin*.32)*(1-load*(front?.15:rear?.09:.045)*(2-roadGrip))
 const limiter=options.stick&&!lab&&p.rpm>=7830
 const drive=limiter?-5:throttle*f.acc*torque*launch*traction*(1-(p.v/(top*draft))**2)-(1-throttle)*(1.45+.00092*p.v*p.v+1.7*p.rpm/8000)-grade*9.8
 const brakeForce=(f.braking??30)*roadGrip*p.pressure*(1-p.lock*.31)*(1-.17*load*load)
 const before=p.v
 p.slide=lerp(p.slide||0,Number(!!drifting),1-Math.exp(-dt*(drifting?11:6)))
 const rolling=4*p.slide+(abs(p.x)>5.3?Math.min(15,p.v*.38):0)
 p.v=lab?Math.min(30,p.v+dt*15):clamp(p.v+dt*((braking?0:drive+(boosting&&!limiter?20:0))-brakeForce-rolling),0,top+18)
 if(!lab&&p.v<.18&&(braking||throttle<.01))p.v=0
 const counter=p.lateral*steering<0
 const grip=f.grip*roadGrip*(1-p.lock*.68)*(1-p.spin*.29)*(1-p.slide*(rear?.39:.27))*(1-.20*p.pressure-(front?.09:.04)*throttle*load)*(counter&&options.recovery?1+.22*assist:1)
 const slip=clamp(p.v*p.v*k,-50,50)
 const aim=steering*(1-.23*load*speed-(front?.22:0)*p.spin)*Math.min(13,p.v*.65)*(1.18-speed*(front?.41:.34))*(drifting?1.19:1)
 // Keep the higher response until sideways velocity reaches the requested line.
 const catching=cmd.wheel&&!drifting
 const reversal=aim*p.lateral<0
 const limit=47*grip*(catching?tune.grip*(reversal?1.16:1):1)
 const demand=(aim-p.lateral)*(catching?tune.follow:5.4)*grip
 const force=limit*Math.tanh(demand/limit)
 p.lateral=clamp(p.lateral+(force-slip*(drifting?.65:.45))*dt,-16,16)
 p.lateral=clamp(p.lateral,-p.v*.86,p.v*.86)
 p.pitch=lerp(p.pitch||0,clamp((p.v-before)/dt*.002,-.048,.035),1-Math.exp(-dt*9))
 p.roll=lerp(p.roll||0,clamp((force+slip)*.0013,-.07,.07)*Math.min(1,p.v/9),1-Math.exp(-dt*8))
 suspension(p,dt)
 p.x+=p.lateral*dt
 const yaw=clamp(p.lateral/(14+p.v),-.22,.22)+steering*(.058+(rear?.17:0)*p.spin+p.slide*(rear?.292:.202))*Math.min(1,p.v/7)
 p.yaw=lerp(p.yaw,yaw,dt*(catching?18:counter?12:9))
}
let frameMean=1/60,diagnosticAt=-1
function measureFrame(dt){if(dt>0)frameMean=lerp(frameMean,dt,.08)}
function diagnostics(){
 if(!options.metrics||elapsed>=diagnosticAt&&elapsed-diagnosticAt<.25)return
 diagnosticAt=elapsed
 $('diag').textContent=Math.round(1/frameMean)+' FPS   /   '+Math.round((scale)*100)+'% RENDER'+(hand.active?'   /   '+Math.round(lag)+' ms AI':'')
}
