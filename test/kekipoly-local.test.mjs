import test from 'node:test';
import assert from 'node:assert/strict';
import {localSeat} from '../public/party-lab/kp-local-seat.mjs';
import {activeGames} from '../public/party-lab/kekipoly-active-games.mjs';
import {actionLabel,primaryAction} from '../public/party-lab/kp-controls.mjs';
import {festival,actions} from '../public/party-lab/festival-index.mjs';
import {qualityPixelCap} from '../public/party-lab/crown-frame-budget.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
for(const kind of activeGames)test('second seat controls · '+kind,()=>{
 let now=0;
 const opts={slots:[0,1],now:()=>now,id:kind};
 if(kind==='luck')opts.random=()=>0; // Seat 1 opens so an idle seat 0 cannot time out first.
 const game=festival.includes(kind)?require('../public/party-lab/festival.js').create(kind,opts):
  require('../arena-world-'+kind+'.js')['create'+kind[0].toUpperCase()+kind.slice(1)+'Game'](opts);
 const surface=new EventTarget(),abort=new AbortController();
 const responses=[];
 const input=new Proxy(game,{get(obj,key){
  if(!['input','choose','move'].includes(key))return obj[key];
  return (slot,r)=>{assert.equal(slot,1);const response=obj[key](slot,r);responses.push(response);return response};
 }});
 const tick=localSeat(kind,input,abort.signal,surface);
 function send(code,type='keydown'){surface.dispatchEvent(Object.assign(new Event(type),{code}))}
 send('KeyI');
 for(now=0;now<90000&&!responses.length;now+=100){
  game.tick();
  const code=kind==='color'?'Numpad4':'KeyN';
  send(code);tick(now);send(code,'keyup');
 }
 assert(responses.some(r=>r.ok),JSON.stringify(responses));
 if(festival.includes(kind)){
  assert(primaryAction(kind)<actions(kind).length);
  assert.equal(actionLabel(kind,primaryAction(kind)),'Sol tık');
 }
 abort.abort();
});
test('4K automatic resolution respects the pixel budget and manual override',()=>{
 assert(qualityPixelCap(3840,2160,2)**2*3840*2160<=8500001);
 assert.equal(qualityPixelCap(3840,2160,2,{quality:'high'}),2);
});
