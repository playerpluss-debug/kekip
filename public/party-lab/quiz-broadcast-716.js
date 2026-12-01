'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QuizBroadcast716=api;})(globalThis,()=>{
const name=v=>typeof v==='string'?v.slice(0,32):'';
const num=v=>Number.isFinite(v)?Math.max(0,Math.min(9999,Math.floor(v))):0;
function normalize(v){if(!v||!['lobby','turn_ready','summary'].includes(v.phase))return null;return {phase:v.phase,turn:num(v.turn),turns:num(v.turns),sequence:num(v.sequence),contestant:name(v.contestant),reader:name(v.reader),remaining:Number.isFinite(v.remaining)?num(v.remaining):null,correct:v.phase==='summary'&&Number.isFinite(v.correct)?num(v.correct):null,cancelled:v.phase==='summary'&&v.cancelled===true};}
function paintSurface(g,b,kind,x,y){if(!b)return false;g.save();g.translate(x,y);const txt=(s,x,y,n,c='#d5eaff',max=460)=>{g.font='700 '+n+'px system-ui';g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,max);};if(kind==='screen'){const led=g.createLinearGradient(0,-165,0,-61);led.addColorStop(0,'#172c43');led.addColorStop(1,'#121a31');g.fillStyle=led;g.fillRect(-247,-165,494,104);g.fillStyle='#8be3fd';g.fillRect(-247,-165,494,2);g.fillStyle='#a28de8';g.fillRect(-247,-63,494,2);txt(b.phase==='lobby'?'OYUNCULAR BEKLENİYOR':b.phase==='turn_ready'?'YARIŞMACI HAZIRLANIYOR':b.cancelled?'TUR İPTAL EDİLDİ':'TUR TAMAMLANDI',0,-148,19,'#84d9ff');txt(b.phase==='lobby'?'PRIME TIME':('TUR '+b.turn+' / '+b.turns),0,-124,15);txt(b.phase==='lobby'?'Yarışma birazdan başlayacak':'Yarışmacı: '+(b.contestant||'—')+'  ·  Okuyan: '+(b.reader||'—'),0,-103,14);txt(b.phase==='summary'&&b.correct!==null?'DOĞRU CEVAP: '+b.correct:'GECİKMELİ CEVAP',0,-80,16,'#a7e9db');}else if(kind==='clock'){g.fillStyle='#111c31';g.fillRect(-53,-112,106,64);txt(b.phase==='summary'?'SONRAKİ TUR':'BEKLEME',0,-100,10,'#a9c6ee',100);const s=b.remaining;txt(s===null?'— : —':String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'),0,-73,24,'#bfeaff',100);}else{g.restore();return false;}g.restore();return true;}
const screenCache=new WeakMap();
function paint(g,b,kind,x,y){
 if(!b||!['screen','clock'].includes(kind))return false;
 const doc=g.canvas?.ownerDocument;
 if(!doc)return paintSurface(g,b,kind,x,y);
 let screen=screenCache.get(doc);
 if(!screen){screen=new Map();screenCache.set(doc,screen);}
 const key=JSON.stringify(kind==='clock'?[b.phase,b.remaining]:[b.phase,b.turn,b.turns,b.contestant,b.reader,b.correct,b.cancelled]);
 const w=kind==='clock'?106:494,h=kind==='clock'?64:104;
 const offsetX=-w/2,offsetY=kind==='clock'?-112:-165;
 let entry=screen.get(kind);
 if(!entry){
  const canvas=doc.createElement('canvas');canvas.width=w;canvas.height=h;
  entry={canvas,key:null};screen.set(kind,entry);
 }
 if(entry.key!==key){
  const ctx=entry.canvas.getContext('2d');
  ctx.clearRect(0,0,w,h);
  paintSurface(ctx,b,kind,-offsetX,-offsetY);
  entry.key=key;
 }
 g.drawImage(entry.canvas,x+offsetX,y+offsetY);
 return true;
}
function role(b,o,players){if(!b||b.phase==='lobby'||!o?.owner||o.kind!=='console')return null;const p=players.find(p=>p.id===o.owner);if(!p)return null;return o.id==='console'&&p.name===b.reader?'SORU OKUYAN':o.id.startsWith('quiz_lectern_')&&p.name===b.contestant?'YARIŞMACI':null;}
return Object.freeze({normalize,paint,role});
});
