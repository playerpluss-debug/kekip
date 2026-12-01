'use strict';
const {randomInt}=require('node:crypto');
const Health=require('./hayatta-kalma-konseyi-health');
const Camp=require('./hayatta-kalma-konseyi-camp');
const themes=[
['Erzak paylaşımı','food','morale','Kampın erzak dağılımı hakkında karar vermelisiniz.'],
['Su rezervi','water','morale','Su rezervinin nasıl kullanılacağı tartışılıyor.'],
['Sağlık stoğu','medicine','morale','Sağlık kaynaklarının dağılımı için ortak karar gerekli.'],
['Barınak onarımı','materials','security','Barınağın dayanıklılığı için kaynak ayırmanız gerekiyor.'],
['Enerji rezervi','energy','security','Enerji tüketimini ve kamp güvenliğini dengeleyin.'],
['Nöbet planı','materials','security','Kamp güvenliği için yeni bir nöbet düzeni öneriliyor.'],
['Takas teklifi','food','medicine','Bir takas fırsatı için erzak ayırabilirsiniz.'],
['Su arıtma','materials','water','Su temini için yeni bir yatırım öneriliyor.'],
['Ortak yemek','food','morale','Grup moralini yükseltmek için ortak yemek öneriliyor.'],
['Yedek güç','materials','energy','Yedek güç sistemini iyileştirme fırsatı var.'],
['Sağlık desteği','food','medicine','Kampın sağlık rezervini artırma fırsatı var.'],
['Dayanışma','energy','morale','Grup üyelerinin motivasyonu için kaynak ayırabilirsiniz.']
];
const scenarios=['island','outbreak','frost','space','bunker','desert'];
const contexts=[['Kısıtlı imkân',5,8],['Normal imkân',8,12],['Geniş imkân',12,18]];
const urgency=[['Acil',2],['Planlı',0]];
const catalog=scenarios.flatMap(scenario=>themes.flatMap(([title,cost,benefit,description],i)=>contexts.flatMap(([context,c,g],j)=>urgency.map(([urg,u],k)=>({id:scenario+'-'+i+'-'+j+'-'+k,scenario,title,description,context,urgency:urg,options:[{id:'invest',label:'Tam destek ver',effects:{[cost]:-c,[benefit]:g+u}},{id:'partial',label:'Sınırlı destek ver',effects:{[cost]:-Math.ceil(c/2),[benefit]:Math.ceil(g/2)}},{id:'save',label:'Kaynağı koru',effects:{morale:-2-u}},{id:'alternative',label:'Alternatif çözüm',effects:{[cost]:-2,[benefit]:3}}]})))));
const byId=id=>catalog.find(c=>c.id===id);
function pick(r,rng=randomInt){const pool=catalog.filter(c=>c.scenario===r.scenario&&!r.councilHistory.includes(c.id));const c=pool[rng(pool.length)];r.councilId=c.id;r.councilHistory.push(c.id);r.ballots=[]}
function affordable(camp,option){return Object.entries(option.effects).every(([k,v])=>v>=0||k==='morale'||camp.resources[k]>=-v)}
function resolve(r){const c=byId(r.councilId);if(!c||r.lastCouncil?.day===r.day)return false;const counts=c.options.map(o=>r.ballots.filter(b=>b.choice===o.id).length);const max=Math.max(...counts),leaders=c.options.filter((o,i)=>counts[i]===max);const selected=max>0&&leaders.length===1?leaders[0]:c.options.find(o=>o.id==='save');const applied=affordable(r.camp,selected)?selected:c.options.find(o=>o.id==='save');const before={...r.camp.resources};Camp.apply(r.camp,applied.effects);r.lastCouncil={day:r.day,id:c.id,counts,selected:selected.id,applied:applied.id,tie:max>0&&leaders.length>1,eligible:Health.living(r).length,abstained:Health.living(r).length-r.ballots.length,changes:Object.fromEntries(Camp.KEYS.map(k=>[k,r.camp.resources[k]-before[k]]))};return true}
function valid(r){const h=r.councilHistory;if(!Array.isArray(h)||h.length>10||new Set(h).size!==h.length||h.some(id=>byId(id)?.scenario!==r.scenario))return false;const c=byId(r.councilId);if(r.councilId!=null&&(!h.includes(r.councilId)||!c))return false;if(!Array.isArray(r.ballots)||r.ballots.length>r.assignments.length||new Set(r.ballots.map(b=>b?.id)).size!==r.ballots.length||r.ballots.some(b=>!b||!r.assignments.some(a=>a.id===b.id)||!c?.options.some(o=>o.id===b.choice)))return false;const l=r.lastCouncil;if(l==null)return true;const prev=byId(l.id);return !!prev&&h.includes(l.id)&&Number.isInteger(l.day)&&l.day>=1&&l.day<=r.day&&Array.isArray(l.counts)&&l.counts.length===4&&l.counts.every(n=>Number.isInteger(n)&&n>=0&&n<=10)&&Number.isInteger(l.abstained)&&l.abstained>=0&&l.counts.reduce((a,b)=>a+b,0)+l.abstained===(l.eligible??r.assignments.length)&&(l.eligible===undefined||Number.isInteger(l.eligible)&&l.eligible>=1&&l.eligible<=r.assignments.length)&&prev.options.some(o=>o.id===l.selected)&&prev.options.some(o=>o.id===l.applied)&&typeof l.tie==='boolean'&&Camp.KEYS.every(k=>Number.isInteger(l.changes?.[k])&&Math.abs(l.changes[k])<=100)}
module.exports={catalog,byId,pick,resolve,valid,affordable};