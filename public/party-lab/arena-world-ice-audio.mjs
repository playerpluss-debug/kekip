import {hallSamples} from './kekipoly-audio-engine.mjs?v=assets2';
export function createIceAudio({target=window,Context=window.AudioContext||window.webkitAudioContext,storage=null}={}){
 let enabled=true,disposed=false,id=null,phase=null,stage=null,count=null,radius=0,players=new Map();
 try{storage??=window.localStorage;enabled=storage?.getItem('kekip-ice-sound')!=='off'}catch{}
 const samples=hallSamples('ice',Context);
 function stop(){samples.stop()}
 function unlock(){if(!disposed&&enabled)samples.unlock()}
 function play(kind,options){return enabled&&!disposed&&samples.play(kind,options)}
 function reset(){id=null;phase=null;stage=null;count=null;radius=0;players.clear();stop();}
 function update(r,you){if(!r){reset();return}const n=Math.max(0,Math.ceil((r.startsAt-r.serverTime)/1000));
  if(id!==r.id){reset();id=r.id;phase=r.phase;stage=r.stage;count=n;radius=r.radius;for(const p of r.players)players.set(p.slot,{status:p.status,grounded:p.grounded,pushAt:p.pushAt,snowAt:p.snowAt,contactAt:p.contactAt,kills:p.kills});if(r.phase==='countdown'&&n>=2)play('count',{rate:4.05/n});return;}
  if(r.phase==='countdown'&&n!==count&&n>0&&count===null)play('count',{rate:4.05/n});
  if(phase==='countdown'&&r.phase==='play'){stop();play('start')}
  if(stage!=='shrink'&&r.stage==='shrink'&&r.phase==='play')play('final');
  if(radius-r.radius>=.65&&r.phase==='play'){play('crack');radius=r.radius;}
  for(const p of r.players){const old=players.get(p.slot);if(old&&p.snowAt!=null&&p.snowAt!==old.snowAt&&(p.slot===you||p.pushTarget===you))play('hit');if(old&&p.pushAt!==null&&p.pushAt!==old.pushAt&&(p.slot===you||p.pushTarget===you))play(p.clashAt===p.pushAt?'clash':p.pushTarget!==null?'hit':'push');if(p.slot===you&&old&&p.contactAt!=null&&p.contactAt!==old.contactAt&&p.clashAt!==p.contactAt)play('hit');if(p.slot===you&&old&&p.kills>old.kills)play('kill');if(p.slot===you&&old){if(old.status==='active'&&p.status==='eliminated')play('fall');else if(!old.grounded&&p.grounded&&p.status==='active')play('land');}players.set(p.slot,{status:p.status,grounded:p.grounded,pushAt:p.pushAt,snowAt:p.snowAt,contactAt:p.contactAt,kills:p.kills})}
  if(phase!=='results'&&r.phase==='results')play(r.ranking?.[0]?.slot===you?'winner':'results');
  phase=r.phase;stage=r.stage;count=n;
 }
 function setEnabled(v){enabled=!!v;try{storage?.setItem('kekip-ice-sound',enabled?'on':'off')}catch{}if(enabled)unlock();else stop();}
 target.addEventListener('pointerdown',unlock,{passive:true});target.addEventListener('keydown',unlock);
 return {update,reset,enabled:()=>enabled,setEnabled,dispose(){disposed=true;reset();target.removeEventListener('pointerdown',unlock);target.removeEventListener('keydown',unlock);samples.dispose()}};
}
