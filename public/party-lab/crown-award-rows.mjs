// Match the server's reward and score by seat, not array position.
export function awardRows(r){
 const ranks=new Map((r?.ranking??[]).map((score,i)=>[score.slot,{score,rank:score.rank??i+1}]));
 return (r?.awards??[]).map(a=>({...a,...(ranks.get(a.slot)??{score:{},rank:null})})).sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity));
}
export function awardStat(score={}){
 if(score.score!=null)return score.score+' puan';
 if(score.hits!=null)return score.hits+' isabet';
 if(score.correct!=null)return score.correct+' doğru';
 if(score.totalErrorMs!=null)return score.totalErrorMs+' ms sapma';
 if(score.bestRow!=null)return Math.min(8,Math.max(0,score.bestRow+1))+' / 8 sıra · '+(score.falls??0)+' düşüş';
 if(score.kills!=null)return score.kills+' rakip · '+(score.eliminatedMs==null?'Hayatta':(score.eliminatedMs/1000).toFixed(1)+' sn');
 if(score.eliminatedMs!=null)return (score.eliminatedMs/1000).toFixed(1)+' sn';
 if(score.eliminatedTurn!=null)return score.eliminatedTurn+'. hamle';
 return '';
}
