/* Lazy, opt-in listening UI; no animation frame or motion-state integration. */
(function(root){
'use strict';
const trigger=document.getElementById('cityAudioToggle');if(!trigger)return;
let preview=null,loading=null,timer=null,restore=false,disposed=false;
const panel=document.createElement('dialog');panel.setAttribute('aria-label','Ses ayarları');panel.style.cssText='border:1px solid #8974b1;border-radius:18px;background:#251b36;color:#f6efff;padding:20px;width:min(360px,88vw);max-height:80dvh;overflow:auto;font:14px system-ui';
const heading=document.createElement('h2');heading.textContent='Ses ayarları';panel.append(heading);
const status=document.createElement('p');status.setAttribute('role','status');status.textContent='İsteğe bağlı test · Adım sesleri kapalı.';panel.append(status);
const controls=document.createElement('div');panel.append(controls);
function button(label){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='margin:4px;padding:10px 12px;background:#493461;border:1px solid #9476c2;border-radius:10px;color:white;cursor:pointer;font:inherit';panel.append(b);return b}
const start=button('Sesi etkinleştir'),mute=button('Sesi kapat'),close=button('Kapat');start.disabled=mute.disabled=true;
const credit=document.createElement('a');credit.href='city-audio-credits.html';credit.target='_blank';credit.rel='noopener noreferrer';credit.textContent='Ses kaynakları';credit.style.cssText='display:block;margin-top:12px;color:#d3bbff';panel.append(credit);document.body.append(panel);
const say=x=>{status.textContent=x};
const load=src=>new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.onload=resolve;el.onerror=()=>{el.remove();reject(Error('Ses modülü yüklenemedi'))};document.head.append(el)});
function sample(){if(disposed||document.hidden||!preview?.isEnabled())return;try{const state=root.CityAudioSnapshot?.();if(state)preview.refresh(state)}catch{}}
function clear(){if(timer!==null){clearInterval(timer);timer=null}}
function tick(){clear();sample();timer=setInterval(sample,250)}
function settings(){controls.replaceChildren();const values=preview.getSettings();for(const [key,name] of [['master','Ana ses'],['music','Müzik'],['ambience','Çevre'],['effects','Efekt'],['ui','Arayüz']]){const label=document.createElement('label');label.style.cssText='display:block;margin:12px 0';const value=document.createElement('span');value.textContent=' %'+Math.round(values[key]*100);const range=document.createElement('input');range.type='range';range.min=0;range.max=100;range.value=Math.round(values[key]*100);range.style.cssText='display:block;width:100%;accent-color:#b69af6';range.oninput=()=>{const n=Number(range.value);preview.setSettings({[key]:n/100});value.textContent=' %'+n};label.append(document.createTextNode(name),value,range);controls.append(label)}mute.disabled=false;mute.textContent=values.muted?'Sesi aç':'Sesi kapat'}
async function prepare(){if(preview||loading||disposed)return;start.disabled=true;say('Ses hazırlanıyor…');loading=(async()=>{if(!root.KEKIPCityAudio)await load('city-audio-engine.js?v=2');if(!root.KEKIPCityAudioRouting)await load('city-audio-routing.js?v=3');if(!root.KEKIPCityAudioPreviewConfig)await load('city-audio-config.js?v=3');if(disposed)return;preview=root.KEKIPCityAudioRouting.create(root.KEKIPCityAudioPreviewConfig,{onError:()=>say('Bir ses açılamadı. Oyun etkilenmedi.')});settings();start.disabled=!preview.hasAssets();say(preview.hasAssets()?'Hazır. Sesi etkinleştirip oyuna dönebilirsin.':'Önizleme kayıtları bulunamadı.')})().catch(()=>say('Ses yüklenemedi. Kapatıp yeniden açmayı dene.')).finally(()=>{loading=null});await loading}
trigger.onclick=()=>{try{root.CityAudioStopInput?.()}catch{}if(!panel.open)panel.showModal();void prepare()};close.onclick=()=>panel.close();
mute.onclick=()=>{if(!preview)return;const s=preview.setSettings({muted:!preview.getSettings().muted});mute.textContent=s.muted?'Sesi aç':'Sesi kapat'};
start.onclick=async()=>{if(!preview||disposed)return;start.disabled=true;try{if(preview.isEnabled()){clear();await preview.stop();start.textContent='Sesi etkinleştir';say('Ses durduruldu.')}else if(await preview.unlock()){tick();start.textContent='Sesi durdur';say('Ses etkin · Adımlar kapalı.')}else say('Ses başlatılamadı. Tekrar dene.')}catch{say('Ses başlatılamadı. Oyun etkilenmedi.')}finally{start.disabled=false}};
root.CityAudioEvent=(name,opt)=>{try{if(preview?.isEnabled())void preview.event(name,opt).catch(()=>{})}catch{}};
document.addEventListener('click',e=>{const b=e.target?.closest?.('button');if(e.isTrusted&&b&&b!==trigger&&!b.disabled&&!panel.contains(b))root.CityAudioEvent('ui.click',{cooldown:.15})});
document.addEventListener('visibilitychange',()=>{if(!preview||disposed)return;if(document.hidden){restore=preview.isEnabled();clear();if(restore)void preview.stop()}else if(restore){restore=false;void preview.resume().then(ok=>{if(ok&&!disposed)tick();start.textContent=ok?'Sesi durdur':'Sesi etkinleştir'}).catch(()=>{})}});
root.addEventListener('pagehide',e=>{clear();if(!e.persisted){disposed=true;void preview?.dispose()}});
})(window);
