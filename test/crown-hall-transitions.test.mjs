import test from 'node:test';
import assert from 'node:assert/strict';
import {landingTransition,glassSpectator} from '../public/party-lab/crown-hall-transitions.mjs';
test('landing is latched for one short pose and never replays for an eliminated pawn',()=>{
 const player={status:'active',grounded:true};
 const first=landingTransition({status:'active',grounded:false},player,1000);
 assert.deepEqual(first,{landAt:1000,air:{kind:'land',progress:0}});
 assert.equal(landingTransition({...player,landAt:first.landAt},player,1090).air.progress,.5);
 assert.equal(landingTransition({...player,landAt:first.landAt},player,1180).air,null);
 assert.equal(landingTransition(null,player,1000).air,null);
 assert.equal(landingTransition({...player,landAt:1000},{status:'eliminated',grounded:false},1090).air,null);
});
test('glass spectator keeps an active target even after another runner overtakes',()=>{
 const p=[{slot:0,status:'racing',z:-3},{slot:1,status:'racing',z:-6}];
 assert.equal(glassSpectator(p,null).slot,1);
 assert.equal(glassSpectator(p,0).slot,0);
 assert.equal(glassSpectator([{...p[0],status:'falling'},p[1]],0).slot,1);
 assert.equal(glassSpectator([],0),null);
});
