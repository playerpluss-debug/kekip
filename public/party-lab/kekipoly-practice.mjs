import * as T from 'three';
import {isActiveGame} from './kekipoly-active-games.mjs?v=five1';
import {frameBudget} from './crown-frame-budget.mjs?v=58';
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
   if(!p.grounded||p.status!=='racing')return;
   const lanes=s.tiles.filter(b=>b.row===p.row+1&&b.state!=='broken');
   const lane=lanes.find(b=>b.state==='safe')??lanes[Math.floor(Math.random()*lanes.length)];
   game.input(1,{id,seq:++seq,x:0,z:0,run:false,jump:true,lane:lane?.col??1});next=t+1350;
  }else if(s.phase==='play'&&p.status==='active'){
   const attack=Math.hypot(p.x,p.z)<s.radius*.56&&Math.sin(t*.0016)>-.45;
   const x=(attack?q.x:0)-p.x,z=(attack?q.z:0)-p.z,d=Math.max(1,Math.hypot(x,z));
   game.input(1,{id,seq:++seq,x:x/d,z:z/d,run:attack,jump:false,...(kind==='ice'?{push:attack&&d<1.9}:{})});
  }
 };
}
export async function train(kind,view,host){
 if(!isActiveGame(kind))throw Error('Mini oyun aktif değil');
 const module=await import('./arena-world-'+kind+'.mjs?v=atelier2');
 const create=module['create'+kind[0].toUpperCase()+kind.slice(1)+'Hall'];
 const renderer=new T.WebGLRenderer({antialias:true});
 view.append(renderer.domElement);
 function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)}
 resize();window.addEventListener('resize',resize);
 const actors=[],pawns=[],players=[{slot:0,name:'Sen'},{slot:1,name:'Mira · Bot'}];
 for(const character of ['gece','golge']){
  const actor=await loadBoardActor({THREE:T,character,loader:new GLTFLoader(),useAccount:false,appearance:{character}});
  const pawn=new T.Group();pawn.add(actor.root);actors.push(actor);pawns.push(pawn);
 }
 // Show identity in shared physical arenas, including when the bot crosses paths.
 for(let i=0;i<players.length;i++){
  const c=document.createElement('canvas');c.width=256;c.height=64;
  const ctx=c.getContext('2d');ctx.fillStyle=i?'#493258':'#114743';ctx.beginPath();ctx.roundRect(0,0,256,64,28);ctx.fill();
  ctx.fillStyle=i?'#ffdc98':'#b6fff1';ctx.textAlign='center';ctx.font='bold 35px system-ui';ctx.fillText(players[i].name,128,45,230);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const label=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));label.position.y=2.16;label.scale.set(1.6,.4,1);
  pawns[i].userData.label=label;pawns[i].add(label);
 }
 const game=engines[kind]({slots:[0,1]}),bot=opponent(kind,game);
 const hall=create(T,{host,getPawn:i=>pawns[i],getActor:i=>actors[i],
  move:(id,turn,x,z,done)=>done(game.move(0,{id,turn,x,z})),
  press:(id,n,done)=>done(game.press(0,{id,[kind==='reflex'?'attempt':'question']:n})),
  choose:(id,n,...args)=>{
   const done=args.pop();
   done(game.choose(0,kind==='luck'?{id,turn:n,button:args[0]}:kind==='length'?{id,choice:n}:{id,question:n,choice:args[0]}));
  },
  input:(id,seq,x,z,run,jump,...args)=>{
   const push=kind==='ice'?args.shift():undefined,[done,lane]=args;
   done(game.input(0,{id,seq,x,z,run,jump,...(push===undefined?{}:{push}),...(lane==null?{}:{lane})}));
  }
 });
 const budget=frameBudget(renderer.getContext());
 let last=-Infinity,revision=-1,prev=performance.now();
 function paint(t){
  if(!budget.ready(t)){requestAnimationFrame(paint);return}
  const dt=Math.max(0,Math.min(.1,(t-prev)/1000));prev=t;
  game.tick();bot(t);const r=game.snapshot(0);
  if(revision!==r.revision||t-last>75){
   hall.update({connected:true,players,you:0,[kind]:r});revision=r.revision;last=t;
   host.dataset.practice=r.phase;
  }
  if(['reflex','timing','length','color'].includes(kind))for(const actor of actors)actor.update({mode:'idle',dt});
  hall.render(renderer,t);budget.submit(t);requestAnimationFrame(paint);
 }
 paint(performance.now());
}
