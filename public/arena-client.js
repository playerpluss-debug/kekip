'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const create=$('arenaCreate'),join=$('arenaJoin'),room=$('arenaRoom'),stage=$('arenaStage');
 const params=new URLSearchParams(location.search);
 const invite=params.get('room')?.trim().toUpperCase();
 if(invite)$('arenaCode').value=invite;
 const socket=io('/arena',{autoConnect:false,forceNew:true});
 let current=null,offset=0,press=null,sending=false,soundOn=true,audio=null;
 let cupsClock=null,cupAudioPhase='',cupAudioCompleted=0;
 let useInvite=Boolean(invite);
 const notified=new Set(),cardQueue=new Set(),playerCards=new Map();
 const results=$('arenaResults'),resultsTitle=$('arenaResultsTitle'),lastResults=$('arenaLastResults');
 let renderedResult=null;
 let rosterKey='';
 let scene25=null;
 const status=message=>{$('arenaStatus').textContent=message;if(message)window.CityArenaLobby?.message(message);};
 const node=(tag,text)=>{const element=document.createElement(tag);element.textContent=text;return element;};
 const emit=(event,data={})=>new Promise((resolve,reject)=>{
  socket.timeout(6500).emit('arena:'+event,data,(error,result)=>{
   if(error||!result?.ok)reject(Error(result?.error||'Arena sunucusuna ulaşılamadı.'));
   else resolve(result);
  });
 });
 const run=operation=>operation().catch(error=>status(error.message));
 let entryBusy=false;
 function entry(enabled){
  for(const form of [create,join])form.querySelector('button[type=submit]').disabled=!enabled||entryBusy;
 }
 function submitEntry(event,operation){event.preventDefault();if(entryBusy||!socket.connected)return;entryBusy=true;entry(false);run(async()=>{try{await operation();status('');}finally{entryBusy=false;entry(socket.connected);}});}
 create.onsubmit=event=>submitEntry(event,()=>emit('create',{visibility:new FormData(create).get('visibility'),city:params.get('city')==='1'}));
 join.onsubmit=event=>submitEntry(event,()=>emit('join',{code:$('arenaCode').value.trim().toUpperCase()}));
 const serverNow=()=>Date.now()+offset;
 const cupsNow=()=>cupsClock?cupsClock.serverAt+performance.now()-cupsClock.localAt:serverNow();
 const reflex=$('arenaReflex'),sound=$('arenaSound');
 const reflexLabel=$('arenaReflexLabel'),reflexDetail=$('arenaReflexDetail'),reflexScorecard=$('arenaReflexScorecard');
 const reflexGradeText={S:'ELİT',A:'ÇOK HIZLI',B:'HIZLI',C:'İYİ',D:'GELİŞİYOR'};
 const reflexGrade=$('arenaReflexGrade');
 function setReflexState(state){if(reflex.dataset.state!==state)reflex.dataset.state=state;}
 let reflexAudioPhase='',reflexResultKey='';
 const timing=$('arenaTiming'),timingStop=$('arenaTimingStop'),timingLabel=$('arenaTimingLabel'),timingTarget=$('arenaTimingTarget'),timingClock=$('arenaTimingClock');
 const timingClockVisibleMs=750;
 const timingDetail=$('arenaTimingDetail');
 const timingResult=$('arenaTimingResult'),timingGrade=$('arenaTimingGrade'),timingPoints=$('arenaTimingPoints'),timingDeviation=$('arenaTimingDeviation'),timingMarker=$('arenaTimingMarker');
 let timingAudioPhase='',timingResultKey='',timingAnchor=null,timingClockClosed=false;
 const seconds=(ms,digits=2)=>(ms/1000).toFixed(digits).replace('.',',')+' sn';
 const picker=$('arenaGamePicker'),gameOptions=$('arenaGameOptions');
 let savingGames=false,catalogKey='';
 const colors=$('arenaColors'),colorButtons=[...colors.querySelectorAll('button')],colorTime=$('arenaColorTime');
 let colorPending=null,colorAudioPhase='',colorResultKey='';
 const colorResult=$('arenaColorResult'),colorResultLabel=$('arenaColorResultLabel'),colorResultPoints=$('arenaColorResultPoints');
 const length=$('arenaLength'),sample=$('arenaLengthSample'),lengthChoices=$('arenaLengthChoices');
 const cups=$('arenaCups'),cupBall=$('arenaCupBall'),cupButtons=[...cups.querySelectorAll('button')],cupShadows=[...cups.querySelectorAll('.arena-cup-shadow')];
 const cupResult=$('arenaCupResult'),cupTime=$('arenaCupTime');
 let cupSize=null,cupPending=null;
 function invalidateCupSize(){cupSize=null;}
 if(typeof ResizeObserver==='function')new ResizeObserver(invalidateCupSize).observe(cups);
 window.addEventListener('resize',invalidateCupSize,{passive:true});
 let lengthKey='',lengthPending=null,lengthAudioPhase='',lengthResultKey='';
 const lengthResult=$('arenaLengthResult'),lengthResultLabel=$('arenaLengthResultLabel'),lengthResultPoints=$('arenaLengthResultPoints');
 const lengthTime=$('arenaLengthTime'),lengthSampleLabel=$('arenaLengthSampleLabel'),lengthSampleArt=$('arenaLengthSampleArt');
 const gameNames=new Map();
 const gameTitle=id=>gameNames.get(id)||id;
 function unlockSound(){
  if(!soundOn)return;
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  try{if(!audio)audio=new Context();audio.resume().catch(()=>{});}catch{}
 }
 document.addEventListener('pointerdown',event=>{if(!event.target.closest('#arenaSound'))unlockSound();},{capture:true});
 document.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')unlockSound();},{capture:true});
 sound.onclick=()=>{
  if(soundOn&&audio?.state==='running')soundOn=false;
  else{soundOn=true;unlockSound();}
  sound.setAttribute('aria-pressed',String(soundOn));
  sound.textContent=soundOn?'Ses efekti açık':'Ses efekti kapalı';
 };
 function tone(frequency,length,delay=0){
  if(!soundOn||audio?.state!=='running')return;
  const start=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type='sine';osc.frequency.value=frequency;
  gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(.13,start+.012);
  gain.gain.exponentialRampToValueAtTime(.001,start+length);osc.connect(gain);gain.connect(audio.destination);
  osc.start(start);osc.stop(start+length);
 }
 // Quiet, short synthetic cues; swap sounds never depend on the ball slot.
 function cupTone(from,to,length,volume=.035,delay=0,type='sine'){
  if(!soundOn||document.hidden||audio?.state!=='running')return;
  try{
   const start=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();
   osc.type=type;osc.frequency.setValueAtTime(from,start);osc.frequency.exponentialRampToValueAtTime(to,start+length);
   gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.008);
   gain.gain.exponentialRampToValueAtTime(.0001,start+length);
   osc.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+length);
   osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }catch{}
 }
 // Equal audible cues for real and false signals: sound cannot identify green.
 function reflexCue(state){
  if(reflexAudioPhase===state)return;
  reflexAudioPhase=state;
  if(state==='prepare')cupTone(380,410,.075,.025);
  else if(state==='red'||state==='amber'||state==='lit')cupTone(660,660,.09,.035);
  else if(state==='hit')cupTone(510,650,.075,.025);
  else if(state==='early')cupTone(240,145,.13,.035);
  else if(state==='miss')cupTone(280,200,.11,.025);
 }
 function reflexReveal(own){
  const key=current.code+':'+current.number+':'+current.deadline;
  if(reflexResultKey===key)return;
  reflexResultKey=key;
  if(own?.kind==='hit'){
   cupTone(523,659,.12,.035);
   cupTone(659,784,.14,.035,.09);
   if(own.grade==='S')cupTone(784,1046,.17,.035,.18);
  }else if(own?.kind==='early')cupTone(230,160,.12,.03);
  else cupTone(290,220,.12,.025);
 }
 function cupPhaseCue(phase,own=null){
  if(cupAudioPhase===phase)return;
  cupAudioPhase=phase;
  if(phase==='preview')cupTone(540,720,.075,.026);
  else if(phase==='lit')cupTone(720,920,.095,.04);
  else if(phase==='summary'){
   if(own?.kind==='hit'){cupTone(523,659,.13,.045);cupTone(659,880,.16,.035,.09);}
   else if(own?.kind==='wrong')cupTone(250,150,.15,.035);
   else cupTone(290,210,.10,.025);
  }
 }
 function cupMovementCue(challenge,t){
  const elapsed=t-challenge.mixStartsAt;
  if(elapsed<0)return;
  let completed=0,end=0;
  for(const swap of challenge.swaps){
   if(end+swap.duration>elapsed)break;
   end+=swap.duration;completed++;
  }
  if(cupAudioPhase!=='mixing'){
   cupAudioPhase='mixing';
   if(elapsed<100)cupTone(190,95,.075,.033);
  }
  if(completed>cupAudioCompleted){
   // Never replay missed sounds after reconnecting or switching tabs.
   if(completed===cupAudioCompleted+1&&elapsed-end<95)cupTone(320,145,.065,.024,0,'triangle');
   cupAudioCompleted=completed;
  }
 }
 // No result information or result-specific sounds before the authoritative summary.
 function colorCue(phase){
  if(colorAudioPhase===phase)return;
  colorAudioPhase=phase;
  if(phase==='prepare')cupTone(370,450,.07,.022);
  else if(phase==='lit')cupTone(580,780,.09,.032);
  else if(phase==='answer')cupTone(440,590,.065,.025);
 }
 function colorReveal(own){
  const kind=own?.kind||'miss';
  const labels={hit:'DOĞRU SEÇİM',wrong:'YANLIŞ SEÇİM',early:'ÇOK ERKEN',miss:'SÜRE DOLDU'};
  colorResult.hidden=false;
  colorResult.dataset.kind=kind;
  const label=labels[kind]||labels.miss,points='+'+(own?.points||0)+' PUAN';
  if(colorResultLabel.textContent!==label)colorResultLabel.textContent=label;
  if(colorResultPoints.textContent!==points)colorResultPoints.textContent=points;
  const key=current.code+':'+current.number+':'+current.deadline;
  if(colorResultKey===key)return;
  colorResultKey=key;
  if(kind==='hit'){cupTone(523,659,.12,.038);cupTone(659,880,.16,.033,.085);}
  else if(kind==='wrong'||kind==='early')cupTone(270,155,.15,.032);
  else cupTone(290,220,.10,.022);
 }
 function colorFraction(challenge,t){
  const duration=challenge.endsAt-challenge.answerStartsAt;
  return duration>0?Math.max(0,Math.min(1,(challenge.endsAt-t)/duration)):0;
 }
 function paintColorTime(fraction){
  colorTime.firstElementChild.style.transform='scaleX('+fraction+')';
 }
 function paintColors(panel,{disabled,choice,answer=null,remaining=null}){
  colors.hidden=false;
  const revealing=Number.isInteger(answer);
  colors.classList.toggle('color-preparing',!panel);
  const image=typeof panel==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(panel)?'url("'+panel+'")':'none';
  if(colors.style.getPropertyValue('--arena-color-image')!==image)colors.style.setProperty('--arena-color-image',image);
  colors.classList.toggle('color-revealing',revealing);
  if(!revealing)colorResult.hidden=true;
  colorTime.hidden=remaining===null;
  if(remaining!==null)paintColorTime(remaining);
  colorButtons.forEach((button,index)=>{
   // All nine buttons reference the same raster; CSS only selects the tile region.
   if(button.disabled!==disabled)button.disabled=disabled;
   button.classList.toggle('selected',choice===index);
   button.classList.toggle('correct',answer===index);
   button.classList.toggle('wrong',revealing&&choice===index&&choice!==answer);
   const label=(index+1)+'. kare'+(revealing?(answer===index?', doğru cevap':choice===index?', yanlış seçim':''):'');
   if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  });
 }
 // Phase cues are neutral: the selected length is never encoded in audio.
 function lengthCue(phase){
  if(lengthAudioPhase===phase)return;
  lengthAudioPhase=phase;
  if(phase==='prepare')cupTone(340,420,.07,.022);
  else if(phase==='preview')cupTone(480,620,.1,.03);
  else if(phase==='lit')cupTone(620,800,.09,.032);
  else if(phase==='answer')cupTone(440,580,.065,.025);
 }
 function lengthReveal(own){
  const kind=own?.kind||'miss';
  const labels={hit:'DOĞRU UZUNLUK',wrong:'YANLIŞ SEÇİM',early:'ÇOK ERKEN',miss:'SÜRE DOLDU'};
  lengthResult.hidden=false;
  lengthResult.dataset.kind=kind;
  const label=labels[kind]||labels.miss,points='+'+(own?.points||0)+' PUAN';
  if(lengthResultLabel.textContent!==label)lengthResultLabel.textContent=label;
  if(lengthResultPoints.textContent!==points)lengthResultPoints.textContent=points;
  const key=current.code+':'+current.number+':'+current.deadline;
  if(lengthResultKey===key)return;
  lengthResultKey=key;
  if(kind==='hit'){cupTone(523,659,.12,.038);cupTone(659,880,.16,.033,.085);}
  else if(kind==='wrong'||kind==='early')cupTone(270,155,.15,.032);
  else cupTone(290,220,.10,.022);
 }
 function lengthImageURL(image){
  return typeof image==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(image)?'url("'+image+'")':'none';
 }
 function lengthFraction(challenge,t){
  if(challenge?.game!=='length')return null;
  const preview=challenge.phase==='preview',lit=challenge.phase==='lit';
  if(!preview&&!lit)return null;
  const start=preview?challenge.previewStartsAt:challenge.answerStartsAt;
  const end=preview?challenge.previewEndsAt:challenge.endsAt;
  return end>start?Math.max(0,Math.min(1,(end-t)/(end-start))):0;
 }
 function paintLengthTime(fraction){
  if(fraction!==null)lengthTime.firstElementChild.style.transform='scaleX('+fraction+')';
 }
 function lengthTimerActive(challenge,t){
  return challenge?.game==='length'&&((challenge.phase==='preview'&&t<challenge.previewEndsAt)||(challenge.phase==='lit'&&t<challenge.endsAt));
 }
 function paintLengths({targetImage,lengthImage,disabled,choice,answer,wrong,remaining=null}){
  length.hidden=false;
  const revealing=Number.isInteger(answer),hasTarget=Boolean(targetImage);
  length.classList.toggle('length-revealing',revealing);
  if(!revealing)lengthResult.hidden=true;
  const key=(targetImage||'')+'|'+(lengthImage||'');
  if(key!==lengthKey){
   lengthKey=key;
   lengthSampleArt.style.backgroundImage=lengthImageURL(targetImage);
   lengthChoices.style.setProperty('--arena-length-image',lengthImageURL(lengthImage));
   if(lengthChoices.children.length!==4)lengthChoices.replaceChildren(...Array.from({length:4},(_,index)=>{
    const button=node('button','');button.type='button';button.className='arena-length-track';
    const label=node('span',String.fromCharCode(65+index));label.className='arena-length-letter';
    const art=node('span','');art.className='arena-length-art';art.setAttribute('aria-hidden','true');
    const mark=node('span','');mark.className='arena-length-mark';mark.setAttribute('aria-hidden','true');
    button.append(label,art,mark);button.setAttribute('aria-label',(index+1)+'. çubuk');
    button.onpointerdown=event=>{if(event.isPrimary&&event.button===0&&!button.disabled)void submit(index);};
     button.onclick=event=>{if(!button.disabled&&(event.detail===0||!window.PointerEvent))void submit(index);};return button;
   }));
  }
  const sampleLabel=hasTarget?'HEDEF':'HEDEF GİZLİ';
  if(lengthSampleLabel.textContent!==sampleLabel)lengthSampleLabel.textContent=sampleLabel;
  sample.classList.toggle('length-hidden-target',!hasTarget);
  lengthChoices.classList.toggle('length-placeholder',!lengthImage);
  lengthTime.hidden=remaining===null;
  paintLengthTime(remaining);
  [...lengthChoices.children].forEach((button,index)=>{
   const locked=disabled||!lengthImage;
   if(button.disabled!==locked)button.disabled=locked;
   button.classList.toggle('selected',choice===index);
   button.classList.toggle('correct',revealing&&answer===index);
   button.classList.toggle('wrong',revealing&&wrong===index);
   const mark=revealing&&answer===index?'✓':revealing&&wrong===index?'×':choice===index?'•':'';
   if(button.lastElementChild.textContent!==mark)button.lastElementChild.textContent=mark;
   const label=(index+1)+'. çubuk'+(revealing&&answer===index?', doğru cevap':revealing&&wrong===index?', yanlış seçim':'');
   if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  });
 }
 function positionCups(challenge,t,reveal=null){
  const count=cupButtons.length;
  const places=Array.from({length:count},(_,i)=>i),lift=Array(count).fill(0),lane=Array(count).fill(0);
  const slotX=slot=>(slot+.5)*100/count;
  const clamp01=x=>Math.max(0,Math.min(1,x));
  const ease=x=>x*x*(3-2*x);
  let ball=reveal;
  if(challenge?.phase==='preview'){
   if(Number.isInteger(challenge.ballSlot)){ball=challenge.ballSlot;lift[ball]=85;}
  }else if(challenge?.phase==='mix'){
   const elapsed=t-challenge.mixStartsAt;
   if(elapsed<0){
    const cover=Math.max(1,challenge.mixStartsAt-challenge.coverStartsAt);
    if(Number.isInteger(challenge.ballSlot)){
     lift[challenge.ballSlot]=85*(1-ease(clamp01(1+elapsed/cover)));
     ball=challenge.ballSlot;
    }
   }else{
    let remaining=elapsed;
    for(const {from,to,duration,direction} of challenge.swaps){
     const first=places.indexOf(from),second=places.indexOf(to);
     if(remaining>=duration){
      places[first]=to;places[second]=from;remaining-=duration;continue;
     }
     const f=clamp01(remaining/duration);
     // Separate into front/back lanes before crossing, then return to the row.
     const side=ease(clamp01(f/.24))*ease(clamp01((1-f)/.24));
     const travel=ease(clamp01((f-.24)/.52));
     places[first]=from+(to-from)*travel;places[second]=to+(from-to)*travel;
     lane[first]=side*direction;lane[second]=-side*direction;
     break;
    }
   }
  }else if(reveal!==null)lift[reveal]=85;
  // Compositor transforms avoid changing layout boxes every frame.
  // Cache layout measurements: transforms do not change the scene's size.
  const {width,height}=cupSize??={width:cups.clientWidth,height:cups.clientHeight};
  if(!width||!height){cupSize=null;return;}
  cupButtons.forEach((button,index)=>{
   const x=slotX(places[index])*width/100,y=(65+lane[index]*21)*height/100;
   const scale=1+lane[index]*.095;
   button.style.transform='translate3d(calc('+x+'px - 50%),calc('+y+'px - '+(100+lift[index])+'%),0) scale('+scale+')';
   button.style.zIndex=String(20+Math.round(lane[index]*10)+(lift[index]>0?2:0));
   const shadow=cupShadows[index];
   shadow.style.transform='translate3d(calc('+x+'px - 50%),calc('+y+'px - 50%),0) scale('+scale+')';
   shadow.style.opacity=String(.65-lift[index]/180);
  });
  cupBall.hidden=ball===null;
  if(ball!==null)cupBall.style.left=slotX(ball)+'%';
 }
 function paintCups(challenge,t,{disabled,choice,answer=null,own=null}){
  if(cups.hidden){cups.hidden=false;invalidateCupSize();}
  cups.classList.toggle('choosing',challenge?.phase==='lit'||answer!==null);
  const revealing=Number.isInteger(answer);
  cups.classList.toggle('revealing',revealing);
  cupResult.hidden=!revealing;
  const answering=challenge?.phase==='lit';
  cupTime.hidden=!answering;
  if(answering){
   const duration=challenge.endsAt-challenge.answerStartsAt;
   const ratio=duration>0?Math.max(0,Math.min(1,(challenge.endsAt-t)/duration)):0;
   cupTime.firstElementChild.style.transform='scaleX('+ratio+')';
  }
  if(revealing){
   const kind=own?.kind||'miss',label=kind==='hit'?'TOPU BULDUN  ·  +'+own.points+' PUAN':kind==='wrong'?'YANLIŞ SEÇİM  ·  0 PUAN':'SÜRE DOLDU  ·  0 PUAN';
   if(cupResult.textContent!==label)cupResult.textContent=label;
   cupResult.dataset.kind=kind;
  }
  cupButtons.forEach((button,index)=>{
   if(button.disabled!==disabled)button.disabled=disabled;
   button.classList.toggle('selected',choice===index);
   button.classList.toggle('correct',answer===index);
   button.classList.toggle('wrong',revealing&&choice===index&&choice!==answer);
   button.setAttribute('aria-pressed',String(choice===index));
  });
  if(challenge?.phase!=='mix'||!stageFrame)positionCups(challenge,challenge?.phase==='mix'?cupsNow():t,answer);
 }
 // Non-rhythmic phase cues. No cue at the target time or clock disappearance.
 function timingCue(phase,elapsed=0){
  if(timingAudioPhase===phase)return;
  timingAudioPhase=phase;
  if(phase==='prepare')cupTone(330,420,.075,.022);
  else if(phase==='preview')cupTone(480,610,.09,.028);
  else if(phase==='lit'&&elapsed<250)cupTone(740,740,.085,.035);
  else if(phase==='answer')cupTone(470,590,.075,.025);
 }
 function timingResultData(own,target){
  const valid=Number.isFinite(own?.ms)&&Number.isFinite(target);
  const signed=valid?own.ms-target:0;
  const grade=valid&&['S','A','B','C','D','F'].includes(own.grade)?own.grade:'F';
  return {valid,grade,points:valid?own.points||0:0,
   deviation:!valid?'CEVAP YOK':signed===0?'TAM İSABET':Math.abs(signed)+' ms '+(signed<0?'ERKEN':'GEÇ'),
   position:50+Math.max(-2000,Math.min(2000,signed))/40};
 }
 function timingReveal(own,target){
  const result=timingResultData(own,target);
  timingResult.hidden=false;
  timingResult.dataset.grade=result.grade;
  timing.dataset.grade=result.grade;
  if(timingGrade.textContent!==result.grade)timingGrade.textContent=result.grade;
  const points='+'+result.points+' PUAN';
  if(timingPoints.textContent!==points)timingPoints.textContent=points;
  if(timingDeviation.textContent!==result.deviation)timingDeviation.textContent=result.deviation;
  timingMarker.hidden=!result.valid;
  const position=result.position+'%';
  if(timingMarker.style.left!==position)timingMarker.style.left=position;
  const key=current.code+':'+current.number+':'+current.deadline;
  if(timingResultKey===key)return;
  timingResultKey=key;
  if(result.grade==='S'){cupTone(523,659,.12,.036);cupTone(659,784,.13,.032,.09);cupTone(784,1046,.17,.035,.18);}
  else if(result.grade==='A'||result.grade==='B'){cupTone(523,659,.12,.032);cupTone(659,784,.15,.03,.085);}
  else if(result.grade==='C'||result.grade==='D')cupTone(440,520,.13,.028);
  else cupTone(280,175,.15,.028);
 }
 // Monotonic display estimate; server receipt time remains the scoring authority.
 function timingEstimate(anchor,localAt){return anchor.serverAt+Math.max(0,localAt-anchor.localAt);}
 function updateTimingAnchor(data,localAt){
  const challenge=data.challenge;
  if(challenge?.game!=='timing'||challenge.phase!=='lit'){timingAnchor=null;return;}
  const key=data.code+':'+data.number+':'+challenge.startedAt;
  const previous=timingAnchor?.key===key?timingEstimate(timingAnchor,localAt):data.serverTime;
  timingAnchor={key,serverAt:Math.max(previous,data.serverTime),localAt};
 }
 function timingNow(fallback){return timingAnchor?timingEstimate(timingAnchor,performance.now()):fallback;}
 function paintTimingClock(challenge,t){
  t=timingNow(t);
  const started=challenge?.startedAt;
  const elapsed=Number.isFinite(started)?Math.max(0,t-started):Infinity;
  if(challenge?.phase==='lit'&&(elapsed>=timingClockVisibleMs||press||sending||document.hidden||t>=challenge.endsAt))timingClockClosed=true;
  const visible=challenge?.phase==='lit'&&!timingClockClosed&&!press&&!sending&&!document.hidden&&elapsed<timingClockVisibleMs&&t<challenge.endsAt;
  timingClock.hidden=!visible;
  if(!visible){if(timingClock.textContent!=='')timingClock.textContent='';return false;}
  const text=seconds(elapsed);
  if(timingClock.textContent!==text)timingClock.textContent=text;
  return true;
 }
 const memory=$('arenaMemory'),memoryPreview=$('arenaMemoryPreview'),memoryNumber=$('arenaMemoryNumber');
 const memoryForm=$('arenaMemoryForm'),memoryInput=$('arenaMemoryInput'),memoryAnswers=$('arenaMemoryAnswers');
 const memorySpoken=$('arenaMemorySpoken'),memoryTime=$('arenaMemoryTime'),memoryBar=$('arenaMemoryBar'),memorySend=memoryForm.querySelector('button[type=submit]');
 const memorySlots=$('arenaMemorySlots'),memoryCount=$('arenaMemoryCount'),memoryCaption=$('arenaMemoryCaption'),memoryPreviewLabel=$('arenaMemoryPreviewLabel'),memoryKeypad=$('arenaMemoryKeypad');
 const memoryKeys=[...memoryKeypad.querySelectorAll('button')],memoryAnswerBar=$('arenaMemoryAnswerBar');
 let memoryAnchor=null,memoryPreviewClosed=false;
 function memoryNow(fallback=serverNow()){return memoryAnchor?memoryAnchor.serverAt+Math.max(0,performance.now()-memoryAnchor.localAt):fallback;}
 function updateMemoryAnchor(data,localAt){
  if(data.challenge?.game!=='number_memory'){memoryAnchor=null;return;}
  const key=data.code+':'+data.number+':'+data.challenge.startsAt;
  const previous=memoryAnchor?.key===key?memoryAnchor.serverAt+Math.max(0,localAt-memoryAnchor.localAt):data.serverTime;
  memoryAnchor={key,serverAt:Math.max(previous,data.serverTime),localAt};
 }
 function memoryFraction(challenge,t){
  if(challenge?.game!=='number_memory')return null;
  const phase=challenge.phase;
  const start=phase==='prepare'?challenge.startsAt-2000:phase==='preview'?challenge.previewStartsAt:phase==='lit'?challenge.answerStartsAt:null;
  const end=phase==='prepare'?challenge.startsAt:phase==='preview'?challenge.previewEndsAt:phase==='lit'?challenge.endsAt:null;
  return Number.isFinite(start)&&Number.isFinite(end)&&end>start?Math.max(0,Math.min(1,(end-t)/(end-start))):null;
 }
 function paintMemoryTimer(challenge,t){
  if(challenge?.game!=='number_memory')return false;
  const phase=challenge.phase,ratio=memoryFraction(challenge,t);
  if(ratio===null)return false;
  const bar=phase==='lit'?memoryAnswerBar:memoryBar;
  bar.style.transform='scaleX('+ratio+')';
  if(phase==='preview'&&ratio===0&&!memoryPreviewClosed){
   memoryPreviewClosed=true;memoryDigits(memoryNumber,'',challenge.digits);memorySpoken.textContent='';
  }
  return ratio>0;
 }
 const memoryDigitCache=new WeakMap();
 function memoryDigits(target,value,count,answering=false){
  const key=value+':'+count+':'+answering;
  if(memoryDigitCache.get(target)===key)return;
  memoryDigitCache.set(target,key);
  target.style.setProperty('--memory-digits',String(count));
  if(target.children.length!==count)target.replaceChildren(...Array.from({length:count},()=>{
   const card=node('span','·');card.className='arena-memory-digit';return card;
  }));
  [...target.children].forEach((card,i)=>{
   const digit=value[i]??'·';
   if(card.textContent!==digit)card.textContent=digit;
   card.classList.toggle('next',answering&&i===value.length);
   card.classList.toggle('filled',value[i]!==undefined);
  });
 }
 function resetMemoryDigits(target){if(target.children.length)target.replaceChildren();memoryDigitCache.delete(target);}
 function memoryKeyValue(value,key,max){
  return key==='clear'?'':key==='backspace'?value.slice(0,-1):/^[0-9]$/.test(key)?(value+key).slice(0,max):value;
 }
 const memoryResult=$('arenaMemoryResult'),memoryResultDigits=$('arenaMemoryResultDigits'),memoryResultLabel=$('arenaMemoryResultLabel'),memoryResultPoints=$('arenaMemoryResultPoints');
 let memoryView='',memorySeconds=null,memoryAudioPhase='',memoryResultKey='';
 function memoryCue(phase){
  if(memoryAudioPhase===phase)return;
  memoryAudioPhase=phase;
  if(phase==='prepare')cupTone(340,420,.07,.022);
  else if(phase==='preview')cupTone(480,620,.09,.028);
  else if(phase==='lit')cupTone(650,820,.085,.032);
  else if(phase==='answer')cupTone(440,590,.07,.025);
 }
 function memoryComparison(answer,target){
  const submitted=typeof answer==='string'&&answer.length===target.length&&!/[^0-9]/.test(answer);
  const cells=Array.from(target,(digit,index)=>({digit:submitted?answer[index]:'·',kind:!submitted?'empty':answer[index]===digit?'correct':'wrong'}));
  const matches=cells.filter(cell=>cell.kind==='correct').length;
  return {submitted,cells,matches,kind:!submitted?'miss':matches===target.length?'hit':matches>0?'partial':'wrong'};
 }
 function memoryReveal(summary){
  const target=summary.number,own=summary.entries.find(entry=>entry.username===current.you);
  const result=memoryComparison(own?.answer,target);
  memoryResult.hidden=false;memoryResult.dataset.kind=result.kind;
  memoryDigits(memoryResultDigits,target,summary.digits);
  memoryResultLabel.textContent=result.kind==='hit'?'TAM İSABET':result.kind==='miss'?'CEVAP YOK':result.matches+'/'+summary.digits+' DOĞRU HANE';
  memoryResultPoints.textContent='+'+(own?.points??0)+' PUAN';
  memoryAnswers.replaceChildren(...[...summary.entries].sort((a,b)=>Number(b.username===current.you)-Number(a.username===current.you)).map(entry=>{
   const item=node('li',''),comparison=memoryComparison(entry.answer,target);
   item.dataset.kind=comparison.kind;
   if(entry.username===current.you)item.classList.add('own');
   const head=node('div','');head.className='arena-memory-result-row';
   const name=node('strong','@'+entry.username);name.className='arena-memory-result-name';
   const score=node('span',(comparison.submitted?comparison.matches+'/'+summary.digits+' · ':'Cevap yok · ')+entry.points+' puan');
   head.append(name,score);
   const digits=node('div','');digits.className='arena-memory-digits arena-memory-result-digits';
   digits.style.setProperty('--memory-digits',String(summary.digits));
   digits.append(...comparison.cells.map((cell,index)=>{
    const card=node('span',cell.digit);card.className='arena-memory-digit '+cell.kind;
    card.setAttribute('aria-label',(index+1)+'. hane: '+(cell.kind==='empty'?'boş':cell.digit+(cell.kind==='correct'?', doğru':', yanlış')));
    return card;
   }));
   item.append(head,digits);return item;
  }));
  const key=current.code+':'+current.number+':'+current.deadline;
  if(memoryResultKey===key)return;
  memoryResultKey=key;
  if(result.kind==='hit'){cupTone(523,659,.12,.036);cupTone(659,784,.13,.032,.09);cupTone(784,1046,.16,.03,.18);}
  else if(result.kind==='partial'){cupTone(440,523,.12,.028);cupTone(523,659,.13,.023,.08);}
  else cupTone(280,175,.14,.026);
 }
 function renderMemory(t,challenge,summary){
  const phase=challenge?.phase;
  const deadline=phase==='preview'?challenge.previewEndsAt:phase==='lit'?challenge.endsAt:challenge?.startsAt;
  const secondsLeft=deadline===undefined?null:Math.max(0,Math.ceil((deadline-t)/1000));
  if(phase==='preview'&&t>=deadline)memoryPreviewClosed=true;
  const preview=phase==='preview'&&typeof challenge.number==='string'&&!memoryPreviewClosed&&t<deadline&&!document.hidden;
  const answering=phase==='lit';
  const view=current.code+':'+current.number+':'+(phase||'summary');
  const changed=view!==memoryView;
  memory.hidden=false;
  const showing=phase==='prepare'||phase==='preview';
  memoryPreview.hidden=!showing;
  memoryForm.hidden=!answering;
  memoryAnswers.hidden=!summary;
  memoryResult.hidden=!summary;
  if(challenge)memoryCue(press?'answer':secondsLeft===0?'expired':phase);
  const caption=(challenge?.digits??summary?.digits??0)+' HANE';
  if(memoryCaption.textContent!==caption)memoryCaption.textContent=caption;
  if(showing){
   const label=preview?'SAYIYI AKLINDA TUT':'HAZIRLAN';
   if(memoryPreviewLabel.textContent!==label)memoryPreviewLabel.textContent=label;
   memoryDigits(memoryNumber,preview?challenge.number:'',challenge.digits);
   if(preview){
    const spoken=challenge.number.split('').join(' ');
    if(memorySpoken.textContent!==spoken)memorySpoken.textContent=spoken;
   }else memorySpoken.textContent='';
   paintMemoryTimer(challenge,t);
  }else{resetMemoryDigits(memoryNumber);memorySpoken.textContent='';}
  if(answering){
   paintMemoryTimer(challenge,t);
   if(changed){memoryInput.value='';memoryInput.maxLength=challenge.digits;}
   const locked=Boolean(press)||sending||secondsLeft===0||!socket.connected;
   if(memoryInput.disabled!==locked)memoryInput.disabled=locked;
   const sendLocked=locked||memoryInput.value.length!==challenge.digits||t<challenge.earliestAnswerAt;
   if(memorySend.disabled!==sendLocked)memorySend.disabled=sendLocked;
   for(const key of memoryKeys){if(key.disabled!==locked)key.disabled=locked;}
   memoryDigits(memorySlots,memoryInput.value,challenge.digits,true);
   const count=memoryInput.value.length+'/'+challenge.digits;
   if(memoryCount.textContent!==count)memoryCount.textContent=count;
   if(changed&&!locked&&!document.hidden&&window.matchMedia('(pointer:fine)').matches)memoryInput.focus({preventScroll:true});
  }else if(changed){memoryInput.value='';resetMemoryDigits(memorySlots);}
  if(changed&&summary)memoryReveal(summary);
  if(changed){memoryView=view;memorySeconds=null;memoryTime.textContent='';}
  if(secondsLeft!==null&&secondsLeft!==memorySeconds&&(changed||[5,3,1,0].includes(secondsLeft))){
   memorySeconds=secondsLeft;
   memoryTime.textContent=secondsLeft===0?'Süre doldu.':secondsLeft+' saniye kaldı.';
  }
  return secondsLeft;
 }
 function clearMemory(){
  memory.hidden=true;resetMemoryDigits(memoryNumber);resetMemoryDigits(memorySlots);memorySpoken.textContent='';memoryInput.value='';memoryAnswers.replaceChildren();resetMemoryDigits(memoryResultDigits);memoryResult.hidden=true;delete memoryResult.dataset.kind;
  memoryTime.textContent='';memoryView='';memorySeconds=null;
 }
 const conflict=$('arenaConflict'),conflictRule=$('arenaConflictRule'),conflictStep=$('arenaConflictStep'),conflictShape=$('arenaConflictShape'),conflictWord=$('arenaConflictWord'),conflictOptions=$('arenaConflictOptions'),conflictProgress=$('arenaConflictProgress'),conflictResult=$('arenaConflictResult'),conflictBar=$('arenaConflictBar'),conflictStimulus=$('arenaConflictStimulus');
 const conflictPalette={red:['KIRMIZI','#ef4052'],green:['YEŞİL','#24b878'],blue:['MAVİ','#3989f5'],yellow:['SARI','#f6df42'],purple:['MOR','#a653dc'],orange:['TURUNCU','#ff9638']};
 const conflictPaths={circle:'M90 8a82 82 0 1 0 0 164a82 82 0 1 0 0-164',square:'M18 18H162V162H18Z',triangle:'M90 4 176 169H4Z',hexagon:'M45 14H135L176 90 135 166H45L4 90Z'};
 const conflictShapeNames={circle:'DAİRENİN',square:'KARENİN',triangle:'ÜÇGENİN',hexagon:'ALTIGENİN'};
 const conflictButtons=Array.from({length:6},(_,i)=>{
  const button=node('button','');button.type='button';button.disabled=true;
  button.onpointerdown=e=>{if(e.isPrimary&&e.button===0&&!button.disabled){e.preventDefault();void submitConflict(i);}};
  button.onclick=e=>{if(!button.disabled&&(e.detail===0||!window.PointerEvent))void submitConflict(i);};
  return button;
 });
 conflictOptions.append(...conflictButtons);
 let conflictKey='',conflictAnchor=null,conflictCueKey='',conflictSoundKey='',conflictResultSoundKey='',conflictCleared=true;
 function conflictNow(t=serverNow()){return conflictAnchor?conflictAnchor.serverAt+Math.max(0,performance.now()-conflictAnchor.localAt):t;}
 function updateConflictAnchor(data){
  if(data.challenge?.game!=='color_conflict'){conflictAnchor=null;return;}
  const localAt=performance.now(),key=data.code+':'+data.number+':'+data.challenge.startsAt;
  const previous=conflictAnchor?.key===key?conflictAnchor.serverAt+Math.max(0,localAt-conflictAnchor.localAt):data.serverTime;
  conflictAnchor={key,localAt,serverAt:Math.max(previous,data.serverTime)};
 }
 function clearConflictStimulus(){
  conflictStimulus.toggleAttribute('hidden',true);conflictOptions.hidden=true;
  if(conflictCleared)return;
  conflictCleared=true;
  if(conflictWord.textContent)conflictWord.textContent='';
  conflictShape.removeAttribute('d');conflictShape.removeAttribute('fill');conflictWord.removeAttribute('fill');
  for(const b of conflictButtons){
   if(!b.disabled)b.disabled=true;
   b.style.removeProperty('--conflict-color');b.removeAttribute('aria-label');
  }
 }
 function conflictTimer(challenge,t){
  if(challenge?.game!=='color_conflict'||challenge.phase!=='lit'||!Number.isFinite(challenge.endsAt))return false;
  const fraction=Math.max(0,Math.min(1,(challenge.endsAt-t)/(challenge.endsAt-challenge.answerStartsAt)));
  conflictBar.style.transform='scaleX('+fraction+')';
  if(!fraction)clearConflictStimulus();
  return fraction>0;
 }
 function conflictResultData(own){
  const answers=Array.isArray(own?.answers)?own.answers:[];
  let streak=0,best=0;
  for(const a of answers){streak=a.kind==='hit'?streak+1:0;best=Math.max(best,streak);}
  return {answers,hits:answers.filter(a=>a.kind==='hit').length,points:own?.points??0,best,perfect:answers.length===5&&best===5};
 }
 function conflictColorLabel(color){
  const item=conflictPalette[color];
  const wrapper=node('span',item?item[0]:'—');wrapper.className='conflict-color-label';
  if(item){const swatch=node('i','');swatch.style.backgroundColor=item[1];swatch.setAttribute('aria-hidden','true');wrapper.prepend(swatch);}
  return wrapper;
 }
 function conflictResultRow(answer,i){
  const row=node('div','');row.className='conflict-review-row';row.dataset.state=answer.kind;
  const status=answer.kind==='hit'?'Doğru':answer.kind==='early'?'Erken':answer.kind==='miss'?'Boş':'Yanlış';
  const marker=node('span',answer.kind==='hit'?'✓':answer.kind==='miss'?'—':answer.kind==='early'?'!':'×');
  marker.className='conflict-review-marker';marker.setAttribute('aria-label',status);
  const label=node('span',(i+1)+'. '+(answer.mode==='shape'?'Şekil':answer.mode==='word'?'Okunan renk':'Harf rengi'));label.className='conflict-review-label';
  const selected=conflictColorLabel(answer.selected),correct=conflictColorLabel(answer.correct);
  selected.setAttribute('aria-label','Seçimin: '+(conflictPalette[answer.selected]?.[0]??'Cevap yok'));
  correct.setAttribute('aria-label','Doğru renk: '+(conflictPalette[answer.correct]?.[0]??'—'));
  const points=node('strong','+'+answer.points);points.className='conflict-review-points';
  row.append(marker,label,selected,correct,points);return row;
 }
 function revealConflict(own,key){
  const result=conflictResultData(own);
  conflictResult.dataset.perfect=String(result.perfect);
  conflictProgress.replaceChildren(...result.answers.map((answer,i)=>{
   const cell=node('span',String(i+1));cell.dataset.state=answer.kind;
   cell.setAttribute('aria-label',(i+1)+'. soru: '+(answer.kind==='hit'?'Doğru':answer.kind==='miss'?'Cevap yok':answer.kind==='early'?'Erken':'Yanlış'));return cell;
  }));
  const total=node('strong','+'+result.points+' PUAN');total.className='conflict-total';
  const stats=node('span',result.hits+' / 5 doğru · En iyi seri: '+result.best);stats.className='conflict-result-stats';
  const headings=node('div','');headings.className='conflict-review-head';
  headings.append(node('span','SORU'),node('span','SEÇİMİN'),node('span','DOĞRU'),node('span','PUAN'));
  const review=node('div','');review.className='conflict-review';review.append(headings,...result.answers.map(conflictResultRow));
  conflictResult.replaceChildren(total,stats,review);
  if(conflictResultSoundKey===key)return;
  conflictResultSoundKey=key;
  if(result.perfect){cupTone(523,659,.12,.035);cupTone(659,784,.13,.03,.09);cupTone(784,1046,.18,.035,.18);}
  else if(result.hits>=3){cupTone(440,587,.10,.025);cupTone(587,784,.13,.027,.08);}
  else if(result.hits>0)cupTone(440,523,.12,.025);else cupTone(280,175,.13,.025);
 }
 function renderConflict(t,challenge){
  conflict.hidden=false;
  const put=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  if(!challenge){
   const own=current.players.find(p=>p.username===current.you)?.reaction;
   clearConflictStimulus();conflictResult.hidden=false;conflict.dataset.phase='summary';
   put(conflictRule,own?.hits===5?'KUSURSUZ SERİ':'TUR TAMAMLANDI');
   put(conflictStep,(own?.hits??0)+'/5 DOĞRU');
   const key=current.code+':'+current.number+':'+current.deadline;
   if(conflictKey!==key){
    conflictKey=key;revealConflict(own,key);
   }
   return;
  }
  const phase=challenge.phase,q=challenge.question;
  const active=phase==='lit'&&Array.isArray(challenge.options)&&t<challenge.endsAt&&!document.hidden;
  conflict.dataset.phase=phase;
  const locked=!active||Boolean(press)||sending||!socket.connected;
  const key=current.code+':'+current.number+':'+challenge.startsAt+':'+q+':'+phase+':'+active+':'+(challenge.questionToken??'');
  conflictResult.hidden=true;conflictStimulus.toggleAttribute('hidden',!active);conflictOptions.hidden=!active;
  put(conflictStep,q+' / '+challenge.count+' SORU');
  if(conflictKey!==key){
   conflictKey=key;
   conflictProgress.replaceChildren(...Array.from({length:challenge.count},(_,i)=>{
    const cell=node('span',String(i+1));cell.dataset.state=i+1<q?'finished':i+1===q?'current':'waiting';return cell;
   }));
   if(active){
    conflictCleared=false;
    conflictShape.setAttribute('d',conflictPaths[challenge.shape]);
    conflictShape.setAttribute('fill',conflictPalette[challenge.shapeColor][1]);
    conflictWord.setAttribute('fill',conflictPalette[challenge.ink][1]);
    conflictWord.setAttribute('y',challenge.shape==='triangle'?'117':'96');
    put(conflictWord,conflictPalette[challenge.word][0]);
    conflictButtons.forEach((button,i)=>{
     const color=conflictPalette[challenge.options[i]];
     button.hidden=!color;if(color){button.style.setProperty('--conflict-color',color[1]);button.setAttribute('aria-label',color[0]);}
    });
    conflictOptions.dataset.count=String(challenge.options.length);
   }else clearConflictStimulus();
  }
  const rule=active?(challenge.mode==='shape'?conflictShapeNames[challenge.shape]+' RENGİNİ SEÇ':challenge.mode==='word'?'KELİME NE DİYOR?':'HARFLER NE RENK?'):phase==='prepare'?'HAZIRLAN':'SIRADAKİ SORU';
  put(conflictRule,press&&active?'CEVABIN KAYDEDİLDİ':sending&&active?'GÖNDERİLİYOR':rule);
  for(const b of conflictButtons){const disabled=locked||b.hidden;if(b.disabled!==disabled)b.disabled=disabled;}
  if(active)conflictTimer(challenge,t);else conflictBar.style.transform='scaleX(0)';
  if(!active&&phase==='lit')put(conflictRule,'SÜRE DOLDU');
  const cue=key+':'+Boolean(press);
  if(cue!==conflictCueKey){conflictCueKey=cue;
   const soundKey=current.code+':'+current.number+':'+challenge.startsAt+':'+q+':'+phase+':'+Boolean(press);
   if(soundKey!==conflictSoundKey){conflictSoundKey=soundKey;
    if(!document.hidden&&phase==='prepare'&&challenge.startsAt-t>1000)cupTone(340,420,.07,.022);
    else if(active&&!press&&t-challenge.answerStartsAt<300)cupTone(620,800,.075,.025);
    else if(active&&press)cupTone(440,580,.065,.022);
   }
  }
 }
 async function submitConflict(choice){
  const c=current?.challenge;
  if(c?.game!=='color_conflict'||c.phase!=='lit'||press||sending||!socket.connected||document.hidden||conflictNow()>=c.endsAt||!Array.isArray(c.options)||!Number.isInteger(choice)||choice<0||choice>=c.options.length)return;
  const {code,number}=current,question=c.question,matchToken=c.matchToken,questionToken=c.questionToken;
  const same=()=>current?.code===code&&current.number===number&&current.challenge?.game==='color_conflict'&&current.challenge.question===question&&current.challenge.matchToken===matchToken&&current.challenge.questionToken===questionToken;
  sending=true;
  try{
   const request=emit('action',{round:number,question,choice,matchToken,questionToken});renderStage(serverNow());
   const result=await request;if(same())press=result.press;
  }catch(error){if(same())status(error.message);}
  finally{if(same()){sending=false;renderStage(serverNow());}}
 }
 const changePanel=$('arenaChange'),changeGrid=$('arenaChangeGrid'),changeRule=$('arenaChangeRule'),changeBar=$('arenaChangeBar'),changeReveal=$('arenaChangeReveal');
 const changeIcons=[["Kristal","M32 5 53 23 44 51 32 59 20 51 11 23Z","M11 23H53M32 5 24 23 32 59 40 23Z"],["Taç","M8 19 20 32 32 10 44 32 56 19 50 51H14Z","M14 43H50M20 32 32 38 44 32"],["Roket","M32 5Q51 16 43 40L32 49 21 40Q13 16 32 5ZM21 32 10 46 21 43M43 32 54 46 43 43","M32 15a7 7 0 1 0 .1 0M26 49 32 59 38 49"],["İksir","M24 7H40V23Q55 34 51 47Q47 58 32 58T13 47Q9 34 24 23Z","M24 13H40M15 38Q28 31 49 39M24 45 28 42"],["Robot","M12 20Q12 15 17 15H47Q52 15 52 20V49H12ZM6 26H12V40H6ZM52 26H58V40H52Z","M32 15V7M24 29H25M39 29H40M23 42H41"],["Gezegen","M32 9a23 23 0 1 0 .1 0","M7 40Q-1 30 23 21T58 19Q68 27 44 39T7 40M32 9Q44 24 43 48"],["Hazine","M8 27Q8 13 22 13H42Q56 13 56 27V53H8Z","M8 32H56M18 14V52M46 14V52M28 30H36V41H28Z"],["Konsol","M17 17H47Q56 18 59 42Q60 53 49 49L39 39H25L15 49Q4 53 5 42Q8 18 17 17Z","M18 23V37M11 30H25M43 25H44M49 32H50"],["Kalkan","M32 5 54 13V32Q54 49 32 59 10 49 10 32V13Z","M32 13V49M18 20 32 15 46 20"],["Anahtar","M20 7a14 14 0 1 0 9 25L48 51 57 42 49 34 43 40 34 31A14 14 0 0 0 20 7Z","M20 14a7 7 0 1 0 .1 0"],["Kupa","M19 8H45V31Q45 44 32 44T19 31Z M19 15H8V24Q8 37 20 37M45 15H56V24Q56 37 44 37M32 44V54H17V59H47V54H32","M25 16H39"],["Yıldız","M32 5 40 23 60 25 45 39 49 59 32 48 15 59 19 39 4 25 24 23Z","M32 5V32L49 59M4 25 32 32 60 25"],["Ay","M44 6Q19 12 24 37T57 41Q48 61 26 56Q3 50 7 27Q11 5 44 6Z","M13 29Q15 44 29 48"],["Güneş","M32 4 38 15 49 9 49 22 61 25 52 34 58 45 45 46 41 59 32 50 23 59 19 46 6 45 12 34 3 25 15 22 15 9 26 15Z","M32 18a14 14 0 1 0 .1 0"],["Mıknatıs","M8 8H24V35Q24 43 32 43T40 35V8H56V35Q56 59 32 59T8 35Z","M8 22H24M40 22H56"],["Saat","M32 10a23 23 0 1 0 .1 0M25 3H39V10H25Z","M32 20V33L43 39M16 33H18M46 33H48"],["Pusula","M32 6a26 26 0 1 0 .1 0","M42 16 36 36 21 48 27 28Z M27 28 36 36M32 8V13M32 51V56"],["Fener","M22 7H42L45 17 51 24V50L43 58H21L13 50V24L19 17Z","M22 17H42M21 26H43V46H21Z M32 28V44"],["Çapa","M32 6a7 7 0 1 0 .1 0M28 20H36V49Q49 47 52 36L59 38Q55 59 32 59T5 38L12 36Q15 47 28 49Z","M17 25H47"],["Kılıç","M49 5 58 6 57 15 29 43 21 35ZM13 28 36 51 30 57 7 34ZM17 45 23 51 14 60 8 54Z","M49 12 26 35"],["Kask","M8 32Q8 8 32 8T56 32V48L44 56H20L8 48Z","M13 26H51V39H13Z M32 8V26"],["Çan","M32 7Q47 7 47 29L55 45H9L17 29Q17 7 32 7ZM25 48H39Q39 59 32 59T25 48Z","M24 18Q24 13 32 13"],["Kitap","M5 12Q18 7 32 15Q46 7 59 12V53Q45 48 32 57 19 48 5 53Z","M32 15V57M12 23 25 26M12 33 25 36M39 26 52 23M39 36 52 33"],["Kutu","M32 6 58 19V47L32 60 6 47V19Z","M6 19 32 32 58 19M32 32V60M19 12 45 25"],["Kamera","M8 20H20L24 12H40L44 20H56V52H8Z","M32 25a11 11 0 1 0 .1 0M47 26H51"],["Kulaklık","M8 31Q8 6 32 6T56 31V49H44V31H49Q49 14 32 14T15 31H20V49H8Z","M44 49Q44 58 32 58H27"],["Mikrofon","M23 6Q32 1 41 6V33Q32 43 23 33Z M14 25H19V33Q19 46 32 46T45 33V25H50V33Q50 51 32 51T14 33Z","M23 16H41M23 24H41M32 51V59M22 59H42"],["Zar","M8 8H56V56H8Z","M18 18H19M45 18H46M32 32H33M18 45H19M45 45H46"],["Piyon","M32 7a11 11 0 1 0 .1 0M24 29H40Q39 42 49 49V57H15V49Q25 42 24 29Z","M20 49H44"],["Ampul","M32 5Q53 5 53 24Q53 36 42 44V52H22V44Q11 36 11 24Q11 5 32 5ZM24 55H40V60H24Z","M26 44V29L20 23M38 44V29L44 23M26 29H38"],["Şimşek","M35 3 10 35H28L25 61 55 25H37Z","M35 3 28 35 55 25"],["Yaprak","M7 53Q0 9 55 5Q64 52 22 56Z","M7 53 48 13M20 40 18 23M32 29 48 31"],["Mantar","M5 31Q5 6 32 6T59 31Z M24 31H40L44 57H20Z","M18 16a5 5 0 1 0 .1 0M40 14a6 6 0 1 0 .1 0M29 24H30"],["Balık","M7 32Q19 10 42 20L58 10V54L42 44Q19 54 7 32Z","M18 29H19M35 21Q28 32 35 43"],["Elmas yüzük","M32 27a15 15 0 1 0 .1 0M19 10 25 3H39L45 10 32 27Z","M19 10H45M25 3 32 27 39 3"],["Şişe","M25 6H39V22L49 31V57H15V31L25 22Z","M25 12H39M15 39H49M15 48H49"],["Çiçek","M32 21Q17 0 14 17Q0 19 17 32Q0 45 14 47Q17 64 32 43Q47 64 50 47Q64 45 47 32Q64 19 50 17Q47 0 32 21Z","M32 25a7 7 0 1 0 .1 0"],["Alev","M34 4Q44 17 40 27Q49 24 51 16Q64 35 53 51Q44 62 32 60Q5 58 10 35Q12 23 23 14Q21 29 29 30Q38 16 34 4Z","M32 35Q18 50 32 56Q44 54 37 44Z"],["Kum saati","M12 5H52V12H47V21L36 32 47 43V52H52V59H12V52H17V43L28 32 17 21V12H12Z","M17 12H47M17 52H47M23 47 32 38 41 47"],["UFO","M18 25Q18 9 32 9T46 25Q59 27 61 36Q61 48 32 48T3 36Q5 27 18 25Z","M18 25H46M8 37Q32 45 56 37M18 36H19M32 39H33M45 36H46"]];
 const changePalette=['#b184ff','#f6d64e','#51b8ff','#50e6a0','#fa567c','#ff9549'];
 const changeKindNames={object:'Nesne değişimi',color:'Renk değişimi',direction:'Yön değişimi'};
 const changeColorNames=['mor','sarı','mavi','yeşil','kırmızı','turuncu'];
 const changeTiles=Array.from({length:6},(_,i)=>{
  const b=node('button','');b.type='button';b.disabled=true;
  b.onpointerdown=e=>{if(e.isPrimary&&e.button===0&&!b.disabled){e.preventDefault();void submitChange(i);}};
  b.onclick=e=>{if(!b.disabled&&(e.detail===0||!window.PointerEvent))void submitChange(i);};
  return b;
 });
 changeGrid.append(...changeTiles);
 let changeKey='',changeClock=null,changeReviewKey='',changeSoundKey='',changeTilesCleared=true;
 function updateChangeClock(data){
  if(data.challenge?.game!=='change_detect'){changeClock=null;return;}
  const localAt=performance.now(),key=data.code+':'+data.number+':'+data.challenge.startsAt;
  const previous=changeClock?.key===key?changeClock.serverAt+Math.max(0,localAt-changeClock.localAt):data.serverTime;
  changeClock={key,localAt,serverAt:Math.max(previous,data.serverTime)};
 }
 function changeNow(t=serverNow()){return changeClock?changeClock.serverAt+Math.max(0,performance.now()-changeClock.localAt):t;}
 function changeArt(item,slot){
  const icon=changeIcons[item?.id];if(!icon)return '';
  const color=changePalette[item.color],g='change-gradient-'+slot;
  const scale=.95,angle=item.direction*90;
  return '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="'+g+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff"/><stop offset=".34" stop-color="'+color+'"/><stop offset=".78" stop-color="'+color+'"/><stop offset="1" stop-color="#342448"/></linearGradient></defs><g transform="translate(32 32) rotate('+angle+') scale('+scale+') translate(-32 -32)"><path d="'+icon[1]+'" transform="translate(0 2)" fill="#100b20" stroke="#100b20" stroke-width="3" stroke-linejoin="round"/><path d="'+icon[1]+'" fill="url(#'+g+')" stroke="#2a2146" stroke-width="1.7" stroke-linejoin="round"/><path d="'+icon[2]+'" fill="none" stroke="#201b38" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
 }
 function changeItemLabel(item){return changeIcons[item.id][0]+', '+changeColorNames[item.color]+', yön '+(item.direction*90)+' derece';}
 function clearChangeTiles(){
  changeKey='';
  if(changeTilesCleared)return;
  changeTilesCleared=true;
  for(const b of changeTiles){if(b.firstChild)b.replaceChildren();b.disabled=true;b.removeAttribute('aria-label');delete b.dataset.state;}
  changeKey='';
 }
 function changeWindowFor(c){
  if(!c||c.game!=='change_detect')return null;
  if(c.phase==='preview')return [c.previewStartsAt,c.previewEndsAt];
  if(c.phase==='change_gap')return [c.gapStartsAt,c.gapEndsAt];
  if(c.phase==='lit')return [c.answerStartsAt,c.endsAt];
  if(c.phase==='prepare')return [c.startsAt-2000,c.startsAt];
  return null;
 }
 function paintChangeTimer(c,t){
  const range=changeWindowFor(c);if(!range)return false;
  const ratio=Math.max(0,Math.min(1,(range[1]-t)/(range[1]-range[0])));
  changeBar.style.transform='scaleX('+ratio+')';
  if(ratio===0&&(c.phase==='preview'||c.phase==='lit'))clearChangeTiles();
  return ratio>0;
 }
 function changeDifference(a){
  const before=a.before[a.odd],after=a.after[a.odd];
  if(a.kind==='object')return changeIcons[before.id][0]+' → '+changeIcons[after.id][0];
  if(a.kind==='color')return changeColorNames[before.color]+' → '+changeColorNames[after.color];
  if(a.kind==='direction')return before.direction*90+'° → '+after.direction*90+'°';
  return '';
 }
 function changeReview(a,own,key){
  if(changeReviewKey===key)return;
  changeReviewKey=key;changeReveal.dataset.result=own?.kind??'miss';
  const score=node('strong','+'+(own?.points??0)+' PUAN');score.className='change-score';
  const label=node('span',a?changeKindNames[a.kind]:'Tur tamamlandı');label.className='change-review-kind';
  const pair=node('div','');pair.className='change-review-pair';
  if(a){
   for(const [i,name] of ['ÖNCE','SONRA'].entries()){
    const tile=node('div','');tile.className='change-review-tile';
    const item=(i?a.after:a.before)[a.odd],art=node('div','');art.className='change-review-art';art.innerHTML=changeArt(item,'review-'+i);
    art.setAttribute('role','img');art.setAttribute('aria-label',changeItemLabel(item));
    tile.append(node('span',name),art,node('small',changeIcons[item.id][0]));pair.append(tile);
    if(i===0){const arrow=node('span','→');arrow.className='change-review-arrow';arrow.setAttribute('aria-hidden','true');pair.append(arrow);}
   }
  }
  const detail=node('span',a?changeDifference(a):'');detail.className='change-review-difference';
  const stats=node('span',own?.kind==='hit'?'Tepki: '+own.ms+' ms · 95 + '+Math.max(0,own.points-95)+' hız puanı':own?.kind==='wrong'?'Seçimin: '+(own.choice+1)+'. kutu · Doğru: '+(a?.odd+1)+'. kutu':own?.kind==='early'?'Çok erken cevap':'Cevap verilmedi');stats.className='change-review-stats';
  changeReveal.replaceChildren(score,label,pair,detail,stats);
  if(own?.kind==='hit'){cupTone(523,659,.11,.03);cupTone(659,784,.14,.03,.09);if(own.points===100)cupTone(784,1046,.17,.03,.19);}
  else cupTone(330,220,.13,.024);
 }
 function changeCue(c,t){
  if(!c||document.hidden)return;
  const key=current.code+':'+current.number+':'+c.startsAt+':'+c.phase+':'+Boolean(press);
  if(changeSoundKey===key)return;
  changeSoundKey=key;
  if(c.phase==='prepare'&&c.startsAt-t>1000)cupTone(330,420,.08,.02);
  else if(c.phase==='preview'&&t-c.previewStartsAt<400)cupTone(480,620,.09,.023);
  else if(c.phase==='change_gap'&&t-c.gapStartsAt<250)cupTone(420,300,.07,.018);
  else if(c.phase==='lit'&&press)cupTone(440,580,.065,.022);
  else if(c.phase==='lit'&&t-c.answerStartsAt<400)cupTone(620,800,.09,.026);
 }
 function renderChange(t,c){
  changePanel.hidden=false;changeReveal.hidden=!!c;changePanel.dataset.phase=c?.phase??'summary';
  const own=current.players.find(x=>x.username===current.you)?.reaction;
  const range=changeWindowFor(c),active=c&&!document.hidden&&Array.isArray(c.objects)&&range&&t<range[1];
  const board=c?(active?c.objects:null):current.changeAnswer?.after;
  const key=current.code+':'+current.number+':'+(c?.phase??'summary')+':'+(board?JSON.stringify(board):'blank');
  if(changeKey!==key){
   changeKey=key;changeTilesCleared=!board;
   changeTiles.forEach((b,i)=>{
    const item=board?.[i];b.innerHTML=item?changeArt(item,i):'';
    if(item)b.setAttribute('aria-label',(i+1)+'. nesne: '+changeItemLabel(item));else b.removeAttribute('aria-label');
    delete b.dataset.state;
    if(!c&&current.changeAnswer?.odd===i)b.dataset.state='correct';
    else if(!c&&own?.choice===i)b.dataset.state='wrong';
   });
  }
  const locked=!active||c.phase!=='lit'||!!press||sending||!socket.connected;
  changeTiles.forEach((b,i)=>{if(b.disabled!==locked)b.disabled=locked;if(c){if(press?.choice===i&&active)b.dataset.state='selected';else delete b.dataset.state;}});
  const rule=!c?(own?.kind==='hit'?'DOĞRU TESPİT!':own?.kind==='wrong'?'YANLIŞ TESPİT':own?.kind==='early'?'ÇOK ERKEN':'SÜRE DOLDU'):c.phase==='prepare'?'HAZIRLAN':c.phase==='change_gap'?'GÖRÜNTÜ DEĞİŞİYOR':c.phase==='preview'?(active?'NESNELERİ AKLINDA TUT':'GÖRÜNTÜ DEĞİŞİYOR'):!active?'SÜRE DOLDU':press?'CEVABIN KAYDEDİLDİ':sending?'GÖNDERİLİYOR':'HANGİ NESNE DEĞİŞTİ?';
  if(changeRule.textContent!==rule)changeRule.textContent=rule;
  if(!c){changeReview(current.changeAnswer,own,current.code+':'+current.number+':'+current.deadline);changeBar.style.transform='scaleX(0)';}
  else {if(changeReveal.firstChild)changeReveal.replaceChildren();changeReviewKey='';paintChangeTimer(c,t);changeCue(c,t);}
  return range?Math.max(0,Math.ceil((range[1]-t)/1000)):0;
 }
 async function submitChange(choice){
  const c=current?.challenge;
  if(c?.game!=='change_detect'||c.phase!=='lit'||document.hidden||!socket.connected||press||sending||changeNow()>=c.endsAt||!c.changeToken||!c.matchToken||!Array.isArray(c.objects)||!Number.isInteger(choice)||choice<0||choice>=c.objects.length)return;
  const {code,number}=current,token=c.changeToken,matchToken=c.matchToken;
  const same=()=>current?.code===code&&current.number===number&&current.challenge?.changeToken===token&&current.challenge?.matchToken===matchToken;
  sending=true;
  try{const request=emit('action',{round:number,choice,changeToken:token,matchToken});renderStage(serverNow());const result=await request;if(same())press=result.press;}
  catch(error){if(same())status(error.message);}
  finally{if(same()){sending=false;renderStage(serverNow());}}
 }
 const huntPanel=$('arenaHunt'),huntGrid=$('arenaHuntGrid'),huntRule=$('arenaHuntRule'),huntStep=$('arenaHuntStep'),huntBar=$('arenaHuntBar'),huntResult=$('arenaHuntResult'),huntProgress=$('arenaHuntProgress');
 const huntHistory=new Map();let huntKey='',huntAnchor=null,huntResultKey='',huntAudioKey='',huntPending=null;
 function updateHuntAnchor(data){
  const c=data.challenge;if(c?.game!=='target_hunt'){huntAnchor=null;return;}
  const local=performance.now(),key=data.code+':'+data.number+':'+c.startsAt;
  const prior=huntAnchor?.key===key?huntAnchor.server+Math.max(0,local-huntAnchor.local):data.serverTime;
  huntAnchor={key,local,server:Math.max(prior,data.serverTime)};
 }
 function huntNow(t=serverNow()){return huntAnchor?huntAnchor.server+Math.max(0,performance.now()-huntAnchor.local):t;}
 function clearHunt(){huntKey='';huntGrid.replaceChildren();huntBar.style.transform='scaleX(0)';}
 function huntBlank(e){
  const r=huntGrid.getBoundingClientRect();if(!r.width||!r.height)return;
  const clamp=v=>Math.max(0,Math.min(100,v));
  void submitHunt('miss',{x:clamp((e.clientX-r.left)/r.width*100),y:clamp((e.clientY-r.top)/r.height*100)});
 }
 huntGrid.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){e.preventDefault();huntBlank(e);}});
 huntGrid.addEventListener('click',e=>{if(!window.PointerEvent&&e.detail>0)huntBlank(e);});
 function huntButton(pos,kind){
  const b=node('button','');b.type='button';b.className='hunt-orb';b.dataset.kind=kind;b.style.left=pos.x+'%';b.style.top=pos.y+'%';b.setAttribute('aria-label',kind==='target'?'Hedef':'Tuzak');
  b.append(node('span',kind==='target'?'':'×'));
  const tap=e=>{const r=b.getBoundingClientRect();const aim=e.detail===0&&e.type==='click'?{x:.8,y:0}:{x:(e.clientX-r.left-r.width/2)/(r.width/2),y:(e.clientY-r.top-r.height/2)/(r.height/2)};if(Math.hypot(aim.x,aim.y)<=1)void submitHunt(kind,aim);else huntBlank(e);};
  b.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.isPrimary&&e.button===0&&!b.disabled){e.preventDefault();tap(e);}});b.onclick=e=>{e.stopPropagation();if(!b.disabled&&(e.detail===0||!window.PointerEvent))tap(e);};return b;
 }
 function huntBurst(last){
  if(!last?.pos)return;
  const e=node('div','');e.className='hunt-burst';e.dataset.grade=last.grade;e.style.left=last.pos.x+'%';e.style.top=last.pos.y+'%';
  const ring=node('i','');ring.className='hunt-ripple';e.append(ring);
  const label=node('strong',last.kind==='wrong'?(last.grade==='miss'?'BOŞ ATIŞ!':'TUZAK'):(last.grade==='perfect'?'PERFECT!':last.grade==='great'?'GREAT!':'HIT!')+(Number.isFinite(last.delta)?' +'+last.delta:''));label.className='hunt-float';e.append(label);
  for(let i=0;i<8;i++){const spark=node('i','');spark.className='hunt-spark';spark.style.setProperty('--angle',(i*45)+'deg');e.append(spark);}
  huntGrid.append(e);e.addEventListener('animationend',ev=>{if(ev.target===e)e.remove();});while(huntGrid.querySelectorAll('.hunt-burst').length>5)huntGrid.querySelector('.hunt-burst').remove();return e;
 }
 function paintHuntRace(c){
  const rows=(current.huntRace||[]).slice().sort((a,b)=>b.points-a.points||b.hits-a.hits);
  const key=JSON.stringify(rows);if(huntProgress.dataset.key===key)return;huntProgress.dataset.key=key;
  huntProgress.replaceChildren(...rows.map((r,i)=>{const e=node('div','');e.className='hunt-racer';e.dataset.own=String(r.username===current.you);e.append(node('span',String(i+1)),node('strong',r.username),node('small',r.hits+' isabet'),node('b',String(r.points)));return e;}));
 }
 function paintHuntResult(own){
  const key=current.code+':'+current.number+':'+current.deadline;if(huntResultKey===key)return;huntResultKey=key;
  const score=node('strong','+'+(own?.points??0)+' PUAN');score.className='hunt-score';const title=node('span','TUR TAMAMLANDI');title.className='hunt-result-title';
  const list=node('div','');list.className='hunt-final-stats';for(const [label,value] of [['İsabet',own?.hits??0],['Yanlış',own?.wrong??0],['En iyi kombo',own?.bestCombo??0],['Tam merkez',own?.perfect??0],['İyi isabet',own?.great??0],['Dış halka',own?.outer??0]]){const r=node('div','');r.append(node('small',label),node('strong',String(value)));list.append(r);}huntResult.replaceChildren(score,title,list);
  if(!document.hidden){cupTone(523,659,.12,.025);cupTone(659,784,.14,.025,.1);}
 }
 function renderHunt(t,c){
  huntPanel.hidden=false;huntPanel.dataset.phase=c?.phase??'summary';huntResult.hidden=!!c;huntGrid.hidden=!c;
  const own=current.players.find(p=>p.username===current.you)?.reaction;
  const active=c?.phase==='lit'&&!document.hidden&&t<c.endsAt&&!!c.target&&!!c.targetToken;
  const key=current.code+':'+current.number+':'+(active?c.targetToken:'blank');
  if(huntKey!==key){huntKey=key;for(const b of huntGrid.querySelectorAll('button'))b.remove();if(!active)huntGrid.replaceChildren();if(active&&huntPending?.token!==c.targetToken){huntGrid.append(huntButton(c.target,'target'));if(c.trap)huntGrid.append(huntButton(c.trap,'trap'));}}
  for(const b of huntGrid.querySelectorAll('button'))b.disabled=!active||sending||!socket.connected;
  const rule=!c?'TUR TAMAMLANDI':c.phase==='prepare'?'HAZIRLAN':!active?'SÜRE DOLDU':c.last?.kind==='wrong'?(c.last.grade==='miss'?'BOŞ ATIŞ · KOMBO SIFIRLANDI':'KOMBO SIFIRLANDI'):c.combo>=5?'KOMBO ×'+c.combo:'HEDEFLERİ YAKALA';
  if(huntRule.textContent!==rule)huntRule.textContent=rule;
  const step=c?(c.points??0)+' PUAN · '+(c.hits??0)+' İSABET':'15 SANİYE';if(huntStep.textContent!==step)huntStep.textContent=step;
  huntBar.style.transform='scaleX('+(active?Math.max(0,Math.min(1,(c.endsAt-t)/15000)):0)+')';
  if(c){paintHuntRace(c);if(c.last){const audio=current.code+':'+current.number+':'+c.startsAt+':'+c.last.step;if(huntAudioKey!==audio&&!document.hidden){huntAudioKey=audio;const predicted=huntPending?.step===c.last.step&&huntPending?.roundKey===current.code+':'+current.number+':'+c.startsAt;if(predicted){const label=huntPending.effect?.querySelector('.hunt-float');if(label&&c.last.kind==='hit')label.textContent=(c.last.grade==='perfect'?'PERFECT!':c.last.grade==='great'?'GREAT!':'HIT!')+' +'+c.last.delta;huntPending=null;}else{if(active)huntBurst(c.last);if(c.last.kind==='hit')cupTone(c.last.grade==='perfect'?660:480,c.last.grade==='perfect'?990:720,.065,.023);else cupTone(300,180,.12,.025);}if(active){huntStep.classList.remove('hunt-score-pop');void huntStep.offsetWidth;huntStep.classList.add('hunt-score-pop');}}}}
  else{huntProgress.replaceChildren();delete huntProgress.dataset.key;paintHuntResult(own);}
  const end=c?.phase==='prepare'?c.startsAt:c?.endsAt;return Number.isFinite(end)?Math.max(0,Math.ceil((end-t)/1000)):0;
 }
 async function submitHunt(choice,aim){
  const c=current?.challenge;if(c?.game!=='target_hunt'||c.phase!=='lit'||document.hidden||sending||!socket.connected||huntNow()>=c.endsAt||!c.targetToken||!c.matchToken||(choice==='trap'&&!c.trap))return;
  const {code,number}=current,targetToken=c.targetToken,matchToken=c.matchToken;
  const same=()=>current?.code===code&&current.number===number&&current.challenge?.targetToken===targetToken&&current.challenge?.matchToken===matchToken;
  sending=true;
  const distance=Math.hypot(aim.x,aim.y),grade=choice==='miss'?'miss':choice==='trap'?'trap':distance<=.28?'perfect':distance<=.65?'great':'outer';
  const predicted={kind:choice==='target'?'hit':'wrong',grade,pos:choice==='miss'?aim:choice==='trap'?c.trap:c.target};
  const pending={token:targetToken,step:c.step,roundKey:code+':'+number+':'+c.startsAt,effect:null};
  huntPending=pending;
  for(const b of huntGrid.querySelectorAll('button'))b.remove();
  pending.effect=huntBurst(predicted);
  if(choice==='target')cupTone(grade==='perfect'?660:480,grade==='perfect'?990:720,.065,.023);else cupTone(300,180,.12,.025);
  try{await emit('action',{round:number,choice,targetToken,matchToken,aim});}
  catch(error){if(same()&&huntPending===pending){huntPending=null;pending.effect?.remove();huntKey='';sending=false;status(error.message);renderStage(serverNow());}}
  // Keep the consumed target locked until the authoritative next snapshot arrives.
 }
 const apIntro=$('apIntro'),apRound=$('apRound'),apGame=$('apGame'),apCount=$('apCount');
 let apRoundKey='',apNumber=null;
 function paintPremiumIntro(t){
  const c=current?.challenge;
  const remaining=c?.startsAt-t;
  const visible=current?.phase==='round'&&c?.phase==='prepare'&&remaining>0;
  apIntro.hidden=!visible;
  if(!visible){apRoundKey='';apNumber=null;return;}
  const key=current.code+':'+current.number+':'+c.startsAt;
  if(apRoundKey!==key){
   apRoundKey=key;apNumber=null;
   apRound.textContent=(current.number===1?'MAÇ BAŞLIYOR · ':'SIRADAKİ OYUN · ')+'TUR '+current.number+' / '+current.settings.rounds;
   apGame.textContent=gameTitle(current.game);
  }
  const n=Math.ceil(remaining/1000);
  if(n!==apNumber){apNumber=n;apCount.textContent=String(n);apCount.getAnimations?.().forEach(a=>a.cancel());if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)apCount.animate?.([{transform:'scale(.8)',opacity:.4},{transform:'scale(1)',opacity:1}],{duration:220,easing:'ease-out'});}
 }
 const apPerformance=$('apPerformance'),apPerformanceLabel=$('apPerformanceLabel'),apPerformanceDetail=$('apPerformanceDetail'),apPerformancePoints=$('apPerformancePoints');
 let apPerformanceKey='',apComboKey='',apComboMilestone=0;
 function animatePremium(element,frames,duration){
  if(document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  element.getAnimations?.().forEach(a=>a.cancel());
  element.animate?.(frames,{duration,easing:'ease-out'});
 }
 function paintPremiumPerformance(){
  const c=current?.challenge;
  if(current?.phase==='round'&&current.game==='target_hunt'&&c?.phase==='lit'){
   const key=current.code+':'+current.number+':'+c.startsAt;
   if(key!==apComboKey){apComboKey=key;apComboMilestone=0;}
   const combo=Number.isFinite(c.combo)?c.combo:0;
   const milestone=Math.floor(combo/5);
   if(milestone>apComboMilestone&&milestone>0){
    animatePremium(huntRule,[{transform:'scale(.94)',filter:'brightness(1)'},{transform:'scale(1.08)',filter:'brightness(1.45)'},{transform:'none',filter:'none'}],360);
   }
   apComboMilestone=milestone;
  }else{apComboKey='';apComboMilestone=0;}
  const r=current?.phase==='summary'?current.players.find(p=>p.username===current.you)?.reaction:null;
  if(!r){apPerformance.hidden=true;apPerformanceKey='';return;}
  const key=current.code+':'+current.number+':'+current.game;
  if(apPerformanceKey===key)return;
  apPerformanceKey=key;
  let label=r.kind==='hit'?'BAŞARILI':r.kind==='early'?'ERKEN TIKLAMA':r.kind==='wrong'?'YANLIŞ CEVAP':'SÜRE DOLDU',detail='',tone=r.kind==='hit'?'good':'neutral';
  switch(current.game){
   case 'target_hunt':{
    label='HEDEF AVI';detail=(r.hits??0)+' isabet · ×'+(r.bestCombo??0)+' en iyi kombo';
    if((r.perfect??0)>0)detail+=' · '+r.perfect+' tam merkez';
    if((r.bestCombo??0)>=10)tone='elite';break;
   }
   case 'color_conflict':label='RENK ÇATIŞMASI';detail=(r.hits??0)+'/5 doğru';if(r.hits===5)tone='elite';break;
   case 'number_memory':label='SAYI HAFIZASI';detail=Number.isFinite(r.matches)?r.matches+' doğru hane':'Cevap yok';break;
   case 'timing':if(Number.isFinite(r.errorMs)){detail=Math.abs(r.errorMs)+' ms sapma';if(r.grade==='S'){label='ÜSTÜN HASSASİYET';tone='elite';}else if(r.grade)detail+=' · '+r.grade+' derece';}break;
   case 'reflex':if(r.kind==='hit'&&Number.isFinite(r.ms)){detail=r.ms+' ms';if(r.grade==='S'){label='ELİT REFLEKS';tone='elite';}else if(r.grade)detail+=' · '+r.grade+' derece';}break;
   default:if(r.kind==='hit'&&Number.isFinite(r.ms))detail=r.ms+' ms';break;
  }
  apPerformance.dataset.tone=tone;
  apPerformanceLabel.textContent=label;apPerformanceDetail.textContent=detail;apPerformanceDetail.hidden=!detail;
  apPerformancePoints.textContent='+'+(r.points??0)+' PUAN';apPerformance.hidden=false;
  animatePremium(apPerformance,[{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],300);
 }
 function renderStage(t){
  paintPremiumIntro(t);
  paintPremiumPerformance();
  if(!current)return;
  if(current.phase==='final'){
   huntPanel.hidden=true;clearHunt();
   if(!changePanel.hidden){changePanel.hidden=true;clearChangeTiles();changeReveal.replaceChildren();changeReviewKey='';}
   if(!conflict.hidden){clearConflictStimulus();conflict.hidden=true;conflictKey='';}
   $('arenaReturnClock').textContent='Lobiye dönüş '+Math.max(0,Math.ceil((current.deadline-t)/1000))+' sn';return;
  }
  if(current.phase==='lobby'||current.phase==='countdown'){huntPanel.hidden=true;clearHunt();if(!changePanel.hidden){changePanel.hidden=true;clearChangeTiles();changeReveal.replaceChildren();changeReviewKey='';}if(!conflict.hidden){clearConflictStimulus();conflict.hidden=true;conflictKey='';}return;}
  const {challenge,number,settings,game}=current;
  if(game==='timing'&&challenge?.phase==='lit')t=timingNow(t);
  if(game==='number_memory'&&challenge)t=memoryNow(t);
  if(game==='color_conflict'&&challenge)t=conflictNow(t);
  if(game==='change_detect'&&challenge)t=changeNow(t);
  if(game==='target_hunt'&&challenge)t=huntNow(t);
  const title=$('arenaRoundTitle'),prompt=$('arenaPrompt'),clock=$('arenaClock');
  const update=(element,value)=>{if(element.textContent!==value)element.textContent=value;};
  reflex.hidden=game!=='reflex';
  const reflexSummary=game==='reflex'&&!challenge&&current.phase==='summary';
  reflex.classList.toggle('reflex-revealing',reflexSummary);
  if(!reflexSummary){reflexScorecard.hidden=true;reflexGrade.hidden=true;delete reflex.dataset.grade;}
  if(game!=='color')colors.hidden=true;
  if(game!=='length')length.hidden=true;
  if(game!=='cups'&&!cups.hidden){cups.hidden=true;invalidateCupSize();}
  if(game!=='timing')timing.hidden=true;
  if(game!=='number_memory'&&!memory.hidden)clearMemory();
  if(game!=='target_hunt'&&!huntPanel.hidden){huntPanel.hidden=true;clearHunt();}
  if(game!=='change_detect'&&!changePanel.hidden){changePanel.hidden=true;clearChangeTiles();changeReveal.replaceChildren();changeReviewKey='';}
  if(game!=='color_conflict'&&!conflict.hidden){conflict.hidden=true;clearConflictStimulus();conflictKey='';}
  if(!challenge){
   clock.textContent=current.deadline?Math.max(0,Math.ceil((current.deadline-t)/1000))+' sn':'';
   update(title,'Tur '+number+' sonuçları');
   if(game==='target_hunt'){renderHunt(t,null);update(prompt,'Yeşil hedefleri yakala, kırmızı tuzaklardan kaçın.');
   }else if(game==='change_detect'){
    renderChange(t,null);update(prompt,'Değişen nesne işaretlendi.');
   }else if(game==='color_conflict'){
    renderConflict(t,null);const own=current.players.find(p=>p.username===current.you)?.reaction;
    update(prompt,(own?.hits??0)+' / 5 doğru · '+(own?.points??0)+' puan');
   }else if(game==='number_memory'){
    const answer=current.memorySummary;
    renderMemory(t,null,answer);
    if(answer)update(prompt,'Doğru cevap: '+answer.number.split('').join(' ')+'.');
   }else if(game==='color'){
    const own=current.players.find(player=>player.username===current.you)?.reaction;
    const answer=current.colorAnswer;
    paintColors(answer?.colorImage,{disabled:true,choice:own?.choice,answer:answer?.odd});
     colorReveal(own);
    const result=own?.kind==='hit'?'Doğru cevap · '+own.points+' puan':own?.kind==='early'?'Çok erken seçim · 0 puan':own?.kind==='wrong'?'Yanlış cevap · 0 puan':'Cevap verilmedi · 0 puan';
    update(prompt,result+(answer?' · Farklı renk '+(answer.odd+1)+'. karedeydi.':''));
   }else if(game==='length'){
    const own=current.players.find(player=>player.username===current.you)?.reaction,answer=current.lengthAnswer;
    paintLengths({targetImage:answer?.targetImage,lengthImage:answer?.lengthImage,disabled:true,choice:own?.choice,answer:answer?.odd,
     wrong:own?.kind==='wrong'?own.choice:undefined});
     lengthReveal(own);
    const result=own?.kind==='hit'?'Doğru cevap · '+own.points+' puan':own?.kind==='early'?'Çok erken seçim · 0 puan':own?.kind==='wrong'?'Yanlış cevap · 0 puan':'Cevap verilmedi · 0 puan';
    update(prompt,result+(answer?' · Doğru çubuk '+(answer.odd+1)+'. sıradaydı.':''));
   }else if(game==='cups'){
    const own=current.players.find(player=>player.username===current.you)?.reaction;
    const answer=current.cupsAnswer;
    paintCups(null,t,{disabled:true,choice:own?.choice,answer,own});
    cupPhaseCue('summary',own);
    const result=own?.kind==='hit'?'Doğru cevap · '+own.points+' puan':own?.kind==='wrong'?'Yanlış cevap · 0 puan':'Cevap verilmedi · 0 puan';
    update(prompt,result+(answer===null?'':' · Top '+(answer+1)+'. bardağın altındaydı.'));
   }else if(game==='timing'){
    timing.hidden=false;timingClock.hidden=true;timingClock.textContent='';timingStop.disabled=true;timingStop.dataset.state='result';
    const own=current.players.find(player=>player.username===current.you)?.reaction;
    update(timingTarget,seconds(current.timingTarget,3));
     timingReveal(own,current.timingTarget);
    update(timingLabel,Number.isFinite(own?.ms)?seconds(own.ms,3):'Süre doldu');
     update(timingDetail,Number.isFinite(own?.ms)?'SENİN SÜREN · '+own.grade:'CEVAP YOK');
    update(prompt,Number.isFinite(own?.errorMs)?'Hedeften '+own.errorMs+' ms '+(own.ms<current.timingTarget?'erken':own.ms>current.timingTarget?'geç':'fark')+' · '+own.grade+' · '+own.points+' puan':'Cevap verilmedi · 0 puan');
    }else if(game==='reflex'){
     const own=current.players.find(player=>player.username===current.you)?.reaction;
     reflex.disabled=true;
     setReflexState(own?.kind==='hit'?'hit':own?.kind==='early'?'early':'miss');
     const grade=own?.kind==='hit'&&reflexGradeText[own.grade]?own.grade:'';
     reflexGrade.hidden=!grade;
     if(grade){update(reflexGrade,grade);reflex.dataset.grade=grade;}else delete reflex.dataset.grade;
     reflexReveal(own);
     update(reflexLabel,own?.kind==='hit'?own.ms+' ms':own?.kind==='early'?'ERKEN!':'SÜRE DOLDU');
     update(reflexDetail,grade?reflexGradeText[grade]+' · '+own.points+' PUAN':(own?.points||0)+' PUAN');
     if(own?.kind==='hit'&&Number.isInteger(own.base)&&Number.isInteger(own.bonus)){
      reflexScorecard.hidden=false;
      update($('arenaReflexBase'),own.base+' / 80');
      update($('arenaReflexBonus'),'+'+own.bonus+' / 20');
      update($('arenaReflexTotal'),own.points+' / 100');
      }else reflexScorecard.hidden=true;
     update(prompt,own?.kind==='hit'?'Tepkin kaydedildi.':own?.kind==='early'?'Yeşil sinyalden önce tepki verdin.':'Bu turda tepki verilmedi.');
    }else update(prompt,'En hızlı geçerli tepki 100 puan alır.');
   return;
  }
  const lit=challenge.phase==='lit';
  const expired=challenge.endsAt!==null&&t>=challenge.endsAt;
  const ready=challenge.phase!=='prepare';
  update(title,gameTitle(game)+(['cups','reflex','color','length','timing','number_memory','color_conflict','change_detect','target_hunt'].includes(game)?' · Uzman':'')+' · '+number+'/'+settings.rounds);
  if(game==='target_hunt'){const remaining=renderHunt(t,challenge);update(clock,remaining+' sn');update(prompt,'Hedefleri yakala, kırmızı tuzaklardan kaçın.');if(challenge.phase==='lit'&&t<challenge.endsAt&&!document.hidden&&!stageFrame)stageFrame=requestAnimationFrame(animateStage);return;}
  if(game==='change_detect'){
   const remaining=renderChange(t,challenge);update(clock,remaining+' sn');update(prompt,challenge.phase==='preview'?'İlk ekrandaki nesneleri hatırla.':challenge.phase==='lit'?'Değişen nesneye dokun.':'');
   if(remaining>0&&!document.hidden&&!stageFrame)stageFrame=requestAnimationFrame(animateStage);return;
  }
  if(game==='color_conflict'){
   renderConflict(t,challenge);
   const end=challenge.phase==='prepare'?challenge.startsAt:challenge.phase==='lit'?challenge.endsAt:challenge.nextAt;
   update(clock,Number.isFinite(end)?Math.max(0,Math.ceil((end-t)/1000))+' sn':'');
   update(prompt,'Renkleri değil, sorulan kuralı takip et.');
   if(challenge.phase==='lit'&&t<challenge.endsAt&&!document.hidden&&!stageFrame)stageFrame=requestAnimationFrame(animateStage);
   return;
  }
  if(game==='number_memory'){
   const remaining=renderMemory(t,challenge,null);
   if(remaining>0&&!document.hidden&&!stageFrame)stageFrame=requestAnimationFrame(animateStage);
   update(clock,remaining+' sn');
   update(prompt,press?'Cevabın kaydedildi.':lit?(remaining===0?'Süre doldu.':challenge.digits+' haneli sayıyı yaz.'):
    challenge.phase==='preview'?(remaining===0?'Cevap fazı başlıyor.':'Sayıyı aklında tut.'):'Tur başlıyor. İlk hane 0 olabilir.');
   return;
  }
  if(game==='color'){
   const palette=challenge.colorImage;
   clock.textContent=(lit?Math.max(0,Math.ceil((challenge.endsAt-t)/1000)):Math.max(0,Math.ceil((challenge.startsAt-t)/1000)))+' sn';
   paintColors(palette,{disabled:!lit||expired||Boolean(press)||sending||!socket.connected,choice:press?.choice??colorPending,remaining:lit?colorFraction(challenge,t):null});
   update(prompt,press?'Seçimin kaydedildi.':sending?'Seçim gönderiliyor…':expired?'Süre doldu.':ready?'Farklı tondaki kareyi bul.':'Hazırlan.');
    colorCue(press?'answer':expired?'expired':lit?'lit':'prepare');
   return;
  }
  if(game==='length'){
   const preview=challenge.phase==='preview';
   const deadline=preview?challenge.previewEndsAt:lit?challenge.endsAt:challenge.startsAt;
   clock.textContent=Math.max(0,Math.ceil((deadline-t)/1000))+' sn';
   paintLengths({targetImage:preview&&t<deadline?challenge.targetImage:undefined,lengthImage:lit?challenge.lengthImage:undefined,
    disabled:!lit||expired||Boolean(press)||sending||!socket.connected,choice:press?.choice??lengthPending,
    remaining:lengthFraction(challenge,t)});
   update(prompt,press?'Seçimin kaydedildi.':sending?'Seçim gönderiliyor…':expired?'Süre doldu.':preview?'Hedef uzunluğu aklında tut.':lit?'Hedefle aynı uzunluktaki çubuğu bul.':'Hazırlan.');
    lengthCue(press?'answer':expired?'expired':preview?'preview':lit?'lit':'prepare');
   return;
  }
  if(game==='cups'){
   const preview=challenge.phase==='preview',mixing=challenge.phase==='mix';
   clock.textContent=lit?Math.max(0,Math.ceil((challenge.endsAt-t)/1000))+' sn':!ready?Math.max(0,Math.ceil((challenge.startsAt-t)/1000))+' sn':'';
   paintCups(challenge,t,{disabled:!lit||expired||Boolean(press)||sending||!socket.connected,choice:press?.choice??cupPending});
   if(!mixing)cupPhaseCue(challenge.phase);
   update(prompt,press?'Seçimin kaydedildi.':sending?'Seçim gönderiliyor…':expired?'Süre doldu.':preview?'Topun yerini aklında tut.':mixing?'Topu kapatan bardağı takip et.':lit?'Top hangi bardağın altında?':'Tur başlıyor.');
   return;
  }
  if(game==='timing'){
    const preview=challenge.phase==='preview';
     timing.hidden=false;
     timingResult.hidden=true;delete timing.dataset.grade;
     paintTimingClock(challenge,t);
    update(timingTarget,preview&&!document.hidden&&t<challenge.previewEndsAt&&Number.isFinite(challenge.targetMs)?seconds(challenge.targetMs):'—');
    clock.textContent=preview?Math.max(0,Math.ceil((challenge.previewEndsAt-t)/1000))+' sn':!ready?Math.max(0,Math.ceil((challenge.startsAt-t)/1000))+' sn':'';
    const locked=!lit||expired||Boolean(press)||sending||!socket.connected;
     if(timingStop.disabled!==locked)timingStop.disabled=locked;
     const state=press?'result':sending?'pending':expired?'miss':lit?'running':preview?'preview':'waiting';
     if(timingStop.dataset.state!==state)timingStop.dataset.state=state;
    update(timingLabel,press?'KAYDEDİLDİ':sending?'GÖNDERİLİYOR':expired?'SÜRE DOLDU':lit?'DURDUR':preview?'AKLINDA TUT':'HAZIRLAN');
    update(timingDetail,press?'TUR SONUNU BEKLE':lit&&!expired&&!sending?'HİSLERİNE GÜVEN':preview?'HEDEF SÜRE':'');
    update(prompt,press?'Seçimin kaydedildi.':sending?'Seçim gönderiliyor…':expired?'Sonraki turu bekle.':preview?'Hedef süreyi aklında tut.':lit?'Hedef süreye ulaştığını düşündüğünde dokun.':'Tur başlıyor.');
    timingCue(press?'answer':expired?'expired':preview?'preview':lit?'lit':'prepare',lit?Math.max(0,t-challenge.startedAt):0);
    if(lit&&!timingClock.hidden&&!document.hidden&&!stageFrame)stageFrame=requestAnimationFrame(animateStage);
    return;
   }
  clock.textContent=!ready?Math.max(0,Math.ceil((challenge.startsAt-t)/1000))+' sn':'';
   const signal=challenge.signal;
   const reflexState=press?(press.kind==='hit'?'hit':'early'):sending?'pending':expired?'miss':!ready?'prepare':lit?'lit':signal==='red'?'red':signal==='amber'?'amber':'waiting';
   setReflexState(reflexState);
   const locked=!ready||Boolean(press)||sending||expired||!socket.connected;
    if(reflex.disabled!==locked)reflex.disabled=locked;
   const labels={prepare:'HAZIRLAN',waiting:'BEKLE',red:'DUR',amber:'BEKLE',lit:'ŞİMDİ!',pending:'KAYDEDİLİYOR',early:'ERKEN!',miss:'SÜRE DOLDU'};
   update(reflexLabel,press?.kind==='hit'?press.ms+' ms':labels[reflexState]||'BEKLE');
   update(reflexDetail,reflexState==='lit'?'DOKUN':reflexState==='hit'?'TEPKİ KAYDEDİLDİ':reflexState==='early'?'0 PUAN':reflexState==='red'||reflexState==='amber'?'SAHTE SİNYAL':reflexState==='miss'?'0 PUAN':reflexState==='pending'?'':'YEŞİLİ BEKLE');
   update(prompt,press?.kind==='hit'?'Tepkin kaydedildi.':press?.kind==='early'?'Erken tepki · 0 puan.':expired?'Süre doldu.':lit?'Yeşil! Şimdi dokun.':'Yalnızca yeşil sinyalde dokun.');
   reflexCue(reflexState);
 }
 async function submit(choice,reactionMs,answer){
  if(sending||press||!current?.challenge)return;
  const {code,number}=current;
  const sameRound=()=>current?.code===code&&current.number===number;
  const reflexSignal=current.game==='reflex'?(current.challenge.phase==='lit'?current.challenge.signalToken:null):undefined;
  if(current.game==='cups')cupPending=choice;
  if(current.game==='color')colorPending=choice;
  if(current.game==='length')lengthPending=choice;
  sending=true;
  const sendFirst=['reflex','color','length','timing','number_memory'].includes(current.game);
  if(!sendFirst)renderStage(serverNow());
  try{
   const payload=current.game==='reflex'?{round:number,signal:reflexSignal}:current.game==='timing'?{round:number}:['cups','color','length'].includes(current.game)?{round:number,choice}:answer===undefined?{round:number,choice,reactionMs}:{round:number,answer,matchToken:current.challenge.matchToken};
    const request=emit('action',payload);
    if(sendFirst)renderStage(serverNow());
    const result=await request;
   if(sameRound()){
    press=result.press;
    if(current.game==='cups')cupTone(430,580,.07,.025);else if(!['reflex','color','length','timing','number_memory'].includes(current.game))tone(press.kind==='early'?170:520,.15);
   }
  }catch(error){if(sameRound())status(error.message);}
  finally{if(sameRound()){sending=false;cupPending=null;colorPending=null;lengthPending=null;renderStage(serverNow());}}
 }
 for(const event of ['paste','drop','dragover'])memoryInput.addEventListener(event,e=>e.preventDefault());
 memoryInput.addEventListener('beforeinput',event=>{
  if(event.inputType?.startsWith('insertFrom')||event.inputType==='insertReplacementText')event.preventDefault();
 });
 memoryInput.addEventListener('input',()=>{
  memoryInput.value=memoryInput.value.replace(/[^0-9]/g,'').slice(0,memoryInput.maxLength);
  if(current?.game==='number_memory')renderStage(serverNow());
 });
 function applyMemoryKey(key,restoreFocus){
  const c=current?.challenge,t=memoryNow();
  if(key.disabled||press||sending||c?.game!=='number_memory'||c.phase!=='lit'||t>=c.endsAt||!socket.connected)return;
  const value=memoryKeyValue(memoryInput.value,key.dataset.key,c.digits);
  if(value!==memoryInput.value){memoryInput.value=value;renderStage(t);}
  if(restoreFocus&&!memoryInput.disabled&&window.matchMedia('(pointer:fine)').matches)memoryInput.focus({preventScroll:true});
 }
 memoryKeys.forEach(key=>{
  key.onpointerdown=event=>{
   if(event.isPrimary&&event.button===0&&!key.disabled){event.preventDefault();applyMemoryKey(key,event.pointerType==='mouse');}
  };
  key.onclick=event=>{if(event.detail===0||!window.PointerEvent)applyMemoryKey(key,event.detail!==0);};
 });
 memoryForm.onsubmit=event=>{
  event.preventDefault();
  const challenge=current?.challenge;
  if(challenge?.game==='number_memory'&&challenge.phase==='lit'&&!memorySend.disabled&&
     memoryNow()>=challenge.earliestAnswerAt&&memoryNow()<challenge.endsAt&&!/[^0-9]/.test(memoryInput.value)&&memoryInput.value.length===challenge.digits)
   void submit(undefined,undefined,memoryInput.value);
 };
 reflex.onpointerdown=event=>{if(event.isPrimary&&event.button===0&&!reflex.disabled)void submit();};
 reflex.onkeydown=event=>{
  if(event.key!=='Enter'&&event.key!==' ')return;
  event.preventDefault();
  if(!event.repeat&&!reflex.disabled)void submit();
 };
  reflex.onclick=event=>{if(!reflex.disabled&&(event.detail===0||!window.PointerEvent))void submit();};
 timingStop.onpointerdown=event=>{if(event.isPrimary&&event.button===0&&!timingStop.disabled)void submit();};
 timingStop.onkeydown=event=>{
  if(event.key!=='Enter'&&event.key!==' ')return;
  event.preventDefault();
  if(!event.repeat&&!timingStop.disabled)void submit();
 };
 timingStop.onclick=event=>{if(!timingStop.disabled&&(event.detail===0||!window.PointerEvent))void submit();};
 colorButtons.forEach((button,index)=>{
  button.onpointerdown=event=>{if(event.isPrimary&&event.button===0&&!button.disabled)void submit(index);};
  button.onclick=event=>{if(!button.disabled&&(event.detail===0||!window.PointerEvent))void submit(index);};
 });
 cupButtons.forEach((button,index)=>{button.onclick=()=>{if(!button.disabled)submit(index);};});
 function paintPodium(result){
  const podium=$('apPodium'),players=$('apPodiumPlayers');
  const placed=result.cancelled?[]:result.standings.filter(p=>!p.forfeit&&p.rank>=1&&p.rank<=3);
  podium.hidden=!placed.length;
  players.replaceChildren();
  if(!placed.length){window.ArenaCeremony709?.celebrate(podium,result,{live:false});return;}
  const winners=placed.filter(p=>p.rank===1);
  $('apPodiumTitle').textContent=winners.length>1?'ORTAK BİRİNCİLİK':'ARENA ŞAMPİYONU';
  const classic=placed.length===3&&placed.map(p=>p.rank).sort().join(',')==='1,2,3';
  players.dataset.classic=String(classic);
  for(const [i,p] of placed.entries()){
   const card=node('article','');card.className='ap-podium-card';card.dataset.rank=String(p.rank);
   card.style.setProperty('--ap-delay',i*90+'ms');
   const portrait=node('div','');portrait.className='ap-podium-avatar';portrait.dataset.kpAvatar=p.username;portrait.dataset.kpAvatarMode='body';portrait.setAttribute('aria-hidden','true');
   const fallback=node('span',p.username.slice(0,2).toUpperCase());fallback.className='ap-podium-fallback';portrait.append(fallback);
   const medal=node('div',p.rank===1?'♛':'#'+p.rank);medal.className='ap-podium-medal';medal.setAttribute('aria-label',p.rank+'. sıra');
   const name=node('strong','@'+p.username);name.className='ap-podium-name';
   const base=node('div','');base.className='ap-podium-base';
   const points=node('span',p.total+' puan');base.append(name,points);
   card.append(medal,portrait,base);players.append(card);
  }
  window.ArenaCeremony709?.celebrate(podium,result,{reduced:window.matchMedia('(prefers-reduced-motion: reduce)').matches,live:current?.phase==='final'});
  window.KEKIPPortraits?.refresh?.();
 }
 function paintPremiumResults(result){
  const star=$('apStar'),personal=$('apPersonal'),grid=$('apPersonalGrid');
  const valid=result.standings.filter(p=>!p.forfeit);
  const own=result.standings.find(p=>p.username===current?.you);
  const bestHits=Math.max(0,...valid.map(p=>p.hits||0));
  const stars=!result.cancelled&&bestHits>0?valid.filter(p=>p.hits===bestHits):[];
  const starNames=new Set(stars.map(p=>p.username));
  star.hidden=!stars.length;
  star.replaceChildren();
  if(stars.length){
   const icon=node('span','★');icon.className='ap-star-icon';icon.setAttribute('aria-hidden','true');
   const copy=node('div','');copy.append(node('small',stars.length>1?'MAÇIN YILDIZLARI':'MAÇIN YILDIZI'),node('strong',stars.map(p=>'@'+p.username).join(' · ')),node('span',bestHits+' başarılı tur · En fazla başarılı tur'));
   star.append(icon,copy);
  }
  personal.hidden=!own;grid.replaceChildren();
  if(own){
   const total=(own.hits||0)+(own.wrong||0)+(own.early||0)+(own.missed||0);
   const percent=total?Math.round(100*own.hits/total):null;
   const metrics=[
    ['Derece',result.cancelled||own.forfeit?'—':'#'+own.rank],
    ['Toplam puan',String(own.total)],
    ['Başarılı tur',own.hits+' / '+total],
    ['Tur başarı oranı',percent===null?'—':'%'+percent]
   ];
   if(Number.isFinite(own.fastest))metrics.push(['En hızlı cevap',own.fastest+' ms']);
   if(Number.isFinite(own.bestError))metrics.push(['En az sapma',own.bestError+' ms']);
   for(const [label,value] of metrics){const card=node('div','');card.className='ap-personal-stat';card.append(node('span',label),node('strong',value));grid.append(card);}
  }
  return starNames;
 }
 function showResults(result){
  if(!result)return;
  results.hidden=false;
  lastResults.setAttribute('aria-expanded','true');
  if(renderedResult===result.id)return;
  renderedResult=result.id;
  paintPodium(result);
  const stars=paintPremiumResults(result);
  const leaders=result.standings.filter(player=>player.rank===1&&!player.forfeit);
  $('arenaResultsSummary').textContent=result.cancelled?'Maç, yeterli oyuncu kalmadığı için sona erdi.':
   (leaders.length>1?'Birinciliği paylaşanlar · ':'Kazanan · ')+leaders.map(player=>'@'+player.username).join(', ');
  $('arenaStandings').replaceChildren(...result.standings.map((player,index)=>{
   const row=node('li','');
   row.style.setProperty('--arena-reveal-delay',index*85+'ms');
   row.dataset.rank=String(player.rank);row.dataset.self=String(player.username===current?.you);row.dataset.forfeit=String(!!player.forfeit);
   const rank=node('span',player.forfeit?'—':player.rank+'.');rank.className='arena-result-rank';
   const copy=node('div',''),name=node('strong','@'+player.username);
   const hasReflex=result.games.includes('reflex'),hasChoice=result.games.some(game=>game!=='reflex');
   const parts=[player.hits+(hasReflex&&hasChoice?' başarılı':hasChoice?' doğru':' tepki')];
   if(hasChoice)parts.push(player.wrong+' yanlış');
   if(hasReflex)parts.push(player.early+' erken');
   parts.push(player.missed+' kaçan');
   if(player.forfeit)parts.push('Hükmen ayrıldı');
   const detail=node('small',parts.join(' · ')+
     (player.fastest===null?'':' · En hızlı '+player.fastest+' ms')+
     (player.bestError===null?'':' · En az sapma '+seconds(player.bestError,3)));
   if(stars.has(player.username)){const mark=node('span','★');mark.className='ap-result-star';mark.setAttribute('aria-label','Maçın yıldızı');name.append(mark);}
   if(player.username===current?.you){const you=node('span','SEN');you.className='ap-result-you';name.append(you);}
   copy.append(name,detail);
   const score=node('strong',player.total+' puan');score.className='arena-result-score';
   row.append(rank,copy,score);return row;
  }));
 }
 function hideResults(){
  results.hidden=true;lastResults.setAttribute('aria-expanded','false');
  $('arenaReturnClock').textContent='';
 }
 lastResults.onclick=()=>{
  if(!results.hidden){hideResults();return;}
  showResults(current?.results);
  if(!results.hidden){results.scrollIntoView({block:'start'});resultsTitle.focus({preventScroll:true});}
 };
 function showCards(){
  if(!current||!['lobby','final'].includes(current.phase))return;
  for(const matchId of cardQueue){
   cardQueue.delete(matchId);
   if(notified.has(matchId))continue;
   notified.add(matchId);
   if(notified.size>100)notified.delete(notified.values().next().value);
   window.dispatchEvent(new CustomEvent('kekip:match-cards-ready',{detail:{game:'arena',matchId}}));
  }
 }
 socket.on('arena:card',({matchId})=>{
  if(typeof matchId==='string'){cardQueue.add(matchId);showCards();}
 });
 function renderGamePicker(data){
  const key=JSON.stringify(data.availableGames);
  if(key!==catalogKey){
   catalogKey=key;gameNames.clear();
   gameOptions.replaceChildren(...data.availableGames.map(game=>{
    gameNames.set(game.id,game.title);
    const label=node('label',''),input=document.createElement('input');
    input.type='checkbox';input.value=game.id;
    label.className='arena-mode-card';const glyph=node('span','');glyph.className='arena-mode-icon';glyph.setAttribute('aria-hidden','true');const shapes=['<path d="m13 2-8 12h7l-1 8 8-12h-7z"/>','<circle cx="8" cy="9" r="4"/><circle cx="16" cy="15" r="4"/><path d="m14 4 6 3"/>','<path d="M3 7h18M3 17h12M3 5v4m18-4v4M3 15v4m12-4v4"/>','<path d="M4 4h16l-3 15H7z"/><circle cx="12" cy="12" r="2"/>','<circle cx="12" cy="13" r="8"/><path d="M12 13V8m0-6h4m-4 0v3"/>'];const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.8');icon.setAttribute('stroke-linecap','round');icon.setAttribute('stroke-linejoin','round');const title=game.title.toLocaleLowerCase('tr');const iconIndex=title.includes('refleks')?0:title.includes('renk')?1:title.includes('boy')?2:title.includes('bardak')?3:4;icon.innerHTML=shapes[iconIndex];glyph.append(icon);const caption=node('span',game.title);caption.className='arena-mode-name';const check=node('span','✓');check.className='arena-mode-check';check.setAttribute('aria-hidden','true');label.append(input,glyph,caption,check);return label;
   }));
  }
  picker.hidden=data.phase!=='lobby'||data.host!==data.you;
  picker.disabled=savingGames;
  for(const input of gameOptions.querySelectorAll('input'))input.checked=data.settings.games.includes(input.value);
 }
 let previewSent='',previewPending=false,readyPending=false;
 function syncCityPreview(data){
  if(!data.cityLobby||data.phase!=='lobby'||!socket.connected)return;
  const own=data.players.find(p=>p.username===data.you),ch=own?.cityLook?.character;
  if(!ch)return;
  let hair=null,face=null;
  try{hair=JSON.parse(localStorage.getItem('kekip.city.hair.v1')||'{}')?.[ch]||null;face=JSON.parse(localStorage.getItem('kekip.city.face.v1')||'{}')?.[ch]||null;}catch{}
  const payload={hair,face,faceCore:ch==='gece'&&(!!face||!!(hair&&hair.style!=='none'))};
  const key=JSON.stringify([data.code,data.you,ch,payload]);if(previewSent===key||previewPending)return;
  previewPending=true;previewSent=key;
  emit('city-preview',payload).catch(error=>{console.warn('City preview sync',error.message);previewSent='';}).finally(()=>{previewPending=false;});
 }
 function renderCityLobby(data){syncCityPreview(data);window.CityArenaLobby?.render(data,{connected:socket.connected,saving:savingGames,readyPending,ready:()=>{if(readyPending||!current)return;readyPending=true;renderCityLobby(current);run(async()=>{try{await emit('ready',{ready:!current?.players.find(p=>p.username===current.you)?.ready});}finally{readyPending=false;if(current)renderCityLobby(current);}});},start:()=>run(()=>emit('start')),leave:()=>run(async()=>{await emit('leave');location.assign('/party-lab/city.html');}),invite:()=>$('arenaInvite').click(),copyCode:()=>run(async()=>{await navigator.clipboard.writeText(data.code);status('Oda kodu kopyalandı.');})});}
 function refreshStart(data){
  const start=$('arenaStart');
  start.hidden=data.phase!=='lobby'||data.host!==data.you;
  start.disabled=savingGames||data.players.length<2||data.players.some(player=>!player.online||(data.cityLobby&&!player.ready));renderCityLobby(data);
 }
 socket.on('arena:state',data=>{window.KEKIPMotion680?.sync('arena',data,'arenaRoom');
  const entering=!current;
  const previousPhase=current?.phase;
  const apSummary=data.phase==='summary'&&previousPhase==='round'&&current.code===data.code&&current.number===data.number;
  const apPrior=apSummary?[...current.players]:[];
  const apOldRects=new Map();
  if(apSummary&&!document.hidden&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(const [name,card] of playerCards)if(card.item.isConnected)apOldRects.set(name,card.item.getBoundingClientRect());
  }
  const apRank=(list,p)=>1+list.filter(other=>other.total>p.total).length;
  const newRound=data.phase==='round'&&(current?.phase!=='round'||current.number!==data.number);
  if(entering||newRound||current.number!==data.number||current.code!==data.code){press=null;sending=false;cupPending=null;colorPending=null;lengthPending=null;}
  if(newRound||current?.code!==data.code){huntPending=null;huntHistory.clear();huntKey='';huntAudioKey='';huntResultKey='';changeKey='';changeReviewKey='';changeSoundKey='';changeClock=null;cupAudioPhase='';cupAudioCompleted=0;reflexAudioPhase='';reflexResultKey='';colorAudioPhase='';colorResultKey='';lengthAudioPhase='';lengthResultKey='';timingAudioPhase='';timingResultKey='';timingAnchor=null;timingClockClosed=false;memoryAudioPhase='';memoryResultKey='';memoryAnchor=null;memoryPreviewClosed=false;}
  if(data.game==='change_detect'&&data.challenge?.press){press=data.challenge.press;sending=false;}
  if(data.game!=='target_hunt'||data.phase!=='round')huntPending=null;
  if(data.game==='target_hunt'&&data.challenge){if(current?.challenge?.targetToken!==data.challenge.targetToken||current?.challenge?.phase!==data.challenge.phase){press=null;sending=false;}}
  if(data.game==='color_conflict'&&data.challenge){
   if(current?.challenge?.question!==data.challenge.question||current?.challenge?.phase!==data.challenge.phase||current?.challenge?.questionToken!==data.challenge.questionToken){press=null;sending=false;}
   if(data.challenge.press)press=data.challenge.press;
  }else if(data.challenge?.press)press=data.challenge.press;
  updateConflictAnchor(data);updateChangeClock(data);updateHuntAnchor(data);
  updateTimingAnchor(data,performance.now());updateMemoryAnchor(data,performance.now());
  const sampleOffset=data.serverTime-Date.now();
  const mixing=data.challenge?.game==='cups'&&data.challenge.phase==='mix';
  const sameMix=mixing&&current?.challenge?.game==='cups'&&current.challenge.phase==='mix'&&current.code===data.code&&current.number===data.number;
  if(mixing){
   if(!sameMix||!cupsClock)cupsClock={serverAt:data.serverTime,localAt:performance.now()};
   if(!sameMix)offset=sampleOffset;
  }else{cupsClock=null;offset=sampleOffset;}
  // Signal-only snapshots are rendered immediately, without rebuilding avatars or roster.
  const sameReflex=data.phase==='round'&&['reflex','color','length','timing','number_memory','color_conflict','change_detect','target_hunt'].includes(data.game)&&current?.phase==='round'&&current.game===data.game&&current.code===data.code&&current.number===data.number;
  if(sameReflex&&data.host===current.host&&data.you===current.you&&data.cardMatchId===current.cardMatchId&&JSON.stringify(data.players)===JSON.stringify(current.players)){
   current=data;renderStage(serverNow());
   if(!document.hidden&&!stageFrame&&(lengthTimerActive(data.challenge,serverNow())||data.challenge?.game==='color'&&data.challenge.phase==='lit'&&serverNow()<data.challenge.endsAt))stageFrame=requestAnimationFrame(animateStage);
   return;
  }
  // Stream-only updates do not rebuild avatars, roster or result panels.
  if(sameMix&&data.host===current.host&&data.you===current.you&&data.cardMatchId===current.cardMatchId&&JSON.stringify(data.players)===JSON.stringify(current.players)){
   current=data;
   if(!document.hidden&&!stageFrame)stageFrame=requestAnimationFrame(animateStage);
   return;
  }
  if((entering||newRound||data.phase==='lobby'||data.phase==='final')&&!memory.hidden)clearMemory();
  current=data;room.dataset.code=data.code;room.dataset.phase=data.phase;room.hidden=false;$('arenaEntry').hidden=true;window.CityArenaEntry?.sync();
  stage.hidden=['lobby','countdown','final'].includes(data.phase);$('arenaRoomTitle').textContent='Arena lobisi · '+data.code;
  renderGamePicker(data);
  $('arenaRoomInfo').textContent=data.players.length+'/8 oyuncu · '+(data.phase==='lobby'?data.settings.games.length+' mini oyun seçili':(data.game?gameTitle(data.game):data.settings.games.map(gameTitle).join(' · ')));
  const players=[...data.players].sort((a,b)=>b.total-a.total||a.username.localeCompare(b.username));
  const roster=$('arenaPlayers'),inGame=data.phase==='round'||data.phase==='summary';
  const sceneHost=$('arenaScene25');
  if(sceneHost){
   sceneHost.hidden=!inGame;
   if(inGame&&window.KEKIPScene){
    scene25??=window.KEKIPScene.mount(sceneHost,{theme:'arena'});
    scene25.sync(players.map(p=>({id:p.username,username:p.username,self:p.username===data.you,pose:!p.online?'offline':data.phase==='summary'?(p.last>0?'success':'miss'):p.answered?'ready':'idle',reactionKey:data.phase==='summary'?data.code+':'+data.number:'',status:data.phase==='summary'?'+'+p.last:p.answered?'Hazır':''})));
   }else if(scene25){scene25.destroy();scene25=null;}
  }
  const rosterTarget=$(inGame?'arenaInGameRoster':'arenaLobbyRoster');
  if(roster.parentElement!==rosterTarget)rosterTarget.append(roster);
  const displayKey=JSON.stringify([data.phase,players]);
  if(displayKey!==rosterKey){
   const active=new Set(players.map(player=>player.username));
   for(const username of playerCards.keys())if(!active.has(username))playerCards.delete(username);
   const list=$('arenaPlayers');
   players.forEach((player,index)=>{
    let card=playerCards.get(player.username);
    if(!card){
     const item=node('li',''),portrait=node('div',''),info=node('div','');
     portrait.className='arena-player-portrait';
     portrait.dataset.kpAvatar=player.username;
     portrait.dataset.kpAvatarMode='body';
     portrait.setAttribute('aria-hidden','true');
     portrait.append(node('span',player.username.slice(0,2).toUpperCase()));
     info.className='arena-player-info';
     const name=node('strong',''),score=node('span',''),answered=node('span','');
     answered.className='arena-answered';answered.hidden=true;
     const icon=node('i','✓');icon.setAttribute('aria-hidden','true');answered.append(icon,document.createTextNode('Cevap verildi'));
     info.append(name,score,answered);item.append(portrait,info);
     const rank=node('span','');rank.className='ap-rank';rank.hidden=true;
     const gain=node('span','');gain.className='ap-gain';gain.hidden=true;gain.setAttribute('aria-hidden','true');
     portrait.append(rank,gain);
     card={item,name,score,answered,rank,gain};playerCards.set(player.username,card);
    }
    const rank=apRank(players,player),before=apPrior.find(p=>p.username===player.username);
    card.rank.hidden=!inGame;
    card.rank.textContent='#'+rank;
    card.rank.dataset.first=String(rank===1);
    card.rank.setAttribute('aria-label','Sıra '+rank);
    if(data.phase!=='summary'){card.gain.hidden=true;card.gain.textContent='';delete card.gain.dataset.up;}
    if(apSummary){
     const up=before?apRank(apPrior,before)-rank:0;
     const delta=before?Math.max(0,player.total-before.total):0;
     card.gain.hidden=!(delta>0||up>0);
     card.gain.dataset.up=String(up>0);
     card.gain.textContent=(delta>0?'+'+delta+' PUAN':'')+(up>0?(delta>0?' · ':'')+'↑ '+up+' SIRA':'');
     if(!card.gain.hidden&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      card.gain.getAnimations?.().forEach(a=>a.cancel());
      card.gain.animate?.([{transform:'translateY(8px) scale(.85)',opacity:0},{transform:'translateY(-2px) scale(1.06)',opacity:1},{transform:'none',opacity:1}],{duration:420,easing:'ease-out'});
     }
    }
    card.item.dataset.klLeader=String(player.username===data.host);card.item.dataset.online=String(player.online);card.answered.hidden=!player.answered;
    card.name.textContent='@'+player.username+(player.online?'':' · Çevrimdışı');
    const last=player.reaction;
    const reaction=data.game==='target_hunt'&&Number.isFinite(last?.hits)?last.hits+' isabet · ×'+(last.bestCombo??0)+' kombo':data.game==='color_conflict'&&last?.hits!==undefined?last.hits+'/5 doğru':data.game==='number_memory'&&last?.matches!==undefined?last.matches+' doğru hane':data.game==='timing'&&Number.isFinite(last?.errorMs)?last.errorMs+' ms fark · '+last.grade:last?.kind==='hit'?(Number.isFinite(last.ms)?last.ms+' ms':'Başarılı tur')+(data.game==='reflex'&&last.grade?' · '+last.grade:''):last?.kind==='early'?'Erken tıklama':last?.kind==='wrong'?'Yanlış cevap':'Süre doldu';
    card.score.textContent=data.phase==='lobby'?(player.online?'Bağlandı':'Çevrimdışı'):(data.phase==='summary'&&last?reaction+' · +'+player.last+' · ':'')+player.total+' puan';
    if(list.children[index]!==card.item)list.insertBefore(card.item,list.children[index]||null);
   });
   while(list.children.length>players.length)list.lastElementChild.remove();if(data.phase==='lobby')for(let i=players.length;i<8;i++){const li=node('li','');li.className='kl-seat-empty';li.append(node('span','+'),node('small','Boş yer'));list.append(li);}
   if(apOldRects.size){
    for(const player of players){
     const card=playerCards.get(player.username),old=apOldRects.get(player.username);
     if(!old||!card?.item.animate)continue;
     const rect=card.item.getBoundingClientRect(),dx=old.left-rect.left,dy=old.top-rect.top;
     if(Math.abs(dx)+Math.abs(dy)>2)card.item.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
   }
   rosterKey=displayKey;
   window.KEKIPPortraits?.refresh?.();
  }
  refreshStart(data);
  $('arenaInvite').hidden=data.party||data.phase!=='lobby';
  if(entering){status('');$('arenaRoomTitle').focus();}
  lastResults.hidden=data.phase!=='lobby'||!data.results;
  if(data.phase==='final'){
   showResults(data.results);
   if(previousPhase!=='final'){
    results.scrollIntoView({block:'start'});
    resultsTitle.focus({preventScroll:true});
   }
  }else if(previousPhase==='final'||data.phase!=='lobby'){
   hideResults();
   if(previousPhase==='final'&&!document.querySelector('dialog[open]')){
    $('arenaRoomTitle').scrollIntoView({block:'start'});
    $('arenaRoomTitle').focus({preventScroll:true});
   }
  }
  if(data.cardMatchId)cardQueue.add(data.cardMatchId);
  showCards();
  renderStage(serverNow());
  if((mixing||lengthTimerActive(data.challenge,serverNow())||data.challenge?.game==='color'&&data.challenge.phase==='lit')&&!document.hidden&&!stageFrame)stageFrame=requestAnimationFrame(animateStage);
  if(newRound){if(data.game==='target_hunt')huntPanel.scrollIntoView({block:'nearest',behavior:'instant'});else if(data.game==='change_detect')changePanel.scrollIntoView({block:'nearest',behavior:'instant'});else stage.scrollIntoView({block:'start'});}
 });
 function returnToEntry(){
  window.CityArenaLobby?.deactivate();previewSent='';previewPending=false;readyPending=false;
  clearMemory();
  hideResults();
  stage.hidden=true;
  room.hidden=true;
  delete room.dataset.code;
  delete room.dataset.phase;
  current=null;huntPending=null;huntPanel.hidden=true;clearHunt();huntHistory.clear();huntResultKey='';huntAudioKey='';huntAnchor=null;changeClock=null;changeReviewKey='';changeSoundKey='';changeReveal.replaceChildren();clearChangeTiles();changePanel.hidden=true;conflictAnchor=null;conflictKey='';conflictCueKey='';conflictSoundKey='';conflictResultSoundKey='';clearConflictStimulus();conflict.hidden=true;cupsClock=null;cupAudioPhase='';cupAudioCompleted=0;cupPending=null;colorPending=null;lengthPending=null;cupSize=null;reflexAudioPhase='';reflexResultKey='';colorAudioPhase='';colorResultKey='';lengthAudioPhase='';lengthResultKey='';timingAudioPhase='';timingResultKey='';timingAnchor=null;timingClockClosed=false;memoryAudioPhase='';memoryResultKey='';memoryAnchor=null;memoryPreviewClosed=false;
  renderedResult=null;rosterKey='';playerCards.clear();$('arenaPlayers').replaceChildren();
  cardQueue.clear();
  press=null;
  sending=false;
  
  $('arenaEntry').hidden=false;window.CityArenaEntry?.sync();
 }
 socket.on('connect',async()=>{
  entry(false);
  try{
   if(useInvite){useInvite=false;await emit('join',{code:invite});const u=new URL(location.href);u.searchParams.delete('room');history.replaceState(history.state,'',u);status('');return;}
   await emit('resume');status('');
  }catch(error){
   if(error.message==='Kayıtlı lobi yok.'||error.message==='Lobi koruma süresi doldu.'){
    returnToEntry();
    status(params.has('partyRoom')?'Parti lobisi bulunamadı.':'');
   }else status(error.message);
  }finally{delete document.documentElement.dataset.kpRoomCheck;entry(socket.connected);}
 });
 socket.on('connect_error',error=>{delete document.documentElement.dataset.kpRoomCheck;entry(false);status(error.message);});
 socket.on('disconnect',()=>{previewSent='';readyPending=false;window.KEKIPMotion680?.clear();entry(false);if(current)renderCityLobby(current);status('Bağlantı kesildi. Yeniden bağlanılıyor…');});
 gameOptions.onchange=()=>run(async()=>{
  if(!current||savingGames)return;
  const games=[...gameOptions.querySelectorAll('input:checked')].map(input=>input.value);
  if(!games.length){renderGamePicker(current);status('En az bir mini oyun seç.');return;}
  savingGames=true;picker.disabled=true;refreshStart(current);
  try{await emit('games',{games});status('');}
  catch(error){if(current)renderGamePicker(current);throw error;}
  finally{savingGames=false;picker.disabled=false;if(current)refreshStart(current);}
 });
 $('arenaStart').onclick=()=>run(()=>emit('start'));
 $('arenaLeave').onclick=()=>run(async()=>{
  await emit('leave');
  returnToEntry();
  status('');
  create.querySelector('button').focus();
 });
 $('arenaInvite').onclick=()=>run(async()=>{
  const link=new URL('/arena.html',location.origin);if(current.cityLobby||params.get('city')==='1')link.searchParams.set('city','1');link.searchParams.set('room',current.code);
  await navigator.clipboard.writeText(link.toString());status('Davet bağlantısı kopyalandı.');
 });
 let stageFrame=0;
 function animateStage(){
  if(document.hidden){stageFrame=0;return;}
  const challenge=current?.challenge,t=serverNow();
  const mixing=challenge?.game==='cups'&&challenge.phase==='mix';
  if(mixing){const now=cupsNow();positionCups(challenge,now);cupMovementCue(challenge,now);}
  const ticking=challenge?.game==='timing'&&paintTimingClock(challenge,t);
  const colorActive=challenge?.game==='color'&&challenge.phase==='lit';
  if(colorActive)paintColorTime(colorFraction(challenge,t));
  const lengthActive=lengthTimerActive(challenge,t);
  if(challenge?.game==='length')paintLengthTime(lengthFraction(challenge,t));
  const memoryActive=paintMemoryTimer(challenge,memoryNow(t));
  const conflictActive=conflictTimer(challenge,conflictNow(t));
  const changeActive=paintChangeTimer(challenge,changeNow(t));
  const huntActive=challenge?.game==='target_hunt'&&challenge.phase==='lit'&&huntNow(t)<challenge.endsAt;
  if(challenge?.game==='target_hunt'&&challenge.phase==='lit'){const now=huntNow(t);huntBar.style.transform='scaleX('+Math.max(0,Math.min(1,(challenge.endsAt-now)/(challenge.endsAt-challenge.answerStartsAt)))+')';if(!huntActive&&huntKey)clearHunt();}
  stageFrame=mixing||ticking||lengthActive||memoryActive||conflictActive||changeActive||huntActive||colorActive&&t<challenge.endsAt?requestAnimationFrame(animateStage):0;
 }
 function paintVisibleStage(){
  if(document.hidden)return;
  // While mixing, the animation loop already paints the cups every frame.
  if(!(stageFrame&&current?.challenge?.game==='cups'&&current.challenge.phase==='mix'))renderStage(serverNow());
  if(!stageFrame&&(current?.challenge?.game==='cups'&&current.challenge.phase==='mix'||
      current?.challenge?.game==='timing'&&!timingClock.hidden||
      current?.challenge?.game==='color'&&current.challenge.phase==='lit'&&serverNow()<current.challenge.endsAt||lengthTimerActive(current?.challenge,serverNow())))stageFrame=requestAnimationFrame(animateStage);
 }
 let renderTimer=null;
 function syncStageVisibility(){
  clearInterval(renderTimer);
  if(stageFrame){cancelAnimationFrame(stageFrame);stageFrame=0;}
  renderTimer=null;
  if(document.hidden){clearHunt();clearChangeTiles();resetMemoryDigits(memoryNumber);memorySpoken.textContent='';clearConflictStimulus();conflictKey='';
   if(current?.challenge?.game==='timing'){
    if(current.challenge.phase==='lit')timingClockClosed=true;
    timingClock.hidden=true;timingClock.textContent='';
    if(current.challenge.phase==='preview')timingTarget.textContent='—';
   }
   return;}
  paintVisibleStage();
  renderTimer=setInterval(paintVisibleStage,100);
 }
 document.addEventListener('visibilitychange',syncStageVisibility);
 syncStageVisibility();
 socket.connect();
})();
