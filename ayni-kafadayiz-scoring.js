'use strict';
const MODES=Object.freeze(['normal','twin','majority','unique','final']);
const BONUS=Object.freeze({full:200,streak:150,pair:100,twin:200,unique:200});
function shuffle(list,rng){const out=[...list];for(let i=out.length-1;i>0;i--){const j=rng(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
function plan(deck,players,rng){
 const out=deck.map(q=>({...q,mode:'normal'})),n=out.length,indices=shuffle(Array.from({length:n-4},(_,i)=>i+3),rng).slice(0,Math.round(n*.2)).sort((a,b)=>a-b);
 const modes=shuffle(['twin','majority','unique'],rng);let pairQueue=[];
 for(let k=0;k<indices.length;k++){const i=indices[k],mode=modes[k%3];if(mode==='unique'&&['choice','player','number'].includes(out[i].type)){const swap=out.findIndex((q,j)=>j>0&&j<n-1&&!indices.includes(j)&&!['choice','player','number'].includes(q.type));if(swap>=0)[out[i],out[swap]]=[out[swap],out[i]];}
 out[i].mode=mode;
 if(mode==='twin'){if(pairQueue.length<2)pairQueue=shuffle(players.map(p=>p.username),rng);out[i].pair=pairQueue.splice(0,2);}}
 out[n-1].mode='final';return out;
}
function matched(rows,a,b){const x=rows.find(p=>p.username===a),y=rows.find(p=>p.username===b);return x?.group!=null&&y?.group!=null&&x.group===y.group;}
function ordinary(h){return h.question?.mode!=='unique';}
function consecutive(history,check){let count=0;for(let i=history.length-1;i>=0;i--){const h=history[i];if(!ordinary(h)||!check(h.rows))break;count++;}return count;}
function score(question,rows,history){
 const mode=MODES.includes(question.mode)?question.mode:'normal',answered=rows.filter(p=>p.group!=null).length,largest=Math.max(0,...rows.map(p=>p.group==null?0:p.matches+1)),full=answered===rows.length&&largest===rows.length;
 return rows.map(p=>{
 const valid=p.group!=null,eligible=valid&&p.matches>0&&mode!=='unique'&&(mode!=='majority'||p.matches+1===largest);
 const base=eligible?p.matches*100*(mode==='final'?2:1):0,bonuses=[];
 const add=(kind,points)=>bonuses.push({kind,points});
 if(eligible&&full)add('full',BONUS.full);
 if(eligible&&(consecutive(history,rs=>rs.some(x=>x.username===p.username&&x.matches>0&&x.points>0))+1)%3===0)add('streak',BONUS.streak);
 if(eligible){for(const other of rows){if(other.username===p.username||!matched(rows,p.username,other.username))continue;
 if((consecutive(history,rs=>matched(rs,p.username,other.username))+1)%3===0)add('pair',BONUS.pair);}}
 if(mode==='twin'&&valid&&Array.isArray(question.pair)&&question.pair.length===2&&question.pair.includes(p.username)&&matched(rows,question.pair[0],question.pair[1]))add('twin',BONUS.twin);
 if(mode==='unique'&&valid&&answered>=2&&p.matches===0)add('unique',BONUS.unique);
 return {...p,base,bonuses,points:base+bonuses.reduce((s,b)=>s+b.points,0)};
 });
}
module.exports={MODES,BONUS,plan,score};
