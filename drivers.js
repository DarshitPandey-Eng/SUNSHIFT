// Traits affect planning distance, passing margin, cornering line and pace.
const drivers=[
 {name:'Ghost',pace:1.01,look:57,space:3.1,line:1,style:'Apex specialist'},
 {name:'Titan',pace:1.055,look:74,space:3.3,line:.33,style:'Straight-line speed'},
 {name:'Viper',pace:.975,look:29,space:2.56,line:.79,style:'Late braking'},
 {name:'Blaze',pace:.965,look:36,space:2.35,line:.68,style:'Close overtakes'},
 {name:'Frost',pace:.95,look:65,space:2.98,line:.57,style:'Defensive lines'}
]
function rivalsStep(dt){
 const field=[player,...pack]
 for(const r of pack){
  if(r.finished)continue
  const driver=r.driver
  const k=bend(r.s+driver.look)
  r.think-=dt
  if(r.think<=0){
   r.think=driver.name==='Blaze'?.13:.23
   let ideal=clamp(k*435,-4,4)*driver.line
   if(driver.name==='Frost'&&r.s-player.s>8&&r.s-player.s<34)ideal=player.x*.85
   let high=-Infinity
   for(let l of [-4.05,0,4.05]){
    let score=-abs(l-ideal)*.73-abs(l-r.x)*.23+(l===r.lane?.62:0)
    for(let o of field){
     if(o===r||o.finished)continue
     const ahead=o.s-r.s,closing=r.v-o.v,predicted=ahead-closing*.86
     if(ahead>-7&&predicted<37&&abs(o.x-l)<driver.space)score-=15*clamp((39-predicted)/43,0,1)
     if(abs(ahead)<9&&abs(o.x-r.x)<abs(l-r.x)&&((o.x-r.x)*(l-r.x)>0))score-=22
    }
    if(score>high){high=score;r.lane=l}
   }
  }
  const curve=Math.max(abs(k),abs(bend(r.s))*.84)
  let target=(67.5-curve*(driver.name==='Titan'?1870:1280))*driver.pace*Math.sqrt(route().grip)
  if(driver.name==='Blaze'&&player.s>r.s&&player.s-r.s<26)target+=4
  let dx=clamp((r.lane-r.x)*1.72,-6,6)
  for(let o of field){
   if(o===r||o.finished)continue
   const gap=o.s-r.s
   if(gap>0&&gap<14&&abs(o.x-r.x)<2.28)target=Math.min(target,Math.max(0,o.v+(gap-6)*1.7))
   if(abs(gap)<5.2&&abs(o.x-r.x)<2.7&&dx*(o.x-r.x)>0)dx=0
  }
  r.v+=clamp(target-r.v,-22*dt,dt*10.7*driver.pace)
  r.x+=dx*dt;r.s+=r.v*dt;r.yaw=dx*.016+(driver.name==='Viper'?k*4:0)
  if(r.s>=END){r.finished=true;r.time=elapsed}
  if(!r.finished&&abs(r.s-player.s)<4.28&&abs(r.x-player.x)<2.12){
   const side=player.x>=r.x?1:-1
   player.x=clamp(r.x+2.16*side,-5.78,5.78);r.x=player.x-side*2.16
   player.lateral=side*3.5
   if(damage<=0){hit();player.v*=r.s>player.s?.82:.95;r.v*=.93}
  }
 }
 rank=1+pack.filter(r=>r.s>player.s||r.finished).length
}
