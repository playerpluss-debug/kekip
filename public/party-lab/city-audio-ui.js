/* KEKIP City audio settings; sound-only bridge. */
(function(root){'use strict';
const b=document.getElementById('cityAudioToggle'),config=root.KEKIPCityAudioConfig;
if(!b||!config||!root.KEKIPCityAudioRouting)return;
const audio=root.KEKIPCityAudioRouting.create(config,{maxVoices:8});
let timer=null,live=false,dialog=null,starting=null,activated=false,stopping=Promise.resolve(),generation=0;
function sync(){if(!live||document.hidden)return;try{audio.refresh(root.CityAudioSnapshot?.());}catch{}}
async function start(){if(live)return true;if(!activated||document.hidden)return false;if(starting)return starting;const token=generation;starting=(async()=>{await stopping;if(token!==generation||document.hidden)return false;if(!await audio.unlock())return false;if(token!==generation||document.hidden){await audio.stop();return false}live=true;if(!timer)timer=root.setInterval(sync,100);sync();updateButton();return true})();try{return await starting}catch{return false}finally{starting=null}}
function updateButton(){b.textContent=audio.getSettings().muted?'Ses kapalı':'Ses';b.title='Ses ayarları';}
root.CityAudioEvent=(key,opt)=>{if(live&&!document.hidden)try{return Promise.resolve(audio.event(key,opt)).catch(()=>false)}catch{}return Promise.resolve(false)};
root.CityAudioMotion=(s)=>{if(live&&!document.hidden)try{audio.motion(s)}catch{}};
function trusted(e){if(e.isTrusted&&!document.hidden){activated=true;void start();}}
document.addEventListener('pointerdown',trusted,{passive:true});document.addEventListener('keydown',trusted);
function halt(){generation++;live=false;const pending=starting;stopping=Promise.allSettled([stopping,pending]).then(()=>audio.stop()).catch(()=>{});return stopping}
document.addEventListener('visibilitychange',()=>{if(document.hidden)void halt();else if(activated)void start();});
root.addEventListener('pagehide',e=>{live=false;if(timer){root.clearInterval(timer);timer=null;}if(e.persisted)void halt();else void halt().then(()=>audio.dispose()).catch(()=>{});});
root.addEventListener('pageshow',e=>{if(e.persisted&&activated&&!document.hidden)void start()});
b.onclick=async()=>{try{root.CityAudioStopInput?.()}catch{}if(dialog?.open)return;activated=true;await start();if(dialog?.open)return;
const d=document.createElement('dialog');dialog=d;d.style.cssText='background:#251b36;color:#f6efff;border:1px solid #8974b1;border-radius:16px;padding:20px;width:min(360px,88vw);box-sizing:border-box;';
const h=document.createElement('h2');h.textContent='Ses ayarları';d.append(h);
const keys={master:'Genel ses',music:'Müzik',ambience:'Ortam',effects:'Efektler',ui:'Arayüz'};
for(const [key,label] of Object.entries(keys)){const row=document.createElement('label');row.style.cssText='display:grid;grid-template-columns:1fr 48px;gap:8px;margin:12px 0';const title=document.createElement('span');title.textContent=label;const value=document.createElement('span');value.textContent=Math.round(audio.getSettings()[key]*100)+'%';const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.value=Math.round(audio.getSettings()[key]*100);slider.style.gridColumn='1 / -1';slider.setAttribute('aria-label',label);slider.addEventListener('input',()=>{audio.setSettings({[key]:Number(slider.value)/100});value.textContent=slider.value+'%'});row.append(title,value,slider);d.append(row)}
const mute=document.createElement('button');mute.type='button';const labelMute=()=>mute.textContent=audio.getSettings().muted?'Sesi aç':'Sessize al';labelMute();mute.onclick=()=>{audio.setSettings({muted:!audio.getSettings().muted});labelMute();updateButton();if(!audio.getSettings().muted)void start();};
const close=document.createElement('button');close.type='button';close.textContent='Kapat';close.style.marginLeft='12px';close.onclick=()=>d.close();d.append(mute,close);d.addEventListener('close',()=>{dialog=null;d.remove()},{once:true});document.body.append(d);d.showModal();};
updateButton();
})(window);
