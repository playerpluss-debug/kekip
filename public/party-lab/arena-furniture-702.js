'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaFurniture702=api;})(globalThis,()=>{
 const specs=Object.freeze({seat:{w:124,h:140,below:24},console:{w:116,h:140,below:24},scoreboard:{w:560,h:222,below:22},podium:{w:310,h:130,below:26},speaker:{w:84,h:154,below:18},table:{w:150,h:100,below:20},display:{w:108,h:135,below:18},arch:{w:360,h:190,below:20}});
 const decor=Object.freeze([
 {id:'arena_scoreboard',kind:'scoreboard',x:960,y:245},{id:'arena_podium',kind:'podium',x:960,y:370},
 {id:'arena_speaker_left',kind:'speaker',x:545,y:310},{id:'arena_speaker_right',kind:'speaker',x:1375,y:310},
 {id:'arena_lounge_table',kind:'table',x:345,y:815},
 {id:'arena_arcade_display_a',kind:'display',x:1510,y:570},{id:'arena_arcade_display_b',kind:'display',x:1745,y:570},
 {id:'arena_gate',kind:'arch',x:960,y:1240}
 ].map(o=>Object.freeze(o)));
 const enabled=map=>map?.id==='arena_championship';
 function bounds(kind){const s=specs[kind];return s?{halfWidth:s.w/2,above:s.h-s.below,below:s.below}:null;}
 function paint(g,kind,part='full'){
  if(!Object.hasOwn(specs,kind)||!['full','base','front'].includes(part)||(part!=='full'&&!['seat','arch'].includes(kind)))return false;
  g.save();const rr=(x,y,w,h,r,c,stroke)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke();}};
  const poly=(points,c,stroke)=>{g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke();}};
  const ellipse=(x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();};
  const grad=(y,h,a,b)=>{const v=g.createLinearGradient(0,y,0,y+h);v.addColorStop(0,a);v.addColorStop(1,b);return v;};
  const label=(txt,x,y,size,c='#eee7ff')=>{g.font='800 '+size+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(txt,x,y);};
  const box=(x,y,w,h,d,top,front,side)=>{rr(x,y,w,h,3,front);poly([[x,y],[x+d,y-d*.45],[x+w+d,y-d*.45],[x+w,y]],top);poly([[x+w,y],[x+w+d,y-d*.45],[x+w+d,y+h-d*.45],[x+w,y+h]],side);};
  if(kind==='seat'){
   if(part!=='front'){ellipse(0,3,46,12,'#08071399');rr(-5,-15,10,20,4,'#66607e');rr(-32,1,64,7,3,'#262238');ellipse(-25,9,8,4,'#15121e');ellipse(25,9,8,4,'#15121e');
   rr(-34,-103,68,78,15,'#1c192d','#62528d');rr(-27,-96,54,66,12,grad(-96,66,'#6651a0','#30264f'),'#aa83ef');poly([[-33,-88],[-42,-78],[-37,-34],[-25,-30],[-25,-88]],'#433364');poly([[33,-88],[42,-78],[37,-34],[25,-30],[25,-88]],'#322747');
   rr(-19,-89,38,17,5,'#242037');label('K',0,-80,12,'#d8baff');rr(-36,-29,72,22,8,grad(-29,22,'#8b6bc0','#4b376e'),'#b38be8');}if(part!=='base'){rr(-44,-42,10,24,4,'#292337');rr(34,-42,10,24,4,'#292337');rr(-47,-44,16,8,3,'#7255a1');rr(31,-44,16,8,3,'#7255a1');}
  }else if(kind==='console'){
   ellipse(0,3,48,13,'#08071399');box(-38,-100,70,100,12,'#6f509f','#392b55','#201a34');rr(-33,-88,60,50,6,'#100e1e','#aa83ef');rr(-30,-85,54,44,4,grad(-85,44,'#232c44','#161c30'));rr(-34,-36,62,17,4,'#58407e');ellipse(-20,-27,4,3,'#79eadc');ellipse(15,-27,3,3,'#f2a6e9');ellipse(23,-27,3,3,'#f9d078');rr(-24,-13,47,5,2,'#a88cff');rr(-35,-95,64,6,2,'#b18afa');label('K',0,-6,9,'#e1cfff');
  }else if(kind==='scoreboard'){
   ellipse(0,1,260,19,'#09071377');for(const x of [-220,220])box(x-10,-150,20,150,8,'#8270b4','#38304c','#242034');
   rr(-265,-195,530,150,16,grad(-195,150,'#534278','#29213f'),'#ae8cf8');rr(-252,-182,504,124,10,'#101522','#7062af');rr(-244,-174,488,35,6,'#35254f');label('KEKIP  ARENA',0,-157,25,'#e8d6ff');label('NEON CHAMPIONSHIP',0,-120,17,'#a6dfe7');label('SKOR EKRANI',0,-90,13,'#a597c4');rr(-245,-66,490,4,2,'#9b73e2');
  }else if(kind==='podium'){
   ellipse(0,2,148,17,'#09071388');for(const [x,h,n,c] of [[-137,48,'2','#9cb0d2'],[-45,78,'1','#e9c36f'],[47,36,'3','#c98c72']]){box(x,-h,86,h,12,'#8f78b5','#4b356d','#30243f');rr(x+7,-h+10,72,4,2,c);label(n,x+43,-h/2+6,25,c);}
  }else if(kind==='speaker'){
   ellipse(0,2,36,11,'#09071388');box(-27,-128,48,128,10,'#514766','#242033','#171421');rr(-23,-120,40,103,5,'#14121f','#7862aa');for(const [y,r] of [[-94,14],[-53,17]]){ellipse(-3,y,r,r,'#504363');ellipse(-3,y,r-3,r-3,'#242031');ellipse(-3,y,r*.36,r*.36,'#8070a2');}rr(-19,-12,32,4,2,'#b48bf2');
  }else if(kind==='table'){
   ellipse(0,3,65,15,'#08071388');for(const x of [-37,37])rr(x-6,-43,12,43,3,'#322b45');ellipse(0,-43,62,20,'#33294b');ellipse(0,-49,62,20,'#7866a1');ellipse(0,-49,52,14,'#4b3e69');rr(-12,-55,24,9,3,'#87d3e2');
  }else if(kind==='display'){
   ellipse(0,3,43,12,'#08071388');box(-34,-103,61,103,12,'#4c7985','#263a50','#1a2438');rr(-29,-92,51,54,4,'#121d2d','#6db9c9');for(let i=0;i<5;i++)rr(-22+i*9,-47-(i%3+1)*9,5,(i%3+1)*9,1,'#74cfda');rr(-26,-29,46,5,2,'#83d5ce');label('ARCADE',-3,-16,10,'#a8e9e4');
  }else if(kind==='arch'){
   if(part!=='front'){ellipse(0,2,170,15,'#08071388');for(const x of [-155,135])box(x,-145,20,145,10,'#8061ad','#45315e','#27213c');}if(part!=='base'){rr(-165,-168,330,34,8,'#44305f','#ac88ef');rr(-151,-161,302,20,5,'#231a37');label('KEKIP ARENA',0,-151,17,'#d7b9ff');}
  }
  g.restore();return true;
 }
 function createRenderer(document){const cache=new Map();function draw(g,kind,x=0,y=0,part='full'){const s=Object.hasOwn(specs,kind)?specs[kind]:null;if(!s||!['full','base','front'].includes(part)||(part!=='full'&&!['seat','arch'].includes(kind)))return false;const key=kind+':'+part;let im=cache.get(key);if(!im){im=document.createElement('canvas');im.width=s.w;im.height=s.h;const c=im.getContext('2d');c.translate(s.w/2,s.h-s.below);paint(c,kind,part);cache.set(key,im);}g.drawImage(im,x-s.w/2,y-s.h+s.below);return true;}return {draw,size:()=>cache.size};}
 return Object.freeze({enabled,decor,bounds,paint,createRenderer});
});
