// All measurements in room units. Keep seat, mattress and prep heights aligned with the shared poses.
export const salons=['dune','fjord','shell','lunar','jazz'];
export function buildSalon({T,g,B,C,S,id,key,kind,roomAnchors,frame:f,cloth:c,gilt:m,accent:a}){
 const [dune,nord,pearl,moon,jazz]=salons.map(k=>k===key);
 const sides=[-1,1], glow=moon?m:0;
 const slab=(w,h,d,y,color,z=0)=>B(w,h,d,0,y,z,color,pearl?.14:moon?.085:.025);
 function plinth(w,d,h){
  if(moon||dune){
   slab(w*.85,h,d*.8,h/2,f);B(w*.86,.032,d*.81,0,h*.65,0,m,.01,glow);
  }else for(const u of sides)for(const v of sides){
   const x=u*(w/2-.09),z=v*(d/2-.09);
   C(pearl?.08:.055,.035,h,x,h/2,z,jazz?f:m).rotation.z=nord?u*.21:0;
   if(!nord)C(.046,.038,.05,x,.03,z,m);
  }
 }
 // Scallops, timber slats, shell fan, segmented pressure pads or brass record inlay.
 function panels(w,h,y,z){
  const n=dune?3:nord?9:pearl?7:moon?2:5;
  for(let i=0;i<n;i++){
   const t=(2*i+1)/n-1,x=t*w/2;
   if(pearl)S(.5,x*.91,y-.12*t*t,z,c,w/n*1.48,h*1.25,.25).rotation.z=-t*.47;
   else if(dune){B(w/n-.012,h*.75,.14,x,y-.09,z,a);S(w/n*.49,x,y+h*.24,z,a,1,.62,.23)}
   else if(nord)B(w/n*.74,h,.105,x,y,z,i%2?f:m,.015);
   else if(moon){
    B(w/n-.03,h,.19,x,y,z,c,.09);
    B(w/n*.62,.035,.021,x,y+.29*h,z+.099,m,.01,glow);
   }else B(w/n-.015,h*(1-.24*Math.abs(t)),.19,x,y,z,a,.065);
  }
  if(jazz)B(w+.03,.037,.04,0,y-h*.25,z+.099,m);
 }
 function emblem(x,y,z,r){
  if(jazz||moon){
   for(const [i,col] of [m,f,moon?a:0x211b2d,c,m].entries())
    S(r*[1,.93,.78,.32,.1][i],x,y,z+i*.012,col,1,1,.06,i===0?glow:0);
  }else if(nord||dune){
   for(let i=0;i<3;i++)B(r*(1.33-i*.35),r*(1.33-i*.35),.025,x,y,z+i*.018,[m,f,c][i],.01).rotation.z=Math.PI/4;
  }else{
   for(let i=-2;i<=2;i++)S(r*.55,x+Math.sin(i*1.257)*r*.55,y+Math.cos(i*1.257)*r*.55,z,m,.58,1,.2).rotation.z=-i*1.257;
   S(r*.3,x,y,z+.03,c);
  }
 }
 switch(kind){
  case 'chair':case 'sofa':{
   const wide=kind==='sofa',w=wide?1.98:.75;
   plinth(w,.74,.34);slab(w,.15,.79,.38,f);slab(w,.19,.75,.525,jazz?a:c,.04);
   panels(w,.67,.875,-.33);
   if(wide)for(const u of sides){
    if(pearl||dune)C(.125,.125,.75,.92*u,.65,.02,pearl?a:f).rotation.x=Math.PI/2;
    else B(.13,.33,.79,.93*u,.59,0,f);
    B(.32,.34,.16,.63*u,.8,-.073,jazz?c:a,.07).rotation.z=u*.17;
    emblem(.63*u,.8,.018,.11);
   }
   roomAnchors[id]={mode:'sit',x:wide?-.31:0,y:.62,z:.12,facing:0,approach:[0,.87]};break;
  }
  case 'bed':
   plinth(1.65,2.32,.34);slab(1.72,.22,2.42,.42,f);
   panels(1.74,1.05,.94,-1.19);
   slab(1.62,.25,2.25,.65,c);slab(1.69,.16,1.52,.84,a,.39);
   for(const u of sides)B(.71,.18,.42,.39*u,.85,-.76,c,.087);
   for(let i=0;i<(moon?2:nord?6:3);i++)slab(1.7,.02,.048,.924,i%2?c:m,.95-i*.09);
   roomAnchors[id]={mode:'lie',x:0,y:.96,z:.67,facing:0,approach:[1.22,.35]};break;
  case 'table':
   if(nord||jazz){
    for(const u of sides)for(const v of sides)B(.1,.87,.11,u*.59,.4,0,f).rotation.x=v*.52;
    B(1.24,.07,.08,0,.4,0,m);slab(1.84,.1,.91,.83,jazz?f:m);slab(1.8,.025,.88,.89,c);
   }else{
    C(.35,.47,.1,0,.05,0,f);C(.18,.32,.66,0,.43,0,a);C(.31,.31,.04,0,.16,0,m,.0);
    for(const [i,col] of [f,m,c].entries())C(.89-i*.02,.89-i*.02,.052,0,.77+i*.045,0,col,i===1?glow:0).scale.z=pearl?.72:moon?.61:.85;
   }break;
  case 'closet':case 'books':case 'kitchen':{
   const prep=kind==='kitchen',open=kind==='books',w=prep?2.18:1.38,d=prep?.78:.59,h=prep?.9:1.94;
   plinth(w,d,.18);slab(w,h-.18,open?.07:d,h/2+.09,f,open?-.25:0);
   if(open){
    for(const u of sides)B(.07,h,d,u*.65,h/2,0,f);
    for(let j=0;j<4;j++){
     const y=.18+j*.43;slab(w,.055,d,y,moon?c:f);
     const x=(j%2?1:-1)*(nord?.4:.34);
     for(let i=0;i<(jazz?5:4);i++){const size=.23+.035*((i+j)%4);B(.085,size,.31,x-.13+i*.093,y+.025+size/2,0,[m,c,a][i%3],.008)}
     if(j%2)C(.085,.145,.26,-x,y+.16,0,a);else S(.14,-x,y+.17,0,m,1,1,1,glow);
    }
   }else{
    const n=prep?(moon?2:4):2;
    for(let i=0;i<n;i++){
     const x=w*((i+.5)/n-.5);
     B(w/n-.026,h-.22,.076,x,h/2+.09,d/2,c,pearl?.09:.025);
     if(nord||jazz)for(let k=-2;k<=2;k++)B(.024,h-.34,.025,x+k*.072,h/2+.09,d/2+.045,nord?m:f);
     else emblem(x,h*.57,d/2+.055,prep?.13:.23);
     B(.045,.15,.065,x+(i%2?-1:1)*(w/n*.38),h*.56,d/2+.065,f);
    }
   }
   slab(w+.07,.09,d+.12,h+.046,moon?c:m);
   if(prep){
    slab(w,.28,.075,1.11,f,-.39);
    for(let i=0;i<7;i++)B(.29,.235,.03,(i-3)*.303,1.12,-.34,i%2?a:c);
    for(const x of [-.73,-.3])C(.183,.183,.027,x,1.008,0,f);
    C(.156,.125,.19,-.73,1.11,0,a);C(.16,.16,.03,-.73,1.21,0,m);S(.037,-.73,1.25,0,f);
    B(.69,.025,.47,.51,1.006,.03,nord?f:c);
    for(let i=0;i<3;i++)C(.075,.065,.15+i*.04,.33+i*.2,1.09+i*.02,-.18,[a,m,f][i]);
   }else if(pearl||dune||jazz){slab(w,.08,.19,h+.1,f);panels(w,.24,h+.16,0)};
   break;
  }
  case 'rug':
   for(let i=0;i<4;i++){
    const r=1.12-i*.078,y=.012+i*.008,col=[f,m,c,a][i];
    if(dune||nord)slab(r*2,.01,r*1.36,y,col);
    else C(r,r,.011,0,y,0,col).scale.z=moon?.65:1;
   }
   for(let i=0;i<6;i++){
    if(pearl||jazz)S(.27,.48*Math.cos(i*1.047),.044,.48*Math.sin(i*1.047),i%2?m:c,1,.018,1);
    else B(.19,.009,nord?.81:.19,(i-2.5)*.27,.045,0,i%2?m:c,.003).rotation.y=nord?.24:Math.PI/4;
   }break;
  case 'plant':
   C(.28,.19,.44,0,.22,0,f);C(.29,.29,.055,0,.415,0,m);
   for(let i=0;i<7;i++){
    const t=i*2.4,h=.31+i*.086,x=Math.cos(t)*.18,z=Math.sin(t)*.18;
    S(.17,x,.42+h/2,z,dune?0x468160:i%2?0x27685a:0x699450,dune?.58:.42,h*3,dune?.58:.78).rotation.z=-x*2;
    if(!nord&&i%2)S(.078,x*(1+h),.38+h,z,pearl?c:a,moon?.68:1,moon?1.6:1,1,glow);
   }break;
  case 'light':{
   C(.22,.25,.1,0,.05,0,f);C(.028,.05,1.42,0,.8,0,m);
   if(nord||dune)C(nord?.17:.26,nord?.36:.21,.42,0,1.51,0,c,m);
   else for(let i=-1;i<=1;i++)S(.18,i*.19,1.55-.19*i*i,0,c,moon?.48:.94,pearl?1.5:1,1,m);
   C(.13,.15,.05,0,1.70+(pearl?.09:0),0,f);
   const bulb=new T.PointLight(m,1.4,3);bulb.position.y=1.45;g.add(bulb);break;
  }
  case 'art':
   slab(1.24,.96,.07,.49,f);slab(1.16,.88,.036,.49,a,.05);
   emblem(0,.49,.082,.37);break;
 }
}
