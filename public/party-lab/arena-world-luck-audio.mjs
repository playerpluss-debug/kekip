// Short original synthesized UI cues. No external assets or audio before a revealed result.
export function createLuckAudio({target=window,storage=null,Context=window.AudioContext||window.webkitAudioContext}={}){
 let ctx=null,output=null,disposed=false,enabled=true,last='',playing=new Set();
 try{storage??=window.localStorage;enabled=storage?.getItem('kekip-luck-sound')!=='off'}catch{}
 function stop(){for(const node of playing){try{node.stop()}catch{}}playing.clear()}
 function unlock(){if(disposed||!enabled||!Context)return;try{if(!ctx){
  const bus=globalThis.kekipolyAudioBus?.();
  ctx=bus?.context??new Context();output=bus?.output??null;
 }if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
 function tone(start,freq,end,duration,type='sine',volume=.045){
  const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,start);osc.frequency.exponentialRampToValueAtTime(end,start+duration);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*(output?1:(globalThis.kekipolyFx??1))),start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  osc.connect(gain);gain.connect(output??ctx.destination);playing.add(osc);osc.onended=()=>{playing.delete(osc);osc.disconnect();gain.disconnect()};osc.start(start);osc.stop(start+duration+.02);
 }
 function event(key,kind){if(key===last)return false;last=key;if(!enabled||disposed||ctx?.state!=='running'||globalThis.kekipolyFx===0||globalThis.document?.hidden)return false;
  const t=ctx.currentTime+.015;
  try{if(kind==='safe'||kind==='red'){tone(t,240,110,.09,'triangle',.025)}
   if(kind==='safe'){tone(t+.14,520,650,.14);tone(t+.27,660,880,.20);}
   else if(kind==='red'){tone(t+.14,260,145,.28,'triangle',.04);}
   else if(kind==='winner'){[523,659,784,1047].forEach((f,i)=>tone(t+i*.12,f,f,.24,'sine',.04));}
   else if(kind==='timeout'){tone(t,210,125,.28,'triangle',.035);}
   else if(kind==='winner'){for(const [i,f] of [523,659,784,1047].entries())tone(t+i*.13,f,f,.24,'sine',.04);}
   else return false;return true;
  }catch{return false}
 }
 function setEnabled(value){enabled=!!value;try{storage?.setItem('kekip-luck-sound',enabled?'on':'off')}catch{}if(enabled)unlock();else stop();}
 target.addEventListener('pointerdown',unlock,{passive:true});target.addEventListener('keydown',unlock);
 return {event,enabled:()=>enabled,setEnabled,stop,dispose(){disposed=true;stop();target.removeEventListener('pointerdown',unlock);target.removeEventListener('keydown',unlock);if(ctx&&!output&&ctx.state!=='closed')ctx.close().catch(()=>{});}};
}
