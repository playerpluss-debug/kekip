import {createAssetMixer,sceneAudio,scenePreload} from './kekipoly-audio-engine.mjs?v=festival19';
export {sceneAudio} from './kekipoly-audio-engine.mjs?v=festival19';
export function score(host=document.querySelector('.tools')){
 let kind=-1,region=3,quiet=false,paused=false,muted=false;const silent=()=>muted||quiet||paused||document.hidden;
 const values={music:.18,air:.20,fx:.65},key='kekipoly.mix.1';
 try{const data=JSON.parse(localStorage.getItem(key));muted=data?.muted===true;for(const k in values)if(Number.isFinite(data?.[k]))values[k]=Math.max(0,Math.min(1,data[k]))}catch{}
 globalThis.kekipolyAssetMixer?.()?.dispose();
 const mixer=createAssetMixer({levels:{...values}});
 const ui=document.createElement('details');ui.className='kp-mix';ui.innerHTML='<summary aria-label="Ses ayarları"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" style="vertical-align:middle"><path fill="currentColor" d="M2 7H5L10 3V17L5 13H2Z"/><path stroke="currentColor" stroke-width="1.8" fill="none" d="M13 6Q17 10 13 14M16 3Q22 10 16 17"/></svg></summary><div></div>';
 const mute=document.createElement('button');
 mute.type='button';ui.lastChild.append(mute);
 function save(){sync();try{localStorage.setItem(key,JSON.stringify({...values,muted}))}catch{}}
 mute.onclick=()=>{muted=!muted;save()};
 const shared=()=>mixer;
 globalThis.kekipolyAssetMixer=shared;
 function sync(){
  const off=silent();mixer.setMuted(off);
  mute.textContent=muted?'Sesi aç':'Tümünü sessize al';
  mute.setAttribute?.('aria-pressed',String(muted));
  const waves=ui.querySelector?.('summary svg path:last-child');
  waves?.setAttribute('d',muted?'M13 7L19 13M13 13L19 7':'M13 6Q17 10 13 14M16 3Q22 10 16 17');
  for(const k in values)mixer.setLevel(k,values[k]);
  globalThis.kekipolyFx=off?0:values.fx;
 }
 for(const [k,label] of Object.entries({music:'Müzik',air:'Ortam',fx:'Efektler'})){
  const row=document.createElement('label'),slider=document.createElement('input');
  slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(values[k]*100);slider.setAttribute('aria-label',label);row.append(label,slider);ui.lastChild.append(row);
  slider.oninput=()=>{values[k]=slider.value/100;save()};
 }
 const credits=document.createElement("a");credits.href=new URL("./kekipoly-audio/credits.html",import.meta.url).href;credits.target="_blank";credits.rel="noopener";credits.textContent="Ses lisansları";ui.lastChild.append(credits);
 host.append(ui);sync();

 function unlock(e){if(!ui.contains(e.target))ui.open=false;if(mixer.unlock())mixer.preload(scenePreload(kind,region))}
 function play(id,scale=1){if(!Number.isFinite(scale)||scale<=0)return false;const event=id==='step'?'board:step:'+region:kind===2&&['go','ok','miss'].includes(id)?'color:'+id:'board:'+id;return mixer.play(event,{rate:id==='step'?scale:1,limit:id==='step'?.34:0,maxDelay:id==='step'?260:1200})}
 function click(e){if(!ui.contains(e.target)&&e.target.closest?.('button:not(:disabled)'))play('click')}
 const bellTimer=setInterval(()=>{const {bell}=sceneAudio(kind,region);if(bell)mixer.play(bell,{owner:'bell',channel:'air'})},25000);
 // The first authoritative theme selects the only background track.
 document.addEventListener('visibilitychange',sync);document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);document.addEventListener('click',click);
 return {play,setQuiet(value){if(quiet!==!!value){quiet=!!value;sync()}},setPaused(value){if(paused!==!!value){paused=!!value;sync()}},setHall(value){const target=value?document.querySelector('.kp-chat-panel'):host;if(target&&ui.parentElement!==target){ui.open=false;target.append(ui);ui.classList.toggle('kp-mix-in-chat',target!==host)}},theme(i,area=3){const k=Number.isInteger(i)&&i>=0&&i<=12?i:0,r=Number.isInteger(area)&&area>=0&&area<6?area:3;if(k!==kind||r!==region){mixer.stop();kind=k;region=r;mixer.scene(sceneAudio(kind,region));mixer.preload(scenePreload(kind,region))}},dispose(){clearInterval(bellTimer);document.removeEventListener('visibilitychange',sync);document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);document.removeEventListener('click',click);if(globalThis.kekipolyAssetMixer===shared){delete globalThis.kekipolyAssetMixer;delete globalThis.kekipolyFx}mixer.dispose();ui.remove()}};
}
