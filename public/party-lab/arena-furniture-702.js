'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaFurniture702=api;})(globalThis,()=>{
 const specs=Object.freeze({seat:{w:124,h:140,below:24},console:{w:116,h:140,below:24},scoreboard:{w:560,h:222,below:22},podium:{w:310,h:130,below:26},speaker:{w:84,h:154,below:18},table:{w:150,h:100,below:20},display:{w:108,h:135,below:18},arch:{w:360,h:208,below:20}});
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
   rr(-19,-89,38,17,5,'#242037');rr(-23,-67,3,30,1,'#80e9ef');rr(20,-67,3,30,1,'#80e9ef');for(let y=-64;y<-37;y+=7)rr(-15,y,30,1,1,'#b69ee655');label('K',0,-80,12,'#d8baff');rr(-36,-29,72,22,8,grad(-29,22,'#8b6bc0','#4b376e'),'#b38be8');}if(part!=='base'){rr(-44,-42,10,24,4,'#292337');rr(34,-42,10,24,4,'#292337');rr(-47,-44,16,8,3,'#7255a1');rr(31,-44,16,8,3,'#7255a1');}
  }else if(kind==='console'){
   ellipse(0,3,48,13,'#08071399');box(-38,-100,70,100,12,'#6f509f','#392b55','#201a34');rr(-33,-88,60,50,6,'#100e1e','#aa83ef');rr(-30,-85,54,44,4,grad(-85,44,'#232c44','#161c30'));rr(-34,-36,62,17,4,'#58407e');rr(-27,-79,48,3,1,'#72e5e9');for(let i=0;i<5;i++)rr(-25+i*9,-47-i%3*6,5,8+i%3*6,1,'#9e8aff');ellipse(-20,-27,4,3,'#79eadc');ellipse(15,-27,3,3,'#f2a6e9');ellipse(23,-27,3,3,'#f9d078');rr(-24,-13,47,5,2,'#a88cff');rr(-35,-95,64,6,2,'#b18afa');label('K',0,-6,9,'#e1cfff');
  }else if(kind==='scoreboard'){
   ellipse(0,1,260,19,'#060712aa');
   for(const x of [-220,220]){
    box(x-10,-150,20,150,8,'#8f86b7','#302f48','#1a1c2e');
    rr(x-8,-52,16,48,3,grad(-52,48,'#565873','#25283d'));
    rr(x-4,-41,8,31,3,'#74dce4');
   }
   poly([[-270,-185],[-253,-199],[253,-199],[270,-185],[270,-62],[253,-46],[-253,-46],[-270,-62]],grad(-199,153,'#726e9a','#272a41'),'#b3a7df');
   rr(-258,-191,516,139,9,'#17192d','#555679');
   rr(-252,-182,504,124,6,'#101524','#769db9');
   rr(-243,-174,486,33,5,'#262445');for(const x of [-238,220]){rr(x,-135,18,66,3,'#25394b');for(let i=0;i<6;i++)rr(x+4,-130+i*10,10,4,1,i%2?'#9d83f5':'#78e8e5');}
   label('KEKIP ARENA',0,-157,24);
   label('NEON CHAMPIONSHIP',0,-118,17,'#86e9e7');
   for(let x=-243;x<230;x+=17)rr(x,-55,12,3,1,x%3===0?'#c498ff':'#76d6e5');
  }else if(kind==='podium'){
   ellipse(0,2,148,17,'#090712aa');
   for(const [x,h,n,c] of [[-137,48,'2','#c2d4f0'],[-45,78,'1','#f4d48b'],[47,36,'3','#e4a486']]){
    box(x,-h,86,h,12,'#746c9e',grad(-h,h,'#453c66','#211d36'),'#292640');
    rr(x+4,-h+7,78,Math.max(20,h-10),4,'#24263c','#5f587b');
    rr(x+8,-h+8,70,3,1,c);
    rr(x+8,-6,70,2,1,'#887ca0');rr(x+8,-h+14,3,Math.max(8,h-23),1,c);rr(x+75,-h+14,3,Math.max(8,h-23),1,c);
    label(n,x+44,-h/2+4,24,c);
   }
  }else if(kind==='speaker'){
   ellipse(0,2,36,11,'#09071388');box(-27,-128,48,128,10,'#514766','#242033','#171421');rr(-23,-120,40,103,5,'#14121f','#7862aa');for(const [y,r] of [[-94,14],[-53,17]]){ellipse(-3,y,r,r,'#504363');ellipse(-3,y,r-3,r-3,'#242031');ellipse(-3,y,r*.36,r*.36,'#8070a2');}rr(-19,-12,32,4,2,'#b48bf2');
  }else if(kind==='table'){
   ellipse(0,3,65,15,'#08071388');for(const x of [-37,37])rr(x-6,-43,12,43,3,'#322b45');ellipse(0,-43,62,20,'#33294b');ellipse(0,-49,62,20,'#7866a1');ellipse(0,-49,52,14,'#4b3e69');rr(-12,-55,24,9,3,'#87d3e2');ellipse(0,-49,45,10,'#544675');rr(-17,-55,34,9,3,'#24283e','#87d3e2');
  }else if(kind==='display'){
   ellipse(0,3,43,12,'#08071388');box(-34,-103,61,103,12,'#4c7985','#263a50','#1a2438');rr(-29,-92,51,54,4,'#121d2d','#6db9c9');for(let i=0;i<5;i++)rr(-22+i*9,-47-(i%3+1)*9,5,(i%3+1)*9,1,'#74cfda');rr(-26,-29,46,5,2,'#83d5ce');rr(-29,-85,3,47,1,'#9df4e5');rr(19,-85,3,47,1,'#9df4e5');label('ARCADE',-3,-16,10,'#a8e9e4');
  }else if(kind==='arch'){
   if(part!=='front'){
    ellipse(0,2,170,15,'#060711aa');
    for(const x of [-155,135]){
     box(x,-149,20,149,10,'#7d719e',grad(-149,149,'#434866','#252638'),'#22243a');
     rr(x+4,-125,3,113,1,'#7ee3ee');rr(x+13,-126,3,113,1,'#be91fc');
     rr(x-1,-10,28,10,3,'#393e5a','#6d7192');
    }
   }
   if(part!=='base'){
    poly([[-169,-157],[-153,-184],[153,-184],[169,-157],[155,-138],[-155,-138]],grad(-184,46,'#5d587e','#282840'),'#ad99d9');
    rr(-150,-176,300,30,6,'#17192d','#585582');
    rr(-145,-176,290,2,1,'#91ecf4');rr(-145,-147,290,2,1,'#bd8df6');
    label('NEON CHAMPIONSHIP',0,-161,17,'#e6dcff');
   }
  }
  g.restore();return true;
 }
 function createRenderer(document){const cache=new Map();function draw(g,kind,x=0,y=0,part='full'){const s=Object.hasOwn(specs,kind)?specs[kind]:null;if(!s||!['full','base','front'].includes(part)||(part!=='full'&&!['seat','arch'].includes(kind)))return false;const key=kind+':'+part;let im=cache.get(key);if(!im){im=document.createElement('canvas');im.width=s.w;im.height=s.h;const c=im.getContext('2d');c.translate(s.w/2,s.h-s.below);paint(c,kind,part);cache.set(key,im);}g.drawImage(im,x-s.w/2,y-s.h+s.below);return true;}return {draw,size:()=>cache.size};}
 return Object.freeze({enabled,decor,bounds,paint,createRenderer});
});
