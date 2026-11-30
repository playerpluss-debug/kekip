'use strict';
(()=>{
 const $=id=>document.getElementById(id),dialog=$('adDialog'),open=$('adOpen'),cards=$('adCards'),status=$('adStatus'),clock=$('adClock'),reward=$('adReward'),refresh=$('adRefresh');
 if(!dialog||!open)return;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 let data=null,revision=0,timer=null,busy=false,clockAnchor=null,lastReset=0;
 async function api(action,body={}){
  const response=await fetch('/api/account/'+action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(response.status===401||response.status===403?'Hesabına giriş yap.':result.error||'İşlem tamamlanamadı. Tekrar dene.');
  return result;
 }
 function render(){
  cards.replaceChildren(...data.missions.map((m,i)=>{
   const card=el('article',undefined,'ad-card');card.dataset.level=String(i);card.dataset.claimed=String(m.claimed);
   card.append(el('span',m.difficulty.toLocaleUpperCase('tr-TR'),'ad-level'),el('h3',m.title),el('p',m.description));
   const progress=el('div',undefined,'ad-progress'),bar=el('progress');bar.max=m.target;bar.value=m.current;bar.setAttribute('aria-label',m.title+' ilerleme');progress.append(bar,el('span',m.current+'/'+m.target));card.append(progress);
   const bottom=el('div',undefined,'ad-bottom'),prizes=el('div',undefined,'ad-prizes');prizes.append(el('span','+'+m.coins+' KC','ad-kc'),el('span','+'+m.xp+' XP','ad-xp'));
   const button=el('button',m.claimed?'Ödül alındı ✓':m.complete?'Ödülü al':'Tamamlanmadı','as-button ad-claim');button.type='button';button.disabled=busy||m.claimed||!m.complete;button.onclick=()=>claim(m);
   bottom.append(prizes,button);card.append(bottom);return card;
  }));
 }
 function tick(){
  if(!data){clock.textContent='—';return;}
  const now=clockAnchor?clockAnchor.serverAt+performance.now()-clockAnchor.localAt:Date.now();
  const left=Math.max(0,Math.ceil((new Date(data.endsAt).getTime()-now)/1000));
  clock.textContent=[Math.floor(left/3600),Math.floor(left/60)%60,left%60].map(n=>String(n).padStart(2,'0')).join(':');
  if(left===0&&!busy&&dialog.open&&performance.now()-lastReset>=1500){lastReset=performance.now();data=null;load();}
 }
 async function load(){
  if(busy)return;
  const rev=++revision;busy=true;refresh.disabled=true;status.textContent='Görevler yükleniyor…';cards.replaceChildren();data=null;clock.textContent='—';
  try{const result=await api('arena-daily');if(rev!==revision||!dialog.open)return;data=result;const serverAt=Date.parse(result.serverTime);clockAnchor=Number.isFinite(serverAt)?{serverAt,localAt:performance.now()}:null;status.textContent='';}
  catch(e){if(rev===revision&&dialog.open)status.textContent=e.message;}
  finally{if(rev===revision){busy=false;refresh.disabled=false;if(data&&dialog.open){render();tick();}}}
 }
 async function claim(m){
  if(busy||!data||!m.complete||m.claimed)return;
  const rev=revision,body={id:m.id,periodStart:data.periodStart,username:data.username};busy=true;refresh.disabled=true;render();status.textContent='Ödül alınıyor…';reward.hidden=true;
  try{
   const result=await api('arena-daily-claim',body);if(rev!==revision||!dialog.open)return;
   m.claimed=true;reward.textContent='+'+result.coins+' KC  ·  +'+result.xp+' XP kazanıldı!';reward.hidden=false;status.textContent='';
  }catch(e){if(rev===revision&&dialog.open)status.textContent=e.message+' Görevleri yenileyebilirsin.';}
  finally{if(rev===revision){busy=false;refresh.disabled=false;if(data&&dialog.open)render();}}
 }
 open.onclick=()=>{if(dialog.open)return;reward.hidden=true;dialog.showModal();lastReset=-Infinity;load();timer=setInterval(tick,1000);};
 $('adClose').onclick=()=>dialog.close();
 refresh.onclick=()=>load();
 dialog.addEventListener('close',()=>{revision++;busy=false;data=null;clockAnchor=null;clearInterval(timer);timer=null;open.focus();});
 const room=$('arenaRoom');new MutationObserver(()=>{if(!room.hidden&&dialog.open)dialog.close();}).observe(room,{attributes:true,attributeFilter:['hidden']});
})();
