import {hallSamples} from './kekipoly-audio-engine.mjs?v=assets2';
export function createGlassAudio({target=window,Context=window.AudioContext||window.webkitAudioContext,storage=null}={}){
 let enabled=true,disposed=false,gameId=null,tiles=new Map(),players=new Map(),phase=null;
 try{storage??=window.localStorage;enabled=storage?.getItem('kekip-glass-sound')!=='off'}catch{}
 const samples=hallSamples('glass',Context);
 function stop(){samples.stop()}
 function unlock(){if(!disposed&&enabled)samples.unlock()}
 function play(kind,options){return enabled&&!disposed&&samples.play(kind,options)}
 function reset(){gameId=null;tiles.clear();players.clear();phase=null;stop()}
 function update(r,you){if(!r){reset();return}if(gameId!==r.id){reset();gameId=r.id;for(const b of r.tiles)tiles.set(b.row+':'+b.col,b.state);for(const p of r.players)players.set(p.slot,{status:p.status,grounded:p.grounded});phase=r.phase;return;}
  let broken=false;for(const b of r.tiles){const k=b.row+':'+b.col;if(tiles.get(k)!=='broken'&&b.state==='broken')broken=true;tiles.set(k,b.state)}if(broken)play('break');
  for(const p of r.players){const old=players.get(p.slot);if(p.slot===you&&old){if(old.status==='racing'&&p.status==='falling')play('fall');else if(old.status==='falling'&&p.status==='racing')play('respawn');else if(old.status==='racing'&&p.status==='finished')play('finish');else if(!old.grounded&&p.grounded&&p.status==='racing')play('land');}players.set(p.slot,{status:p.status,grounded:p.grounded});}
  phase=r.phase;
 }
 function setEnabled(v){enabled=!!v;try{storage?.setItem('kekip-glass-sound',enabled?'on':'off')}catch{}if(enabled)unlock();else stop();}
 target.addEventListener('pointerdown',unlock,{passive:true});target.addEventListener('keydown',unlock);
 return {update,reset,enabled:()=>enabled,setEnabled,dispose(){disposed=true;reset();target.removeEventListener('pointerdown',unlock);target.removeEventListener('keydown',unlock);samples.dispose()}};
}
