'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NeonFurniture722=api;})(globalThis,()=>{
const specs=Object.freeze({mic:[100,172,18],dj:[200,156,20],seat:[152,112,20],speaker:[116,210,20],screen:[640,240,20],tower:[86,238,20],mirror:[180,190,20],gate:[370,196,20]});
const decor=Object.freeze([{id:'neon_screen',kind:'screen',x:920,y:205},{id:'neon_speaker_l',kind:'speaker',x:525,y:340},{id:'neon_speaker_r',kind:'speaker',x:1315,y:340},{id:'neon_tower_l',kind:'tower',x:455,y:240},{id:'neon_tower_r',kind:'tower',x:1385,y:240},{id:'neon_mirror',kind:'mirror',x:245,y:220},{id:'neon_gate',kind:'gate',x:920,y:1240}].map(Object.freeze));
const enabled=map=>map?.id==='microphone_neon_live';
const objectKind=o=>o.kind==='seat'?'seat':o.kind==='console'?(o.id.startsWith('mic_')?'mic':'dj'):null;
function bounds(kind){const s=Object.hasOwn(specs,kind)?specs[kind]:null;return s?{halfWidth:s[0]/2,above:s[1]-s[2],below:s[2]}:null;}
function valid(kind,part){return Object.hasOwn(specs,kind)&&['full','base','front'].includes(part)&&(part==='full'||['seat','gate'].includes(kind));}
function paint(g,kind,part='full'){if(!valid(kind,part))return false;g.save();
const rr=(x,y,w,h,r,c,s)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();if(s){g.strokeStyle=s;g.lineWidth=1.5;g.stroke();}};
const poly=(p,c)=>{g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
const oval=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill();};
const text=(s,x,y,n,c='#f8c4f2')=>{g.font='800 '+n+'px system-ui';g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);};
const led=(x,y,w,c='#e78ad5')=>rr(x,y,w,4,2,c);
const grad=(y,h,a,b)=>{const d=g.createLinearGradient(0,y,0,y+h);d.addColorStop(0,a);d.addColorStop(1,b);return d;};
const box=(x,y,w,h,d,c='#3d294c')=>{rr(x,y,w,h,3,c);poly([[x,y],[x+d,y-d*.5],[x+w+d,y-d*.5],[x+w,y]],'#886493');poly([[x+w,y],[x+w+d,y-d*.5],[x+w+d,y+h-d*.5],[x+w,y+h]],'#22182f');};
if(kind==='mic'){oval(0,2,38,10,'#100b1b99');oval(0,-2,30,9,'#44334f');oval(0,-4,23,5,'#967ba3');rr(-4,-112,8,110,3,grad(-112,110,'#d5c9e3','#514660'));rr(-2,-105,2,97,1,'#f2e6f3');poly([[-3,-111],[3,-117],[21,-137],[15,-141]],'#82708e');rr(9,-149,28,15,7,'#443648','#cfb2d5');rr(19,-149,13,15,6,'#a09aaf');for(let i=0;i<3;i++)rr(21+i*3,-147,1,11,1,'#4a4356');led(-15,-10,30,'#be77e8');rr(10,-144,5,3,1,'#83eee1');}
else if(kind==='dj'){
 oval(0,2,91,16,'#090a1bc4');box(-84,-88,153,88,16,grad(-88,88,'#324258','#221c33'));
 box(-90,-112,164,26,13,grad(-112,26,'#687993','#30334d'));
 for(const x of [-56,44]){
  oval(x,-101,24,9,'#100d19');oval(x,-101,20,7.5,'#68718d');oval(x,-101,16,6,'#25233b');oval(x,-101,11,4,'#3b3c57');oval(x,-101,4,2,'#f2b9ef');oval(x,-101,2,1,'#ffffff');
 }
 for(let i=0;i<5;i++){rr(-24+i*9,-109,4,15,1,'#202035');rr(-25+i*9,-105+(i%3)*3,6,3,1,'#91e7e2');}
 rr(-65,-70,126,41,7,'#1e172b','#be8cca');
 led(-59,-64,114,'#92e4ee');for(let i=0;i<8;i++)rr(-55+i*14,-37,9,3,1,i%3?'#8e69bd':'#80e8e5');
 text('NEON LIVE',-2,-49,18,'#e4cafa');
 led(-74,-17,138,'#7bd9de');
 for(const x of [-74,58])rr(x,-58,6,22,2,'#b286d0');
}
else if(kind==='seat'){
 if(part!=='front'){
  oval(0,3,70,13,'#090816b0');rr(-64,-83,128,65,19,grad(-83,65,'#71466d','#39253e'),'#bc7aa9');
  rr(-56,-76,112,40,13,grad(-76,40,'#8d517c','#633b65'));
  rr(-58,-35,116,25,9,grad(-35,25,'#ae719e','#784a75'),'#c88ab3');
  for(const x of [-36,-12,12,36]){rr(x-1,-72,2,32,1,'#ac729f');oval(x,-56,2,2,'#d7a9ca');}
  led(-45,-11,90,'#b57acb');rr(-48,-32,96,2,1,'#e5a9ce');
 }
 if(part!=='base'){rr(-69,-40,13,32,5,'#62415f','#a27499');rr(56,-40,13,32,5,'#62415f','#a27499');}
}
else if(kind==='speaker'){oval(0,2,49,13,'#100b1b99');box(-45,-178,78,178,12,'#24212e');rr(-37,-169,62,153,6,'#15121f','#705f85');for(const [y,r] of [[-132,23],[-69,29]]){oval(-6,y,r,r,'#594c6c');oval(-6,y,r-4,r-4,'#22202b');oval(-6,y,r*.43,r*.43,grad(y-r*.43,r*.86,'#967fa9','#302a42'));oval(-6,y,r*.19,r*.19,'#b49ac7');}led(-32,-20,52,'#dd83c9');for(const x of [-30,18])for(let k=0;k<3;k++)rr(x,-162+k*4,3,2,1,'#8c7ba1');}
else if(kind==='screen'){
 oval(0,1,290,15,'#100b1bbb');
 for(const x of [-272,272]){box(x-11,-174,22,174,8);rr(x-4,-54,8,50,2,'#81618f');}
 poly([[-313,-203],[-293,-217],[293,-217],[313,-203],[313,-62],[300,-43],[-300,-43],[-313,-62]],grad(-217,174,'#705373','#362943'));
 rr(-302,-207,604,159,13,'#271b34','#b17fb3');
 rr(-289,-199,578,140,9,grad(-199,140,'#21142e','#10172a'));
 for(let i=0;i<21;i++){
  const h=18+Math.sin(i*1.7)**2*62;
  rr(-270+i*26,-73-h,17,h,3,i%3===0?'#6ecdd6':'#6a4386');
 }
 rr(-201,-172,402,65,10,'#20142edc');text('NEON LIVE',0,-149,38);text('MİKROFON SENDE',0,-119,15,'#e3a0db');
 led(-280,-196,560,'#ec98d6');led(-279,-58,558,'#85e2e8');
 for(let x=-276;x<265;x+=24)rr(x,-51,12,3,1,'#83598e');
}
else if(kind==='tower'){oval(0,2,37,10,'#100b1b99');for(const x of [-23,17])rr(x,-191,6,191,2,'#9683ab');for(let i=0;i<6;i++){poly([[-20,-i*29],[20,-i*29-25],[20,-i*29-20],[-20,-i*29+5]],'#6c5c80');}for(const x of [-21,18]){rr(x-10,-211,27,25,6,'#44304f','#b38bc1');oval(x+3,-198,8,8,x<0?'#f6a5dd':'#8adce9');oval(x+3,-198,4,4,'#e9f6ff');}}
else if(kind==='mirror'){oval(0,2,80,13,'#100b1b99');box(-75,-53,140,53,10,'#63415e');rr(-61,-164,122,106,10,'#593d5d','#c890ba');rr(-48,-152,96,82,7,'#73859e');poly([[-43,-148],[-18,-148],[45,-88],[45,-73],[31,-73]],'#a9b3c4');for(let i=0;i<5;i++)for(const x of [-54,54])oval(x,-153+i*21,4,4,'#ffe2ba');led(-65,-19,125,'#c38bd9');}
else if(kind==='gate'){
 if(part!=='front')for(const x of [-165,143]){
  box(x,-145,22,145,9,grad(-145,145,'#58486a','#392842'));
  rr(x+4,-130,3,119,1,'#e193dc');rr(x+14,-130,3,119,1,'#8de3e7');
 }
 if(part!=='base'){
  poly([[-181,-152],[-165,-174],[165,-174],[181,-152],[167,-130],[-167,-130]],grad(-174,44,'#75537b','#392944'));
  rr(-160,-164,320,29,6,'#21192f','#c48ccc');
  text('NEON LIVE',0,-149,22,'#f9cff4');led(-161,-134,322,'#80d9df');
 }
}
g.restore();return true;}
function createRenderer(document){const cache=new Map();return {draw(g,kind,x=0,y=0,part='full'){if(!valid(kind,part))return false;const s=specs[kind],key=kind+':'+part;let c=cache.get(key);if(!c){c=document.createElement('canvas');c.width=s[0];c.height=s[1];const ctx=c.getContext('2d');ctx.translate(s[0]/2,s[1]-s[2]);paint(ctx,kind,part);cache.set(key,c);}g.drawImage(c,x-s[0]/2,y-s[1]+s[2]);return true;},size:()=>cache.size};}
return Object.freeze({enabled,decor,objectKind,bounds,paint,createRenderer});
});
