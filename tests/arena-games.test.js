'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {
 memoryGame,matchRoundCount,buildPlaylist,generateMemoryNumber,openRound,advanceRound,visibleRound,registerPress,settleRound
}=require('../arena-games');

function example(){
 const digits=[0,1,2];
 return openRound(100,()=>digits.shift(),memoryGame,3);
}

test('memory generates exact-length strings including leading zero and uses a three-second preview',()=>{
 let i=0;
 assert.equal(generateMemoryNumber(12,limit=>{assert.equal(limit,10);return i++%10;}),'012345678901');
 const round=openRound(0,()=>0,memoryGame);
 assert.equal(round.digits,7);
 assert.equal(round.responseWindow,10_000);
 for(const digits of [7,8,9]){
  const r=openRound(0,()=>0,memoryGame,digits);
  advanceRound(r,r.startsAt);
  assert.equal(r.previewEndsAt-r.previewStartsAt,3000);
 }
});

test('memory snapshots send the number only during preview and expose server phase times',()=>{
 const r=example();
 assert.equal(visibleRound(r,'a',2099).number,undefined);
 assert.equal(advanceRound(r,2099),false);
 assert.equal(advanceRound(r,2100),true);
 const preview=visibleRound(r,'a',2100);
 assert.equal(preview.number,'012');
 assert.equal(preview.previewStartsAt,2100);
 assert.equal(preview.previewEndsAt,5100);
 assert.equal(visibleRound(r,'a',5100).number,undefined);
 advanceRound(r,5100);
 const answer=visibleRound(r,'a',5100);
 assert.equal(answer.number,undefined);
 assert.equal(answer.answerStartsAt,5100);
 assert.equal(answer.endsAt,15100);
 assert.equal(answer.acceptUntil,15200);
});

test('server checks phase, exact ASCII text, minimum typing time, deadline and duplicate submissions',()=>{
 const r=example();
 advanceRound(r,2100);
 assert.equal(registerPress(r,'a',3000,'012'),null);
 advanceRound(r,5100);
 let tooFast=0;
 assert.equal(registerPress(r,'a',5459,'012',()=>tooFast++),null);
 assert.equal(tooFast,1);
 for(const input of [12,'12','0123','٠١٢','01a','012\n',[],{answer:'012'},null,undefined])
  assert.equal(registerPress(r,'a',5460,input),null);
 assert.deepEqual(registerPress(r,'a',5460,'012'),{kind:'answer'});
 assert.equal(registerPress(r,'a',5470,'012'),null);
 assert.equal(registerPress(r,'b',15200,'012'),null);
 assert.deepEqual(registerPress(r,'b',15199,'012'),{kind:'answer'});
 assert.deepEqual(visibleRound(r,'a',5470).press,{kind:'answer'});
});

test('positional accuracy dominates the bounded speed bonus and equal times tie',()=>{
 const r=example();
 advanceRound(r,2100);
 advanceRound(r,5100);
 registerPress(r,'a',5600,'012');
 registerPress(r,'b',5600,'012');
 registerPress(r,'partial',5460,'019');
 registerPress(r,'late',15150,'012');
 registerPress(r,'mismatch',5460,'120');
 const results=settleRound(r,['a','b','partial','late','mismatch','missing']);
 assert.equal(results.get('a').points,314);
 assert.equal(results.get('a').points,results.get('b').points);
 assert.deepEqual(results.get('partial'),{kind:'wrong',ms:360,matches:2,points:200});
 assert.equal(results.get('late').points,300);
 assert.equal(results.get('mismatch').points,0);
 assert.deepEqual(results.get('missing'),{kind:'miss',points:0});
});

test('solo and mixed playlists contain exactly three memory rounds',()=>{
 for(const games of [[memoryGame],[memoryGame,'reflex'],[memoryGame,'reflex','color','length','cups','timing']]){
  const playlist=buildPlaylist(games,matchRoundCount(games),()=>0);
  assert.equal(playlist.filter(game=>game===memoryGame).length,3);
  assert.deepEqual(new Set(playlist),new Set(games));
 }
 assert.equal(matchRoundCount(['reflex','color']),6);
});
