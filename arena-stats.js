'use strict';
const {gameOptions}=require('./arena-games');
const nonnegative=n=>Number.isFinite(n)&&n>=0?n:0;
const valid=n=>Number.isFinite(n)&&n>=0;
const min=(a,b)=>a===null?b:Math.min(a,b);
function summarizeArena(rows){
 const modes=Object.fromEntries(gameOptions.map(({id,title})=>[id,{id,title,rounds:0,attempts:0,correct:0,points:0,bestPoints:null,bestMs:null,bestErrorMs:null,timeSum:0,timeCount:0,bestCombo:0}]));
 let completed=0,rewardEligible=0,forfeits=0,legacy=0;
 for(const row of rows){
  const r=row.result||{};
  if(r.complete===true||r.finished===true)completed++;
  if(r.complete===true)rewardEligible++;
  if(r.forfeit===true)forfeits++;
  if(!Array.isArray(r.modeRounds)){legacy++;continue;}
  for(const x of r.modeRounds){
   const m=modes[x?.game];if(!Object.hasOwn(modes,x?.game)||!m)continue;
   m.rounds++;m.points+=nonnegative(x.points);
   if(valid(x.points))m.bestPoints=Math.max(m.bestPoints??0,x.points);
   if(x.game==='target_hunt'){
    m.correct+=nonnegative(x.hits);m.attempts+=nonnegative(x.hits)+nonnegative(x.wrong)+nonnegative(x.misses);
    m.bestCombo=Math.max(m.bestCombo,nonnegative(x.bestCombo));
   }else if(x.game==='color_conflict'&&Array.isArray(x.answers)){
    m.attempts+=x.answers.length;m.correct+=x.answers.filter(y=>y.kind==='hit').length;
   }else{m.attempts++;if(x.kind==='hit')m.correct++;}
   const answers=Array.isArray(x.answers)?x.answers:[x];
   if(x.game!=='timing')for(const y of answers)if(y.kind==='hit'&&valid(y.ms)){m.timeSum+=y.ms;m.timeCount++;m.bestMs=min(m.bestMs,y.ms);}
   if(valid(x.errorMs))m.bestErrorMs=min(m.bestErrorMs,x.errorMs);
  }
 }
 const games=Object.values(modes).map(({timeSum,timeCount,...m})=>({...m,accuracy:m.attempts?Math.round(1000*m.correct/m.attempts)/10:null,averageMs:timeCount?Math.round(timeSum/timeCount):null}));
 return {completed,rewardEligible,forfeits,legacy,games};
}
async function readArenaStats(db,account){
 // Bounded recent sample; explicit scope prevents implying lifetime records.
 const q=await db.query("SELECT match_id,created_at,result FROM kekip_game_results WHERE account_id=$1 AND game='arena' ORDER BY created_at DESC,match_id DESC LIMIT 501",[account.id]);
 const rows=q.rows.slice(0,500);
 return {username:account.username,scope:{limit:500,truncated:q.rows.length>500,recordCount:rows.length},...summarizeArena(rows),history:rows.slice(0,20).map(({match_id,created_at,result:r})=>({id:match_id,at:created_at,score:nonnegative(r.score),status:r.forfeit?'forfeit':r.complete?'rewarded':r.finished?'finished':'other',win:r.win===true,modes:Array.isArray(r.modes)?r.modes:[],detailed:Array.isArray(r.modeRounds)}))};
}
module.exports={summarizeArena,readArenaStats};
