'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionWire806=api;})(globalThis,()=>{
 const VERSION=806,playerCache=new WeakMap(),objectCache=new WeakMap(),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const order=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0;
 function staticRows(items,cache,extract){let v=cache.get(items);if(v)return v;const rows=items.map(extract).sort(order);v={rows,index:new Map(rows.map((row,i)=>[row[0],i])),signature:JSON.stringify(rows)};cache.set(items,v);return v;}
 function encodeFactory({keyframeTicks=40}={}){
  let revision=0,sequence=0,signature=null,lastFull=0,force=false;
  function encode(view){
   const players=staticRows(view.players,playerCache,p=>[p.id,p.name,p.character,p.look]),objects=staticRows(view.objects,objectCache,o=>[o.id,o.kind,o.name,o.x,o.y]);
   const boards={};if(own(view,'broadcast'))boards.broadcast=view.broadcast;if(own(view,'scoreboard'))boards.scoreboard=view.scoreboard;
   const nextSignature=JSON.stringify([view.self,players.signature,objects.signature,boards]),changed=nextSignature!==signature;
   if(changed){revision++;signature=nextSignature;}
   const q=++sequence,reliable=changed||force,full=reliable||q-lastFull>=keyframeTicks;
   const packet={v:VERSION,r:revision,q,s:view.self,p:view.players.map(p=>[players.index.get(p.id),p.x,p.y,p.dir,p.mode,p.phase,p.age,p.emote,p.emoteAge,p.effect,p.canAct,p.holding]),o:view.objects.map(o=>[objects.index.get(o.id),o.owner,o.on,o.remaining]),n:view.nearby.map(o=>[objects.index.get(o.id),o.available,o.distance]),i:view.invite,t:view.tokens,a:view.ack,h:view.ackAge};
   if(full){packet.m={p:players.rows,o:objects.rows,b:boards};lastFull=q;}force=false;
   return {packet,reliable,full};
  }
  return {encode,forceFull(){force=true;}};
 }
 function decodeFactory(){
  let base=null,revision=0,sequence=0,self=null,stats={compact:0,full:0,missing:0,stale:0,invalid:0};
  function invalid(){stats.invalid++;return {error:'invalid'};}
  function decode(d){
   if(!d||d.v!==VERSION)return invalid();
   if(!Number.isSafeInteger(d.q)||!Number.isSafeInteger(d.r)||d.q<1||d.r<1||typeof d.s!=='string'||(self!==null&&d.s!==self))return invalid();
   if(d.q<=sequence||d.r<revision){stats.stale++;return {error:'stale'};}
   const m=d.m??base;if(!d.m&&(!base||revision!==d.r)){stats.missing++;return {error:'missing'};}
   if(!m||!Array.isArray(m.p)||!Array.isArray(m.o)||!m.b||typeof m.b!=='object'||m.p.length>8||m.o.length>128||!Array.isArray(d.p)||!Array.isArray(d.o)||!Array.isArray(d.n)||d.p.length!==m.p.length||d.o.length!==m.o.length||d.n.length>m.o.length)return invalid();
   if(m.p.some(r=>!Array.isArray(r)||r.length!==4||typeof r[0]!=='string')||m.o.some(r=>!Array.isArray(r)||r.length!==5||typeof r[0]!=='string')||new Set(m.p.map(r=>r[0])).size!==m.p.length||new Set(m.o.map(r=>r[0])).size!==m.o.length||!m.p.some(r=>r[0]===d.s))return invalid();
   const validIndex=(i,rows)=>Number.isSafeInteger(i)&&i>=0&&i<rows.length;
   if(d.p.some(r=>!Array.isArray(r)||r.length!==12||!validIndex(r[0],m.p)||![r[1],r[2],r[5],r[6],r[8]].every(Number.isFinite))||d.o.some(r=>!Array.isArray(r)||r.length!==4||!validIndex(r[0],m.o))||d.n.some(r=>!Array.isArray(r)||r.length!==3||!validIndex(r[0],m.o))||new Set(d.p.map(r=>r[0])).size!==d.p.length||new Set(d.o.map(r=>r[0])).size!==d.o.length)return invalid();
   const view={self:d.s,players:d.p.map(([i,x,y,dir,mode,phase,age,emote,emoteAge,effect,canAct,holding])=>{const [id,name,character,look]=m.p[i];return {id,name,character,look,x,y,dir,mode,phase,age,emote,emoteAge,effect,canAct,holding};}),invite:d.i,objects:d.o.map(([i,owner,on,remaining])=>{const [id,kind,name,x,y]=m.o[i];return {id,kind,name,x,y,owner,on,remaining};}),nearby:d.n.map(([i,available,distance])=>({id:m.o[i][0],available,distance})),tokens:d.t,ack:d.a,ackAge:d.h};
   if(own(m.b,'broadcast'))view.broadcast=m.b.broadcast;if(own(m.b,'scoreboard'))view.scoreboard=m.b.scoreboard;
   if(d.m){base=m;revision=d.r;stats.full++;}else stats.compact++;
   sequence=d.q;self=d.s;return {view};
  }
  return {decode,reset(){base=null;revision=sequence=0;self=null;stats={compact:0,full:0,missing:0,stale:0,invalid:0};},stats:()=>({...stats})};
 }
 return Object.freeze({VERSION,encodeFactory,decodeFactory});
});
