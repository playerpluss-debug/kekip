// Run at repository root with Playwright and CHROMIUM_PATH.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const {world,tick}=require('../public/element/v5/world.mjs');
const {story}=require('../public/element/v5/story.mjs');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}});
await p.route('**/*',r=>{const f=new URL(r.request().url()).pathname.slice(1);
if(f.endsWith('index.html'))return r.fulfill({contentType:'text/html',body:fs.readFileSync(f,'utf8').split('<script type="module">')[0]});
return fs.existsSync(f)?r.fulfill({path:f,contentType:f.endsWith('.mjs')?'text/javascript':'text/css'}):r.abort()});
await p.goto('http://localhost/public/element/v5/index.html');
const c=await p.context().newCDPSession(p);
for(const local of [null,1]){
await p.evaluate(async local=>{
window.stopper?.abort();window.stopper=new AbortController();
document.querySelector('main').hidden=true;document.querySelector('#touch').checked=true;
document.querySelector('.hint').classList.add('voyage');
const {controls}=await import('./touch.mjs'),{keyboard}=await import('./keys.mjs');
window.ctrl=controls(keyboard(window),local,stopper.signal);ctrl.layout(null);
},local)
for(const [width,height] of [[844,390],[667,375],[568,320],[390,844],[360,800],[320,568]]){
await p.setViewportSize({width,height});
const points=await p.evaluate(()=>[...document.querySelectorAll('.pad')].map(pad=>Object.fromEntries([...pad.children].map(b=>{
let r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
return [b.dataset.index,{x,y,blocked:document.elementFromPoint(x,y)!==b?document.elementFromPoint(x,y)?.id||"other":false}]
}))));
const blocked=points.map(row=>Object.keys(row).filter(k=>row[k].blocked)).flat();
assert.deepEqual(blocked,[]);
const send=(type,items)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:items.map(([seat,key])=>{let {x,y}=points[seat][key];return {x,y:y-(key===-1?26:0),id:seat*20+key+2}})});
const read=()=>p.evaluate(()=>[...document.querySelectorAll('.pad')].map((_,seat)=>ctrl.read({seat,yaw:0})));
const move=points.map((_,i)=>[i,-1]),jump=points.map((_,i)=>[i,4]),use=points.map((_,i)=>[i,8]);
await send('touchStart',move);await send('touchStart',[...move,...jump]);
let keys=await read();assert.ok(keys.every(k=>k.z<-.4&&k.jump),JSON.stringify({width,local,keys}));
const held=await read();
assert.ok(held.every(k=>!k.jump&&k.z<-.4));
const state=story(world(),4);
state.tale.age=100;
const mapToSeats=input=>local===null?input:[{}, input[0]];
tick(state,mapToSeats(keys));
for(let frame=1;frame<6;frame++)tick(state,mapToSeats(held));
for(const seat of local===null?[0,1]:[local]){
  const player=state.players[seat];
  assert.ok(player.vy>0 && player.z<14 && !player.floor);
}
await send('touchEnd',jump);
assert.ok((await read()).every(k=>!k.jump && k.z<-.4),'jump release cut movement');
await send('touchEnd',[]);await send('touchStart',move);await send('touchStart',[...move,...use]);
assert.ok((await read()).every(k=>k.use&&k.press&&k.z<-.4));
await send('touchCancel',[]);assert.ok((await read()).every(k=>!k.use&&!k.z));
console.log('ok',width,local)
}
}
}finally{await b.close()}})()
