'use strict';
// Equal stimulus pairs per question ordinal, different positions per seat.
// The server owns all ten puzzles, response deadlines and the final ranking.
const {randomInt,randomUUID}=require('node:crypto');
const {openRound}=require('./arena-games');
const QUESTION_COUNT=10,WINDOW_MS=4000,MIN_MS=120,PREPARE_MS=2000;
const compareColor=(a,b)=>b.correct-a.correct||a.totalMs-b.totalMs||a.slot-b.slot;
function createColorGame({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const players=[...slots].sort((a,b)=>a-b),started=now(),startsAt=started+PREPARE_MS,streams=new Map(players.map(slot=>[slot,{puzzles:[],answers:[],openedAt:null}]));
 const hue=random(360);
 for(let q=0;q<QUESTION_COUNT;q++){
  const params=[(hue+q*37)%360,random(141),random(51),random(11),random(2)],positions=Array.from({length:9},(_,i)=>i);
  for(let i=8;i>0;i--){const j=random(i+1);[positions[i],positions[j]]=[positions[j],positions[i]];}
  players.forEach((slot,i)=>{let cursor=0;const values=[...params,positions[i]],puzzle=openRound(started,()=>values[cursor++],'color');streams.get(slot).puzzles.push({odd:puzzle.odd,image:puzzle.colorImage});});
 }
 let phase='prepare',revision=0,ranking=null;
 const summary=s=>({correct:s.answers.filter(a=>a.status==='hit').length,totalMs:s.answers.reduce((n,a)=>n+a.ms,0)});
 function finishIfReady(){if([...streams.values()].every(s=>s.answers.length===QUESTION_COUNT)){phase='results';ranking=players.map(slot=>({slot,...summary(streams.get(slot)),answers:streams.get(slot).answers.map(a=>({...a}))})).sort(compareColor);}}
 function record(s,status,ms,choice,at){s.answers.push({status,ms,choice});s.openedAt=s.answers.length===QUESTION_COUNT?null:at;revision++;}
 function tick(){const t=now();let changed=false;if(phase==='prepare'&&t>=startsAt){phase='lit';for(const s of streams.values())s.openedAt=t;revision++;changed=true;}
 if(phase!=='lit')return changed;
 for(const s of streams.values()){if(s.openedAt!==null&&t>=s.openedAt+WINDOW_MS){record(s,'miss',WINDOW_MS,null,t);changed=true;}}
 finishIfReady();return changed;}
 function snapshot(slot){const s=streams.get(slot),t=now(),done=s?.answers.length===QUESTION_COUNT,active=phase==='lit'&&s&&!done&&s.openedAt!==null;
 return {id,kind:'color',revision,phase:phase==='lit'&&done?'waiting':phase,startsAt,endsAt:active?s.openedAt+WINDOW_MS:null,serverTime:t,question:Math.min(QUESTION_COUNT,(s?.answers.length??0)+1),questionCount:QUESTION_COUNT,completed:s?.answers.length??0,feedback:s?.answers.length?{...s.answers.at(-1)}:null,players:players.map(slot=>({slot,completed:streams.get(slot).answers.length})),...(active&&t<s.openedAt+WINDOW_MS?{colorImage:s.puzzles[s.answers.length].image}:{}),...(ranking?{ranking:ranking.map(p=>({slot:p.slot,correct:p.correct,totalMs:p.totalMs})),answers:s?.answers.map((a,i)=>({...a,correctChoice:s.puzzles[i].odd}))??[]}: {})};}
 // Trusted service needs answer records to validate totals; never send them through public snapshots.
 function result(){return ranking?.map(p=>({...p,answers:p.answers.map(a=>({...a}))}))??null;}
 function choose(slot,request){const s=streams.get(slot);if(!s||phase!=='lit'||s.openedAt===null||!request||Object.keys(request).length!==3||request.id!==id||request.question!==s.answers.length+1||!Number.isInteger(request.choice)||request.choice<0||request.choice>8)return {ok:false,error:'INVALID_CHOICE'};
 const t=now(),elapsed=t-s.openedAt;if(elapsed<0||elapsed>=WINDOW_MS)return {ok:false,error:'CLOSED'};
 const status=elapsed<MIN_MS?'early':request.choice===s.puzzles[s.answers.length].odd?'hit':'wrong';record(s,status,status==='early'?WINDOW_MS:elapsed,request.choice,t);finishIfReady();return {ok:true};}
 return {tick,snapshot,choose,result};
}
module.exports={createColorGame,compareColor,QUESTION_COUNT,WINDOW_MS,MIN_MS};
