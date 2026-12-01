'use strict';
function view(r){return {phase:r.phase,sequence:r.sequence||0,preview:r.phase==='preview'}}
function start(r){if(r.phase!=='lobby'||r.players.length<2||r.players.length>10||!r.players.every(p=>p.online&&p.ready))return false;r.phase='preview';r.sequence++;return true}
function reset(r){r.phase='lobby';r.sequence++;for(const p of r.players)p.ready=false}
function departed(r){if(r.phase==='preview'){r.phase='final';r.aborted=true;r.sequence++}}
function checkpoint(r){return {phase:r.phase,sequence:r.sequence,aborted:!!r.aborted}}
function restore(r,x){if(!['preview','final'].includes(x.phase)||!Number.isInteger(x.sequence))return false;Object.assign(r,checkpoint(x));return true}
module.exports={view,start,reset,departed,checkpoint,restore,active:r=>r.phase==='preview',advance:()=>false};