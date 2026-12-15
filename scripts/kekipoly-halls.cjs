// Independent visual smoke test with real engine snapshots and local Three.
const {chromium}=require('playwright'),express=require('express'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const app=express(),out='kekipoly-review';fs.mkdirSync(out,{recursive:true});
 app.use('/three',express.static('node_modules/three'));
 app.get('/qa',(_,res)=>res.type('html').send('<meta name="viewport" content="width=device-width,initial-scale=1"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/","https://cdn.jsdelivr.net/npm/three@0.170.0/":"/three/"}}</script>'+fs.readFileSync('public/party-lab/arena-world-preview.html','utf8').match(/<style[\s\S]*?<\/style>/g).join('')+'<link rel="stylesheet" href="/party-lab/arena-world-modern.css"><link rel="stylesheet" href="/party-lab/kekipoly.css"><link rel="stylesheet" href="/party-lab/crown.css"><link rel="stylesheet" href="/party-lab/crown-halls.css"><body class="live-arena reflex-active"><canvas id="view"></canvas>'));
 app.use(express.static('public'));const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await b.newPage({viewport:{width:900,height:600}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/qa');
 await page.evaluate(async()=>{window.T=await import('three');window.renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true})});
 for(const kind of ['reflex','color','length','timing','luck','glass','balance','ice']){
  const api=require('../arena-world-'+kind),create=Object.entries(api).find(([k])=>k.startsWith('create'))[1];
  let clock=1000;const game=create({slots:[0,1],now:()=>clock});
  const s={players:[{slot:0,name:'Melih'},{slot:1,name:'Ece'}],you:0,connected:true,[kind]:game.snapshot(0)};
  for(const mobile of [false,true]){
   await page.setViewportSize(mobile?{width:390,height:844}:{width:900,height:600});
   await page.evaluate(async({kind,s})=>{
    const module=await import('/party-lab/arena-world-'+kind+'.mjs');
    const host=document.createElement('section');host.id=kind+'-panel';document.body.append(host);
    const create=module['create'+kind[0].toUpperCase()+kind.slice(1)+'Hall'];
    const noop=()=>{},hall=create(T,{host,input:noop,press:noop,move:noop,choose:noop,getPawn:()=>null,getActor:()=>null});
    renderer.setSize(innerWidth,innerHeight);hall.update(s);
    if(!hall.render(renderer,performance.now())||renderer.info.render.calls===0)throw Error(kind);
    const rect=host.getBoundingClientRect();if(rect.width<=0||rect.height<=0||rect.left<-.5||rect.top<-.5||rect.right>innerWidth+.5||rect.bottom>innerHeight+.5)throw Error(kind+' HUD outside viewport');
    for(const control of host.querySelectorAll('button:not(:disabled),.glass-stick,.luck-stick')){const b=control.getBoundingClientRect();if(b.width&&b.height&&(b.left<-.5||b.top<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5))throw Error(kind+' control outside viewport: '+control.className);}
    window.cleanup=()=>{hall.dispose();host.remove()};
   },{kind,s});
   await page.screenshot({path:out+'/'+kind+(mobile?'-mobile':'')+'.png'});await page.evaluate(()=>cleanup());
  }
  console.log(kind,'desktop + mobile');
 }
 // Check the real ceremony renderer with an eight-seat tied fixture.
 await page.evaluate(()=>{document.body.classList.remove('reflex-active','kp-clock-visible');document.body.classList.add('kp-final');});
 for(const mobile of [false,true]){
  await page.setViewportSize(mobile?{width:390,height:844}:{width:1100,height:760});
  await page.evaluate(async()=>{
   const {createFinalPodium}=await import('/party-lab/crown-podium.mjs');
   const scene=new T.Scene(),pawns=Array.from({length:8},(_,i)=>{const p=new T.Group();const body=new T.Mesh(new T.CapsuleGeometry(.25,1,4,8),new T.MeshStandardMaterial({color:i%2?'#b18be5':'#7db7d6'}));body.position.y=.8;p.add(body);p.position.set(i,0,-2);scene.add(p);return p});
   const podium=createFinalPodium(T,true),originals=pawns.map(p=>p.position.clone());
   renderer.setSize(innerWidth,innerHeight);
   const panel=document.createElement('aside');panel.id='economy-panel';panel.className='race';panel.dataset.final='true';panel.style.cssText=innerWidth<=650?'position:fixed;top:auto;bottom:0;left:0;right:0;width:100%;height:40vh;max-height:none':'position:fixed;right:0;left:auto;top:0;bottom:0;width:30%;height:100%;max-height:none';document.body.append(panel);
   const render=renderer.render.bind(renderer),canvas=renderer.domElement.getBoundingClientRect(),reserved=panel.getBoundingClientRect();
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
   try{if(!podium.render(renderer,{getPawn:i=>pawns[i]},performance.now(),{id:'fixture',ranking:pawns.map((_,slot)=>({slot,rank:slot<2?1:slot+1}))})||inspected!==8)throw Error('Final podium did not render every seat');}
   finally{renderer.render=render;}
   for(let i=0;i<pawns.length;i++)if(pawns[i].parent!==scene||!pawns[i].position.equals(originals[i]))throw Error('Final ceremony failed to restore pawn');
   window.cleanup=()=>{panel.remove();podium.dispose();for(const p of pawns)p.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})};
  });
  await page.screenshot({path:out+'/final-fixture'+(mobile?'-mobile':'')+'.png'});await page.evaluate(()=>cleanup());
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
