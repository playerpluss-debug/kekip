import {hallSamples} from './kekipoly-audio-engine.mjs?v=assets2';
export function createBalanceAudio({target=window,Context=window.AudioContext||window.webkitAudioContext,storage=null}={}){
 let enabled=true,disposed=false,id=null,phase=null,stage=null,count=null,players=new Map();
 try{storage??=window.localStorage;enabled=storage?.getItem('kekip-balance-sound')!=='off'}catch{}
 const samples=hallSamples('balance',Context);
 function stop(){samples.stop()}
 function unlock(){if(!disposed&&enabled)samples.unlock()}
 function play(kind,options){return enabled&&!disposed&&samples.play(kind,options)}
 function reset(){id=null;phase=null;stage=null;count=null;players.clear();stop();}
 function update(r,you){if(!r){reset();return}const n=Math.max(0,Math.ceil((r.startsAt-r.serverTime)/1000));
  if(id!==r.id){reset();id=r.id;phase=r.phase;stage=r.stage;count=n;for(const p of r.players)players.set(p.slot,{status:p.status,grounded:p.grounded,waveAt:p.waveAt,staggerAt:p.staggerAt});if(r.phase==='countdown'&&n>=2)play('count',{rate:4.05/n});return;}
  if(r.phase==='countdown'&&n!==count&&n>0&&count===null)play('count',{rate:4.05/n});
  if(phase==='countdown'&&r.phase==='play'){stop();play('start')}
  if(stage!=='final'&&r.stage==='final'&&r.phase==='play')play('final');
  for(const p of r.players){const old=players.get(p.slot);if(p.slot===you&&old){if(old.status==='active'&&p.status==='eliminated')play('fall');else if(p.waveAt!==old.waveAt||p.staggerAt!==old.staggerAt)play('wave');else if(!old.grounded&&p.grounded&&p.status==='active')play('land');}players.set(p.slot,{status:p.status,grounded:p.grounded,waveAt:p.waveAt,staggerAt:p.staggerAt})}
  if(phase!=='results'&&r.phase==='results')play(r.ranking?.[0]?.slot===you?'winner':'results');
  phase=r.phase;stage=r.stage;count=n;
 }
 function setEnabled(v){enabled=!!v;try{storage?.setItem('kekip-balance-sound',enabled?'on':'off')}catch{}if(enabled)unlock();else stop();}
 target.addEventListener('pointerdown',unlock,{passive:true});target.addEventListener('keydown',unlock);
 return {update,reset,enabled:()=>enabled,setEnabled,dispose(){disposed=true;reset();target.removeEventListener('pointerdown',unlock);target.removeEventListener('keydown',unlock);samples.dispose()}};
}
