'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AuctionFurniture742=api;})(globalThis,()=>{
const specs=Object.freeze({podium:[180,158,20],painting:[190,210,18],portrait:[190,210,18],vitrine:[180,196,20],appraisal:[210,140,20],seat:[144,126,20],velvet:[196,126,20],statue:[128,210,18],antique:[130,176,18],gate:[430,232,20]});
const decor=Object.freeze([{id:'auction_painting_l',kind:'painting',x:180,y:230},{id:'auction_painting_r',kind:'portrait',x:490,y:230},{id:'auction_statue',kind:'statue',x:330,y:215},{id:'auction_antique_l',kind:'antique',x:1510,y:230},{id:'auction_antique_r',kind:'antique',x:1830,y:230},{id:'auction_statue_stage',kind:'statue',x:1250,y:220},{id:'auction_gate',kind:'gate',x:1000,y:1340}].map(Object.freeze));
const enabled=m=>m?.id==='auction_royal_gallery';
function objectKind(o){if(o?.kind==='seat')return o.id==='bench'?'velvet':'seat';if(o?.kind!=='console')return null;return o.id==='console'?'podium':o.id==='auction_art'?'painting':o.id==='auction_vault'?'vitrine':'appraisal';}
function bounds(k){const s=Object.hasOwn(specs,k)?specs[k]:null;return s?{halfWidth:s[0]/2,above:s[1]-s[2],below:s[2]}:null;}
function valid(k,p){return Object.hasOwn(specs,k)&&['full','base','front'].includes(p)&&(p==='full'||['seat','velvet','gate'].includes(k));}
function paint(g,k,p='full'){if(!valid(k,p))return false;g.save();
const rr=(x,y,w,h,r,c,s)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();if(s){g.strokeStyle=s;g.lineWidth=1.5;g.stroke();}};
const poly=(a,c)=>{g.fillStyle=c;g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
const oval=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill();};
const line=(x,y,X,Y,c,w=2)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();};
const text=(s,x,y,n,c='#f4db9d')=>{g.fillStyle=c;g.font='700 '+n+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);};
const metal=(x,y,w,h,d=8)=>{rr(x,y,w,h,3,'#282b36','#b69458');poly([[x,y],[x+d,y-d*.6],[x+w+d,y-d*.6],[x+w,y]],'#81704e');poly([[x+w,y],[x+w+d,y-d*.6],[x+w+d,y+h-d*.6],[x+w,y+h]],'#191b24');rr(x+4,y+h-6,w-8,3,1,'#c8a66b');};
const grad=(y,h,a,b)=>{const d=g.createLinearGradient(0,y,0,y+h);d.addColorStop(0,a);d.addColorStop(1,b);return d;};
const gold=(x,y,w)=>rr(x,y,w,3,1,'#dfbd78');
const gem=(x,y,s)=>{poly([[x-s,y-s*.2],[x-s*.55,y-s*.75],[x+s*.55,y-s*.75],[x+s,y-s*.2],[x,y+s]],'#8ed8cb');poly([[x-s,y-s*.2],[x,y-s*.2],[x,y+s]],'#478f95');poly([[x,y-s*.2],[x+s,y-s*.2],[x,y+s]],'#d5fff0');line(x-s,y-s*.2,x+s,y-s*.2,'#e4fff5',1);};
if(k==='podium'){oval(0,2,78,13,'#0d111b88');metal(-65,-94,116,94,10);metal(-78,-114,145,22,8);rr(-49,-78,98,58,5,'#40304f','#c29b62');poly([[0,-69],[19,-48],[0,-27],[-19,-48]],'#d6b77b');line(-17,-48,17,-48,'#584367',2);oval(49,-115,16,4,'#211f28');line(35,-119,62,-135,'#cfad70',6);rr(52,-138,20,10,3,'#916c43','#ead2a0');}
else if(k==='painting'||k==='portrait'){
 oval(0,2,80,12,'#0b0f1ac0');
 line(-62,-5,-18,-135,'#ad9467',9);line(62,-5,18,-135,'#ad9467',9);line(-72,-41,72,-41,'#d4b77d',8);
 rr(-75,-184,150,140,4,grad(-184,140,'#dbbe7a','#8f6c45'),'#f5dfa3');
 rr(-69,-178,138,128,3,'#755b41','#e7cb8b');rr(-62,-171,124,114,1,k==='portrait'?'#354d4b':'#59768c');
 if(k==='portrait'){
  oval(0,-110,45,48,'#92a898');oval(0,-110,39,42,'#627d70');
  poly([[-33,-57],[-25,-93],[-9,-104],[11,-104],[27,-93],[34,-57]],'#263c43');
  poly([[-18,-99],[0,-78],[18,-99],[11,-57],[-11,-57]],'#b99464');
  oval(0,-122,15,22,'#e0bf9b');
  poly([[-16,-131],[-12,-144],[13,-143],[16,-124],[7,-132],[-1,-133],[-13,-121]],'#4c4542');
  line(-7,-118,-2,-117,'#69534b',1);line(4,-118,9,-120,'#69534b',1);
  oval(0,-86,3,4,'#e0bd75');line(-15,-60,13,-60,'#d6b878',1.5);
 }else{
  oval(33,-145,17,17,'#e5c68e');
  poly([[-62,-96],[-20,-154],[18,-105],[42,-136],[62,-99],[62,-57],[-62,-57]],'#2d515b');
  poly([[-62,-90],[-30,-121],[4,-96],[27,-112],[62,-78],[62,-57],[-62,-57]],'#477c70');
  poly([[-62,-69],[-20,-84],[18,-74],[62,-65],[62,-57],[-62,-57]],'#d0ad77');
  line(-41,-73,-11,-77,'#ebd5a2',1);
 }
 rr(-21,-54,42,6,2,'#d5b775');
}
else if(k==='vitrine'){
 oval(0,2,80,15,'#0d111bc0');metal(-72,-59,133,59,10);
 rr(-67,-167,134,108,5,grad(-167,108,'#608d8d','#263d49'),'#d6b77a');rr(-61,-161,122,96,2,'#64a7a036','#a2d6d4');
 oval(0,-81,39,10,'#202b39');oval(0,-85,34,8,'#7d8385');
 gem(0,-112,28);
 poly([[-57,-157],[-43,-157],[-6,-71],[-20,-71]],'#efffff35');
 poly([[-25,-157],[-18,-157],[20,-71],[13,-71]],'#efffff20');
 line(52,-157,52,-71,'#f6ffff77',2);line(-58,-72,57,-72,'#d9f6ea80',1);
 gold(-71,-60,142);
 rr(-22,-45,44,12,2,'#302b38','#b79863');
}
else if(k==='appraisal'){oval(0,2,90,12,'#0d111b88');metal(-94,-70,174,70,10);metal(-99,-92,185,22,9);rr(-81,-61,158,45,3,'#37434c','#9f885f');poly([[-64,-98],[-16,-98],[-6,-82],[-54,-82]],'#dfd8c5');for(let i=0;i<3;i++)line(-54,-94+i*3,-22,-94+i*3,'#8b8c83',1);oval(43,-103,16,16,'#b8dfeb33');g.strokeStyle='#d7bd83';g.lineWidth=4;g.beginPath();g.arc(43,-103,16,0,Math.PI*2);g.stroke();line(54,-91,69,-77,'#bb985d',6);}
else if(k==='seat'||k==='velvet'){const w=k==='velvet'?88:62,c=k==='velvet'?'#35645a':'#684c86',edge=k==='velvet'?'#83ad96':'#aa89c8';if(p!=='front'){oval(0,2,w,15,'#0d111b88');for(const x of [-w+14,w-14])rr(x-4,-16,8,16,2,'#d1b475');rr(-w,-100,w*2,74,16,c,'#bd9b61');rr(-w+9,-92,w*2-18,56,12,grad(-92,56,edge,c));for(let x=-w+24;x<w-15;x+=24){line(x,-85,x,-44,c,1);oval(x,-66,2.7,2.7,'#e3c893');}rr(-w,-39,w*2,27,8,grad(-39,27,edge,c),'#c1a071');}if(p!=='base'){rr(-w-1,-47,14,34,5,c,'#d0ac70');rr(w-13,-47,14,34,5,c,'#d0ac70');}}
else if(k==='statue'){oval(0,2,55,12,'#0d111b88');metal(-48,-45,86,45,9);rr(-38,-55,76,12,3,'#a59b90','#c9c4ae');poly([[-27,-55],[-21,-92],[-6,-118],[13,-139],[25,-124],[15,-98],[32,-55]],'#c9c3b6');poly([[-27,-55],[-21,-92],[-6,-118],[1,-102],[-8,-68]],'#938f89');oval(8,-153,15,19,'#ded8c7');poly([[-7,-164],[2,-177],[19,-167],[22,-154],[9,-160],[-7,-158]],'#b5b1a5');line(-9,-112,30,-93,'#e5ddcd',8);}
else if(k==='antique'){oval(0,2,57,12,'#0d111b88');metal(-48,-56,86,56,9);oval(0,-63,38,9,'#272837');oval(0,-112,27,37,'#c3a267');oval(0,-115,19,28,'#d5b577');rr(-13,-151,26,17,5,'#d0af6f','#f0d59b');oval(0,-151,18,5,'#8e7048');for(let i=0;i<3;i++)line(-19,-126+i*15,19,-126+i*15,'#647d75',3);oval(-13,-124,4,15,'#f2d89a66');}
else if(k==='gate'){if(p!=='front')for(const x of [-190,158]){metal(x,-170,31,170,8);rr(x+4,-155,22,131,3,'#4c4360','#bf9c62');}if(p!=='base'){rr(-205,-202,410,43,6,'#302838','#d4b77b');text('KRALİYET GALERİSİ',0,-180,23);gold(-192,-163,384);rr(-210,-210,420,9,3,'#aa8b58');}}
g.restore();return true;}
function createRenderer(doc){const cache=new Map();return {draw(g,k,x=0,y=0,p='full'){if(!valid(k,p))return false;const s=specs[k],key=k+':'+p;let c=cache.get(key);if(!c){c=doc.createElement('canvas');c.width=s[0];c.height=s[1];const ctx=c.getContext('2d');ctx.translate(s[0]/2,s[1]-s[2]);paint(ctx,k,p);cache.set(key,c);}g.drawImage(c,x-s[0]/2,y-s[1]+s[2]);return true;},size:()=>cache.size};}
return Object.freeze({enabled,decor,objectKind,bounds,paint,createRenderer});
});
