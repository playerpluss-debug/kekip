import {test} from 'node:test';
import assert from 'node:assert/strict';
import {score,soundscapes,arrangement} from '../public/party-lab/kekipoly-score.mjs';
test('sound events wait for input, cover all regions, obey tab visibility and close cleanly',t=>{
 const handlers=new Map(),empty=()=>{},host={append:empty},element=()=>({append:empty,remove:empty,contains:()=>false,setAttribute:empty,lastChild:host});
 const param={setTargetAtTime:empty,setValueAtTime(n){assert.ok(Number.isFinite(n))},exponentialRampToValueAtTime(n){assert.ok(n>0&&Number.isFinite(n))},linearRampToValueAtTime:empty};
 let starts=0,stops=0,closed=false,step,filters=0;
 const node=()=>({frequency:param,gain:param,Q:{},connect:empty,disconnect:empty,start(){starts++},stop(){stops++}});
 class Context{
  state='running';currentTime=1;sampleRate=8000;
  createBuffer(){return {getChannelData:()=>new Float32Array(40000)}}
  createOscillator=node;createBufferSource=node;createGain=node;
  createBiquadFilter(){filters++;return node()}
  close(){closed=true;return Promise.resolve()}
 }
 globalThis.window={AudioContext:Context};
 globalThis.document={createElement:element,addEventListener:(id,fn)=>handlers.set(id,fn),removeEventListener:id=>handlers.delete(id)};
 t.mock.method(globalThis,'setInterval',fn=>{step=fn;return 0});
 const audio=score(host);audio.play('dice');assert.equal(starts,0);
 handlers.get('pointerdown')({});
 assert.equal(soundscapes.length,6);
 for(let i=0;i<6;i++){audio.theme(0,i);for(let j=0;j<4;j++)step()}
 assert.equal(filters,6);
 for(let i=1;i<=10;i++){audio.theme(i);step();audio.play('item'+(i-1))}
 for(const id of ['trap','crown','duel','win','chaos'])audio.play(id);
 const before=starts;assert.ok(before>50);const changed=stops;audio.theme(0,2);assert.ok(stops>changed);audio.theme(999,999);step();const beforeHide=starts;document.hidden=true;const scheduled=stops;handlers.get('visibilitychange')();assert.ok(stops>scheduled);audio.play('dice');step();assert.equal(starts,beforeHide);document.hidden=false;handlers.get('visibilitychange')();audio.play('unknown');assert.equal(starts,beforeHide);
 audio.dispose();assert.ok(closed);assert.equal(handlers.size,0)
});

test('Four minigames share mixer, respect mute and leave the context alive until board exit',async t=>{
 const handlers=new Map(),listeners=[],gains=[],buttons=[];
 let contexts=0,closed=0,saved;
 const noop=()=>{},host={append:noop};
 const param=()=>({setTargetAtTime(n){this.value=n},setValueAtTime:noop,exponentialRampToValueAtTime:noop});
 class Context{
  constructor(){contexts++}
  state='running';currentTime=0;
  createGain(){const node={connect:noop,gain:param()};gains.push(node);return node}
  close(){closed++;return Promise.resolve()}
 }
 globalThis.window={AudioContext:Context};
 globalThis.localStorage={getItem:()=>saved,setItem:(_,v)=>saved=v};
 globalThis.document={createElement(tag){const el={append:noop,remove:noop,contains:()=>true,setAttribute:noop,lastChild:host};if(tag==='button')buttons.push(el);return el},
 addEventListener:(k,fn)=>handlers.set(k,fn),removeEventListener:k=>handlers.delete(k)};
 const target={addEventListener(k,fn){if(k==='pointerdown')listeners.push(fn)},removeEventListener:noop};
 const audio=score(host),games=[];
 t.after(()=>{audio.dispose();delete globalThis.localStorage;delete globalThis.document;delete globalThis.window});
 for(const name of ['ice','glass','luck','balance']){
  const mod=await import('../public/party-lab/arena-world-'+name+'-audio.mjs');
  games.push(mod['create'+name[0].toUpperCase()+name.slice(1)+'Audio']({target,Context,storage:{getItem:noop}}))
 }
 handlers.get('pointerdown')({});listeners.forEach(fn=>fn());
 assert.equal(contexts,1);assert.equal(gains.length,4);const [master,...channels]=gains;assert.equal(master.gain.value,.82);
 buttons[0].onclick();assert.ok(channels.every(n=>n.gain.value===0));assert.equal(JSON.parse(saved).muted,true);
 buttons[0].onclick();assert.equal(channels[2].gain.value,.65);
 document.hidden=true;handlers.get('visibilitychange')();assert.ok(channels.every(n=>n.gain.value===0));
 document.hidden=false;handlers.get('visibilitychange')();assert.equal(channels[0].gain.value,.18);
 audio.setQuiet(true);assert.ok(channels.every(n=>n.gain.value===0));audio.setQuiet(false);assert.equal(channels[2].gain.value,.65);
 audio.setPaused(true);assert.ok(channels.every(n=>n.gain.value===0));audio.setPaused(false);assert.equal(channels[0].gain.value,.18);
 games.forEach(g=>g.dispose());assert.equal(closed,0);
});

test('Luck winner cue is played once and obeys the master mute',async t=>{
 const {createLuckAudio}=await import('../public/party-lab/arena-world-luck-audio.mjs');
 let starts=0;const noop=()=>{},param={setValueAtTime:noop,exponentialRampToValueAtTime:noop};
 const node=()=>({frequency:param,gain:param,connect:noop,disconnect:noop,start(){starts++},stop:noop});
 class Context{state='running';currentTime=0;createOscillator=node;createGain=node;close(){return Promise.resolve()}}
 const old={window:globalThis.window,document:globalThis.document,fx:globalThis.kekipolyFx};
 globalThis.window={};globalThis.document={hidden:false};globalThis.kekipolyFx=1;
 const listeners=new Map(),target={addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)};
 const a=createLuckAudio({target,Context,storage:{getItem:()=>null}});
 t.after(()=>{a.dispose();globalThis.window=old.window;globalThis.document=old.document;if(old.fx===undefined)delete globalThis.kekipolyFx;else globalThis.kekipolyFx=old.fx});
 listeners.get('pointerdown')();assert.equal(a.event('final','winner'),true);assert.equal(starts,4);assert.equal(a.event('final','winner'),false);
 globalThis.kekipolyFx=0;assert.equal(a.event('next','winner'),false);assert.equal(starts,4);
});


test('original music contains four distinct bars, safe frequencies and separate biome and hall arrangements',()=>{
 const keys=new Set();for(let kind=0;kind<=10;kind++)for(let zone=0;zone<(kind===0?6:1);zone++){
  const bars=Array.from({length:4},(_,b)=>Array.from({length:8},(_,s)=>arrangement(kind,zone,b*8+s)));
  assert.equal(new Set(bars.map(b=>JSON.stringify(b))).size,4);
  for(const n of bars.flat(2)){assert.ok(n.f>20&&n.f<3000);assert.ok(n.len>0&&n.len<=4);assert.ok(n.vol>0&&n.vol<=.05);assert.ok(n.delay>=0);}
  assert.ok(bars.flat(2).some(n=>n.role==='bass'));assert.ok(bars.flat(2).some(n=>n.role==='pad'));assert.ok(bars.flat(2).some(n=>n.role==='melody'));
  keys.add(JSON.stringify(bars));assert.deepEqual(arrangement(kind,zone,0),arrangement(kind,zone,32));
 }assert.equal(keys.size,16);
});
