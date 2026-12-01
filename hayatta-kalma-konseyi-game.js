'use strict';
const Catalog=require('./hayatta-kalma-konseyi-catalog');
const active=r=>r.phase==='survival';
function start(r,t,rng){if(r.phase!=='lobby'||r.players.length<4||r.players.length>10||!r.players.every(p=>p.online&&p.ready))return false;Object.assign(r,Catalog.assign(r.players,rng),{phase:'survival',sequence:r.sequence+1,day:1,deadline:t+60000,aborted:false});return true}
function advance(r,t){if(!active(r)||t<r.deadline)return false;r.phase='final';r.deadline=null;r.sequence++;return true}
function departed(r){if(active(r)){r.phase='final';r.aborted=true;r.deadline=null;r.sequence++}}
function reset(r){Object.assign(r,{phase:'lobby',sequence:r.sequence+1,day:0,deadline:null,aborted:false,scenario:null,assignments:[]});for(const p of r.players)p.ready=false}
function view(r,id,t){return {scenario:Catalog.scenarioById(r.scenario)||null,role:Catalog.roleById(r.assignments?.find(a=>a.id===id)?.role)||null,roles:(r.assignments||[]).map(a=>({username:r.players.find(p=>p.id===a.id)?.username||'Ayrılan oyuncu',role:Catalog.roleById(a.role)})),phase:r.phase,sequence:r.sequence,day:r.day||0,deadline:r.deadline??null,serverNow:t,aborted:!!r.aborted}}
function checkpoint(r){return Object.fromEntries(['phase','sequence','day','deadline','aborted','scenario','assignments'].map(k=>[k,r[k]]))}
function restore(r,x,t){if(!['survival','final'].includes(x.phase)||!Number.isSafeInteger(x.sequence)||x.phase==='survival'&&(!Number.isFinite(x.deadline)||x.deadline>t+60000))return false;if(x.scenario==null&&x.assignments==null){Object.assign(r,checkpoint(x),{phase:'final',aborted:true,deadline:null,scenario:null,assignments:[]});return true}if(!Catalog.valid(x,r.players))return false;Object.assign(r,checkpoint(x));advance(r,t);return true}
module.exports={active,start,advance,departed,reset,view,checkpoint,restore};