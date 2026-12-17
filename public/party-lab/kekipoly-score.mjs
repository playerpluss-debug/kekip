// Original event motifs. Frequencies, duration, envelope and timbre are independent of play logic.
const cues={
 impactBlast:[[110,73,49],.075,'triangle'],impactPulse:[[165,123,82],.07,'triangle'],
 impactKick:[[220,110],.065,'triangle'],impactTrap:[[147,98],.07,'triangle'],impactFrost:[[1568,1046,784],.065,'sine'],
 deflect:[[932,1397,1865],.075,'sine'],recover:[[330,494,660],.15,'triangle'],
 shatter:[[1568,1046,659,392],.065,'triangle'],
 ricochet:[[392,587,784],.085,'triangle'],
 item16:[[147,294,587,1175],.10,'triangle'],item17:[[659,988,1319,1976],.17],
 item10:[[784,1319,1760],.082,'triangle'],item11:[[196,147,98],.12],
 item12:[[440,554,659,880],.19],item13:[[1480,988,494],.105,'triangle'],
 item14:[[165,110,82,55],.14,'triangle'],item15:[[1046,784,523,784,1046],.11],
 contract:[[523,659,784,1046],.18,'triangle'],
 passage:[[330,494,659,988],.24,'sine'],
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
 [520,.55,4.8,.12],[1850,.7,4.4,.048],[1150,1.35,4.8,.058],
 [460,.55,4.6,.043],[145,.8,4.8,.13],[650,1.7,4.8,.042]
];
// Quiet, non-rhythmic synthesized room tone. No streamed samples.
const hallBeds=[
 [420,.45,4.4,.021],[680,.5,4.4,.018],[510,.5,4.6,.020],null,
 [260,.7,4.8,.031],[940,1.1,4.8,.035],[180,.65,4.6,.036],[1450,.75,4.8,.030]
];
export function arenaSoundscape(kind,region){
 return kind===0||kind===9?soundscapes[region]??soundscapes[3]:hallBeds[kind-1]??null;
}
// Original four-bar arrangements: harmony, soft sustained voices, moving bass,
// syncopated plucked melody and occasional low percussion. No downloaded samples.
const major=[[0,4,7],[5,9,12],[9,12,16],[7,11,14]];
const minor=[[0,3,7],[8,12,15],[3,7,10],[7,10,14]];
const dorian=[[0,3,7],[5,9,12],[10,14,17],[7,10,14]];
const modal=[[0,5,7],[3,7,10],[5,10,12],[7,12,14]];
const profile=(base,chords,melody,pace,timbre='sine')=>({base,chords,melody,pace,timbre});
const regions=[
 profile(130.81,major,[0,2,1,2,-1,1,2,1],.95,'triangle'),
 profile(146.83,dorian,[0,-1,2,1,2,-1,0,1],.82),
 profile(164.81,modal,[2,-1,1,-1,0,2,-1,1],.71),
 profile(130.81,major,[0,-1,1,2,-1,1,2,-1],.91),
 profile(110,minor,[0,-1,0,2,1,-1,2,1],.78,'triangle'),
 profile(146.83,modal,[0,2,-1,1,-1,2,1,-1],.74)
];
const halls=[
 profile(164.81,minor,[0,1,2,-1,1,0,2,1],1.20,'triangle'),
 profile(196,major,[0,-1,2,1,2,1,-1,0],1.10),
 profile(130.81,dorian,[0,1,-1,2,1,-1,2,-1],.86),
 profile(146.83,major,[0,-1,1,-1,2,-1,1,-1],1.08),
 profile(174.61,minor,[0,2,-1,1,2,-1,1,0],1.08,'triangle'),
 profile(130.81,modal,[0,-1,2,1,-1,2,-1,1],.83),
 profile(146.83,dorian,[0,2,1,-1,0,2,1,-1],1.15,'triangle'),
 profile(196,major,[0,1,2,-1,2,1,-1,2],1.24),
 profile(110,minor,[0,2,1,2,0,-1,2,1],1.32,'triangle'),
 profile(130.81,major,[0,1,2,-1,2,1,0,2],.88)
];
const pitch=(base,semi)=>base*2**(semi/12);
export function arrangement(kind,region,beat){
 const p=(kind===0?regions[region]:halls[kind-1])||regions[3];
 const t=((beat%32)+32)%32,step=t%8,bar=Math.floor(t/8),chord=p.chords[bar],notes=[];
 const add=(semi,len,type,delay,vol,role)=>notes.push({f:pitch(p.base,semi),len,type,delay,vol,role});
 // Bass and warm chord voicings span bars rather than repeating the same arpeggio.
 if(step===0){
  add(chord[0]-12,2.8,'sine',0,.048,'bass');
  chord.forEach((n,i)=>add(n,3.8,'sine',i*.035,.016,'pad'));
  add(chord[1]+12,3.5,'sine',.06,.009,'pad');
 }
 if(step===4)add(chord[2]-12,1.6,'sine',0,.035,'bass');
 const index=p.melody[(step+(bar===2?2:0))%8];
 if(index>=0){
  const n=chord[index]+12+(bar===3&&step===6?12:0),duration=(step%2===0?.65:.44)/p.pace;
  add(n,duration,p.timbre,0,.033,'melody');
  add(n+12,duration*.62,'sine',.085,.006,'overtone');
  if(step===2||step===6)add(n,duration*.75,'sine',.19,.007,'echo');
 }
 if((kind!==0&&kind!==10)||region===0||region===4){
  if(step===0||step===4)notes.push({f:step===0?72:95,end:43,len:.18,type:'sine',delay:0,vol:.027,role:'pulse'});
  if(step===2||step===6)add(chord[1]+12,.12,'triangle',.01,.008,'accent');
 }
 return notes;
}
export function score(host=document.querySelector('.tools')){
 let ctx,buses={},beat=0,kind=0,region=3,bed=null,master=null,limiter=null,quiet=false,paused=false;const voices=new Map();
 function stopVoices(bus){for(const [source,channel] of voices){if(bus&&bus!==channel)continue;try{source.stop()}catch{}voices.delete(source)}}
 let muted=false;const silent=()=>muted||quiet||paused||document.hidden;
 const values={music:0.18,air:.32,fx:.65},key='kekipoly.mix.1';
 try{const data=JSON.parse(localStorage.getItem(key));muted=data?.muted===true;for(const k in values)if(Number.isFinite(data?.[k]))values[k]=Math.max(0,Math.min(1,data[k]))}catch{}
 const ui=document.createElement('details');ui.className='kp-mix';ui.innerHTML='<summary aria-label="Ses ayarları"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" style="vertical-align:middle"><path fill="currentColor" d="M2 7H5L10 3V17L5 13H2Z"/><path stroke="currentColor" stroke-width="1.8" fill="none" d="M13 6Q17 10 13 14M16 3Q22 10 16 17"/></svg></summary><div></div>';
 const mute=document.createElement('button');
 mute.type='button';ui.lastChild.append(mute);
 function save(){sync();try{localStorage.setItem(key,JSON.stringify({...values,muted}))}catch{}}
 mute.onclick=()=>{muted=!muted;save()};
 const shared=()=>ctx&&buses.fx?{context:ctx,output:buses.fx}:null;
 globalThis.kekipolyAudioBus=shared;
 function sync(){
  const off=silent();if(off)stopVoices();else for(const k in values)if(values[k]===0)stopVoices(k);
  mute.textContent=muted?'Sesi aç':'Tümünü sessize al';
  mute.setAttribute?.('aria-pressed',String(muted));
  const waves=ui.querySelector?.('summary svg path:last-child');
  waves?.setAttribute('d',muted?'M13 7L19 13M13 13L19 7':'M13 6Q17 10 13 14M16 3Q22 10 16 17');
  for(const k in buses)buses[k].gain.setTargetAtTime(off?0:values[k],ctx.currentTime,.03);
  globalThis.kekipolyFx=off?0:values.fx;
 }
 for(const [k,label] of Object.entries({music:'Müzik',air:'Ortam',fx:'Efektler'})){
  const row=document.createElement('label'),slider=document.createElement('input');
  slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(values[k]*100);slider.setAttribute('aria-label',label);row.append(label,slider);ui.lastChild.append(row);
  slider.oninput=()=>{values[k]=slider.value/100;save()};
 }
 host.append(ui);sync();
 function unlock(e){
  if(!ui.contains(e.target))ui.open=false;
  try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.72;
    if(typeof ctx.createDynamicsCompressor==='function'){limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=18;limiter.ratio.value=7;limiter.attack.value=.004;limiter.release.value=.24;master.connect(limiter);limiter.connect(ctx.destination);}else master.connect(ctx.destination);
    for(const k in values){buses[k]=ctx.createGain();buses[k].gain.value=silent()?0:values[k];buses[k].connect(master)}sync()}
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{}
 }
 function tone(f,len,type,delay,bus,vol,end){
  if(!ctx||ctx.state!=='running'||silent()||!values[bus]||voices.size>=96)return;
  const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.1*len,.25));g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g);g.connect(buses[bus]);voices.set(o,bus);o.start(t);o.stop(t+len+.01);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};
 }
 function atmosphere(){
  if(!ctx||ctx.state!=='running'||silent()||!values.air||voices.size>=88)return;
  const profile=arenaSoundscape(kind,region);if(!profile)return;
  const [cut,q,len,peak]=profile;
  if(!bed){
   bed=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
   const data=bed.getChannelData(0);let smooth=0;
   for(let i=0;i<data.length;i++){const white=Math.random()*2-1;smooth=.91*smooth+.09*white;data[i]=smooth*2.1+white*.26;}
  }
  const t=ctx.currentTime,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
  src.buffer=bed;filter.type=kind===6||kind===8||(kind===0&&(region===2||region===5))?'bandpass':'lowpass';filter.Q.value=q;
  filter.frequency.setValueAtTime(cut*.72,t);filter.frequency.exponentialRampToValueAtTime(cut*1.22,t+len*.46);filter.frequency.exponentialRampToValueAtTime(cut*.74,t+len);
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(peak,t+len*.42);amp.gain.linearRampToValueAtTime(0,t+len);
  src.connect(filter);filter.connect(amp);amp.connect(buses.air);voices.set(src,'air');src.start(t);src.stop(t+len);
  src.onended=()=>{voices.delete(src);src.disconnect();filter.disconnect();amp.disconnect()};
  if(kind!==0&&kind!==9)return; // halls get only a soft room bed, never periodic chimes
  if(region===0){tone(174,.85,'sine',.7,'air',.016,135);tone(246,.45,'sine',2.4,'air',.011,195)}
  if(region===1){tone(1250,.19,'sine',1.2,'air',.012,1480);tone(1480,.16,'sine',1.43,'air',.009,1190);}
  if(region===2){tone(784,.75,'sine',.4,'air',.013,783);tone(1175,.5,'sine',1.6,'air',.009,1174)}
  if(region===3||region===5)tone(region===3?587:440,2.7,'sine',.7,'air',.026,region===3?588:438);
  if(region===4)for(const delay of [.4,1.18,2.62,2.8])tone(130,.28,'triangle',delay,'air',.028,56);
  // Distant bells, followed by a quieter reflected tone in the temple.
  if(region===3||region===5){
   const base=region===3?294:220;
   for(const ratio of [1,2.01,2.98]){
    tone(base*ratio,2.2,'sine',.1,'air',.014/ratio,base*ratio*.998);
    if(region===5)tone(base*ratio,1.65,'sine',.82,'air',.006/ratio,base*ratio*.997);
   }
  }
 }
 function play(id,scale=1){
  if(!Object.hasOwn(cues,id)||!Number.isFinite(scale)||scale<=0)return;
  if(id==='step'){
   const [pitch,decay]=[[196,.076],[116,.098],[970,.062],[315,.055],[86,.114],[231,.087]][region]??[148,.07];
   tone(pitch*scale,decay,'triangle',.012,'fx',.018,pitch*.53);
  }
  if(id==='item2'||id==='item10')tone(id==='item2'?1860:1200,.38,'sine',.312,'fx',.026,265);
  if(id==='item2')for(let i=0;i<3;i++)tone(1520+i*243,.13,'sine',.744+i*.035,'fx',.024,850+i*217);
  if(id==='crown'){
   for(const [i,f] of [196,294,392,494].entries())tone(f,1.35,'triangle',.06*i,'fx',.024,f);
  }
  // Follow the same release and contact beats as the board models.
  if(id==='item1')tone(105,.59,'triangle',.32,'fx',.048,1320);
  if(id==='item8'||id==='item11'){
   tone(560,.083,'triangle',.71,'fx',.046,132);
   tone(970,.092,'sine',.81,'fx',.034,485);
  }
  if(id==='item12')for(let i=0;i<3;i++)tone(280+i*87,.12,'sine',.32+i*.126,'fx',.05,730+i*110);
  if(id==='item16'){
   tone(130,.31,'triangle',.34,'fx',.06,990);
   tone(210,.26,'sine',.744,'fx',.105,41);
   tone(440,.23,'triangle',.93,'fx',.045,132);
  }
  if(['item10','item13','item14'].includes(id)){
   tone(174,.21,'triangle',.744,'fx',.09,48);
   tone(id==='item13'?1760:740,.12,'sine',.752,'fx',.035,196);
  }
  if(id==='gain'||id==='win')tone(392,.46,'sine',.14,'fx',.025,784);
  if(id==='crown')cues.spawn[0].forEach((n,i)=>tone(n,.27,'sine',1.2+i*.15,'fx',.045,n));
  const [notes,len,type='sine']=cues[id];
  notes.forEach((f,i)=>tone(f*scale,len,type,i*len*.55,'fx',id==='step'?.025:.075,f*scale*(['hit','step','click'].includes(id)?.43:1.002)));
 }
 const pulse=setInterval(()=>{
  if(!ctx||ctx.state!=='running'||silent())return;
  if(beat%8===0)atmosphere();
  // No steady musical beat in the reflex or hidden-duration challenge.
  if(kind!==1&&kind!==4)for(const n of arrangement(kind,region,beat))tone(n.f,n.len,n.type,n.delay,'music',n.vol,n.end??n.f);
  beat++;
 },500);
 function click(e){if(e.target.closest?.('button:not(:disabled)'))play('click')}
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);document.addEventListener('click',click);
 return {play,setQuiet(value){value=!!value;if(value!==quiet){quiet=value;sync();}},setPaused(value){value=!!value;if(value!==paused){paused=value;sync();}},setHall(value){const target=value?document.querySelector('.kp-chat-panel'):host;if(target&&ui.parentElement!==target){ui.open=false;target.append(ui);ui.classList.toggle('kp-mix-in-chat',target!==host);}},theme(i,area=3){const next=Number.isInteger(i)&&i>=0&&i<=halls.length?i:0,nextArea=Number.isInteger(area)&&soundscapes[area]?area:3;if(next!==kind||(next===0&&nextArea!==region)){stopVoices('music');stopVoices('air');beat=0;}kind=next;region=nextArea;},dispose(){clearInterval(pulse);stopVoices();
 document.removeEventListener('visibilitychange',sync);
 if(globalThis.kekipolyAudioBus===shared){delete globalThis.kekipolyAudioBus;delete globalThis.kekipolyFx}
 document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);document.removeEventListener('click',click);ctx?.close().catch(()=>{});ui.remove()}};
}
