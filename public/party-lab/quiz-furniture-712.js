'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QuizFurniture712=api;})(globalThis,()=>{
const specs=Object.freeze({screen:[560,224,24],lectern:[122,145,18],desk:[166,137,20],clock:[148,148,16],seat:[142,110,18],camera:[100,156,20],gate:[340,180,20]});
const decor=Object.freeze([{id:'quiz_screen',kind:'screen',x:880,y:240},{id:'quiz_clock',kind:'clock',x:880,y:570},{id:'quiz_lectern_a',kind:'lectern',x:235,y:565},{id:'quiz_lectern_b',kind:'lectern',x:445,y:565},{id:'quiz_camera_a',kind:'camera',x:610,y:355},{id:'quiz_camera_b',kind:'camera',x:1150,y:355},{id:'quiz_seat_a',kind:'seat',x:170,y:990},{id:'quiz_seat_b',kind:'seat',x:460,y:990},{id:'quiz_gate',kind:'gate',x:880,y:1150}].map(Object.freeze));
const enabled=map=>map?.id==='late_answer_studio';
function bounds(kind){const s=specs[kind];return s?{halfWidth:s[0]/2,above:s[1]-s[2],below:s[2]}:null;}
function paint(g,kind,part='full'){if(!Object.hasOwn(specs,kind)||!['full','base','front'].includes(part)||(part!=='full'&&!['gate','seat'].includes(kind)))return false;g.save();
const rr=(x,y,w,h,r,c,s)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();if(s){g.strokeStyle=s;g.lineWidth=1.5;g.stroke();}};
const poly=(a,c)=>{g.fillStyle=c;g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
const oval=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill();};
const txt=(s,x,y,n,c='#d1e7ff')=>{g.font='800 '+n+'px system-ui';g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);};
const box=(x,y,w,h,d,c='#263954')=>{rr(x,y,w,h,3,c);poly([[x,y],[x+d,y-d*.45],[x+w+d,y-d*.45],[x+w,y]],'#6485aa');poly([[x+w,y],[x+w+d,y-d*.45],[x+w+d,y+h-d*.45],[x+w,y+h]],'#17273d');};
const led=(x,y,w,c='#82d9ff')=>rr(x,y,w,4,2,c);
if(kind==='screen'){oval(0,1,260,17,'#0b102099');for(const x of [-225,225])box(x-9,-145,18,145,7);rr(-265,-192,530,148,14,'#283a57','#90bfff');rr(-251,-180,502,124,8,'#111d31','#476b99');led(-245,-172,490);txt('PRIME TIME',0,-146,26);txt('GECİKMELİ CEVAP',0,-114,18,'#9bc4f0');txt('SORU EKRANI',0,-82,13,'#82a4c8');}
else if(kind==='lectern'){oval(0,2,49,12,'#0a102099');box(-36,-85,65,85,12);box(-48,-103,83,18,12,'#395d81');rr(-24,-73,42,37,5,'#14243b','#78d0f3');txt('?',-3,-54,25);led(-28,-20,52);oval(24,-108,5,4,'#da80a2');}
else if(kind==='desk'){oval(0,3,76,15,'#0a102099');box(-66,-75,119,75,14,'#34456b');box(-73,-97,131,23,14,'#45638c');rr(-51,-62,90,29,5,'#14243b','#76b3e8');txt('SUNUCU',-6,-47,15);led(-54,-16,102);rr(29,-115,5,18,2,'#acb9cf');oval(32,-116,9,4,'#c3d9e9');}
else if(kind==='clock'){oval(0,2,52,13,'#0a102099');box(-13,-43,26,43,8);rr(-65,-125,130,90,12,'#263b61','#8abaff');rr(-55,-114,110,68,8,'#111c31');txt('SÜRE',0,-101,12,'#a9c6ee');txt('— : —',0,-73,25,'#bfeaff');led(-53,-43,106);}
else if(kind==='seat'){if(part!=='front'){oval(0,2,65,12,'#0a102099');for(const x of [-49,49])box(x-4,-20,8,20,4);rr(-62,-87,124,58,12,'#263653','#779ccc');rr(-55,-80,110,48,9,'#3f6391');rr(-62,-34,124,23,7,'#587ba4');led(-47,-30,94,'#9cc7eb');}if(part!=='base'){rr(-64,-45,9,24,3,'#263951');rr(55,-45,9,24,3,'#263951');}}
else if(kind==='camera'){oval(0,1,43,11,'#0a102099');poly([[-5,-69],[-42,0],[-34,0],[3,-65],[36,0],[43,0],[8,-69]],'#6e819d');rr(-4,-85,8,85,2,'#526580');box(-33,-124,55,40,9,'#26354c');rr(19,-115,21,24,4,'#121c2c','#9db4d1');oval(40,-103,6,11,'#203e63');oval(-21,-117,4,4,'#e3819b');rr(-20,-132,23,8,2,'#7188a3');}
else if(kind==='gate'){if(part!=='front')for(const x of [-147,125])box(x,-133,22,133,9,'#324467');if(part!=='base'){rr(-158,-155,316,34,8,'#263a5d','#81b5e8');txt('PRIME TIME',0,-138,18);led(-143,-125,286);}}
g.restore();return true;}
function createRenderer(document){const cache=new Map();return {draw(g,kind,x=0,y=0,part='full'){const s=Object.hasOwn(specs,kind)?specs[kind]:null;if(!s||!['full','base','front'].includes(part)||(part!=='full'&&!['gate','seat'].includes(kind)))return false;const key=kind+':'+part;let c=cache.get(key);if(!c){c=document.createElement('canvas');c.width=s[0];c.height=s[1];const ctx=c.getContext('2d');ctx.translate(s[0]/2,s[1]-s[2]);paint(ctx,kind,part);cache.set(key,c);}g.drawImage(c,x-s[0]/2,y-s[1]+s[2]);return true;},size:()=>cache.size};}
return Object.freeze({enabled,decor,bounds,paint,createRenderer});
});
