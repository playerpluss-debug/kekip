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
function setPhase(r,name,t){r.phase=name;r.objection=null;r.reply=null;r.question=null;r.crossSpeaker=name==='cross'?'judge':null;r.sequence=(r.sequence||0)+1;r.pausedRemaining=null;r.deadline=active(r)?t+duration(r):null;}
function newCase(r,t){r.caseIndex++;if(r.caseIndex>=r.caseCount){r.currentCase=null;r.roles=[];setPhase(r,'final',t);return;}r.roles=r.order.map((id,i)=>({id,role:ROLES[(i-r.caseIndex%r.order.length+r.order.length)%r.order.length]||'juror'}));r.currentCase=r.deck[r.caseIndex];r.objectionUsed=[];r.lastRuling=null;r.surpriseOpen=false;r.witnessOpen=false;r.questionsUsed=[];r.questionLog=[];if(r.currentCase.id){r.recentCases=[...(r.recentCases||[]).filter(id=>id!==r.currentCase.id),r.currentCase.id].slice(-Cases.RECENT_LIMIT);}r.stepIndex=0;setPhase(r,STEPS[0].id,t);}
function start(r,t,rng=randomInt){if(!canStart(r))return false;r.order=shuffle(r.players.map(p=>p.id),rng);r.caseCount=r.settings.cases||r.order.length;r.deck=Cases.makeDeck(r.caseCount,r.recentCases||[],rng);r.caseIndex=-1;r.aborted=false;r.completed=0;newCase(r,t);return true;}
function reconcile(r,t){if(!active(r))return false;const all=r.players.every(p=>p.online);if(!all&&r.deadline!==null){r.pausedRemaining=Math.max(1,r.deadline-t);r.deadline=null;return true;}if(all&&r.pausedRemaining!=null){r.deadline=t+r.pausedRemaining;r.pausedRemaining=null;return true;}return false;}
function next(r,t){if(r.stepIndex===STEPS.length-1){r.completed++;newCase(r,t);}else{r.stepIndex++;setPhase(r,step(r).id,t);}reconcile(r,t);}
function advance(r,t){if(!active(r)||r.deadline===null)return false;if(t>=r.deadline){next(r,t);return true;}let changed=false;
 const left=r.deadline-t;
 if(r.objection&&left<=r.objection.untilRemaining){r.lastRuling={role:r.objection.role,reason:r.objection.reason,decision:'timeout'};r.objection=null;r.sequence++;changed=true;}
 if(r.reply&&left<=r.reply.untilRemaining){r.reply=null;r.sequence++;changed=true;}
 if(r.phase==='cross'){const elapsed=duration(r)-left;if(!r.surpriseOpen&&r.currentCase?.surprise&&elapsed>=duration(r)/2){r.surpriseOpen=true;changed=true;}if(!r.witnessOpen&&elapsed>=duration(r)*.7){r.witnessOpen=true;changed=true;}}
 return changed;
}
function finish(r,id,sequence,t){if(!active(r)||r.deadline===null||t>=r.deadline||sequence!==r.sequence||!r.players.some(p=>p.id===id&&p.online))return false;const role=r.roles.find(p=>p.id===id)?.role,elapsed=duration(r)-(r.deadline-t);if(r.objection||r.reply||step(r).role!==role||!step(r).role||elapsed<3000)return false;next(r,t);return true;}
function afterRemove(r,t){if(active(r)){r.aborted=true;r.currentCase=null;r.roles=[];setPhase(r,'final',t);}}
function reset(r,t){for(const p of r.players)p.ready=false;r.order=[];r.roles=[];r.deck=[];r.currentCase=null;r.caseCount=0;r.caseIndex=-1;r.stepIndex=-1;r.aborted=false;r.completed=0;setPhase(r,'lobby',t);}
function speakingRoles(r){
 if(!active(r))return null;
 if(r.pausedRemaining!=null)return [];
 if(r.objection)return ['judge'];
 if(r.reply)return [r.reply.role];
 if(r.phase==='intro'||r.phase==='reveal')return ['judge'];
 if(r.phase==='cross')return [...new Set(['judge',r.crossSpeaker||'judge'])];
 return step(r)?.role?[step(r).role]:[];
}
function canSpeak(r,id){const allowed=speakingRoles(r);return allowed===null||allowed.includes(r.roles.find(p=>p.id===id)?.role);}
function grantFloor(r,id,sequence,role,t){
 if(r.phase!=='cross'||r.objection||r.reply||r.question||r.deadline===null||t>=r.deadline||r.sequence!==sequence||r.roles.find(p=>p.id===id)?.role!=='judge'||!r.players.some(p=>p.id===id&&p.online)||!ROLES.includes(role)||(r.crossSpeaker||'judge')===role)return false;
 r.crossSpeaker=role;r.sequence++;return true;
}
const OBJECTION_REASONS=['irrelevant','contradiction','assumption'];
const PARTIES=['prosecutor','lawyer'];
const roleOf=(r,id)=>r.roles?.find(p=>p.id===id)?.role;
const validAction=(r,id,seq,t)=>active(r)&&r.deadline!==null&&t<r.deadline&&r.sequence===seq&&r.players.some(p=>p.id===id&&p.online);
const currentSpeaker=r=>r.phase==='cross'?r.crossSpeaker||'judge':step(r)?.role;
const canObject=(r,id,t)=>{const role=roleOf(r,id);return validAction(r,id,r.sequence,t)&&PARTIES.includes(role)&&['prosecution','defense','testimony','cross','closingProsecution','closingDefense'].includes(r.phase)&&['prosecutor','lawyer','defendant'].includes(currentSpeaker(r))&&currentSpeaker(r)!==role&&!r.objection&&!r.reply&&!r.question&&!(r.objectionUsed||[]).includes(id)&&r.deadline-t>=7000;};
function object(r,id,seq,reason,t){if(!validAction(r,id,seq,t)||!canObject(r,id,t)||!OBJECTION_REASONS.includes(reason))return false;r.objectionUsed??=[];r.objectionUsed.push(id);r.objection={role:roleOf(r,id),reason,untilRemaining:r.deadline-t-5000};r.lastRuling=null;r.sequence++;return true;}
function rule(r,id,seq,decision,t){if(!validAction(r,id,seq,t)||roleOf(r,id)!=='judge'||!r.objection||!['accepted','rejected'].includes(decision)||r.deadline-t<=r.objection.untilRemaining)return false;const {role,reason}=r.objection;r.lastRuling={role,reason,decision};r.objection=null;if(decision==='accepted'&&r.deadline-t>2000)r.reply={role,untilRemaining:Math.max(1000,r.deadline-t-5000)};r.sequence++;return true;}
function openClue(r,id,seq,kind,t){if(!validAction(r,id,seq,t)||roleOf(r,id)!=='judge'||r.phase!=='cross'||r.objection||r.reply)return false;if(kind==='surprise'&&!r.surpriseOpen&&r.currentCase?.surprise)r.surpriseOpen=true;else if(kind==='witness'&&!r.witnessOpen)r.witnessOpen=true;else return false;r.sequence++;return true;}
function ask(r,id,seq,target,t){const role=roleOf(r,id);if(!validAction(r,id,seq,t)||r.phase!=='cross'||r.objection||r.reply||r.question||!PARTIES.includes(role)||r.crossSpeaker!==role||!['defendant',...PARTIES.filter(x=>x!==role)].includes(target)||(r.questionsUsed||[]).includes(id)||r.deadline-t<8000)return false;r.questionsUsed??=[];r.questionsUsed.push(id);r.question={from:role,to:target,stage:'question'};r.sequence++;return true;}
function questionNext(r,id,seq,t){if(!validAction(r,id,seq,t)||!r.question||r.objection||r.reply)return false;const role=roleOf(r,id),q=r.question;if(q.stage==='question'&&(role===q.from||role==='judge')){q.stage='answer';r.crossSpeaker=q.to;}else if(q.stage==='answer'&&(role===q.to||role==='judge')){r.questionLog??=[];r.questionLog.push({from:q.from,to:q.to});r.question=null;r.crossSpeaker='judge';}else return false;r.sequence++;return true;}
function witness(c){return c?.evidence?.[1]?'Dosyadaki ikinci delili doğrulayabilirim: '+c.evidence[1]+'. Olayı kimin yaptığını görmedim.':'Olayı kimin yaptığını görmedim.';}
function mechanicsView(r,id,t){if(!active(r))return null;const role=roleOf(r,id),q=r.question,judge=role==='judge',live=validAction(r,id,r.sequence,t),cross=r.phase==='cross';return {objectionsLeft:PARTIES.includes(role)&&!(r.objectionUsed||[]).includes(id)?1:0,canObject:canObject(r,id,t),objection:r.objection?{role:r.objection.role,reason:r.objection.reason}:null,lastRuling:r.lastRuling||null,reply:r.reply?.role||null,canRule:live&&judge&&!!r.objection,canRevealSurprise:live&&cross&&judge&&!r.objection&&!r.reply&&!r.surpriseOpen&&!!r.currentCase?.surprise,canRevealWitness:live&&cross&&judge&&!r.objection&&!r.reply&&!r.witnessOpen,surprise:r.surpriseOpen?r.currentCase?.surprise:null,witness:r.witnessOpen?witness(r.currentCase):null,question:q?{...q}:null,questionTargets:live&&cross&&PARTIES.includes(role)&&r.crossSpeaker===role&&!q&&!r.objection&&!r.reply&&!(r.questionsUsed||[]).includes(id)&&r.deadline-t>=8000?['defendant',...PARTIES.filter(x=>x!==role)]:[],canQuestionNext:live&&!!q&&(judge||role===(q.stage==='question'?q.from:q.to)),questionsDone:(r.questionLog||[]).length};}
function view(r,id,t){const running=active(r),role=running?r.roles.find(p=>p.id===id)?.role:null,c=running?r.currentCase:null;return {phase:r.phase,sequence:r.sequence||0,serverNow:t,deadline:r.deadline??null,pausedRemaining:r.pausedRemaining??null,duration:running?duration(r):0,caseIndex:running?r.caseIndex+1:0,caseCount:r.phase==='lobby'?(r.settings.cases||r.players.length):r.caseCount,completed:r.completed||0,aborted:!!r.aborted,role,judgeIsJuror:running&&r.order.length===4,roles:running?r.roles.map(x=>({username:r.players.find(p=>p.id===x.id)?.username,role:x.role})):[],speaker:running?(r.phase==='cross'?r.crossSpeaker||'judge':step(r).role):null,voiceAllowed:r.players.filter(p=>p.online&&canSpeak(r,p.id)).map(p=>p.username),crossSpeaker:r.phase==='cross'?r.crossSpeaker||'judge':null,canGrantFloor:r.phase==='cross'&&r.deadline!==null&&role==='judge'&&!r.objection&&!r.reply&&!r.question,mechanics:mechanicsView(r,id,t),caseFile:c?{title:c.title,category:c.category||'Örnek dava',charge:c.charge,evidence:[...c.evidence]}:null,secret:c&&role==='defendant'?{guilty:c.guilty,text:c.secret}:null,reveal:c&&r.phase==='reveal'?{guilty:c.guilty,explanation:c.secret}:null,canFinish:running&&r.deadline!==null&&!r.objection&&!r.reply&&step(r).role===role&&!!role};}
function checkpoint(r){return {recentCases:r.recentCases||[],crossSpeaker:r.crossSpeaker,objection:r.objection,reply:r.reply,objectionUsed:r.objectionUsed,lastRuling:r.lastRuling,surpriseOpen:r.surpriseOpen,witnessOpen:r.witnessOpen,question:r.question,questionsUsed:r.questionsUsed,questionLog:r.questionLog,phase:r.phase,sequence:r.sequence||0,order:r.order,roles:r.roles,deck:r.deck,caseIndex:r.caseIndex,caseCount:r.caseCount,stepIndex:r.stepIndex,currentCase:r.currentCase,completed:r.completed,aborted:r.aborted,pausedRemaining:r.pausedRemaining};}
function restore(r,saved,t){r.recentCases=Array.isArray(saved.recentCases)?saved.recentCases.filter(id=>typeof id==='string').slice(-Cases.RECENT_LIMIT):[];if(saved.phase==='final'){Object.assign(r,{phase:'final',sequence:saved.sequence||0,caseCount:saved.caseCount||0,completed:saved.completed||0,aborted:!!saved.aborted,deadline:null,pausedRemaining:null});return;}if(!STEPS.some(s=>s.id===saved.phase))return;if(!Array.isArray(saved.order)||saved.order.length!==r.players.length||new Set(saved.order).size!==r.players.length||!saved.order.every(id=>r.players.some(p=>p.id===id))||!Array.isArray(saved.roles)||saved.roles.length!==r.players.length||!Array.isArray(saved.deck)||!saved.currentCase||STEPS[saved.stepIndex]?.id!==saved.phase||!Number.isFinite(saved.pausedRemaining)||saved.pausedRemaining<=0)return;Object.assign(r,checkpoint(saved),{deadline:null});}
module.exports={STEPS,ROLES,active,canStart,start,reconcile,advance,finish,afterRemove,reset,view,checkpoint,restore,canSpeak,grantFloor,object,rule,openClue,ask,questionNext};
