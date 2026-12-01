'use strict';
const {randomInt}=require('node:crypto');
const Camp=require('./hayatta-kalma-konseyi-camp');
const Health=require('./hayatta-kalma-konseyi-health');
const Tasks=require('./hayatta-kalma-konseyi-tasks');
const labels={food:'yiyecek',water:'su',medicine:'ilaç',materials:'malzeme',energy:'enerji',security:'güvenlik',morale:'moral'};
const votes={invest:'Tam destek',partial:'Sınırlı destek',save:'Kaynağı koru',alternative:'Alternatif çözüm'};
const goals=[
...Tasks.tasks.flatMap(t=>[2,3,4,5,6].map(target=>({id:'task-'+t.id+'-'+target,metric:'task:'+t.id,target,label:t.name+' görevini '+target+' kez seç'}))),
...Camp.KEYS.flatMap(k=>[20,30,40,50,60].map(target=>({id:'gain-'+k+'-'+target,metric:'gain:'+k,target,label:target+' '+labels[k]+' üret'}))),
...Object.entries(votes).flatMap(([k,v])=>[2,3,4,5,6].map(target=>({id:'vote-'+k+'-'+target,metric:'vote:'+k,target,label:v+' kararına '+target+' kez oy ver'}))),
...[1,2,3,4,5].map(target=>({id:'heal-'+target,metric:'treated',target,label:target+' başarılı tedavi yap'})),
...[5,6,7,8,9,10].map(target=>({id:'survive-'+target,metric:'days',target,label:target+' günü hayatta tamamla'}))
];
const byId=id=>goals.find(g=>g.id===id);
const sabotageKeys=['food','water','energy','materials','medicine'];
function init(r,rng=randomInt){const pool=goals.slice();r.secrets=r.assignments.map(a=>({id:a.id,goal:pool.splice(rng(pool.length),1)[0].id,progress:{},sabotages:0}));r.traitorId=r.settings?.mode==='traitor'?r.assignments[rng(r.assignments.length)].id:null;r.pendingSabotage=null;r.lastSabotage=null;r.secretDay=0;r.sabotageDamage=0}
const get=(r,id)=>r.secrets?.find(p=>p.id===id);
function sabotage(r,id,seq,key,t){const p=get(r,id);if(r.phase!=='survival'||r.stage!=='tasks'||seq!==r.sequence||t>=r.deadline||id!==r.traitorId||!p||p.sabotages>=3||r.pendingSabotage||r.lastSabotage?.day===r.day||!Health.get(r,id)?.alive||!r.players.some(p=>p.id===id&&p.online)||r.orders.some(o=>o.id===id)||!sabotageKeys.includes(key))return false;r.pendingSabotage={day:r.day,key};p.sabotages++;return true}
function applySabotage(r){const p=r.pendingSabotage;if(!p||p.day!==r.day||r.lastSabotage?.day===r.day)return false;const amount=Math.min(8,r.camp.resources[p.key]);Camp.apply(r.camp,{[p.key]:-amount});r.lastSabotage={day:r.day,key:p.key,amount};r.sabotageDamage=(r.sabotageDamage||0)+amount;r.pendingSabotage=null;return true}
function record(r){if(r.secretDay>=r.day||r.healthDay!==r.day)return false;for(const p of r.secrets){const a=r.orders.find(o=>o.id===p.id),t=r.lastTasks?.results.find(o=>o.id===p.id),b=r.ballots.find(o=>o.id===p.id),v=Health.get(r,p.id);const inc=(k,n=1)=>{p.progress[k]=(p.progress[k]||0)+n};if(a)inc('task:'+a.task);if(t?.skill&&a)inc('gain:'+t.skill,t.gain);if(b)inc('vote:'+b.choice);p.progress.treated=v?.treated||0;if(v?.alive)inc('days')}r.secretDay=r.day;return true}
function personal(r,id){const p=get(r,id),g=byId(p?.goal);if(!g)return null;const progress=p.progress[g.metric]||0;return {goal:{id:g.id,label:g.label,target:g.target},progress,completed:progress>=g.target,traitor:r.traitorId===id,sabotages:p.sabotages}}
function final(r){if(r.phase!=='final'||r.aborted)return [];return (r.secrets||[]).map(p=>({username:r.players.find(a=>a.id===p.id)?.username||'Ayrılan oyuncu',...personal(r,p.id)}))}
function valid(r){if(!Array.isArray(r.secrets)||r.secrets.length!==r.assignments.length||new Set(r.secrets.map(p=>p?.id)).size!==r.secrets.length||new Set(r.secrets.map(p=>p?.goal)).size!==r.secrets.length||!r.secrets.every(p=>p&&r.assignments.some(a=>a.id===p.id)&&byId(p.goal)&&p.progress&&Object.entries(p.progress).every(([k,v])=>goals.some(g=>g.metric===k)&&Number.isInteger(v)&&v>=0&&v<=400)&&Number.isInteger(p.sabotages)&&p.sabotages>=0&&p.sabotages<=3&&(p.id===r.traitorId||p.sabotages===0)))return false;if(r.traitorId!==null&&(r.settings?.mode!=='traitor'||!get(r,r.traitorId)))return false;const p=r.pendingSabotage,l=r.lastSabotage;return (r.sabotageDamage==null||Number.isInteger(r.sabotageDamage)&&r.sabotageDamage>=0&&r.sabotageDamage<=24)&&Number.isInteger(r.secretDay)&&r.secretDay>=0&&r.secretDay<=r.day&&(!p||r.stage==='tasks'&&p.day===r.day&&sabotageKeys.includes(p.key)&&get(r,r.traitorId)?.sabotages>0)&&(!l||Number.isInteger(l.day)&&l.day>=1&&l.day<=r.day&&sabotageKeys.includes(l.key)&&Number.isInteger(l.amount)&&l.amount>=0&&l.amount<=8)}
module.exports={goals,init,get,personal,final,sabotage,applySabotage,record,valid,sabotageKeys};