'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaPractice706=api;})(globalThis,()=>{
const modes=Object.freeze([['reflex','Refleks Testi'],['color','Renk Farkı'],['length','Hedef Boyu'],['cups','Bardak Altında'],['timing','Tam Zamanında'],['number_memory','Sayı Hafızası'],['color_conflict','Renk Çatışması'],['change_detect','Değişen Şeyi Bul'],['target_hunt','Hedef Avı']].map(([id,title])=>Object.freeze({id,title})));
const colors=['#e45b78','#57c994','#699df0','#e7c354','#ad79ea','#ec975c'],names=['Kırmızı','Yeşil','Mavi','Sarı','Mor','Turuncu'];
const pick=(n,r)=>Math.min(n-1,Math.floor(Math.max(0,Math.min(.999999999,r()))*n));
function eligible(map,joined,me,objects){return map?.id==='arena_championship'&&!!joined&&!!me&&['console','arena_console_b'].includes(me.holding)&&objects.some(o=>o.id===me.holding&&o.kind==='console'&&o.owner===me.id);}
function create(id,now,r=Math.random){if(!modes.some(m=>m.id===id)||!Number.isFinite(now))throw Error('Geçersiz antrenman');const q={id,started:now,phase:'answer',ready:now,end:now+10000};switch(id){
case 'reflex':q.phase='preview';q.ready=now+1200+pick(2300,r);q.end=q.ready+3000;break;
case 'color':{q.correct=pick(9,r);const h=pick(360,r);q.options=Array.from({length:9},(_,i)=>'hsl('+h+' 60% '+(i===q.correct?53:45)+'%)');break;}
case 'length':{q.correct=pick(4,r);q.target=35+pick(41,r);q.options=Array.from({length:4},(_,i)=>i===q.correct?q.target:q.target+(i-q.correct)*8);q.phase='preview';q.ready=now+1800;q.end=q.ready+8000;break;}
case 'cups':{let slot=pick(5,r);q.initial=slot;q.swaps=[];for(let i=0;i<4;i++){const a=slot,b=(a+1+pick(4,r))%5;q.swaps.push([a,b]);slot=b;}q.correct=slot;q.phase='preview';q.ready=now+4200;q.end=q.ready+8000;break;}
case 'timing':q.target=2000+pick(4001,r);q.phase='preview';q.ready=now+1500;q.end=q.ready+10000;break;
case 'number_memory':q.correct=Array.from({length:7},()=>pick(10,r)).join('');q.phase='preview';q.ready=now+3000;q.end=q.ready+10000;break;
case 'color_conflict':q.correct=pick(6,r);q.word=(q.correct+1+pick(5,r))%6;q.options=names.slice();break;
case 'change_detect':q.before=Array.from({length:6},()=>pick(6,r));q.correct=pick(6,r);q.after=q.before.slice();q.after[q.correct]=(q.after[q.correct]+1+pick(5,r))%6;q.phase='preview';q.ready=now+3000;q.end=q.ready+8000;break;
case 'target_hunt':q.correct=pick(9,r);q.hits=0;q.misses=0;q.end=now+15000;break;}return q;}
function phase(q,t){return q.done?'done':t>=q.end?'expired':t<q.ready?'preview':'answer';}
function answer(q,value,t,r=Math.random){if(q.done)return null;const p=phase(q,t);if(p==='expired'){q.done=true;return 'Süre doldu.';}if(p==='preview'){if(q.id!=='reflex')return null;q.done=true;return 'Erken bastın.';}if(q.id==='target_hunt'){if(!Number.isInteger(value)||value<0||value>8)return null;if(value===q.correct)q.hits++;else q.misses++;q.correct=(q.correct+1+pick(8,r))%9;return null;}q.done=true;if(q.id==='reflex')return Math.round(t-q.ready)+' ms tepki süresi';if(q.id==='timing')return Math.round(Math.abs(t-q.ready-q.target))+' ms zamanlama farkı';return value===q.correct?'Doğru!':'Yanlış. Doğru cevap: '+(q.id==='number_memory'?q.correct:q.id==='color_conflict'?names[q.correct]:q.correct+1);}
function createUI(document,clock=()=>performance.now(),random=Math.random){const $=id=>document.getElementById(id),panel=$('practicePanel'),open=$('practiceOpen'),menu=$('practiceMenu'),board=$('practiceBoard'),msg=$('practiceMessage'),close=$('practiceClose');let q=null,active=false,allowed=false,timer=null,key='';if(!panel||!open||!menu||!board||!msg||!close)return null;
function clear(){if(timer!==null){clearInterval(timer);timer=null;}q=null;active=false;key='';panel.hidden=true;board.replaceChildren();msg.textContent='';}
function button(label,fn,style={}){const b=document.createElement('button');b.type='button';b.textContent=label;Object.assign(b.style,style);b.onclick=fn;return b;}
function finish(text){if(timer!==null){clearInterval(timer);timer=null;}q=null;key='';board.replaceChildren();msg.textContent=text;}
function submit(v){if(!q||!allowed)return;const result=answer(q,v,clock(),random);if(result!==null)finish(result);else paint();}
function paint(){if(!active||!allowed||!q)return;const t=clock(),p=phase(q,t);if(p==='expired'){finish(q.id==='target_hunt'?'İsabet: '+q.hits+' · Hata: '+q.misses:'Süre doldu.');return;}const cupStep=q.id==='cups'&&p==='preview'?Math.min(4,Math.max(-1,Math.floor((t-q.started-1000)/800))):-1;const next=[q.id,p,q.correct,q.hits,q.misses,cupStep].join(':');if(next===key)return;key=next;board.replaceChildren();const add=(label,fn,style)=>board.append(button(label,fn,style));const note=txt=>{const e=document.createElement('p');e.textContent=txt;board.append(e);};const tiles=(values,fn)=>values.forEach((v,i)=>add(String(i+1),()=>submit(i),{background:v,minWidth:'64px',minHeight:'58px'}));
if(q.id==='reflex'){add(p==='preview'?'Bekle…':'Şimdi!',()=>submit(0),{background:p==='preview'?'#8d3552':'#248b62',minWidth:'180px',minHeight:'85px'});}
else if(q.id==='color')tiles(q.options);
else if(q.id==='length'){if(p==='preview'){note('Hedef boyunu hatırla');const bar=document.createElement('div');bar.style.cssText='height:18px;background:#b494ed;width:'+q.target+'%';board.append(bar);}else q.options.forEach((v,i)=>{const b=button(String(i+1),()=>submit(i),{display:'block',width:v+'%',background:'#8e6acc'});board.append(b);});}
else if(q.id==='cups'){if(p==='preview'){note(cupStep<0?'Topun yerini hatırla':'Bardakları takip et');if(cupStep<0)for(let i=0;i<5;i++)add(i===q.initial?'●':'∪',()=>{});else{const pair=q.swaps[Math.min(3,cupStep)];note((pair[0]+1)+' ↔ '+(pair[1]+1));for(let i=0;i<5;i++)add('∪',()=>{});}}else for(let i=0;i<5;i++)add('Bardak '+(i+1),()=>submit(i));}
else if(q.id==='timing'){note((q.target/1000).toFixed(2)+' saniyeyi hedefle');if(p==='answer')add('Durdur',()=>submit(0));}
else if(q.id==='number_memory'){if(p==='preview')note(q.correct);else{const input=document.createElement('input');input.inputMode='numeric';input.maxLength=7;input.placeholder='7 haneli sayı';board.append(input);add('Cevapla',()=>submit(input.value));}}
else if(q.id==='color_conflict'){note('Yazının rengini seç');const label=document.createElement('strong');label.textContent=names[q.word];label.style.color=colors[q.correct];board.append(label);q.options.forEach((v,i)=>add(v,()=>submit(i)));}
else if(q.id==='change_detect'){const values=p==='preview'?q.before:q.after;tiles(values.map(v=>colors[v]));if(p==='preview')for(const b of board.querySelectorAll('button'))b.disabled=true;}
else if(q.id==='target_hunt'){note('İsabet: '+q.hits+' · Hata: '+q.misses);tiles(Array.from({length:9},(_,i)=>i===q.correct?'#238e64':'#302740'));}}
function start(id){if(!allowed||!active)return;finish('');q=create(id,clock(),random);msg.textContent='Sadece antrenman · ödül yok';paint();timer=setInterval(paint,50);}
open.onclick=()=>{if(!allowed)return;active=true;panel.hidden=false;msg.textContent='Bir mini oyun seç.';};close.onclick=clear;for(const m of modes)menu.append(button(m.title,()=>start(m.id)));return {sync(ok){allowed=!!ok;open.hidden=!allowed;if(!allowed&&active)clear();},close:clear,isOpen:()=>active};}
return Object.freeze({modes,eligible,create,phase,answer,createUI});
});
