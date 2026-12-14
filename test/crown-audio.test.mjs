import {test} from 'node:test';
import assert from 'node:assert/strict';
import {score,soundscapes} from '../public/party-lab/kekipoly-score.mjs';
test('sound events wait for input, cover all regions, obey tab visibility and close cleanly',t=>{
 const handlers=new Map(),empty=()=>{},host={append:empty},element=()=>({append:empty,remove:empty,contains:()=>false,lastChild:host});
 const param={setTargetAtTime:empty,setValueAtTime(n){assert.ok(Number.isFinite(n))},exponentialRampToValueAtTime(n){assert.ok(n>0&&Number.isFinite(n))},linearRampToValueAtTime:empty};
 let starts=0,closed=false,step,filters=0;
 const node=()=>({frequency:param,gain:param,Q:{},connect:empty,disconnect:empty,start(){starts++},stop:empty});
 class Context{
  state='running';currentTime=1;sampleRate=8000;
  createBuffer(){return {getChannelData:()=>new Float32Array(40000)}}
  createOscillator=node;createBufferSource=node;createGain=node;
  createBiquadFilter(){filters++;return node()}
  close(){closed=true}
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
 const before=starts;assert.ok(before>50);document.hidden=true;audio.play('dice');step();assert.equal(starts,before);
 audio.dispose();assert.ok(closed);assert.equal(handlers.size,0)
});
