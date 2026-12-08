'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const cosmetics=require('../public/party-lab/avatar-cosmetics-22');
const base=require('../public/party-lab/avatar-base-renderer-22');
test('cosmetic catalog filters wrong slots, unknown items and character restrictions',()=>{
 assert.equal(cosmetics.slots.length,11);
 for(const character of ['gece','golge']){
  const sample=cosmetics.sample(character),resolved=cosmetics.resolve(character,sample);
  assert.equal(Object.keys(resolved).length,11);
  assert.ok(Object.isFrozen(resolved));
  assert.equal(resolved.hair.character,character);
 }
 assert.equal(Object.keys(cosmetics.resolve('golge',{hair:'g22-hair-test',hat:'22-eye-test',eye:'unknown'})).length,0);
 assert.equal(Object.keys(cosmetics.resolve('gece',null)).length,0);
});
test('all preview cosmetics follow identical rig and preserve canvas stack across poses',()=>{
 let depth=0,draws=0;
 const noop=()=>{};
 const ctx=new Proxy({save(){depth++},restore(){depth--},createRadialGradient:()=>({addColorStop:noop}),ellipse(...args){assert.ok(args.every(Number.isFinite));draws++}},{get:(o,k)=>k in o?o[k]:noop});
 for(const character of ['gece','golge'])for(const dir of base.directions)for(const mode of ['idle','walk','run'])for(let f=0;f<8;f++){
  const options={character,dir,mode,phase:f/8,height:150};
  const plain=base.render(ctx,options),dressed=base.render(ctx,{...options,selection:cosmetics.sample(character)});
  assert.deepEqual(plain.joints,dressed.joints);
  assert.deepEqual(plain.anchors,dressed.anchors);
  assert.equal(plain.headRadius,dressed.headRadius);
  assert.equal(depth,0);
 }
 assert.ok(draws>1000);
});

test('head fitting, occlusion and lens geometry vary continuously through a complete turn',()=>{
 for(const character of ['gece','golge']){
  const look=cosmetics.resolve(character,cosmetics.sample(character));
  const withoutHat=cosmetics.fit({...look,hat:null},0),withHat=cosmetics.fit(look,0);
  assert.ok(withHat.hairTop<withoutHat.hairTop&&withHat.hatLift>0);
  let previous=null;
  for(let i=0;i<=720;i++){
   const angle=i*Math.PI/360,f=cosmetics.fit(look,angle),l=cosmetics.lens(angle,.43),r=cosmetics.lens(angle,-.43);
   const values=[f.face,f.neckVisibility,...f.ears.map(e=>e.visibility),l.visibility,r.visibility];
   assert.ok(values.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
   assert.ok([l.width,r.width].every(x=>Number.isFinite(x)&&x>=0));
   if(previous)assert.ok(values.every((x,j)=>Math.abs(x-previous[j])<.1));
   previous=values;
  }
  assert.equal(cosmetics.fit(look,Math.PI).face,0);
 }
});
test('accessory drawing restores transparency and rotation state at intermediate angles',()=>{
 let calls=0;
 const stack=[],noop=()=>{};
 const obj={globalAlpha:.8,save(){stack.push(this.globalAlpha)},restore(){assert.ok(stack.length>0);this.globalAlpha=stack.pop()},createRadialGradient:()=>({addColorStop:noop})};
 for(const name of ['ellipse','rotate','translate','moveTo','lineTo','bezierCurveTo','quadraticCurveTo'])obj[name]=(...args)=>{assert.ok(args.every(Number.isFinite));calls++};
 const ctx=new Proxy(obj,{get:(o,k)=>k in o?o[k]:noop});
 for(const character of ['gece','golge'])for(let i=0;i<128;i++){
  const options={character,dir:'front',mode:'run',phase:i/128,motion:{angle:i*Math.PI/64,run:1,walk:0},height:150,selection:cosmetics.sample(character)};
  base.render(ctx,options);assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,.8);
 }
 assert.ok(calls>1000);
});

test('preview product manifests are character-specific, versioned and not sellable',()=>{
 for(const ch of ['gece','golge']){
  const m=cosmetics.manifest(ch);
  assert.equal(m.rigVersion,22);assert.equal(m.commerce,false);assert.equal(m.mode,'preview');
  assert.equal(m.items.length,11);
  assert.ok(m.items.every(i=>i.commerce===false&&i.status==='preview'&&i.rigVersion===22));
  assert.ok(m.items.every(i=>i.character===ch||i.character==='both'));
  for(const slot of cosmetics.slots)assert.equal(cosmetics.available(ch,slot).length,1);
 }
});
test('explicit selection preserves other slots, refuses cross-character items and never mutates source',()=>{
 const a=cosmetics.sample('gece'),b=cosmetics.sample('golge');
 const next=cosmetics.select('gece',a,'hair',null);
 assert.equal(next.hair,undefined);assert.equal(a.hair,'g22-hair-test');assert.equal(b.hair,'s22-hair-test');
 assert.equal(next.top,a.top);assert.ok(Object.isFrozen(next));
 assert.deepEqual(cosmetics.select('gece',next,'hair','g22-hair-test'),a);
 assert.throws(()=>cosmetics.select('gece',a,'hair','s22-hair-test'));
 assert.throws(()=>cosmetics.select('gece',a,'hat','22-eye-test'));
 assert.throws(()=>cosmetics.select('gece',a,'unknown',null));
});

test('ear placement remains on the skull and continuous at intermediate directions',()=>{
 let previous=null;
 for(let i=0;i<=720;i++){
  const f=cosmetics.fit({},i*Math.PI/360);
  for(const e of f.ears)if(e.visibility>.95)assert.ok(Math.abs(e.x)<=1.05);
  if(previous)for(let j=0;j<2;j++)assert.ok(Math.abs(f.ears[j].x-previous.ears[j].x)<.02);
  previous=f;
 }
 const front=cosmetics.fit({},0),side=cosmetics.fit({},Math.PI/2);
 assert.ok(front.ears.every(e=>e.visibility===1));
 assert.ok(side.ears.some(e=>e.visibility===1&&Math.abs(e.x)>.4));
 assert.ok(side.ears.some(e=>e.visibility===0));
});
test('48-pose review sheet keeps model geometry inside its cell at every animation phase',()=>{
 const noop=()=>{},stack=[];let x=0,y=0,angle=0,minY=Infinity,maxY=-Infinity,minX=Infinity,maxX=-Infinity;
 function point(a,b){const px=x+a*Math.cos(angle)-b*Math.sin(angle),py=y+a*Math.sin(angle)+b*Math.cos(angle);minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);}
 const ctx=new Proxy({globalAlpha:1,save(){stack.push([x,y,angle,this.globalAlpha])},restore(){[x,y,angle,this.globalAlpha]=stack.pop()},translate(a,b){x+=a*Math.cos(angle)-b*Math.sin(angle);y+=a*Math.sin(angle)+b*Math.cos(angle)},rotate(a){angle+=a},createRadialGradient:()=>({addColorStop:noop}),ellipse(a,b,rx,ry){for(let i=0;i<32;i++)point(a+rx*Math.cos(i*Math.PI/16),b+ry*Math.sin(i*Math.PI/16))},moveTo:point,lineTo:point,quadraticCurveTo(...p){for(let i=0;i<p.length;i+=2)point(p[i],p[i+1])},bezierCurveTo(...p){for(let i=0;i<p.length;i+=2)point(p[i],p[i+1])}},{get:(o,k)=>k in o?o[k]:noop});
 for(const character of ['gece','golge'])for(const dir of base.directions)for(const mode of ['idle','walk','run'])for(let f=0;f<8;f++){
  minX=minY=Infinity;maxX=maxY=-Infinity;
  base.render(ctx,{character,dir,mode,phase:f/8,height:122,x:128,y:151,selection:cosmetics.sample(character)});
  assert.ok(minX>3&&maxX<253);
  assert.ok(minY>19&&maxY<169);
  assert.equal(stack.length,0);
 }
});

test('shoe soles remain above the foot plus a small sole margin at every yaw and phase',()=>{
 const noop=()=>{},soles=[],stack=[];let tx=0,ty=0,angle=0;
 const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop:noop}),
  save(){stack.push([tx,ty,angle]);},restore(){[tx,ty,angle]=stack.pop();},
  translate(x,y){tx+=Math.cos(angle)*x-Math.sin(angle)*y;ty+=Math.sin(angle)*x+Math.cos(angle)*y;},
  rotate(a){angle+=a;},beginPath(){this.points=[];},
  moveTo(x,y){this.points.push([x,y]);},lineTo(x,y){this.points.push([x,y]);},
  quadraticCurveTo(x,y,a,b){this.points.push([x,y],[a,b]);},
  stroke(){if(Math.abs(this.lineWidth-180*.008)<1e-9&&this.points?.length===2)soles.push(this.points.map(([x,y])=>ty+Math.sin(angle)*x+Math.cos(angle)*y));}
 },{get:(o,k)=>k in o?o[k]:noop});
 for(const character of ['gece','golge'])for(const dir of base.directions)for(const mode of ['idle','walk','run'])for(let f=0;f<32;f++){
  soles.length=0;const h=180,pose=base.render(ctx,{character,dir,mode,phase:f/32,height:h,shadow:false});
  const feet=[pose.joints.leftFoot,pose.joints.rightFoot].sort((a,b)=>a.depth-b.depth);
  assert.equal(soles.length,2);
  for(let i=0;i<2;i++)assert.ok(Math.max(...soles[i])+h*.004<=feet[i].y+h*.005);
  assert.equal(stack.length,0);
 }
});

test('solid hair coverage leaves profile face clear and hat touches skull',()=>{
 for(const ch of ['gece','golge']){
  const look=cosmetics.resolve(ch,cosmetics.sample(ch));
  for(let i=0;i<=720;i++){
   const fit=cosmetics.fit(look,i*Math.PI/360);
   for(let j=0;j<=32;j++){
    const y=-1.015+j*1.965/32,section=cosmetics.hairSection(fit,y);
    assert.ok(Number.isFinite(section.left)&&Number.isFinite(section.right)&&section.left<=section.right);
    assert.ok(section.left>=-1.016&&section.right<=1.016);
   }
   const h=cosmetics.hatGeometry(fit);assert.ok(h.brimY+h.brimHeight>-.96);
   assert.ok(h.crownY+h.crownHeight>h.brimY-h.brimHeight);
  }
  const front=cosmetics.hairSection(cosmetics.fit(look,0),.075);
  assert.ok(Math.abs(front.right-front.left)<1e-9);
  const side=cosmetics.hairSection(cosmetics.fit(look,Math.PI/2),.075);
  assert.ok(side.left>=-1e-9&&side.right>.8);
  const rear=cosmetics.hairSection(cosmetics.fit(look,Math.PI),.075);
  assert.ok(rear.left<-.8&&rear.right>.8);
 }
});

test('hair section edges move continuously even when passing the front and rear yaw seams',()=>{
 for(const ch of ['gece','golge']){
  const look=cosmetics.resolve(ch,cosmetics.sample(ch));
  for(let j=0;j<=32;j++){
   const y=-1.015+j*1.965/32;
   let prev=cosmetics.hairSection(cosmetics.fit(look,0),y);
   for(let i=1;i<=720;i++){
    const next=cosmetics.hairSection(cosmetics.fit(look,i*Math.PI/360),y);
    assert.ok(Math.abs(next.left-prev.left)<.025);
    assert.ok(Math.abs(next.right-prev.right)<.025);
    prev=next;
   }
  }
 }
});
