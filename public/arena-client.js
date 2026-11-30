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
 const status=message=>{$('arenaStatus').textContent=message;};
 const node=(tag,text)=>{const element=document.createElement(tag);element.textContent=text;return element;};
 const emit=(event,data={})=>new Promise((resolve,reject)=>{
  socket.timeout(6500).emit('arena:'+event,data,(error,result)=>{
   if(error||!result?.ok)reject(Error(result?.error||'Arena sunucusuna ulaşılamadı.'));
   else resolve(result);
  });
 });
 const run=operation=>operation().catch(error=>status(error.message));
 function entry(enabled){
  for(const form of [create,join])form.querySelector('button[type=submit]').disabled=!enabled;
 }
 create.onsubmit=event=>{
  event.preventDefault();
  run(()=>emit('create',{visibility:new FormData(create).get('visibility')}));
 };
 join.onsubmit=event=>{event.preventDefault();run(()=>emit('join',{code:$('arenaCode').value.trim().toUpperCase()}));};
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
 function renderStage(t){
  if(!current)return;
  if(current.phase==='final'){
   if(!conflict.hidden){clearConflictStimulus();conflict.hidden=true;conflictKey='';}
   $('arenaReturnClock').textContent='Lobiye dönüş '+Math.max(0,Math.ceil((current.deadline-t)/1000))+' sn';return;
  }
  if(current.phase==='lobby'){if(!conflict.hidden){clearConflictStimulus();conflict.hidden=true;conflictKey='';}return;}
  const {challenge,number,settings,game}=current;
  if(game==='timing'&&challenge?.phase==='lit')t=timingNow(t);
  if(game==='number_memory'&&challenge)t=memoryNow(t);
  if(game==='color_conflict'&&challenge)t=conflictNow(t);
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
  if(game!=='color_conflict'&&!conflict.hidden){conflict.hidden=true;clearConflictStimulus();conflictKey='';}
  if(!challenge){
   clock.textContent=current.deadline?Math.max(0,Math.ceil((current.deadline-t)/1000))+' sn':'';
   update(title,'Tur '+number+' sonuçları');
   if(game==='color_conflict'){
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
  update(title,gameTitle(game)+(['cups','reflex','color','length','timing','number_memory','color_conflict'].includes(game)?' · Uzman':'')+' · '+number+'/'+settings.rounds);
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
 function showResults(result){
  if(!result)return;
  results.hidden=false;
  lastResults.setAttribute('aria-expanded','true');
  if(renderedResult===result.id)return;
  renderedResult=result.id;
  const leaders=result.standings.filter(player=>player.rank===1);
  $('arenaResultsSummary').textContent=result.cancelled?'Maç, yeterli oyuncu kalmadığı için sona erdi.':
   (leaders.length>1?'Birinciliği paylaşanlar · ':'Kazanan · ')+leaders.map(player=>'@'+player.username).join(', ');
  $('arenaStandings').replaceChildren(...result.standings.map((player,index)=>{
   const row=node('li','');
   row.style.setProperty('--arena-reveal-delay',index*85+'ms');
   row.dataset.rank=String(player.rank);
   const rank=node('span',player.rank+'.');rank.className='arena-result-rank';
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
 function refreshStart(data){
  const start=$('arenaStart');
  start.hidden=data.phase!=='lobby'||data.host!==data.you;
  start.disabled=savingGames||data.players.length<2||data.players.some(player=>!player.online);
 }
 socket.on('arena:state',data=>{
  const entering=!current;
  const previousPhase=current?.phase;
  const newRound=data.phase==='round'&&(current?.phase!=='round'||current.number!==data.number);
  if(entering||newRound||current.number!==data.number||current.code!==data.code){press=null;sending=false;cupPending=null;colorPending=null;lengthPending=null;}
  if(newRound||current?.code!==data.code){cupAudioPhase='';cupAudioCompleted=0;reflexAudioPhase='';reflexResultKey='';colorAudioPhase='';colorResultKey='';lengthAudioPhase='';lengthResultKey='';timingAudioPhase='';timingResultKey='';timingAnchor=null;timingClockClosed=false;memoryAudioPhase='';memoryResultKey='';memoryAnchor=null;memoryPreviewClosed=false;}
  if(data.game==='color_conflict'&&data.challenge){
   if(current?.challenge?.question!==data.challenge.question||current?.challenge?.phase!==data.challenge.phase||current?.challenge?.questionToken!==data.challenge.questionToken){press=null;sending=false;}
   if(data.challenge.press)press=data.challenge.press;
  }else if(data.challenge?.press)press=data.challenge.press;
  updateConflictAnchor(data);
  updateTimingAnchor(data,performance.now());updateMemoryAnchor(data,performance.now());
  const sampleOffset=data.serverTime-Date.now();
  const mixing=data.challenge?.game==='cups'&&data.challenge.phase==='mix';
  const sameMix=mixing&&current?.challenge?.game==='cups'&&current.challenge.phase==='mix'&&current.code===data.code&&current.number===data.number;
  if(mixing){
   if(!sameMix||!cupsClock)cupsClock={serverAt:data.serverTime,localAt:performance.now()};
   if(!sameMix)offset=sampleOffset;
  }else{cupsClock=null;offset=sampleOffset;}
  // Signal-only snapshots are rendered immediately, without rebuilding avatars or roster.
  const sameReflex=data.phase==='round'&&['reflex','color','length','timing','number_memory','color_conflict'].includes(data.game)&&current?.phase==='round'&&current.game===data.game&&current.code===data.code&&current.number===data.number;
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
  current=data;room.dataset.code=data.code;room.dataset.phase=data.phase;room.hidden=false;$('arenaEntry').hidden=true;
  stage.hidden=data.phase==='lobby'||data.phase==='final';$('arenaRoomTitle').textContent='Arena lobisi · '+data.code;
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
     card={item,name,score,answered};playerCards.set(player.username,card);
    }
    card.item.dataset.klLeader=String(player.username===data.host);card.item.dataset.online=String(player.online);card.answered.hidden=!player.answered;
    card.name.textContent='@'+player.username+(player.online?'':' · Çevrimdışı');
    const last=player.reaction;
    const reaction=data.game==='color_conflict'&&last?.hits!==undefined?last.hits+'/5 doğru':data.game==='number_memory'&&last?.matches!==undefined?last.matches+' doğru hane':data.game==='timing'&&Number.isFinite(last?.errorMs)?last.errorMs+' ms fark · '+last.grade:last?.kind==='hit'?last.ms+' ms'+(data.game==='reflex'&&last.grade?' · '+last.grade:''):last?.kind==='early'?'Erken tıklama':last?.kind==='wrong'?'Yanlış cevap':'Süre doldu';
    card.score.textContent=data.phase==='lobby'?(player.online?'Bağlandı':'Çevrimdışı'):(data.phase==='summary'&&last?reaction+' · +'+player.last+' · ':'')+player.total+' puan';
    if(list.children[index]!==card.item)list.insertBefore(card.item,list.children[index]||null);
   });
   while(list.children.length>players.length)list.lastElementChild.remove();if(data.phase==='lobby')for(let i=players.length;i<8;i++){const li=node('li','');li.className='kl-seat-empty';li.append(node('span','+'),node('small','Boş yer'));list.append(li);}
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
  if(newRound)stage.scrollIntoView({block:'start'});
 });
 function returnToEntry(){
  clearMemory();
  hideResults();
  stage.hidden=true;
  room.hidden=true;
  delete room.dataset.code;
  delete room.dataset.phase;
  current=null;conflictAnchor=null;conflictKey='';conflictCueKey='';conflictSoundKey='';conflictResultSoundKey='';clearConflictStimulus();conflict.hidden=true;cupsClock=null;cupAudioPhase='';cupAudioCompleted=0;cupPending=null;colorPending=null;lengthPending=null;cupSize=null;reflexAudioPhase='';reflexResultKey='';colorAudioPhase='';colorResultKey='';lengthAudioPhase='';lengthResultKey='';timingAudioPhase='';timingResultKey='';timingAnchor=null;timingClockClosed=false;memoryAudioPhase='';memoryResultKey='';memoryAnchor=null;memoryPreviewClosed=false;
  renderedResult=null;
  cardQueue.clear();
  press=null;
  sending=false;
  
  $('arenaEntry').hidden=false;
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
 socket.on('disconnect',()=>{entry(false);status('Bağlantı kesildi. Yeniden bağlanılıyor…');});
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
  const link=new URL('/arena.html',location.origin);link.searchParams.set('room',current.code);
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
  stageFrame=mixing||ticking||lengthActive||memoryActive||conflictActive||colorActive&&t<challenge.endsAt?requestAnimationFrame(animateStage):0;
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
  if(document.hidden){resetMemoryDigits(memoryNumber);memorySpoken.textContent='';clearConflictStimulus();conflictKey='';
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
