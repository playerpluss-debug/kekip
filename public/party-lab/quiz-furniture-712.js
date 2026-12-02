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
const grad=(y,h,a,b)=>{const fill=g.createLinearGradient(0,y,0,y+h);fill.addColorStop(0,a);fill.addColorStop(1,b);return fill;};
if(kind==='screen'){
 oval(0,1,260,17,'#07101cc5');
 for(const x of [-225,225]){box(x-9,-145,18,145,7);rr(x-5,-61,10,59,2,'#41658b');led(x-4,-14,8,'#a8dbff');}
 poly([[-274,-178],[-255,-198],[255,-198],[274,-178],[274,-57],[253,-40],[-253,-40],[-274,-57]],grad(-198,158,'#597695','#252940'));
 rr(-263,-188,526,139,10,'#131c30','#90a5ce');
 rr(-251,-180,502,124,8,'#111d31','#476b99');
 led(-245,-174,490);led(-245,-53,490,'#a486ea');
 for(let x=-230;x<230;x+=29)rr(x,-46,16,2,1,'#7ea6cc');
 rr(-239,-166,478,92,7,grad(-166,92,'#172d50','#12192f'));
 for(let i=0;i<6;i++){rr(-230+i*13,-160,8,3,1,i%2?'#a38df4':'#6ee4ff');rr(160+i*13,-160,8,3,1,i%2?'#6ee4ff':'#a38df4');}
 rr(-235,-143,3,56,1,'#79dfff');rr(232,-143,3,56,1,'#aa8cff');
 txt('PRIME TIME',0,-142,31,'#e5f5ff');txt('GECİKMELİ CEVAP',0,-111,17,'#b0cfff');
 rr(-72,-96,144,19,5,'#273958','#638fbd');txt('SORU EKRANI',0,-86,11,'#bfe4ff');
}
else if(kind==='lectern'){
 oval(0,2,49,12,'#080b19b0');box(-36,-85,65,85,12,grad(-85,85,'#3a5679','#23304f'));
 box(-48,-103,83,18,12,'#4a688e');rr(-26,-78,47,44,7,'#101e36','#78d0f3');
 txt('?',-3,-56,25,'#bfeaff');led(-28,-20,52);led(-28,-12,52,'#a990f2');
 rr(-28,-101,44,4,2,'#9eddfb');
 rr(-34,-79,3,45,1,'#6edfff');rr(23,-79,3,45,1,'#b39bff');
 rr(-17,-32,28,4,2,'#415b82');rr(-8,-111,6,9,2,'#465e82');
 oval(-5,-112,12,6,'#18263f');oval(-5,-114,9,4,'#d96a8f');oval(-5,-115,5,2,'#ffc3d5');
}
else if(kind==='desk'){
 oval(0,3,76,15,'#070b18b8');box(-66,-75,119,75,14,grad(-75,75,'#395779','#202c49'));
 poly([[-73,-97],[58,-97],[72,-103],[-59,-103]],'#7999bd');
 box(-73,-97,131,23,14,'#405f88');
 rr(-58,-68,106,41,6,'#14243b','#76b3e8');rr(-54,-64,98,33,4,grad(-64,33,'#223e61','#182840'));
 txt('SUNUCU',-5,-47,15,'#d9f1ff');led(-54,-16,102);led(-54,-9,102,'#a68aec');
 rr(-59,-63,3,35,1,'#8de3ff');rr(46,-63,3,35,1,'#b396ff');
 rr(-49,-108,33,10,3,'#182b46','#719aca');rr(-45,-106,25,4,1,'#83cfff');
 rr(29,-115,5,18,2,'#acb9cf');oval(32,-115,9,2,'#c3d9e9');
}
else if(kind==='clock'){
 oval(0,2,52,13,'#0a102099');box(-13,-43,26,43,8);
 rr(-65,-125,130,90,12,grad(-125,90,'#48648b','#23314c'),'#8abaff');
 rr(-55,-114,110,68,8,'#111c31');txt('SÜRE',0,-101,12,'#a9c6ee');txt('— : —',0,-76,25,'#bfeaff');
 for(let i=0;i<10;i++)rr(-46+i*9,-56,6,3,1,i%2?'#526e9a':'#729cc5');
 led(-53,-43,106,'#ad95f1');
}
else if(kind==='seat'){
 if(part!=='front'){
  oval(0,2,65,12,'#080c19b0');for(const x of [-49,49])box(x-4,-20,8,20,4);
  rr(-62,-87,124,58,12,'#23304c','#779ccc');
  rr(-55,-80,110,48,9,grad(-80,48,'#52749b','#2b4164'));
  for(const x of [-51,4]){rr(x,-77,47,39,7,grad(-77,39,'#47678f','#344a70'));rr(x+6,-72,35,2,1,'#668bb1');}
  rr(-62,-34,124,23,7,grad(-34,23,'#607fa7','#324866'));rr(-2,-32,4,17,2,'#293a59');led(-47,-14,94,'#8dccef');
 }
 if(part!=='base'){for(const x of [-64,55]){rr(x,-45,9,24,3,'#263951');rr(x,-45,9,5,2,'#7797bd');}}
}
else if(kind==='camera'){
 oval(0,1,43,11,'#0a1020bf');
 poly([[-5,-69],[-42,0],[-34,0],[3,-65],[36,0],[43,0],[8,-69]],'#667d9c');
 rr(-4,-85,8,85,2,'#526580');rr(-30,-7,14,6,2,'#354464');rr(26,-7,14,6,2,'#354464');
 box(-36,-126,55,43,9,grad(-126,43,'#3d526e','#1c283c'));
 rr(-30,-113,26,17,3,'#14293d','#577ba0');rr(-26,-109,17,8,2,'#6d90ba');
 rr(16,-117,23,28,4,'#111c31','#8da4c8');oval(40,-103,6,12,'#3d6697');oval(40,-103,3,7,'#80c3ec');
 oval(-21,-117,4,4,'#e3819b');rr(-21,-132,25,8,2,'#7188a3');
 rr(-34,-125,17,4,1,'#c27398');rr(-32,-124,9,2,1,'#ffd2df');
 rr(-18,-97,20,3,1,'#8bacc9');rr(-3,-81,6,26,2,'#8399b3');
 rr(-12,-71,24,7,2,'#263951');rr(-8,-70,16,2,1,'#7797b9');
}
else if(kind==='gate'){
 if(part!=='front')for(const x of [-147,125]){box(x,-133,22,133,9,'#324467');rr(x+5,-118,3,107,1,'#8ce2fa');}
 if(part!=='base'){
  poly([[-159,-140],[-148,-158],[148,-158],[159,-140],[150,-120],[-150,-120]],grad(-158,38,'#536b8c','#293956'));
  rr(-144,-151,288,24,5,'#152239','#86bde8');
  txt('PRIME TIME',0,-139,17,'#d5eaff');
  led(-142,-123,284,'#a793ed');
 }
}
g.restore();return true;}
function createRenderer(document){const cache=new Map();return {draw(g,kind,x=0,y=0,part='full'){const s=Object.hasOwn(specs,kind)?specs[kind]:null;if(!s||!['full','base','front'].includes(part)||(part!=='full'&&!['gate','seat'].includes(kind)))return false;const key=kind+':'+part;let c=cache.get(key);if(!c){c=document.createElement('canvas');c.width=s[0];c.height=s[1];const ctx=c.getContext('2d');ctx.translate(s[0]/2,s[1]-s[2]);paint(ctx,kind,part);cache.set(key,c);}g.drawImage(c,x-s[0]/2,y-s[1]+s[2]);return true;},size:()=>cache.size};}
return Object.freeze({enabled,decor,bounds,paint,createRenderer});
});
