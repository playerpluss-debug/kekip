// Original short cues, gated by user gesture and authoritative state transitions.
export function createIceAudio({target=window,Context=window.AudioContext||window.webkitAudioContext,storage=null}={}){
 let ctx=null,output=null,enabled=true,disposed=false,id=null,phase=null,stage=null,count=null,radius=0,players=new Map(),voices=new Set();
 try{storage??=window.localStorage;enabled=storage?.getItem('kekip-ice-sound')!=='off'}catch{}
 function stop(){for(const n of voices){try{n.stop()}catch{}}voices.clear();}
 function unlock(){if(disposed||!enabled||!Context)return;try{if(!ctx){
  const bus=globalThis.kekipolyAudioBus?.();
  ctx=bus?.context??new Context();output=bus?.output??null;
 }if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
 function tone(t,f,end,length,volume=.035,type='sine'){const n=ctx.createOscillator(),g=ctx.createGain();n.type=type;n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(end,t+length);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0001,volume*(output?1:(globalThis.kekipolyFx??1))),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+length);n.connect(g);g.connect(output??ctx.destination);voices.add(n);n.onended=()=>{voices.delete(n);n.disconnect();g.disconnect()};n.start(t);n.stop(t+length+.01)}
 function play(kind){if(!enabled||disposed||ctx?.state!=='running'||globalThis.kekipolyFx===0||globalThis.document?.hidden)return;const t=ctx.currentTime+.012;try{
  if(kind==='count')tone(t,440,440,.10,.025,'triangle');
  else if(kind==='start'){tone(t,523,659,.14);tone(t+.12,784,880,.18)}
  else if(kind==='final'){tone(t,240,220,.16,.04,'triangle');tone(t+.21,280,240,.20,.045,'triangle')}
  else if(kind==='clash'){tone(t,310,80,.23,.052,'triangle');tone(t+.06,980,1490,.17,.028)}
  else if(kind==='push'){tone(t,240,110,.12,.037,'triangle')}
  else if(kind==='hit'){tone(t,145,70,.18,.055,'triangle');tone(t+.035,620,260,.08,.025)}
  else if(kind==='crack'){tone(t,980,320,.09,.023,'triangle');tone(t+.06,720,190,.13,.022,'triangle')}
  else if(kind==='kill'){tone(t,660,880,.13);tone(t+.10,990,1100,.16)}
  else if(kind==='fall')tone(t,390,95,.38,.035,'triangle');
  else if(kind==='land')tone(t,180,110,.09,.018,'triangle');
  else if(kind==='winner'){[523,659,784,1047].forEach((f,i)=>tone(t+i*.10,f,f,.22))}
  else if(kind==='results'){tone(t,440,330,.18,.025);tone(t+.16,330,262,.20,.025)}
 }catch{}}
 function reset(){id=null;phase=null;stage=null;count=null;radius=0;players.clear();stop();}
 function update(r,you){if(!r){reset();return}const n=Math.max(0,Math.ceil((r.startsAt-r.serverTime)/1000));
  if(id!==r.id){reset();id=r.id;phase=r.phase;stage=r.stage;count=n;radius=r.radius;for(const p of r.players)players.set(p.slot,{status:p.status,grounded:p.grounded,pushAt:p.pushAt,contactAt:p.contactAt,kills:p.kills});return;}
  if(r.phase==='countdown'&&n!==count&&n>0)play('count');
  if(phase==='countdown'&&r.phase==='play')play('start');
  if(stage!=='shrink'&&r.stage==='shrink'&&r.phase==='play')play('final');
  if(radius-r.radius>=.65&&r.phase==='play'){play('crack');radius=r.radius;}
  for(const p of r.players){const old=players.get(p.slot);if(old&&p.pushAt!==null&&p.pushAt!==old.pushAt&&(p.slot===you||p.pushTarget===you))play(p.clashAt===p.pushAt?'clash':p.pushTarget!==null?'hit':'push');if(p.slot===you&&old&&p.contactAt!=null&&p.contactAt!==old.contactAt&&p.clashAt!==p.contactAt)play('hit');if(p.slot===you&&old&&p.kills>old.kills)play('kill');if(p.slot===you&&old){if(old.status==='active'&&p.status==='eliminated')play('fall');else if(!old.grounded&&p.grounded&&p.status==='active')play('land');}players.set(p.slot,{status:p.status,grounded:p.grounded,pushAt:p.pushAt,contactAt:p.contactAt,kills:p.kills})}
  if(phase!=='results'&&r.phase==='results')play(r.ranking?.[0]?.slot===you?'winner':'results');
  phase=r.phase;stage=r.stage;count=n;
 }
 function setEnabled(v){enabled=!!v;try{storage?.setItem('kekip-ice-sound',enabled?'on':'off')}catch{}if(enabled)unlock();else stop();}
 target.addEventListener('pointerdown',unlock,{passive:true});target.addEventListener('keydown',unlock);
 return {update,reset,enabled:()=>enabled,setEnabled,dispose(){disposed=true;reset();target.removeEventListener('pointerdown',unlock);target.removeEventListener('keydown',unlock);if(ctx&&!output&&ctx.state!=='closed')ctx.close().catch(()=>{})}};
}
