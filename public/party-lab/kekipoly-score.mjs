// Original event motifs. Frequencies, duration, envelope and timbre are independent of play logic.
const cues={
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
export function score(){
 let ctx,buses={},beat=0,kind=0;
 const values={music:0.18,air:.32,fx:.65},key='kekipoly.mix.1';
 try{const data=JSON.parse(localStorage.getItem(key));for(const k in values)if(Number.isFinite(data?.[k]))values[k]=Math.max(0,Math.min(1,data[k]))}catch{}
 const ui=document.createElement('details');ui.className='kp-mix';ui.innerHTML='<summary aria-label="Ses ayarları">♫</summary><div></div>';
 function sync(){
  for(const k in buses)buses[k].gain.setTargetAtTime(values[k],ctx.currentTime,.03);
  globalThis.kekipolyFx=values.fx;
 }
 for(const [k,label] of Object.entries({music:'Müzik',air:'Ortam',fx:'Efektler'})){
  const row=document.createElement('label'),slider=document.createElement('input');
  slider.type='range';slider.max=100;slider.value=Math.round(values[k]*100);row.append(label,slider);ui.lastChild.append(row);
  slider.oninput=()=>{values[k]=slider.value/100;sync();try{localStorage.setItem(key,JSON.stringify(values))}catch{}};
 }
 document.querySelector('.tools').append(ui);sync();
 function unlock(e){
  if(!ui.contains(e.target))ui.open=false;
  try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();for(const k in values){buses[k]=ctx.createGain();buses[k].connect(ctx.destination)}sync()}
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{}
 }
 function tone(f,len,type,delay,bus,vol,end){
  if(!ctx||ctx.state!=='running'||document.hidden||!values[bus])return;
  const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.1*len,.25));g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g);g.connect(buses[bus]);o.start(t);o.stop(t+len+.01);o.onended=()=>{o.disconnect();g.disconnect()};
 }
 function play(id,scale=1){
  const [notes,len,type='sine']=cues[id];
  notes.forEach((f,i)=>tone(f*scale,len,type,i*len*.55,'fx',id==='step'?.025:.075,f*scale*(['hit','step','click'].includes(id)?.43:1.002)));
 }
 const pulse=setInterval(()=>{
  const base=[146.83,164.81,196,130.81,220,174.61,246.94,185,207.65,233.08][kind];
  if(beat%4===0)tone(base,5,'sine',0,'air',.04,base*1.004);
  if(beat%8!==7)tone(base*[2,3,4,3,2.5,3,1.5,2][beat%8],1.3,'sine',0,'music',.055,base*[2,3,4,3,2.5,3,1.5,2][beat%8]);
  beat++;
 },850);
 function click(e){if(e.target.closest?.('button:not(:disabled)'))play('click')}
 document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);document.addEventListener('click',click);
 return {play,theme(i){kind=i},dispose(){clearInterval(pulse);document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);document.removeEventListener('click',click);ctx?.close();ui.remove()}};
}
