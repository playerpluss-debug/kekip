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
 assert.equal(results.get('a').points,100);
 assert.equal(results.get('a').points,results.get('b').points);
 assert.deepEqual(results.get('partial'),{kind:'wrong',ms:360,matches:2,points:63});
 assert.equal(results.get('late').points,95);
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


test('expert cups: five slots, ten legal swaps, at least six tracked moves and correct final slot',()=>{
 for(let seed=1;seed<=500;seed++){
  let state=seed;
  const random=limit=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*limit);};
  const r=openRound(0,random,'cups');
  assert.ok(r.ballSlot>=0&&r.ballSlot<5);
  assert.equal(r.swaps.length,10);
  let slot=r.ballSlot,moved=0,previous='';
  for(const {from,to,duration,direction} of r.swaps){
   assert.ok(Number.isInteger(from)&&Number.isInteger(to)&&from>=0&&from<to&&to<5);
   assert.notEqual(from+':'+to,previous);previous=from+':'+to;
   assert.ok(duration>=260+70*(to-from)&&duration<=320+70*(to-from));
   assert.ok(direction===1||direction===-1);
   if(slot===from){slot=to;moved++;}else if(slot===to){slot=from;moved++;}
  }
  assert.ok(moved>=6);assert.equal(r.odd,slot);
 }
});
test('expert cups phases, limited movement release, fifth answer and fair scoring',()=>{
 const r=openRound(0,()=>0,'cups');
 assert.equal(r.responseWindow,3000);
 assert.equal(visibleRound(r,'a').ballSlot,undefined);
 advanceRound(r,2000);assert.equal(r.previewEndsAt,2800);
 assert.equal(registerPress(r,'a',2500,4),null);
 advanceRound(r,2800);assert.equal(r.mixStartsAt,3100);
 assert.equal(r.mixEndsAt,3100+r.swaps.reduce((sum,s)=>sum+s.duration,0)+180);
 assert.ok(visibleRound(r,'a',2800).swaps.length>=2);
 assert.ok(visibleRound(r,'a',2800).swaps.length<10);
 assert.equal(visibleRound(r,'a',3100).ballSlot,undefined);
 assert.ok(visibleRound(r,'a',3100).swaps.length>=2);
 assert.equal(visibleRound(r,'a',r.mixEndsAt-1).swaps.length,10);
 assert.equal(registerPress(r,'a',r.mixEndsAt-1,4),null);
 advanceRound(r,r.mixEndsAt);
 assert.equal(visibleRound(r,'a').swaps,undefined);
 assert.equal(visibleRound(r,'a').endsAt,r.litAt+3000);
 assert.equal(registerPress(r,'a',r.litAt,5),null);
 assert.deepEqual(registerPress(r,'a',r.litAt+100,r.odd),{kind:'answer',choice:r.odd});
 assert.equal(registerPress(r,'a',r.litAt+200,4),null);
 assert.ok(registerPress(r,'b',r.litAt+250,4));
 assert.ok(registerPress(r,'c',r.litAt+300,r.odd));
 assert.equal(registerPress(r,'d',r.litAt+3000,r.odd),null);
 const result=settleRound(r,['a','b','c','d']);
 assert.equal(result.get('a').points,100);
 assert.equal(result.get('c').points,100);
 assert.equal(result.get('b').points,r.odd===4?100:0);
 assert.equal(result.get('d').points,0);
});

test('cups score accuracy first regardless of opponents, equal speed buckets tie',()=>{
 const r=openRound(0,()=>0,'cups');
 advanceRound(r,2000);advanceRound(r,2800);advanceRound(r,r.mixEndsAt);
 const t=r.litAt;
 for(const [id,ms] of [['fast',0],['near',200],['mid',1500],['slow',2999]])assert.ok(registerPress(r,id,t+ms,r.odd));
 assert.ok(registerPress(r,'wrong',t+1,(r.odd+1)%5));
 const results=settleRound(r,['fast','near','mid','slow','wrong','miss']);
 assert.deepEqual([...results.values()].map(x=>x.points),[100,100,98,95,0,0]);
 assert.equal(settleRound(r,['slow']).get('slow').points,95);
});
test('cups release snapshots never disclose a distant future swap or initial ball after cover',()=>{
 const r=openRound(0,()=>0,'cups');advanceRound(r,2000);advanceRound(r,2800);
 let startsAt=r.mixStartsAt;
 const times=r.swaps.map(s=>{const t=startsAt;startsAt+=s.duration;return t;});
 for(let t=r.coverStartsAt;t<r.mixEndsAt;t+=40){
  advanceRound(r,t);
  const view=visibleRound(r,'a',t);
  assert.equal(view.swaps.length,times.filter(start=>start<=t+900).length);
  assert.equal(view.odd,undefined);
  if(t>=r.mixStartsAt)assert.equal(view.ballSlot,undefined);
  assert.ok(view.swaps.length>=times.filter(start=>start<=t+540).length);
 }
 assert.equal(visibleRound(r,'a',r.mixEndsAt-1).ballSlot,undefined);
});

test('reflex expert decoys remain private until displayed and never overlap green',()=>{
 for(let seed=1;seed<=500;seed++){
  let state=seed;const random=limit=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*limit);};
  const r=openRound(0,random,'reflex');
  assert.equal(r.responseWindow,1500);
  assert.ok(r.flashAt-r.startsAt>=1400&&r.flashAt-r.startsAt<=5500);
  assert.ok(r.reflexDecoys.length<=2);
  assert.equal(visibleRound(r,'a').signalToken,undefined);
  advanceRound(r,r.startsAt);
  for(const fake of r.reflexDecoys){
   assert.ok(fake.endsAt+450<=r.flashAt);
   advanceRound(r,fake.startsAt);
   assert.equal(visibleRound(r,'a').signal,fake.signal);
   assert.equal(visibleRound(r,'a').signalToken,undefined);
   advanceRound(r,fake.endsAt);
   assert.equal(visibleRound(r,'a').signal,'idle');
  }
  advanceRound(r,r.flashAt);
  assert.equal(visibleRound(r,'a').signal,'green');
  assert.equal(visibleRound(r,'a').signalToken,r.reflexToken);
 }
});
test('reflex validates token, measures server time and rejects deadline',()=>{
 const r=openRound(0,()=>0,'reflex');
 assert.equal(registerPress(r,'prep',100,null),null);
 advanceRound(r,r.startsAt);
 assert.deepEqual(registerPress(r,'early',r.startsAt,null),{kind:'early'});
 assert.equal(registerPress(r,'forged',r.startsAt,r.reflexToken),null);
 advanceRound(r,r.flashAt);
 const t=r.litAt;
 assert.equal(registerPress(r,'bad',t+200,'fake'),null);
 assert.deepEqual(registerPress(r,'lateEarly',t+200,null),{kind:'early'});
 assert.deepEqual(registerPress(r,'bot',t+79,r.reflexToken),{kind:'early'});
 assert.deepEqual(registerPress(r,'a',t+200,r.reflexToken,0),{kind:'hit',ms:200});
 assert.equal(registerPress(r,'a',t+201,r.reflexToken),null);
 assert.deepEqual(registerPress(r,'b',t+300,r.reflexToken),{kind:'hit',ms:300});
 assert.equal(registerPress(r,'late',t+1500,r.reflexToken),null);
 assert.deepEqual([...settleRound(r,['early','lateEarly','bot','a','b','late']).values()].map(x=>x.points),[0,0,0,100,91,0]);
});

test('reflex combines absolute performance and time gap, ties and room size do not penalize players',()=>{
 const r=openRound(0,()=>0,'reflex');
 advanceRound(r,r.startsAt);advanceRound(r,r.flashAt);
 const t=r.litAt;
 for(const [id,ms] of [['a',200],['tie',200],['b',300],['c',500],['d',750],['e',1499]])assert.ok(registerPress(r,id,t+ms,r.reflexToken));
 const ids=['a','tie','b','c','d','e','miss'];
 const result=settleRound(r,ids);
 assert.deepEqual([...result.values()].map(x=>x.points),[100,100,91,74,55,20,0]);
 assert.deepEqual(ids.slice(0,6).map(id=>result.get(id).grade),['S','S','A','B','C','D']);
 assert.deepEqual(settleRound(r,['a','b']).get('b'),result.get('b'));
 assert.equal(settleRound(r,['e']).get('e').points,40);
 for(const id of ids.slice(0,6)){const s=result.get(id);assert.equal(s.points,s.base+s.bonus);}
});

test('expert color creates nine tiles, one different sRGB color, a private answer until summary and four seconds',()=>{
 const positions=new Set(),palettes=new Set();
 let seed=123;
 const random=limit=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*limit);};
 for(let i=0;i<1000;i++){
  const r=openRound(0,random,'color');
  assert.equal(r.colors.length,9);assert.equal(r.responseWindow,4000);
  assert.equal(new Set(r.colors).size,2);
  assert.equal(r.colors.filter(c=>c===r.colors[r.odd]).length,1);
  assert.ok(r.colors.every(c=>/^#[0-9a-f]{6}$/.test(c)));
  positions.add(r.odd);palettes.add(r.colors.join(','));
  assert.equal(visibleRound(r,'a').colors,undefined);
  assert.equal(registerPress(r,'a',100,8),null);
  advanceRound(r,r.startsAt);
  const v=visibleRound(r,'a');
  assert.equal(v.odd,undefined);assert.equal(v.colors,undefined);assert.match(v.colorImage,/^data:image\/png;base64,/);assert.equal(v.endsAt-v.answerStartsAt,4000);
  assert.equal(registerPress(r,'a',r.litAt,9),null);
  assert.ok(registerPress(r,'a',r.litAt+200,r.odd));
  assert.equal(registerPress(r,'a',r.litAt+300,r.odd),null);
  assert.ok(registerPress(r,'b',r.litAt+2000,r.odd));
  assert.ok(registerPress(r,'c',r.litAt+3999,r.odd));
  assert.ok(registerPress(r,'wrong',r.litAt+200,(r.odd+1)%9));
  assert.equal(registerPress(r,'late',r.litAt+4000,r.odd),null);
  assert.deepEqual([...settleRound(r,['a','b','c','wrong','late']).values()].map(x=>x.points),[100,98,95,0,0]);
 }
 assert.equal(positions.size,9);assert.ok(palettes.size>900);
});

test('color sprite is a valid lossless PNG with correct tile centers and early input consumes the attempt',()=>{
 const {inflateSync}=require('node:zlib');
 const r=openRound(0,()=>0,'color');
 assert.equal(visibleRound(r,'a').colorImage,undefined);
 advanceRound(r,r.startsAt);
 const image=Buffer.from(visibleRound(r,'a').colorImage.split(',')[1],'base64');
 assert.deepEqual([...image.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 let offset=8,parts=[];
 while(offset<image.length){
  const length=image.readUInt32BE(offset),name=image.toString('ascii',offset+4,offset+8);
  if(name==='IHDR'){assert.equal(image.readUInt32BE(offset+8),24);assert.equal(image.readUInt32BE(offset+12),24);}
  if(name==='IDAT')parts.push(image.subarray(offset+8,offset+8+length));
  offset+=12+length;
 }
 const raw=inflateSync(Buffer.concat(parts));
 assert.equal(raw.length,24*73);
 for(let i=0;i<9;i++){
  const y=Math.floor(i/3)*8+4,x=(i%3)*8+4,start=y*73+1+x*3;
  assert.equal('#'+raw.subarray(start,start+3).toString('hex'),r.colors[i]);
 }
 assert.ok(registerPress(r,'early',r.litAt+119,r.odd));
 assert.equal(registerPress(r,'early',r.litAt+200,r.odd),null);
 assert.ok(registerPress(r,'valid',r.litAt+120,r.odd));
 assert.equal(settleRound(r,['early']).get('early').kind,'early');
 assert.equal(settleRound(r,['early']).get('early').points,0);
 assert.equal(settleRound(r,['valid']).get('valid').points,100);
});

function colorLightness(hex){
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return .2104542553*l+.793617785*m-.0040720468*s;
}
test('expert color remains visibly distinct after sRGB rounding',()=>{
 let seed=9823;const random=limit=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*limit);};
 for(let i=0;i<2000;i++){
  const r=openRound(0,random,'color');
  const normal=r.colors[(r.odd+1)%9],different=r.colors[r.odd];
  const delta=Math.abs(colorLightness(normal)-colorLightness(different));
  assert.ok(delta>=.041&&delta<=.059,'contrast '+delta);
  assert.equal(r.responseWindow,4000);assert.equal(r.colors.length,9);
 }
});

test('length expert uses four unique options with shared target and fixed phase windows',()=>{
 let seed=721;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 const positions=new Set();
 for(let i=0;i<1000;i++){
  const r=openRound(0,random,'length');
  assert.equal(r.lengths.length,4);assert.equal(new Set(r.lengths).size,4);
  assert.equal(r.lengths[r.odd],r.target);positions.add(r.odd);
  assert.equal(visibleRound(r,'a',0).target,undefined);
  advanceRound(r,2000);assert.equal(r.previewEndsAt,4000);
  const preview=visibleRound(r,'a',2000);
  assert.equal(preview.target,undefined);assert.equal(preview.targetImage,r.targetImage);assert.equal(preview.lengths,undefined);assert.equal(preview.lengthImage,undefined);
  assert.equal(visibleRound(r,'a',4000).targetImage,undefined);
  assert.equal(registerPress(r,'a',3000,r.odd),null);
  advanceRound(r,4000);const active=visibleRound(r,'a',4000);
  assert.equal(active.target,undefined);assert.equal(active.targetImage,undefined);assert.equal(active.lengths,undefined);assert.equal(active.lengthImage,r.lengthImage);assert.equal(active.odd,undefined);
  assert.equal(active.endsAt-active.answerStartsAt,5000);
  assert.equal(registerPress(r,'a',4100,4),null);
  assert.deepEqual(registerPress(r,'a',4200,(r.odd+1)%4),{kind:'answer',choice:(r.odd+1)%4});
  assert.equal(registerPress(r,'a',4500,r.odd),null);
  assert.ok(registerPress(r,'b',8999,r.odd));
  assert.equal(registerPress(r,'c',9000,r.odd),null);
 }
 assert.equal(positions.size,4);
 const timing=openRound(0,()=>0,'timing');advanceRound(timing,2000);
 assert.equal(timing.previewEndsAt,4000);
});

test('length expert uses independently randomized target rank, exact raster match and accuracy-first scoring',()=>{
 const {inflateSync}=require('node:zlib');
 function decode(image){
  const png=Buffer.from(image.split(',')[1],'base64');let offset=8,parts=[],height;
  while(offset<png.length){
   const n=png.readUInt32BE(offset),name=png.toString('ascii',offset+4,offset+8);
   if(name==='IHDR'){assert.equal(png.readUInt32BE(offset+8),300);height=png.readUInt32BE(offset+12);assert.equal(png[offset+16],2);assert.equal(png[offset+17],3);}
   if(name==='IDAT')parts.push(png.subarray(offset+8,offset+8+n));
   offset+=n+12;
  }
  const raw=inflateSync(Buffer.concat(parts));assert.equal(raw.length,76*height);
  return raw;
 }
 let seed=9081;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 const ranks=new Set(),patterns=new Set();
 for(let i=0;i<500;i++){
  const r=openRound(0,random,'length'),sorted=[...r.lengths].sort((a,b)=>a-b);
  ranks.add(sorted.indexOf(r.target));patterns.add(sorted.slice(1).map((v,j)=>v-sorted[j]).join(','));
  assert.ok(sorted.slice(1).every((v,j)=>v-sorted[j]>=3&&v-sorted[j]<=5));
  const target=decode(r.targetImage),choices=decode(r.lengthImage);
  assert.equal(target.length,3192);assert.equal(choices.length,12768);
  for(let j=0;j<4;j++)assert.equal(target.equals(choices.subarray(j*3192,(j+1)*3192)),j===r.odd);
  advanceRound(r,2000);advanceRound(r,4000);
  assert.ok(registerPress(r,'early',4119,r.odd));assert.equal(registerPress(r,'early',4200,r.odd),null);
  assert.ok(registerPress(r,'fast',4120,r.odd));assert.ok(registerPress(r,'mid',6500,r.odd));assert.ok(registerPress(r,'slow',8999,r.odd));
  assert.ok(registerPress(r,'wrong',4200,(r.odd+1)%4));
  assert.deepEqual([...settleRound(r,['early','fast','mid','slow','wrong','miss']).values()].map(x=>x.points),[0,100,98,95,0,0]);
 }
 assert.equal(ranks.size,4);assert.equal(patterns.size,27);
});

test('expert timing hides target and error until summary, with a ten-second response window',()=>{
 let seed=345;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 for(let i=0;i<1000;i++){
  const r=openRound(0,random,'timing');assert.ok(r.targetMs>=3000&&r.targetMs<=8000);
  assert.equal(visibleRound(r,'a',0).targetMs,undefined);
  advanceRound(r,2000);assert.equal(r.previewEndsAt,4000);
  assert.equal(visibleRound(r,'a',2000).targetMs,r.targetMs);
  assert.equal(visibleRound(r,'a',4000).targetMs,undefined);
  assert.equal(registerPress(r,'a',3000),null);
  advanceRound(r,4000);const view=visibleRound(r,'a',4000);
  assert.equal(view.targetMs,undefined);assert.equal(view.startedAt,4000);assert.equal(view.endsAt,14000);
  assert.deepEqual(registerPress(r,'a',4000+r.targetMs),{kind:'answer'});
  assert.deepEqual(visibleRound(r,'a',4000+r.targetMs).press,{kind:'answer'});
  assert.equal(registerPress(r,'a',4001+r.targetMs),null);
  assert.equal(registerPress(r,'b',14000),null);
  assert.equal(settleRound(r,['a']).get('a').errorMs,0);
 }
});

test('timing absolute score is symmetric, bounded and independent of other players',()=>{
 const anchors=[[0,100,'S'],[50,100,'S'],[100,95,'A'],[250,80,'B'],[500,60,'C'],[1000,30,'D'],[1999,1,'D'],[2000,0,'F'],[3000,0,'F']];
 const r=openRound(0,()=>250,'timing');advanceRound(r,2000);advanceRound(r,4000);
 for(const [error,points,grade] of anchors){
  for(const sign of [-1,1]){
   const id=error+':'+sign;
   assert.deepEqual(registerPress(r,id,r.litAt+r.targetMs+error*sign),{kind:'answer'});
   const result=settleRound(r,[id]).get(id);
   assert.equal(result.points,points);assert.equal(result.grade,grade);assert.equal(result.errorMs,error);
   assert.equal(result.kind,error>=2000?'wrong':'hit');
  }
 }
 const ids=[...r.presses.keys()],combined=settleRound(r,ids);
 for(const id of ids)assert.deepEqual(combined.get(id),settleRound(r,[id]).get(id));
 assert.equal(registerPress(r,'forged',r.litAt+500,undefined,0),null);
 assert.equal(registerPress(r,'choice',r.litAt+500,0),null);
 assert.equal(registerPress(r,'before',r.litAt-1),null);
 assert.equal(registerPress(r,'late',r.litAt+10000),null);
 assert.deepEqual(settleRound(r,['miss']).get('miss'),{kind:'miss',points:0});
});

test('expert memory balances repetitions and sequences while retaining leading zero and positional scoring',()=>{
 let seed=713;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 let leadingZero=0;
 for(const digits of [7,8,9]){
  for(let i=0;i<1000;i++){
   const r=openRound(0,random,memoryGame,digits),v=[...r.answer].map(Number);
   assert.equal(v.length,digits);assert.ok(new Set(v).size>=digits-2);
   if(v[0]===0)leadingZero++;
   for(let j=0;j<v.length;j++){
    assert.notEqual(v[j],v[j-1]);
    assert.ok(v.filter(x=>x===v[j]).length<=2);
    if(j>=2)assert.ok(!(Math.abs(v[j]-v[j-1])===1&&v[j]-v[j-1]===v[j-1]-v[j-2]));
    if(j>=3)assert.ok(!(v[j]===v[j-2]&&v[j-1]===v[j-3]));
   }
   advanceRound(r,2000);advanceRound(r,5000);
   const c=visibleRound(r,'a',5000);
   assert.equal(c.earliestAnswerAt,5000+digits*120);
   assert.equal(c.number,undefined);
   assert.equal(registerPress(r,'a',c.earliestAnswerAt-1,r.answer),null);
   assert.equal(registerPress(r,'a',c.earliestAnswerAt,r.answer.slice(0,-1)+'\n'),null);
   assert.deepEqual(registerPress(r,'a',c.earliestAnswerAt,r.answer),{kind:'answer'});
   assert.equal(settleRound(r,['a']).get('a').points,100);
  }
 }
 assert.ok(leadingZero>0);
 for(const digits of [7,8,9])assert.equal(openRound(0,()=>0,memoryGame,digits).answer.length,digits);
});

test('color conflict questions balance all three rules and keep distractors and five fixed windows',()=>{
 let seed=413;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 for(let iteration=0;iteration<300;iteration++){
  const r=openRound(0,random,'color_conflict'),questions=r.conflictQuestions;
  assert.equal(questions.length,5);assert.equal(new Set(questions.map(q=>q.mode)).size,3);
  assert.equal(new Set(questions.map(q=>q.shape)).size,4);
  assert.equal(new Set(questions.map(q=>q.token)).size,5);
  assert.ok(questions.every((q,i)=>!i||q.mode!==questions[i-1].mode&&q.shape!==questions[i-1].shape));
  assert.ok(questions.every(q=>questions.filter(x=>x.mode===q.mode).length<=2));
  assert.deepEqual(questions.map(q=>q.window),[3500,3000,3000,2500,2000]);
  assert.equal(visibleRound(r,'a',0).options,undefined);
  let t=2000;
  for(let i=0;i<5;i++){
   advanceRound(r,t);const q=questions[i],v=visibleRound(r,'a',t);
   assert.equal(v.question,i+1);assert.equal(v.questionToken,q.token);assert.equal(v.correct,undefined);assert.equal(v.options.length,i<2?4:6);
   assert.equal(new Set([q.shapeColor,q.word,q.ink]).size,3);
   assert.ok([q.shapeColor,q.word,q.ink].every(c=>q.options.includes(c)));
   const choice=q.options.indexOf(q.correct);
   assert.equal(registerPress(r,'a',t+200,choice,i),null);
   assert.deepEqual(registerPress(r,'a',t+200,choice,i+1),{kind:'answer'});
   assert.equal(registerPress(r,'a',t+300,choice,i+1),null);
   assert.deepEqual(registerPress(r,'b',t+119,choice,i+1),{kind:'answer'});
   assert.equal(registerPress(r,'b',t+200,choice,i+1),null);
   assert.equal(visibleRound(r,'a',t+200).press.kind,'answer');
   assert.equal(visibleRound(r,'a',t+q.window).options,undefined);
   assert.equal(visibleRound(r,'a',t+q.window).questionToken,undefined);
   assert.equal(registerPress(r,'late',t+q.window,choice,i+1),null);
   t+=q.window;advanceRound(r,t);
   if(i<4){assert.equal(r.phase,'conflict_wait');t+=350;}else assert.equal(r.phase,'conflict_done');
  }
  const result=settleRound(r,['a','b','c']);
  assert.equal(result.get('a').points,100);assert.equal(result.get('a').hits,5);
  assert.equal(result.get('b').points,0);assert.equal(result.get('c').kind,'miss');
 }
});

test('all seven modes have nine rounds and include all new and existing games',()=>{
 const games=['reflex','color','length','cups','timing','number_memory','color_conflict'];
 const rounds=matchRoundCount(games),playlist=buildPlaylist(games,rounds,()=>0);
 assert.equal(rounds,9);assert.equal(playlist.length,9);
 assert.deepEqual(new Set(playlist),new Set(games));
 assert.equal(playlist.filter(g=>g==='number_memory').length,3);
 assert.equal(playlist.filter(g=>g==='color_conflict').length,1);
});

test('conflict result reports correct colors, reaction times and partial points after the round',()=>{
 const r=openRound(0,()=>0,'color_conflict');let t=2000;
 for(let i=0;i<5;i++){
  advanceRound(r,t);const q=r.conflictQuestions[i],choice=q.options.indexOf(q.correct);
  if(i!==4)registerPress(r,'a',t+(i===0?200:i===1?q.window-1:i===2?119:200),i===3?(choice+1)%q.options.length:choice,i+1);
  assert.equal(visibleRound(r,'a',t+200).correct,undefined);
  t+=q.window;advanceRound(r,t);if(i<4)t+=350;
 }
 const result=settleRound(r,['a']).get('a');
 assert.equal(result.points,39);assert.equal(result.hits,2);
 assert.deepEqual(result.answers.map(a=>a.kind),['hit','hit','early','wrong','miss']);
 assert.deepEqual(result.answers.map(a=>a.points),[20,19,0,0,0]);
 assert.equal(result.answers[4].ms,null);
 assert.equal(result.answers[0].ms,200);
 assert.ok(result.answers.every((a,i)=>a.correct===r.conflictQuestions[i].correct&&a.mode===r.conflictQuestions[i].mode));
});

test('change detect sends one board per phase and changes exactly one property on one object',()=>{
 let seed=83;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 const kinds=new Set();
 for(let i=0;i<1000;i++){
  const r=openRound(0,random,'change_detect');kinds.add(r.changeKind);
  assert.equal(visibleRound(r,'a',0).objects,undefined);
  assert.equal(r.before.length,6);assert.equal(r.after.length,6);assert.equal(new Set(r.before.map(x=>x.id)).size,6);assert.equal(new Set(r.after.map(x=>x.id)).size,6);
  const diffs=r.before.flatMap((x,j)=>Object.keys(x).filter(k=>x[k]!==r.after[j][k]).map(k=>[j,k]));
  assert.deepEqual(diffs,[[r.odd,r.changeKind==='object'?'id':r.changeKind]]);
  assert.ok([...r.before,...r.after].every(x=>Number.isInteger(x.id)&&x.id>=0&&x.id<40&&x.color>=0&&x.color<6&&x.direction>=0&&x.direction<4&&!Object.hasOwn(x,'size')&&!Object.hasOwn(x,'detail')));
  if(r.changeKind==='direction')assert.ok([2,5,9,12,16,19,31,33,37].includes(r.before[r.odd].id));
  advanceRound(r,2000);const preview=visibleRound(r,'a',2000);
  assert.deepEqual(preview.objects,r.before);assert.equal(preview.previewEndsAt,6000);
  assert.equal(preview.odd,undefined);assert.equal(preview.changeToken,undefined);assert.equal(preview.changeKind,undefined);
  assert.equal(registerPress(r,'a',2200,r.odd),null);
  assert.equal(visibleRound(r,'a',6000).objects,undefined);
  advanceRound(r,6000);assert.equal(visibleRound(r,'a',6000).objects,undefined);
  advanceRound(r,6500);const answer=visibleRound(r,'a',6500);
  assert.deepEqual(answer.objects,r.after);assert.equal(answer.endsAt,10500);
  assert.equal(answer.odd,undefined);assert.equal(answer.before,undefined);assert.equal(answer.changeKind,undefined);
  assert.equal(registerPress(r,'a',6700,6),null);
  assert.ok(registerPress(r,'a',6700,r.odd));assert.equal(registerPress(r,'a',6800,r.odd),null);
  assert.ok(registerPress(r,'b',6700,(r.odd+1)%6));
  assert.ok(registerPress(r,'early',6619,r.odd));
  assert.equal(registerPress(r,'late',10500,r.odd),null);
  assert.equal(visibleRound(r,'a',10500).objects,undefined);
  const result=settleRound(r,['a','b','early','late']);assert.equal(result.get('a').points,100);assert.equal(result.get('b').points,0);assert.equal(result.get('early').kind,'early');assert.equal(result.get('late').kind,'miss');
 }
 assert.equal(kinds.size,3);
});

test('target rush validates independent sequential targets, combo and deadline',()=>{
 let seed=123;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 for(let i=0;i<100;i++){
  const r=openRound(0,random,'target_hunt');assert.equal(visibleRound(r,'a',0).target,undefined);
  advanceRound(r,2000);const first=visibleRound(r,'a',2000);assert.equal(first.endsAt,17000);
  assert.equal(registerPress(r,'a',2119,'target',first.targetToken,{x:0,y:0}),null);
  for(let j=0;j<30;j++){
   const t=2200+j*200,c=visibleRound(r,'a',t);
   assert.equal(c.step,j+1);assert.equal(c.hits,j);assert.ok(c.target.x>=10&&c.target.x<=90&&c.target.y>=11&&c.target.y<=89);
   assert.equal(c.huntSequence,undefined);
   if(c.trap)assert.ok(Math.hypot(c.target.x-c.trap.x,c.target.y-c.trap.y)>=36);
   assert.equal(registerPress(r,'a',t,'target',c.targetToken,{x:0,y:0}).feedback,'hit');
   assert.equal(registerPress(r,'a',t,'target',c.targetToken,{x:0,y:0}),null);
   const d=visibleRound(r,'a',t);assert.notEqual(d.targetToken,c.targetToken);assert.ok(Math.hypot(c.target.x-d.target.x,c.target.y-d.target.y)>=27);
  }
  assert.deepEqual(visibleRound(r,'b',8000).target,first.target);
  assert.equal(visibleRound(r,'b',8000).hits,0);
  assert.equal(visibleRound(r,'a',17000).target,undefined);
  assert.equal(registerPress(r,'a',17000,'target',visibleRound(r,'a',16999).targetToken,{x:0,y:0}),null);
  advanceRound(r,17000);assert.equal(r.phase,'hunt_done');
  const s=settleRound(r,['a','b']);assert.equal(s.get('a').points,100);assert.equal(s.get('a').hits,30);assert.equal(s.get('b').kind,'miss');
 }
});
test('target rush traps reset combo but never deduct arena points',()=>{
 const r=openRound(0,()=>0,'target_hunt');advanceRound(r,2000);
 for(let i=0;i<7;i++){const t=2200+i*200,c=visibleRound(r,'a',t);assert.ok(registerPress(r,'a',t,'target',c.targetToken,{x:0,y:0}));}
 const c=visibleRound(r,'a',3600);assert.ok(c.trap);assert.equal(c.combo,7);assert.equal(c.points,38);
 assert.equal(registerPress(r,'a',3600,'trap',c.targetToken,{x:0,y:0}).feedback,'wrong');
 const d=visibleRound(r,'a',3600);assert.equal(d.combo,0);assert.equal(d.bestCombo,7);assert.equal(d.points,38);assert.equal(d.wrong,1);
});

test('target rush precision scores concentric rings and rejects invalid coordinates',()=>{
 const r=openRound(0,()=>0,'target_hunt');advanceRound(r,2000);
 for(const [i,x,grade,base] of [[0,.9,'outer',2],[1,.5,'great',3],[2,.1,'perfect',4]]){
  const t=2500+i*500,c=visibleRound(r,'a',t);
  for(const aim of [undefined,{x:NaN,y:0},{x:1,y:1},{x:'0',y:0}])assert.equal(registerPress(r,'a',t,'target',c.targetToken,aim),null);
  assert.ok(registerPress(r,'a',t,'target',c.targetToken,{x,y:0}));const d=visibleRound(r,'a',t);assert.equal(d.last.grade,grade);assert.equal(d.last.base,base);assert.equal(d.last.speed,0);
 }
 const s=settleRound(r,['a']).get('a');assert.equal(s.points,9);assert.equal(s.perfect,1);assert.equal(s.great,1);assert.equal(s.outer,1);
});

test('target rush blank shots consume exactly one target, reset combo and score zero',()=>{
 const r=openRound(0,()=>0,'target_hunt');advanceRound(r,2000);
 const first=visibleRound(r,'a',2200);assert.ok(registerPress(r,'a',2200,'target',first.targetToken,{x:0,y:0}));
 const c=visibleRound(r,'a',2201);assert.equal(registerPress(r,'a',2201,'miss',c.targetToken,{x:101,y:0}),null);
 assert.equal(registerPress(r,'a',2201,'miss',c.targetToken,{x:50,y:50}).feedback,'wrong');
 assert.equal(registerPress(r,'a',2202,'miss',c.targetToken,{x:50,y:50}),null);
 const d=visibleRound(r,'a',2202);assert.notEqual(d.targetToken,c.targetToken);assert.equal(d.points,5);assert.equal(d.hits,1);assert.equal(d.wrong,1);assert.equal(d.misses,1);assert.equal(d.combo,0);assert.equal(d.last.grade,'miss');assert.equal(d.last.delta,0);
});
