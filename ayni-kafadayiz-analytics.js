'use strict';
// Compatibility measures only shared valid answers on non-reversed rounds.
const MIN_COMPARABLE=3;
function rank(rows,name){const p=rows.find(x=>x.username===name);return p?1+rows.filter(x=>x.score>p.score).length:null;}
function analyze(history,standings,me,aborted=false){
 const names=standings.map(p=>p.username),stats=new Map(names.map(username=>[username,{username,answered:0,matchedRounds:0,matches:0,majority:0,unique:0,longest:0,streak:0,full:0,twin:0,rise:0}]));
 const pairs=[];for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++)pairs.push({a:names[i],b:names[j],matches:0,compared:0,longest:0,streak:0});
 let eligibleRounds=0;
 for(const h of history){const mode=h.question?.mode||'normal',reverse=mode==='unique',rows=Array.isArray(h.rows)?h.rows:[],lookup=new Map(rows.map(p=>[p.username,p])),largest=Math.max(0,...rows.map(p=>p.group==null?0:p.matches+1));if(!reverse)eligibleRounds++;
 for(const [name,s] of stats){const p=lookup.get(name),valid=p?.group!=null;if(valid){s.answered++;if(p.matches===0)s.unique++;if(!reverse&&p.matches>0){s.matchedRounds++;s.matches+=p.matches;if(p.matches+1===largest)s.majority++;}if(p.bonuses?.some(b=>b.kind==='full'))s.full++;if(p.bonuses?.some(b=>b.kind==='twin'))s.twin++;}
 s.streak=!reverse&&valid&&p.matches>0&&p.points>0?s.streak+1:0;s.longest=Math.max(s.longest,s.streak);}
 for(const pair of pairs){const x=lookup.get(pair.a),y=lookup.get(pair.b);if(!reverse&&x?.group!=null&&y?.group!=null){pair.compared++;if(x.group===y.group){pair.matches++;pair.streak++;pair.longest=Math.max(pair.longest,pair.streak);continue;}}pair.streak=0;}
 }
 const ordered=pairs.map(({streak,...p})=>({...p,percent:p.compared?Math.round(100*p.matches/p.compared):null,qualified:p.compared>=MIN_COMPARABLE})).sort((a,b)=>Number(b.qualified)-Number(a.qualified)||((b.matches/(b.compared||1))-(a.matches/(a.compared||1)))||b.compared-a.compared||b.matches-a.matches||a.a.localeCompare(b.a,'tr')||a.b.localeCompare(b.b,'tr'));
 // Avoid rounding-based ties. Retain all pairs with exactly the winning ratio
 // and the same sample size, so a single lucky round cannot win the title.
 const top=ordered.find(p=>p.qualified&&p.matches>0),twins=top?ordered.filter(p=>p.qualified&&p.matches*top.compared===top.matches*p.compared&&p.compared===top.compared):[];
 const last=history.at(-1);if(!aborted&&last?.question?.mode==='final'){const before=last.rows.map(p=>({username:p.username,score:p.score-p.points}));for(const s of stats.values()){const a=rank(before,s.username),b=rank(standings,s.username);s.rise=a==null||b==null?0:Math.max(0,a-b);}}
 const data=[...stats.values()].map(({streak,...s})=>s);
 const titles=[];function award(key,field){const best=Math.max(0,...data.map(p=>p[field]));if(best>0)titles.push({key,value:best,players:data.filter(p=>p[field]===best).map(p=>p.username)});}
 if(!aborted){if(standings.some(p=>p.score>0))titles.push({key:'winner',value:standings[0].score,players:standings.filter(p=>p.rank===1).map(p=>p.username)});award('majority','majority');award('unique','unique');award('streak','longest');award('comeback','rise');}
 return {eligibleRounds,completed:history.length,minimumComparable:MIN_COMPARABLE,bestPairs:aborted?[]:twins,personalPairs:ordered.filter(p=>p.a===me||p.b===me).map(({a,b,...p})=>({username:a===me?b:a,...p})),personal:data.find(p=>p.username===me)||null,titles};
}
module.exports={analyze,MIN_COMPARABLE};
