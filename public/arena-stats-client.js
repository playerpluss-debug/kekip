'use strict';
(()=>{
 const $=id=>document.getElementById(id),dialog=$('asDialog'),open=$('asOpen'),close=$('asClose'),status=$('asStatus'),content=$('asContent');
 if(!dialog||!open)return;
 const el=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e;};
 const num=n=>Number.isFinite(n)?n.toLocaleString('tr-TR'):'—';
 const ms=n=>Number.isFinite(n)?num(n)+' ms':'—';
 const pct=n=>Number.isFinite(n)?'%'+num(n):'—';
 const tabs=history=>{$('asModes').hidden=history;$('asHistory').hidden=!history;$('asModesTab').setAttribute('aria-pressed',String(!history));$('asHistoryTab').setAttribute('aria-pressed',String(history));};
 $('asModesTab').onclick=()=>tabs(false);$('asHistoryTab').onclick=()=>tabs(true);
 function stat(label,value){const e=el('div',undefined,'as-stat');e.append(el('strong',value),el('span',label));return e;}
 function render(data){
  const games=data.games||[],attempts=games.reduce((n,g)=>n+g.attempts,0),correct=games.reduce((n,g)=>n+g.correct,0);
  const times=games.map(g=>g.bestMs).filter(Number.isFinite);
  $('asSummary').replaceChildren(stat('Tamamlanan maç',num(data.completed)),stat('Başarı oranı',pct(attempts?Math.round(correct/attempts*1000)/10:null)),stat('En hızlı doğru cevap',ms(times.length?Math.min(...times):null)),stat('En iyi kombo',num(games.find(g=>g.id==='target_hunt')?.bestCombo)));
  $('asModes').replaceChildren(...games.map(g=>{
   const card=el('article',undefined,'as-mode'),top=el('div',undefined,'as-mode-top');
   top.append(el('h3',g.title),el('strong',pct(g.accuracy)));card.append(top);
   const track=el('div',undefined,'as-track'),bar=el('i');track.setAttribute('aria-hidden','true');bar.style.width=Math.max(0,Math.min(100,g.accuracy||0))+'%';track.append(bar);card.append(track);
   const dl=el('dl',undefined,'as-details');
   const fields=[['Oynanan tur',num(g.rounds)],['Tur puan rekoru',num(g.bestPoints)],['Doğru / toplam',num(g.correct)+' / '+num(g.attempts)]];
   if(g.id==='timing')fields.push(['En iyi sapma',ms(g.bestErrorMs)]);
   else if(g.id==='target_hunt')fields.push(['En iyi kombo',num(g.bestCombo)]);
   else fields.push(['Ort. doğru cevap',ms(g.averageMs)],['En hızlı cevap',ms(g.bestMs)]);
   for(const [label,value] of fields){const box=el('div');box.append(el('dt',label),el('dd',value));dl.append(box);}card.append(dl);return card;
  }));
  const names=new Map(games.map(g=>[g.id,g.title]));
  $('asHistory').replaceChildren(...(data.history||[]).map(m=>{
   const row=el('article',undefined,'as-match'),left=el('div'),date=new Date(m.at),label=m.status==='forfeit'?'Yarım bırakıldı':m.win?'Galibiyet':m.status==='rewarded'||m.status==='finished'?'Tamamlandı':'Diğer';
   left.append(el('strong',label),el('div',Number.isNaN(date.valueOf())?'—':date.toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'}),'as-meta'),el('div',m.modes.map(id=>names.get(id)||id).join(' · '),'as-meta'));
   row.append(left,el('strong',num(m.score)+' puan','as-score'));return row;
  }));
  if(!data.history?.length)$('asHistory').append(el('p','Henüz maç kaydı yok.','as-note'));
  $('asScope').textContent='İstatistikler son '+num(data.scope.recordCount)+' maç kaydına dayanır (en fazla 500).'+(data.legacy?' '+num(data.legacy)+' eski kayıtta tur detayları bulunmuyor.':'')+(data.scope.truncated?' Daha eski maçlar bu özete dahil değildir.':'');
 }
 let controller=null;
 async function load(){
  controller?.abort();const request=new AbortController();controller=request;
  status.textContent='İstatistikler yükleniyor…';content.hidden=true;
  try{const response=await fetch('/api/account/arena-stats',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}',signal:request.signal});
   if(!response.ok)throw Error(response.status===401||response.status===403?'İstatistiklerini görmek için hesabına giriş yap.':'İstatistikler alınamadı. Tekrar açmayı dene.');
   const data=await response.json();if(request.signal.aborted)return;render(data);content.hidden=false;status.textContent='';
  }catch(e){if(!request.signal.aborted)status.textContent=e.message||'Bağlantı kurulamadı.';}
 }
 open.onclick=()=>{if(dialog.open)return;tabs(false);dialog.showModal();load();};
 close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{controller?.abort();open.focus();});
 const room=$('arenaRoom'),launch=open.parentElement;
 const sync=()=>{launch.hidden=!room.hidden;if(!room.hidden&&dialog.open)dialog.close();};
 new MutationObserver(sync).observe(room,{attributes:true,attributeFilter:['hidden']});sync();
})();
