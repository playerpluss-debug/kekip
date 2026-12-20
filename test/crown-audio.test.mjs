import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {audioEvents} from '../public/party-lab/kekipoly-audio/catalog.mjs';
import {sceneAudio,createAssetMixer} from '../public/party-lab/kekipoly-audio-engine.mjs';
const root=new URL('../public/party-lab/kekipoly-audio/',import.meta.url);
test('approved file hashes and all 119 event decisions are preserved',()=>{
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));
 assert.equal(Object.keys(audioEvents).length,119);assert.equal(Object.values(audioEvents).filter(Boolean).length,110);assert.equal(Object.keys(manifest.assets).length,87);
 for(const a of Object.values(manifest.assets))assert.equal(createHash('sha256').update(readFileSync(new URL(a.file,root))).digest('hex'),a.sha256);
 for(const [id,e] of Object.entries(manifest.events))assert.equal(audioEvents[id]?.file??null,e.assetId?manifest.assets[e.assetId].file:null);
});
test('six regions and active halls have approved beds, retired halls are silent',()=>{
 for(let r=0;r<6;r++){assert.ok(audioEvents[sceneAudio(0,r).music]);assert.ok(audioEvents[sceneAudio(0,r).air])}
 for(const k of [2,5,6,7,8,9,10])assert.ok(audioEvents[sceneAudio(k,2).music]);
 for(const k of [1,3,4])assert.equal(sceneAudio(k,2).music,null);
 for(const k of [5,8])assert.equal(audioEvents[sceneAudio(k,2).air],null);
});
test('mixer gates gestures, ignores disabled audio, stops stale FX and shares beds',async()=>{
 let starts=0,stops=0,closed=0,contexts=0;
 const noop=()=>{},param=()=>({value:0,setTargetAtTime(n){this.value=n}});
 const node=()=>({gain:param(),playbackRate:param(),connect:noop,disconnect:noop,start(){starts++},stop(){stops++}});
 class Context{constructor(){contexts++}state='running';currentTime=0;createGain=node;createBufferSource=node;createMediaElementSource=node;decodeAudioData(){return Promise.resolve({duration:1})}close(){closed++;return Promise.resolve()}}
 const audios=[];
 class Audio{constructor(){audios.push(this)}paused=true;pause(){this.paused=true}play(){this.paused=false;return Promise.resolve()}removeAttribute(){this.src=''}load(){}}
 const m=createAssetMixer({Context,AudioClass:Audio,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})});
 const flush=()=>new Promise(r=>setImmediate(r));
 assert.equal(m.play('board:turn'),false);m.scene(sceneAudio(0,0));m.unlock();assert.equal(contexts,1);assert.equal(audios.length,2);assert.ok(audios.every(a=>!a.paused));
 assert.equal(m.play('board:dice'),false);assert.equal(m.play('board:turn'),true);assert.equal(m.play('board:turn'),false);await flush();assert.equal(starts,1);
 m.setMuted(true);assert.equal(stops,1);assert.ok(audios.every(a=>a.paused));assert.equal(m.play('board:turn'),false);
 m.setMuted(false);m.scene(sceneAudio(5,0));assert.ok(audios[1].paused);assert.ok(audios[0].src.includes('market'));
 assert.equal(m.play('glass:fall',{owner:'glass'}),true);m.stop('glass');await flush();assert.equal(starts,1);
 m.dispose();assert.equal(closed,1);assert.ok(audios.every(a=>a.paused));
});
test('luck result is deduplicated and passes through shared master mute',async()=>{
 const {createLuckAudio}=await import('../public/party-lab/arena-world-luck-audio.mjs');
 const handlers=new Map(),calls=[];const old=globalThis.kekipolyAssetMixer;
 globalThis.kekipolyAssetMixer=()=>({play:(id)=>{calls.push(id);return true},stop(){}});
 const a=createLuckAudio({target:{addEventListener:(k,f)=>handlers.set(k,f),removeEventListener:k=>handlers.delete(k)},Context:class{},storage:{getItem:()=>null}});
 try{handlers.get('pointerdown')();assert.equal(a.event('one','winner'),true);assert.equal(a.event('one','winner'),false);globalThis.kekipolyFx=0;assert.equal(a.event('two','safe'),false);assert.deepEqual(calls,['luck:winner']);}finally{a.dispose();delete globalThis.kekipolyFx;if(old)globalThis.kekipolyAssetMixer=old;else delete globalThis.kekipolyAssetMixer}
});

test('measured gains are bounded and repeated samples use a consistent calibration',()=>{
 const byFile=new Map();
 for(const a of Object.values(audioEvents).filter(Boolean)){
  assert.ok(Number.isFinite(a.gain)&&a.gain>=0.125&&a.gain<=8);
  if(byFile.has(a.file))assert.equal(a.gain,byFile.get(a.file));
  byFile.set(a.file,a.gain);
 }
 assert.ok(audioEvents['board:step:3'].gain>1);
 assert.ok(audioEvents['music:ice'].gain<1);
});
test('preloading never plays a sound; warmed effects reuse decoded data; delayed effects are discarded',async()=>{
 let now=100,starts=0,fetches=0,release;
 const noop=()=>{},node=()=>({gain:{value:0,setTargetAtTime:noop},playbackRate:{value:1},connect:noop,disconnect:noop,start(){starts++},stop:noop});
 class Context{state='running';currentTime=0;createGain=node;createBufferSource=node;decodeAudioData(){return Promise.resolve({duration:1,length:100,numberOfChannels:1})}close(){return Promise.resolve()}}
 const m=createAssetMixer({Context,clock:()=>now,fetcher:()=>{fetches++;return Promise.resolve({ok:true,arrayBuffer:()=>new Promise(r=>release=r)})}});
 const flush=()=>new Promise(r=>setImmediate(r));
 m.unlock();m.preload(['board:dice','board:turn']);await flush();assert.equal(fetches,1);assert.equal(starts,0);
 assert.equal(m.play('board:turn',{maxDelay:250}),true);now=400;release(new ArrayBuffer(1));await flush();assert.equal(starts,0);
 assert.equal(m.play('board:turn'),true);await flush();assert.equal(starts,1);assert.equal(fetches,1);
 m.dispose();
});
test('effect volume zero does not stop independent music or ambience, and restores cleanly',async()=>{
 const noop=()=>{},node=()=>({gain:{value:0,setTargetAtTime:noop},connect:noop,disconnect:noop});
 const audios=[];
 class Context{state='running';currentTime=0;createGain=node;createMediaElementSource=node;close(){return Promise.resolve()}}
 class Audio{constructor(){audios.push(this)}paused=true;pause(){this.paused=true}play(){this.paused=false;return Promise.resolve()}removeAttribute(){this.src=''}load(){}}
 const m=createAssetMixer({Context,AudioClass:Audio});m.scene(sceneAudio(0,0));m.unlock();
 m.setLevel('fx',0);assert.equal(m.play('board:turn'),false);assert.ok(audios.every(a=>!a.paused));
 m.setLevel('air',0);assert.ok(audios[1].paused&&!audios[0].paused);
 m.setLevel('air',.2);assert.ok(audios.every(a=>!a.paused));m.dispose();
});
test('a catch is short, replaces its predecessor and cannot start another music bed',async()=>{
 let now=0;const durations=[],stopped=[];
 const voice=()=>({gain:{setTargetAtTime(){}},playbackRate:{},connect(){},disconnect(){},start(_,offset,duration){durations.push(duration)},stop(){stopped.push(this)}});
 class Context{state='running';currentTime=0;createGain=voice;createBufferSource=voice;decodeAudioData(){return Promise.resolve({duration:3.7})}close(){return Promise.resolve()}}
 const m=createAssetMixer({Context,clock:()=>now,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})});
 const opts={owner:'fishing:catch',limit:.32},flush=()=>new Promise(r=>setImmediate(r));
 m.unlock();assert.equal(m.play('music:region:0'),false);
 assert.ok(m.play('color:ok',opts));await flush();
 now=50;assert.equal(m.play('board:gain',opts),false);
 now=200;assert.ok(m.play('board:gain',opts));await flush();
 assert.deepEqual(durations,[.32,.32]);assert.equal(stopped.length,1);
 m.stop(opts.owner);assert.equal(stopped.length,2);m.dispose();
});
