'use strict';
const {randomInt}=require('node:crypto');
const STEPS=Object.freeze([
 {id:'intro',seconds:15,role:null},{id:'prepare',seconds:20,role:null},
 {id:'prosecution',seconds:30,role:'prosecutor'},{id:'defense',seconds:30,role:'lawyer'},
 {id:'testimony',seconds:30,role:'defendant'},{id:'cross',seconds:60,role:null},
 {id:'closingProsecution',seconds:15,role:'prosecutor'},{id:'closingDefense',seconds:15,role:'lawyer'},
 {id:'jury',seconds:15,role:null},{id:'reveal',seconds:10,role:null}
]);
const ROLES=['judge','prosecutor','lawyer','defendant'];
const Cases=require('./mahkeme-cases');
const active=r=>STEPS.some(s=>s.id===r.phase);
const canStart=r=>r.phase==='lobby'&&r.players.length>=4&&r.players.length<=8&&r.players.every(p=>p.online&&p.ready);
const step=r=>STEPS[r.stepIndex];
function shuffle(list,rng){const a=[...list];for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function duration(r){const multiplier={quick:.67,standard:1,relaxed:1.5}[r.settings.pace]||1;return Math.max(5,Math.round((step(r)?.seconds||0)*multiplier))*1000;}
function setPhase(r,name,t){r.phase=name;r.crossSpeaker=name==='cross'?'judge':null;r.sequence=(r.sequence||0)+1;r.pausedRemaining=null;r.deadline=active(r)?t+duration(r):null;}
function newCase(r,t){r.caseIndex++;if(r.caseIndex>=r.caseCount){r.currentCase=null;r.roles=[];setPhase(r,'final',t);return;}r.roles=r.order.map((id,i)=>({id,role:ROLES[(i-r.caseIndex%r.order.length+r.order.length)%r.order.length]||'juror'}));r.currentCase=r.deck[r.caseIndex];if(r.currentCase.id){r.recentCases=[...(r.recentCases||[]).filter(id=>id!==r.currentCase.id),r.currentCase.id].slice(-Cases.RECENT_LIMIT);}r.stepIndex=0;setPhase(r,STEPS[0].id,t);}
function start(r,t,rng=randomInt){if(!canStart(r))return false;r.order=shuffle(r.players.map(p=>p.id),rng);r.caseCount=r.settings.cases||r.order.length;r.deck=Cases.makeDeck(r.caseCount,r.recentCases||[],rng);r.caseIndex=-1;r.aborted=false;r.completed=0;newCase(r,t);return true;}
function reconcile(r,t){if(!active(r))return false;const all=r.players.every(p=>p.online);if(!all&&r.deadline!==null){r.pausedRemaining=Math.max(1,r.deadline-t);r.deadline=null;return true;}if(all&&r.pausedRemaining!=null){r.deadline=t+r.pausedRemaining;r.pausedRemaining=null;return true;}return false;}
function next(r,t){if(r.stepIndex===STEPS.length-1){r.completed++;newCase(r,t);}else{r.stepIndex++;setPhase(r,step(r).id,t);}reconcile(r,t);}
function advance(r,t){if(!active(r)||r.deadline===null||t<r.deadline)return false;next(r,t);return true;}
function finish(r,id,sequence,t){if(!active(r)||r.deadline===null||t>=r.deadline||sequence!==r.sequence||!r.players.some(p=>p.id===id&&p.online))return false;const role=r.roles.find(p=>p.id===id)?.role,elapsed=duration(r)-(r.deadline-t);if(step(r).role!==role||!step(r).role||elapsed<3000)return false;next(r,t);return true;}
function afterRemove(r,t){if(active(r)){r.aborted=true;r.currentCase=null;r.roles=[];setPhase(r,'final',t);}}
function reset(r,t){for(const p of r.players)p.ready=false;r.order=[];r.roles=[];r.deck=[];r.currentCase=null;r.caseCount=0;r.caseIndex=-1;r.stepIndex=-1;r.aborted=false;r.completed=0;setPhase(r,'lobby',t);}
function speakingRoles(r){
 if(!active(r))return null;
 if(r.pausedRemaining!=null)return [];
 if(r.phase==='intro'||r.phase==='reveal')return ['judge'];
 if(r.phase==='cross')return [...new Set(['judge',r.crossSpeaker||'judge'])];
 return step(r)?.role?[step(r).role]:[];
}
function canSpeak(r,id){const allowed=speakingRoles(r);return allowed===null||allowed.includes(r.roles.find(p=>p.id===id)?.role);}
function grantFloor(r,id,sequence,role,t){
 if(r.phase!=='cross'||r.deadline===null||t>=r.deadline||r.sequence!==sequence||r.roles.find(p=>p.id===id)?.role!=='judge'||!r.players.some(p=>p.id===id&&p.online)||!ROLES.includes(role)||(r.crossSpeaker||'judge')===role)return false;
 r.crossSpeaker=role;r.sequence++;return true;
}
function view(r,id,t){const running=active(r),role=running?r.roles.find(p=>p.id===id)?.role:null,c=running?r.currentCase:null;return {phase:r.phase,sequence:r.sequence||0,serverNow:t,deadline:r.deadline??null,pausedRemaining:r.pausedRemaining??null,duration:running?duration(r):0,caseIndex:running?r.caseIndex+1:0,caseCount:r.phase==='lobby'?(r.settings.cases||r.players.length):r.caseCount,completed:r.completed||0,aborted:!!r.aborted,role,judgeIsJuror:running&&r.order.length===4,roles:running?r.roles.map(x=>({username:r.players.find(p=>p.id===x.id)?.username,role:x.role})):[],speaker:running?(r.phase==='cross'?r.crossSpeaker||'judge':step(r).role):null,voiceAllowed:r.players.filter(p=>p.online&&canSpeak(r,p.id)).map(p=>p.username),crossSpeaker:r.phase==='cross'?r.crossSpeaker||'judge':null,canGrantFloor:r.phase==='cross'&&r.deadline!==null&&role==='judge',caseFile:c?{title:c.title,category:c.category||'Örnek dava',charge:c.charge,evidence:[...c.evidence]}:null,secret:c&&role==='defendant'?{guilty:c.guilty,text:c.secret}:null,reveal:c&&r.phase==='reveal'?{guilty:c.guilty,explanation:c.secret}:null,canFinish:running&&r.deadline!==null&&step(r).role===role&&!!role};}
function checkpoint(r){return {recentCases:r.recentCases||[],crossSpeaker:r.crossSpeaker,phase:r.phase,sequence:r.sequence||0,order:r.order,roles:r.roles,deck:r.deck,caseIndex:r.caseIndex,caseCount:r.caseCount,stepIndex:r.stepIndex,currentCase:r.currentCase,completed:r.completed,aborted:r.aborted,pausedRemaining:r.pausedRemaining};}
function restore(r,saved,t){r.recentCases=Array.isArray(saved.recentCases)?saved.recentCases.filter(id=>typeof id==='string').slice(-Cases.RECENT_LIMIT):[];if(saved.phase==='final'){Object.assign(r,{phase:'final',sequence:saved.sequence||0,caseCount:saved.caseCount||0,completed:saved.completed||0,aborted:!!saved.aborted,deadline:null,pausedRemaining:null});return;}if(!STEPS.some(s=>s.id===saved.phase))return;if(!Array.isArray(saved.order)||saved.order.length!==r.players.length||new Set(saved.order).size!==r.players.length||!saved.order.every(id=>r.players.some(p=>p.id===id))||!Array.isArray(saved.roles)||saved.roles.length!==r.players.length||!Array.isArray(saved.deck)||!saved.currentCase||STEPS[saved.stepIndex]?.id!==saved.phase||!Number.isFinite(saved.pausedRemaining)||saved.pausedRemaining<=0)return;Object.assign(r,checkpoint(saved),{deadline:null});}
module.exports={STEPS,ROLES,active,canStart,start,reconcile,advance,finish,afterRemove,reset,view,checkpoint,restore,canSpeak,grantFloor};
