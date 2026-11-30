'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const socket=io('/late-answer');
  const cards=new Map();
  const codePattern=/^[A-Z2-9]{5}$/;
  const params=new URLSearchParams(location.search);
  const invite=params.get('room')?.toUpperCase();
  const partyRoom=params.get('partyRoom');
  const storageKey='kekip.late-answer.room';
  const readRoom=()=>{try{return sessionStorage.getItem(storageKey)}catch{return null}};
  const remember=code=>{try{if(code)sessionStorage.setItem(storageKey,code);else sessionStorage.removeItem(storageKey)}catch{}};
  const node=(tag,content)=>{const el=document.createElement(tag);if(content)el.textContent=content;return el};
  const text=(id,value)=>{const el=$(id),n=el.querySelector('[data-la-label]')||el;if(n.textContent!==value)n.textContent=value};
  const emit=(event,data={})=>new Promise((resolve,reject)=>{
    socket.timeout(5000).emit('late:'+event,data,(error,result)=>{
      if(error||!result?.ok)reject(new Error(result?.error||'Sunucuya ulaşılamadı.'));
      else resolve(result);
    });
  });
  const voice=new window.LateAnswerVoice(
    (to,kind,data)=>emit('signal',{to,kind,...data}).catch(()=>{}),
    status=>text('voiceStatus',status),
    (name,speaking)=>{const card=cards.get(name);if(card)card.dataset.speaking=String(speaking)}
  );
  let state=null, config=null, clockServer=0,clockLocal=0, sequence=-1, announced=null, pending=false, microphonePending=false, microphoneEpoch=0, lastSettings='';
  const serverNow=()=>clockServer+performance.now()-clockLocal;
  let timerSound=null,lastCue='',lastTimerPhase='',lastTimerTurn='';
  function unlockTimerSound(){if(document.documentElement.dataset.kpSound==='off')return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;timerSound??=new C();if(timerSound.state==='suspended')timerSound.resume().catch(()=>{});}catch{}}
  document.addEventListener('pointerdown',unlockTimerSound,{passive:true});document.addEventListener('keydown',unlockTimerSound);
  function timerCue(freq,length=.10){if(document.hidden||document.documentElement.dataset.kpSound==='off'||timerSound?.state!=='running')return;try{const t=timerSound.currentTime,o=timerSound.createOscillator(),g=timerSound.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.025,t);g.gain.exponentialRampToValueAtTime(.0001,t+length);o.connect(g);g.connect(timerSound.destination);o.start(t);o.stop(t+length);}catch{}}
  const note=message=>text('notice',message);
  const settings=form=>({visibility:form.elements.visibility.value});
  window.KEKIPLateAnswer={
    room(){return state&&socket.connected?{game:'late_answer',code:state.code}:null},
    lobby(){return state?.phase==='lobby'&&state.players.length<8?this.room():null}
  };
  function entryEnabled(enabled) {
    for(const b of $('entry').querySelectorAll('button'))b.disabled=!enabled;
  }
  function setConnected(value){
    entryEnabled(value&&!pending);
    if(!value) $('timer').textContent='Bağlantı bekleniyor';
  }
  async function run(fn){
    if(pending||!socket.connected)return;
    pending=true;entryEnabled(false);
    try{note('');await fn();}
    catch(error){note(error.message);}
    finally{pending=false;entryEnabled(socket.connected);}
  }
  async function publicRooms(){
    const result=await emit('list');
    $('publicRooms').replaceChildren(...result.rooms.map(r=>{
      const row=node('div');row.className='la-room-row';
      const face=node('span',r.host.slice(0,2).toUpperCase());face.className='kl-room-face';face.dataset.kpAvatar=r.host;face.dataset.kpAvatarMode='head';face.setAttribute('aria-hidden','true');
      const identity=node('div');identity.className='kl-room-name';identity.append(node('strong','@'+r.host),node('small',r.players+'/8 oyuncu'));row.append(face,identity);
      const button=node('button','Katıl');button.type='button';button.className='la-join';button.onclick=()=>run(()=>enter('join',{code:r.code}));row.append(button);
      return row;
    }));
    if(!result.rooms.length){const empty=node('p','Şu anda açık oda yok.');empty.className='la-empty';$('publicRooms').append(empty);}
  }
  async function enter(event,data){
    const result=await emit(event,data);
    remember(result.code);
    if(params.has('partyRoom')){params.delete('partyRoom');const url=new URL(location.href);url.search=params.toString();history.replaceState(history.state,'',url);}
    config=result.voice;
    $('voiceNetwork').hidden=false;
    text('voiceNetwork',config?.hasTurn===true?'TURN yapılandırıldı. Gerekirse ses rölesi kullanılabilir.':'TURN yapılandırılmadı. Oyun doğrudan ses bağlantısı kurmayı dener.');
    if(state){voice.initialize(state.me,config);voice.sync(state.players);}
    if(voice.track&&!voice.muted)voice.onMicrophone(true);
  }
  function clearRoom(){window.KEKIPMotion680?.clear();
    remember(null);state=null;finalKey='';$('laFinal').hidden=true;$('laConfetti').replaceChildren();paintScene25();config=null;$('voiceNetwork').hidden=true;sequence=-1;lastSettings='';microphoneEpoch++;
    voice.stop();voice.onMicrophone?.(false);cards.clear();$('players').replaceChildren();
    $('room').hidden=true;$('entry').hidden=false;
    $('roomCode').focus();
    if(socket.connected)publicRooms().catch(()=>{});
  }
  function playerCard(p){
    const card=node('li');card.className='player';
    const actor=node('div');actor.className='actor';
    const portrait=node('div',p.username.slice(0,2).toUpperCase());portrait.className='late-portrait';
    portrait.dataset.kpAvatar=p.username;portrait.dataset.kpAvatarMode='body';portrait.setAttribute('aria-hidden','true');
    const podium=node('span');
    podium.className='studio-podium';
    podium.setAttribute('aria-hidden','true');
    actor.append(podium,portrait);
    const role=node('span');role.className='seat-role';role.hidden=true;
    const name=node('strong','@'+p.username), status=node('small');
    status.className='player-status';
    const controls=node('div');controls.className='voice-controls';
    const label=node('label','Ses ');
    const range=node('input');range.type='range';range.min='0';range.max='100';range.value=String((voice.volumes.get(p.username)??1)*100);
    range.setAttribute('aria-label','@'+p.username+' ses seviyesi');
    range.oninput=()=>voice.volume(p.username,Number(range.value)/100);label.append(range);
    const mute=node('button',voice.mutes.has(p.username)?'Sesi aç':'Sustur');mute.type='button';
    mute.setAttribute('aria-label','@'+p.username+' sesini sustur');mute.setAttribute('aria-pressed',String(voice.mutes.has(p.username)));
    mute.onclick=()=>{const muted=!voice.mutes.has(p.username);voice.mutePeer(p.username,muted);mute.textContent=muted?'Sesi aç':'Sustur';mute.setAttribute('aria-pressed',String(muted));};
    controls.append(label,mute);
    const kick=node('button','Odadan çıkar');kick.type='button';
    kick.setAttribute('aria-label','@'+p.username+' oyuncusunu odadan çıkar');
    kick.onclick=async()=>{if(await KEKIPNotice.confirm('@'+p.username+' odadan çıkarılsın mı?'))run(()=>emit('kick',{username:p.username}));};
    const identity=node('div');identity.className='seat-identity';identity.append(name,role);
    card.append(actor,identity,status,controls,kick);
    const menu=node('details');menu.className='la-player-menu';menu.hidden=true;const summary=node('summary','Kontroller');summary.setAttribute('aria-label','@'+p.username+' oyuncu kontrolleri');menu.append(summary);card.append(menu);card.parts={status,controls,kick,role,menu};
    return card;
  }
  let scene25=null;
  function paintScene25(){
    const host=$('lateScene25');
    if(!host)return;
    const active=!!state&&state.phase!=='lobby'&&state.phase!=='final';
    host.hidden=!active;
    if(!active){scene25?.destroy();scene25=null;return;}
    if(!window.KEKIPScene)return;
    scene25??=window.KEKIPScene.mount(host,{theme:'studio'});
    const players=state.players.filter(p=>!p.left);
    const main=players.filter(p=>p.username===state.contestant||p.username===state.reader);
    const others=players.filter(p=>!main.includes(p));
    const onStage=['turn_ready','prepare','intro','answer'].includes(state.phase);
    scene25.sync([...main,...others].map((p,i)=>{
      const contestant=onStage&&p.username===state.contestant,reader=onStage&&p.username===state.reader;
      const featured=contestant||reader;
      return {id:p.username,username:p.username,self:p.username===state.me,pose:!p.online?'offline':featured?'active':'idle',status:!p.online?'Çevrimdışı':contestant?'Yarışmacı':reader?'Soru okuyan':'',x:8+(i+.5)*84/Math.max(1,players.length),depth:featured?1:.48};
    }));
  }
  function paintPlayers(){
    paintScene25();
    for(const seat of $('players').querySelectorAll('[data-la-empty]'))seat.remove();
    const sorted=state.phase==='final'?[...state.players].sort((a,b)=>Number(b.complete)-Number(a.complete)||(a.rank??Infinity)-(b.rank??Infinity)||b.correct-a.correct):state.players;
    for(const [name,card] of cards)if(!sorted.some(p=>p.username===name)){cards.delete(name);card.remove();}
    let i=0;
    for(const p of sorted){
      let card=cards.get(p.username);
      if(!card){card=playerCard(p);cards.set(p.username,card);}
      const onStage=['turn_ready','prepare','intro','answer'].includes(state.phase)&&!p.left;
      const contestant=onStage&&p.username===state.contestant;
      card.dataset.contestant=String(contestant);
      const reading=onStage&&p.username===state.reader;
      card.dataset.jury=String(reading);
      card.dataset.seat=String(i);
      card.parts.role.hidden=!contestant&&!reading;
      const role=contestant?'Yarışmacı':'Soru okuyan';
      if(card.parts.role.textContent!==role)card.parts.role.textContent=role;
      card.dataset.online=String(p.online);card.dataset.klHost=String(p.username===state.host);card.dataset.klReady=String(p.ready&&p.online);
      const status=p.left?'Ayrıldı':!p.online?'Bağlantı bekleniyor':p.win?'Kazanan':state.phase==='lobby'?(p.ready?'Hazır':'Hazırlanıyor'):(p.microphone?'Mikrofon açık':'Mikrofon kapalı');
      const points=state.phase==='final'?' · '+(p.rank?p.rank+'. sıra · ':'')+p.score+' puan':'';
      const line=state.phase==='lobby'?(p.left?'Ayrıldı':!p.online?'Çevrimdışı':p.ready?'Hazır':'Bekliyor'):status+' · '+p.correct+' doğru'+points+(p.username===state.host?' · Oda sahibi':'');
      if(card.parts.status.textContent!==line)card.parts.status.textContent=line;
      card.parts.controls.hidden=p.username===state.me||!p.online;
      card.parts.kick.hidden=state.host!==state.me||p.username===state.me||p.left||state.phase==='final';
      const {menu,controls,kick}=card.parts;
      if(state.phase==='lobby'){if(controls.parentNode!==menu)menu.append(controls,kick);menu.hidden=controls.hidden&&kick.hidden;if(menu.hidden)menu.open=false;}else{if(controls.parentNode!==card)card.insertBefore(controls,menu);if(kick.parentNode!==card)card.insertBefore(kick,menu);menu.hidden=true;menu.open=false;}
      if($('players').children[i]!==card)$('players').insertBefore(card,$('players').children[i]||null);
      i++;
    }
    if(state.phase==='lobby'){for(let seat=sorted.length;seat<8;seat++){const empty=node('li');empty.className='la-seat-empty';empty.dataset.laEmpty='1';empty.setAttribute('aria-label','Boş oyuncu yeri');const plus=node('span','+');plus.setAttribute('aria-hidden','true');empty.append(plus,node('small','Boş yer'));$('players').append(empty);}}
  }
  let finalKey='';
  function paintFinal(){
    const final=$('laFinal'),podium=$('laFinalPodium'),personal=$('laFinalPersonal'),confetti=$('laConfetti');
    final.hidden=state.phase!=='final';
    if(final.hidden){finalKey='';confetti.replaceChildren();return;}
    const sorted=[...state.players].sort((a,b)=>Number(b.complete)-Number(a.complete)||(a.rank??Infinity)-(b.rank??Infinity)||b.correct-a.correct||a.username.localeCompare(b.username));
    const key=JSON.stringify([state.code,state.me,sorted.map(p=>[p.username,p.rank,p.correct,p.score,p.complete,p.left,p.win])]);
    if(key===finalKey)return;
    const reveal=!finalKey;finalKey=key;
    const champions=sorted.filter(p=>p.complete&&!p.left&&p.win);
    text('laFinalTitle',champions.length>1?'ORTAK ŞAMPİYONLUK':champions.length===1?'ŞAMPİYON':'MAÇ TAMAMLANDI');
    text('laFinalWinner',champions.map(p=>'@'+p.username).join(' · '));
    const placed=sorted.filter(p=>p.complete&&!p.left&&p.rank>=1&&p.rank<=3);
    podium.hidden=!placed.length;podium.dataset.classic=String(placed.length===3&&placed.map(p=>p.rank).join(',')==='1,2,3');
    podium.replaceChildren(...placed.map((p,i)=>{
      const card=node('article');card.className='la-final-place';card.dataset.rank=String(p.rank);card.style.setProperty('--la-delay',i*75+'ms');
      const medal=node('span',p.rank===1&&p.win?'♛':'#'+p.rank);medal.className='la-final-medal';medal.setAttribute('aria-label',p.rank+'. sıra');
      const avatar=node('div');avatar.className='la-final-avatar';avatar.dataset.kpAvatar=p.username;avatar.dataset.kpAvatarMode='body';avatar.setAttribute('aria-hidden','true');avatar.append(node('span',p.username.slice(0,2).toUpperCase()));
      const base=node('div');base.className='la-final-base';base.append(node('strong','@'+p.username),node('span',p.correct+' doğru'));
      card.append(medal,avatar,base);return card;
    }));
    const own=sorted.find(p=>p.username===state.me);
    personal.hidden=!own;const metrics=$('laFinalMetrics');metrics.replaceChildren();
    if(own)for(const [label,value] of [['Derecen',own.complete&&own.rank?'#'+own.rank:'—'],['Doğru cevap',String(own.correct)],['Maç puanı',String(own.score)]]){
      const metric=node('div');metric.append(node('small',label),node('strong',value));metrics.append(metric);
    }
    $('laFinalStandings').replaceChildren(...sorted.map(p=>{
      const row=node('li');row.dataset.self=String(p.username===state.me);row.dataset.rank=String(p.rank??'');row.dataset.left=String(p.left);
      const rank=node('strong',p.complete&&p.rank?'#'+p.rank:'—');rank.className='la-final-rank';
      const identity=node('div');identity.append(node('strong','@'+p.username+(p.username===state.me?' · Sen':'')),node('small',p.left?'Ayrıldı':!p.complete?'Tur tamamlanmadı':p.score+' maç puanı'));
      const points=node('strong',p.correct+' doğru');points.className='la-final-correct';row.append(rank,identity,points);return row;
    }));
    window.KEKIPPortraits?.refresh?.();
    confetti.replaceChildren();
    if(reveal&&champions.length&&!document.hidden&&document.documentElement.dataset.kpEffects!=='off'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      for(let i=0;i<24;i++){const bit=node('i');bit.style.setProperty('--x',(i*37%100)+'%');bit.style.setProperty('--d',(i%8)*.07+'s');bit.style.setProperty('--c',['#ffd47c','#b589ff','#f4eaff'][i%3]);confetti.append(bit);}
    }
  }
  function paintQuestion(){
    const isContestant=state.contestant===state.me,isReader=state.reader===state.me;
    const playing=['intro','answer'].includes(state.phase),waiting=state.phase==='turn_ready',preparing=state.phase==='prepare';
    $('play').hidden=state.phase==='lobby';
    text('role',state.phase==='final'?'Maç sonucu':state.phase==='summary'?'Tur özeti':waiting?'Sıradaki tur':
      isContestant?'Yarışmacısın':isReader?'Soruyu sen okuyorsun':'İzliyorsun');
    text('questionMeta',state.phase==='final'?'':state.turn+' / '+state.turns+' tur'+(state.category?' · '+state.category:''));
    text('prompt',state.phase==='final'?'Final sıralaması':state.phase==='summary'?(state.last?.kind==='cancelled'?'Tur iptal edildi':'Tur tamamlandı'):
      waiting?'Sıra @'+state.contestant+' oyuncusunda':preparing?'Hazırlan!':(state.question??'Soru hazırlanıyor'));
    let instruction='';
    if(waiting)instruction=isContestant?'Hazır olduğunda Hazırım düğmesine bas. 60 saniyen başlayacak.':
       '@'+state.contestant+' hazır olduğunda tur başlayacak. Soruları @'+state.reader+' okuyacak.';
    if(preparing)instruction='Tur başlamak üzere. Sorular geri sayım bitince açılacak.';
    if(state.phase==='intro')instruction=isReader?'İlk soruyu sesli oku, ardından İlk soruyu okudum’a bas.':
       'İlk soruyu aklında tut. Henüz cevap verme.';
    if(state.phase==='answer')instruction=isContestant?'Bir önceki sorunun cevabını sesli söyle.':
       isReader?'Tahtadaki yeni soruyu sesli oku. Önceki cevap doğruysa Doğru’ya bas.':
       '@'+state.reader+' soruları okuyor ve cevapları değerlendiriyor.';
    if((playing||preparing)&&state.pausedFor)instruction=state.pausedFor==='reader'?'Soruyu okuyan oyuncunun bağlantısı bekleniyor.':'Yarışmacının bağlantısı bekleniyor.';
    if(state.phase==='final')instruction=state.persisted?'Sıralama 60 saniyedeki doğru cevap sayısına göre hesaplandı.':
       state.savingError?'Sonuç kaydedilemedi. Sunucu tekrar deniyor.':'Sonuç kaydediliyor…';
    text('instruction',instruction);
    const readerAnswer=isReader&&state.phase==='answer'?state.answers?.join(' / '):'';
    $('answer').hidden=!readerAnswer;
    text('answer',readerAnswer||'');
    $('votes').hidden=!playing||!isReader;
    $('no').hidden=state.phase==='intro';
    text('yes',state.phase==='intro'?'İlk soruyu okudum':'Doğru');
    const disabled=!state.deadline||serverNow()>=state.deadline;
    $('yes').disabled=disabled;$('no').disabled=disabled;
    const last=state.last;
    text('lastResult',state.phase==='final'||!last?'':last.kind==='cancelled'?'Bu turdaki doğru cevaplar geri alındı.':
      last.kind==='turn'?last.correct+' doğru cevap':last.correct?'Önceki cevap doğru.':'Önceki cevap geçildi.');
    $('turnReady').hidden=!waiting||!isContestant;
    $('turnReady').disabled=!socket.connected;
    $('rematch').hidden=state.phase!=='final'||state.host!==state.me;
    $('rematch').disabled=!state.persisted;
  }
  function receive(next){window.KEKIPMotion680?.sync('late_answer',next,'room');
    const joined=!state, previous=state?.phase, oldCode=state?.code;
    state=next;clockServer=next.now;clockLocal=performance.now();
    remember(next.code);
    if(oldCode&&oldCode!==next.code)note('Yeni soru havuzu için oda kodu yenilendi.');
    $('entry').hidden=true;$('room').hidden=false;
    const lobby=next.phase==='lobby', host=next.host===next.me, me=next.players.find(p=>p.username===next.me);
    $('gameStudio').dataset.active=String(!lobby);
    $('gameStudio').dataset.phase=next.phase;
    $('players').dataset.count=String(next.players.length);
    $('lobbyActions').hidden=!lobby;$('settingsForm').hidden=!lobby||!host;$('inviteAnchor').hidden=!lobby;
    text('roomTitle','Oda '+next.code);
    text('laRoomCount',next.players.filter(p=>!p.left).length+'/8');text('laRoomPrivacy',next.settings.visibility==='public'?'Açık':'Özel');
    const key=JSON.stringify(next.settings);
    if(key!==lastSettings){lastSettings=key;for(const [name,value] of Object.entries(next.settings))$('settingsForm').elements[name].value=String(value);}
    text('ready',me?.ready?'Hazır · İptal et':'Hazırım');$('ready').setAttribute('aria-pressed',String(!!me?.ready));$('ready').title=me?.ready?'Hazır durumunu kaldır':'Hazır olduğunu bildir';
    $('start').hidden=!host;$('start').disabled=next.players.length<2||next.players.some(p=>!p.ready||!p.online);const hint=$('laStartHint');hint.hidden=!lobby||!$('start').disabled;const missing=Math.max(0,2-next.players.length);hint.textContent=missing?missing+' oyuncu daha gerekli':'Oyuncuların hazır olması bekleniyor';
    paintQuestion();paintFinal();paintPlayers();
    if(config){voice.initialize(next.me,config);voice.sync(next.players);}
    if(joined)$('roomTitle').focus();
    else if(previous!==next.phase&&['turn_ready','prepare','intro','summary','final'].includes(next.phase)) {
      const selected=document.activeElement;
      if(next.phase==='turn_ready'&&!$('turnReady').hidden)$('turnReady').focus();
      else if(selected===document.body||selected=== $('yes')||selected===$('no')||selected===$('start')||selected===$('turnReady'))$('prompt').focus();
    }
    if(sequence!==next.sequence||previous!==next.phase){sequence=next.sequence;announced=null;}
    countdown();
  }
  function countdown(){
    const board=$('play'),track=$('laTimerTrack'),prep=$('laPrepare'),fill=$('laTimerFill');
    if(!state||!socket.connected){prep.hidden=true;track.hidden=true;board.dataset.timerTone='';return;}
    const preparing=state.phase==='prepare',playing=['intro','answer'].includes(state.phase),active=preparing||playing;
    const ms=state.deadline===null?(state.pausedRemaining??null):Math.max(0,state.deadline-serverNow());
    const remaining=ms===null?null:Math.ceil(ms/1000),paused=active&&state.deadline===null;
    const key=state.code+':'+state.turn;
    if(key!==lastTimerTurn||state.phase==='turn_ready'){lastTimerTurn=key;lastCue='';lastTimerPhase='';}
    prep.hidden=!preparing||paused;track.hidden=!playing;
    if(preparing&&!paused)text('laPrepareNumber',String(Math.max(1,remaining??3)));
    if(playing)fill.style.transform='scaleX('+Math.max(0,Math.min(1,(ms??0)/(state.turnDuration||60000)))+')';
    text('timer',active?(paused?'Duraklatıldı':(remaining??0)+' sn'):remaining!==null&&state.phase==='summary'?remaining+' sn':'');
    board.dataset.timerTone=paused?'paused':playing&&remaining<=5?'critical':playing&&remaining<=10?'warning':'';
    board.dataset.urgent=String(playing&&!paused&&remaining<=5);
    if(playing&&(paused||remaining===0)){$('yes').disabled=true;$('no').disabled=true;}
    if(active&&!paused&&remaining!==null){
      const cue=(preparing?'prepare':'play')+':'+remaining;
      if(cue!==lastCue){lastCue=cue;if(preparing&&remaining>0)timerCue(420+100*(4-remaining));else if(playing&&remaining>=1&&remaining<=5)timerCue(440,.07);}
      if(playing&&[10,5,3,0].includes(remaining)&&announced!==remaining){announced=remaining;text('timerLive',remaining===0?'Süre doldu.':remaining+' saniye kaldı.');}
    }
    if(state.phase==='intro'&&lastTimerPhase==='prepare')timerCue(760,.14);
    if(state.phase==='summary'&&['intro','answer'].includes(lastTimerPhase)&&state.last?.kind==='turn')timerCue(260,.24);
    lastTimerPhase=state.phase;
  }
  let useInvite=Boolean(invite&&codePattern.test(invite));
  socket.on('connect',async()=>{
    setConnected(false);note('');const saved=params.has('partyRoom')?partyRoom:readRoom();const wasInvite=useInvite;
    try{
      if(useInvite){useInvite=false;await enter('join',{code:invite});params.delete('room');const url=new URL(location.href);url.search=params.toString();history.replaceState(history.state,'',url);}
      else if(saved&&codePattern.test(saved))await enter('resume',{code:saved});
      else await publicRooms();
    }catch(e){clearRoom();if(!wasInvite&&!params.has('partyRoom')&&saved&&e.message==='Oda oturumu bulunamadı.')note('');else note(e.message);}
    finally{delete document.documentElement.dataset.kpRoomCheck;setConnected(socket.connected);}
  });
  socket.on('connect_error',e=>{delete document.documentElement.dataset.kpRoomCheck;setConnected(false);note(e.message==='Bu oyun için KEKIP hesabına giriş yap.'?e.message:'Sunucu bağlantısı kurulamadı.');});
  socket.on('disconnect',()=>{window.KEKIPMotion680?.clear();voice.disconnect();setConnected(false);note('Bağlantı kesildi. Yeniden bağlanılıyor…');});
  socket.on('late:state',receive);
  socket.on('late:signal',d=>voice.receive(d));
  socket.on('late:left',d=>{clearRoom();setConnected(socket.connected);note(d.reason);});
  socket.on('late:recorded',d=>window.dispatchEvent(new CustomEvent('kekip:match-cards-ready',{detail:{game:'late_answer',matchId:d.matchId}})));
  $('createForm').onsubmit=e=>{e.preventDefault();run(()=>enter('create',settings(e.currentTarget)));};
  $('joinForm').onsubmit=e=>{e.preventDefault();run(()=>enter('join',{code:$('roomCode').value.trim().toUpperCase()}));};
  $('refresh').onclick=()=>run(publicRooms);
  $('settingsForm').onsubmit=e=>{e.preventDefault();run(()=>emit('settings',settings(e.currentTarget)));};
  $('leave').onclick=async()=>{if(state&&(['lobby','final'].includes(state.phase)||await KEKIPNotice.confirm('Şimdi ayrılırsan bu maçın ödüllerini alamazsın. Ayrıl?')))run(()=>emit('leave'));};
  $('ready').onclick=()=>run(()=>emit('ready',{ready:!state?.players.find(p=>p.username===state.me)?.ready}));
  $('start').onclick=()=>run(()=>emit('start'));
  $('rematch').onclick=()=>run(()=>emit('rematch'));
  $('turnReady').onclick=()=>run(()=>emit('turn-ready',{sequence:state.sequence}));
  for(const [id,correct] of [['yes',true],['no',false]])$(id).onclick=()=>run(()=>emit('vote',{correct,sequence:state.sequence}));
  $('copyInvite').onclick=async()=>{const url=new URL('/late-answer.html',location.origin);url.searchParams.set('room',state.code);try{await navigator.clipboard.writeText(url.href);note('Davet bağlantısı kopyalandı.');}catch{note('Oda kodunu paylaş: '+state.code);}};
  voice.onMicrophone=enabled=>{
    $('microphone').setAttribute('aria-pressed',String(enabled));text('microphone',enabled?'Mikrofon açık':'Mikrofon kapalı');
    if(state&&socket.connected)emit('microphone',{enabled}).catch(e=>text('voiceStatus',e.message));
  };
  $('microphone').onclick=async()=>{
    if(microphonePending)return;
    microphonePending=true;
    const epoch=microphoneEpoch;
    try{if(voice.muted)await voice.microphone();else voice.setMuted(true);}
    catch(e){
      if(epoch!==microphoneEpoch)return;
      const errors={NotAllowedError:'Mikrofon izni verilmedi. Tarayıcı izinlerinden yeniden açabilir veya dinleyici kalabilirsin.',NotFoundError:'Mikrofon bulunamadı.',NotReadableError:'Mikrofon kullanımda veya erişilemiyor.'};
      text('voiceStatus',errors[e.name]||e.message);
    }finally{if(epoch!==microphoneEpoch&&!state)voice.stop();microphonePending=false;}
  };
  $('listen').onclick=()=>voice.unlock().catch(()=>text('voiceStatus','Ses oynatma başlatılamadı.'));
  $('deaf').onclick=()=>{voice.setDeaf(!voice.deaf);$('deaf').setAttribute('aria-pressed',String(voice.deaf));text('deaf',voice.deaf?'Sesler kapalı':'Sesler açık');};
  document.addEventListener('visibilitychange',()=>{
    document.documentElement.dataset.pageHidden=String(document.hidden);
    if(!document.hidden&&state&&socket.connected)emit('sync').then(r=>receive(r.state)).catch(e=>note(e.message));
  });
  if(invite&&codePattern.test(invite))$('roomCode').value=invite;
  setInterval(countdown,50);
})();
