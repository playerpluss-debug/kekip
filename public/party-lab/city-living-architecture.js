// Living World • skyline and shopfronts. Coordinates refer to the unprojected
// facade paintings. Follow their actual transforms, including tapered roofs.
(function(root){
 'use strict';
 const world=root.CityLivingWorld;
 if(!world)return;
 const tau=Math.PI*2,ink='#42263c',gold='#e5a34f',light='#ffdf98';
 const cache=new Map();
 function stroke(c,d,color,w){
  c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d));
 }
 function shape(c,d,fill,line=ink,w=1.8){
  const p=new Path2D(d);c.fillStyle=fill;c.fill(p);
  if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(p);}
 }
 function disc(c,x,y,r,fill){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
 }
 function metal(c,d,w=4){
  stroke(c,d,ink,w+2);stroke(c,d,gold,w);stroke(c,d,light,w*.38);
 }
 function star(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  shape(c,'M0 -1.3L.25 -.26 1 0 .25 .26 0 1.3 -.25 .26 -1 0 -.25 -.26Z',light,'#a86735',.09);
  c.restore();
 }
 // Sprite origins are centred. All keys come from a finite set of designs.
 function sprite(c,id,w,h,paint){
  let b=cache.get(id);
  if(!b){
   b=document.createElement('canvas');b.width=2*w;b.height=2*h;
   const q=b.getContext('2d');q.translate(w,h);q.scale(2,2);q.lineJoin=q.lineCap='round';
   paint(q);cache.set(id,b);
  }
  c.drawImage(b,-w/2,-h/2,w,h);
 }
 function satin(c,x0,y0,x1,y1,colors){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
 }
 function drape(c,rose){
  const dark=rose?'#82334d':'#44294f',mid=rose?'#d85573':'#845090',pale=rose?'#ffacac':'#d09adf';
  for(const direction of [-1,1]){
   c.save();c.scale(direction,1);
   shape(c,'M-68 -49H-33 Q-38 -21 -59 9 Q-49 29 -51 47 H-68Z',
    satin(c,-68,0,-36,0,[dark,pale,mid,dark,mid,pale]),dark);
   stroke(c,'M-53 -46Q-54 -19 -63 8L-59 43',dark,1.3);
   metal(c,'M-67 6L-56 10L-55 17',1.7);disc(c,-55,17,2.6,light);
   c.restore();
  }
  shape(c,'M-68 -48Q-36 -23 0 -42Q36 -23 68 -48V-54H-68Z',mid,gold,2);
  star(c,0,-41,5);
 }
 function shelf(c){
  const colors=['#a14a43','#4b5865','#6b873e','#a17065','#544569','#32796f'];
  c.fillStyle='#593a37';c.fillRect(-35,-1,70,7);
  for(let j=0;j<12;j++){
   const x=j*5.5-33,h=11+(j*7)%10;
   c.fillStyle=colors[(j*5)%6];c.fillRect(x,-h,5,h);
   c.fillStyle='#e7bb77';c.fillRect(x,-h+3,4,1.6);c.fillRect(x,-3,4,1);
  }
  metal(c,'M-35 1H35',1.8);
 }
 function gable(c,blue){
  const wood=blue?'#354163':'#773641';
  shape(c,'M-38 17L0 -17L38 17L0 8Z',wood,'#ad865c',2);
  metal(c,'M-31 13L0 -12L31 13 M0 -9V13',2.5);
  for(const d of [-1,1]){
   c.save();c.scale(d,1);stroke(c,'M1 9Q4 -1 13 5Q21 11 10 12Q6 11 10 8',light,2);c.restore();
  }
  star(c,0,2,5);
 }
 function civicWindow(c){
  c.scale(.59,.89);c.globalAlpha=.72;
  const glass=satin(c,0,-48,0,44,['#503165','#486489','#658da0','#f9be77']);
  shape(c,'M-25 42V-19A25 25 0 0 1 25 -19V42Z',glass,'#673f47',3);
  stroke(c,'M-22 42V-18A22 22 0 0 1 22 -18V42M0 -41V42M-22 -15H22M-22 24H22',light,2.5);
  shape(c,'M-18 1L0 -13L18 1L0 22Z','#513855',gold,2);star(c,0,3,10);
  stroke(c,'M-21 -17L0 -37L21 -17 M-21 25L-5 41 M21 25L5 41',gold,2);
 }
 function valance(c){
  for(let j=0;j<7;j++){
   const x=-91+j*26;
   c.save();c.translate(x,0);
   shape(c,'M0 -6Q13 6 26 -6L26 1Q13 17 0 1Z',j%2?'#f9e2d0':'#8d557c','#d0a067',1.1);
   disc(c,0,4,2.7,gold);c.restore();
  }
 }
 function ribbon(c){
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   shape(c,'M0 0 Q25 12 42 32L27 26 24 39Q18 15 0 5Z','#bf4767','#843251',1.5);
   shape(c,'M0 1 Q36 -40 39 -11Q47 19 0 5Z',satin(c,0,-18,3,11,['#a43c55','#ffb4b2','#da6384','#812a4f']),'#88304b');
   stroke(c,'M3 1Q27 -12 32 -6',light,1.6);c.restore();
  }
  disc(c,0,1,9,gold);disc(c,0,1,7,'#a53c62');star(c,0,0,4);
 }
 function dial(c){
  disc(c,0,0,33,'#8e5b36');disc(c,0,0,31,satin(c,-16,-28,16,28,[gold,'#fff0b9','#c87b3d',light]));disc(c,0,0,27,'#362645');
  disc(c,0,0,21,'#fbe5b4');
  for(let i=0;i<12;i++){
   c.rotate(tau/12);disc(c,0,-24,i%3?1.35:2.2,light);
   c.fillStyle='#995d43';c.fillRect(-.8,-21,1.6,i%3?2:4);
  }
 }
 function hand(c,a,r,w){
  c.save();c.rotate(a);c.beginPath();c.moveTo(0,4);c.lineTo(0,-r);
  c.strokeStyle='#3d2538';c.lineWidth=w;c.stroke();c.restore();
 }
 function civic(c,hour){
  c.save();c.transform(1,.35,0,1.06,0,0);
  sprite(c,'clock',70,70,dial);
  hand(c,hour*tau/12,14,4);hand(c,hour*tau,20,2.3);
  disc(c,0,0,3.2,ink);disc(c,0,0,1.7,gold);c.restore();
 }
 function standard(c,t,wind){
  metal(c,'M0 6V-69',4);
  disc(c,0,-70,5,gold);disc(c,-1,-72,2,light);
  const d=4+Math.sin(t*.002)*wind*6;
  const cloth='M2 -62 Q22 '+(-66+d)+' 39 -55 T83 '+(-54+d)+' L67 -36 L85 '+(-18+d)+' Q58 -8 40 -18 T2 -25Z';
  shape(c,cloth,'#462957',gold,2.4);
  shape(c,'M4 -59Q20 -61 35 -55L35 -23Q18 -29 4 -27Z','#765493',null);
  star(c,22,-43,11);star(c,47,-36,5);
 }
 function orrery(c){
  shape(c,'M-23 37 L-12 30 -5 18 H5L12 30 23 37L0 45Z','#35635c',ink,3);
  metal(c,'M-22 36 L0 44 22 36 M-10 31 L0 34 10 31',2.8);
  disc(c,0,0,35,ink);disc(c,0,0,33,gold);disc(c,0,0,30,'#224752');
  const sky=c.createRadialGradient(-11,-13,2,0,0,32);
  sky.addColorStop(0,'#6cacaa');sky.addColorStop(1,'#172e46');disc(c,0,0,29,sky);
  c.rotate(.42);
  metal(c,'M0 -44V43',2);
  for(const r of [15,29]){
   c.beginPath();c.ellipse(0,0,r,30,0,0,tau);c.strokeStyle=light;c.lineWidth=1.6;c.stroke();
  }
  metal(c,'M-32 -6 Q0 17 32 -6',3);
  disc(c,0,-43,4,light);star(c,0,3,9);
  c.rotate(-.84);metal(c,'M-46 0 C-50 -20 50 -20 46 0 C42 18 -42 18 -46 0',2.7);
 }
 function books(c){
  metal(c,'M0 4V-42 M-4 -34H-62 M-8 -18Q-12 -34 -33 -34 M-51 -33V-19 M-19 -33V-19',3);
  shape(c,'M-63 -19H-7V20Q-20 25 -35 30Q-50 25 -63 20Z','#204540',light,2);
  shape(c,'M-55 -7Q-45 -10 -35 -3Q-23 -10 -14 -7V12Q-25 10 -35 16Q-46 10 -55 12Z','#ffe2aa',gold,2);
  stroke(c,'M-35 -3V15 M-52 -2L-40 1 M-51 3L-41 6 M-29 1L-17 -2 M-29 6L-17 3','#956149',1.6);
 }
 function beacon(c){
  shape(c,'M-49 13 L-49 -7 -23 -21 26 -21 49 -7 49 13 0 30Z','#392154',ink,3);
  shape(c,'M-49 -7 L0 9 49 -7 49 12 0 29 -49 12Z','#5c3878',gold,2);
  for(const d of [-1,1]){
   c.save();c.scale(d,1);stroke(c,'M6 17L42 4','#df92ff',5);stroke(c,'M6 17L42 4','#fff3ff',2);c.restore();
  }
  disc(c,0,-25,39,'#351d49');disc(c,0,-25,35,'#e07cf6');disc(c,0,-25,31,'#33204f');
  disc(c,0,-25,27,satin(c,0,-52,0,1,['#ad5ccd','#552b7d','#27193d']));
  shape(c,'M4 -53L-18 -21H-4L-9 3 19 -32H6L13 -53Z','#ffbd65','#fff1af',2.3);
  star(c,-30,-49,7);star(c,31,-8,5);
 }
 function crystal(c){
  shape(c,'M-44 11L-22 1 25 1 44 11V19L0 34 -44 19Z',satin(c,-44,0,44,0,['#835478','#422741','#794e68']),ink,2);
  metal(c,'M-44 11L0 26 44 11',3.5);
  shape(c,'M-35 -16 L-17 -35H17L35 -16 0 15Z','#a380c4',light,2.5);
  shape(c,'M-35 -16L-13 -16 0 15Z','#674080',null);
  shape(c,'M-13 -16L0 -35 14 -16Z','#ffe3f7',null);
  shape(c,'M14 -16L35 -16 0 15Z','#764782',null);
  shape(c,'M-13 -16L14 -16 0 15Z',satin(c,-1,-16,0,13,['#ffe4ff','#bc79d7','#8167c4']),null);
  stroke(c,'M-35 -16H35 M-17 -35L-13 -16 0 15 14 -16 17 -35',light,1.6);
  star(c,19,-26,9);
 }
 function tailor(c){
  shape(c,'M-41 9L0 -4 41 9V20L0 34 -41 20Z','#b35c74');
  metal(c,'M-41 10L0 24 41 10 M-40 19L0 33 40 19',3);
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   shape(c,'M-7 -5L26 -47 Q30 -31 6 -3 L-9 10Z','#ffeccd','#9b5833',2);
   disc(c,-14,4,13,ink);disc(c,-14,4,11.6,gold);disc(c,-14,4,8,'#922e5c');
   c.restore();
  }
  disc(c,0,-10,4.5,'#964358');disc(c,0,-11,3,light);
 }
 function vane(c,blue){
  metal(c,'M0 10V-56 M-38 -26H35',3.2);
  shape(c,'M-42 -26L-28 -33V-19Z M27 -26L38 -35 35 -26 38 -17Z',gold,ink,1.6);
  shape(c,'M-16 7Q-4 -3 0 -10 Q4 -3 16 7L0 14Z',blue?'#344464':'#7d3d38',gold,2);
  if(blue){
   shape(c,'M6 -66 A19 19 0 1 0 13 -37Q-11 -39 6 -66Z',light,ink,2);
   star(c,10,-52,8);
  }else{
   shape(c,'M-23 -44L-14 -48Q-10 -55 -3 -49L10 -68 Q17 -54 6 -44L25 -52 17 -42 25 -38Q6 -34 -2 -37L-14 -43Z',gold,ink,2);
   disc(c,-11,-48,1.4,ink);
  }
  disc(c,0,-26,5,ink);disc(c,0,-26,3.5,light);
 }
 // Native ridge intersections for the eight painted house variants.
 const ridges={
  'house-red':{east:[292,69],west:[245,80],north:[259,87],south:[283,85]},
  'house-blue':{east:[281,76],west:[257,79],north:[263,96],south:[296,91]}
 };
 function halo(c,tint,radius,strength){
  if(strength<.02)return;
  c.save();c.globalAlpha*=strength;c.globalCompositeOperation='screen';
  c.scale(radius/48,radius/48);
  sprite(c,tint,96,96,q=>{
   const radial=q.createRadialGradient(0,0,0,0,0,48);
   radial.addColorStop(0,tint);radial.addColorStop(.43,tint+'72');radial.addColorStop(1,tint+'00');
   q.fillStyle=radial;q.fillRect(-48,-48,96,96);
  });
  c.restore();
 }
 function architecture(ctx,a,model,x,y,z,t,s,w,still){
  if(ctx.globalAlpha<.05)return;
  const id=a.facadeBuilding,roof=ridges[id]?.[a.facing];
  if(!roof&&a.facing!=='south')return;
  const time=still?0:t,wind=still?0:w.wind,alpha=ctx.globalAlpha;
  function mount(u,v,scale,paint){
   const part=model.parts.find(p=>u<p.to)||model.parts.at(-1);
   const px=x+(part.sx*u+part.tx)*z,py=y+(part.sy*v+part.shear*u+part.ty)*z;
   if(px<-130*z||px>width+130*z||py<-100*z||py>height+130*z)return;
   ctx.save();
   try{
    ctx.translate(px,py);ctx.scale(scale*z,scale*z);ctx.lineCap=ctx.lineJoin='round';
    paint(ctx);
   }finally{ctx.restore();}
  }
  function wall(u,v,slope,scale,key,w,h,paint){
   const part=model.parts.find(p=>u<p.to)||model.parts.at(-1);
   mount(u,v,scale,c=>{
    c.transform(part.sx,part.shear+part.sy*slope,0,part.sy,0,0);
    sprite(c,key,w,h,paint);
   });
  }
  function pool(u,v,rx,ry,power){
   if(s.lamps<.015)return;
   const p=model.parts.find(p=>u<p.to)||model.parts.at(-1);
   world.lit.push({kind:'wall',warm:true,x:x+(p.sx*u+p.tx)*z,y:y+(p.sy*v+p.shear*u+p.ty)*z,
    rx:rx*z,ry:ry*z,power:alpha*s.lamps*power});
  }
  if(roof){
   const blue=id==='house-blue';
   mount(...roof,.93,c=>sprite(c,blue?'moon':'bird',94,146,q=>vane(q,blue)));
   const fronts=a.facing==='east'||a.facing==='south';
   if(fronts){
    const east=a.facing==='east';
    const [u,v]=blue?(east?[382,176]:[176,188]):(east?[402,174]:[166,188]);
    wall(u,v,east?-.31:.31,.82,blue?'blueGable':'redGable',84,44,q=>gable(q,blue));
   }
   return;
  }
  switch(id){
   case 'townhall':
    mount(211,154,model.parts[0].sx*.92,c=>{civic(c,s.hour);halo(c,'#ffd17a',60,s.lamps*.47);});
    wall(406,417,-.40,1,'civic',60,98,civicWindow);
    wall(460,391,-.40,1,'civic',60,98,civicWindow);
    mount(244,39,.91,c=>standard(c,time,wind));
    pool(212,151,84,84,1);pool(203,427,127,153,.68);break;
   case 'library':
    mount(316,-9,1.12,c=>{
     sprite(c,'orrery',112,108,orrery);
     halo(c,'#67ecff',58,.62*s.lamps);
     const a=time*.00075;star(c,43*Math.cos(a),-20*Math.cos(a)+12*Math.sin(a),5);
    });
    mount(49,259,1.12,c=>{c.transform(1,-.32,0,1,0,0);sprite(c,'book',142,94,books);});
    wall(398,430,-.46,.77,'bookshelf',76,48,shelf);
    wall(480,393,-.46,.77,'bookshelf',76,48,shelf);
    pool(316,10,108,108,1);pool(423,355,140,154,.78);break;
   case 'games':
    if(a.expectedWidth!==880)return;
    mount(411,42,1.22,c=>{
     sprite(c,'arcade',110,140,beacon);
     c.save();c.translate(0,-24);halo(c,'#ff7bd9',69,s.lamps*.75);c.restore();
     if(!still)for(let i=0;i<12;i++){
      const f=tau*i/12;disc(c,35*Math.cos(f),-25+35*Math.sin(f),2.7,'rgba(255,255,255,'+(.5+.5*Math.cos(f-time*.003))+')');
     }
    });
    for(let i=0;i<10;i++){
     mount(135+30.5*i,431+5.4*i,1,c=>{
      disc(c,0,0,4.4,'#59355b');
      disc(c,0,0,3.4,still||Math.cos(time*.004-i*.86)<.33?'#ffbf6c':'#fff6b4');
     });
    }
    pool(411,40,130,112,1);
    pool(287,454,154,75,.76);break;
   case 'shop':
    wall(420,436,-.37,.94,'plum',146,114,c=>drape(c,false));
    wall(158,374,.25,.97,'hem',196,32,valance);
    mount(352,46,1.26,c=>{sprite(c,'jewel',98,88,crystal);halo(c,'#cc94ff',71,s.lamps*.7);});
    pool(352,42,106,94,1);pool(407,398,142,150,.78);break;
   case 'atelier':
    wall(452,390,-.31,.97,'rose',146,114,c=>drape(c,true));
    wall(189,336,.26,.84,'bow',98,84,ribbon);
    mount(388,96,1.17,c=>{sprite(c,'tailor',96,105,tailor);halo(c,'#ff9669',65,s.lamps*.58);});
    pool(388,87,110,98,1);pool(452,394,131,134,.82);break;
  }
 }
 world.architecture=architecture;
})(globalThis);
