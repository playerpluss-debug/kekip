'use strict';
const active=r=>r.phase==='survival';
function start(r,t){if(r.phase!=='lobby'||r.players.length<4||r.players.length>10||!r.players.every(p=>p.online&&p.ready))return false;Object.assign(r,{phase:'survival',sequence:r.sequence+1,day:1,deadline:t+60000,aborted:false});return true}
function advance(r,t){if(!active(r)||t<r.deadline)return false;r.phase='final';r.deadline=null;r.sequence++;return true}
function departed(r){if(active(r)){r.phase='final';r.aborted=true;r.deadline=null;r.sequence++}}
function reset(r){Object.assign(r,{phase:'lobby',sequence:r.sequence+1,day:0,deadline:null,aborted:false});for(const p of r.players)p.ready=false}
function view(r,id,t){return {phase:r.phase,sequence:r.sequence,day:r.day||0,deadline:r.deadline??null,serverNow:t,aborted:!!r.aborted}}
function checkpoint(r){return Object.fromEntries(['phase','sequence','day','deadline','aborted'].map(k=>[k,r[k]]))}
function restore(r,x,t){if(!['survival','final'].includes(x.phase)||!Number.isSafeInteger(x.sequence)||x.phase==='survival'&&(!Number.isFinite(x.deadline)||x.deadline>t+60000))return false;Object.assign(r,checkpoint(x));advance(r,t);return true}
module.exports={active,start,advance,departed,reset,view,checkpoint,restore};