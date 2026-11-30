'use strict';

const responseWindow=1500;
const reflexMinimumMs=80;
const reflexDecoyMs=260;
const choiceWindow=4000;
const colorCount=9,colorWindow=4000,colorMinimumMs=120;
const lengthPreview=2000,lengthWindow=5000,lengthMinimumMs=120,timingPreview=2000;
const cupsCount=5;
const cupsMoves=10;
const cupsPreview=800;
const cupsCover=300;
const cupsAnswerWindow=3000;
const cupsLookahead=900;
const timingWindow=10000;
const memoryGame='number_memory';
const memoryRounds=3;
const memoryStartDigits=7;
const memoryAnswerMs=10_000;
const memoryGraceMs=100;
const memoryPreviewMs=3000;
const memoryMinimumMs=digits=>digits*120;
const generateMemoryNumber=(digits,random)=>Array.from({length:digits},()=>String(random(10))).join('');
// Bounded candidate sampling; no retry loops.
 function expertMemoryNumber(digits,random){
  const values=[],used=new Set();let repeats=0;
  for(let i=0;i<digits;i++){
   const candidates=Array.from({length:10},(_,n)=>n).filter(n=>{
    if(n===values[i-1]||used.has(n)&&repeats>=2||values.filter(v=>v===n).length>=2)return false;
    if(i>=2&&Math.abs(n-values[i-1])===1&&n-values[i-1]===values[i-1]-values[i-2])return false;
    if(i>=3&&n===values[i-2]&&values[i-1]===values[i-3])return false;
    return true;
   });
   const n=candidates[random(candidates.length)];
   if(used.has(n))repeats++;used.add(n);values.push(n);
  }
  return values.join('');
 }
 const conflictGame='color_conflict',conflictWindows=[3500,3000,3000,2500,2000],conflictGap=350,conflictMinimumMs=120;
 const conflictColors=['red','green','blue','yellow','purple','orange'];
 const conflictShapes=['circle','square','triangle','hexagon'];
 const changeGame='change_detect',changeCount=40,changeBoardSize=6,changePreviewMs=4000,changeGapMs=500,changeWindow=4000,changeMinimumMs=120;
 const changeKinds=['object','color','direction'];
 const changeDirectional=new Set([2,5,9,12,16,19,31,33,37]);
 function generateChangeBoard(random){
  const kind=changeKinds[random(changeKinds.length)];
  const pool=shuffle(Array.from({length:changeCount},(_,i)=>i),random);
  if(kind==='direction'&&!pool.slice(0,changeBoardSize).some(id=>changeDirectional.has(id))){
   const j=pool.findIndex(id=>changeDirectional.has(id));[pool[0],pool[j]]=[pool[j],pool[0]];
  }
  const before=pool.slice(0,changeBoardSize).map(id=>({id,color:random(6),direction:changeDirectional.has(id)?random(4):0}));
  const candidates=before.map((_,i)=>i).filter(i=>kind!=='direction'||changeDirectional.has(before[i].id));
  const odd=candidates[random(candidates.length)],old=before[odd],next={...old};
  if(kind==='object')next.id=pool[changeBoardSize];
  else if(kind==='color')next.color=(old.color+1+random(5))%6;
  else if(kind==='direction')next.direction=(old.direction+1+random(3))%4;
  const after=before.map((item,i)=>i===odd?next:{...item});
  return {before,after,odd,kind};
 }
 const huntGame='target_hunt',huntWindows=[1800,1700,1600,1500,1400],huntGap=300,huntMinimumMs=120;
 function huntQuestions(random){
  let previous=-1;
  const moving=new Set(shuffle([2,3,4],random).slice(0,2));
  return huntWindows.map((window,i)=>{
   const cells=shuffle(Array.from({length:9},(_,j)=>j).filter(j=>j!==previous),random);
   const target=cells[0];previous=target;
   const traps=shuffle(Array.from({length:9},(_,j)=>j).filter(j=>j!==target),random).slice(0,2);
   const token=(i+1)+':'+Array.from({length:4},()=>random(0x100000000).toString(16).padStart(8,'0')).join('');
   const destinations=Array.from({length:9},(_,j)=>j).filter(j=>j!==target&&!traps.includes(j));
   const alternate=moving.has(i)?destinations[random(destinations.length)]:null;
   return {target,traps,window,token:token+':0',moveToken:token+':1',alternate,moveAfter:alternate===null?null:Math.floor(window/2),moved:false,presses:new Map()};
  });
 }
 function startHuntWave(round,now){
  const q=round.huntQuestions[round.huntIndex];round.phase='lit';round.litAt=now;round.responseWindow=q.window;round.presses=q.presses;q.positionStartedAt=now;
 }
 function advanceHunt(round,now){
  if(round.phase==='prepare'&&now>=round.startsAt){startHuntWave(round,now);return true;}
  if(round.phase==='lit'&&now>=round.litAt+round.responseWindow){
   if(round.huntIndex===round.huntQuestions.length-1){round.phase='hunt_done';return true;}
   round.phase='hunt_wait';round.huntNextAt=now+huntGap;return true;
  }
  if(round.phase==='lit'){
   const q=round.huntQuestions[round.huntIndex];
   if(q.alternate!==null&&!q.moved&&now>=round.litAt+q.moveAfter&&round.litAt+q.window-now>=250){q.target=q.alternate;q.token=q.moveToken;q.moved=true;q.positionStartedAt=now;return true;}
  }
  if(round.phase==='hunt_wait'&&now>=round.huntNextAt){round.huntIndex++;startHuntWave(round,now);return true;}
  return false;
 }
 function visibleHunt(round,player,now){
  const q=round.huntQuestions[round.huntIndex],p=q.presses.get(player),base={game:round.game,phase:round.phase,startsAt:round.startsAt,wave:round.huntIndex+1,count:round.huntQuestions.length,endsAt:null,history:round.huntQuestions.slice(0,round.huntIndex).map(w=>w.presses.get(player)?.kind??'miss'),press:p?{kind:'answer',choice:p.choice,feedback:p.kind}:null};
  if(round.phase==='hunt_wait')return {...base,nextAt:round.huntNextAt};
  if(round.phase!=='lit')return base;
  const endsAt=round.litAt+q.window;
  return {...base,answerStartsAt:round.litAt,endsAt,...(now<endsAt?{target:q.target,traps:q.traps,waveToken:q.token,moved:q.moved,positionStartedAt:q.positionStartedAt}: {})};
 }
 function registerHunt(round,player,now,choice,wave){
  const q=round.huntQuestions[round.huntIndex];
  if(round.phase!=='lit'||wave!==round.huntIndex+1||q.presses.has(player)||now<round.litAt||now>=round.litAt+q.window||!Number.isInteger(choice)||!(choice===q.target||q.traps.includes(choice)))return null;
  const ms=now-round.litAt,kind=now-q.positionStartedAt<huntMinimumMs?'early':choice===q.target?'hit':'wrong';
  q.presses.set(player,{kind,choice,ms,moved:q.moved,points:kind==='hit'?19+Number(ms<=q.window/2):0});return {kind:'answer',choice,feedback:kind};
 }
 function settleHunt(round,players){
  return new Map(players.map(id=>{
   const answers=round.huntQuestions.map(q=>q.presses.get(id)||{kind:'miss',points:0,ms:null});
   const hits=answers.filter(a=>a.kind==='hit').length,wrong=answers.filter(a=>a.kind==='wrong').length,points=answers.reduce((sum,a)=>sum+a.points,0);
   return [id,{kind:hits>=3?'hit':answers.every(a=>a.kind==='miss')?'miss':'wrong',hits,wrong,points,answers}];
  }));
 }
 const gameOptions=Object.freeze([
 {id:'reflex',title:'Refleks Testi'},
 {id:'color',title:'Renk Farkı'},
 {id:'length',title:'Hedef Boyu'},
 {id:'cups',title:'Bardak Altında'},
 {id:'timing',title:'Tam Zamanında'},
 {id:memoryGame,title:'Sayı Hafızası'},
 {id:conflictGame,title:'Renk Çatışması'},
 {id:changeGame,title:'Değişen Şeyi Bul'},
 {id:huntGame,title:'Hedef Avı'}
]);
const gameModes=gameOptions.map(game=>game.id);
function shuffle(values,random){
 const result=[...values];
 for(let i=result.length-1;i>0;i--){
  const j=random(i+1);
  [result[i],result[j]]=[result[j],result[i]];
 }
 return result;
}
function matchRoundCount(games){
 if(games.length===1&&games[0]===memoryGame)return memoryRounds;
 return Math.max(6,games.length+(games.includes(memoryGame)?memoryRounds-1:0));
}
function buildPlaylist(games,rounds,random){
 const memory=games.includes(memoryGame)?Array(memoryRounds).fill(memoryGame):[];
 const others=shuffle(games.filter(game=>game!==memoryGame),random);
 const remaining=Array.from({length:rounds-memory.length},(_,index)=>others[index%others.length]);
 return shuffle([...memory,...remaining],random);
}
// Construct an approximately perceptually uniform lightness difference in OKLab.
 // Convert to sRGB on the server so all clients receive the same display values.
 function colorRGB(L,C,h){
  const a=C*Math.cos(h),b=C*Math.sin(h);
  const l=(L+.3963377774*a+.2158037573*b)**3;
  const m=(L-.1055613458*a-.0638541728*b)**3;
  const s=(L-.0894841775*a-1.291485548*b)**3;
  return [4.0767416621*l-3.3077115913*m+.2309699292*s,
   -1.2684380046*l+2.6097574011*m-.3413193965*s,
   -.0041960863*l-.7034186147*m+1.707614701*s];
 }
 const inGamut=rgb=>rgb.every(v=>v>=0&&v<=1);
 const colorHex=rgb=>'#'+rgb.map(v=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('');
 function expertColors(random){
  const h=random(360)*Math.PI/180,L=(580+random(141))/1000;
  let C=(75+random(51))/1000;
  // Readable expert contrast: avoid nearly indistinguishable tiles on mobile displays.
  const delta=(45+random(11))/1000*(random(2)?1:-1);
  let base=colorRGB(L,C,h),different=colorRGB(L+delta,C,h);
  while(!inGamut(base)||!inGamut(different)){
   C*=.85;base=colorRGB(L,C,h);different=colorRGB(L+delta,C,h);
  }
  const normal=colorHex(base),oddColor=colorHex(different),odd=random(colorCount);
  return {odd,colors:Array.from({length:colorCount},(_,i)=>i===odd?oddColor:normal)};
 }
// A single lossless sRGB PNG sprite; no per-tile color values in the live protocol.
 // Small stored DEFLATE block keeps this dependency-free and synchronous.
 function colorSprite(colors){
  const size=24,raw=[];
  for(let y=0;y<size;y++){
   raw.push(0);
   for(let x=0;x<size;x++){
    const hex=colors[Math.floor(y/8)*3+Math.floor(x/8)];
    raw.push(parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16));
   }
  }
  return pngImage(size,size,8,2,raw,[['sRGB',[0]]]);
 }
 function pngImage(width,height,depth,type,raw,extra){
  const u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
  const chunk=(name,data)=>{
   const bytes=[...name].map(c=>c.charCodeAt(0)).concat(data);
   let crc=0xffffffff;
   for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
   return [...u32(data.length),...bytes,...u32((crc^0xffffffff)>>>0)];
  };
  let a=1,b=0;
  for(const byte of raw){a=(a+byte)%65521;b=(b+a)%65521;}
  const n=raw.length,z=[0x78,0x01,1,n&255,n>>>8,(~n)&255,((~n)>>>8)&255,...raw,...u32((b<<16)|a)];
  const png=[137,80,78,71,13,10,26,10,...chunk('IHDR',[...u32(width),...u32(height),depth,type,0,0,0]),...extra.flatMap(([name,data])=>chunk(name,data)),...chunk('IDAT',z),...chunk('IEND',[])];
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let base64='';
  for(let i=0;i<png.length;i+=3){
   const v=(png[i]<<16)|((png[i+1]||0)<<8)|(png[i+2]||0);
   base64+=alphabet[(v>>>18)&63]+alphabet[(v>>>12)&63]+(i+1<png.length?alphabet[(v>>>6)&63]:'=')+(i+2<png.length?alphabet[v&63]:'=');
  }
  return 'data:image/png;base64,'+base64;
 }
 // Identical 300x42 coordinate system for each row, with lossless indexed pixels.
 function lengthSprite(widths){
  const raw=[],width=300,rowHeight=42;
  for(const value of widths){
   const end=10+Math.round(value*2.8);
   for(let y=0;y<rowHeight;y++){
    raw.push(0);
    for(let x=0;x<width;x+=4){
     let packed=0;
     for(let k=0;k<4;k++){
      const px=x+k+.5,py=y+.5;
      let c=0;
      if(py>=6&&py<14&&px>=24-py&&px<end+14-py)c=1;
      if(py>=14&&py<32&&px>=10&&px<end)c=2;
      if(px>=end&&px<end+8&&py>=14-(px-end)&&py<32-(px-end))c=3;
      packed|=c<<(6-2*k);
     }
     raw.push(packed);
    }
   }
  }
  return pngImage(width,rowHeight*widths.length,2,3,raw,[
   ['sRGB',[0]],['PLTE',[0,0,0,223,188,255,164,115,214,105,68,148]],['tRNS',[0,255,255,255]]
  ]);
 }
 function cupSwaps(ballSlot,random){
 const pairs=[];
 for(let from=0;from<cupsCount;from++)for(let to=from+1;to<cupsCount;to++)pairs.push([from,to]);
 const trackedMoves=new Set(shuffle(Array.from({length:cupsMoves},(_,i)=>i),random).slice(0,6));
 const swaps=[];
 let position=ballSlot,previous=null;
 for(let i=0;i<cupsMoves;i++){
  const options=pairs.filter(pair=>pair!==previous&&(!trackedMoves.has(i)||pair.includes(position)));
  const pair=options[random(options.length)],direction=random(2)?1:-1;
  const distance=pair[1]-pair[0];
  swaps.push({from:pair[0],to:pair[1],duration:260+70*distance+random(61),direction});
  if(pair[0]===position)position=pair[1];
  else if(pair[1]===position)position=pair[0];
  previous=pair;
 }
 return {swaps,position};
}
// Enumerate the finite balanced schedules instead of retrying random shuffles.
const conflictOrders=[];
for(const a of ['shape','word','ink'])for(const b of ['shape','word','ink'])for(const c of ['shape','word','ink'])for(const d of ['shape','word','ink'])for(const e of ['shape','word','ink']){
 const sequence=[a,b,c,d,e];
 if(new Set(sequence).size===3&&sequence.every((mode,i)=>i===0||mode!==sequence[i-1])&&sequence.every(mode=>sequence.filter(x=>x===mode).length<=2))conflictOrders.push(sequence);
}
function conflictQuestions(random){
 const order=conflictOrders[random(conflictOrders.length)];
 const shapes=shuffle(conflictShapes,random);
 shapes.push(shapes.filter(s=>s!==shapes[3])[random(3)]);
 return order.map((mode,i)=>{
  const [shapeColor,word,ink]=shuffle(conflictColors,random);
  const extra=shuffle(conflictColors.filter(c=>![shapeColor,word,ink].includes(c)),random);
  const options=shuffle([shapeColor,word,ink,...extra.slice(0,i<2?1:3)],random);
  const token=(i+1)+':'+Array.from({length:4},()=>random(0x100000000).toString(16).padStart(8,'0')).join('');
  return {mode,shape:shapes[i],shapeColor,word,ink,options,token,
   correct:mode==='shape'?shapeColor:mode==='word'?word:ink,window:conflictWindows[i],presses:new Map()};
 });
}
function startConflictQuestion(round,now){
 const question=round.conflictQuestions[round.conflictIndex];
 round.phase='lit';round.litAt=now;round.responseWindow=question.window;round.presses=question.presses;
}
function advanceConflict(round,now){
 if(round.phase==='prepare'&&now>=round.startsAt){startConflictQuestion(round,now);return true;}
 if(round.phase==='lit'&&now>=round.litAt+round.responseWindow){
  if(round.conflictIndex===round.conflictQuestions.length-1){round.phase='conflict_done';return true;}
  round.phase='conflict_wait';round.conflictNextAt=now+conflictGap;return true;
 }
 if(round.phase==='conflict_wait'&&now>=round.conflictNextAt){
  round.conflictIndex++;startConflictQuestion(round,now);return true;
 }
 return false;
}
function visibleConflict(round,player,now){
 const base={game:round.game,phase:round.phase,startsAt:round.startsAt,question:round.conflictIndex+1,count:round.conflictQuestions.length,endsAt:null,press:null};
 if(round.phase==='conflict_wait')return {...base,nextAt:round.conflictNextAt,press:round.presses.has(player)?{kind:'answer'}:null};
 if(round.phase!=='lit')return base;
 const question=round.conflictQuestions[round.conflictIndex],endsAt=round.litAt+question.window;
 return {...base,endsAt,answerStartsAt:round.litAt,press:question.presses.has(player)?{kind:'answer'}:null,
  ...(now<endsAt?{mode:question.mode,shape:question.shape,shapeColor:question.shapeColor,word:question.word,ink:question.ink,options:question.options,questionToken:question.token}: {})};
}
function registerConflictPress(round,player,now,choice,questionNumber){
 const q=round.conflictQuestions[round.conflictIndex];
 if(round.phase!=='lit'||questionNumber!==round.conflictIndex+1||q.presses.has(player)||
  now<round.litAt||now>=round.litAt+q.window||!Number.isInteger(choice)||choice<0||choice>=q.options.length)return null;
 const ms=now-round.litAt,kind=ms<conflictMinimumMs?'early':q.options[choice]===q.correct?'hit':'wrong';
 q.presses.set(player,{kind,ms,choice,points:kind==='hit'?19+Number(ms<=q.window/2):0});
 return {kind:'answer'};
}
function settleConflict(round,players){
 return new Map(players.map(id=>{
  const answers=round.conflictQuestions.map(q=>{
   const p=q.presses.get(id);
   return {kind:p?.kind??'miss',mode:q.mode,shape:q.shape,choice:p?.choice??null,selected:p?q.options[p.choice]:null,correct:q.correct,ms:p?.ms??null,points:p?.points??0};
  });
  const hits=answers.filter(a=>a.kind==='hit').length,points=answers.reduce((sum,a)=>sum+a.points,0);
  return [id,{kind:hits>=3?'hit':answers.every(a=>a.kind==='miss')?'miss':'wrong',hits,points,answers}];
 }));
}
function openRound(now,random,game='reflex',memoryDigits=memoryStartDigits){
 const startsAt=now+2000;
 const round={game,startsAt,flashAt:null,litAt:null,phase:'prepare',presses:new Map(),
  responseWindow:game==='reflex'?responseWindow:game==='timing'?timingWindow:choiceWindow};
 if(game===huntGame){round.huntQuestions=huntQuestions(random);round.huntIndex=0;
 }else if(game===changeGame){
  const board=generateChangeBoard(random);
  round.before=board.before;round.after=board.after;round.odd=board.odd;round.changeKind=board.kind;round.responseWindow=changeWindow;
  round.changeToken=Array.from({length:4},()=>random(0x100000000).toString(16).padStart(8,'0')).join('');
 }else if(game===conflictGame){
  round.conflictQuestions=conflictQuestions(random);round.conflictIndex=0;
 }else if(game===memoryGame){
  round.digits=memoryDigits;
  round.answer=memoryDigits>=7&&memoryDigits<=9?expertMemoryNumber(memoryDigits,random):generateMemoryNumber(memoryDigits,random);
  round.responseWindow=memoryAnswerMs;
 }else if(game==='color'){
  const palette=expertColors(random);
   round.odd=palette.odd;round.colors=palette.colors;round.colorImage=colorSprite(palette.colors);round.responseWindow=colorWindow;
 }else if(game==='length'){
  const values=[48+random(10)];
  for(let i=1;i<4;i++)values.push(values[i-1]+3+random(3));
  round.target=values[random(4)];
  round.lengths=shuffle(values,random);
  round.responseWindow=lengthWindow;
  round.odd=round.lengths.indexOf(round.target);
  round.targetImage=lengthSprite([round.target]);
  round.lengthImage=lengthSprite(round.lengths);
 }else if(game==='cups'){
  round.ballSlot=random(cupsCount);
  round.responseWindow=cupsAnswerWindow;
  const {swaps,position}=cupSwaps(round.ballSlot,random);
  round.swaps=swaps;
  round.odd=position;
 }else if(game==='timing')round.targetMs=3000+random(501)*10;
 else{
  const wait=1400+random(4101);
  round.flashAt=startsAt+wait;round.reflexSignal='idle';
  const slots=[];
  for(let at=350;at+reflexDecoyMs+450<=wait;at+=650)slots.push(at);
  round.reflexDecoys=shuffle(slots,random).slice(0,random(3)).sort((a,b)=>a-b).map(at=>({
   startsAt:startsAt+at,endsAt:startsAt+at+reflexDecoyMs,signal:random(2)?'amber':'red'
  }));
  round.reflexToken=Array.from({length:4},()=>random(0x100000000).toString(16).padStart(8,'0')).join('');
 }
 return round;
}

// Release only the already played prefix plus the imminent movement.
function cupsReleasedCount(round,now){
 let startsAt=round.mixStartsAt,count=0;
 for(const swap of round.swaps){
  if(startsAt>now+cupsLookahead)break;
  count++;startsAt+=swap.duration;
 }
 return count;
}
function advanceRound(round,now){
 if(round.game===huntGame)return advanceHunt(round,now);
 if(round.game===changeGame){
  if(round.phase==='prepare'&&now>=round.startsAt){round.phase='preview';round.previewStartsAt=now;round.previewEndsAt=now+changePreviewMs;return true;}
  if(round.phase==='preview'&&now>=round.previewEndsAt){round.phase='change_gap';round.gapStartsAt=now;round.gapEndsAt=now+changeGapMs;return true;}
  if(round.phase==='change_gap'&&now>=round.gapEndsAt){round.phase='lit';round.litAt=now;return true;}
  return false;
 }
 if(round.game===conflictGame)return advanceConflict(round,now);
 if(round.game===memoryGame&&round.phase==='prepare'&&now>=round.startsAt){
  round.phase='preview';
  round.previewStartsAt=now;
  round.previewEndsAt=now+memoryPreviewMs;
  return true;
 }
 if(round.phase==='prepare'&&now>=round.startsAt&&['length','cups','timing'].includes(round.game)){
  round.phase='preview';round.previewStartsAt=now;
  round.previewEndsAt=now+(round.game==='cups'?cupsPreview:round.game==='length'?lengthPreview:timingPreview);
  return true;
 }
 if(round.phase==='preview'&&now>=round.previewEndsAt&&round.game==='cups'){
  round.phase='mix';round.coverStartsAt=now;round.mixStartsAt=now+cupsCover;
  round.mixEndsAt=round.mixStartsAt+round.swaps.reduce((total,swap)=>total+swap.duration,0)+180;
  round.cupsReleased=cupsReleasedCount(round,now);round.cupsCovered=false;
  return true;
 }
 if(round.phase==='mix'&&now>=round.mixEndsAt){round.phase='lit';round.litAt=now;return true;}
 if(round.game==='cups'&&round.phase==='mix'){
  const released=cupsReleasedCount(round,now),covered=now>=round.mixStartsAt;
  if(released!==round.cupsReleased||covered!==round.cupsCovered){round.cupsReleased=released;round.cupsCovered=covered;return true;}
 }
 if(round.phase==='preview'&&now>=round.previewEndsAt){
  round.phase='lit';round.litAt=now;
  return true;
 }
 if(round.phase==='prepare'&&now>=round.startsAt){
  round.phase=round.game==='color'?'lit':'waiting';
  if(round.game==='color')round.litAt=now;
  return true;
 }
 if(round.game==='reflex'&&round.phase==='waiting'){
  if(now>=round.flashAt){round.phase='lit';round.litAt=now;return true;}
  const signal=round.reflexDecoys.find(s=>s.startsAt<=now&&now<s.endsAt)?.signal||'idle';
  if(signal!==round.reflexSignal){round.reflexSignal=signal;return true;}
 }
 return false;
}

function visiblePress(round,press){
 if(!press)return null;
 if(round.game===memoryGame)return {kind:'answer'};
 if(round.game==='reflex')return press;
 if(round.game==='timing')return {kind:'answer'};
 return {kind:'answer',choice:press.choice};
}
function visibleRound(round,player,now=round.startsAt){
 if(round.game===huntGame)return visibleHunt(round,player,now);
 if(round.game===changeGame){
  const base={game:round.game,phase:round.phase,startsAt:round.startsAt,endsAt:null,press:visiblePress(round,round.presses.get(player))};
  if(round.phase==='preview')return {...base,previewStartsAt:round.previewStartsAt,previewEndsAt:round.previewEndsAt,...(now<round.previewEndsAt?{objects:round.before}: {})};
  if(round.phase==='change_gap')return {...base,gapStartsAt:round.gapStartsAt,gapEndsAt:round.gapEndsAt};
  if(round.phase==='lit'){const endsAt=round.litAt+round.responseWindow;return {...base,answerStartsAt:round.litAt,endsAt,...(now<endsAt?{objects:round.after,changeToken:round.changeToken}: {})};}
  return base;
 }
 if(round.game===conflictGame)return visibleConflict(round,player,now);
 if(round.game===memoryGame)return {
  game:round.game,phase:round.phase,startsAt:round.startsAt,digits:round.digits,
  press:visiblePress(round,round.presses.get(player)),
  ...(round.phase==='preview'?{
   ...(now<round.previewEndsAt?{number:round.answer}:{}),previewStartsAt:round.previewStartsAt,previewEndsAt:round.previewEndsAt
  }:{}),
  ...(round.phase==='lit'?{answerStartsAt:round.litAt,endsAt:round.litAt+round.responseWindow,
   acceptUntil:round.litAt+round.responseWindow+memoryGraceMs,earliestAnswerAt:round.litAt+memoryMinimumMs(round.digits)}:{}),
  ...(round.phase==='prepare'?{endsAt:null}:{})
 };
 return {game:round.game,phase:round.phase,startsAt:round.startsAt,
  endsAt:round.litAt===null?null:round.litAt+round.responseWindow,
  press:visiblePress(round,round.presses.get(player)),
  ...(round.game==='reflex'&&round.phase==='waiting'?{signal:round.reflexSignal}:{}),
   ...(round.game==='reflex'&&round.phase==='lit'?{signal:'green',signalToken:round.reflexToken,answerStartsAt:round.litAt}:{}),
   ...(round.game==='color'&&round.phase==='lit'?{colorImage:round.colorImage,answerStartsAt:round.litAt}:{}),
  ...(round.game==='length'&&round.phase==='preview'?{...(now<round.previewEndsAt?{targetImage:round.targetImage}:{}),previewStartsAt:round.previewStartsAt,previewEndsAt:round.previewEndsAt}:{}),
  ...(round.game==='length'&&round.phase==='lit'?{lengthImage:round.lengthImage,answerStartsAt:round.litAt}:{}),
  ...(round.game==='cups'&&round.phase==='preview'?{...(now<round.previewEndsAt?{ballSlot:round.ballSlot}:{}),previewEndsAt:round.previewEndsAt}:{}),
  ...(round.game==='cups'&&round.phase==='mix'?{...(now<round.mixStartsAt?{ballSlot:round.ballSlot}:{}),swaps:round.swaps.slice(0,cupsReleasedCount(round,now)),coverStartsAt:round.coverStartsAt,mixStartsAt:round.mixStartsAt}:{}),
   ...(round.game==='cups'&&round.phase==='lit'?{answerStartsAt:round.litAt}:{}),
  ...(round.game==='timing'&&round.phase==='preview'?{...(now<round.previewEndsAt?{targetMs:round.targetMs}:{}),previewEndsAt:round.previewEndsAt}:{}),
   ...(round.game==='timing'&&round.phase==='lit'?{startedAt:round.litAt}:{})};
}

function registerMemoryPress(round,player,now,answer,onTooFast){
 if(round.phase!=='lit'||round.presses.has(player)||now>=round.litAt+round.responseWindow+memoryGraceMs||
    typeof answer!=='string'||answer.length!==round.digits||/[^0-9]/.test(answer))return null;
 const ms=now-round.litAt;
 if(ms<memoryMinimumMs(round.digits)){onTooFast?.();return null;}
 let matches=0;
 for(let i=0;i<round.digits;i++)if(answer[i]===round.answer[i])matches++;
 round.presses.set(player,{kind:matches===round.digits?'hit':'wrong',ms,matches,answer});
 return {kind:'answer'};
}

function registerPress(round,player,now,choice,reactionMs){
 if(round.game===huntGame)return registerHunt(round,player,now,choice,reactionMs);
 if(round.game===changeGame){
  if(round.phase!=='lit'||round.presses.has(player)||now<round.litAt||now>=round.litAt+round.responseWindow||!Number.isInteger(choice)||choice<0||choice>=changeBoardSize)return null;
  const ms=now-round.litAt;const press={kind:ms<changeMinimumMs?'early':choice===round.odd?'hit':'wrong',ms,choice};
  round.presses.set(player,press);return visiblePress(round,press);
 }
 if(round.game===conflictGame)return registerConflictPress(round,player,now,choice,reactionMs);
 if(round.game===memoryGame)return registerMemoryPress(round,player,now,choice,reactionMs);
 if(round.presses.has(player)||(round.phase!=='lit'&&(round.game!=='reflex'||round.phase!=='waiting')))return null;
 if(round.litAt!==null&&now>=round.litAt+round.responseWindow)return null;
 const optionCount=round.game==='length'?round.lengths.length:round.game==='cups'?cupsCount:round.game==='color'?colorCount:3;
 if(!['reflex','timing'].includes(round.game)&&(!Number.isInteger(choice)||choice<0||choice>=optionCount))return null;
 const ms=round.litAt===null?null:Math.max(0,now-round.litAt);
 let press;
 if(round.game==='reflex'){
  if(choice===null)press={kind:'early'};
  else{
   if(round.phase!=='lit'||typeof choice!=='string'||choice!==round.reflexToken||ms===null)return null;
   press=ms<reflexMinimumMs?{kind:'early'}:{kind:'hit',ms};
  }
 }else if((round.game==='color'&&ms<colorMinimumMs)||(round.game==='length'&&ms<lengthMinimumMs))press={kind:'early',ms,choice};
  else if(round.game==='timing'){
   if(choice!==undefined||reactionMs!==undefined||now<round.litAt)return null;
   const errorMs=Math.abs(ms-round.targetMs);
   press={kind:errorMs<2000?'hit':'wrong',ms,errorMs};
  }
 else press={kind:choice===round.odd?'hit':'wrong',ms,choice};
 round.presses.set(player,press);
 return visiblePress(round,press);
}
// Reflex score: 80 performance points and 20 points for proximity to the fastest valid response.
function reflexGrade(ms){
 return ms<=250?'S':ms<=350?'A':ms<=500?'B':ms<=750?'C':'D';
}
function reflexScore(ms,best){
 const base=Math.round(80-60*Math.max(0,Math.min(1,(ms-200)/(responseWindow-200))));
 const bonus=Math.round(20*Math.max(0,1-(ms-best)/500));
 return {base,bonus,grade:reflexGrade(ms),points:base+bonus};
}
// Absolute accuracy; interpolate continuously between the approved score anchors.
 const timingAnchors=[[50,100],[100,95],[250,80],[500,60],[1000,30],[2000,0]];
 function timingScore(errorMs){
  const grade=errorMs<=50?'S':errorMs<=100?'A':errorMs<=250?'B':errorMs<=500?'C':errorMs<2000?'D':'F';
  if(errorMs<=50)return {grade,points:100};
  if(errorMs>=2000)return {grade,points:0};
  for(let i=1;i<timingAnchors.length;i++){
   const [end,low]=timingAnchors[i],[start,high]=timingAnchors[i-1];
   if(errorMs<=end)return {grade,points:Math.max(1,Math.round(high+(low-high)*(errorMs-start)/(end-start)))};
  }
 }
 function settleRound(round,players){
 if(round.game===huntGame)return settleHunt(round,players);
 if(round.game===conflictGame)return settleConflict(round,players);
 if(round.game==='reflex'){
  const valid=players.map(id=>round.presses.get(id)).filter(press=>press?.kind==='hit');
  const best=valid.length?Math.min(...valid.map(press=>press.ms)):null;
  return new Map(players.map(id=>{
   const press=round.presses.get(id);
   if(!press)return [id,{kind:'miss',points:0}];
   if(press.kind!=='hit')return [id,{...press,points:0}];
   return [id,{...press,...reflexScore(press.ms,best)}];
  }));
 }
 if(round.game===memoryGame)return new Map(players.map(id=>{
  const press=round.presses.get(id);
  if(!press)return [id,{kind:'miss',points:0}];
  const accuracy=Math.floor(95*press.matches/round.digits);
  const earliest=memoryMinimumMs(round.digits);
  const speed=Math.max(0,Math.min(1,(round.responseWindow-press.ms)/Math.max(1,round.responseWindow-earliest)));
  const bonus=press.kind==='hit'?Math.round(5*speed):0;
  return [id,{kind:press.kind,ms:press.ms,matches:press.matches,points:Math.min(100,accuracy+bonus)}];
 }));
 if(['cups','color','length',changeGame].includes(round.game))return new Map(players.map(id=>{
  const press=round.presses.get(id);
  if(!press)return [id,{kind:'miss',points:0}];
  const speed=Math.max(0,Math.min(1,1-press.ms/round.responseWindow));
  return [id,{...press,points:press.kind==='hit'?95+Math.round(5*speed):0}];
 }));
 if(round.game==='timing')return new Map(players.map(id=>{
  const press=round.presses.get(id);
  if(!press)return [id,{kind:'miss',points:0}];
  return [id,{...press,...timingScore(press.errorMs)}];
 }));
 const metric=press=>press.ms;
 const ranked=players.map(id=>round.presses.get(id)).filter(press=>press?.kind==='hit').map(metric).sort((a,b)=>a-b);
 return new Map(players.map(id=>{
  const press=round.presses.get(id);
  if(!press)return [id,{kind:'miss',points:0}];
  return [id,{...press,points:press.kind==='hit'?100-12*ranked.indexOf(metric(press)):0}];
 }));
}
module.exports={huntGame,changeGame,changeCount,conflictGame,memoryGame,memoryStartDigits,matchRoundCount,memoryGraceMs,generateMemoryNumber,gameOptions,gameModes,buildPlaylist,openRound,advanceRound,visibleRound,registerPress,settleRound,responseWindow};
