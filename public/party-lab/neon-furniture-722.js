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
const box=(x,y,w,h,d,c='#3d294c')=>{rr(x,y,w,h,3,c);poly([[x,y],[x+d,y-d*.5],[x+w+d,y-d*.5],[x+w,y]],'#886493');poly([[x+w,y],[x+w+d,y-d*.5],[x+w+d,y+h-d*.5],[x+w,y+h]],'#22182f');};
if(kind==='mic'){oval(0,2,38,10,'#100b1b99');oval(0,-2,30,9,'#44334f');oval(0,-4,23,5,'#967ba3');rr(-4,-112,8,110,3,'#ab98bd');rr(-2,-105,2,97,1,'#f2e6f3');poly([[-3,-111],[3,-117],[21,-137],[15,-141]],'#82708e');rr(9,-149,28,15,7,'#443648','#cfb2d5');rr(19,-149,13,15,6,'#a09aaf');for(let i=0;i<3;i++)rr(21+i*3,-147,1,11,1,'#4a4356');led(-15,-10,30,'#be77e8');}
else if(kind==='dj'){oval(0,2,91,16,'#100b1b99');box(-84,-88,153,88,16,'#34263f');box(-90,-112,164,26,13,'#4f3b63');for(const x of [-56,44]){oval(x,-101,24,9,'#100d19');oval(x,-101,18,7,'#826598');oval(x,-101,4,2,'#f2b9ef');}for(let i=0;i<5;i++){rr(-24+i*9,-108,4,14,1,'#292035');rr(-25+i*9,-105+(i%3)*3,6,3,1,'#8de5d8');}rr(-65,-70,126,41,7,'#1e172b','#d18dc6');text('NEON LIVE',-2,-49,19);led(-74,-17,138,'#7bd9de');}
else if(kind==='seat'){if(part!=='front'){oval(0,3,70,13,'#100b1b99');rr(-64,-83,128,65,19,'#51314f','#ac679c');rr(-56,-76,112,40,13,'#885581');rr(-58,-35,116,25,9,'#a66e9c');for(const x of [-33,0,33])rr(x-1,-71,2,29,1,'#b57aa6');led(-45,-11,90,'#d992d1');}if(part!=='base'){rr(-69,-40,13,32,5,'#62415f','#a27499');rr(56,-40,13,32,5,'#62415f','#a27499');}}
else if(kind==='speaker'){oval(0,2,49,13,'#100b1b99');box(-45,-178,78,178,12,'#24212e');rr(-37,-169,62,153,6,'#15121f','#705f85');for(const [y,r] of [[-132,23],[-69,29]]){oval(-6,y,r,r,'#594c6c');oval(-6,y,r-4,r-4,'#22202b');oval(-6,y,r*.43,r*.43,'#7b608c');}led(-32,-20,52,'#dd83c9');}
else if(kind==='screen'){oval(0,1,290,15,'#100b1b99');for(const x of [-272,272])box(x-11,-174,22,174,8);rr(-302,-212,604,166,14,'#392443','#bb80bb');rr(-289,-199,578,140,9,'#170e23');for(let i=0;i<21;i++){const h=18+Math.sin(i*1.7)**2*62;rr(-270+i*26,-73-h,17,h,3,i%3===0?'#6dcbd5':'#6b3b89');}rr(-201,-172,402,65,10,'#20142edc');text('NEON LIVE',0,-149,38);text('MİKROFON SENDE',0,-119,15,'#e3a0db');led(-280,-190,560,'#e88ed3');}
else if(kind==='tower'){oval(0,2,37,10,'#100b1b99');for(const x of [-23,17])rr(x,-191,6,191,2,'#9683ab');for(let i=0;i<6;i++){poly([[-20,-i*29],[20,-i*29-25],[20,-i*29-20],[-20,-i*29+5]],'#6c5c80');}for(const x of [-21,18]){rr(x-10,-211,27,25,6,'#44304f','#b38bc1');oval(x+3,-198,8,8,x<0?'#f6a5dd':'#8adce9');}}
else if(kind==='mirror'){oval(0,2,80,13,'#100b1b99');box(-75,-53,140,53,10,'#63415e');rr(-61,-164,122,106,10,'#593d5d','#c890ba');rr(-48,-152,96,82,7,'#73859e');poly([[-43,-148],[-18,-148],[45,-88],[45,-73],[31,-73]],'#a9b3c4');for(let i=0;i<5;i++)for(const x of [-54,54])oval(x,-153+i*21,4,4,'#ffe2ba');led(-65,-19,125,'#c38bd9');}
else if(kind==='gate'){if(part!=='front')for(const x of [-165,143]){box(x,-145,22,145,9);led(x+4,-130,13,'#e193dc');}if(part!=='base'){rr(-178,-171,356,43,10,'#4d315c','#d594d7');text('NEON LIVE',0,-150,23);led(-162,-132,324,'#80d9df');}}
g.restore();return true;}
function createRenderer(document){const cache=new Map();return {draw(g,kind,x=0,y=0,part='full'){if(!valid(kind,part))return false;const s=specs[kind],key=kind+':'+part;let c=cache.get(key);if(!c){c=document.createElement('canvas');c.width=s[0];c.height=s[1];const ctx=c.getContext('2d');ctx.translate(s[0]/2,s[1]-s[2]);paint(ctx,kind,part);cache.set(key,c);}g.drawImage(c,x-s[0]/2,y-s[1]+s[2]);return true;},size:()=>cache.size};}
return Object.freeze({enabled,decor,objectKind,bounds,paint,createRenderer});
});
