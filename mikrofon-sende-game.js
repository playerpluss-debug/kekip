'use strict';
const {randomInt}=require('node:crypto');
const Words=require('./mikrofon-sende-words');
const ACTIVE=['think','sing','vote','summary'];
const active=r=>ACTIVE.includes(r.phase);
const player=r=>r.players.find(p=>p.id===r.order?.[r.cursor%r.order.length]);
const seconds=r=>({think:r.settings.think,sing:r.settings.sing,vote:r.settings.vote,summary:3}[r.phase]||0);
function phase(r,name,t){r.phase=name;r.sequence=(r.sequence||0)+1;r.pausedRemaining=null;r.deadline=ACTIVE.includes(name)?t+seconds(r)*1000:null;}
function next(r,t){do{r.cursor++;}while(r.cursor<r.order.length*r.settings.rounds&&!player(r));if(r.cursor>=r.order.length*r.settings.rounds){r.word=null;phase(r,'final',t);return;}r.word=r.deck[r.cursor];r.usedWords??=[];r.usedWords.push(r.word);phase(r,'think',t);reconcile(r,t);}
function canStart(r){return r.phase==='lobby'&&r.players.length>=2&&r.players.length<=8&&r.players.every(p=>p.online&&p.ready);}
function start(r,t,rng=randomInt){if(!canStart(r))return false;r.order=r.players.map(p=>p.id);r.deck=Words.makeDeck(r.recentWords||[],rng);r.usedWords=[];r.cursor=-1;r.completed=0;r.skipped=0;r.aborted=false;next(r,t);return true;}
function reconcile(r,t){if(!active(r))return false;const all=r.players.every(p=>p.online);if(!all&&r.deadline!==null){r.pausedRemaining=Math.max(1,r.deadline-t);r.deadline=null;return true;}if(all&&r.pausedRemaining!=null){r.deadline=t+r.pausedRemaining;r.pausedRemaining=null;return true;}return false;}
function step(r,t){if(r.phase==='think')phase(r,'sing',t);else if(r.phase==='sing')phase(r,'vote',t);else if(r.phase==='vote'){r.completed++;phase(r,'summary',t);}else if(r.phase==='summary')next(r,t);reconcile(r,t);}
function advance(r,t){if(!active(r)||r.deadline===null||t<r.deadline)return false;step(r,t);return true;}
function action(r,id,sequence,event,t){if(!active(r)||r.deadline===null||t>=r.deadline||r.sequence!==sequence||player(r)?.id!==id)return false;if(event==='ready-to-sing'&&r.phase==='think'||event==='finish-singing'&&r.phase==='sing'){step(r,t);return true;}if(event==='pass'&&r.phase==='think'){r.skipped++;phase(r,'summary',t);reconcile(r,t);return true;}return false;}
function afterRemove(r,id,t,wasCurrent){if(!active(r))return;if(r.players.length<2){r.aborted=true;r.word=null;phase(r,'final',t);return;}if(wasCurrent){if(r.phase!=='summary')r.skipped++;next(r,t);}else reconcile(r,t);}
function reset(r,t){const used=r.usedWords||r.deck?.slice(0,Math.min(r.deck.length,Math.max(0,r.cursor+1)))||[];r.recentWords=[...new Map([...(r.recentWords||[]),...used].map(w=>[Words.normalize(w),w])).values()].slice(-Words.RECENT_LIMIT);r.usedWords=[];r.order=[];r.deck=[];r.word=null;r.cursor=-1;r.completed=0;r.skipped=0;r.aborted=false;for(const p of r.players)p.ready=false;phase(r,'lobby',t);}
function view(r,t){const running=active(r);return {phase:r.phase,sequence:r.sequence||0,serverNow:t,deadline:r.deadline??null,pausedRemaining:r.pausedRemaining??null,duration:running?seconds(r)*1000:0,round:running?Math.floor(r.cursor/r.order.length)+1:r.phase==='final'?Math.min(r.settings.rounds,Math.floor(Math.max(0,r.cursor)/r.order.length)+1):0,turn:running?r.cursor+1:0,totalTurns:(r.order?.length||r.players.length)*r.settings.rounds,performer:running?player(r)?.username:null,word:running?r.word:null,completed:r.completed||0,skipped:r.skipped||0,aborted:!!r.aborted};}
module.exports={active,player,canStart,start,reconcile,advance,action,afterRemove,reset,view};
