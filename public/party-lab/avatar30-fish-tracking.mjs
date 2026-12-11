// Shared deterministic tracking simulation. No renderer or browser dependencies.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const TRACKING_HZ=120;
export const TRACKING_MAX_TICKS=45*TRACKING_HZ;
export function trackingRandom(seed){let x=seed>>>0||0x9e3779b9;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
// Tracking challenge: zone size, fish speed, direction interval, gain, loss.
export const FISH_CHALLENGE=Object.freeze([
 [.38,.24,1.40,.25,.11],[.33,.31,1.20,.22,.13],[.29,.40,1.00,.20,.15],
 [.25,.49,.80,.18,.16],[.23,.58,.70,.17,.17],[.20,.66,.60,.16,.18]
].map(([width,speed,turn,gain,loss])=>Object.freeze({width,speed,turn,gain,loss})));
// Fictional species-specific motion patterns: target range, tempo, speed and rhythm.
export const FISH_BEHAVIORS=Object.freeze(Object.fromEntries([
 ['tetra','zigzag',.16,.84,.88,.92],['goldfish','glide',.17,.83,1.20,.94],
 ['betta','dart',.12,.88,.95,1.04],['armoredcatfish','bottom',.06,.65,1.16,.94],
 ['koi','sweep',.10,.90,1.18,.98],['bluegoldfish','feint',.08,.92,.90,1.02],
 ['clownfish','bob',.20,.88,.94,.96],['bluetang','sweep',.10,.90,1.06,1.02],
 ['redsnapper','surge',.10,.90,1.12,1.03],['lionfish','hover',.12,.86,1.14,.94],
 ['tuna','dart',.08,.92,.94,1.04],['anglerfish','lurk',.05,.80,1.05,1.02]
].map(([id,pattern,low,high,tempo,speedScale])=>[id,Object.freeze({pattern,low,high,tempo,speedScale})])));
export function createFishTracking(candidate,{random=Math.random}={}){
 const rand=()=>clamp(random(),0,1),difficulty=clamp(candidate.difficulty||1,1,6),config=FISH_CHALLENGE[difficulty-1];
 const zoneBonus=Number.isFinite(candidate.zoneBonus)?clamp(candidate.zoneBonus,0,.065):0;
 let game={...config,width:config.width+zoneBonus,difficulty,behavior:FISH_BEHAVIORS[candidate.id]??FISH_BEHAVIORS.tetra,fish:.5,center:.5,velocity:0,fishVelocity:0,target:.78,untilTurn:1.05,progress:.32,elapsed:0,turnIndex:0,pace:1};
 let held=false,result=null,tick=0,carry=0;
 function finish(success){result=success?'success':'escaped';held=false;}
 function step(h){const g=game;g.elapsed+=h;g.untilTurn-=h;if(g.untilTurn<=0){const b=g.behavior,span=b.high-b.low,i=++g.turnIndex,u=rand(),v=rand(),opposite=g.fish<(b.low+b.high)/2?b.high:b.low;let next=b.low+span*u,tempo=1,pace=1;
   switch(b.pattern){
    case 'zigzag':next=opposite;tempo=.85;break;
    case 'glide':next=opposite;tempo=1.15;pace=.90;break;
    case 'dart':next=opposite;tempo=i%3===0?.72:1.12;pace=i%3===0?1.08:.93;break;
    case 'bottom':next=i%3===0?b.high:b.low+span*u*.55;tempo=1.15;break;
    case 'sweep':next=i%2?b.high:b.low;tempo=1.12;break;
    case 'feint':next=i%4===0?g.fish+(opposite-g.fish)*.45:opposite;tempo=i%4===0?.62:1.15;break;
    case 'bob':next=i%3===0?b.low:b.high-span*u*.38;break;
    case 'surge':next=opposite;tempo=i%3===0?1.35:.95;pace=i%3===0?1.06:.94;break;
    case 'hover':next=i%3===0?g.fish+(opposite-g.fish)*.55:opposite;tempo=1.2;pace=.88;break;
    case 'lurk':next=i%3===0?b.high:b.low+span*u*.5;tempo=i%3===0?.88:1.15;break;
   }
   if(Math.abs(next-g.fish)<.22)next=opposite;g.target=clamp(next,b.low,b.high);g.pace=pace;g.untilTurn=g.turn*b.tempo*tempo*(.9+v*.55);}
  const speed=g.speed*g.behavior.speedScale*g.pace,desired=clamp((g.target-g.fish)*4,-speed,speed);g.fishVelocity+=(desired-g.fishVelocity)*Math.min(1,h*9);g.fish=clamp(g.fish+g.fishVelocity*h,.03,.97);
  // Damped, speed-limited input: no accumulated acceleration or long reverse drift.
  const level=(g.difficulty-1)/5,up=.46+.26*level,down=.34+.30*level,targetVelocity=held?up:-down;
  g.velocity+=(targetVelocity-g.velocity)*(1-Math.exp(-h*10));const half=g.width/2;g.center=clamp(g.center+g.velocity*h,half,1-half);if((g.center<=half&&g.velocity<0)||(g.center>=1-half&&g.velocity>0))g.velocity=0;
  const inside=Math.abs(g.fish-g.center)<=half;if(g.elapsed>.65)g.progress=clamp(g.progress+(inside?g.gain:-g.loss)*h,0,1);if(g.progress>=1)finish(true);else if(g.progress<=0||g.elapsed>=45)finish(false);
 }
 function advanceTicks(count){if(!Number.isSafeInteger(count)||count<0||count>TRACKING_MAX_TICKS)throw Error('Invalid tick count');for(let i=0;i<count&&!result;i++){tick++;step(1/TRACKING_HZ);if(tick>=TRACKING_MAX_TICKS&&!result)finish(false);}return snapshot();}
 function update(dt){if(!Number.isFinite(dt)||dt<0)throw Error('Invalid tracking delta');carry+=Math.min(dt,.1)*TRACKING_HZ;const n=Math.floor(carry+1e-8);carry=Math.max(0,carry-n);return advanceTicks(n);}
 function snapshot(){const g=game;return Object.freeze({tick,result,width:g.width,fish:g.fish,center:g.center,progress:g.progress,difficulty:g.difficulty,inside:Math.abs(g.fish-g.center)<=g.width/2,held});}
 return Object.freeze({advanceTicks,update,snapshot,setHeld(value){held=!result&&!!value;return held;}});
}
