// Independent visual smoke test with real engine snapshots and local Three.
const {chromium}=require('playwright'),express=require('express'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const app=express(),out='kekipoly-review';fs.mkdirSync(out,{recursive:true});
 app.use('/three',express.static('node_modules/three'));
 app.get('/qa',(_,res)=>res.type('html').send('<meta name="viewport" content="width=device-width,initial-scale=1"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/","https://cdn.jsdelivr.net/npm/three@0.170.0/":"/three/"}}</script>'+fs.readFileSync('public/party-lab/arena-world-preview.html','utf8').match(/<style[\s\S]*?<\/style>/g).join('')+'<link rel="stylesheet" href="/party-lab/arena-world-modern.css"><link rel="stylesheet" href="/party-lab/kekipoly.css"><link rel="stylesheet" href="/party-lab/crown.css"><link rel="stylesheet" href="/party-lab/crown-halls.css"><link rel="stylesheet" href="/party-lab/crown-festival.css"><body class="live-arena reflex-active"><canvas id="view"></canvas>'));
 app.use(express.static('public'));const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await b.newPage({viewport:{width:900,height:600}}),errors=[];page.on('console',m=>{if(m.text().startsWith('Eight actors ready'))console.log(m.text())});page.on('pageerror',e=>errors.push(e.message));
 page.on("response",r=>{if(r.status()>=400)console.log(r.url().slice(0,150))});await page.goto('http://127.0.0.1:'+server.address().port+'/qa');
 await page.evaluate(async()=>{window.T=await import('three');window.renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true})});
 await page.evaluate(async()=>{
 const {loadBoardActor}=await import('/party-lab/arena-world-actor.mjs'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 window.avatars=[];const began=performance.now();
 for(let i=0;i<8;i++)avatars.push(await loadBoardActor({THREE:T,loader:new GLTFLoader(),character:i%2?'gece':'golge',appearance:{character:i%2?'gece':'golge',preview:{hair:{style:i%2?'bunsNatural':'shortCurls',color:i<4?'espresso':'black',fit:[1,1,1,0,0]}}},useAccount:false,signal:new AbortController().signal}));
 for(const avatar of avatars)if(!avatar.stats.model||avatar.stats.warnings?.some(w=>String(w).includes('Maç saçı')))throw Error('Avatar load failed');
 console.log('Eight actors ready in',Math.round(performance.now()-began),'ms');
 // A mixer can cache an unchanged idle track while an external overlay writes
 // into that bone. Exercise the real GLBs, including a throttled first frame.
 for(const a of avatars.slice(0,2)){
  const feet=['ankle_L','ankle_R'].map(name=>a.root.getObjectByName(name));
  const heights=()=>feet.map(b=>b.getWorldPosition(new T.Vector3()).y);
  a.update({mode:'idle',dt:.1,heading:.4});const base=heights();
  for(const action of ['kick','push','throw','punch','stun','shock','sad','salute']){
   a.update({mode:'idle',dt:.016,choreography:{action,force:1,snap:1,spin:1}});
   if(!heights().every(Number.isFinite))throw Error('Invalid '+action);
   if(action==='kick'&&Math.abs(heights()[1]-base[1])<.08)throw Error(a.character+' kick never lifted');
   a.update({mode:'idle',dt:.016,heading:.4});
   if(heights().some((y,i)=>Math.abs(y-base[i])>.014))throw Error(a.character+' retained '+action);
  }
  if(Math.abs(base[0]-base[1])>.035)throw Error(a.character+' unlevel idle ankles '+base);
  for(const clip of ['roll','guard','throw','punch','drink','flinch','tease','slip']){
   for(const progress of [.1,.47,.86]){
    a.update({dt:.016,choreography:{clip,progress}});
    if(!heights().every(Number.isFinite))throw Error('Nonfinite clip '+clip);
   }
   a.update({dt:.016});
   if(heights().some((y,i)=>Math.abs(y-base[i])>.014))throw Error(a.character+' retained '+clip);
  }
  for(const mode of ['run','walk','jump']){
   for(let j=0;j<9;j++)a.update({mode:mode==='jump'?'run':mode,dt:.016,speed:6,heading:.4,air:mode==='jump'?{kind:'jump',progress:.5}:null});
   for(const dt of [.016,.1,.1]){
    a.update({mode:'idle',dt,heading:.4});
    if(heights().some((y,i)=>!Number.isFinite(y)||Math.abs(y-base[i])>.014))throw Error(a.character+' retained '+mode+' pose');
   }
  }
 }
 window.cast=avatars.map(a=>{const p=new T.Group();p.add(a.root);return p});
 });
 // Sample the actual board rigs and held models, including contact and recovery.
 await page.evaluate(async()=>{
  const {workshop}=await import('/party-lab/crown-workshop.mjs');
  const {cardAction}=await import('/party-lab/crown-acting.mjs');
  const {castMotion}=await import('/party-lab/crown-stunts.mjs');
  const {cardReach}=await import('/party-lab/arena-world-sync.mjs');
  const scene=new T.Scene(),lens=new T.PerspectiveCamera(34,1.5,.1,50);
  const atelier=workshop(T,scene,[],false);
  const sun=new T.DirectionalLight(0xffedd1,2.3);sun.position.set(3,6,5);
  scene.background=new T.Color(0x281c41);
  const floor=new T.Mesh(new T.CylinderGeometry(3,3.3,.3,48),new T.MeshStandardMaterial({color:0x645687}));
  floor.position.y=-.15;
  scene.add(floor,cast[0],cast[1],sun,new T.HemisphereLight(0xffffff,0x9084c1,2));
  lens.position.set(.8,1.8,5.2);lens.lookAt(0,1,0);renderer.setSize(900,600);
  window.sampleCast=(id,u)=>{
   for(const i of [0,1]){
    const pawn=cast[i],actor=avatars[i],heading=i?-1.25:1.25;
    pawn.position.set(i?1:-1,0,0);
    const stunt=castMotion(id,u,i,false,i&&id===16?16:0);
    const pose=i&&id!==16?null:stunt??cardAction(id,u,i,false);
    actor.update({dt:.1,mode:'idle',heading,choreography:pose});
    const r=cardReach(id,u,i,false);
    if(!i&&r){
     const point=new T.Vector3(pawn.position.x+Math.sin(heading)*r.distance+Math.cos(heading)*r.side,r.height,Math.cos(heading)*r.distance-Math.sin(heading)*r.side);
     actor.reach(point,r.weight*(stunt&&id!==12?.23:1));
    }
   }
   atelier.cast({slot:0,target:id===16?1:null,id},u,cast[0],{getPawn:i=>cast[i],getActor:i=>avatars[i]},{economy:{}});
   renderer.render(scene,lens);
  };
  window.closeCast=()=>{
   for(const i of [0,1]){cast[i].removeFromParent();cast[i].position.set(0,0,0);avatars[i].update({front:true,dt:0})}
   floor.geometry.dispose();floor.material.dispose();atelier.paint.dispose();atelier.dispose();
  };
 });
 for(const [name,id,u] of [['kick',16,.39],['roll',16,.81],['drink',12,.5]]){
  await page.evaluate(([id,u])=>sampleCast(id,u),[id,u]);
  await page.screenshot({path:out+'/rig-'+name+'.png'});
 }
 await page.evaluate(()=>closeCast());
 const hallMetrics=[];
 for(const kind of require('../arena-world-live').ORDER){
  const api=require('../arena-world-'+kind),create=Object.entries(api).find(([k])=>k.startsWith('create'))[1];
  let clock=1000;const game=create({slots:[0,1,2,3,4,5,6,7],now:()=>clock});
  if(['fishing','monster'].includes(kind)){
   clock+=3100;game.tick();
   const {id,boss}=game.snapshot();
   game.input(boss??0,{id,seq:1,x:0,z:1,keys:kind==='monster'?2:1});
   clock+=250;game.tick();
  }
  if(['timing','length','color'].includes(kind)){
   for(let j=0;j<3;j++){
    const r=game.snapshot(0);
    if(['lit','active'].includes(r.phase))break;
    clock=(r.endsAt??r.startsAt??clock+2000)+1;game.tick();
   }
   console.log(kind,game.snapshot(0).phase);
  }
  const s={players:Array.from({length:8},(_,slot)=>({slot,name:'Oyuncu '+slot})),you:game.snapshot(0).boss??0,connected:true,[kind]:game.snapshot(0)};
  for(const mobile of [false,true]){
   await page.setViewportSize(mobile?{width:390,height:844}:{width:900,height:600});
   await page.evaluate(async({kind,s})=>{
    const module=await import('/party-lab/arena-world-'+kind+'.mjs');
    const host=document.createElement('section');host.id=kind+'-panel';document.body.append(host);
    const create=module['create'+kind[0].toUpperCase()+kind.slice(1)+'Hall'];
    const {lazyHall}=await import('/party-lab/crown-link.mjs');
    const noop=()=>{},hall=lazyHall(kind,()=>create(T,{host,input:noop,press:noop,move:noop,choose:noop,getPawn:i=>cast[i],getActor:i=>avatars[i]}));
    renderer.setSize(innerWidth,innerHeight);hall.update(s);
    if(!hall.render(renderer,performance.now())||renderer.info.render.calls===0)throw Error(kind);
    const rect=host.getBoundingClientRect();if(rect.width<=0||rect.height<=0||rect.left<-.5||rect.top<-.5||rect.right>innerWidth+.5||rect.bottom>innerHeight+.5)throw Error(kind+' HUD outside viewport');
    for(const control of host.querySelectorAll('button:not(:disabled),.glass-stick,.luck-stick')){const b=control.getBoundingClientRect();if(b.width&&b.height&&(b.left<-.5||b.top<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5))throw Error(kind+' control outside viewport: '+control.className);}
    window.redraw=()=>hall.render(renderer,performance.now());
    window.cleanup=()=>{
     const info=renderer.info;
     const before={calls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures};
     hall.update({connected:true,phase:'await-roll'});
     if(hall.render(renderer,performance.now()))throw Error('Completed hall still renders');
     const after={...info.memory};hall.dispose();host.remove();
     if(after.geometries>=before.geometries)throw Error('Hall geometry not released: '+kind);
     return {before,after};
    };
   },{kind,s});
   await page.waitForTimeout(120);
   await page.evaluate(()=>window.redraw());
   await page.screenshot({path:out+'/'+kind+(mobile?'-mobile':'')+'.png'});const metrics=await page.evaluate(()=>cleanup());hallMetrics.push({kind,device:mobile?'mobile':'desktop',...metrics});
  }
  console.log(kind,'desktop + mobile');
 }
 fs.writeFileSync(out+'/hall-resource-metrics.json',JSON.stringify(hallMetrics,null,2));
 // Exercise both real rigs with a tied eight-seat podium.
 await page.evaluate(()=>{document.body.classList.remove('reflex-active','kp-clock-visible');document.body.classList.add('kp-final');});
 for(const mobile of [false,true]){
  await page.setViewportSize(mobile?{width:390,height:844}:{width:1100,height:760});
  await page.evaluate(async()=>{
   const {createFinalPodium}=await import('/party-lab/crown-podium.mjs');
   const scene=new T.Scene(),pawns=Array.from({length:8},(_,i)=>{const p=new T.Group();p.add(avatars[i].root);p.position.set(i,0,-2);scene.add(p);return p});
   const podium=createFinalPodium(T,true),originals=pawns.map(p=>p.position.clone());
   renderer.setSize(innerWidth,innerHeight);
   const panel=document.createElement('aside');panel.id='economy-panel';panel.className='race';panel.dataset.final='true';panel.style.cssText=innerWidth<=650?'position:fixed;top:auto;bottom:0;left:0;right:0;width:100%;height:40vh;max-height:none':'position:fixed;right:0;left:auto;top:0;bottom:0;width:30%;height:100%;max-height:none';document.body.append(panel);
   const render=renderer.render.bind(renderer),canvas=renderer.domElement.getBoundingClientRect();let reserved=panel.getBoundingClientRect();
   if(reserved.width<=0||reserved.height<=0)throw Error('Final results fixture must be visible');
   let inspected=0;
   renderer.render=(world,camera)=>{
    world.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    for(const pawn of pawns){
     const pos=pawn.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.8,0)).project(camera);
     const x=canvas.left+(pos.x+1)*canvas.width/2,y=canvas.top+(1-pos.y)*canvas.height/2;
     if(![x,y,pos.z].every(Number.isFinite)||Math.abs(pos.x)>.99||Math.abs(pos.y)>.99||Math.abs(pos.z)>1)throw Error('Final camera clips a seat');
     if(innerWidth<=650?y>=reserved.top:x>=reserved.left)throw Error('Final seat under results panel '+JSON.stringify({x,y,top:reserved.top,left:reserved.left,width:innerWidth,height:innerHeight}));
     inspected++;
    }render(world,camera);
   };
   try{if(!podium.render(renderer,{getPawn:i=>pawns[i],getActor:i=>avatars[i]},performance.now(),{id:'fixture',ranking:pawns.map((_,slot)=>({slot,rank:slot<2?1:slot+1}))})||inspected!==8)throw Error('Final podium did not render every seat');}
   finally{renderer.render=render;}
   for(let i=0;i<pawns.length;i++)if(pawns[i].parent!==scene||!pawns[i].position.equals(originals[i]))throw Error('Final ceremony failed to restore pawn');
   // Also use the production results panel and all eight rows, not just a safe-area box.
   panel.removeAttribute('style');
   const {crownUI}=await import('/party-lab/crown-ui.mjs');
   const ui=crownUI({host:panel});
   const ranking=pawns.map((_,slot)=>({slot,rank:slot<2?1:slot+1,crowns:slot<2?3:1,cash:slot<2?24:19-slot,wins:2,titles:slot===0?['Liman Kaptanı']:[]}));
   ui.update({matchId:'qa',turn:40,you:0,connected:true,phase:'finished',economy:{race:true,branching:true,players:ranking},players:ranking.map(({slot})=>({slot,name:'Oyuncu '+(slot+1)})),standings:ranking});
   reserved=panel.getBoundingClientRect();
   if(!reserved.width||!reserved.height||panel.querySelectorAll('.race-rank').length!==8)throw Error('Missing final leaderboard');
   inspected=0;
   const check=renderer.render;
   renderer.render=(world,camera)=>{
    world.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    for(const pawn of pawns){
     for(const height of [0,1.7]){
      const v=pawn.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,height,0)).project(camera);
      const x=canvas.left+(v.x+1)*canvas.width/2,y=canvas.top+(1-v.y)*canvas.height/2;
      if(Math.abs(v.x)>1||Math.abs(v.y)>1||x>=reserved.left&&x<=reserved.right&&y>=reserved.top&&y<=reserved.bottom)throw Error('Production panel clips pawn '+JSON.stringify({x,y,reserved}));
     }
     inspected++;
    }
    render(world,camera);
   };
   try{podium.render(renderer,{getPawn:i=>pawns[i],getActor:i=>avatars[i]},performance.now(),{id:'qa',ranking});if(inspected!==8)throw Error('Missing finalists')}
   finally{renderer.render=check}
   window.cleanup=()=>{ui.dispose();panel.remove();podium.dispose()};
  });
  await page.screenshot({path:out+'/final-fixture'+(mobile?'-mobile':'')+'.png'});await page.evaluate(()=>cleanup());
 }
 // Boot the actual training page, including bots, the public entry point and sound unlock.
 for(const kind of ['fishing','monster']){
  const practice=await b.newPage({viewport:{width:1000,height:640},hasTouch:true});
  const audio=new Set();
  practice.on('pageerror',e=>errors.push(String(e)));
  practice.on('console',m=>{if(m.type()==='error'&&/Shader Error|WebGLProgram/.test(m.text()))errors.push(m.text())});
  practice.on('response',r=>{if(r.ok()&&r.url().includes('/kekipoly-audio/audio/'))audio.add(r.url())});
  await practice.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',route=>{
   const file=route.request().url().split('0.170.0/')[1].split('?')[0];
   return route.fulfill({path:'node_modules/three/'+file,headers:{'access-control-allow-origin':'*'},contentType:'application/javascript'})
  });
  await practice.goto('http://127.0.0.1:'+server.address().port+'/party-lab/arena-world-preview.html?practice='+kind);
  await practice.waitForSelector('[data-practice="play"]',{timeout:60000});
  if(kind==='fishing'){
   await practice.keyboard.down('KeyD');
   await practice.mouse.click(510,250);
   await practice.waitForSelector('.kf-lake[data-hook]:not([data-hook="walk"])');
   await practice.keyboard.up('KeyD');
  }else{
   await practice.keyboard.down('Space');
   await practice.waitForSelector('.kf-actions .cool');
   await practice.keyboard.up('Space');
  }
  await practice.screenshot({path:out+'/'+kind+'-practice.png'});
  const beforeResize=await practice.evaluate(()=>window.kekipolyPracticeAudit.frames);
  await practice.setViewportSize({width:390,height:844});
  if(kind==='fishing'){
   await practice.waitForSelector('.kf-lake[data-hook="walk"]');
   await practice.locator('.kf-lake .glass-stick').tap();
   await practice.touchscreen.tap(195,290);
   await practice.locator('.kf-actions button').tap();
   await practice.waitForSelector('.kf-lake[data-hook]:not([data-hook="walk"])');
  }else await practice.locator('.kf-actions button').nth(1).tap();
  await practice.waitForFunction(before=>{
   const a=window.kekipolyPracticeAudit;
   return a.viewport==='390x844'&&a.frames>=before+4&&a.performance?.calls>0
  },beforeResize);
  await practice.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await practice.screenshot({path:out+'/'+kind+'-practice-mobile.png'});
  const audit=await practice.evaluate(()=>window.kekipolyPracticeAudit);
  console.log('Practice QA',kind,JSON.stringify(audit),audio.size,'sample requests');
  assert.ok(audio.size>0,'No sound assets loaded');
  await practice.close()
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
