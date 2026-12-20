// Living World • city-only Canvas pass. No ownership of simulation or account state.
(function(root){
 'use strict';
 if(typeof location==='undefined'||new URLSearchParams(location.search).get('living')==='0')return;
 const tau=2*Math.PI, {sin,cos}=Math;
 const cache=new Map();
 // Fixed sprite keys only. No per-coordinate or per-frame textures.
 function stamp(key,w,h,paint){
  if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');ctx.translate(w/2,h/2);paint(ctx);
  cache.set(key,c);return c;
 }
 function draw(c,x,y,w,h){
  g.drawImage(c,x-w/2,y-h/2,w,h);
 }
 function oval(ctx,x,y,w,h,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fill();
 }
 function glow(x,y,w,h,color,a){
  if(a<=.002)return;
  const tex=stamp(color,128,128,c=>{
   const r=c.createRadialGradient(0,0,0,0,0,64);
   r.addColorStop(0,color);r.addColorStop(.42,color+'70');r.addColorStop(1,color+'00');
   c.fillStyle=r;c.fillRect(-64,-64,128,128);
  });
  const alpha=g.globalAlpha;g.globalAlpha=alpha*Math.min(1,a);draw(tex,x,y,w,h);g.globalAlpha=alpha;
 }
 // Compass rose in brass and enamel. Bake in plan view and project onto paving.
 function compass(c){
  const brass='#e4b477';
  for(const [r,color] of [[208,'#201733'],[204,brass],[201,'#473656'],[192,'#967595'],[188,'#352948'],[160,brass],[157,'#504067'],[145,'#2d2442']])oval(c,0,0,r,r,color);
  function facet(points,color){
   c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill();
  }
  for(let i=0;i<48;i++){
   if(i%6===0)facet([[0,-187],[9,-174],[0,-162],[-9,-174]],'#ffdb94');
   else oval(c,0,-174,2.5,2.5,'#c09c88');
   c.rotate(tau/48);
  }
  for(let i=0;i<8;i++){
   const r=i%2?103:151;
   facet([[0,-r],[27,-28],[0,0]],i%2?'#b595db':'#ffdd98');
   facet([[0,-r],[-27,-28],[0,0]],i%2?'#78659e':'#ad7554');
   c.rotate(tau/16);
   c.strokeStyle='#b58daa';c.lineWidth=3;c.beginPath();c.moveTo(0,-58);
   c.bezierCurveTo(-49,-112,0,-129,0,-129);c.bezierCurveTo(0,-129,49,-112,0,-58);c.stroke();
   c.rotate(tau/16);
  }
  for(const [r,color] of [[40,brass],[35,'#372548'],[25,'#9670d1'],[17,'#d4b6ff']])oval(c,0,0,r,r,color);
 }
 function meadow(c,seed){
  let n=seed+37;
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<22;i++){
   const x=(rand()-.5)*91,y=(rand()-.5)*(41-Math.abs(x)*.81)+6;
   oval(c,x,y,6,1.6,'#24193642');
   for(let j=-1;j<=1;j++){
    const h=3+rand()*6;
    c.fillStyle=['#4c5463','#689383','#b2bc88'][j+1];c.beginPath();c.moveTo(x-1,y);
    c.quadraticCurveTo(x+j*2,y-h*.82,x+j*5,y-h);c.lineTo(x+1,y);c.fill();
    if(rand()>.8)oval(c,x+j*5,y-h,1.4,2,rand()>.5?'#ffd897':'#e2c1ff');
   }
  }
 }
 // One plan-space tile, projected once at 2x. The same strip follows either
 // edge of a street and ends where the adjacent tile is also walkable paving.
 const stoneCells=new WeakMap();
 function streetKey(x,y,surface){
  const side=(u,v)=>surface(u,v)==='paving'?0:1;
  const edges=side(x,y-1)|side(x+1,y)<<1|side(x,y+1)<<2|side(x-1,y)<<3;
  const variant=((x*31+y*13+x*y*5)^((x*7+y*37)>>>2))&7;
  return {edges,variant};
 }
 function plan(c){
  c.transform(2,1,-2,1,0,-48);
 }
 function slabs(c,v){
  plan(c);
  const stone=['#75617d','#735b72','#796781','#836e83','#6b607b','#756482','#71647d','#806c87'];
  let seed=123+v*419;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.fillStyle='#473c56';c.fillRect(0,0,48,48);
  for(let row=0;row<4;row++){
   const y=row*12;
   for(let x=row%2?-12:0;x<48;x+=24){
    const a=Math.max(0,x),b=Math.min(48,x+24);
    c.fillStyle=stone[Math.floor(rand()*8)];
    c.beginPath();c.roundRect(a+.4,y+.42,b-a-.78,11.2,1.25);c.fill();
    c.fillStyle='#f6cab04a';c.fillRect(a+1,y+.65,b-a-2,.83);
    c.fillStyle='#241b3948';c.fillRect(a+1,y+10.7,b-a-2,.84);
    for(let k=0;k<20;k++){
     c.fillStyle=k%2?'#fff2d31f':'#24172b22';
     c.fillRect(a+1+rand()*(b-a-3),y+1+rand()*9,rand()*2,.65);
    }
   }
  }
 }
 function fillet(c,edges){
  plan(c);c.translate(24,24);
  for(let i=0;i<4;i++){
   if(edges&(1<<i)){
    c.fillStyle='#35283e';c.fillRect(-24,-24,48,9);
    c.fillStyle='#493454';c.fillRect(-24,-22,48,5);
    c.fillStyle='#cf955e';c.fillRect(-24,-23.5,48,1.2);c.fillRect(-24,-17.3,48,.9);
    c.fillStyle='#ffe1aa';c.fillRect(-24,-23.5,48,.38);
    path(c,'M-5 -20L0 -23 5 -20 0 -17Z','#d6a778');
    path(c,'M-2 -20L0 -21.5 2 -20 0 -18.5Z','#694e83');
    for(const x of [-16,16])oval(c,x,-20,.88,.88,'#deba8c');
   }
   c.rotate(Math.PI/2);
  }
 }
 function avenue(x,y,q,profile,w){
  if(W.sceneId!=='city'||profile.id!=='paving'||profile.garden||profile.coast||profile.plaza)return;
  let cell=stoneCells.get(profile);
  if(!cell){
   cell=streetKey(x,y,W.surface);
   stoneCells.set(profile,cell);
  }
  const {edges,variant}=cell;
  const alpha=g.globalAlpha,z=zoom;
  g.globalAlpha=alpha*(.65-.25*w.wet)*(1-.92*w.cover);
  draw(stamp('slab'+variant,196,100,c=>slabs(c,variant)),q[0],q[1]+24*z,98*z,50*z);
  if(edges){
   g.globalAlpha=alpha*.91*(1-.89*w.cover);
   draw(stamp('fillet'+edges,196,100,c=>fillet(c,edges)),q[0],q[1]+24*z,98*z,50*z);
  }
  g.globalAlpha=alpha;
 }
 // Broken, scalloped edges keep the flowering ground cover off the paving.
 function carpet(c,v){
  const tint=['#586f70','#6c937d','#687a86','#99799e'][v];
  const gradient=c.createRadialGradient(0,0,2,0,0,82);
  gradient.addColorStop(0,tint+'ce');gradient.addColorStop(.62,tint+'88');gradient.addColorStop(1,tint+'00');
  c.fillStyle=gradient;c.fillRect(-84,-84,168,168);
  for(let i=0;i<190;i++){
   const r=78*Math.sqrt(i/190),a=i*2.4+v;
   const x=r*cos(a),y=r*sin(a);
   oval(c,x,y,12-r*.1,9-r*.085,i%3?tint+'50':'#38264342');
   if(i%4===0){
    oval(c,x-2,y,3,1.55,'#cbc88099');oval(c,x+1,y-2,2,2.6,'#92b494ad');
    if(i%12===0)oval(c,x+1,y,1.65,1.7,v%2?'#ffdf9e':'#f9c8e9');
   }
  }
 }
 function emblem(c,kind){
  const [enamel,mark]={
   shop:['#683f65','M-21 -11 H21 L26 21 H-26Z M-11 -9 V-15 A11 11 0 0 1 11 -15 V-9 M-6 4 L0 -2 6 4 0 10Z'],
   games:['#49316f','M-24 -12 Q-18 -21 -10 -16 L10 -16 Q23 -22 26 -4 L30 12 Q29 25 16 13 L11 8 H-11 L-18 15 Q-33 24 -28 4Z M-19 -4H-7 M-13 -10V2 M12 -2H13 M18 -8H19'],
   cafe:['#27575b','M-23 -7H16V3Q16 18 -3 18Q-23 18 -23 3Z M17 -5 Q35 -4 16 9 M-25 22H21 M-9 -13Q-16 -19 -8 -24 M3 -13Q-4 -19 4 -24'],
   pond:['#305969','M-25 0 Q-10 -22 14 -3 L27 -14 V14 L14 3 Q-10 22 -25 0Z M-14 -2H-13 M-6 -11 Q1 0 -6 11']
  }[kind];
  c.scale(2,2);
  for(const [r,color] of [[49,'#3a2947'],[47,'#b6835c'],[45,enamel],[36,'#edbd83'],[34,enamel]])oval(c,0,0,r,r,color);
  for(let i=0;i<16;i++){
   path(c,'M0 -44L3 -40 0 -37 -3 -40Z',i%2?'#c0977d':'#ffe1a1');
   c.rotate(tau/16);
  }
  c.lineJoin='round';c.lineCap='round';path(c,mark,null,'#ffda98',3.6);
 }
 function landmarks(w,s){
  const alpha=g.globalAlpha;
  for(const [x,y,id] of [[8,13.5,'shop'],[26,13.5,'games'],[16.5,27,'cafe'],[16.5,31,'pond']]){
   const [u,v]=P(x,y);
   if(u<-75*zoom||u>width+75*zoom||v<-45*zoom||v>height+45*zoom)continue;
   g.globalAlpha=alpha*(1-.78*w.cover)*(.91-.12*w.wet);
   draw(stamp('seal'+id,204,204,c=>emblem(c,id)),u,v,117*zoom,58.5*zoom);
   glow(u,v,152*zoom,76*zoom,'#ffba62',s.lamps*.21);
  }
  g.globalAlpha=alpha;
 }
 const meadowCells=new WeakMap();
 function ground(x,y,q,profile,level){
  if(W.sceneId!=='city'||!level||profile.id!=='grass'||profile.garden||profile.plaza||profile.coast)return;
  const k=(x*317+y*113+x*y*43)>>>0;
  const patch=sin(x*.88+y*.35)+cos(y*.91-x*.33);
  if(patch<-.1&&k%11>level)return;
  if(!meadowCells.has(profile))meadowCells.set(profile,W.free(x+.5,y+.5));
  if(!meadowCells.get(profile))return;
  const v=(k>>3)&3,scale=zoom*(.65+v*.08);
  if(patch>=-.1){
   const alpha=g.globalAlpha;
   g.globalAlpha=alpha*(.45+.19*patch);
   draw(stamp('turf'+v,168,168,c=>carpet(c,v)),q[0]+sin(k)*12*zoom,q[1]+(24+cos(k)*6)*zoom,137*zoom,79*zoom);
   g.globalAlpha=alpha;
  }
  if(k%11>level)return;
  draw(stamp('grass'+v,112,64,c=>meadow(c,v)),q[0],q[1]+24*zoom,112*scale,64*scale);
 }
 // Architectural paving is authored in plan view, then baked in the city's
 // 2:1 projection. Only the brass fillets need a separate night pass.
 function path(c,d,fill,stroke,width=1){
  const shape=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(shape);}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(shape);}
 }
 function ring(c,r0,r1,blocks,colors,half=false){
  const step=(half?Math.PI:tau)/blocks;
  for(let j=0;j<blocks;j++){
   const a=-Math.PI/2+j*step;
   c.beginPath();c.arc(0,0,r1,a,a+step);c.arc(0,0,r0,a+step,a,true);c.closePath();
   c.fillStyle=colors[(j*13+Math.floor(j/3))%colors.length];c.fill();
   c.strokeStyle='#36243785';c.lineWidth=1.2;c.stroke();
   c.beginPath();c.arc(0,0,r1-1.6,a+.008,a+step-.008);c.strokeStyle='#fff3d65c';c.stroke();
  }
 }
 function court(c,cafe){
  c.scale(1,.5);if(cafe)c.rotate(Math.PI/4);
  const stone=cafe?['#dda675','#d69975','#cc896a','#e3b087','#d8a079']:['#89758f','#79627f','#947c90','#695571','#735e7d'];
  const trim=cafe?['#285054','#396568','#386064']:['#46304e','#51375f','#664978'];
  if(cafe){
   ring(c,0,62,12,trim,true);
   for(let i=0;i<5;i++)ring(c,62+24*i,86+24*i,14+4*i,stone,true);
  }else ring(c,144,181,40,stone);
  ring(c,181,186,24,['#e9bc7b'],cafe);
  ring(c,186,211,cafe?24:48,trim,cafe);
  ring(c,211,227,cafe?22:44,stone,cafe);
  for(let i=0;i<(cafe?12:24);i++){
   c.save();c.rotate(-Math.PI/2+(i+.5)*tau/24);c.translate(198,0);
   path(c,'M0 -9 L5 0 0 9 -5 0Z','#fbd693');
   for(const side of [-1,1]){
    c.save();c.scale(1,side);path(c,'M0 12 Q-9 17 0 24 Q8 18 0 12Z','#a6baa0');c.restore();
   }
   c.restore();
  }
 }
 function curb(c){
  // Tenons, inset enamel and a central brass clasp.
  c.scale(2,2);
  c.fillStyle='#382947';c.fillRect(-34,-5,68,10);
  c.fillStyle='#8e678b';c.fillRect(-34,-3,68,6);
  c.fillStyle='#ebbf89';c.fillRect(-34,-4,68,1.8);c.fillRect(-34,2.2,68,1.8);
  path(c,'M-11 0L0 -6 11 0 0 6Z','#432e50','#edbe88');
  path(c,'M-5 0L0 -3 5 0 0 3Z','#ffe3a4');
 }
 function edging(q,mask){
  const img=stamp('curb',136,28,curb);
  for(let i=0;i<4;i++)if(mask&(1<<i)){
   const east=i===0||i===1,south=i===1||i===2;
   g.save();g.translate(q[0]+(east?20:-20)*zoom,q[1]+(south?34:14)*zoom);
   g.scale(zoom,zoom*.5);g.rotate(i%2?-Math.PI/4:Math.PI/4);
   draw(img,0,0,68.4,16);g.restore();
  }
 }
 function plantingBed(c){
  // Irregular leaf litter softens the junction between violet soil and shrubs.
  for(let i=0;i<210;i++){
   const a=i*2.39996,r=Math.sqrt(i/210);
   const x=88*r*cos(a),y=38*r*sin(a);
   oval(c,x,y,17-10*r,8-5*r,i%3?'#25394444':'#566c5144');
   oval(c,x,y,3,1.65,i%5?'#76936a99':'#ffe4ad88');
  }
 }
 const gardens=[];
 const species=['shrub-blue','shrub-azalea','shrub-green','plant-daisy','plant-lavender','plant-green-hosta','plant-violet'];
 function border(x,y,dx,dy,sequence){
  const plants=[];
  for(let j=0;j<sequence.length;j++){
   const n=Number(sequence[j]),a=x+dx*j+.09*sin(j*5),b=y+dy*j+.1*cos(j*3);
   plants.push({kind:'flowerbed',id:'@living-garden-'+gardens.length+'-'+j,x:a,y:b,
    w:.32,h:.32,decorWidth:[69,64,74,43,53,51,61][n],decorAsset:species[n]+'-painted-v1.webp'});
  }
  gardens.push({plants,x:(x+plants.at(-1).x)/2,y:(y+plants.at(-1).y)/2});
 }
 // Separate visual beds leave approach lanes, door targets and seating unchanged.
 border(6.2,29.87,.53,.035,'20146352');
 border(4.4,30.42,.12,.5,'624305');
 border(5.3,33.95,.52,.16,'461352');
 border(5.6,28.3,-.32,-.51,'524034');
 border(11,24.3,.5,.19,'164253');

 border(9.7,32.25,.51,.01,'426034');
 border(11,10.6,.48,-.1,'6134');
 border(13.53,16.1,-.05,.48,'6245');
 border(13.5,18.42,-.08,.46,'1354');
 border(19.75,16.44,.46,.014,'4612354');
 border(19.56,10.44,.45,.08,'314062');
 border(20.1,27.54,.41,.23,'452306');
 border(27,24.34,.48,.06,'1634251');
 border(31.3,26.18,.45,.23,'40351');
 border(20.04,32.35,.39,.34,'12534');
 function gardensInView(list,level){
  if(W.sceneId!=='city')return;
  for(const bed of gardens){
   const [x,y]=P(bed.x,bed.y);
   if(x<-230*zoom||x>width+230*zoom||y<-165*zoom||y>height+165*zoom)continue;
   for(let i=0;i<bed.plants.length;i++){
    if(!level&&i%2)continue;
    const o=bed.plants[i],[u,v]=P(o.x,o.y);
    if(u>=-70*zoom&&u<=width+70*zoom&&v>=-30*zoom&&v<=height+90*zoom)list.push(o);
   }
  }
 }
 function paving(w,level){
  const [x,y]=P(10.45,27);
  if(x>-230*zoom&&x<width+230*zoom&&y>-120*zoom&&y<height+120*zoom){
   g.globalAlpha=.98-.53*w.snow-.14*w.wet;
   draw(stamp('terrace',464,236,c=>court(c,true)),x,y,420*zoom,214*zoom);
   g.globalAlpha=1;
  }
  if(!level)return;
  const bed=stamp('loam',212,96,plantingBed);
  for(const q of gardens){
   const [u,v]=P(q.x,q.y);
   if(u<-210*zoom||u>width+210*zoom||v<-130*zoom||v>height+130*zoom)continue;
   const a=q.plants[0],b=q.plants.at(-1),[ax,ay]=P(a.x,a.y),[bx,by]=P(b.x,b.y);
   g.save();g.translate(u,v);g.scale(1,.5);g.rotate(Math.atan2(2*(by-ay),bx-ax));g.globalAlpha=.76-.5*w.snow;
   draw(bed,0,0,Math.hypot(bx-ax,2*(by-ay))+86*zoom,99*zoom);g.restore();
  }
 }
 // Brass cafe sign hanging from a scroll bracket. Drawn in the facade's
 // calibrated coordinate space, including its inherited occlusion alpha.
 function coffeeSign(c){
  c.scale(2,2);
  const ink='#412839',gold='#efbc70';
  path(c,'M-17 -35V-24 M17 -35V-24',null,ink,3);
  path(c,'M-17 -35V-24 M17 -35V-24',null,gold,1);
  for(const [r,color] of [[30,ink],[28,'#ab6b41'],[26,gold],[24,'#234649'],[21,'#50807a'],[20,'#24454b']])oval(c,0,3,r,r,color);
  path(c,'M-13 1H10Q10 13 -2 13Q-12 13 -13 1Z','#fff1ce',gold);
  path(c,'M10 2 C19 -1 17 10 8 9 M-14 15Q-1 18 13 15',null,gold,2.3);
  for(const x of [-5,1,7]){
   c.save();c.translate(x,-1);
   path(c,'M0 0 Q-4 -3 0 -7 Q3 -10 0 -13 Q6 -10 2 -5 Q-1 -2 0 0','#ffde99');
   c.restore();
  }
 }
 function eaves(c){
  c.translate(-140,-80);
  const greens=['#2e4334','#526238','#899640','#acac58'];
  for(let i=0;i<96;i++){
   const x=11+i*2.24,y=13+x*.46+6*sin(i*.26);
   for(let k=0;k<4;k++){
    const a=i*77+k*2;
    c.save();c.translate(x+6*cos(a),y+9*sin(a));c.rotate(a);
    oval(c,0,0,7.3,3.4,greens[k]);c.restore();
   }
   if(i%7)continue;
   for(let j=0;j<14;j++){
    const v=(j/14)**.85,r=5-3*v;
    const u=x+sin(j*5)*r,b=y+7+v*(19+13*cos(i*15));
    oval(c,u,b+2,r,r*1.2,'#513255');
    oval(c,u,b,r,r*1.2,['#785592','#a277c2','#d8aadf'][j%3]);
    oval(c,u-1,b-1,r*.55,r*.5,'#f6d8ef80');
   }
  }
 }
 function cap(ctx){
  ctx.scale(2.46,2.10);
  path(ctx,'M-35 -7L0 4 36 -9 34 21 0 35 -34 22Z','#224449','#62413d',2);
  path(ctx,'M-34 -6 L0 5 0 34 -34 21Z','#457472');
  for(let i=0;i<4;i++){
   const dy=10+5*i;
   path(ctx,'M-28 '+(dy-10)+'L-6 '+dy+'M6 '+dy+'L28 '+(dy-10),null,'#142e36',3.4);
   path(ctx,'M-28 '+(dy-9)+'L-6 '+(dy+1)+'M6 '+(dy+1)+'L28 '+(dy-9),null,'#d79956',1);
  }
  path(ctx,'M-42 -7 Q-12 -12 0 -37 Q12 -15 42 -10 L0 7Z','#245355','#542f36',2);
  path(ctx,'M-41 -7 Q-12 -12 0 -37 L0 7Z','#508e86');
  path(ctx,'M-42 -7L0 7 42 -10 M0 7V-39',null,'#ffcb74',2.6);
  oval(ctx,0,-39,5,5,'#ac642d');oval(ctx,-1,-40,3,3,'#ffdf89');
 }
 function cafeFront(ctx,model,x,y,z,t,w,s,still,windDirection=0){
  const left=model.parts[0],right=model.parts[1];
  const point=(p,u,v)=>[p.sx*u+p.tx,p.shear*u+p.sy*v+p.ty];
  const [ax,ay]=point(left,28,228);
  const power=ctx.globalAlpha*s.lamps;
  light(x+90*z,y-48*z,177,152,power);
  light(x-122*z,y-54*z,135,126,power*.84);
  light(x+116*z,y+91*z,182,78,power*.84);
  ctx.save();ctx.translate(x,y);ctx.scale(z,z);
  // Replace the grey vent housing with a verdigris ridge cap and brass louvers.
  const [cx,cy]=point(right,228,47);
  if(!still&&ctx===g){
   ctx.save();
   const alpha=ctx.globalAlpha*(1-.6*w.rain)*(.96+.3*s.lamps+.24*w.snow);
   const cloud=stamp('sky-cloud',300,88,vapor);
   for(let i=0;i<7;i++){
    const age=(t*.00028+i/7)%1;
    const dx=windDirection*w.wind*132*age*age+sin(age*7-t*.0016)*12*age;
    ctx.globalAlpha=Math.min(1,alpha*sin(age*Math.PI)*(1-age*.48));
    draw(cloud,cx+dx-10,cy-12-age*122,24+age*85,25+age*42);
   }
   ctx.restore();
  }
  ctx.drawImage(stamp('vent',216,192,cap),cx-64,cy-48,108,96);

  const [u,v]=point(left,18,210);
  ctx.drawImage(stamp('vine',280,160,eaves),u-12,v-12,210,123);
  ctx.save();ctx.translate(ax,ay);
  path(ctx,'M1 42 Q-7 12 -56 20 Q-30 1 -21 18 Q-17 30 -28 30 Q-37 29 -32 23 M2 -2V48 M2 0L-74 24',null,'#452a32',6);
  path(ctx,'M1 42 Q-7 12 -56 20 Q-30 1 -21 18 Q-17 30 -28 30 Q-37 29 -32 23 M2 0L-74 24',null,'#df9f57',2);
  ctx.translate(-46,15);ctx.transform(.92,-.29,0,1,0,0);
  if(!still)ctx.rotate(.04*w.wind*sin(t*.0023));
  ctx.drawImage(stamp('coffee',144,160,coffeeSign),-36,-4,72,80);
  ctx.restore();
  for(const [p,a,b,d,e] of [[left,12,335,162,380],[right,310,367,511,326]]){
   const [x0,y0]=point(p,a,b),[x1,y1]=point(p,d,e);
   const mid=(x0+x1)/2,h=(y0+y1)/2+25;
   ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(mid,h,x1,y1);
   ctx.strokeStyle='#613f33';ctx.lineWidth=1.6;ctx.stroke();
   for(let i=1;i<9;i++){
    const f=i/9,bx=x0+f*(x1-x0),by=y0+f*(y1-y0)+50*f*(1-f);
    oval(ctx,bx,by+2,2.8,3,'#815233');
    oval(ctx,bx,by+4,2.6,3.4,'#fff0ac');
    if(s.lamps>.03)glow(bx,by+4,32,32,'#ffb458',s.lamps*.85);
   }
  }
  ctx.restore();
 }
 // Pool the lamps with the existing low-resolution night light map. Only
 // fixtures drawn this frame can emit, so loading and fading stay in sync.
 const lit=[];
 function light(x,y,rx,ry,power,beacon=false){
  if(power>.02)lit.push({x,y,rx:rx*zoom,ry:ry*zoom,kind:'wall',power,warm:true,beacon});
 }
 function lanternGarden(c,blue){
  c.scale(2,2);c.translate(0,7);
  oval(c,0,8,30,9,'#321a3560');
  path(c,'M-24 -7L-20 7Q0 16 20 7L24 -7Z','#324452','#3a263e',1.5);
  path(c,'M-24 -6Q0 3 24 -6 M-20 6Q0 14 20 6',null,'#e7b574',1.7);
  path(c,'M-5 4L0 0 5 4 0 9Z','#f5c67a');
  for(let i=0;i<32;i++){
   const a=i*2.4,x=22*cos(a),y=-10+4*sin(a);
   c.save();c.translate(x,y);c.rotate(a);oval(c,0,0,8,3,i%2?'#374f40':'#698646');c.restore();
  }
  for(let j=0;j<26;j++){
   const a=j*2.4,x=22*cos(a),y=-11+5*sin(a)+3*cos(a*4);
   const tone=j%4===0?'#ffe9ca':blue?'#b4a1ff':'#ff9eb1';
   oval(c,x,y+1,4.6,4,blue?'#43385f':'#872e51');
   for(let k=0;k<5;k++)oval(c,x+2.5*sin(k*tau/5),y+2.5*cos(k*tau/5),1.9,1.9,tone);
   oval(c,x,y,1.5,1.5,'#ffd46a');
  }
 }
 function lamp(o){
  if(!o.id.startsWith('paired-lamp-')&&!o.id.startsWith('premium-pond-lamp-'))return;
  const [x,y]=P(o.x,o.y),blue=o.y<21||o.id.startsWith('premium-pond-');
  if(x<-38*zoom||x>width+38*zoom||y<-20*zoom||y>height+42*zoom)return;
  draw(stamp(blue?'bluePot':'rosePot',144,92,c=>lanternGarden(c,blue)),x,y-8*zoom,72*zoom,46*zoom);
 }
 function lantern(c){
  c.scale(3,3);c.translate(0,2);
  const outline='#39243c',gold='#e4ad60';
  path(c,'M-10 -10 L10 -10 7 11 0 15 -7 11Z','#b8733f',outline,2);
  path(c,'M-8 -8 L-1 -6 -1 11 -6 9Z','#ffca63');
  path(c,'M1 -6 L8 -8 6 9 1 11Z','#fff3b2');
  path(c,'M-13 -10 Q-4 -13 0 -21 Q5 -13 13 -10 L0 -6Z','#4a3656',outline,1.4);
  path(c,'M-13 -10 L0 -6 13 -10 M0 -19 L0 -7 M-8 10L0 13 8 10',null,gold,1.3);
  oval(c,0,-21,2.6,2.6,gold);
  path(c,'M-6 13L6 13 8 17 -8 17Z','#633f47',outline);
  c.fillStyle=gold;c.fillRect(-7,15,14,1.3);
 }
 function pier(o,t,s,still){
  if(!o.id.startsWith('pier@post-')||!(o.id.endsWith('-0')||o.id.endsWith('-3')))return;
  const [x,y]=P(o.x,o.y,43);
  light(x,y,78,98,s.lamps*.88,true);
  g.save();
  draw(stamp('beacon',96,144,lantern),x,y,29*zoom,43.5*zoom);
  g.globalCompositeOperation='screen';
  glow(x,y,106*zoom,115*zoom,'#ffb458',s.lamps*(still?.74:.74+.04*cos(t*.004+o.x)));
  g.restore();
 }
 function streets(items,s,w,t,level,still){
  lit.length=0;
  if(W.sceneId!=='city')return;
  g.save();
  paving(w,level);landmarks(w,s);
  const [u,v]=P(16.5,13.5);
  if(u>-210*zoom&&u<width+210*zoom&&v>-110*zoom&&v<height+110*zoom){
   g.globalAlpha=.87-.35*w.snow;
   draw(stamp('court',464,236,c=>court(c,false)),u,v,420*zoom,214*zoom);
   draw(stamp('dial',424,424,compass),u,v,270*zoom,135*zoom);
   g.globalAlpha=1;
  }
  let count=0;
  for(const o of items){
   if(o.kind!=='tree'&&o.kind!=='building'&&o.kind!=='lamp')continue;
   const [x,y]=P(o.x,o.y);
   if(x<-310*zoom||x>width+310*zoom||y<-160*zoom||y>height+220*zoom)continue;
   if(o.kind==='lamp'){
    const wet=Math.max(w.rain,.64*(w.wet||0))*s.lamps;
    if(wet>.01){
     glow(x,y+43*zoom,87*zoom,183*zoom,'#ffa455',wet*.75);
     glow(x,y+32*zoom,29*zoom,121*zoom,'#fff298',wet*.88);
     const rows=level?22:8;
     g.fillStyle='#ffe3ac';
     for(let i=0;i<rows;i++){
      const f=i/rows,k=i*23.71+o.x,phase=k+(still?0:t*.003*w.rain);
      const len=(8+17*cos(phase)**2)*(1-.5*f);
      const u=(5+11*f)*sin(k*1.9)+4*cos(phase);
      g.globalAlpha=wet*(1-f)*(.55+.42*sin(phase));
      g.fillRect(x+(u-len*.5)*zoom,y+(6+105*f+sin(phase))*zoom,len*zoom,2*zoom);
     }
     g.globalAlpha=1;
    }
   }else if(o.kind==='building'){
    glow(x,y+o.h*21*zoom,(o.w+o.h)*54*zoom,130*zoom,'#261639',.34);
   }else if(level&&count++<(width<600?5:12)){
    if(!o.backgroundVisual){
     const r=zoom*(o.decorWidth||130);
     draw(stamp('turf0',168,168,c=>carpet(c,0)),x,y,r*1.24,r*.61);
     glow(x,y,111*zoom,47*zoom,'#33233c',.6);
    }
    const drift=still?0:sin(t*.0014+o.x)*5*w.wind;
    glow(x+(s.shadowX*100+drift)*zoom,y+s.shadowY*54*zoom,286*zoom,117*zoom,'#261639',s.shadowStrength*1.45);
   }
  }
  g.restore();
 }
 // Blend the sampled clock channels, including an interrupted manual fade.
 // The cover channel describes snow on the ground, not sky opacity.
 const unit=n=>Math.max(0,Math.min(1,n));
 function sky(s,w){
  const rain=unit(w.rain||0),snow=unit(w.snow||0);
  const clear=(1-.78*unit(w.cloud||0))*(1-rain)*(1-snow);
  const east=unit(.5-(s.shadowX||0)*1.35);
  const warm=unit(((s.warm||0)-.025)*5.4);
  const moon=unit(((s.night||0)-.21)/.28);
  const dawn=unit(warm*1.55)*east,dusk=warm*(1-east);
  const mist=unit(.76*dawn+.46*rain+.26*(w.wet||0)+.45*snow+(w.fog||0));
  return {east,clear,moon,dawn,dusk,mist,rain,snow};
 }
 // Painted at low resolution once. The soft penumbra avoids hard edges on
 // high DPI screens, and the dark side of the screen keeps its contrast.
 function rays(c){
  c.translate(-192,-144);
  for(const [x,width] of [[-36,55],[23,11],[48,29],[87,4],[135,19],[165,3]]){
   c.save();c.transform(1,0,.60,1,x,0);
   const grad=c.createLinearGradient(-width,0,width,0);
   grad.addColorStop(0,'#fff1bd00');grad.addColorStop(.5,'#fff3ccce');grad.addColorStop(1,'#ffdb9900');
   c.fillStyle=grad;c.fillRect(-width,0,width*2,288);c.restore();
  }
  c.globalCompositeOperation='destination-in';
  const fade=c.createLinearGradient(0,0,0,288);
  fade.addColorStop(0,'#fff');fade.addColorStop(.6,'#ffffff48');fade.addColorStop(1,'#ffffff00');
  c.fillStyle=fade;c.fillRect(0,0,384,288);
  const edge=c.createLinearGradient(0,0,384,0);
  edge.addColorStop(0,'#fff0');edge.addColorStop(.11,'#fff');
  edge.addColorStop(.87,'#fff');edge.addColorStop(1,'#fff0');
  c.fillStyle=edge;c.fillRect(0,0,384,288);
 }
 function vapor(c){
  // Seeded billows. Nothing is regenerated while the camera moves.
  for(let i=0;i<52;i++){
   const x=sin(i*23.89)*116,y=sin(i*1.74)*12,k=16+14*cos(i*5.7)**2;
   const r=c.createRadialGradient(x,y,0,x,y,k);
   r.addColorStop(0,'#f5e7ff54');r.addColorStop(1,'#c6deff00');
   c.fillStyle=r;c.fillRect(x-k,y-k,k*2,k*2);
  }
 }
 function haze(x,y,w,h,opacity){
  if(opacity<.003)return;
  g.globalAlpha=opacity;
  draw(stamp('sky-cloud',300,88,vapor),x,y,w,h);
  g.globalAlpha=1;
 }
 function air(t,s,w,level,still){
  const {east,clear,moon,dawn,dusk,mist,rain}=sky(s,w);
  const time=still?0:t*.001,span=Math.min(width,930);
  const sun=clear*(.085*(1-moon)+.59*dawn+.72*dusk);
  g.save();
  g.globalCompositeOperation='screen';
  // A broad horizon glow with a smaller, hotter core.
  glow(width*.85,0,span*1.56,height*1.16,'#ffbb83',sun*east);
  glow(width*.12,height*.1,span*1.5,height*1.3,'#ff8059',sun*(1-east));
  glow(width*.87,height*.14,span*1.23,height*.95,'#9170fc',dusk*.38+moon*.20);
  glow(width*.17,height*.09,span*1.32,height*.89,'#80c9ff',dawn*.28+moon*.13+rain*.16);
  if(level&&sun>.06){
   const shaft=stamp('sky-shafts',384,288,rays);
   for(let side=0;side<2;side++){
    const weight=side?east:1-east;
    if(weight<.01)continue;
    g.save();if(side){g.translate(width,0);g.scale(-1,1);}
    g.globalAlpha=weight*sun*.53;
    g.drawImage(shaft,span*.02+sin(time*.19)*9,0,span*.8,height*.84);g.restore();
   }
  }
  if(mist>.02){
   const n=level===2?3:1;
   for(let i=0;i<n;i++){
    const u=(.21+i*.34)*width+span*.10*sin(i*7+time*.095);
    haze(u,height*(.14+i*.095),span*(level?1.12:1.65),height*.28,mist*(level?.26:.20));
   }
  }
  for(const q of lit)if(q.beacon){
   glow(q.x,q.y,56*zoom,66*zoom,'#ffad52',q.power*(.42+.08*sin(time*3+q.x*.01)));
   glow(q.x,q.y,17*zoom,23*zoom,'#fffadc',q.power*.88);
  }
  // A small pool around the player preserves the silhouette under night grading.
  const [px,py]=P(p.x,p.y,43);
  glow(px,py,134*zoom,185*zoom,'#ffd2a0',s.lamps*(.055+.043*rain));
  if(level&&!still&&clear>.2){
   const count=level===2&&width>=600?22:9;
   for(let i=0;i<count;i++){
    const seed=i*27.73,phase=seed+time*(.46+.17*sin(seed));
    const x=(width+40)*((i*.618+time*.008)%1)-20+12*sin(phase);
    const y=(height+32)*(1-(i*.323+time*.018)%1)-16+8*cos(phase);
    const f=(.5+.5*cos(phase*2))**3*clear;
    g.globalAlpha=f*(.34+.52*moon+.22*(dusk+dawn));
    oval(g,x,y,1.2+f,1.25+f,i%3?'#fff0b6':'#dfc7ff');
    g.globalAlpha=1;
    if(moon>.1&&f>.12)glow(x,y,26,26,'#aaffac',f*moon*.68);
   }
  }
  g.restore();
 }
 // Pond coordinates in projected pixels. Each chick follows the same curve
 // with a time delay, so the wake and the turn stay aligned.
 function swim(time,i){
  const a=time*.23-i*.59;
  return {x:-18+104*sin(a),y:49+42*cos(a),facing:-sin(a),turn:Math.tanh(5*cos(a)),bob:sin(time*3+i)*.9};
 }
 function plumage(c,chick){
  c.scale(2,2);c.lineJoin='round';
  const ink=chick?'#935135':'#442e53';
  path(c,'M-17 -5 Q-11 -3 -7 -7 Q4 -14 14 -6 Q19 3 7 3 Q-13 5 -17 -5Z',chick?'#f2aa40':'#c3abd3',ink,1.15);
  path(c,'M-15 -5 Q-6 -3 0 -10 Q10 -12 14 -5 Q16 0 7 1 Q-8 3 -15 -5',chick?'#ffdb70':'#fff2dc');
  path(c,'M-14 -6 Q-3 -13 5 -7 Q4 0 -6 -2Z',chick?'#ffbf49':'#8873aa',ink,.7);
  path(c,'M-11 -6 Q-4 -10 2 -7 Q-4 -8 -7 -5Z',chick?'#fff5a1':'#e4dafa');
  path(c,'M-9 -5 Q-2 -3 4 -7 Q1 -2 -9 -5','#ffce69');
  path(c,'M6 -7 C-1 -9 0 -18 5 -20 L2 -23 Q7 -22 9 -20 C20 -21 20 -8 14 -6 Q11 -3 6 -7Z',chick?'#ffda61':'#563e80',ink,1.15);
  path(c,'M3 -16 Q9 -23 15 -17 Q9 -19 5 -14Z',chick?'#fffbca':'#ae88dd');
  path(c,'M4 -11 Q9 -8 15 -12 L15 -8 Q10 -4 4 -11',chick?'#fff2af':'#fff0dc');
  path(c,'M15 -13 Q23 -12 21 -10 Q17 -8 14 -10Z','#ffaf3f','#974724',.85);
  oval(c,12,-14,1.65,1.95,'#261833');oval(c,12.6,-14.7,.65,.7,'white');
  if(!chick)path(c,'M5 -16 Q4 -11 10 -12 Q5 -8 5 -16','#ffdb75');
 }
 function turningDuck(c,chick,front){
  c.scale(2,2);
  const outline=chick?'#935135':'#442e53';
  oval(c,0,-3,12,7,outline);
  oval(c,0,-3,11,6,chick?'#ffbf49':'#8971a6');
  oval(c,0,-4,8,7,chick?'#ffd161':'#fff2dc');
  oval(c,0,-14,9,8,outline);
  oval(c,0,-14,8,7,chick?'#ffdf72':'#664a98');
  path(c,'M-6 -16 Q-2 -22 5 -18 Q-2 -18 -6 -16',chick?'#fff4ba':'#b69ae9');
  if(front){
   for(const side of [-1,1]){
    oval(c,side*5,-14,1.45,1.7,'#261833');
    oval(c,side*5+.5,-14.7,.58,.6,'white');
   }
   oval(c,0,-11,4,2.1,'#ffaf3f');
  }else path(c,'M-6 -5 L0 -9 6 -5 Q0 0 -6 -5',chick?'#eea64a':'#937bb2');
 }
 function ducks(x,y,t,s,w,level,still){
  if(W.sceneId!=='city'||!level||still)return;
  const alpha=unit((1-s.lamps)*2)*(1-unit(w.snow*2))*(1-unit(w.rain));
  if(alpha<.04||x<-150*zoom||x>width+160*zoom||y>height||y<-145*zoom)return;
  const time=t*.001;
  g.save();g.translate(x,y);g.scale(zoom,zoom);
  for(let i=level===2?2:1;i>=0;i--){
   const q=swim(time,i),size=i?.69:1.18;
   const front=q.facing>0,turning=Math.abs(q.turn)<.57;
   const duck=turning?stamp((i?'chick':'adult')+(front?'front':'back'),96,104,c=>turningDuck(c,i,front)):stamp(i?'duckling':'duck',96,104,c=>plumage(c,i));
   g.save();g.translate(q.x,q.y);g.scale(size,size);
   g.globalAlpha=alpha*.42;oval(g,0,1,20,5,'#16365a');
   g.save();g.scale(q.turn<0?-1:1,-.52);g.globalAlpha=alpha*.32;
   draw(duck,0,-6,48,52);g.restore();
   g.lineWidth=1.35;g.strokeStyle='#d2fffa';
   for(let j=0;j<3;j++){
    const f=(time*.86+j/3)%1,b=swim(time-f*1.7,i);
    g.globalAlpha=alpha*(1-f)*.83;
    g.beginPath();g.ellipse((b.x-q.x)/size,(b.y-q.y)/size,16+14*f,4+7*f,0,0,tau);g.stroke();
   }
   g.globalAlpha=alpha;
   g.scale((q.turn<0?-1:1)*(turning?1:.66+.34*Math.abs(q.turn)),1);
   draw(duck,0,q.bob,48,52);g.restore();
  }
  g.restore();
 }
 // One pressure wave crosses an entire flower bed instead of moving
 // neighbouring stems at unrelated frequencies.
 function breeze(t,x,y,wind){
  const phase=t*.0015-.52*x+.27*y;
  return (.009+.024*unit(wind||0))*sin(phase)*(.5+.5*cos(phase*.43))**3;
 }
 function swallows(t,s,w,budget){
  const alpha=unit((1-s.lamps)*2)*unit(1-1.7*Math.max(w.rain,w.snow));
  if(!budget||alpha<.03)return 0;
  const time=t*.001,[px,py]=P(p.x,p.y,46);
  let count=0;
  for(const [a,b,offset] of [[28.5,31.2,0],[16,16,9],[8,29,16]]){
   const [x,y]=P(a,b,148);
   if(x<-440*zoom||x>width+440*zoom||y<-170*zoom||y>height+170*zoom)continue;
   for(let i=0;i<Math.min(budget,5)&&count<budget;i++){
    const phase=(time+offset-i*.48)*.24;
    const side=(i%2?1:-1)*Math.ceil(i/2);
    const dx=sin(phase)*342,dy=sin(phase*2)*69+side*27;
    const u=x+dx*zoom,v=y+(dy+6*sin(phase*4+i))*zoom;
    if(u<-24||v<-24||u>width+24||v>height+24)continue;
    const flap=sin(time*15+i*2)*(.5+.5*cos(phase*5))**2;
    const span=12+flap*6;
    g.save();g.translate(u,v);g.rotate(Math.atan2(138*cos(phase*2),342*cos(phase)));
    g.scale(zoom,zoom);g.globalAlpha=alpha*.93*unit((Math.hypot(u-px,v-py)/zoom-17)/46);
    g.fillStyle='#352747';g.beginPath();
    g.moveTo(10,0);g.lineTo(5,-3);
    g.quadraticCurveTo(4,-span*.85,-10,-span);
    g.quadraticCurveTo(-3,-span*.46,-4,-2);
    g.lineTo(-14,-5);g.lineTo(-9,0);g.lineTo(-14,5);g.lineTo(-4,2);
    g.quadraticCurveTo(-3,span*.46,-10,span);
    g.quadraticCurveTo(4,span*.85,5,3);
    g.closePath();g.fill();
    oval(g,2,0,5,1.75,'#8e79b7');oval(g,5,0,2,1.7,'#ffcf88');
    g.restore();count++;
   }
  }
  return count;
 }
 // The reflection is a column of broken highlights, not a second scene.
 // Coordinates are local to the water clip, so zoom and camera travel agree.
 function shimmer(time,x,y,amount,color,level,rough){
  if(amount<.01)return;
  glow(x,y+57,264,286,color,amount*.51);
  glow(x,y,148,75,color,amount*.59);
  const rows=level===2?52:level?29:15;
  g.fillStyle=color;
  for(let i=0;i<rows;i++){
   const f=i/rows,k=i*43.37,phase=k+time*(1.61+rough);
   const v=y+f*194+sin(phase)*1.7;
   const u=x+(8+f*56)*sin(k*2.6)+cos(phase*.68)*(4+rough*7);
   const glint=(.5+.5*cos(phase))**2;
   const len=(7+glint*42)*(1-f*.6);
   g.globalAlpha=amount*(1-f)*(.33+.64*glint);
   g.fillRect(u-len/2,v,len,1.1+glint*1.8);
   if(i%4===0)g.fillRect(u+len*.58,v-1.7,len*.35,1.25);
  }
  g.globalAlpha=1;
 }
 function skyOnWater(time,s,w,level,still){
  const {clear,moon,dawn,dusk,mist,rain}=sky(s,w);
  const rough=w.wind||0;
  glow(25,-112,654,247,'#ff8873',dusk*clear*.68);
  glow(-90,-134,391,195,'#916afa',moon*.36);
  shimmer(time,83,-97,clear*dawn,'#ffe1a3',level,rough);
  shimmer(time,-66,-104,clear*dusk,'#ffb264',level,rough);
  shimmer(time,21,-105,clear*moon,'#a1e7ff',level,rough);
  if(mist>.01){
   haze(60+33*sin(time*.14),-82,553,85,mist*.48);
   if(level)haze(-128+31*cos(time*.12),26,358,54,mist*.28);
  }
  if(rain>.03&&level&&!still){
   const count=level===2?24:10;
   g.strokeStyle='#ccefff';g.lineWidth=1.3;
   for(let i=0;i<count;i++){
    const f=(time*1.26+i*.317)%1;
    const x=sin(i*31.6)*327,y=cos(i*5.89)*147;
    g.globalAlpha=rain*(1-f)*.62;
    g.beginPath();g.ellipse(x,y,2+f*17,1+f*8,0,0,tau);g.stroke();
   }
   g.globalAlpha=1;
  }
 }
 // Called inside the real pond clip, behind fish, floats and pier.
 function water(x,y,t,s,w,level,still){
  const time=still?0:t*.001,night=s.lamps;
  g.save();g.translate(x,y);g.scale(zoom,zoom);g.globalCompositeOperation='screen';
  glow(55,-36,880,472,'#26dbc9',.29+.14*night);
  glow(-128,60,534,280,'#ab87ff',.19*night);
  skyOnWater(time,s,w,level,still);
  const count=level===2?51:level?25:9;
  for(let i=0;i<count;i++){
   const a=sin(i*43.7)*350,b=sin(i*79.32)*162;
   const f=(.5+.5*cos(i*22+time*1.6))**4;
   g.globalAlpha=f*(.53-.29*w.cover)*(1-.86*w.rain);
   const u=a+7*sin(time+i),v=b+2*cos(time*2+i);
   oval(g,u,v,3+f*6,.9,i%3?'#b3fff0':'#fff2b6');
   if(i%5===0)oval(g,u,v,1,f*6+.2,'#fff7c7');
  }
  g.restore();
 }
 const steps=[];
 let previous=null,sampled=false,contact=null;
 // The terrain pass precedes actors. Queue a contact at the sampled position
 // for the next ground pass, keeping dust and rings below feet and furniture.
 function sampleGait(frame,character){
  sampled=true;
  const {mode,action}=frame.animation;
  if(action||activity||W.sceneId!=='city'||(mode!=='walk'&&mode!=='run')){
   contact=null;return;
  }
  const clip=mode==='run'?frame.mixamoRunning:frame.mixamoWalking;
  const phase=clip?.active?clip.phase:frame.animation.gaitPhase;
  const half=phase<.5?0:1;
  if(contact&&contact.character===character&&half!==contact.half){
   const dx=p.x-contact.x,dy=p.y-contact.y,d=Math.hypot(dx,dy);
   if(d>.001&&d<.6){
    const side=(half?-.09:.09)/d;
    steps.push({x:p.x+dy*side,y:p.y-dx*side,t:contactTime});
   }
  }
  if(!contact)contact={};
  contact.character=character;contact.x=p.x;contact.y=p.y;contact.half=half;
 }
 let contactTime=0;
 function contactShade(x,y){
  glow(x,y+zoom,48*zoom,19*zoom,'#20172e',.66);
  glow(x,y,25*zoom,8*zoom,'#1e1427',.81);
 }
 function footfall(t,level,still,w){
  const scene=W.sceneId,animated=sampled;
  sampled=false;contactTime=t;
  if(still||!level||activity||scene!=='city'){previous=contact=null;steps.length=0;return;}
  if(animated)previous=null;
  else{
   contact=null;
   if(!previous)previous={x:p.x,y:p.y,side:1};
   const d=Math.hypot(p.x-previous.x,p.y-previous.y);
   if(d>.37){
    if(d<1.2){
     const side=previous.side*.085/d;
     steps.push({x:p.x+(p.y-previous.y)*side,y:p.y-(p.x-previous.x)*side,t});
    }
    previous={x:p.x,y:p.y,side:-previous.side};
   }
  }
  while(steps.length&&(t-steps[0].t>470||steps.length>5))steps.shift();
  g.save();
  for(const step of steps){
   const [x,y]=P(step.x,step.y),f=(t-step.t)/470;
   g.globalAlpha=(1-f)*.53;
   if(w.rain>.12){
    g.strokeStyle='#d0f4ff';g.beginPath();g.ellipse(x,y,(4+16*f)*zoom,(2+8*f)*zoom,0,0,tau);g.stroke();
   }else for(let i=-1;i<=1;i++)oval(g,x+i*f*11*zoom,y-9*f*zoom,2*zoom,1.2*zoom,w.snow>.1?'#fffaff':'#efd5ad');
  }
  g.restore();
 }
 // Preserve just the already-drawn area around the player when a canopy or
 // house crosses it. Never redraw the actor or read back individual pixels.
 function overlap(dx,dy,w,h){
  const nx=Math.abs(dx)/w,ny=(dy+35)/h;
  const depth=Math.min(.56-nx,ny+.19,1.10-ny);
  return unit(depth*6);
 }
 function opening(o,actor){
  const tree=o.kind==='tree';
  if(W.sceneId!=='city'||o.backgroundVisual||(!tree&&!(o.kind==='building'&&o.id?.startsWith('house'))))return;
  const dx=48*(o.x-actor.x-o.y+actor.y),dy=24*(o.x-actor.x+o.y-actor.y);
  const size=tree?(o.decorWidth||142)*1.28:(o.w+o.h)*48;
  const strength=overlap(dx,dy,size,tree?size*1.34:size*.5+75);
  if(!strength)return;
  const [x,y]=P(actor.x,actor.y,39);
  const m=g.getTransform(),rw=(tree?56:96)*zoom,rh=(tree?87:125)*zoom;
  const brush=stamp('aperture',144,216,c=>{
   c.scale(1,1.5);
   const r=c.createRadialGradient(0,0,0,0,0,72);
   r.addColorStop(0,'#fff');r.addColorStop(.5,'#fff');
   r.addColorStop(.75,'#ffffff64');r.addColorStop(1,'#ffffff00');
   c.fillStyle=r;c.fillRect(-72,-72,144,144);
  });
  // Copy whole device pixels. Scaling the avatar through a fixed thumbnail
  // softened the face at every crossing, especially with overlapping roofs.
  const left=Math.round((x-rw)*m.a+m.e),top=Math.round((y-rh)*m.d+m.f);
  const pw=Math.max(1,Math.round(2*rw*m.a)),ph=Math.max(1,Math.round(2*rh*m.d));
  const patch=stamp(tree?'behindTree':'behindHouse',1,1,()=>{});
  const scale=Math.min(1,512/Math.max(pw,ph));
  const sw=Math.ceil(pw*scale),sh=Math.ceil(ph*scale);
  if(patch.width!==sw)patch.width=sw;
  if(patch.height!==sh)patch.height=sh;
  const c=patch.getContext('2d');
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy';
  c.drawImage(g.canvas,left,top,pw,ph,0,0,sw,sh);
  c.globalCompositeOperation='destination-in';c.drawImage(brush,0,0,sw,sh);
  return {patch,left,top,pw,ph,strength,opacity:tree?1:1-.24*strength};
 }
 function reveal(q){
  g.save();g.globalAlpha=q.strength;g.setTransform(1,0,0,1,0,0);
  g.drawImage(q.patch,q.left,q.top,q.pw,q.ph);g.restore();
 }
 function field(c){
  const shade=c.createRadialGradient(0,0,48,0,0,181);
  shade.addColorStop(0,'#190e3500');shade.addColorStop(.68,'#190e3566');shade.addColorStop(1,'#140d2c');
  c.fillStyle=shade;c.fillRect(-128,-128,256,256);
 }
 // Flowers attract paired butterflies. Their flight bends away from a passing player.
 function butterflies(t,s,w,level,still){
  if(still||!level||W.sceneId!=='city')return;
  const alpha=(1-s.lamps)*(1-w.cover)*unit(1-Math.max(w.rain,w.snow)*2);
  if(alpha<.08)return;
  g.save();
  const [px,py]=P(p.x,p.y);
  for(const [a,b] of [[14,16],[12,28],[24,25],[30,37],[9,12],[20,13],[39,28]]){
   const [x,y]=P(a,b);
   if(x<-120||x>width+120||y<-130||y>height+130)continue;
   for(let i=0;i<level;i++){
    const f=t*.001+a+i*2.8,dx=x-px,dy=y-py,near=Math.max(0,1-Math.hypot(dx,dy)/(126*zoom));
    const u=x+(48*sin(f*.82)+18*cos(f*1.9))*zoom+dx*near;
    const v=y+(17*cos(f*1.64)-34-8*sin(f*3.9)-near*60)*zoom;
    g.save();g.translate(u,v);g.scale(zoom,zoom);g.rotate(.6*sin(f*2));
    g.globalAlpha=alpha;const span=1.2+2.5*(.5+.5*sin(f*24));
    for(const d of [-1,1]){
     oval(g,d*span,-1,span,3.4,'#50305f');
     oval(g,d*span,-1,span*.83,2.8,i?'#dfb4ff':'#ffcf73');
     oval(g,d*span*.7,2,span*.65,1.8,i?'#bc85de':'#eb9065');
    }
    g.restore();
   }
  }
  g.restore();
 }
 function finish(t,s,w,level,still,indoor=false){
  if(!indoor)butterflies(t,s,w,level,still);
  const time=still?0:t*.001;
  g.save();
  g.globalAlpha=indoor?.53:.29+.27*s.lamps;
  draw(stamp('shade',256,256,field),width/2,height/2,width,height);
  g.globalAlpha=1;
  g.globalCompositeOperation='screen';

  if(!indoor){
   g.restore();air(t,s,w,level,still);return;
  }
  const cool=['fish-shop-interior','game-center-interior'].includes(W.sceneId);
  const reach=Math.min(width,740);
  glow(reach*.18,0,reach*1.55,height*1.5,cool?'#87caff':'#ffc982',.21-.15*s.lamps);
  if(level&&!still){
   const n=(width<600?8:16)*level;
   for(let i=0;i<n;i++){
    const k=i*13.317,phase=time*.69+k;
    const u=(width+50)*((i*.618+time*.009)%1)-25+12*sin(phase);
    const v=(height+40)*(1-(i*.347+time*.022)%1)-20+14*cos(phase);
    g.globalAlpha=(.28+.27*sin(phase));
    oval(g,u,v,i%3?1.25:2,1.3,i%3?'#ffdf91':'#e4c4ff');
   }
  }
  g.restore();
 }
 document.documentElement.classList.add("living-city");
 // A triptych on the west wall. Store the paintings flat and use the same
 // isometric basis as the room so they stay pinned at every zoom.
 function landscape(c,index){
  c.fillStyle='#4a2c39';c.fillRect(-90,-68,180,136);
  c.fillStyle='#e2b477';c.fillRect(-86,-64,172,128);
  c.fillStyle='#482c42';c.fillRect(-84,-62,168,124);
  c.beginPath();c.rect(-78,-56,156,112);c.clip();
  const sky=c.createLinearGradient(0,-56,0,56);
  sky.addColorStop(0,'#312950');sky.addColorStop(.6,'#e79098');sky.addColorStop(1,'#fcc475');
  c.fillStyle=sky;c.fillRect(-78,-56,156,112);
  for(let j=0;j<23;j++)oval(c,75*cos(j*65+index),-29+22*sin(j*39),1,1,'#ffecbd');
  if(index===1)oval(c,0,-16,20,20,'#ffe0a3');
  for(let i=0;i<3;i++){
   c.fillStyle=['#81558b','#534174','#2d284c'][i];c.beginPath();c.moveTo(-80,60);
   for(let j=-80;j<84;j+=4){
    const k=j+index*156;
    c.lineTo(j,7+i*16+13*sin(k*.03+i)+5*cos(k*.092)+2*sin(k));
   }
   c.lineTo(82,60);c.fill();
  }
  for(let j=0;j<14;j++){
   const x=sin(j*79+index)*78,h=20+27*cos(j*32)**2;
   c.beginPath();c.moveTo(x-10,58);c.lineTo(x,55-h);c.lineTo(x+10,58);c.fill();
  }
 }
 function cafe(t){
  const tile=W.TILE*zoom;
  g.save();
  for(let i=0;i<3;i++){
   const [x,y]=P(.28,11.7-i*4.35,2.05*W.TILE);
   g.save();g.translate(x,y);g.transform(tile,-tile/2,0,tile,0,0);
   draw(stamp('panel'+i,180,136,c=>landscape(c,i)),0,0,2.56,1.94);g.restore();
  }
  const [u,v]=P(8,9.8,4);
  g.save();g.translate(u,v);g.transform(tile,tile/2,-tile,tile/2,0,0);
  g.globalAlpha=.74;
  draw(stamp('dial',424,424,compass),0,0,2.16,2.16);
  for(const d of [-1,1])for(let i=0;i<3;i++){
   const y=d*(1.55+i*.55),r=i===1?.17:.08;
   g.fillStyle='#ffe2a2';g.beginPath();g.moveTo(0,y-r*2);g.lineTo(r,y);
   g.lineTo(0,y+r*2);g.lineTo(-r,y);g.fill();
  }
  g.restore();
  const s=cityLight(t);
  g.globalCompositeOperation='screen';
  for(const a of [5.3,10.7]){
   const [x,y]=P(a,.52,2.5*W.TILE);
   glow(x,y,3.4*tile,3.4*tile,'#ffb458',.35+.44*s.lamps);
   glow(x,y,.86*tile,.86*tile,'#ffc982',.52);
  }
  g.restore();
 }
 root.CityLivingWorld={contactShade,overlap,opening,reveal,avenue,streetKey,swim,ducks,breeze,swallows,sky,lamp,lit,cafeFront,gardensInView,pier,edging,cafe,ground,streets,water,sampleGait,footfall,finish};
})(globalThis);
