// Original synthesized cues, played only after a public state transition.
export function createGlassAudio({target=window,Context=window.AudioContext||window.webkitAudioContext,storage=null}={}){
 let ctx=null,output=null,enabled=true,disposed=false,gameId=null,tiles=new Map(),players=new Map(),phase=null,voices=new Set();
 try{storage??=window.localStorage;enabled=storage?.getItem('kekip-glass-sound')!=='off'}catch{}
 function stop(){for(const n of voices){try{n.stop()}catch{}}voices.clear();}
 function unlock(){if(disposed||!enabled||!Context)return;try{if(!ctx){
  const bus=globalThis.kekipolyAudioBus?.();
  ctx=bus?.context??new Context();output=bus?.output??null;
 }if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
 function envelope(source,start,length,volume){const gain=ctx.createGain();gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*(output?1:(globalThis.kekipolyFx??1))),start+.008);gain.gain.exponentialRampToValueAtTime(.0001,start+length);source.connect(gain);gain.connect(output??ctx.destination);voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect()};source.start(start);source.stop(start+length+.01)}
 function tone(start,f,end,length,volume=.035,type='sine'){const n=ctx.createOscillator();n.type=type;n.frequency.setValueAtTime(f,start);n.frequency.exponentialRampToValueAtTime(end,start+length);envelope(n,start,length,volume)}
 function noise(start){const len=.18,buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/data.length*4);const n=ctx.createBufferSource();n.buffer=buf;envelope(n,start,len,.055)}
 function play(kind){if(!enabled||disposed||ctx?.state!=='running'||globalThis.kekipolyFx===0||globalThis.document?.hidden)return false;const t=ctx.currentTime+.012;try{
  if(kind==='break'){noise(t);for(let i=0;i<3;i++)tone(t+i*.035,1900-i*420,500+i*130,.13,.018,'triangle')}
  else if(kind==='fall')tone(t,350,110,.27,.038,'triangle');
  else if(kind==='respawn'){tone(t,420,720,.16);tone(t+.10,660,960,.17)}
  else if(kind==='land')tone(t,280,210,.075,.022,'triangle');
  else if(kind==='finish'){[523,659,784,1047].forEach((f,i)=>tone(t+i*.10,f,f,.22,.035))}
  else return false;return true;
 }catch{return false}}
 function reset(){gameId=null;tiles.clear();players.clear();phase=null;stop()}
 function update(r,you){if(!r){reset();return}if(gameId!==r.id){reset();gameId=r.id;for(const b of r.tiles)tiles.set(b.row+':'+b.col,b.state);for(const p of r.players)players.set(p.slot,{status:p.status,grounded:p.grounded});phase=r.phase;return;}
  let broken=false;for(const b of r.tiles){const k=b.row+':'+b.col;if(tiles.get(k)!=='broken'&&b.state==='broken')broken=true;tiles.set(k,b.state)}if(broken)play('break');
  for(const p of r.players){const old=players.get(p.slot);if(p.slot===you&&old){if(old.status==='racing'&&p.status==='falling')play('fall');else if(old.status==='falling'&&p.status==='racing')play('respawn');else if(old.status==='racing'&&p.status==='finished')play('finish');else if(!old.grounded&&p.grounded&&p.status==='racing')play('land');}players.set(p.slot,{status:p.status,grounded:p.grounded});}
  phase=r.phase;
 }
 function setEnabled(v){enabled=!!v;try{storage?.setItem('kekip-glass-sound',enabled?'on':'off')}catch{}if(enabled)unlock();else stop();}
 target.addEventListener('pointerdown',unlock,{passive:true});target.addEventListener('keydown',unlock);
 return {update,reset,enabled:()=>enabled,setEnabled,dispose(){disposed=true;reset();target.removeEventListener('pointerdown',unlock);target.removeEventListener('keydown',unlock);if(ctx&&!output&&ctx.state!=='closed')ctx.close().catch(()=>{})}};
}
