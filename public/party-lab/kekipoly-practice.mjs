import {localSeat} from './kp-local-seat.mjs';
import {games} from './festival-index.mjs?v=arc3';
import * as T from 'three';
import {isActiveGame} from './kekipoly-active-games.mjs?v=arc3';
import {frameBudget,adaptiveScale,qualityPixelCap,frameMonitor} from './crown-frame-budget.mjs?v=perf1';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as engines from './kekipoly-practice-engines.mjs?v=midnight1';
import {loadBoardActor} from './arena-world-actor.mjs?v=showtime1';

// The opponent consumes only its public snapshot, including revealed glass.
function opponent(kind,game){
 let seq=0,next=0,phase='',target=1200;
 return t=>{
  if(t<next)return;
  const s=game.snapshot(1),{id,question,attempt}=s;
  next=t+110;
  const key=[s.phase,question,attempt].join('/');
  if(key!==phase){
   phase=key;
   if(kind==='timing'&&s.phase==='preview')target=s.targetMs+Math.random()*520-260;
   if(kind==='timing'&&s.phase==='active')next=t+target;
   if(kind==='reflex'&&s.phase==='green')next=t+240+Math.random()*260;
   if(['color','length'].includes(kind)&&s.phase==='lit')next=t+900+Math.random()*850;
   return;
  }
  if(kind==='reflex'&&s.phase==='green')game.press(1,{id,attempt});
  if(kind==='timing'&&s.phase==='active'&&!s.answered)game.press(1,{id,question});
  if(kind==='length'&&s.phase==='lit'&&s.choice==null)game.choose(1,{id,choice:Math.floor(Math.random()*4)});
  if(kind==='color'&&s.phase==='lit')game.choose(1,{id,question,choice:Math.floor(Math.random()*9)});
  if(kind==='luck'&&s.activeSlot===1&&s.phase==='choose'){
   const b=s.buttons.find(b=>b.state==='available');if(!b)return;
   const x=b.x-s.position.x,z=b.z-s.position.z,d=Math.hypot(x,z);
   if(d<1.2)game.choose(1,{id,turn:s.turn,button:b.index});
   else game.move(1,{id,turn:s.turn,x:x/d,z:z/d});
  }
  if(!['glass','ice','balance'].includes(kind))return;
  const p=s.players.find(p=>p.slot===1),q=s.players.find(p=>p.slot===0);
  if(kind==='glass'){
   if(p.status!=='racing')return;
   const lanes=s.tiles.filter(b=>b.row===p.row+1&&b.state!=='broken');
   const lane=lanes.find(b=>b.state==='safe')??lanes[Math.floor(Math.random()*lanes.length)];
   const dx=((lane?.col??1)-1)*2.2-p.x,dz=-(p.row+2)*2.65-p.z,d=Math.max(.1,Math.hypot(dx,dz));
   game.input(1,{id,seq:++seq,x:dx/d,z:dz/d,run:d>2.9,jump:p.grounded});next=t+110;
  }else if(s.phase==='play'&&p.status==='active'){
   const attack=Math.hypot(p.x,p.z)<s.radius*.56&&Math.sin(t*.0016)>-.45;
   const x=(attack?q.x:0)-p.x,z=(attack?q.z:0)-p.z,d=Math.max(1,Math.hypot(x,z));
   game.input(1,{id,seq:++seq,x:x/d,z:z/d,run:attack,jump:false,...(kind==='ice'?{push:attack&&d<1.9}:{})});
  }
 };
}
export async function train(kind,view,host,shared=false){
 if(!isActiveGame(kind))throw Error('Mini oyun aktif değil');
 const module=games[kind]?await import("./festival-hall.mjs?v=arc3"):await import('./arena-world-'+kind+'.mjs?v=arc3');
 const create=games[kind]?(T,o)=>module.createFestivalHall(T,kind,o):module['create'+kind[0].toUpperCase()+kind.slice(1)+'Hall'];
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 view.append(renderer.domElement);
 const actors=[],pawns=[],labels=[],players=[{slot:0,name:'Sen'},{slot:1,name:shared?'Oyuncu 2':'Mira · Bot'}];
 const cap=()=>qualityPixelCap(innerWidth,innerHeight,devicePixelRatio,{puzzle:kind==='color'});
 let scale={scale:cap(),slow:0,fast:0},hall=null,budget=null,raf=0,closed=false;
 const abort=new AbortController(),monitor=frameMonitor();
 const audit=window.kekipolyPracticeAudit={kind,pixelRatio:scale.scale};
 // A canvas resize clears its drawing buffer. Commit it together with the next
 // permitted GPU frame, even if a previous frame is still waiting on a fence.
 let pendingResize=false;
 function resize(){
  if(hall&&(games[kind]||['fishing','monster'].includes(kind))){pendingResize=true;return}
  applySize()
 }
 function applySize(){
  pendingResize=false;
  if(scale.scale>cap())scale={scale:cap(),slow:0,fast:0};
  renderer.setPixelRatio(scale.scale);audit.pixelRatio=scale.scale;renderer.setSize(innerWidth,innerHeight);
 }
 function pagehide(e){if(!e.persisted)dispose();}
 function dispose(){
  if(closed)return;closed=true;abort.abort();cancelAnimationFrame(raf);budget?.dispose();
  window.removeEventListener('resize',resize);window.removeEventListener('pagehide',pagehide);
  hall?.dispose();for(const actor of actors)actor.dispose();
  for(const label of labels){label.material.map.dispose();label.material.dispose();}
  renderer.dispose();renderer.domElement.remove();
 }
 resize();window.addEventListener('resize',resize);window.addEventListener('pagehide',pagehide);
 try{
 for(const character of ['gece','golge']){
  const actor=await loadBoardActor({THREE:T,character,loader:new GLTFLoader(),useAccount:false,appearance:{character},signal:abort.signal});
  if(closed){actor.dispose();return;}
  const pawn=new T.Group();pawn.add(actor.root);actors.push(actor);pawns.push(pawn);
 }
 // Show identity in shared physical arenas, including when the bot crosses paths.
 for(let i=0;i<players.length;i++){
  const c=document.createElement('canvas');c.width=256;c.height=64;
  const ctx=c.getContext('2d');ctx.fillStyle=i?'#493258':'#114743';ctx.beginPath();ctx.roundRect(0,0,256,64,28);ctx.fill();
  ctx.fillStyle=i?'#ffdc98':'#b6fff1';ctx.textAlign='center';ctx.font='bold 35px system-ui';ctx.fillText(players[i].name,128,45,230);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const label=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));label.position.y=2.16;label.scale.set(1.6,.4,1);
  pawns[i].userData.label=label;pawns[i].add(label);labels.push(label);
 }
 const field=games[kind]?module.training(kind):['fishing','monster'].includes(kind)?(await import('./kekipoly-field-hall.mjs?v=arc3')).training(kind):null;
 if(closed)return;
 const game=field?.game??engines[kind]({slots:[0,1]}),bot=shared?localSeat(kind,game,abort.signal):field?.bot??opponent(kind,game);
 hall=create(T,{host,getPawn:i=>pawns[i],getActor:i=>actors[i],
  move:(id,turn,x,z,done)=>done(game.move(0,{id,turn,x,z})),
  press:(id,n,done)=>done(game.press(0,{id,[kind==='reflex'?'attempt':'question']:n})),
  choose:(id,n,...args)=>{
   const done=args.pop();
   done(game.choose(0,kind==='luck'?{id,turn:n,button:args[0]}:kind==='length'?{id,choice:n}:{id,question:n,choice:args[0]}));
  },
  input:field?data=>game.input(0,data):(id,seq,x,z,run,jump,...args)=>{
   const push=kind==='ice'?args.shift():undefined,[done]=args;
   done(game.input(0,{id,seq,x,z,run,jump,...(push===undefined?{}:{push})}));
  }
 });
 budget=frameBudget(renderer.getContext());
 let last=-Infinity,revision=-1,prev=null,longFrames=0;
 function paint(t){
  if(closed)return;
  if(document.hidden){prev=null;longFrames=0;monitor.reset();raf=requestAnimationFrame(paint);return;}
  if(!budget.ready(t)){monitor.skip();raf=requestAnimationFrame(paint);return}
  if(pendingResize){applySize();monitor.reset();prev=null}
  const cpuStart=performance.now(),delta=prev===null?0:t-prev;
  longFrames=delta>250?longFrames+1:0;
  if(delta>0){
   const next=adaptiveScale(scale,longFrames>=2?250:delta,cap());
   if(next.scale!==scale.scale){renderer.setPixelRatio(next.scale);audit.pixelRatio=next.scale;}
   scale=next;
  }
  const dt=Math.max(0,Math.min(.1,delta/1000));prev=t;
  game.tick();bot(t);const r=game.snapshot(0);
  if(revision!==r.revision||t-last>75){
   hall.update({connected:true,players,you:0,[kind]:r});revision=r.revision;last=t;
   host.dataset.practice=r.phase;
  }
  if(['reflex','timing','length','color'].includes(kind))for(const actor of actors)actor.update({mode:'idle',dt});
  hall.render(renderer,t);budget.submit(t);
  if(field){
   audit.viewport=innerWidth+'x'+innerHeight;
   audit.frames=(audit.frames||0)+1
  }
  const sample=monitor.record(t,performance.now()-cpuStart,kind);
  if(sample)audit.performance={...sample,pixelRatio:renderer.getPixelRatio(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
  raf=requestAnimationFrame(paint);
 }
 raf=requestAnimationFrame(paint);
 }catch(e){dispose();throw e;}
}
