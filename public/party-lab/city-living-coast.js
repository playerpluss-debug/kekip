// Orthographic harbour. Geometry uses local horizontal coordinates and height.
// Bake static surfaces at twice display resolution, animate only moving parts.
(function(root){
 'use strict';
 const world=root.CityLivingWorld;
 if(!world)return;
 const {sin,cos,PI}=Math,turn=2*PI,cache=new Map();
 const ink='#34283f',oak='#774339',gold='#edb761',cream='#ffe5b7';
 function bake(key,w,h,paint){
  if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=w*2;c.height=h*2;
  const a=c.getContext('2d');a.scale(2,2);a.lineJoin='round';a.lineCap='round';paint(a);
  cache.set(key,c);return c;
 }
 function blend(a,x,y,u,v,...colors){
  const r=a.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>r.addColorStop(i/(colors.length-1),c));return r;
 }
 function oval(a,x,y,rx,ry,c){
  a.beginPath();a.ellipse(x,y,rx,ry,0,0,turn);a.fillStyle=c;a.fill();
 }
 function line(a,pts,c,w=1){
  a.beginPath();for(const p of pts)a.lineTo(...p);a.strokeStyle=c;a.lineWidth=w;a.stroke();
 }
 function face(a,pts,c,edge=ink,w=.8){
  a.beginPath();for(const p of pts)a.lineTo(...p);a.closePath();
  a.fillStyle=c;a.fill();if(edge){a.lineWidth=w;a.strokeStyle=edge;a.stroke();}
 }
 function light(a,x,y,rx,ry,color,alpha){
  if(alpha<=.001)return;
  a.save();a.translate(x,y);a.scale(rx,ry);a.globalAlpha*=alpha;
  const r=a.createRadialGradient(0,0,0,0,0,1);
  r.addColorStop(0,color);r.addColorStop(1,color+'00');
  a.fillStyle=r;a.fillRect(-1,-1,2,2);a.restore();
 }
 // Horizontal cuts through the reflected object follow the water, not its roll.
 function mirror(a,image,half,base,time,power,level){
  const rows=width<600||!level?8:18,step=base/rows;
  a.save();
  for(let i=0;i<rows;i++){
   const f=i/rows,d=sin(time*2+i*1.67)*(.9+f*5);
   a.globalAlpha=power*(1-f)*(.75+.24*cos(i*13+time));
   a.drawImage(image,0,2*(base-step*(i+1)),4*half,step*2,d-half,step*i*.58,2*half,step*.54);
  }
  a.restore();
 }

 function ripples(a,t,r,h){
  a.save();a.scale(1,h/r);
  for(let i=0;i<3;i++){
   const f=(t*.27+i/3)%1;
   a.strokeStyle='rgba(182,255,249,'+(.6*(1-f))+')';a.lineWidth=2.1-f;
   a.beginPath();a.arc(0,0,r+f*15,.25+i*2,1.54+i*2+sin(t+i)*.25);a.stroke();
  }
  a.restore();
 }
 const view=(x,y,z)=>[.9*x-.436*y,.218*x+.45*y-z];
 // The cross sections taper into a high bow and a square transom.
 function hull(a,o){
  a.translate(64,106);
  const plank=blend(a,-48,0,40,0,'#794736','#c68759','#f1bc7a','#8d5144');
  const hullPaint=blend(a,-44,2,39,13,ink,o.id==='blue'?'#177479':'#603e76','#ad6681','#372443');
  const ribs=[[-41,9,3],[-32,15,1],[-13,17,0],[9,17,0],[30,12,2],[47,0,6]];
  function rim(scale,z){
   return [-1,1].flatMap(side=>(side===1?[...ribs].reverse():ribs).map(([x,w,rise])=>view(x*scale,side*w*scale,z+rise)));
  }
  function strake(lower,upper,tint){
   for(let i=upper.length-1;i>=5;i--){
    const j=(i+1)%upper.length;
    face(a,[lower[i],lower[j],upper[j],upper[i]],tint,'#3e253c99',.5);
   }
  }
  const base=rim(.81,-3),chine=rim(.95,4),rail=rim(1,11);
  strake(base,chine,'#39213a');strake(chine,rail,hullPaint);
  line(a,chine.slice(6),gold,1.25);
  face(a,rail,plank);face(a,rim(.9,11),oak);
  face(a,rim(.82,11),blend(a,0,-17,0,9,'#613540','#f7bc78'));
  for(const x of [-29,-19,-9,1,11,21,31]){
   const r=x>24?5:10;line(a,[view(x,-r,11),view(x,r,11)],'#733c3c88',.65);
  }
  line(a,rail.slice(6),cream,1.4);
  for(const x of [-23,-7,9,23]){
   const [u,v]=view(x,15,7);oval(a,u,v,2.2,2.1,gold);oval(a,u,v,1.4,1.5,ink);
  }
  if(o.sail){
   line(a,[view(-5,0,11),view(-5,0,91)],ink,3);
   line(a,[view(-6,0,11),view(-6,0,91)],gold,1.1);
   line(a,[view(-38,0,14),view(-5,0,90),view(45,0,17)],'#f9d395',.95);
   line(a,[view(-35,0,20),view(3,0,19)],oak,2.5);
   oval(a,-4.5,-93,2.5,2.5,gold);
  }else if(o.id==='fishing-craft'){
   function box(x0,x1,r,z,h,top,side,end){
    const A=view(x0,-r,h),B=view(x1,-r,h),C=view(x1,r,h),D=view(x0,r,h);
    face(a,[D,C,view(x1,r,z),view(x0,r,z)],side);
    face(a,[C,B,view(x1,-r,z),view(x1,r,z)],end);
    face(a,[A,B,C,D],top);
   }
   box(-18,11,11,11,34,cream,'#e4ad73','#b46e53');
   for(let i=0;i<3;i++){
    const x=-16+9*i;
    face(a,[view(x,11,30),view(x+7,11,30),view(x+7,11,21),view(x,11,21)],blend(a,0,-32,0,-16,'#342843','#52afbd'));
   }
   face(a,[view(11,-8,30),view(11,8,30),view(11,8,21),view(11,-8,21)],'#353756');
   box(-21,14,14,33,36,'#537088','#334257','#28344d');
   box(-15,-8,4,36,46,'#be8266','#9c433e','#542c42');
   box(-16,-7,5,46,48,'#465066',ink,ink);
   line(a,[view(4,0,36),view(4,0,62)],ink,2);
   line(a,[view(4,0,36),view(4,0,62)],gold,.8);
   const [x,y]=view(-13,14,15);
   oval(a,x,y,5.5,5.5,'#eb734a');oval(a,x,y,3,3,ink);
   for(let i=0;i<4;i++)line(a,[[x+3*cos(i*PI/2),y+3*sin(i*PI/2)],[x+5*cos(i*PI/2),y+5*sin(i*PI/2)]],cream,2);
  }else{
   for(const x of [-24,-4,16])face(a,[view(x,-12,12),view(x+6,-12,12),view(x+6,12,12),view(x,12,12)],'#eda95e');
   for(const side of [-1,1])line(a,[view(-24,0,13),view(19,31*side,13)],'#854337',3);
  }
 }
 function sails(a,t,blue){
  const edge=blue?'#36838d':'#865196',soft=blue?'#a7e0d4':'#e9caec';
  for(const side of [-1,1]){
   const top=side<0?-89:-78,span=side<0?27:35;
   const point=(f,k)=>{
    const belly=sin(f*PI)*k*(4+1.6*sin(t*1.9+side));
    return [-4.5+side*(2+span*f*k)+belly,top+(-20-top)*f+side*7*f*k+sin(k*PI)*f*2];
   };
   for(let i=0;i<6;i++){
    const f=i/6,h=(i+1)/6,pts=[];
    for(let j=0;j<=6;j++)pts.push(point(f,j/6));
    for(let j=6;j>=0;j--)pts.push(point(h,j/6));
    face(a,pts,i===4?blend(a,-25,0,30,0,edge,soft,edge):blend(a,-32,0,31,0,'#bd91a5','#fff7df','#f8d9ab','#fff8e6',soft),'#a377785e',.65);
   }
   const seam=Array.from({length:13},(_,i)=>point(i/12,1));
   line(a,seam,oak,.95);
  }
 }
 function pennant(a,x,y,t){
  const wave=sin(t*3)*1.8;
  face(a,[[x,y],[x-10,y-2+wave],[x-18,y+wave],[x-11,y+2+wave],[x-16,y+6+wave],[x,y+5]],'#dd6650','#783744',.65);
  line(a,[[x,y],[x-10,y-2+wave],[x-18,y+wave]],gold,.75);
 }
 world.boat=function(o,q,b,scale,t,s,level,still){
  const time=still?0:t*.001;
  const image=bake(o.id,128,134,a=>hull(a,o));
  g.save();g.translate(...q);g.scale(zoom*scale.x,zoom*scale.y);
  light(g,0,2,61,20,'#092037',.85);
  const reflection=o.sail?bake('reflection-'+o.id,128,134,a=>{
   a.drawImage(image,0,0,128,134);a.translate(64,106);sails(a,0,o.id==='blue');
  }):image;
  mirror(g,reflection,64,106,time,.53,level);
  ripples(g,time,41,12);
  g.translate(0,-b.bob);g.rotate(b.roll);
  g.drawImage(image,-64,-106,128,134);
  if(o.sail){
   if(level&&!still)sails(g,time,o.id==='blue');
   else g.drawImage(bake('canvas-'+o.id,128,134,a=>{a.translate(64,106);sails(a,0,o.id==='blue');}),-64,-106,128,134);
   pennant(g,-4,-91,time);
  }
  if(o.id==='fishing-craft'){
   if(s.lamps>.02)world.lit.push({kind:'wall',warm:true,x:q[0]-9*zoom*scale.x,y:q[1]-22*zoom*scale.y,rx:56*zoom,ry:46*zoom,power:s.lamps});
   pennant(g,3,-61,time);light(g,-9,-21,21,14,'#ffac4c',s.lamps*.89);
  }
  g.restore();
 };
 function tower(a){
  a.translate(88,192);
  function drum(z,h,r,R,colors){
   const stops=blend(a,-r,0,r,0,...colors);
   a.beginPath();a.ellipse(0,-z,r,r*.41,0,0,PI);
   a.lineTo(-R,-z-h);a.ellipse(0,-z-h,R,R*.41,0,PI,turn);a.closePath();
   a.fillStyle=stops;a.fill();a.strokeStyle='#42334e';a.lineWidth=.9;a.stroke();
   oval(a,0,-z-h,R,.41*R,colors[1]);
  }
  const stone=['#76647a','#dfbdac','#a68a91','#64536b','#8f7882'];
  const wall=['#a98385','#fff2cb','#eacba9','#978398','#cfaba1'];
  const red=['#853d55','#f88b68','#b94f54','#622d4a','#8b445e'];
  const roof=['#27384d','#589496','#315572','#20243a','#454562'];
  const brass=['#95503d','#ffe3a1','#de9656','#794437','#e0a858'];
  // A staggered basalt revetment with a projecting stone coping.
  drum(0,11,57,52,stone);
  for(let i=0;i<16;i++){
   const u=i*turn/16,x=51*cos(u),y=21*sin(u),r=9+4*cos(i*73);
   const ring=Array.from({length:7},(_,j)=>[x+r*cos(turn*j/7),y+6*sin(turn*j/7)]);
   const cap=ring.map(([u,v])=>[x+(u-x)*.8,v-5-3*cos(i)]);
   face(a,ring,'#3b3652');
   for(let j=0;j<4;j++)face(a,[ring[j],ring[j+1],cap[j+1],cap[j]],j<2?'#4b405c':'#786477');
   face(a,cap,i%2?'#ada0a4':'#948896');
  }
  drum(8,6,47,46,stone);drum(14,2,47,47,wall);
  for(let i=0;i<28;i++){
   const u=i*turn/28;line(a,[[31*cos(u),13*sin(u)-16],[47*cos(u),19*sin(u)-16]],'#866069a8',.8);
  }
  drum(16,5,33,31,stone);drum(21,4,29,28,roof);
  for(let i=0;i<4;i++){
   const r=26-i*2.4,z=25+i*22;
   drum(z,22,r,r-2.4,i%2?red:wall);
   for(let j=0;j<3;j++){
    const theta=.64+j*.81+(i%2)*.24;
    const x=(r-1)*cos(theta),y=-z-6+r*.41*sin(theta);
    line(a,[[x-2,y],[x+2,y+.6]],'#57284746',1);
   }
  }
  function windowAt(x,y,w,h){
   a.fillStyle=ink;a.beginPath();a.roundRect(x-w/2,y-h,w,h,[w/2,w/2,0,0]);a.fill();
   a.fillStyle=blend(a,x,y-h,x,y,'#ee9a49','#fff5b8','#ef9c44');
   a.beginPath();a.roundRect(x-w/2+2,y-h+2,w-4,h-4,[w/2,w/2,0,0]);a.fill();
   line(a,[[x,y-1],[x,y-h+1]],ink,1);
   line(a,[[x-w/2,y-5],[x+w/2,y-5]],ink);
   line(a,[[x-w/2-1,y],[x+w/2+1,y]],gold,1.7);
  }
  windowAt(-6,-14,15,24);windowAt(5,-64,9,13);windowAt(-4,-87,8,12);
  for(let i=0;i<3;i++)drum(108+i*4,4,17+i*3,20+i*3,i===2?brass:roof);
  drum(120,4,26,26,roof);
  drum(124,21,14,14,['#774358','#ffb755','#fff8cd','#ffcf68','#844441']);
  for(let i=0;i<=6;i++){
   const f=i*PI/6,x=14*cos(f),y=5.75*sin(f);
   line(a,[[x,y-124],[x,y-145]],ink,2.6);
   line(a,[[x-.6,y-124],[x-.6,y-145]],gold,.8);
  }
  for(let i=0;i<13;i++){
   const f=i*PI/12,x=25*cos(f),y=10*sin(f);
   line(a,[[x,y-123],[x,y-134]],ink,1.45);
  }
  for(const z of [129,134])line(a,Array.from({length:29},(_,i)=>[25*cos(i*PI/28),10*sin(i*PI/28)-z]),z===134?gold:ink,1.7);
  drum(145,3,19,19,brass);
  drum(148,6,19,13,roof);drum(154,7,13,4,roof);drum(161,3,4,4,brass);
  line(a,[[0,-164],[0,-177]],ink,2);oval(a,0,-176,2.6,2.6,gold);
 }
 function lighthouse(){return bake('tower',176,226,tower);}
 world.beacon=function(x,y,t,s,still){
  const time=still?0:t*.001;
  g.save();g.translate(x,y);g.scale(zoom,zoom);
  g.drawImage(lighthouse(),-88,-192,176,226);
  if(s.lamps>.02){
   for(const [h,r,power] of [[136,65,1.2],[28,56,.8],[-65,78,.5]])
    world.lit.push({kind:'wall',warm:true,x,y:y-h*zoom,rx:r*zoom,ry:r*zoom,power:s.lamps*power});
  }
  light(g,0,-136,37,33,'#ffbe50',.16+.69*s.lamps);
  light(g,still?0:8*sin(time),-136,9,12,'#fff7c9',.88);
  light(g,-6,-25,22,32,'#ffb558',s.lamps*.61);
  g.restore();
 };
 function current(a){
  // Seamless wavelets shared across the whole visible coast.
  for(let i=0;i<500;i++){
   const x=(i*97.4)%480,y=(i*57.239)%240,w=3+22*sin(i*123)**4;
   a.globalAlpha=.12+.44*sin(i*123.4)**2;
   for(const dx of x+w>480?[0,-480]:[0]){
    const u=x+dx;
    line(a,[[u,y],[u+.34*w,y-1],[u+.72*w,y+.2],[u+w,y-.6]],i%3?'#b9fff7':'#0c5575',.6+sin(i*8)**2);
   }
  }
 }
 function surface(a,t,level){
  const texture=bake('current',480,240,current);
  for(let layer=0;layer<=(level?1:0);layer++){
   const [ox,oy]=P(60,32),w=480*zoom*(1+.45*layer),h=w/2;
   const u=ox+t*(layer?-7:4)*zoom,v=oy+sin(t*.6)*4*zoom;
   a.globalAlpha=layer ? .36 : .58;
   for(let x=u-Math.ceil(u/w)*w;x<width;x+=w)
    for(let y=v-Math.ceil(v/h)*h;y<height;y+=h)a.drawImage(texture,x,y,w+.3,h+.3);
  }
  a.globalAlpha=1;
 }
 // A staircase following the actual coastline. Never tint the land or pond.
 function shoreline(W,lo,hi){
  const points=[];
  for(let y=lo;y<hi;y++){
   const edge=W.shoreX(y+.5);
   if(edge>=W.WIDTH)continue;
   if(points.length&&edge===points.at(-1)[0])points.pop();
   else points.push([edge,y]);
   points.push([edge,y+1]);
  }
  return points;
 }
 // Broken volcanic stone at the grassy edge. Sand and docks stay clear.
 function outcrop(a,seed){
  a.translate(36,31);
  for(let i=0;i<7;i++){
   const k=i*23+seed*12,x=17*sin(k),y=4*cos(k)+i-3;
   const r=5+8*cos(k*4)**2,h=r*(.35+.54*sin(k*2)**2);
   oval(a,x+1,y+3,r+3,r*.46,'#1234488c');
   const rim=Array.from({length:7},(_,j)=>{
    const f=turn*j/7,size=r*(1+.18*sin(k*j));
    return [x+size*cos(f),y+size*.49*sin(f)];
   });
   const top=rim.map(([u,v])=>[x+(u-x)*.7-1,y-h+(v-y)*.8]);
   for(let j=0;j<4;j++)face(a,[rim[j],rim[j+1],top[j+1],top[j]],j<2?'#514558':'#776478','#4f435b',.55);
   face(a,top,i%3?'#ac9596':'#858578','#796574',.55);
   line(a,top.slice(2,5),'#f2cbab',.76);
   if(i%3===0)for(let n=0;n<5;n++){
    const dx=(n-2)*3;
    face(a,[[x,y-h],[x+dx*.6-2,y-h-4],[x+dx,y-h-6-5*cos(k+n)**2]],n%2?'#86905c':'#476a5c',null);
   }
  }
 }
 function rockFields(lo,hi){
  for(let j=lo;j<hi;j++){
   const edge=W.shoreX(j+.5),next=W.shoreX(j+1.5);
   if(W.surface(edge-.1,j+.5)!=='grass')continue;
   const [x,y]=P(edge,j+.5);
   if(x<-170*zoom||x>width+170*zoom||y<-130*zoom||y>height+130*zoom)continue;
   const count=3+3*Math.abs(next-edge);
   for(let i=0;i<count;i++){
    const u=i<3?edge:edge+(i-2.5)*Math.sign(next-edge)/3;
    const v=i<3?j+(i+.5)/3:j+1;
    const k=j*41+i*17;
    const [cx,cy]=P(u+.05+.08*cos(k),v+.05*sin(k));
    const z=zoom*(.64+.46*sin(k)**2);
    g.drawImage(bake('rock'+(k%5),72,50,a=>outcrop(a,k%5)),cx-36*z,cy-31*z,72*z,50*z);
   }
  }
 }
 world.shoreline=shoreline;
 world.ocean=function(t,s,w,level,still,b){
  if(W.sceneId!=='city'||b.maxX<60)return;
  const lo=Math.max(0,b.minY),hi=Math.min(W.HEIGHT,b.maxY);
  const coast=shoreline(W,lo,hi);
  if(!coast.length||!coast.some(([x])=>x<b.maxX))return;
  const time=still?0:t*.001,{moon,dawn,dusk,clear}=world.sky(s,w);
  g.save();g.beginPath();
  for(const [x,y] of coast)g.lineTo(...P(x,y));
  g.lineTo(...P(W.WIDTH,hi));g.lineTo(...P(W.WIDTH,lo));g.closePath();g.clip();
  // Anchor the depth ramp to the actual shore, never to the camera.
  // Four samples per tile, bilinearly filtered by the canvas.
  const depth=bake('depth',2*W.WIDTH,2*W.HEIGHT,a=>{
   for(let j=0;j<W.HEIGHT*4;j++){
    const v=j/4;
    const edge=(W.shoreX(v-.6)+2*W.shoreX(v)+W.shoreX(v+.6))/4;
    const r=a.createLinearGradient(2*edge,0,2*edge+17,0);
    r.addColorStop(0,'#88f2ceaa');r.addColorStop(.15,'#24c7bcad');
    r.addColorStop(.46,'#157ea7ad');r.addColorStop(.85,'#275795bc');r.addColorStop(1,'#283e81c9');
    a.fillStyle=r;a.fillRect(0,j/2,2*W.WIDTH,.5);
   }
  });
  g.save();g.transform(48*zoom,24*zoom,-48*zoom,24*zoom,...P(0,0));
  g.drawImage(depth,0,0,W.WIDTH,W.HEIGHT);g.restore();
  surface(g,time,level);
  g.globalCompositeOperation='screen';
  const warm=Math.min(1,dawn+dusk);
  const color=moon>.4?'#78ccff':warm>.3?'#ffb36c':'#b9f9ff';
  for(let j=lo;j<hi;j++){
   const edge=W.shoreX(j+.5),[u,v]=P(edge+.32,j+.5);
   if(u<-150*zoom||u>width+150*zoom||v<-90*zoom||v>height+90*zoom)continue;
   light(g,u,v,98*zoom,61*zoom,'#5aeccd',.21+.065*sin(j*4+time));
   const wave=sin(j*.94+time*1.25);
   const pts=[];
   for(let k=0;k<=10;k++){
    const f=k/10;
    pts.push(P(edge+(j<32 ? .63 : .28)+.16*wave+.055*sin(j*4+f*6+time*2),j+f));
   }
   line(g,pts,'#b9fff49c',1.6*zoom);
  }
  // Broken paths of sun and moon light in world coordinates.
  const n=level===2?95:level?56:32;
  for(let j=Math.floor(lo/8)*8;j<=hi;j+=8){
   const [u,v]=P(W.shoreX(j)+5.2+sin(j)*1.8,j);
   if(u<-300*zoom||u>width+300*zoom||v<-260*zoom||v>height+260*zoom)continue;
   light(g,u,v,188*zoom,274*zoom,color,(.22+.2*warm+.18*moon)*clear);
   for(let i=0;i<n;i++){
    const k=i*43.36+j,f=sin(k*2.24),phase=sin(time*1.55+k);
    const cx=u+(sin(k*7)*cos(k*5)*135+phase*9)*zoom,cy=v+(f*202+sin(k+time)*3)*zoom;
    const r=(1.4+13*phase**2)*(1.1-.6*f*f)*zoom;
    g.globalAlpha=clear*(.11+.8*phase**4)*(1-f*f);
    oval(g,cx,cy,r,.85*zoom,color);
    if(i%6===0&&phase>.72)oval(g,cx,cy,zoom,5*zoom,color);
   }
   g.globalAlpha=1;
  }
  g.globalCompositeOperation='source-over';
  const tower=W.objects.find(o=>o.kind==='lighthouse'&&o.offshore);
  if(tower){
  const [u,v]=P(tower.x,tower.y);
  if(u>-130*zoom&&u<width+130*zoom&&v>-240*zoom&&v<height+210*zoom){
   g.save();g.translate(u,v);g.scale(zoom,zoom);
   light(g,0,5,95,45,'#092439',.91);mirror(g,lighthouse(),88,192,time,.53,level);
   ripples(g,time,58,25);
   light(g,0,78,24,84,'#ffad51',s.lamps*.58);
   if(s.lamps>.02)for(let i=0;i<16;i++){
    const f=i/16,phase=sin(time*2+i*19);
    g.globalAlpha=s.lamps*(.4+.35*phase)*(1-f);
    oval(g,phase*7,33+75*f,3+(1-f)*9,.9,'#ffdc8a');
   }
   g.restore();
  }
 }
 g.restore();
  rockFields(lo,hi);
 };
})(globalThis);
