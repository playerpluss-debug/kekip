import {hallSamples} from './kekipoly-audio-engine.mjs?v=assets2';
export function createLuckAudio({target=window,storage=null,Context=window.AudioContext||window.webkitAudioContext}={}){
 let disposed=false,enabled=true,last='';
 try{storage??=window.localStorage;enabled=storage?.getItem('kekip-luck-sound')!=='off'}catch{}
 const samples=hallSamples('luck',Context);
 function stop(){samples.stop()}
 function unlock(){if(!disposed&&enabled)samples.unlock()}
 function play(kind,options){return enabled&&!disposed&&samples.play(kind,options)}
 function event(key,kind){if(key===last)return false;last=key;return play(kind)}
 function setEnabled(value){enabled=!!value;try{storage?.setItem('kekip-luck-sound',enabled?'on':'off')}catch{}if(enabled)unlock();else stop();}
 target.addEventListener('pointerdown',unlock,{passive:true});target.addEventListener('keydown',unlock);
 return {event,enabled:()=>enabled,setEnabled,stop,dispose(){disposed=true;stop();target.removeEventListener('pointerdown',unlock);target.removeEventListener('keydown',unlock);samples.dispose();}};
}
