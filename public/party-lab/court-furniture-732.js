'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CourtFurniture732=api;})(globalThis,()=>{
const specs=Object.freeze({judge:[340,168,20],desk:[236,130,20],witness:[126,150,18],seat:[140,122,18],archive:[192,136,20],cabinet:[172,230,20],scale:[160,208,18],column:[108,270,18],gate:[410,228,20]});
const decor=Object.freeze([{id:'court_scale',kind:'scale',x:960,y:125},{id:'court_column_l',kind:'column',x:540,y:220},{id:'court_column_r',kind:'column',x:1380,y:220},{id:'court_cabinet_l',kind:'cabinet',x:1360,y:925},{id:'court_cabinet_r',kind:'cabinet',x:1710,y:925},{id:'court_gate',kind:'gate',x:960,y:1300}].map(Object.freeze));
const enabled=m=>m?.id==='court_grand_hall';
function objectKind(o){if(o?.kind==='seat')return 'seat';if(o?.kind!=='console')return null;return o.id==='console'?'judge':o.id==='court_witness'?'witness':o.id==='court_archive'?'archive':'desk';}
function bounds(k){const s=Object.hasOwn(specs,k)?specs[k]:null;return s?{halfWidth:s[0]/2,above:s[1]-s[2],below:s[2]}:null;}
function valid(k,p){return Object.hasOwn(specs,k)&&['full','base','front'].includes(p)&&(p==='full'||['seat','gate'].includes(k));}
function paint(g,k,p='full'){if(!valid(k,p))return false;g.save();
const rr=(x,y,w,h,r,c,s)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();if(s){g.strokeStyle=s;g.lineWidth=1.5;g.stroke();}};
const poly=(a,c)=>{g.fillStyle=c;g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
const oval=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill();};
const line=(x,y,X,Y,c,w=2)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();};
const txt=(s,x,y,n,c='#ead3ab')=>{g.font='700 '+n+'px system-ui';g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);};
const grad=(y,h,a,b)=>{const v=g.createLinearGradient(0,y,0,y+h);v.addColorStop(0,a);v.addColorStop(1,b);return v;};
const wood=(x,y,w,h,d=10)=>{
 rr(x,y,w,h,3,grad(y,h,'#79523c','#482f29'),'#b18b5e');
 poly([[x,y],[x+d,y-d*.55],[x+w+d,y-d*.55],[x+w,y]],'#ae8156');
 poly([[x+w,y],[x+w+d,y-d*.55],[x+w+d,y+h-d*.55],[x+w,y+h]],'#3e2925');
 if(w>40&&h>23){
  for(let i=1;i<4;i++)line(x+5,y+h*i/5,x+w-4,y+h*i/5,'#b78a5d24',1);
 }
};
const trim=(x,y,w)=>rr(x,y,w,3,1,'#c5a36c');
const panel=(x,y,w,h)=>{
 rr(x,y,w,h,3,'#3e2a23','#af8b62');
 rr(x+5,y+5,w-10,h-10,2,grad(y+5,h-10,'#6c4a35','#52352c'),'#845e42');
 line(x+8,y+8,x+w-8,y+8,'#c398645c',1);
};
const paper=(x,y,c='#e9dec7')=>{poly([[x,y],[x+32,y],[x+43,y+12],[x+11,y+12]],c);for(let i=0;i<3;i++)line(x+8+i*3,y+3+i*3,x+30+i*3,y+3+i*3,'#a69882',1);};
if(k==='judge'){oval(0,2,158,15,'#100c1499');wood(-151,-91,289,91,13);wood(-163,-118,309,27,12);for(let i=0;i<3;i++)panel(-140+i*95,-79,85,62);trim(-145,-12,277);rr(-63,-69,126,26,4,'#281c19','#bc9d65');txt('ADALET',0,-56,16);paper(-111,-119);oval(103,-116,20,5,'#37251e');line(95,-123,119,-139,'#c09359',6);rr(111,-144,20,12,3,'#6d4029','#c4a06c');}
else if(k==='desk'||k==='archive'){const w=k==='desk'?106:85;oval(0,2,w,14,'#100c1499');wood(-w,-77,2*w-12,77,12);wood(-w-5,-94,2*w,19,10);panel(-w+12,-65,2*w-36,50);trim(-w+7,-12,2*w-24);paper(-w+17,-98);paper(-15,-97,'#cfc6af');if(k==='archive'){for(let i=0;i<3;i++)rr(35-i*3,-105-i*6,34,5,1,['#78624e','#716b56','#8c6261'][i]);}else{rr(w-38,-112,5,18,2,'#9a8a74');oval(w-36,-114,9,4,'#b9ad93');}}
else if(k==='witness'){oval(0,2,53,12,'#100c1499');wood(-45,-97,78,97,10);wood(-53,-113,96,18,9);panel(-34,-81,56,64);trim(-36,-12,60);rr(22,-129,4,17,2,'#b7a78f');oval(24,-130,8,4,'#736858');}
else if(k==='seat'){if(p!=='front'){oval(0,2,62,13,'#100c1499');for(const x of [-47,47])wood(x-4,-18,8,18,3);rr(-59,-96,118,70,14,'#49302d','#a07e61');rr(-51,-89,102,55,10,'#74504b','#b08b72');for(const x of [-26,0,26]){line(x,-83,x,-43,'#8f685e',1);oval(x,-65,2.5,2.5,'#c3a28b');}rr(-57,-35,114,24,8,'#8c6259');}if(p!=='base'){rr(-65,-44,13,32,5,'#513729','#af8a63');rr(52,-44,13,32,5,'#513729','#af8a63');}}
else if(k==='cabinet'){oval(0,2,78,13,'#100c1499');wood(-76,-196,139,196,10);rr(-64,-184,115,119,3,'#2e241f','#b39a71');for(let i=0;i<3;i++){const y=-176+i*38;for(let j=0;j<6;j++){rr(-58+j*18,y+4,12,27,1,['#9a7e51','#68716b','#855a57'][j%3]);trim(-56+j*18,y+22,8);}rr(-66,y+32,119,5,1,'#866549');}panel(-63,-61,53,51);panel(-5,-61,53,51);oval(-17,-33,3,3,'#d7b27a');oval(2,-33,3,3,'#d7b27a');}
else if(k==='scale'){oval(0,1,70,12,'#100c1499');wood(-48,-31,86,31,8);rr(-9,-145,18,114,5,'#b29158','#f0d3a0');oval(0,-148,11,11,'#d6b77a');line(-55,-133,55,-133,'#e0bf84',5);for(const x of [-53,53]){line(x,-132,x-24,-87,'#d1b47d',2);line(x,-132,x+24,-87,'#d1b47d',2);oval(x,-86,25,7,'#d7b274');oval(x,-88,22,3,'#927247');}trim(-37,-20,66);}
else if(k==='column'){
 oval(0,2,48,13,'#100c1499');
 rr(-45,-20,90,20,3,grad(-20,20,'#b5a28a','#827263'),'#e1d2b6');
 rr(-34,-228,68,209,4,grad(-228,209,'#d9c9ae','#a9957e'),'#a4947b');
 for(let i=0;i<6;i++)line(-27+i*10,-220,-27+i*10,-24,i%2?'#8d7e69':'#f1e1c6',2);
 for(let y=-190;y<-45;y+=48){
  line(-29,y,-8,y+10,'#ebddc577',1);line(-8,y+10,21,y+4,'#b6a58f85',1);
 }
 rr(-43,-243,86,19,3,'#b9a58b','#f0dcb7');
 rr(-47,-251,94,9,2,'#ebd6b5');
}
else if(k==='gate'){
 if(p!=='front')for(const x of [-181,151]){
  wood(x,-165,30,165,9);panel(x+4,-150,20,133);trim(x+2,-13,26);
  rr(x-2,-24,35,24,3,'#776656','#c2a887');
 }
 if(p!=='base'){
  poly([[-198,-180],[-181,-199],[-105,-199],[0,-207],[105,-199],[181,-199],[198,-180],[194,-149],[-194,-149]],grad(-207,58,'#a38a67','#665249'));
  rr(-184,-185,368,34,4,'#4c342c','#e0bd89');
  txt('ADALET SARAYI',0,-168,23,'#f3deb8');
  trim(-178,-153,356);
 }
}
g.restore();return true;}
function createRenderer(document){const cache=new Map();return {draw(g,k,x=0,y=0,p='full'){if(!valid(k,p))return false;const s=specs[k],key=k+':'+p;let c=cache.get(key);if(!c){c=document.createElement('canvas');c.width=s[0];c.height=s[1];const ctx=c.getContext('2d');ctx.translate(s[0]/2,s[1]-s[2]);paint(ctx,k,p);cache.set(key,c);}g.drawImage(c,x-s[0]/2,y-s[1]+s[2]);return true;},size:()=>cache.size};}
return Object.freeze({enabled,decor,objectKind,bounds,paint,createRenderer});
});
