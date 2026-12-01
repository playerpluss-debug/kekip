'use strict';
const {randomInt}=require('node:crypto');
const Score=require('./kaderin-score');
const Global=require('./kaderin-global');
const Trade=require('./kaderin-trade');
const Social=require('./kaderin-social');
const Economy=require('./kaderin-economy');
const Career=require('./kaderin-career');
const Events=require('./kaderin-events');
const {birth}=require('./kaderin-birth');
const ages=[0,6,12,17,22,25,30,35,40,45,50,55,60,65,70,75,80];
const stage=a=>a<=6?'Çocukluk':a<=17?'Okul hayatı':a<=25?'Gençlik':a<=40?'Kariyer':a<=60?'Olgunluk':'Emeklilik';
const active=r=>r.phase==='life';
const duration=r=>r.settings.mode==='quick'?30:60;
function assign(r,rng=randomInt){for(const p of r.births){Economy.init(p.birth);Social.init(p.birth);}r.events=r.births.map(p=>({id:p.id,event:(r.age>=18&&r.age!==22&&r.index%2===0?Social.event(p.birth,r.age,rng):null)||Career.event(p.birth,r.age,rng)||Events.event(stage(r.age),rng)}))}
function view(r,id,t){return {...Trade.view(r,id),results:r.phase==='final'&&!r.aborted?Score.standings(r).map(({id,...p})=>p):[],global:r.global||null,standings:Global.standings(r),teamWealth:r.settings.mode==='coop'?Global.standings(r).reduce((s,p)=>s+p.wealth,0):null,phase:r.phase,sequence:r.sequence||0,birth:r.births?.find(p=>p.id===id)?.birth||null,age:r.age||0,stage:stage(r.age||0),deadline:r.deadline??null,serverNow:t,completed:r.done?.length||0,canContinue:active(r)&&!r.done.includes(id),event:active(r)?r.events?.find(p=>p.id===id)?.event:null,lastEffects:r.effects?.find(p=>p.id===id)?.effects||null,aborted:!!r.aborted}}
function start(r,t,rng){if(r.phase!=='lobby'||r.players.length<2||r.players.length>10||!r.players.every(p=>p.online&&p.ready))return false;Object.assign(r,{births:r.players.map(p=>({id:p.id,birth:birth(r.settings.mode,rng)})),phase:'life',sequence:(r.sequence||0)+1,age:0,index:0,done:[],deadline:t+duration(r)*1000,aborted:false,effects:[],offers:[],contracts:[],tradeSerial:0,global:null});assign(r,rng);return true}
function next(r,t,rng=randomInt){const timeline=r.settings.mode==='quick'?ages.filter((a,i)=>i%2===0||a===80):ages;r.sequence++;r.done=[];if(r.index>=timeline.length-1){r.phase='final';r.deadline=null;return}const old=r.age;r.age=timeline[++r.index];for(const p of r.births){Economy.tick(p.birth,Math.max(0,r.age-Math.max(old,18)),Math.max(old,18));p.birth.age=r.age;Social.tick(p.birth,r.age-old,rng);}Trade.tick(r,r.age-old);Global.tick(r,rng);r.deadline=t+duration(r)*1000;assign(r,rng)}
function proceed(r,id,seq,t,choice,rng=randomInt){if(!active(r)||seq!==r.sequence||t>=r.deadline||r.done.includes(id)||!r.players.some(p=>p.id===id&&p.online))return false;const e=r.events?.find(p=>p.id===id)?.event,b=r.births.find(p=>p.id===id)?.birth;if(!e||!b||!Number.isInteger(choice)||choice<0||choice>=e.options.length)return false;r.effects=r.effects.filter(p=>p.id!==id);r.effects.push({id,effects:Events.apply(b,e,choice,rng)});Career.apply(b,e.options[choice],rng);Social.apply(b,e.options[choice]);r.done.push(id);if(r.done.length===r.players.length)next(r,t,rng);return true}
function trade(r,id,seq,d,t){if(!active(r)||seq!==r.sequence||t>=r.deadline||r.done.includes(id)||!r.players.some(p=>p.id===id&&p.online))return false;return Trade.act(r,id,d)}
function finance(r,id,seq,d,t){if(!active(r)||seq!==r.sequence||t>=r.deadline||r.done.includes(id)||!r.players.some(p=>p.id===id&&p.online))return false;const b=r.births.find(p=>p.id===id)?.birth;return !!b&&Economy.action(b,d.kind,d.asset,d.amount)}
function advance(r,t,rng=randomInt){if(!active(r)||t<r.deadline)return false;next(r,t,rng);return true}
function reset(r){Object.assign(r,{phase:'lobby',sequence:r.sequence+1,births:[],offers:[],contracts:[],tradeSerial:0,global:null,events:[],effects:[],done:[],age:0,index:0,deadline:null,aborted:false});for(const p of r.players)p.ready=false}
function departed(r){if(active(r)){r.phase='final';r.aborted=true;r.deadline=null;r.sequence++}}
function checkpoint(r){return Object.fromEntries(['phase','sequence','aborted','births','done','age','index','deadline','events','effects','offers','contracts','tradeSerial','global'].filter(k=>r[k]!==undefined).map(k=>[k,r[k]]))}
function restore(r,x,t){if(!['life','final'].includes(x.phase)||!Number.isInteger(x.sequence)||!Array.isArray(x.births)||!Array.isArray(x.done)||!Number.isInteger(x.index)||x.index<0||x.index>16||!ages.includes(x.age)||x.phase==='life'&&(!Number.isFinite(x.deadline)||x.deadline>t+60000))return false;Object.assign(r,checkpoint(x));r.effects??=[];for(const p of r.births){Career.init(p.birth);Economy.init(p.birth);Social.init(p.birth);}if(active(r)&&!Array.isArray(r.events))assign(r);advance(r,t);return true}
module.exports={standings:Score.standings,view,start,reset,departed,checkpoint,restore,active,advance,proceed,finance,trade};