const routes=[
 {name:'Pacific Coast',label:'GOLDEN HOUR',color:'#ffd357',accent:0xff7235,grip:1,sky:0x337fc2,haze:0xffcf9f,fog:.0024,sun:0xffdea7,water:0x208cb0,road:0x393947,garage:844},
 {name:'Neon District',label:'NIGHT RAIN',color:'#62faff',accent:0xff298b,grip:.90,sky:0x070a29,haze:0x69378b,fog:.005,sun:0x96afff,water:0x16214e,road:0x151c37,garage:410},
 {name:'Alpine Fury',label:'LIGHT SNOW',color:'#a8e7ff',accent:0x2779cf,grip:.82,sky:0x3e6da8,haze:0xddeaff,fog:.0044,sun:0xdbeaff,water:0x6188ac,road:0x4b566d,garage:798}
]
let course=0,quality=1
const route=()=>routes[course]
function heading(s){
 if(course===0)return .46*sin(s/173)+.24*sin(s/98)+.16*sin(s/49)
 if(course===1)return .52*Math.tanh(2*sin(s/162))+.16*sin(s/61)
 return .55*sin(s/145)+.30*sin(s/79)+.19*sin(s/46)
}
function height(s){
 if(course===0)return 6*sin(s/161)+2.8*sin(s/64)
 if(course===1)return 2.8*sin(s/90)+3*sin(s/200)
 return 11*sin(s/178)+4*sin(s/78)+.016*s
}
function palm(s,l,h){
 const p=at(s,l,-1),top=p.clone().add(new V(l*.09,h,0))
 for(let i=0;i<5;i++){
  const f=a=>new V(.22*cos(a),0,.22*sin(a)),a=2*PI*i/5,b=a+1.257
  quad(p.clone().add(f(a)),p.clone().add(f(b)),top.clone().add(f(b)),top.clone().add(f(a)),0x805240)
 }
 for(let i=0;i<9;i++){
  const a=i*.699+s,r=3.4+random()*2
  const v=(d,y,w)=>top.clone().add(new V(d*cos(a)+w*sin(a),y,d*sin(a)-w*cos(a)))
  let m=v(r*.55,1,.72),n=v(r*.55,1,-.72),tip=v(r,-1.6+random()*2,0)
  tri(top,m,n,0x337c4a);tri(m,n,tip,i%2?0x196641:0x4b8743)
 }
}
function tower(s,side,l,w,h){
 const p=at(s,l*side,-3),c=side===1?0x2a2451:0x181f46
 const pts=(a,b,y)=>p.clone().add(new V(w*a*cos(heading(s))+w*b*sin(heading(s)),y,w*a*sin(heading(s))-w*b*cos(heading(s))))
 const neon=[0xf73197,0x34e8ff,0xac75ff,0xff8466][Math.floor(random()*4)]
 for(let i=0;i<4;i++){
  const face=(x,y)=>pts([x,1,-x,-1][i],[-1,x,1,-x][i],y)
  quad(face(-1,0),face(1,0),face(1,h),face(-1,h),c)
  const panel=(a,b,y,dy,col)=>{
   const lift=u=>{const pt=face(u,y);pt.x+=(pt.x-p.x)*.004;pt.z+=(pt.z-p.z)*.004;return pt}
   const a1=lift(a),b1=lift(b)
   quad(a1,b1,b1.clone().add(new V(0,dy,0)),a1.clone().add(new V(0,dy,0)),col)
  }
  panel(-1,-.96,0,h,neon);panel(-1,1,h-.7,.55,neon)
  if(i===0||i===(side===1?3:1))for(let y=5;y<h-3;y+=4){
   panel(-.91,.91,y,1.4,random()<.23?neon:0x414785)
   if(random()<.5)panel(-.86,-.3,y,.84,0xffdfa5)
  }
 }
}
