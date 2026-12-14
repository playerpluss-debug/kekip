// Original event motifs. Frequencies, duration, envelope and timbre are independent of play logic.
const cues={
 trap:[[165,110,82],.16,'triangle'],spawn:[[659,988,1319],.21],
 crown:[[392,494,587,784,988,1175],.29,'triangle'],chaos:[[147,220,294,349,440,587],.19,'triangle'],
 duel:[[294,220,294,440],.11,'triangle'],
 item0:[[392,587,392,784],.08,'triangle'],item1:[[220,392,660,988],.09],
 item2:[[1175,1568,1319],.19],item3:[[440,880,440],.15,'triangle'],
 item4:[[392,494,587],.24],item5:[[698,523,392,330],.09,'triangle'],
 item6:[[784,988,1175,1568],.17],item7:[[392,523,659],.1,'triangle'],
 item8:[[147,196,110],.1,'triangle'],item9:[[523,622,784,1047],.13],
 welcome:[[294,440,587,740],.29,'sine'],enter:[[440,660],.14],turn:[[392,494,784],.2],next:[[392,494],.12],
 dice:[[240,360,270],.07,'triangle'],hit:[[105],.09,'triangle'],reveal:[[587,880],.22],
 step:[[140],.06,'triangle'],buy:[[523,659,784],.18],rent:[[392,294],.21],gain:[[784,988],.14],
 upgrade:[[392,587,740,988],.2],click:[[515],.06],note:[[740],.12],count:[[330],.1],
 go:[[330,660],.23,'triangle'],out:[[370,247,185],.2],win:[[440,554,659,880],.26],
 lose:[[440,370,294],.27],ok:[[660,880],.11],miss:[[185,138],.12],finish:[[392,523,784],.2]
};
// Filter cutoff, resonance, fade length and peak gain.
export const soundscapes=[
 [680,.45,3.6,.105],[1600,.9,2.9,.034],[970,2.1,4.2,.044],
 [380,.6,3.8,.037],[190,1.1,3.1,.15],[550,3.6,4.1,.032]
];
export function score(host=document.querySelector('.tools')){
 let ctx,buses={},beat=0,kind=0,region=3,bed=null;const voices=new Set();
 function stopVoices(){for(const source of voices){try{source.stop()}catch{}}voices.clear();}
 let muted=false;
 const values={music:0.18,air:.32,fx:.65},key='kekipoly.mix.1';
 try{const data=JSON.parse(localStorage.getItem(key));muted=data?.muted===true;for(const k in values)if(Number.isFinite(data?.[k]))values[k]=Math.max(0,Math.min(1,data[k]))}catch{}
 const ui=document.createElement('details');ui.className='kp-mix';ui.innerHTML='<summary aria-label="Ses ayarları">♫</summary><div></div>';
 const mute=document.createElement('button');
 mute.type='button';ui.lastChild.append(mute);
 function save(){sync();try{localStorage.setItem(key,JSON.stringify({...values,muted}))}catch{}}
 mute.onclick=()=>{muted=!muted;save()};
 const shared=()=>ctx&&buses.fx?{context:ctx,output:buses.fx}:null;
 globalThis.kekipolyAudioBus=shared;
 function sync(){
  const silent=muted||document.hidden;if(silent)stopVoices();
  mute.textContent=muted?'Sesi aç':'Tümünü sessize al';
  mute.setAttribute?.('aria-pressed',String(muted));
  ui.firstChild&&(ui.firstChild.textContent=muted?'♩ ×':'♫');
  for(const k in buses)buses[k].gain.setTargetAtTime(silent?0:values[k],ctx.currentTime,.03);
  globalThis.kekipolyFx=silent?0:values.fx;
 }
 for(const [k,label] of Object.entries({music:'Müzik',air:'Ortam',fx:'Efektler'})){
  const row=document.createElement('label'),slider=document.createElement('input');
  slider.type='range';slider.max=100;slider.value=Math.round(values[k]*100);row.append(label,slider);ui.lastChild.append(row);
  slider.oninput=()=>{values[k]=slider.value/100;save()};
 }
 host.append(ui);sync();
 function unlock(e){
  if(!ui.contains(e.target))ui.open=false;
  try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();for(const k in values){buses[k]=ctx.createGain();buses[k].gain.value=muted||document.hidden?0:values[k];buses[k].connect(ctx.destination)}sync()}
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{}
 }
 function tone(f,len,type,delay,bus,vol,end){
  if(!ctx||ctx.state!=='running'||muted||document.hidden||!values[bus])return;
  const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.1*len,.25));g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g);g.connect(buses[bus]);voices.add(o);o.start(t);o.stop(t+len+.01);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};
 }
 function atmosphere(){
  if(!ctx||ctx.state!=='running'||muted||document.hidden||!values.air)return;
  const [cut,q,len,peak]=soundscapes[region]||soundscapes[3];
  if(!bed){
   bed=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
   const data=bed.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  const t=ctx.currentTime,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
  src.buffer=bed;filter.type='lowpass';filter.Q.value=q;
  filter.frequency.setValueAtTime(cut*.6,t);filter.frequency.exponentialRampToValueAtTime(cut*1.6,t+len*.45);filter.frequency.exponentialRampToValueAtTime(cut*.55,t+len);
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(peak,t+len*.42);amp.gain.linearRampToValueAtTime(0,t+len);
  src.connect(filter);filter.connect(amp);amp.connect(buses.air);voices.add(src);src.start(t);src.stop(t+len);
  src.onended=()=>{voices.delete(src);src.disconnect();filter.disconnect();amp.disconnect()};
  if(region===1)tone(1250,.24,'sine',1.2,'air',.024,1700);
  if(region===3||region===5)tone(region===3?587:440,2.7,'sine',.7,'air',.026,region===3?588:438);
  if(region===4)tone(130,.28,'triangle',.4,'air',.038,56);
 }
 function play(id,scale=1){
  if(!Object.hasOwn(cues,id)||!Number.isFinite(scale)||scale<=0)return;
  if(id==='crown')cues.spawn[0].forEach((n,i)=>tone(n,.27,'sine',1.2+i*.15,'fx',.045,n));
  const [notes,len,type='sine']=cues[id];
  notes.forEach((f,i)=>tone(f*scale,len,type,i*len*.55,'fx',id==='step'?.025:.075,f*scale*(['hit','step','click'].includes(id)?.43:1.002)));
 }
 const pulse=setInterval(()=>{
  if(!ctx||ctx.state!=='running'||muted||document.hidden)return;
  const base=[146.83,164.81,196,130.81,220,174.61,246.94,185,207.65,233.08,293.66][kind];
  if(beat%4===0&&(kind===0||kind===9))atmosphere();
  if(beat%4===0)tone(base,5,'sine',0,'air',.04,base*1.004);
  if(beat%8!==7)tone(base*[2,3,4,3,2.5,3,1.5,2][beat%8],1.3,'sine',0,'music',.055,base*[2,3,4,3,2.5,3,1.5,2][beat%8]);
  beat++;
 },850);
 function click(e){if(e.target.closest?.('button:not(:disabled)'))play('click')}
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);document.addEventListener('click',click);
 return {play,theme(i,area=3){kind=i;region=area},dispose(){clearInterval(pulse);stopVoices();
 document.removeEventListener('visibilitychange',sync);
 if(globalThis.kekipolyAudioBus===shared){delete globalThis.kekipolyAudioBus;delete globalThis.kekipolyFx}
 document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);document.removeEventListener('click',click);ctx?.close();ui.remove()}};
}
