// Independent visual smoke test with real engine snapshots and local Three.
const {chromium}=require('playwright'),express=require('express'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const app=express(),out='kekipoly-review';fs.mkdirSync(out,{recursive:true});
 app.use('/three',express.static('node_modules/three'));
 app.get('/qa',(_,res)=>res.type('html').send('<meta name="viewport" content="width=device-width,initial-scale=1"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/","https://cdn.jsdelivr.net/npm/three@0.170.0/":"/three/"}}</script>'+fs.readFileSync('public/party-lab/arena-world-preview.html','utf8').match(/<style[\s\S]*?<\/style>/g).join('')+'<link rel="stylesheet" href="/party-lab/kekipoly.css"><link rel="stylesheet" href="/party-lab/crown-halls.css"><body><canvas id="view"></canvas>'));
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
    window.cleanup=()=>{hall.dispose();host.remove()};
   },{kind,s});
   await page.screenshot({path:out+'/'+kind+(mobile?'-mobile':'')+'.png'});await page.evaluate(()=>cleanup());
  }
  console.log(kind,'desktop + mobile');
 }
 // Check the real ceremony renderer with an eight-seat tied fixture.
 for(const mobile of [false,true]){
  await page.setViewportSize(mobile?{width:390,height:844}:{width:1100,height:760});
  await page.evaluate(async()=>{
   const {raceStage}=await import('/party-lab/crown-stage.mjs');
   const {nodes}=await import('/party-lab/arena-world-layout.mjs');
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,innerWidth/innerHeight,.1,180),controls={target:new T.Vector3()};
   scene.background=new T.Color('#302042');scene.add(new T.HemisphereLight(0xffe7d1,0x614481,2.2));
   const pawns=Array.from({length:8},(_,i)=>{const p=new T.Group();const body=new T.Mesh(new T.CapsuleGeometry(.25,1,4,8),new T.MeshStandardMaterial({color:i%2?'#b18be5':'#7db7d6'}));body.position.y=.8;p.add(body);scene.add(p);return p});
   const stage=raceStage(T,scene,nodes,{legacyDecor:false});
   const economy={serial:1,event:'Final Kaosu',crowns:[7,17],chaos:true};
   stage.state({phase:'finished',economy,standings:pawns.map((_,slot)=>({slot,rank:slot<2?1:slot+1}))});
   stage.update(performance.now()+4500,{getPawn:i=>pawns[i]},camera,controls);
   camera.updateMatrixWorld(true);
   for(const pawn of pawns){const p=pawn.position.clone().add(new T.Vector3(0,.8,0)).project(camera);if(![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.x)>.99||Math.abs(p.y)>.99)throw Error('Final camera clips a seat')}
   renderer.setSize(innerWidth,innerHeight);renderer.render(scene,camera);
   window.cleanup=()=>{stage.dispose();for(const p of pawns)p.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})};
  });
  await page.screenshot({path:out+'/final-fixture'+(mobile?'-mobile':'')+'.png'});await page.evaluate(()=>cleanup());
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
