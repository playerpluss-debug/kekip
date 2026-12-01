'use strict';
const {birth}=require('./kaderin-birth');
function view(r,id){return {phase:r.phase,sequence:r.sequence||0,preview:r.phase==='preview',birth:r.phase==='preview'?r.births?.find(p=>p.id===id)?.birth:null}}
function start(r,t,rng){if(r.phase!=='lobby'||r.players.length<2||r.players.length>10||!r.players.every(p=>p.online&&p.ready))return false;r.births=r.players.map(p=>({id:p.id,birth:birth(r.settings?.mode,rng)}));r.phase='preview';r.sequence++;return true}
function reset(r){r.births=[];r.phase='lobby';r.sequence++;for(const p of r.players)p.ready=false}
function departed(r){if(r.phase==='preview'){r.phase='final';r.aborted=true;r.sequence++}}
function checkpoint(r){return {phase:r.phase,sequence:r.sequence,aborted:!!r.aborted,births:r.births||[]}}
function restore(r,x){if(!['preview','final'].includes(x.phase)||!Number.isInteger(x.sequence))return false;Object.assign(r,checkpoint(x));return true}
module.exports={view,start,reset,departed,checkpoint,restore,active:r=>r.phase==='preview',advance:()=>false};