'use strict';
const {randomInt}=require('node:crypto');
const ANSWER_MS=20000,REVEAL_MS=10000,MAX_ANSWER=60;
const Questions=require('./ayni-kafadayiz-questions');
const Matching=require('./ayni-kafadayiz-matching');
const Scoring=require('./ayni-kafadayiz-scoring');
const Analytics=require('./ayni-kafadayiz-analytics');
const active=r=>r.phase==='answer'||r.phase==='reveal';
const validAnswer=x=>typeof x==='string'&&x.length<=MAX_ANSWER&&x.trim().length>0&&!/[\p{Cc}\p{Cf}]/u.test(x)&&/[\p{L}\p{N}]/u.test(x);
const canonical=x=>x.normalize('NFC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('tr-TR');
function next(r,t){r.index++;r.sequence++;r.answers=[];r.reveal=null;r.pausedRemaining=null;if(r.index>=r.deck.length){r.phase='final';r.deadline=null;r.finalStandings=standings(r);return;}const id=r.deck[r.index].id;r.recentQuestions=[...(r.recentQuestions||[]).filter(x=>x!==id),id].slice(-Questions.RECENT_LIMIT);r.phase='answer';r.deadline=t+ANSWER_MS;}
function start(r,t,rng=randomInt){if(r.phase!=='lobby'||r.players.length<3||r.players.length>10||!r.players.every(p=>p.online&&p.ready))return false;r.deck=Scoring.plan(Questions.makeDeck(r.settings.rounds,r.players,r.recentQuestions||[],rng),r.players,rng);r.index=-1;r.sequence=r.sequence||0;r.history=[];r.aborted=false;r.finalStandings=null;for(const p of r.players)p.score=0;next(r,t);return true;}
function reveal(r,t){const groups=new Map(),classified=new Map(),question=r.deck[r.index];for(const p of r.players){const a=r.answers.find(x=>x.id===p.id);if(!a)continue;const result=Matching.classifyAnswer(a.text,question);classified.set(p.id,result);if(!groups.has(result.key))groups.set(result.key,[]);groups.get(result.key).push(p.id);}
 const keys=[...groups.keys()];const rawRows=r.players.map(p=>{const a=r.answers.find(x=>x.id===p.id),c=classified.get(p.id),group=c?groups.get(c.key):[],matches=c?group.length-1:0;
 const forms=group.map(id=>classified.get(id));const raw=group.map(id=>r.answers.find(x=>x.id===id).text);const reason=matches&&new Set(raw).size>1?(forms.some(x=>x.reason==='typo')?'typo':new Set(forms.map(x=>x.form)).size>1?'synonym':'format'):null;
 return {username:p.username,answer:a?.text??null,group:c?keys.indexOf(c.key):null,matches,matchReason:reason};});
 const rows=Scoring.score(question,rawRows,r.history).map((row,i)=>{const p=r.players[i];p.score+=row.points;return {...row,score:p.score};});
 r.reveal=rows;r.history.push({question:{...question},rows:rows.map(x=>({...x}))});r.phase='reveal';r.sequence++;r.deadline=t+REVEAL_MS;r.pausedRemaining=null;
}
function answerFor(q,text){if(!validAnswer(text))return null;const v=text.trim();if(q.type==='player')return q.options.find(o=>o===v)??null;if(q.type==='choice'){if(q.options.includes(v))return v;const candidates=q.options.filter(o=>canonical(o)===canonical(v));return candidates.length===1?candidates[0]:null;}if(q.type==='number'){if(!/^[0-9]{1,2}$/.test(v))return null;const n=Number(v);return n>=q.min&&n<=q.max?String(n):null;}return v;}
function submit(r,id,seq,text,t){if(r.phase!=='answer'||r.deadline===null||t>=r.deadline||seq!==r.sequence||!r.players.some(p=>p.id===id&&p.online)||r.answers.some(a=>a.id===id))return false;const value=answerFor(r.deck[r.index],text);if(value===null)return false;r.answers.push({id,text:value});if(r.answers.length===r.players.length)reveal(r,t);return true;}
function advance(r,t){if(!active(r)||r.deadline===null||t<r.deadline)return false;if(r.phase==='answer')reveal(r,t);else next(r,t);return true;}
function reconcile(r,t){if(!active(r))return false;const all=r.players.every(p=>p.online);if(!all&&r.deadline!==null){r.pausedRemaining=Math.max(1,r.deadline-t);r.deadline=null;return true;}if(all&&r.pausedRemaining!=null){r.deadline=t+r.pausedRemaining;r.pausedRemaining=null;return true;}return false;}
function standings(r){if(r.phase==='final'&&r.finalStandings)return r.finalStandings;const rows=r.players.map(p=>({username:p.username,score:p.score||0})).sort((a,b)=>b.score-a.score||a.username.localeCompare(b.username,'tr'));return rows.map(p=>({...p,rank:1+rows.filter(q=>q.score>p.score).length}));}
function abort(r){if(!active(r))return;r.phase='final';r.aborted=true;r.deadline=null;r.pausedRemaining=null;r.sequence++;r.answers=[];r.reveal=null;r.finalStandings=standings(r);}
function reset(r){r.phase='lobby';r.sequence=(r.sequence||0)+1;r.deck=[];r.answers=[];r.history=[];r.reveal=null;r.index=-1;r.deadline=null;r.pausedRemaining=null;r.aborted=false;r.finalStandings=null;for(const p of r.players){p.ready=false;delete p.score;}}
function personalRecap(r,id){
 if(r.phase!=='final')return null;
 const me=r.players.find(p=>p.id===id);if(!me)return null;
 return (r.history||[]).map((h,i)=>{const p=h.rows.find(x=>x.username===me.username);return {round:i+1,text:h.question.text,category:h.question.category,mode:h.question.mode||'normal',answer:p?.answer??null,matches:p?.matches??0,points:p?.points??0,base:p?.base??0,bonuses:(p?.bonuses||[]).map(b=>({kind:b.kind,points:b.points}))};});
}
function view(r,id,t){const current=active(r)?r.deck[r.index]:null,answer=r.phase==='answer'?r.answers.find(a=>a.id===id):null;return {phase:r.phase,sequence:r.sequence||0,serverNow:t,deadline:r.deadline??null,pausedRemaining:r.pausedRemaining??null,roundIndex:active(r)?r.index+1:0,completed:r.history?.length||0,question:current?{...current}:null,ownAnswer:answer?.text??null,locked:!!answer,submitted:active(r)?r.players.map(p=>({username:p.username,locked:r.answers.some(a=>a.id===p.id),online:p.online})):[],reveal:r.phase==='reveal'?r.reveal.map(x=>({...x})):null,standings:r.phase==='reveal'||r.phase==='final'?standings(r):[],recap:personalRecap(r,id),analysis:r.phase==='final'?Analytics.analyze(r.history,standings(r),r.players.find(p=>p.id===id)?.username,r.aborted):null,aborted:!!r.aborted};}
function resultRows(r){
 if(r.phase!=='final'||r.aborted||!r.matchId||r.history.length!==r.settings.rounds)return [];
 const eligible=r.players.filter(p=>r.history.filter(h=>h.rows.some(x=>x.username===p.username&&x.group!=null)).length>=Math.ceil(r.settings.rounds/2));
 if(eligible.length<3)return [];
 const ranks=standings(r);
 return eligible.map(p=>{const row=ranks.find(x=>x.username===p.username),summary=Analytics.analyze(r.history,ranks,p.username),s=summary.personal;return {accountId:p.id,result:{complete:true,win:row.rank===1&&row.score>0,rank:row.rank,score:row.score,answered:s.answered,matches:s.matches,full:s.full,twin:summary.bestPairs.some(x=>x.a===p.username||x.b===p.username)?1:0}};});
}
function checkpoint(r,t){if(r.phase==='lobby')return {phase:'lobby',sequence:r.sequence||0,recentQuestions:r.recentQuestions||[]};return {recentQuestions:r.recentQuestions||[],phase:r.phase,sequence:r.sequence,deck:r.deck,index:r.index,answers:r.answers,history:r.history,reveal:r.reveal,aborted:r.aborted,finalStandings:r.finalStandings,pausedRemaining:active(r)?r.pausedRemaining??Math.max(1,r.deadline-t):null};}
function restore(r,s){if(!['answer','reveal','final'].includes(s.phase)||!Array.isArray(s.deck)||s.deck.length!==r.settings.rounds||!Number.isInteger(s.index)||!Number.isSafeInteger(s.sequence)||!Array.isArray(s.answers)||!Array.isArray(s.history)||!r.players.every(p=>Number.isSafeInteger(p.score)&&p.score>=0))return false;if(s.deck.some(q=>!q||typeof q.id!=='string'||typeof q.text!=='string'||typeof q.category!=='string')||s.answers.some(a=>(s.phase!=='final'&&!r.players.some(p=>p.id===a.id))||!validAnswer(a.text))||new Set(s.answers.map(a=>a.id)).size!==s.answers.length)return false;if(s.phase!=='final'&&(!s.deck[s.index]||!Number.isFinite(s.pausedRemaining)||s.pausedRemaining<=0))return false;if(s.phase==='reveal'&&!Array.isArray(s.reveal))return false;Object.assign(r,checkpoint({...s,deadline:null,answers:s.phase==='final'?[]:s.answers},0),{deadline:null});return true;}
module.exports={ANSWER_MS,REVEAL_MS,MAX_ANSWER,active,start,submit,advance,reconcile,abort,reset,view,checkpoint,restore,standings,canonical,resultRows};
