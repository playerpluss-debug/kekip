'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartyPose661=api;})(globalThis,()=>{
function bounds(im) {
  const {width: w, height: h} = im;
  const {data} = im.getContext('2d').getImageData(0, 0, w, h);
  const stride = w * 4;
  let l = w, r = -1, t = 0, b = h - 1;

  // Once a row has set the horizontal limits, interior pixels cannot extend them.
  function scanEdges(y) {
    const row = y * stride + 3;
    for (let x = 0; x < l; x++) {
      if (data[row + x * 4] > 30) {
        l = x;
        break;
      }
    }
    for (let x = w - 1; x > r && x >= l; x--) {
      if (data[row + x * 4] > 30) {
        r = x;
        break;
      }
    }
  }

  while (t < h) {
    scanEdges(t);
    if (r >= 0) break;
    t++;
  }
  if (t === h) return null;

  // Find the last occupied row even if it lies entirely inside the known horizontal limits.
  while (b > t) {
    const end = (b + 1) * stride;
    let alpha = b * stride + 3;
    while (alpha < end && data[alpha] <= 30) alpha += 4;
    if (alpha < end) break;
    b--;
  }
  for (let y = t + 1; y <= b && (l > 0 || r < w - 1); y++) scanEdges(y);
  return {l, r, t, b};
}
function seated(b,scale=1,compression=.55,anchorX=null){if(!b||!Number.isFinite(scale)||scale<=0||!Number.isFinite(compression)||compression<=0||compression>1||b.b<=b.t||b.r<b.l)return null;const h=b.b-b.t+1,w=b.r-b.l+1,top=Math.max(1,Math.min(h-1,Math.round(h*.70))),bottom=h-top;return {w,h,top,bottom,x:Number.isFinite(anchorX)?(b.l-anchorX)*scale:-w*scale/2,topY:-(top+bottom*compression)*scale,lowerY:-bottom*compression*scale,scale,compression};}
function draw(ctx,im,b,x,y,scale,compression=.55){const p=seated(b,scale,compression,im.width/2);if(!p)return false;ctx.drawImage(im,b.l,b.t,p.w,p.top,x+p.x,y+p.topY,p.w*scale,p.top*scale);ctx.drawImage(im,b.l,b.t+p.top,p.w,p.bottom,x+p.x,y+p.lowerY,p.w*scale,p.bottom*scale*compression);return true;}
// Blend the existing seated approximation from the standing sprite anchor.
function transition(p,dt,reduced=false){const target=p.state.holding==='bench'?1:0;const step=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt)):0;if(reduced||!Number.isFinite(p.seatProgress))p.seatProgress=target;else{const d=step/.24;p.seatProgress=target?Math.min(1,p.seatProgress+d):Math.max(0,p.seatProgress-d);}return p.seatProgress;}
function drawTransition(ctx,im,b,x,y,scale,progress){if(!Number.isFinite(progress)||progress<=0)return false;const t=Math.min(1,progress),mix=t*t*(3-2*t),p=seated(b,scale,1-.45*mix,im.width/2);if(!p)return false;const shift=(b.b+1-460)*scale*(1-mix);ctx.drawImage(im,b.l,b.t,p.w,p.top,x+p.x,y+p.topY+shift,p.w*scale,p.top*scale);ctx.drawImage(im,b.l,b.t+p.top,p.w,p.bottom,x+p.x,y+p.lowerY+shift,p.w*scale,p.bottom*scale*p.compression);return true;}
// Arena-only pose deformation; preserve all composited cosmetic layers.
function ease704(t){t=Math.max(0,Math.min(1,Number.isFinite(t)?t:0));return t*t*(3-2*t);}
function approach704(value,target,dt,duration,reduced=false){if(reduced)return target;const v=Number.isFinite(value)?value:0,step=Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0))/duration;return target>v?Math.min(target,v+step):Math.max(target,v-step);}
function furnitureFrame704(p,dt,reduced=false){const holding=p.state.holding,seat=holding==='bench',console=holding==='console';if(!p.furniture704)p.furniture704={seat:seat?1:0,console:console?1:0};const f=p.furniture704;f.seat=approach704(f.seat,seat?1:0,dt,seat?.36:.28,reduced);f.console=approach704(f.console,console?1:0,dt,.28,reduced);const s=ease704(f.seat),c=ease704(f.console),age=Number.isFinite(p.state.age)?p.state.age:0;return {seat:f.seat,console:f.console,seatEase:s,consoleEase:c,lowerCompression:1-.42*s,seatOffset:-5*s,lean:c*.045,work:reduced?0:c*Math.sin(age*Math.PI*2/1.6)*.009};}
function drawArena704(ctx,im,b,frame,scale=.42){if(!frame||!Number.isFinite(scale)||scale<=0)return false;if(frame.seatEase>0&&b){const p=seated(b,scale,frame.lowerCompression,im.width/2);if(!p)return false;const shift=(b.b+1-460)*scale*(1-frame.seatEase)+frame.seatOffset;ctx.drawImage(im,b.l,b.t,p.w,p.top,p.x,p.topY+shift,p.w*scale,p.top*scale);ctx.drawImage(im,b.l,b.t+p.top,p.w,p.bottom,p.x,p.lowerY+shift,p.w*scale,p.bottom*scale*p.compression);return true;}if(frame.consoleEase>0){const h=540*scale,w=640*scale,stretch=1-frame.lean+frame.work;ctx.drawImage(im,-w/2,-460*scale*stretch,w,h*stretch);return true;}return false;}
// Quiz studio: keep the full composited avatar, including cosmetics.
function quizSeat714(id){return id==='bench'||id==='quiz_seat_a'||id==='quiz_seat_b';}
function quizConsole714(id){return id==='console'||id==='quiz_lectern_a'||id==='quiz_lectern_b';}
function quizFrame714(p,dt,reduced=false){const id=p.state.holding,seat=quizSeat714(id),console=quizConsole714(id);if(!p.quiz714)p.quiz714={seat:seat?1:0,console:console?1:0};const f=p.quiz714;f.seat=approach704(f.seat,seat?1:0,dt,seat?.36:.28,reduced);f.console=approach704(f.console,console?1:0,dt,.30,reduced);const s=ease704(f.seat),c=ease704(f.console),age=Number.isFinite(p.state.age)?p.state.age:0;return {seat:f.seat,console:f.console,seatEase:s,consoleEase:c,lowerCompression:1-.42*s,seatOffset:-5*s,lean:c*.035,work:reduced?0:c*Math.sin(age*Math.PI*2/1.8)*.007};}
// Neon Live uses the composited sprite; no separate clothing or limb geometry.
function neonSeat724(id){return ['bench','mic_seat_a','mic_seat_b'].includes(id);}
function neonFrame724(p,dt,reduced=false){const id=p.state.holding,seat=neonSeat724(id),mic=id==='mic_stage'||id==='mic_backstage',dj=id==='console',dance=p.state.effect?.kind==='dance';if(!p.neon724)p.neon724={seat:seat?1:0,mic:mic?1:0,dj:dj?1:0,dance:0};const f=p.neon724;for(const [key,target,time] of [['seat',seat,.32],['mic',mic,.25],['dj',dj,.25],['dance',dance,.18]])f[key]=approach704(f[key],Number(target),dt,time,reduced);const s=ease704(f.seat),m=ease704(f.mic),d=ease704(f.dj),a=ease704(f.dance),age=p.animation?.age??p.state.age??0,t=Number.isFinite(age)?age*Math.PI*2:0;return {seat:f.seat,seatEase:s,lowerCompression:1-.42*s,seatOffset:-5*s,mic:m,dj:d,dance:a,lean:d*.032,work:reduced?0:d*Math.sin(t*1.25)*.018,bob:reduced?0:(m*1.8+d*1.4+a*5)*Math.abs(Math.sin(t*1.6)),sway:reduced?0:(m*1.5+d*2+a*5)*Math.sin(t*.8),turn:reduced?0:(m*.012+d*.015+a*.045)*Math.sin(t*.8)};}
function drawNeon724(ctx,im,b,f,scale=.42){if(!f)return false;if(f.seatEase>0&&b)return drawArena704(ctx,im,b,f,scale);if(!(f.mic||f.dj||f.dance))return false;const w=640*scale,h=540*scale,k=1-f.lean+f.work;ctx.save();ctx.translate(f.sway,-f.bob);ctx.rotate(f.turn);ctx.drawImage(im,-w/2,-460*scale*k,w,h*k);ctx.restore();return true;}
function courtSeat734(id){return ['bench','court_seat_a','court_seat_b'].includes(id);}
function courtFrame734(p,dt,reduced=false){const id=p.state.holding,seat=courtSeat734(id),judge=id==='console',speech=['court_prosecutor','court_defense','court_witness'].includes(id),archive=id==='court_archive',objection=p.state.effect?.kind==='objection';if(!p.court734)p.court734={seat:0,judge:0,speech:0,archive:0,objection:0};const f=p.court734;for(const [k,on,d] of [['seat',seat,.32],['judge',judge,.24],['speech',speech,.24],['archive',archive,.28],['objection',objection,.16]])f[k]=approach704(f[k],Number(on),dt,d,reduced);const s=ease704(f.seat),j=ease704(f.judge),v=ease704(f.speech),a=ease704(f.archive),o=ease704(f.objection),age=p.animation?.age??p.state.age??0,t=Number.isFinite(age)?age:0,beat=reduced?0:Math.pow(Math.max(0,Math.sin(t*Math.PI*2/2.8)),8);return {seat:f.seat,seatEase:s,lowerCompression:1-.42*s,seatOffset:-5*s,judge:j,speech:v,archive:a,objection:o,lean:j*.018+v*.025+a*.055,work:reduced?0:-j*beat*.025+v*Math.sin(t*5)*.008+a*Math.sin(t*3)*.006,bob:reduced?0:v*Math.sin(t*4)*1.6+o*Math.abs(Math.sin(t*7))*4,sway:reduced?0:v*Math.sin(t*2)*1.8,turn:reduced?0:v*Math.sin(t*2)*.012+o*Math.sin(t*6)*.025,strike:j*beat};}
function drawCourt734(ctx,im,b,f,scale=.42){if(!f)return false;if(f.seatEase>0&&b)return drawArena704(ctx,im,b,f,scale);if(!(f.judge||f.speech||f.archive||f.objection))return false;const w=640*scale,h=540*scale,k=1-f.lean+f.work;ctx.save();ctx.translate(f.sway,-f.bob);ctx.rotate(f.turn);ctx.drawImage(im,-w/2,-460*scale*k,w,h*k);ctx.restore();return true;}
function courtGavel734(g,x,y,strike,reduced=false){if(reduced||!Number.isFinite(strike)||strike<=.03)return false;g.save();g.translate(x+104,y-116);g.globalAlpha=Math.min(1,strike);g.strokeStyle='#f5d8a3';g.lineWidth=2;for(let i=0;i<3;i++){const a=-Math.PI*.85+i*.37;g.beginPath();g.moveTo(Math.cos(a)*9,Math.sin(a)*9);g.lineTo(Math.cos(a)*(14+strike*12),Math.sin(a)*(14+strike*12));g.stroke();}g.restore();return true;}
function auctionSeat744(id){return ['bench','auction_seat_a','auction_seat_b','auction_seat_c','auction_seat_d'].includes(id);}
function auctionFrame744(p,dt,reduced=false){const id=p.state.holding,seat=auctionSeat744(id),host=id==='console',inspect=['auction_art','auction_vault'].includes(id),appraise=id==='auction_appraisal',paddle=p.state.effect?.kind==='paddle';if(!p.auction744)p.auction744={seat:0,host:0,inspect:0,appraise:0,paddle:0};const f=p.auction744;for(const [k,on,d] of [['seat',seat,.32],['host',host,.24],['inspect',inspect,.30],['appraise',appraise,.30],['paddle',paddle,.18]])f[k]=approach704(f[k],Number(on),dt,d,reduced);const s=ease704(f.seat),h=ease704(f.host),v=ease704(f.inspect),a=ease704(f.appraise),b=ease704(f.paddle),age=p.animation?.age??p.state.age??0,t=Number.isFinite(age)?age:0,beat=reduced?0:Math.pow(Math.max(0,Math.sin(t*Math.PI*2/3.2)),9);return {seat:f.seat,seatEase:s,lowerCompression:1-.42*s,seatOffset:-5*s,host:h,inspect:v,appraise:a,paddle:b,lean:h*.015+v*.045+a*.055,work:reduced?0:-h*beat*.02+a*Math.sin(t*4)*.01,bob:reduced?0:b*2*Math.sin(t*5),sway:reduced?0:v*1.8*Math.sin(t*2),turn:reduced?0:v*.018*Math.sin(t*2)+a*.012*Math.sin(t*3),strike:h*beat};}
function drawAuction744(ctx,im,b,f,scale=.42){if(!f)return false;if(f.seatEase>0&&b)return drawArena704(ctx,im,b,f,scale);if(!(f.host||f.inspect||f.appraise||f.paddle))return false;const w=640*scale,h=540*scale,k=1-f.lean+f.work;ctx.save();ctx.translate(f.sway,-f.bob);ctx.rotate(f.turn);ctx.drawImage(im,-w/2,-460*scale*k,w,h*k);ctx.restore();return true;}
function auctionPaddle744(g,f){if(!f||f.paddle<=.01)return false;g.save();g.globalAlpha=Math.min(1,f.paddle);g.translate(54,-84-56*f.paddle);g.rotate(.12);g.strokeStyle='#c9a66b';g.lineWidth=6;g.beginPath();g.moveTo(0,0);g.lineTo(0,22);g.stroke();g.fillStyle='#453052';g.strokeStyle='#e7c787';g.lineWidth=2;g.beginPath();g.roundRect(-19,-34,38,36,7);g.fill();g.stroke();g.fillStyle='#f4dca5';g.font='bold 21px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('◆',0,-16);g.restore();return true;}
function auctionGavel744(g,strike,reduced=false){if(reduced||!Number.isFinite(strike)||strike<=.03)return false;g.save();g.translate(49,-115);g.globalAlpha=Math.min(1,strike);g.strokeStyle='#f6d494';g.lineWidth=2;for(let i=0;i<3;i++){const a=-Math.PI*.85+i*.37;g.beginPath();g.moveTo(Math.cos(a)*8,Math.sin(a)*8);g.lineTo(Math.cos(a)*(14+strike*10),Math.sin(a)*(14+strike*10));g.stroke();}g.restore();return true;}
return Object.freeze({bounds,seated,draw,transition,drawTransition,ease704,furnitureFrame704,drawArena704,quizSeat714,quizConsole714,quizFrame714,neonSeat724,neonFrame724,drawNeon724,courtSeat734,courtFrame734,drawCourt734,courtGavel734,auctionSeat744,auctionFrame744,drawAuction744,auctionPaddle744,auctionGavel744});
});
