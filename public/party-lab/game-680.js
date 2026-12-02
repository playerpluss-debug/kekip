'use strict';
(()=>{const game=new URLSearchParams(location.search).get('game'),scene=SceneConfig699.get(game);if(!scene){document.getElementById('status').textContent='Geçersiz oyun.';return;}const $=id=>document.getElementById(id),socket=io(scene.namespace,{autoConnect:false,timeout:10000}),canvas=$('world'),g=canvas.getContext('2d'),map=SceneTheme699.visualMap(SceneConfig699.resolveMap(scene,PartyMap610.maps),game),camera=PartyMap610.createCamera(map,{mode:'follow'}),keys=new Set(),touch=new Map(),peers=new Map(),pool=new Map();let self=null,seq=0,last=0,joined=false,invite=null,rosterKey='',actionBusy=false,objects=[],nearby=[],tokens=0;
if(map.id==='late_answer_studio'){document.documentElement.dataset.scene='quiz';document.querySelector('h1').textContent='PRIME TIME';}else if(map.id==='microphone_neon_live'){document.documentElement.dataset.scene='neon';document.querySelector('h1').textContent='NEON LIVE';}else if(map.id==='court_grand_hall'){document.documentElement.dataset.scene='court';document.querySelector('h1').textContent='ADALET SARAYI';}else if(map.id==='auction_royal_gallery'){document.documentElement.dataset.scene='auction';document.querySelector('h1').textContent='KRALİYET GALERİSİ';}
const status=t=>$('status').textContent=t;const avatarStatus=(t,state)=>{const el=$('avatarStatus');el.hidden=!t;el.textContent=t;canvas.dataset.avatarState=state;};
const motionDebug = new URLSearchParams(location.search).get('motionDebug') === '1';
const motionMetrics = { frameMs: 0, fps: 0, joinMs: null, firstAvatarFrameMs: null, rttMs: null, tickMs: null, tickIntervalMs: null, avatars: {}, backends:{}, renderScale: 1 };
let sceneLoadStarted = null;
const diag801=motionDebug?window.MotionDiagnostics801?.create():null;
if (motionDebug) {window.kekipMotionMetrics=motionMetrics;window.kekipMotionReport=()=>diag801?.report({scene:game,joined,players:peers.size,quality:visualBudget.level,graphics:quality807?.state()||null,joinMs:motionMetrics.joinMs,firstAvatarFrameMs:motionMetrics.firstAvatarFrameMs,renderScale:motionMetrics.renderScale,avatarBackends:{...motionMetrics.backends},atlas:atlas804?.stats()||null,geometry:AccessoryCore.geometryStats?.()||null,wire:wire806?.stats()||null,rttMs:motionMetrics.rttMs,tickMs:motionMetrics.tickMs,tickIntervalMs:motionMetrics.tickIntervalMs});}
function startSceneLoad() {
  if (!motionDebug) return;
  diag801?.reset();
  sceneLoadStarted = performance.now();
  motionMetrics.joinMs = null;
  motionMetrics.firstAvatarFrameMs = null;
}
function recordFirstAvatarFrame() {
  if (sceneLoadStarted === null) return;
  motionMetrics.firstAvatarFrameMs = performance.now() - sceneLoadStarted;
  sceneLoadStarted = null;
}

let lastInputAt=-Infinity,lastInputKey='',lastUi=0;const km={w:'up',a:'left',s:'down',d:'right',arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right',shift:'run'};
function resolveInput696(keys,touch){const k=new Set([...Array.from(keys,key=>km[key]),...touch.values()]);return {x:Number(k.has('right'))-Number(k.has('left')),y:Number(k.has('down'))-Number(k.has('up')),run:k.has('run')};}
function nextSend696(elapsed,changed,force,interval=200){return elapsed<34?34-elapsed:(!changed&&!force&&elapsed<interval?null:0);}
let practice706=null,arenaScore707=null,quizBroadcast716=null,neonBroadcast726=null,courtBroadcast736=null,auctionBroadcast746=null;
function currentInput(){return practice706?.isOpen()?{x:0,y:0,run:false}:resolveInput696(keys,touch);}
let inputTimer=null,pendingStopSeq=null;
const prediction802=window.MotionPrediction802?.create(map,PartyCollision703.move),wire806=window.MotionWire806?.decodeFactory();let lastResync806=-Infinity;
function sendInput(force=false) {
  if (!joined || !socket.connected) return;
  const input = currentInput();
  const now = performance.now();
  prediction802?.record(input,now);
  const key = JSON.stringify(input);
  const changed = key !== lastInputKey;
  const idle = !input.x && !input.y;
  const delay = nextSend696(now - lastInputAt, changed, force, idle && pendingStopSeq === null ? 1000 : 200);
  if (delay === null) return;
  if (delay > 0) {
    if ((changed || force) && inputTimer === null) {
      inputTimer = setTimeout(() => {
        inputTimer = null;
        sendInput();
      }, Math.ceil(delay));
    }
    return;
  }
  if (inputTimer !== null) {
    clearTimeout(inputTimer);
    inputTimer = null;
  }
  lastInputAt = now;
  lastInputKey = key;
  const packet = { seq: seq++, ...input };
  diag801?.sent(packet.seq,now,changed);
  prediction802?.sent(packet.seq,now);
  if (!idle) pendingStopSeq = null;
  if (changed) {
    if(idle)pendingStopSeq = packet.seq;
    socket.emit('motion:input', packet);
  } else {
    // Retries can be dropped by the transport and are repeated until the server acknowledges the stop.
    socket.volatile.emit('motion:input', packet);
  }
}
function acknowledgeInput(ack) {
  if (pendingStopSeq !== null && Number.isSafeInteger(ack) && ack >= pendingStopSeq) pendingStopSeq = null;
}
function syncControls(){const k=new Set([...Array.from(keys,key=>km[key]),...touch.values()]);for(const b of document.querySelectorAll('[data-dir]'))b.classList.toggle('held',k.has(b.dataset.dir));}
function clear(){keys.clear();touch.clear();syncControls();if(inputTimer!==null){clearTimeout(inputTimer);inputTimer=null;}sendInput(true);}
function receive(d,raw=d){if(!d||d.error){status(d?.error||'Oda yanıt vermedi.');return;}if(!Array.isArray(d.players)||!d.self)return;const fresh=!joined;self=d.self;joined=true;reconnecting699=false;acknowledgeInput(d.ack);if(diag801){const receivedAt=performance.now();diag801.snapshot(receivedAt,raw);diag801.ack(d.ack,receivedAt);}$('join').disabled=true;if(fresh){avatarStatus('Karakter hazırlanıyor…','loading');canvas.focus();}const seen=new Set();for(const a of d.players){seen.add(a.id);const p=peers.get(a.id)||{x:a.x,y:a.y,canvas:null};p.state=a;p.lookKey=JSON.stringify(a.look);peers.set(a.id,p);if(a.id===self&&prediction802){const now=performance.now();if(fresh)prediction802.reset();prediction802.record(currentInput(),now);prediction802.snapshot(a,d.ack,d.ackAge,now,p);}}for(const [id,p] of peers)if(!seen.has(id)){releaseRaster696(p);peers.delete(id);}invite=d.invite||null;const nextObjects=Array.isArray(d.objects)?d.objects:[];courtBroadcast736=map.id==='court_grand_hall'?window.CourtBoard736?.normalize(d.broadcast)||null:null;auctionBroadcast746=map.id==='auction_royal_gallery'?window.AuctionBoard746?.normalize(d.broadcast)||null:null;auctionCamera747?.start(map,auctionBroadcast746,peers.get(self),performance.now(),{reduced:reducedMotion.matches,overview:overview697,baseZoom:baseZoom697,input:currentInput(),hidden:document.hidden});syncObjectFx698(nextObjects,fresh);objects=nextObjects;nearby=Array.isArray(d.nearby)?d.nearby:[];tokens=d.tokens||0;arenaScore707=map.id==='arena_championship'?d.scoreboard||null:null;quizBroadcast716=map.id==='late_answer_studio'?window.QuizBroadcast716?.normalize(d.broadcast)||null:null;neonBroadcast726=map.id==='microphone_neon_live'?window.NeonBroadcast726?.normalize(d.broadcast)||null:null;courtCamera737?.start(map,courtBroadcast736,peers.get(self),performance.now(),{reduced:reducedMotion.matches,overview:overview697,baseZoom:baseZoom697,input:currentInput(),hidden:document.hidden});neonCamera727?.start(map,neonBroadcast726,peers.get(self),performance.now(),{reduced:reducedMotion.matches||document.hidden,overview:overview697,baseZoom:baseZoom697,input:currentInput(),players:[...peers.values()]});quizPhaseSound718(quizBroadcast716);neonPhaseSound728(neonBroadcast726);courtPhaseSound738(courtBroadcast736,fresh);auctionPhaseSound748(auctionBroadcast746,fresh);if(quizCamera717){quizCamera717.start(map,quizBroadcast716,peers.get(self),performance.now(),{reduced:reducedMotion.matches||document.hidden,overview:overview697,baseZoom:baseZoom697,input:currentInput()});}if(fresh){const me=peers.get(self);if(me?.state.look){const now=performance.now();prioritizeLocalUntil=now+3500;prepareAvatar(me.state.character,now);}resetCameraLead697();if(me){camera.snap(me.x,me.y-65);arenaCamera708?.start(map,arenaScore707,me,performance.now(),{reduced:reducedMotion.matches,overview:overview697,baseZoom:baseZoom697});}lastInputAt=-Infinity;lastInputKey='';sendInput(true);}const t=performance.now();if(fresh||t-lastUi>=100){lastUi=t;status('Bağlı · '+peers.size+'/'+scene.maxPlayers+' oyuncu');updateSocial();}}
function reset(){quality807?.pause();wire806?.reset();lastResync806=-Infinity;prediction802?.reset();diag801?.pause();atlas804?.clear();AccessoryCore.clearGeometry?.();if(motionDebug){motionMetrics.rttMs=null;motionMetrics.tickMs=null;motionMetrics.tickIntervalMs=null;}$('join').disabled=false;avatarStatus('','idle');joined=false;pendingStopSeq=null;self=null;actionBusy=false;resetCameraLead697();for(const p of peers.values())releaseRaster696(p);peers.clear();for(const [character,entry] of pool)if(entry.error&&!entry.pending)pool.delete(character);invite=null;objectFx698.clear();lightLevels698.clear();soundMute698();lastSound698=-Infinity;objects=[];nearby=[];tokens=0;arenaScore707=null;quizBroadcast716=null;neonBroadcast726=null;courtBroadcast736=null;auctionBroadcast746=null;auctionBoardRenderer746?.clear();courtBoardRenderer736?.clear();arenaScoreRenderer707?.clear();arenaCamera708?.reset();quizCamera717?.reset();neonCamera727?.reset();courtCamera737?.reset();auctionCamera747?.reset();quizSoundState718?.reset();neonSoundState728?.reset();neonDanceKey728=null;courtSoundState738?.reset();auctionSoundState748?.reset();clear();updateSocial();}
let joinWanted699=false,joinPending699=false,joinGeneration699=0,reconnecting699=false;
function cancelJoin699(){joinWanted699=false;joinPending699=false;reconnecting699=false;joinGeneration699++;sceneLoadStarted=null;}
function requestJoin699(){if(!joinWanted699||joinPending699||joined||!socket.connected)return;joinPending699=true;const generation=++joinGeneration699,started=motionDebug?performance.now():0;$('join').disabled=true;socket.timeout(8000).emit('motion:join',{...(wire806?{wire:MotionWire806.VERSION}:{}),cosmetics:8084},(e,d)=>{if(generation!==joinGeneration699||!joinWanted699)return;joinPending699=false;if(e||d?.error||!d?.self||!Array.isArray(d.players)){cancelJoin699();socket.disconnect();reset();status(e?'Oda yanıt vermedi. Tekrar dene.':d?.error||'Sahneye bağlanılamadı.');return;}if(motionDebug)motionMetrics.joinMs=performance.now()-started;receive(d);});}
socket.on('connect',requestJoin699);
socket.on('motion:state',d=>{if(!joinWanted699||!joined)return;if(d?.v===806&&wire806){const start=diag801?performance.now():0,result=wire806.decode(d);if(diag801)diag801.sample('wireDecodeMs',performance.now()-start);if(result.view){receive(result.view,d);return;}if(result.error!=='stale'){diag801?.count('wireRejected');const now=performance.now();if(socket.connected&&now-lastResync806>=500){lastResync806=now;socket.emit('motion:resync');}}return;}receive(d);});
socket.on('motion:ended',d=>{cancelJoin699();socket.disconnect();reset();releaseAvatarPool();status(d?.message||'Oturum sona erdi.');});
socket.on('connect_error', error => {
  if (joinWanted699 && reconnecting699 && socket.active) return;
  cancelJoin699();
  socket.disconnect();
  reset();
  status(error.message || 'Bağlantı kurulamadı. Tekrar dene.');
});
socket.on('disconnect', () => {
  joinPending699 = false;
  joinGeneration699++;
  reset();
  if (joinWanted699 && socket.active) {
    if (!reconnecting699) startSceneLoad();
    reconnecting699 = true;
    $('join').disabled = true;
    status('Bağlantı kesildi. Yeniden bağlanılıyor…');
  } else {
    cancelJoin699();
    status('Bağlantı kesildi.');
  }
});
$('join').onclick=()=>{if(joined||joinWanted699)return;joinWanted699=true;startSceneLoad();$('join').disabled=true;status('Sahneye bağlanılıyor…');if(socket.connected)requestJoin699();else socket.connect();};$('leave').onclick=()=>{cancelJoin699();socket.disconnect();reset();releaseAvatarPool();status('Odadan ayrıldın.');};window.addEventListener('pagehide',()=>{cancelJoin699();socket.disconnect();reset();releaseAvatarPool();});$('world').tabIndex=0;$('world').setAttribute('aria-label','Hareket alanı; WASD veya yön tuşları ile hareket et');$('world').addEventListener('pointerdown',()=>$('world').focus());
const socialNames={highfive:'Çak!',celebrate:'Birlikte kutla'};
function updateObjects(){const me=peers.get(self)?.state,hold=objects.find(o=>o.id===me?.holding),best=nearby.find(n=>n.available),nearest=objects.find(o=>o.id===(best||nearby[0])?.id);$('objectInfo').textContent=hold?hold.name+' kullanılıyor.':nearest?nearest.name+(nearest.owner?' · Dolu':nearest.remaining>0?' · Yenileniyor':best?' · Hazır':' · Dur ve yaklaş'):'Bir nesneye yaklaş.';$('useObject').textContent=hold?'Bırak (E)':nearest&&best?'Kullan (E)':'Etkileş (E)';$('useObject').disabled=!joined||actionBusy||(!hold&&!best);const quick=$('quizQuickUse');if(quick&&['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)){quick.hidden=false;quick.disabled=$('useObject').disabled;quick.textContent=hold?'Bırak':best?'Kullan':'Etkileş';quick.setAttribute('aria-label',hold?hold.name+' bırak':best&&nearest?nearest.name+' kullan':'Etkileş');} $('tokens').textContent='Test jetonu: '+tokens;practice706?.sync(window.ArenaPractice706.eligible(map,joined,me,objects));}
function updateSocial(){updateObjects();const me=peers.get(self)?.state,sel=$('socialTarget'),others=[...peers.values()].map(p=>p.state).filter(a=>a.id!==self),signature=JSON.stringify(others.map(a=>[a.id,a.name]));if(signature!==rosterKey){const prev=sel.value;sel.replaceChildren(new Option('Oyuncu seç',''),...others.map(a=>new Option(a.name,a.id)));sel.value=others.some(a=>a.id===prev)?prev:others.length===1?others[0].id:'';rosterKey=signature;}const target=peers.get(sel.value)?.state,near=!!(me&&target&&Math.hypot(me.x-target.x,me.y-target.y)<=180);for(const b of document.querySelectorAll('[data-solo]')){if(b.dataset.solo==='dance'){b.hidden=map.id!=='microphone_neon_live';const z=map.zones.find(z=>z.id==='center'),inside=!!(me&&z&&me.x>=z.x&&me.x<=z.x+z.w&&me.y>=z.y&&me.y<=z.y+z.h);b.disabled=!joined||actionBusy||!me?.canAct||!!invite||!inside;}else if(b.dataset.solo==='paddle'){b.hidden=map.id!=='auction_royal_gallery';b.disabled=b.hidden||!joined||actionBusy||!me?.canAct||!!invite;}else if(b.dataset.solo==='objection'){b.hidden=map.id!=='court_grand_hall';b.disabled=b.hidden||!joined||actionBusy||!me?.canAct||!!invite;}else b.disabled=!joined||actionBusy||!me?.canAct||!!invite;}for(const b of document.querySelectorAll('[data-pair]'))b.disabled=!joined||actionBusy||!me?.canAct||!target?.canAct||!near||!!invite;$('accept').disabled=!joined||actionBusy||invite?.to!==self;$('reject').disabled=!joined||actionBusy||invite?.to!==self;$('cancel').disabled=!joined||actionBusy||(!invite&&!me?.effect);$('inviteStatus').textContent=invite?(invite.to===self?'Gelen davet: '+(peers.get(invite.from)?.state.name||'Oyuncu'):'Davet gönderildi')+' · '+socialNames[invite.kind]+' · '+Math.ceil(invite.remaining)+' sn':target?(near?'Etkileşim mesafesinde':'Oyuncuya yaklaş'):'Bekleyen davet yok.';}
function socialAction(b){if(!joined||actionBusy||!socket.connected)return;const generation=joinGeneration699;actionBusy=true;updateSocial();socket.timeout(5000).emit('motion:social',b,(e,d)=>{if(generation!==joinGeneration699||!joined)return;actionBusy=false;$('socialStatus').textContent=e?'Sunucu yanıt vermedi.':d?.error||'İşlem gönderildi.';updateSocial();});}
$('useObject').onclick=()=>{const me=peers.get(self)?.state;if(me?.holding)socialAction({action:'objectLeave'});else{const best=nearby.find(n=>n.available);if(best)socialAction({action:'objectUse',target:best.id});}};$('quizQuickUse')?.addEventListener('click',()=>{if(['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)&&!$('useObject').disabled)$('useObject').click();});$('socialTarget').onchange=updateSocial;for(const b of document.querySelectorAll('[data-solo]'))b.onclick=()=>socialAction({action:'solo',kind:b.dataset.solo});for(const b of document.querySelectorAll('[data-pair]'))b.onclick=()=>socialAction({action:'request',kind:b.dataset.pair,target:$('socialTarget').value});$('accept').onclick=()=>socialAction({action:'respond',accept:true});$('reject').onclick=()=>socialAction({action:'respond',accept:false});$('cancel').onclick=()=>socialAction({action:'cancel'});updateSocial();
function acceptsMovementKeys(target) {
  return !target?.isContentEditable && !target?.closest?.('input, select, textarea, button');
}
window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (practice706?.isOpen()) {
    if (key === 'escape') {
      practice706.close();
      clear();
    }
    return;
  }
  if (!joined || !acceptsMovementKeys(event.target)) return;
  if (key === 'e' && !event.repeat) {
    event.preventDefault();
    $('useObject').click();
    return;
  }
  if (!Object.hasOwn(km, key)) return;
  event.preventDefault();
  if (!event.repeat && !keys.has(key)) {
    keys.add(key);
    syncControls();
    sendInput();
  }
});
window.addEventListener('keyup', event => {
  if (!keys.delete(event.key.toLowerCase())) return;
  syncControls();
  sendInput();
});
document.addEventListener('focusin', event => {
  if (acceptsMovementKeys(event.target) || keys.size === 0) return;
  keys.clear();
  syncControls();
  sendInput();
});
window.addEventListener('blur', clear);
window.addEventListener('pagehide', clear);
document.addEventListener('visibilitychange',()=>{clear();if(document.hidden){diag801?.pause();practice706?.close();arenaCamera708?.cancel();quizCamera717?.cancel();neonCamera727?.cancel();courtCamera737?.cancel();auctionCamera747?.cancel();stopDrawing();}else{queueDrawing();}});
function releaseTouch(event) {
  if (!touch.delete(event.pointerId)) return;
  syncControls();
  sendInput();
}
window.addEventListener('pointerup', releaseTouch, true);
window.addEventListener('pointercancel', releaseTouch, true);
for(const b of document.querySelectorAll('[data-dir]')){b.onpointerdown=e=>{if(!joined||practice706?.isOpen()||e.button!==0)return;e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}touch.set(e.pointerId,b.dataset.dir);syncControls();sendInput();};b.onpointermove=e=>{if(!touch.has(e.pointerId)||b.dataset.dir==='run')return;const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-dir]'),dir=hit&&hit.dataset.dir!=='run'?hit.dataset.dir:null;if(touch.get(e.pointerId)!==dir){touch.set(e.pointerId,dir);syncControls();sendInput();}};b.onlostpointercapture=releaseTouch;}
setInterval(()=>sendInput(),40);
if (motionDebug) {
  setInterval(() => {
    if (document.hidden || !joined || !socket.connected) return;
    const generation = joinGeneration699;
    const started = performance.now();
    socket.timeout(2000).volatile.emit('motion:probe', (error, sample) => {
      if (generation !== joinGeneration699 || !joined) return;
      motionMetrics.rttMs = error ? null : performance.now() - started;
      motionMetrics.tickMs = sample?.tickMs ?? null;
      motionMetrics.tickIntervalMs = sample?.tickIntervalMs ?? null;
      if(!error&&diag801){diag801.sample('rttMs',motionMetrics.rttMs);diag801.sample('serverTickCostMs',motionMetrics.tickMs);diag801.sample('serverTickIntervalMs',motionMetrics.tickIntervalMs);}
    });
  }, 5000);
}
// Adaptive visual budget; never changes the server tick or input rate.
function quality696(q,ms,active){if(!active||!Number.isFinite(ms)||ms<=0||ms>1000){q.sum=0;q.count=0;q.good=0;q.bad=0;return q.level;}q.sum+=ms;q.count++;if(q.sum<1500)return q.level;const fps=1000*q.count/q.sum;q.fps=Math.round(fps);q.sum=0;q.count=0;if(fps<42){q.bad++;q.good=0;}else if(fps>54){q.good++;q.bad=0;}else{q.bad=0;q.good=0;}if(q.bad>=2){q.level=Math.min(2,q.level+1);q.bad=0;}if(q.good>=4){q.level=Math.max(0,q.level-1);q.good=0;}return q.level;}
function spriteInterval696(a, local, level, distant, crowded) {
  if (a.holding) return 250;
  if (local || a.emote || a.effect) return 85;
  if (distant) return a.mode === 'idle' ? (level === 2 ? 320 : 250) : (level === 2 ? 180 : 145);
  if (a.mode === 'idle' && crowded) return level === 2 ? 250 : 200;
  if (level === 0) return 85;
  if (a.mode === 'idle') return level === 1 ? 170 : 250;
  return level === 1 ? 110 : 145;
}
function distantAvatar(p, me) {
  if (!me || p === me) return false;
  const dx = p.x - me.x;
  const dy = p.y - me.y;
  const cutoff = p.distant ? 550 : 650;
  p.distant = dx * dx + dy * dy >= cutoff * cutoff;
  return p.distant;
}
const visualBudget={level:0,sum:0,count:0,good:0,bad:0,fps:0};
const lowPower807=window.matchMedia('(max-width: 600px)').matches||(Number.isFinite(navigator.deviceMemory)&&navigator.deviceMemory<=4);let graphicsStorage807;try{graphicsStorage807=window.localStorage;}catch{}
const quality807=window.MotionQuality807?.create({mode:window.MotionQuality807.read(graphicsStorage807),lowPower:lowPower807});
function graphicsUi807(){if(!quality807)return;const state=quality807.state();visualBudget.level=state.level;visualBudget.fps=state.fps;const select=$('graphicsQuality'),label=$('graphicsStatus');if(select&&select.value!==state.mode)select.value=state.mode;const title=state.mode==='auto'?'Otomatik · '+state.label:state.label;if(label&&label.textContent!==title)label.textContent=title;canvas.dataset.graphicsQuality=state.label;}
$('graphicsQuality')?.addEventListener('change',()=>{if(!quality807)return;quality807.select($('graphicsQuality').value);window.MotionQuality807.write(graphicsStorage807,$('graphicsQuality').value);graphicsUi807();syncCanvasResolution();});graphicsUi807();
const lowMemory804=window.matchMedia('(max-width: 600px)').matches||(Number.isFinite(navigator.deviceMemory)&&navigator.deviceMemory<=4),atlas804=window.MotionAtlas804?.create(document,{localBytes:(lowMemory804?12:24)*1024*1024,remoteBytes:(lowMemory804?12:24)*1024*1024});
// Release cold raster buffers; keep downloaded source assets for quick re-entry.
function releaseSeatRaster(p){if(p.nativeSeatCanvas){p.nativeSeatCanvas.width=0;p.nativeSeatCanvas.height=0;p.nativeSeatCanvas=null;}}
function releaseRaster696(p){releaseSeatRaster(p);if(p.canvas){p.canvas.width=0;p.canvas.height=0;}p.canvas=null;p.bounds=null;p.sig=null;p.atlasKey=null;p.lastRasterBuild=-Infinity;p.drawn=0;}
function coldRaster696(p,t,local,visible){if(local||visible||!Number.isFinite(p.lastVisible)){p.lastVisible=t;return false;}return !!p.canvas&&t-p.lastVisible>=15000;}
function sweepMemory696(t,r){const active=new Set();for(const p of peers.values()){active.add(p.state.character);if(coldRaster696(p,t,p.state.id===self,inView696(r,p.x,p.y,150,230,60)))releaseRaster696(p);}for(const [ch,v] of pool){if(active.has(ch)){v.unusedSince=null;continue;}if(v.unusedSince==null)v.unusedSince=t;if(!v.pending&&t-v.unusedSince>=30000){v.dispose?.();pool.delete(ch);}}}
let lastSweep696=-Infinity, prioritizeLocalUntil=0, movingPeerRefreshes=0;
function releaseAvatarPool() {
  atlas804?.clear();AccessoryCore.clearGeometry?.();
  for (const entry of pool.values()) {
    entry.controller?.abort();
    entry.dispose?.();
  }
  pool.clear();
}
function prepareAvatar(character, now) {
  let entry = pool.get(character);
  if (!entry) {
    entry = { attempts: 0, retryAt: 0, unusedSince: null };
    pool.set(character, entry);
  }
  if (entry.binding || entry.pending || entry.attempts >= 3 || now < entry.retryAt) return entry;
  entry.pending = true;
  entry.controller = new AbortController();
  entry.attempts++;
  diag801?.avatar(character,'attempt');
  const started = motionDebug ? performance.now() : 0;
  PartyAvatar600.create(character, $('frames'), {signal:entry.controller.signal,legacy:entry.forceLegacy===true||new URLSearchParams(location.search).get('motionRuntime')==='legacy',onTiming:diag801?(stage,ms)=>diag801.avatar(character,stage,ms):undefined}).then(avatar => {
    if (pool.get(character) !== entry) {
      avatar.dispose();
      return;
    }
    try {
      entry.backend=avatar.backend||'iframe';
      entry.binding = CosmeticStandard570.bind(character, avatar.api);
      entry.renderNativeSeat = avatar.api.pose555;
      entry.dispose = avatar.dispose;
      entry.error = null;
      if (motionDebug) {motionMetrics.backends[character]=entry.backend;motionMetrics.avatars[character]=performance.now()-started;diag801?.avatar(character,'ready',motionMetrics.avatars[character]);}
    } catch (error) {
      avatar.dispose();
      if(avatar.backend==='detached'){entry.forceLegacy=true;entry.binding=null;}
      throw error;
    }
  }).catch(error => {
    if (pool.get(character) !== entry) return;
    entry.error = error.message || 'Karakter yüklenemedi';
    diag801?.avatar(character,'error');
    entry.retryAt = performance.now() + 1000 * entry.attempts;
    console.warn('KEKIP hareketli karakter:', character, entry.error);
  }).finally(() => {
    entry.pending = false;
    entry.controller = null;
    if (!joined && !entry.binding && pool.get(character) === entry) pool.delete(character);
  });
  return entry;
}
function animatePeer(p, dt, input, beforeX, beforeY) {
  const state = p.state;
  const oldVisual=p.visualMotion;
  p.visualMotion = null;
  if(input&&!state.holding&&!state.emote&&!state.effect&&(!(input.x||input.y)||p.predictionStale)){p.visualMotion={dir:oldVisual?.dir??p.animation?.dir??state.dir,mode:'idle'};p.animation={phase:p.animation?.phase??state.phase??0,age:state.age,dir:p.visualMotion.dir,moving:false,serverAge:state.age,rate:0};return;}
  if (input && !state.holding && !state.emote && !state.effect) {
    const dx = p.x - beforeX;
    const dy = p.y - beforeY;
    if ((input.x || input.y) && dx * input.x + dy * input.y > .001) {
      const horizontal = dx >= 0 ? 'right' : 'left';
      const vertical = dy >= 0 ? 'front' : 'back';
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      const previous = p.animation?.dir ?? state.dir;
      let dir = ax > ay ? horizontal : vertical;
      if (previous === horizontal && ax > 0 && ax >= ay * .85) dir = horizontal;
      if (previous === vertical && ay > 0 && ay >= ax * .85) dir = vertical;
      p.visualMotion = { dir, mode: input.run ? 'run' : 'walk' };
      if (dir !== state.dir || p.visualMotion.mode !== state.mode) {
        const phase = ((p.animation?.phase ?? state.phase ?? 0) + dt * (input.run ? 2.1 : 1.25)) % 1;
        p.animation = { ...p.animation, dir, phase, age: state.age, moving: true, serverAge: state.age, rate: input.run ? 2.1 : 1.25 };
        return;
      }
    }
  }
  MotionSmooth693.animation(p, dt);
}
function shouldWaitForLocalAvatar(character, remote, now) {
  if (!remote || now >= prioritizeLocalUntil || canvas.dataset.avatarState !== 'loading' || pool.has(character)) return false;
  const local = peers.get(self)?.state;
  return Boolean(local?.look && local.character !== character);
}
function prepareNativeSeat(peer, renderer, state, extras) {
  const seatState = {...state, mode:'idle', phase:0, emote:null, emoteAge:0};
  const frame = renderer?.(seatState);
  if (!frame) {
    releaseSeatRaster(peer);
    return;
  }
  const composed = AccessoryCore.compose(frame, seatState, extras, false, 'gece');
  if (!peer.nativeSeatCanvas) {
    peer.nativeSeatCanvas = document.createElement('canvas');
    peer.nativeSeatCanvas.width = frame.width;
    peer.nativeSeatCanvas.height = frame.height;
  }
  const ctx = peer.nativeSeatCanvas.getContext('2d');
  ctx.clearRect(0, 0, frame.width, frame.height);
  ctx.drawImage(composed, 0, 0);
}
function deferMovingPeerRefresh(age, interval, used) {
  return used >= 2 && age < interval + 65;
}
function image(p,t,distant){
 const a=p.state,local=a.id===self,dir=p.visualMotion?.dir??a.dir,mode=p.visualMotion?.mode??a.mode,held=!!a.holding,nativeSeat=a.character==='gece'&&p.seatProgress>.55&&(dir==='left'||dir==='right');
 if(!nativeSeat)releaseSeatRaster(p);
 const sig=p.lookKey+':'+dir+':'+mode+':'+(a.emote||'')+':'+(a.holding||'')+':'+nativeSeat,matched=!!p.canvas&&p.sig===sig;
 if(!a.look){if(local)avatarStatus('Kayıtlı karakter bilgisi bulunamadı.','error');return null;}
 const st={...a,dir,pose:'stand',mode:held?'idle':mode,phase:held?0:(p.animation?.phase??a.phase),age:p.animation?.age??a.age,emote:held?null:a.emote||null,emoteAge:held?0:Math.min(2.3,(a.emoteAge||0)+(a.emote?Math.max(0,Math.min(.10,(p.animation?.age??a.age)-a.age)):0))};
 const frame=atlas804&&!nativeSeat&&!(p.seatProgress>0)?MotionAtlas804.frame(a.character,p.lookKey,st,local):null;
 const copy=im=>{if(!p.canvas){p.canvas=document.createElement('canvas');p.canvas.width=640;p.canvas.height=540;}const ctx=p.canvas.getContext('2d');ctx.clearRect(0,0,640,540);ctx.drawImage(im,0,0,640,540);};
 if(frame){const hit=atlas804.get(frame);if(hit){if(!matched||p.atlasKey!==frame.key)copy(hit);p.atlasKey=frame.key;p.bounds=null;p.sig=sig;p.drawn=t;if(local&&canvas.dataset.avatarState!=='ready')avatarStatus('','ready');return p.canvas;}}
 if(matched){
  const crowded=peers.size>=6,interval=frame&&local&&mode!=='idle'?Math.max(50,visualBudget.level===2?85:50):spriteInterval696(a,local,visualBudget.level,distant,crowded),age=t-(p.lastRasterBuild??p.drawn);
  if(age<interval)return p.canvas;
  if(!local&&crowded&&mode!=='idle'&&!held&&!a.emote&&!a.effect&&deferMovingPeerRefresh(age,interval,movingPeerRefreshes))return p.canvas;
 }
 if(frame&&!local&&movingPeerRefreshes>=2)return matched?p.canvas:null;
 if(shouldWaitForLocalAvatar(a.character,!local,t))return null;
 const v=prepareAvatar(a.character,t);if(!v.binding){if(local&&v.error)avatarStatus(v.attempts<3?'Karakter yeniden hazırlanıyor…':'Karakter yüklenemedi. Tekrar bağlanmayı dene.',v.attempts<3?'loading':'error');return null;}
 if(!local&&frame)movingPeerRefreshes++;
 try{
  const key=p.lookKey;if(v.key!==key){const applyStart=diag801?performance.now():0,resolved=v.binding.apply(a.look);if(diag801){diag801.sample('lookApplyMs',performance.now()-applyStart);diag801.count('lookApplies');}v.extras={...resolved.overlays};if(a.character==='golge'&&resolved.native.wristStyle&&resolved.native.wristStyle!=='none')v.extras.wrist=resolved.native.wristStyle;v.key=key;}
  const drawState=frame?.state||st,nativeStart=diag801?performance.now():0,im=v.binding.render(drawState);if(diag801)diag801.sample('nativeRenderMs',performance.now()-nativeStart);if(!im){if(local)avatarStatus('Karakter karesi hazırlanıyor…','loading');return null;}
  const composeStart=diag801?performance.now():0,composed=AccessoryCore.compose(im,drawState,v.extras,false,a.character,frame?.key);if(diag801)diag801.sample('cosmeticComposeMs',performance.now()-composeStart);
  copy(composed);p.bounds=(['bench','arena_seat_b','arena_seat_c'].includes(a.holding)||(quizFurniture712&&PartyPose661.quizSeat714?.(a.holding))||(neonFurniture722&&PartyPose661.neonSeat724?.(a.holding))||(courtFurniture732&&PartyPose661.courtSeat734?.(a.holding))||(auctionFurniture742&&PartyPose661.auctionSeat744?.(a.holding))||p.seatProgress>0)?PartyPose661.bounds(p.canvas):null;
  if(local&&canvas.dataset.avatarState!=='ready'){if(!(p.bounds||PartyPose661.bounds(p.canvas)))throw Error('Karakter karesi boş');avatarStatus('','ready');}
  if(nativeSeat){try{prepareNativeSeat(p,v.renderNativeSeat,st,v.extras);}catch{releaseSeatRaster(p);}}
  p.atlasKey=frame&&atlas804.put(frame,composed)?frame.key:null;p.sig=sig;p.drawn=t;p.lastRasterBuild=t;return p.canvas;
 }catch(e){if(v.backend==='detached'&&!v.forceLegacy){v.dispose?.();v.binding=null;v.dispose=null;v.forceLegacy=true;v.attempts=0;v.retryAt=t;v.key=null;atlas804?.invalidate(a.character);AccessoryCore.clearGeometry?.();for(const peer of peers.values())if(peer.state.character===a.character)releaseRaster696(peer);diag801?.count('avatarRuntimeFallbacks');if(local)avatarStatus('Uyumlu karakter çizimi hazırlanıyor…','loading');}else if(local)avatarStatus('Kombin çizilemedi: '+e.message,'error');return null;}
}
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const floor=document.createElement('canvas');floor.width=map.width;floor.height=map.height;PartyVisual667.paintFloor(floor.getContext('2d'),map,SceneTheme699.get(game));SceneTheme699.paint(floor.getContext('2d'),map,game);const arenaLighting705=window.ArenaLighting705?.enabled(map)?window.ArenaLighting705:null,arenaLightRenderer705=arenaLighting705?.createRenderer(document);// Arena floor is already painted by SceneTheme699; do not overwrite the new design.
// Visual changes follow confirmed object snapshots; initial join never replays effects.
function objectChanges698(previous,next,t,fresh=false){if(fresh)return [];const old=new Map(previous.map(o=>[o.id,o]));return next.flatMap(o=>{const p=old.get(o.id);if(!p)return [];let kind=null;if(o.kind==='token'&&!(p.remaining>0)&&o.remaining>0)kind='collect';else if(o.kind==='token'&&p.remaining>0&&!(o.remaining>0))kind='respawn';else if(o.kind==='light'&&!!o.on!==!!p.on)kind=o.on?'lightOn':'lightOff';else if(o.owner!==p.owner)kind=o.owner?'occupy':'release';return kind?[{id:o.id,kind,start:t}]:[];});}
function objectPulse698(event,t,reduced=false){if(!event)return null;const age=(t-event.start)/1000;if(age<0||age>=.65)return null;const progress=age/.65;return {kind:event.kind,alpha:(1-progress)*.8,radius:reduced?26:22+progress*32};}
// Short original sound cues, no external audio assets or continuous audio loop.
function soundCue698(kind,objectKind){if(kind==='collect')return [[660,0,.08],[880,.075,.10]];if(kind==='respawn')return [];if(kind==='lightOn')return [[440,0,.10],[554,.07,.10]];if(kind==='lightOff')return [[440,0,.10],[330,.07,.08]];if(kind==='occupy')return objectKind==='console'?[[392,0,.07],[523,.065,.09]]:[[260,0,.09]];if(kind==='release')return [[220,0,.07]];return [];}
function soundVolume698(distance){return Number.isFinite(distance)?Math.max(0,1-Math.max(0,distance)/380)*.065:0;}
let soundEnabled698=true,soundCtx698=null,soundBus698=null,lastSound698=-Infinity;
const quizSound718=window.QuizSound718?.enabled(map)?window.QuizSound718:null,quizSoundState718=quizSound718?.create();
const neonSound728=window.NeonSound728?.enabled(map)?window.NeonSound728:null,neonSoundState728=neonSound728?.create();let neonDanceKey728=null;
const courtSound738=window.CourtSound738?.enabled(map)?window.CourtSound738:null,courtSoundState738=courtSound738?.create();
const auctionSound748=window.AuctionSound748?.enabled(map)?window.AuctionSound748:null,auctionSoundState748=auctionSound748?.create();
function auctionPhaseSound748(b,fresh){if(!auctionSound748)return;let muted=!soundEnabled698||document.hidden;try{muted=muted||(window.parent!==window&&window.parent.document.documentElement.dataset.kpSound==='off');}catch{}const t=performance.now(),allowed=!muted&&quizSoundAllowed718(),events=auctionSoundState748.events(b,[...peers.values()].map(p=>p.state),self,t,allowed,fresh);if(muted){auctionSoundState748.discard();return;}for(const e of events){if(t-lastSound698<160)break;if(auctionSound748.play(soundCtx698,soundBus698,e.kind,e.volume))lastSound698=t;}}
function courtPhaseSound738(b,fresh){if(!courtSound738)return;let muted=!soundEnabled698||document.hidden;try{muted=muted||(window.parent!==window&&window.parent.document.documentElement.dataset.kpSound==='off');}catch{}const t=performance.now(),allowed=!muted&&quizSoundAllowed718(),events=courtSoundState738.events(b,[...peers.values()].map(p=>p.state),self,t,allowed,fresh);if(muted){courtSoundState738.discard();return;}for(const e of events){if(t-lastSound698<160)break;if(courtSound738.play(soundCtx698,soundBus698,e.kind,e.volume))lastSound698=t;}}
function neonPhaseSound728(b){if(!neonSound728)return;const allowed=quizSoundAllowed718(),cue=neonSoundState728.phase(b,performance.now(),allowed);if(!soundEnabled698||document.hidden){neonSoundState728.discard();neonDanceKey728=peers.get(self)?.state.effect?.kind==='dance'?'dance':null;return;}try{if(window.parent!==window&&window.parent.document.documentElement.dataset.kpSound==='off'){neonSoundState728.discard();neonDanceKey728=peers.get(self)?.state.effect?.kind==='dance'?'dance':null;return;}}catch{}const t=performance.now();if(cue&&allowed&&neonSound728.play(soundCtx698,soundBus698,cue,.014))lastSound698=t;const me=peers.get(self)?.state,e=me?.effect,key=e?.kind==='dance'?'dance':null;if(key&&key!==neonDanceKey728&&allowed&&t-lastSound698>=160&&neonSound728.play(soundCtx698,soundBus698,'dance',.009))lastSound698=t;neonDanceKey728=key;}
function quizSoundAllowed718(){if(!soundEnabled698||document.hidden||!joined||soundCtx698?.state!=='running'||!soundBus698)return false;try{if(window.parent!==window&&window.parent.document.documentElement.dataset.kpSound==='off')return false;}catch{}return true;}
function quizPhaseSound718(b){const cue=quizSoundState718?.phase(b);if(!cue||!quizSoundAllowed718())return;const t=performance.now();if(cue==='countdown'&&t-lastSound698<160)return;if(quizSound718.play(soundCtx698,soundBus698,cue,cue==='countdown'?.012:.022))lastSound698=t;}
try{soundEnabled698=localStorage.getItem('kekip-party-sound')!=='off';}catch{}
function soundUi698(){const b=$('soundToggle');if(b){b.textContent=soundEnabled698?'Ses açık':'Ses kapalı';b.setAttribute('aria-pressed',String(soundEnabled698));}}
function soundMute698(){neonSoundState728?.discard();courtSoundState738?.discard();auctionSoundState748?.discard();if(soundBus698&&soundCtx698){soundBus698.gain.cancelScheduledValues(soundCtx698.currentTime);soundBus698.gain.setValueAtTime(0,soundCtx698.currentTime);}}
function unlockSound698(){if(!soundEnabled698||document.hidden)return;try{if(!soundCtx698){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;soundCtx698=new Audio();soundBus698=soundCtx698.createGain();soundBus698.gain.value=1;soundBus698.connect(soundCtx698.destination);}soundBus698.gain.setValueAtTime(1,soundCtx698.currentTime);if(soundCtx698.state==='suspended'||soundCtx698.state==='interrupted')soundCtx698.resume().catch(()=>{});}catch{}}
function playObjectSound698(e,o,me){if(auctionSound748){if(!quizSoundAllowed718()||!me||!o||auctionBroadcast746?.phase!=='lobby')return;const cue=auctionSound748.objectCue(e,o),v=Math.min(.012,soundVolume698(Math.hypot(o.x-me.x,o.y-me.y))*.23),t=performance.now();if(cue&&v>0&&t-lastSound698>=160&&auctionSound748.play(soundCtx698,soundBus698,cue,v))lastSound698=t;return;}if(courtSound738){if(!quizSoundAllowed718()||!me||!o||courtBroadcast736?.phase!=='lobby')return;const cue=courtSound738.objectCue(e,o),v=Math.min(.014,soundVolume698(Math.hypot(o.x-me.x,o.y-me.y))*.25),t=performance.now();if(cue&&v>0&&t-lastSound698>=160&&courtSound738.play(soundCtx698,soundBus698,cue,v))lastSound698=t;return;}if(neonSound728){if(!quizSoundAllowed718()||!me||!o)return;const cue=neonSound728.objectCue(e,o),v=Math.min(.014,soundVolume698(Math.hypot(o.x-me.x,o.y-me.y))*.25),t=performance.now();if(cue&&v>0&&t-lastSound698>=160&&neonSound728.play(soundCtx698,soundBus698,cue,v))lastSound698=t;return;}if(quizSound718&&o?.kind==='console'&&['occupy','release'].includes(e.kind)){if(quizSoundAllowed718()&&me){const volume=Math.min(.022,soundVolume698(Math.hypot(o.x-me.x,o.y-me.y))*.4),t=performance.now();if(volume>0&&t-lastSound698>=110){lastSound698=t;quizSound718.play(soundCtx698,soundBus698,e.kind,volume);}}return;}if(quizSound718&&!quizSoundAllowed718())return;if(!soundEnabled698||document.hidden||!joined||!me||!o||soundCtx698?.state!=='running'||!soundBus698)return;const notes=soundCue698(e.kind,o.kind),volume=soundVolume698(Math.hypot(o.x-me.x,o.y-me.y)),t=performance.now();if(!notes.length||volume<=0||t-lastSound698<110)return;lastSound698=t;try{const start=soundCtx698.currentTime;soundBus698.gain.setValueAtTime(1,start);for(const [hz,delay,duration] of notes){const osc=soundCtx698.createOscillator(),gain=soundCtx698.createGain(),at=start+delay;osc.type='sine';osc.frequency.setValueAtTime(hz,at);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(volume,at+.008);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);osc.connect(gain);gain.connect(soundBus698);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(at);osc.stop(at+duration+.01);}}catch{}}
$('soundToggle')?.addEventListener('click',()=>{soundEnabled698=!soundEnabled698;try{localStorage.setItem('kekip-party-sound',soundEnabled698?'on':'off');}catch{}if(soundEnabled698)unlockSound698();else soundMute698();soundUi698();});document.addEventListener('pointerdown',unlockSound698,{passive:true});document.addEventListener('keydown',unlockSound698);document.addEventListener('visibilitychange',()=>{if(document.hidden)soundMute698();});window.addEventListener('pagehide',soundMute698);soundUi698();
const objectFx698=new Map();
function syncObjectFx698(next,fresh){if(fresh)objectFx698.clear();for(const e of objectChanges698(objects,next,performance.now(),fresh)){objectFx698.set(e.id,e);playObjectSound698(e,next.find(o=>o.id===e.id),peers.get(self)?.state);}const ids=new Set(next.map(o=>o.id));for(const id of objectFx698.keys())if(!ids.has(id))objectFx698.delete(id);}
function drawObjectPulse698(g,o,t,reduced){const e=objectFx698.get(o.id),p=objectPulse698(e,t,reduced);if(!p){if(e)objectFx698.delete(o.id);return;}g.save();g.globalAlpha=p.alpha;g.strokeStyle=p.kind==='collect'||p.kind==='respawn'?'#ffd47f':p.kind==='lightOff'||p.kind==='release'?'#ac9bbf':'#78f1b7';g.lineWidth=2;g.beginPath();g.ellipse(0,-6,p.radius,p.radius*.35,0,0,Math.PI*2);g.stroke();g.restore();}
// The console's state comes from the room snapshot; screen motion is cosmetic.
function consoleFrame698(o,t,reduced=false){const active=!!o.owner,phase=active&&!reduced?((Math.max(0,t)%1600)/1600):0;return {active,phase,bars:[0,1,2,3].map(i=>active?5+(reduced?i*2:Math.round((.5+.5*Math.sin(phase*Math.PI*2+i*1.4))*12)):3),led:active?'#78f1b7':'#877a9f'};}
function consolePose698(p,dt,reduced=false){const target=['console','arena_console_b'].includes(p.state.holding)?1:0,step=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt))/.2:0;let v=Number.isFinite(p.consoleProgress)?p.consoleProgress:target;if(reduced)v=target;else v=target?Math.min(1,v+step):Math.max(0,v-step);p.consoleProgress=v;const eased=v*v*(3-2*v);return 1-.035*eased;}
function drawConsoleScreen698(g,o,t,reduced){const f=consoleFrame698(o,t,reduced);g.save();g.fillStyle=f.active?'#183c40':'#283548';g.fillRect(-23,-56,46,26);g.fillStyle=f.active?'#74efc8':'#607b9a';for(let i=0;i<f.bars.length;i++)g.fillRect(-18+i*9,-34-f.bars[i],5,f.bars[i]);g.fillStyle=f.active?'#a6f9e0':'#71839d';g.fillRect(-18,-53,27,2);if(f.active&&!reduced){g.globalAlpha=.3;g.fillRect(-22,-54+Math.floor(f.phase*21),44,2);g.globalAlpha=1;}g.fillStyle=f.led;g.beginPath();g.arc(24,-18,2.5,0,Math.PI*2);g.fill();g.restore();}
// Cache the light texture once; only opacity changes while rendering.
function lightLevel698(current,on,dt,reduced=false){const target=on?1:0;if(reduced||!Number.isFinite(current))return target;const delta=Math.max(0,Math.min(.05,dt||0))/.35;return on?Math.min(1,current+delta):Math.max(0,current-delta);}
function lightGlow698(level,t,reduced=false){return level*(reduced?1:.94+.06*Math.cos(t*Math.PI/1800));}
const lightLevels698=new Map();
const lightTexture698=document.createElement('canvas');lightTexture698.width=320;lightTexture698.height=320;const lightCtx698=lightTexture698.getContext('2d'),lightGradient698=lightCtx698.createRadialGradient(160,160,0,160,160,160);lightGradient698.addColorStop(0,'#d7a2ff59');lightGradient698.addColorStop(.42,'#b77af833');lightGradient698.addColorStop(1,'#b77af800');lightCtx698.fillStyle=lightGradient698;lightCtx698.fillRect(0,0,320,320);
function updateLights698(dt,reduced){const ids=new Set();for(const o of objects){if(o.kind!=='light')continue;ids.add(o.id);lightLevels698.set(o.id,lightLevel698(lightLevels698.get(o.id),o.on,dt,reduced));}for(const id of lightLevels698.keys())if(!ids.has(id))lightLevels698.delete(id);}
function drawLights698(r,t,reduced){for(const o of objects){if(o.kind!=='light'||!inView696(r,o.x,o.y,240,240,240))continue;const strength=lightGlow698(lightLevels698.get(o.id)||0,t,reduced);if(strength<=0)continue;g.save();g.globalAlpha=strength;g.drawImage(lightTexture698,o.x-240,o.y-240,480,480);g.restore();}}
// Fixed seeds avoid per-frame random allocations and visible particle jitter.
function atmosphereSeeds698(map){return map.zones.flatMap((z,j)=>Array.from({length:3},(_,i)=>({x:z.x+z.w*(.22+.28*i),y:z.y+z.h*(.40+.13*((i+j)%3)),phase:(i*2.13+j*1.71)%(Math.PI*2),size:1.5+(i+j)%3*.5}))); }
function moteFrame698(p,t){const phase=p.phase+t*.00065;return {x:p.x+Math.sin(phase)*13,y:p.y+Math.cos(phase*.83)*9,alpha:.13+.10*(.5+.5*Math.sin(phase)),size:p.size};}
function tokenFrame698(o,t,reduced=false){const available=!(o.remaining>0),phase=String(o.id).split('').reduce((n,c)=>n+c.charCodeAt(0),0)*.17,a=t*.002+phase;return {available,y:-27+(available&&!reduced?Math.sin(a)*4:0),width:available&&!reduced?5+8*Math.abs(Math.cos(a*.7)):13,alpha:available?1:.22,shine:available&&!reduced?.35+.25*Math.sin(a):0};}
const atmosphere698=atmosphereSeeds698(map);
function drawAtmosphere698(r,t,level,reduced){if(reduced||level>=2||overview697)return;g.save();g.fillStyle=map.id==='auction_royal_gallery'?'#dfc48c':map.id==='court_grand_hall'?'#e3c69a':'#e2c4ff';for(let i=0;i<atmosphere698.length;i+=(level===1?2:1)){const p=atmosphere698[i];if(!inView696(r,p.x,p.y,20,20,20))continue;const f=moteFrame698(p,t);g.globalAlpha=f.alpha;g.beginPath();g.arc(f.x,f.y,f.size,0,Math.PI*2);g.fill();}g.restore();}
function drawToken698(g,o,t,reduced){const f=tokenFrame698(o,t,reduced);g.save();g.globalAlpha=f.alpha;g.fillStyle='#f8d274';g.strokeStyle='#fff0af';g.lineWidth=1.5;g.beginPath();g.ellipse(0,f.y,f.width,13,0,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#a46c2d';g.beginPath();g.moveTo(0,f.y-7);g.lineTo(f.width*.48,f.y);g.lineTo(0,f.y+7);g.lineTo(-f.width*.48,f.y);g.closePath();g.fill();if(f.shine>0){g.globalAlpha=f.shine;g.fillStyle='#ffffff';g.fillRect(-f.width*.32,f.y-8,2,5);}g.restore();}
// Arena-only artwork is cached per furniture kind; all interactive positions still come from the server.
const arenaFurniture702=window.ArenaFurniture702?.enabled(map)?window.ArenaFurniture702:null,arenaRenderer702=arenaFurniture702?.createRenderer(document);
const quizFurniture712=window.QuizFurniture712?.enabled(map)?window.QuizFurniture712:null,quizRenderer712=quizFurniture712?.createRenderer(document);
const neonFurniture722=window.NeonFurniture722?.enabled(map)?window.NeonFurniture722:null,neonRenderer722=neonFurniture722?.createRenderer(document);
const courtFurniture732=window.CourtFurniture732?.enabled(map)?window.CourtFurniture732:null,courtRenderer732=courtFurniture732?.createRenderer(document);
const auctionFurniture742=window.AuctionFurniture742?.enabled(map)?window.AuctionFurniture742:null,auctionRenderer742=auctionFurniture742?.createRenderer(document);
const auctionBoard746=window.AuctionBoard746?.enabled(map)?window.AuctionBoard746:null,auctionBoardRenderer746=auctionBoard746?.createRenderer(document);
function auctionBoardLayers746(r){return auctionBoard746?auctionBoard746.decor.filter(d=>inView696(r,d.x,d.y,auctionBoard746.bounds.halfWidth,auctionBoard746.bounds.above,auctionBoard746.bounds.below)).map(d=>({d,auctionBoard:true,y:d.y-1})):[];}
const auctionLight745=window.AuctionLighting745?.enabled(map)?window.AuctionLighting745:null,auctionLightRenderer745=auctionLight745?.createRenderer(document);
function auctionLayers742(r){return auctionFurniture742?auctionFurniture742.decor.filter(d=>{const b=auctionFurniture742.bounds(d.kind);return inView696(r,d.x,d.y,b.halfWidth,b.above,b.below);}).flatMap(d=>d.kind==='gate'?[{d,auction:true,part:'base',y:d.y-1},{d,auction:true,part:'front',y:d.y+45}]:[{d,auction:true,y:d.y-1}]):[];}
const courtBoard736=window.CourtBoard736?.enabled(map)?window.CourtBoard736:null,courtBoardRenderer736=courtBoard736?.createRenderer(document);
function courtBoardLayers736(r){return courtBoard736?courtBoard736.decor.filter(d=>inView696(r,d.x,d.y,courtBoard736.bounds.halfWidth,courtBoard736.bounds.above,courtBoard736.bounds.below)).map(d=>({d,courtBoard:true,y:d.y-1})):[];}
const courtLight735=window.CourtLighting735?.enabled(map)?window.CourtLighting735:null,courtLightRenderer735=courtLight735?.createRenderer(document);
function courtLayers732(r){return courtFurniture732?courtFurniture732.decor.filter(d=>{const b=courtFurniture732.bounds(d.kind);return inView696(r,d.x,d.y,b.halfWidth,b.above,b.below);}).flatMap(d=>d.kind==='gate'?[{d,court:true,part:'base',y:d.y-1},{d,court:true,part:'front',y:d.y+45}]:[{d,court:true,y:d.y-1}]):[];}
const neonLight725=window.NeonLighting725?.enabled(map)?window.NeonLighting725:null,neonLightRenderer725=neonLight725?.createRenderer(document);
function neonLayers722(r){return neonFurniture722?neonFurniture722.decor.filter(d=>{const b=neonFurniture722.bounds(d.kind);return inView696(r,d.x,d.y,b.halfWidth,b.above,b.below);}).flatMap(d=>d.kind==='gate'?[{d,neon:true,part:'base',y:d.y-1},{d,neon:true,part:'front',y:d.y+45}]:[{d,neon:true,y:d.y-1}]):[];}
const quizLight715=window.QuizLighting715?.enabled(map)?window.QuizLighting715:null,quizLightRenderer715=quizLight715?.createRenderer(document);
function quizLayers712(r){return quizFurniture712?quizFurniture712.decor.filter(d=>{if(objects.some(o=>o.id===d.id))return false;const b=quizFurniture712.bounds(d.kind);return inView696(r,d.x,d.y,b.halfWidth,b.above,b.below);}).flatMap(d=>d.kind==='gate'?[{d,quiz:true,part:'base',y:d.y-1},{d,quiz:true,part:'front',y:d.y+45}]:[{d,quiz:true,y:d.y-1}]):[];}
const arenaCamera708=window.ArenaCamera708?.enabled(map)?window.ArenaCamera708.create():null;
const quizCamera717=window.QuizCamera717?.enabled(map)?window.QuizCamera717.create():null;
const neonCamera727=window.NeonCamera727?.enabled(map)?window.NeonCamera727.create():null;
const courtCamera737=window.CourtCamera737?.enabled(map)?window.CourtCamera737.create():null;
const auctionCamera747=window.AuctionCamera747?.enabled(map)?window.AuctionCamera747.create():null;
const arenaScoreRenderer707=map.id==='arena_championship'?window.ArenaScoreboard707?.createRenderer(document):null;
function arenaLayers702(r){return arenaFurniture702?arenaFurniture702.decor.filter(d=>{const b=arenaFurniture702.bounds(d.kind);return inView696(r,d.x,d.y,b.halfWidth,b.above,b.below);}).flatMap(d=>d.kind==='arch'?[{d,part:'base',y:d.y-1},{d,part:'front',y:d.y+45}]:[{d,y:d.y-1}]):[];}
const standingSeatIds = new Set();
function trackSeatLayer(peer, objects, standingSeats) {
  if (!(peer.seatProgress > 0)) {
    peer.seatLayerId = null;
    return;
  }
  if (objects.some(object => object.id === peer.state.holding && object.kind === 'seat' && object.owner === peer.state.id)) {
    peer.seatLayerId = peer.state.holding;
  } else if (peer.seatLayerId) {
    standingSeats.add(peer.seatLayerId);
  }
}
function seatFront703(o){return (arenaFurniture702||quizFurniture712||neonFurniture722||courtFurniture732||auctionFurniture742)&&o.kind==='seat'&&(o.owner||standingSeatIds.has(o.id))?{front:o,y:o.y+.1}:null;}
function objectLayers703(r){return objects.filter(o=>{const furniture=auctionFurniture742||courtFurniture732||neonFurniture722,b=furniture?.bounds(furniture.objectKind(o));return inView696(r,o.x,o.y,b?.halfWidth??115,b?.above??150,b?.below??70);}).flatMap(o=>{const f=seatFront703(o);return f?[{o,y:o.y-1},f]:[{o,y:o.y-1}];});}

function drawArenaConsole702(g,o,t,reduced){const f=consoleFrame698(o,t,reduced);g.save();g.fillStyle=f.active?'#173d43':'#25354a';g.fillRect(-29,-84,52,42);g.fillStyle=f.active?'#78f1d5':'#6481a2';for(let i=0;i<4;i++){const h=f.bars[i]*1.6;g.fillRect(-24+i*11,-47-h,7,h);}g.fillStyle=f.active?'#b1f8e8':'#8295b2';g.fillRect(-24,-80,30,2);if(f.active&&!reduced){g.globalAlpha=.25;g.fillRect(-28,-83+Math.floor(f.phase*37),50,2);}g.restore();}
function drawArenaObject702(g,o,t,reduced){if(!arenaRenderer702||!['seat','console'].includes(o.kind))return false;if(!arenaRenderer702.draw(g,o.kind,0,0,seatFront703(o)?'base':'full'))return false;if(o.kind==='console')drawArenaConsole702(g,o,t,reduced);PartyVisual667.label(g,o.name+(o.owner?' · Dolu':''),0,-128,{size:12,maxWidth:170});return true;}
function sceneLayerId702(layer){return String(layer.o?.id??layer.d?.id??layer.front?.id??layer.p?.state.id??'');}
function sortLayer702(a,b){return a.y-b.y||Number(!!a.p)-Number(!!b.p)||sceneLayerId702(a).localeCompare(sceneLayerId702(b));}
function drawObject(o,t,reduced){g.save();g.translate(o.x,o.y);PartyVisual667.shadow(g,35,11);drawObjectPulse698(g,o,t,reduced);if(drawArenaObject702(g,o,t,reduced)){g.restore();return;}const auctionKind=auctionFurniture742?.objectKind(o);if(auctionKind&&auctionRenderer742.draw(g,auctionKind,0,0,seatFront703(o)?'base':'full')){auctionLight745?.highlight(g,auctionKind,t,{stageOn:objects.some(o=>o.id==='light'&&o.on),reduced,quality:visualBudget.level,overview:overview697});if(auctionKind==='podium'&&o.owner)PartyPose661.auctionGavel744?.(g,peers.get(o.owner)?.furnitureFrame704?.strike,reduced);PartyVisual667.label(g,o.name+(o.owner?' · Dolu':''),0,-auctionFurniture742.bounds(auctionKind).above-8,{size:12,maxWidth:220});g.restore();return;}const courtKind=courtFurniture732?.objectKind(o);if(courtKind&&courtRenderer732.draw(g,courtKind,0,0,seatFront703(o)?'base':'full')){courtLight735?.lamp(g,o,t,reduced);if(courtKind==='judge'&&o.owner)PartyPose661.courtGavel734?.(g,0,0,peers.get(o.owner)?.furnitureFrame704?.strike,reduced);PartyVisual667.label(g,o.name+(o.owner?' · Dolu':''),0,-courtFurniture732.bounds(courtKind).above-8,{size:12,maxWidth:220});g.restore();return;}const neonKind=neonFurniture722?.objectKind(o);if(neonKind&&neonRenderer722.draw(g,neonKind,0,0,seatFront703(o)?'base':'full')){if(!neonLight725?.object(g,o,t,reduced||visualBudget.level>=1||overview697)&&o.owner&&o.kind==='console'){g.fillStyle='#8ef0ce';g.beginPath();g.arc(0,-22,4,0,Math.PI*2);g.fill();}PartyVisual667.label(g,o.name+(o.owner?' · Dolu':''),0,-neonFurniture722.bounds(neonKind).above-8,{size:12,maxWidth:180});g.restore();return;}if(quizRenderer712&&['seat','console'].includes(o.kind)&&quizRenderer712.draw(g,o.kind==='console'?(o.id.startsWith('quiz_lectern_')?'lectern':'desk'):'seat',0,0,seatFront703(o)?'base':'full')){quizLight715?.consoleLED(g,o,t,reduced);const owner=o.owner?peers.get(o.owner)?.state:null,role=owner?window.QuizBroadcast716?.role(quizBroadcast716,o,[owner]):null;if(role)PartyVisual667.label(g,role,0,-155,{highlight:true,size:12,maxWidth:170});PartyVisual667.label(g,o.name+(o.owner?' · Dolu':''),0,-132,{size:12,maxWidth:170});g.restore();return;}const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,4);g.fill();};if(o.kind==='seat'){rect(-35,-53,70,44,'#634c91');rect(-36,-27,72,19,'#a889d9');rect(-35,-10,8,12,'#49365d');rect(27,-10,8,12,'#49365d');}else if(o.kind==='console'){rect(-31,-64,62,60,'#493560');rect(-27,-60,54,34,'#121523');rect(-31,-24,62,13,'#9375c6');drawConsoleScreen698(g,o,t,reduced);}else if(o.kind==='light'){const level=lightLevels698.get(o.id)||0;if(level>0){g.save();g.globalAlpha=level*.8;g.drawImage(lightTexture698,-70,-104,140,140);g.restore();}rect(-19,-32,38,32,'#67528b');g.fillStyle='#878099';g.beginPath();g.arc(0,-34,16,0,Math.PI*2);g.fill();if(level>0){g.save();g.globalAlpha=level;g.fillStyle='#ffe7a2';g.beginPath();g.arc(0,-34,16,0,Math.PI*2);g.fill();g.restore();}}else{drawToken698(g,o,t,reduced);}PartyVisual667.label(g,o.name+(o.owner?' · Dolu':''),0,-85,{size:12,maxWidth:170});g.restore();}
// Conservative world-space bounds include sprites, labels and the light halo.
// Look ahead gently without modifying authoritative movement.
function cameraLead697(v,input,state,dt,reduced=false){const step=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt)):0,blocked=!!(state.holding||state.effect||state.emote),x=blocked?0:input.x,y=blocked?0:input.y,len=Math.max(1,Math.hypot(x,y)),distance=input.run?100:64,k=1-Math.exp(-step*(x||y?7:5));if(reduced){v.x=0;v.y=0;}else{v.x+=(x/len*distance-v.x)*k;v.y+=(y/len*distance*.65-v.y)*k;}return v;}
const cameraLead={x:0,y:0};
function resetCameraLead697(){cameraLead.x=0;cameraLead.y=0;}
// Keep a square logical viewport on narrow portrait devices; never stretch the canvas.
function viewport697(portrait){return portrait?{w:720,h:720}:{w:960,h:540};}
function zoom697(base,run,blocked){return Math.max(.7,Math.min(1.6,base*(run&&!blocked?.92:1)));}
function approachZoom697(current,target,dt,reduced){if(reduced||Math.abs(current-target)<.001)return target;return current+(target-current)*(1-Math.exp(-Math.max(0,Math.min(.05,dt))*6));}
const portrait697=window.matchMedia('(max-width: 600px) and (orientation: portrait)');
let baseZoom697=1,zoomCurrent697=1,overview697=false;
function cameraUi697(){const b=$('cameraOverview'),out=$('cameraZoomValue');if(b){b.textContent=overview697?'Oyuncuya dön':'Geniş görünüm';b.setAttribute('aria-pressed',String(overview697));}if(out)out.textContent=overview697?'Harita':Math.round(baseZoom697*100)+'%';if($('cameraMinus'))$('cameraMinus').disabled=overview697||baseZoom697<=.7;if($('cameraPlus'))$('cameraPlus').disabled=overview697||baseZoom697>=1.6;}
let logicalWidth = canvas.width;
let logicalHeight = canvas.height;
function syncCanvasResolution() {
  const size=window.MotionQuality807?.size(logicalWidth,logicalHeight,visualBudget.level);const scale=size?.scale??(portrait697.matches&&visualBudget.level>=2?.75:1);
  const width=size?.width??Math.round(logicalWidth*scale);
  const height=size?.height??Math.round(logicalHeight*scale);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return scale;
}
function resizeCamera697() {
  const {w, h} = viewport697(portrait697.matches);
  if (w === logicalWidth && h === logicalHeight) return;
  if (['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)) {
    quizCamera717?.cancel();
    neonCamera727?.cancel();
    courtCamera737?.cancel();
    auctionCamera747?.cancel();
    clear();
  }
  logicalWidth = w;
  logicalHeight = h;
  syncCanvasResolution();
  camera.viewport(w, h);
  const me = peers.get(self);
  if (me && !overview697) camera.snap(me.x, me.y - 65);
}
function changeZoom697(delta){arenaCamera708?.cancel();quizCamera717?.cancel();neonCamera727?.cancel();courtCamera737?.cancel();auctionCamera747?.cancel();baseZoom697=Math.max(.7,Math.min(1.6,Math.round((baseZoom697+delta)*10)/10));cameraUi697();}
function toggleOverview697(){arenaCamera708?.cancel();quizCamera717?.cancel();neonCamera727?.cancel();courtCamera737?.cancel();auctionCamera747?.cancel();overview697=!overview697;resetCameraLead697();camera.setMode(overview697?'overview':'follow');const me=peers.get(self);if(me&&!overview697)camera.snap(me.x,me.y-65);cameraUi697();}
$('cameraMinus')?.addEventListener('click',()=>changeZoom697(-.1));$('cameraPlus')?.addEventListener('click',()=>changeZoom697(.1));$('cameraOverview')?.addEventListener('click',toggleOverview697);$('cameraReset')?.addEventListener('click',()=>{arenaCamera708?.cancel();quizCamera717?.cancel();neonCamera727?.cancel();courtCamera737?.cancel();auctionCamera747?.cancel();baseZoom697=1;if(overview697)toggleOverview697();cameraUi697();});window.addEventListener('resize',resizeCamera697);resizeCamera697();cameraUi697();
// Minimap uses the same world coordinates as the camera, not CSS pixels.
function miniTransform697(map,w,h,pad=8){const scale=Math.min((w-2*pad)/map.width,(h-2*pad)/map.height);return {scale,x:(w-map.width*scale)/2,y:(h-map.height*scale)/2};}
function miniPoint697(m,x,y){return {x:m.x+x*m.scale,y:m.y+y*m.scale};}
function miniColor697(o,me,available){if(o.owner===me&&me)return '#c8a0ff';if(o.owner||o.remaining>0)return '#80768e';return available?'#78f1b7':o.kind==='token'?'#ffd47f':'#88bbeb';}
const mini697=$('miniMap'),miniCtx697=mini697?.getContext('2d');let miniLast697=-Infinity;if(['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)&&portrait697.matches&&mini697){mini697.hidden=true;$('miniToggle').setAttribute('aria-expanded','false');$('miniToggle').textContent='Haritayı göster';}
function drawMini697(t,r){if(!mini697||!miniCtx697||mini697.hidden||t-miniLast697<(visualBudget.level===2?250:visualBudget.level===1?150:100))return;miniLast697=t;const c=miniCtx697,w=mini697.width,h=mini697.height,m=miniTransform697(map,w,h),point=(x,y)=>miniPoint697(m,x,y);c.clearRect(0,0,w,h);c.fillStyle='#191123';c.fillRect(0,0,w,h);c.fillStyle='#302443';c.fillRect(m.x,m.y,map.width*m.scale,map.height*m.scale);for(const z of map.zones){const p=point(z.x,z.y);c.fillStyle=z.color;c.fillRect(p.x,p.y,z.w*m.scale,z.h*m.scale);}c.save();c.beginPath();c.rect(m.x,m.y,map.width*m.scale,map.height*m.scale);c.clip();const v=point(r.x,r.y);c.strokeStyle='#e0caff';c.lineWidth=1.5;c.strokeRect(v.x,v.y,r.w*m.scale,r.h*m.scale);const ready=new Set(nearby.filter(n=>n.available).map(n=>n.id));for(const o of objects){const p=point(o.x,o.y);c.fillStyle=miniColor697(o,self,ready.has(o.id));c.fillRect(p.x-2.5,p.y-2.5,5,5);}for(const p of peers.values()){const a=point(p.x,p.y),own=p.state.id===self;c.fillStyle=own?'#eacbff':'#8edff0';c.strokeStyle='#21152c';c.lineWidth=1;c.beginPath();c.arc(a.x,a.y,own?4:3,0,Math.PI*2);c.fill();c.stroke();}c.restore();}
$('miniToggle')?.addEventListener('click',()=>{if(!mini697)return;mini697.hidden=!mini697.hidden;$('miniToggle').setAttribute('aria-expanded',String(!mini697.hidden));$('miniToggle').textContent=mini697.hidden?'Haritayı göster':'Haritayı gizle';miniLast697=-Infinity;});
// Prompts reflect the same server availability used by the interaction button.
function objectPrompt697(objects,nearby,me,busy){if(!me)return null;const hold=objects.find(o=>o.id===me.holding),n=nearby.find(n=>n.available)||nearby[0],o=hold||objects.find(o=>o.id===n?.id);if(!o)return null;const ready=!busy&&(!!hold||!!n?.available),verbs={seat:'Otur',console:'Kullan',light:'Işığı değiştir',token:'Jetonu al'};return {id:o.id,x:o.x,y:o.y,ready,text:busy?'İşlem yapılıyor…':hold?'Bırak · E':o.owner?'Dolu':o.remaining>0?'Yenileniyor':ready?(verbs[o.kind]||'Kullan')+' · E':'Dur ve yaklaş'};}
function labelPoint697(r,x,y){return {x:(x-r.x)*r.scale,y:(y-r.y)*r.scale};}
function drawHud697(r,players,prompt){const labels=players.map(p=>({p,pos:labelPoint697(r,p.x,p.y+27)})).filter(({pos})=>pos.x>=0&&pos.x<=r.viewW&&pos.y>=12&&pos.y<=r.viewH-12);labels.sort((a,b)=>Number(a.p.state.id===self)-Number(b.p.state.id===self));for(const {p,pos} of labels){const own=p.state.id===self;PartyVisual667.label(g,p.state.name+(own?' · Sen':''),Math.max(['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)&&portrait697.matches?110:86,Math.min(r.viewW-(['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)&&portrait697.matches?110:86),pos.x)),pos.y,{size:['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)&&portrait697.matches?(own?24:20):(own?15:13),maxWidth:['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)&&portrait697.matches?220:172,highlight:own});}if(prompt&&!overview697){const pt=labelPoint697(r,prompt.x,prompt.y-113);if(pt.x>=0&&pt.x<=r.viewW&&pt.y>=12&&pt.y<=r.viewH-12)PartyVisual667.label(g,prompt.text,Math.max(94,Math.min(r.viewW-94,pt.x)),pt.y,{size:['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)&&portrait697.matches?21:14,maxWidth:188,highlight:prompt.ready,muted:!prompt.ready});}}
function inView696(r,x,y,halfWidth,above,below){return x+halfWidth>=r.x&&x-halfWidth<=r.x+r.w&&y+below>=r.y&&y-above<=r.y+r.h;}
let drawRequest = null;
function queueDrawing() {
  if (!document.hidden && drawRequest === null) drawRequest = requestAnimationFrame(draw);
}
function stopDrawing() {
  if (drawRequest !== null) cancelAnimationFrame(drawRequest);
  drawRequest = null;
  last = 0;
}
function drawVisibleFloor(ctx, floor, view) {
  // Keep a one-pixel border for filtering at fractional camera positions.
  const left = Math.max(0, Math.floor(view.x) - 1);
  const top = Math.max(0, Math.floor(view.y) - 1);
  const right = Math.min(floor.width, Math.ceil(view.x + view.w) + 1);
  const bottom = Math.min(floor.height, Math.ceil(view.y + view.h) + 1);
  const width = right - left;
  const height = bottom - top;
  if (width > 0 && height > 0) ctx.drawImage(floor, left, top, width, height, left, top, width, height);
}
function draw(t){drawRequest=null;if(document.hidden){last=0;quality807?.pause();return;}queueDrawing();const diagStart=diag801&&joined?performance.now():null;const ms=last?t-last:0,dt=Math.min(.05,ms/1000||0);last=t;if(quality807){quality807.sample(ms,joined);graphicsUi807();}else quality696(visualBudget,ms,joined);const renderScale=syncCanvasResolution();if(motionDebug&&ms>0&&ms<1000){motionMetrics.frameMs=ms;motionMetrics.fps=visualBudget.fps;motionMetrics.renderScale=renderScale;}if(diagStart!==null)diag801.frame(t,ms);const me=peers.get(self),input=currentInput(),reduced=reducedMotion.matches;standingSeatIds.clear();movingPeerRefreshes=0;for(const p of peers.values()){const local=p.state.id===self,beforeX=p.x,beforeY=p.y;if(local&&prediction802){prediction802.record(input,t);const result=prediction802.step(t,p);p.predictionStale=!!result?.stale;if(diagStart!==null&&result){diag801.sample('predictionCorrectionPx',result.correction);if(result.stale)diag801.count('predictionStaleFrames');}}else MotionSmooth693.position(p,dt,local,input,map);if(diagStart!==null&&local){const blocked=!!(p.state.holding||p.state.emote||p.state.effect),dx=p.x-beforeX,dy=p.y-beforeY,len=Math.hypot(input.x,input.y);let collision=false;if(!blocked&&len&&Math.hypot(dx,dy)<.01&&dt>0&&window.PartyCollision703){const step=(input.run?map.runSpeed||225:map.walkSpeed||125)*dt,probe=PartyCollision703.move(map,beforeX,beforeY,beforeX+input.x/len*step,beforeY+input.y/len*step);collision=Math.hypot(probe.x-beforeX,probe.y-beforeY)<.01;}diag801.movement(ms,input,dx,dy,{blocked,collision});}animatePeer(p,dt,local?input:null,beforeX,beforeY);if(auctionFurniture742&&PartyPose661.auctionFrame744){p.furnitureFrame704=PartyPose661.auctionFrame744(p,dt,reduced);p.seatProgress=p.furnitureFrame704.seat;p.consoleScale=1;}else if(courtFurniture732&&PartyPose661.courtFrame734){p.furnitureFrame704=PartyPose661.courtFrame734(p,dt,reduced);p.seatProgress=p.furnitureFrame704.seat;p.consoleScale=1;}else if(neonFurniture722&&PartyPose661.neonFrame724){p.furnitureFrame704=PartyPose661.neonFrame724(p,dt,reduced);p.seatProgress=p.furnitureFrame704.seat;p.consoleScale=1;}else if(quizFurniture712&&PartyPose661.quizFrame714){p.furnitureFrame704=PartyPose661.quizFrame714(p,dt,reduced);p.seatProgress=p.furnitureFrame704.seat;p.consoleScale=1;}else if(arenaFurniture702){p.furnitureFrame704=PartyPose661.furnitureFrame704(p,dt,reduced);p.seatProgress=p.furnitureFrame704.seat;p.consoleScale=1;}else{p.seatProgress=PartyPose661.transition(p,dt,reduced);p.consoleScale=consolePose698(p,dt,reduced);}trackSeatLayer(p,objects,standingSeatIds);p.breath=MotionSmooth693.idleScale(p,dt,reduced||p.seatProgress>0||(!!p.visualMotion&&p.visualMotion.mode!=='idle'));}const shot708=(auctionCamera747||courtCamera737||neonCamera727||quizCamera717||arenaCamera708)?.frame(t,me,input,{reduced,overview:overview697,baseZoom:baseZoom697});if(shot708){zoomCurrent697=shot708.zoom;camera.setZoom(shot708.zoom);camera.snap(shot708.x,shot708.y);}else if(me&&!overview697){const target=zoom697(baseZoom697,input.run&&!!(input.x||input.y),!!(me.state.holding||me.state.effect||me.state.emote));const z=approachZoom697(zoomCurrent697,target,dt,reduced);if(z!==zoomCurrent697){zoomCurrent697=z;camera.setZoom(z);}const lead=cameraLead697(cameraLead,input,me.state,dt,reduced);if(reduced)camera.snap(me.x,me.y-65);else camera.update(me.x+lead.x,me.y-65+lead.y,dt);}updateLights698(dt,reduced||visualBudget.level===2);const r=camera.rect();if(t-lastSweep696>=1000){lastSweep696=t;sweepMemory696(t,r);}g.setTransform(canvas.width/logicalWidth,0,0,canvas.height/logicalHeight,0,0);g.fillStyle='#100c19';g.fillRect(0,0,logicalWidth,logicalHeight);g.save();g.scale(r.scale,r.scale);g.translate(-r.x,-r.y);drawVisibleFloor(g,floor,r);const arenaLightOptions705={reduced:reduced||visualBudget.level===2,quality:visualBudget.level,overview:overview697,stageOn:objects.some(o=>o.id==='light'&&o.on)};arenaLightRenderer705?.draw(g,map,r,t,arenaLightOptions705);arenaLightRenderer705?.spots(g,map,r,t,arenaLightOptions705);quizLightRenderer715?.draw(g,map,r,t,arenaLightOptions705);quizLightRenderer715?.spots(g,map,r,t,arenaLightOptions705);const neonOptions725={...arenaLightOptions705,objects};auctionLightRenderer745?.draw(g,map,r,t,neonOptions725);auctionLightRenderer745?.spots(g,map,r,neonOptions725);courtLightRenderer735?.draw(g,map,r,t,neonOptions725);courtLightRenderer735?.spots(g,map,r,neonOptions725);neonLightRenderer725?.floor(g,map,r,t,neonOptions725);neonLightRenderer725?.draw(g,map,r,t,neonOptions725);neonLightRenderer725?.spots(g,map,r,t,neonOptions725);drawLights698(r,t,reduced||visualBudget.level===2);if(visualBudget.level<2)drawAtmosphere698(r,t,visualBudget.level,reduced);const prompt=objectPrompt697(objects,nearby,me?.state,actionBusy);const layers=[...arenaLayers702(r),...quizLayers712(r),...neonLayers722(r),...courtLayers732(r),...courtBoardLayers736(r),...auctionLayers742(r),...auctionBoardLayers746(r),...objectLayers703(r),...[...peers.values()].filter(p=>p.state.id===self||inView696(r,p.x,p.y,150,230,60)).map(p=>{const held=objects.find(o=>o.id===p.state.holding&&o.owner===p.state.id)||(p.seatLayerId?objects.find(o=>o.id===p.seatLayerId&&o.kind==='seat'):null);return {p,y:held?held.y+(held.kind==='console'?(['late_answer_studio','microphone_neon_live','court_grand_hall','auction_royal_gallery'].includes(map.id)?32:26):0):p.y};})].sort(sortLayer702);for(const layer of layers){if(layer.d){if(layer.auctionBoard){auctionBoardRenderer746.draw(g,auctionBroadcast746,layer.d.x,layer.d.y);continue;}if(layer.auction){auctionRenderer742.draw(g,layer.d.kind,layer.d.x,layer.d.y,layer.part||'full');if(auctionLight745){g.save();g.translate(layer.d.x,layer.d.y);auctionLight745.highlight(g,layer.d.kind,t,arenaLightOptions705);g.restore();}continue;}if(layer.courtBoard){courtBoardRenderer736.draw(g,courtBroadcast736,layer.d.x,layer.d.y);continue;}if(layer.court){courtRenderer732.draw(g,layer.d.kind,layer.d.x,layer.d.y,layer.part||'full');if(visualBudget.level<2)courtLight735?.column(g,layer.d,arenaLightOptions705.stageOn);continue;}if(layer.neon){neonRenderer722.draw(g,layer.d.kind,layer.d.x,layer.d.y,layer.part||'full');neonLight725?.speaker(g,layer.d,t,neonOptions725);if(layer.d.kind==='screen')window.NeonBroadcast726?.paint(g,neonBroadcast726,layer.d.x,layer.d.y,t,reduced||visualBudget.level>=1||overview697);continue;}if(layer.quiz){quizRenderer712.draw(g,layer.d.kind,layer.d.x,layer.d.y,layer.part||'full');quizLight715?.cameraLED(g,layer.d,t,arenaLightOptions705.stageOn,reduced||visualBudget.level>=2||overview697);window.QuizBroadcast716?.paint(g,quizBroadcast716,layer.d.kind,layer.d.x,layer.d.y);continue;}arenaRenderer702.draw(g,layer.d.kind,layer.d.x,layer.d.y,layer.part||'full');if(layer.d.kind==='scoreboard')arenaScoreRenderer707?.draw(g,layer.d.x,layer.d.y,arenaScore707);continue;}if(layer.front){if(auctionRenderer742)auctionRenderer742.draw(g,auctionFurniture742.objectKind(layer.front),layer.front.x,layer.front.y,'front');else (courtRenderer732||neonRenderer722||quizRenderer712||arenaRenderer702).draw(g,'seat',layer.front.x,layer.front.y,'front');continue;}if(layer.o){if(prompt?.id===layer.o.id&&prompt.ready&&!overview697){g.save();g.translate(layer.o.x,layer.o.y);g.strokeStyle='#78f1b7';g.lineWidth=2;g.beginPath();g.ellipse(0,0,44,17,0,0,Math.PI*2);g.stroke();g.restore();}drawObject(layer.o,t,reduced||visualBudget.level===2);continue;}const p=layer.p;p.lastVisible=t;g.save();g.translate(p.x,p.y);PartyVisual667.shadow(g,34,11,p.state.id===self);const imageStart=diagStart!==null?performance.now():0,previousDraw=p.lastRasterBuild;const im=image(p,t,distantAvatar(p,me));if(diagStart!==null){const elapsed=performance.now()-imageStart;diag801.sample('avatarCallMs',elapsed);if(im&&p.lastRasterBuild!==previousDraw){diag801.sample(p.state.id===self?'localRasterMs':'remoteRasterMs',elapsed);diag801.count('rasterBuilds');}else if(im)diag801.count('rasterHits');else diag801.count('placeholderFrames');}const e=p.state.effect,bob=PartyVisual667.socialFrame(p,reduced||visualBudget.level===2)?.bob??0;if(im){const native=p.nativeSeatCanvas,blend=native?Math.max(0,Math.min(1,(p.seatProgress-.65)/.35)):0;g.globalAlpha=1-blend;if(blend<1&&!(auctionFurniture742&&PartyPose661.drawAuction744?PartyPose661.drawAuction744(g,im,p.bounds,p.furnitureFrame704):courtFurniture732&&PartyPose661.drawCourt734?PartyPose661.drawCourt734(g,im,p.bounds,p.furnitureFrame704):neonFurniture722&&PartyPose661.drawNeon724?PartyPose661.drawNeon724(g,im,p.bounds,p.furnitureFrame704):(arenaFurniture702||quizFurniture712&&PartyPose661.quizFrame714)?PartyPose661.drawArena704(g,im,p.bounds,p.furnitureFrame704):PartyPose661.drawTransition(g,im,p.bounds,0,0,.42,p.seatProgress))){const breath=(p.breath??1)*(p.consoleScale??1);g.drawImage(im,-134.4,-193.2*breath-bob,268.8,226.8*breath);}if(blend>0){g.globalAlpha=blend;g.drawImage(native,-134.4,-193.2+(p.furnitureFrame704?.seatOffset??0),268.8,226.8);}g.globalAlpha=1;}else{g.fillStyle='#a779ed';g.beginPath();g.arc(0,-40,22,0,Math.PI*2);g.fill();}if(im&&p.state.id===self)recordFirstAvatarFrame();if(auctionFurniture742&&im)PartyPose661.auctionPaddle744?.(g,p.furnitureFrame704);if(e)PartyVisual667.label(g,e.icon+' '+e.label,0,-195,{highlight:true,maxWidth:170});g.restore();}for(const p of peers.values()){const partner=p.state.effect?.partner;if(partner&&String(p.state.id)<String(partner)){const q=peers.get(partner);if(q&&inView696(r,(p.x+q.x)/2,(p.y+q.y)/2-105,75,75,75))PartyVisual667.drawSocial(g,p,q,reduced||visualBudget.level===2);}}g.restore();drawHud697(r,layers.filter(l=>l.p).map(l=>l.p),prompt);drawMini697(t,r);if(diagStart!==null)diag801.sample('frameCostMs',performance.now()-diagStart);}practice706=window.ArenaPractice706?.createUI(document);if(practice706){const b=$('practiceOpen'),open=b.onclick;b.onclick=()=>{clear();open();if(practice706.isOpen())$('practicePanel').scrollIntoView?.({block:'nearest',behavior:'auto'});};practice706.sync(false);}if(diag801){const details=document.createElement('details'),summary=document.createElement('summary'),out=document.createElement('textarea'),refresh=document.createElement('button');summary.textContent='8.0.1 · Performans teşhisi';out.readOnly=true;out.rows=12;out.setAttribute('aria-label','Performans raporu');out.style.cssText='width:100%;box-sizing:border-box;max-height:260px;font:12px monospace';refresh.type='button';refresh.textContent='Raporu yenile';const update=()=>{out.value=JSON.stringify(window.kekipMotionReport(),null,2);};refresh.onclick=update;details.ontoggle=()=>{if(details.open)update();};details.append(summary,refresh,out);details.style.cssText='margin:10px 0;padding:8px;border:1px solid #786494;border-radius:8px';(document.querySelector('main')||document.body).append(details);}queueDrawing();if(new URLSearchParams(location.search).get('autostart')==='1'&&window.parent!==window)$('join').click();
})();
