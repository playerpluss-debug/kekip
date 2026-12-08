/* KEKIP Avatar Core 22 — shared orthographic base model; character skins are data only. */
(function(root,factory){
 const core=typeof module==='object'&&module.exports?require('./avatar-core-shared.js'):root.KEKIPAvatarCore;
 const cosmetics=typeof module==='object'&&module.exports?require('./avatar-cosmetics-22.js'):root.KEKIPCosmetics22;
 const api=factory(core,cosmetics);if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPBaseAvatar=api;
})(globalThis,(core,cosmetics)=>{
 'use strict';
 const skins=Object.freeze({
  gece:Object.freeze({skin:'#eebda9',shadow:'#bd817f',light:'#ffe8d8',eye:'#9861bc',suit:'#9782a7',suitDark:'#574762'}),
  golge:Object.freeze({skin:'#e7b49d',shadow:'#b47b72',light:'#ffe1cc',eye:'#bd8436',suit:'#7d7b91',suitDark:'#48465a'})
 });
 function render(ctx,{character='gece',dir='front',mode='idle',phase=0,height=200,x=0,y=0,guides=false,shadow=true,motion=null,selection=null}={}){
  const base=skins[character];if(!base)throw Error('Unknown base avatar');
  const look=cosmetics?.resolve(character,selection)||{},skin=cosmetics?cosmetics.palette(base,look):{...base,brow:'#654650',bottom:base.suitDark,shoe:'#81788c',shoeDark:'#4d455d'};
  const r=core.rig(dir,mode,phase,height,motion),j=r.joints,H=height;
  const yaw=-r.angle,forward=Math.cos(yaw),facing=Math.sin(yaw),ink='#403449';
  const ellipse=(x,y,rx,ry,fill,stroke,width=H*.004)=>{
   ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);
   if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
  };
  const shade=(x,y,rx,ry,light,dark)=>{
   const g=ctx.createRadialGradient(x-rx*.35,y-ry*.45,0,x,y,Math.max(rx,ry)*1.22);
   g.addColorStop(0,light);g.addColorStop(.54,light);g.addColorStop(1,dark);return g;
  };
  function stroke(points,width,color,outline=ink){
   ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
   for(const p of points.slice(1))ctx.lineTo(p.x,p.y);
   ctx.lineCap='round';ctx.lineJoin='round';
   if(outline){ctx.lineWidth=width+H*.008;ctx.strokeStyle=outline;ctx.stroke()}
   ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  function arm(s){
   const a=j[s+'Shoulder'],e=j[s+'Elbow'],h=j[s+'Hand'];
   stroke([a,e],H*.068,skin.suit);
   stroke([e,h],H*.046,skin.skin,skin.shadow);
   ellipse(h.x,h.y,H*.031,H*.036,shade(h.x,h.y,H*.03,H*.04,skin.light,skin.shadow),skin.shadow);
   if(look.wrist){const wx=e.x+(h.x-e.x)*.82,wy=e.y+(h.y-e.y)*.82;ellipse(wx,wy,H*.028,H*.013,look.wrist.color,ink,H*.002);}
  }
  function leg(s){
   const a=j[s+'Hip'],k=j[s+'Knee'],f=j[s+'Foot'];
   stroke([a,k,f],H*.078,skin.bottom);
   const sx=f.x+facing*H*.018,sy=f.y-H*.020;
   const rw=H*(.046+.025*Math.abs(facing));
   ellipse(sx,sy+H*.010,rw,H*.021,'#30283c');
   ellipse(sx,sy-H*.006,rw,H*.029,shade(sx,sy,rw,H*.03,skin.shoe,skin.shoeDark),ink);
  }
  const order=(part)=>['left','right'].sort((a,b)=>j[a+part].depth-j[b+part].depth);
  function torso(){
   const cx=j.pelvis.x,top=j.neck.y+H*.024,bot=j.pelvis.y+H*.038;
   const shoulderX=(j.leftShoulder.x+j.rightShoulder.x)/2,topX=shoulderX,midX=(topX+cx)/2;
   const half=H*(.082+.067*Math.abs(forward)),w=half,mid=(top+bot)/2;
   ctx.beginPath();ctx.moveTo(topX-w*.46,top);
   ctx.bezierCurveTo(topX-w*.68,top,topX-w,top+H*.022,topX-w,top+H*.065);
   ctx.quadraticCurveTo(midX-w*.84,mid,cx-w*.68,bot-H*.018);
   ctx.quadraticCurveTo(cx,bot+H*.025,cx+w*.68,bot-H*.018);
   ctx.quadraticCurveTo(midX+w*.84,mid,topX+w,top+H*.065);
   ctx.bezierCurveTo(topX+w,top+H*.022,topX+w*.68,top,topX+w*.46,top);
   ctx.closePath();ctx.fillStyle=shade(midX,mid,w,H*.15,skin.suit,skin.suitDark);ctx.fill();
   ctx.lineWidth=H*.006;ctx.strokeStyle=ink;ctx.stroke();
   // Neutral fitted base suit; seam is a common layer, not a cosmetic product.
   ctx.beginPath();ctx.moveTo(topX-w*.40,top+H*.015);ctx.quadraticCurveTo(topX,top+H*.05,topX+w*.40,top+H*.015);
   ctx.lineWidth=H*.004;ctx.strokeStyle=skin.suitDark;ctx.stroke();
   if(forward>.15){ctx.beginPath();ctx.moveTo(topX+facing*w*.32,top+H*.06);ctx.lineTo(cx+facing*w*.32,bot-H*.025);ctx.lineWidth=H*.003;ctx.strokeStyle='rgba(50,35,60,.24)';ctx.stroke()}
  }
  ctx.save();try{ctx.translate(x,y);
  if(shadow)ellipse(0,H*.006,H*.155,H*.032,'rgba(25,16,38,.18)');
  const h=j.head,R=r.headRadius,ry=R*.96;
  if(look.hair?.style==='long'){ellipse(h.x-facing*R*.14,h.y+R*.48,R*.99,R*1.18,shade(h.x,h.y,R,R,look.hair.light,look.hair.color),ink);}
  const legs=order('Foot'),arms=order('Shoulder');
  leg(legs[0]);leg(legs[1]);arm(arms[0]);torso();arm(arms[1]);
  ellipse(j.neck.x,j.neck.y-H*.016,H*.044,H*.062,shade(j.neck.x,j.neck.y,H*.044,H*.062,skin.skin,skin.shadow),skin.shadow);
  // Fixed head silhouette: no scaling, warping or frame-dependent crop.
  const ear=(side)=>{
   const ex=h.x+side*Math.cos(yaw)*R*.94;
   ellipse(ex,h.y+R*.11,R*.115,R*.18,skin.skin,skin.shadow);
   ellipse(ex,h.y+R*.125,R*.056,R*.09,skin.shadow);
   if(look.ear)ellipse(ex,h.y+R*.27,R*.047,R*.055,look.ear.color,ink,H*.002);
  };
  // Ears belong to the sides of the skull; draw the distant ear before the skull.
  if(Math.abs(forward)>.22)ear(-1);if(Math.abs(forward)>.22)ear(1);
  ellipse(h.x,h.y,R,ry,shade(h.x,h.y,R,ry,skin.light,skin.shadow),skin.shadow,H*.006);
  if(Math.abs(facing)>.66){
   const ex=h.x-facing*R*.49;
   ellipse(ex,h.y+R*.13,R*.115,R*.17,skin.skin,skin.shadow);
   ellipse(ex,h.y+R*.14,R*.055,R*.085,skin.shadow);
   if(look.ear)ellipse(ex,h.y+R*.28,R*.048,R*.055,look.ear.color,ink,H*.002);
  }
  if(look.hair){
   const item=look.hair,cut=forward>0?.06:.45;
   ctx.beginPath();ctx.moveTo(h.x-R*.98,h.y+R*.06);
   ctx.bezierCurveTo(h.x-R*1.12,h.y-R*1.25,h.x+R*1.04,h.y-R*1.32,h.x+R*.99,h.y+R*.14);
   ctx.quadraticCurveTo(h.x+facing*R*.5,h.y-R*cut,h.x-R*.32,h.y-R*(.32+Math.max(0,forward)*.16));
   ctx.quadraticCurveTo(h.x-R*.72,h.y-R*.15,h.x-R*.98,h.y+R*.06);ctx.closePath();
   ctx.fillStyle=shade(h.x,h.y-R*.5,R,R,item.light,item.color);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=H*.005;ctx.stroke();
   if(forward<.0){ctx.beginPath();ctx.ellipse(h.x,h.y,R*.985,R*.95,0,0,Math.PI*2);ctx.fillStyle=shade(h.x,h.y,R,R,item.light,item.color);ctx.globalAlpha=Math.min(1,-forward*2);ctx.fill();ctx.globalAlpha=1;}
  }
  if(look.hat){const a=r.anchors.hat;ellipse(a.x,a.y+R*.07,R*.84,R*.32,shade(a.x,a.y,R,R*.4,look.hat.light,look.hat.color),ink);ellipse(a.x+facing*R*.13,a.y+R*.25,R*1.03,R*.17,look.hat.color,ink);}
  // Facial landmarks are points on a sphere, projected at the same yaw as the body.
  // At oblique angles the far eye naturally narrows or disappears.
  const lenses=[];
  for(const offset of [-.43,.43]){
   const a=yaw+offset,vis=Math.cos(a);if(vis<=.11)continue;
   const ex=h.x+Math.sin(a)*R*.91,ey=h.y+R*.075;
   const ew=R*.165*Math.sqrt(vis),eh=R*.202;lenses.push({x:ex,y:ey,w:ew,h:eh});
   ellipse(ex,ey,ew,eh,'#fff8f3',skin.shadow,H*.0035);
   ellipse(ex+facing*ew*.12,ey,ew*.68,eh*.83,skin.eye);
   ellipse(ex+facing*ew*.12,ey,ew*.36,eh*.52,'#34263d');
   ellipse(ex-ew*.22,ey-eh*.34,ew*.25,eh*.22,'#fff');
   ctx.beginPath();ctx.moveTo(ex-ew*.93,ey-eh*.95);
   ctx.quadraticCurveTo(ex,ey-eh*1.30,ex+ew*.9,ey-eh*.95);
   ctx.strokeStyle=skin.brow;ctx.lineWidth=H*.005;ctx.stroke();
   const cheekY=ey+R*.27;
   ellipse(ex,cheekY,R*.095*Math.sqrt(vis),R*.045,'rgba(207,112,123,.20)');
  }
  if(look.glasses&&lenses.length){for(const e of lenses)ellipse(e.x,e.y,e.w*1.45,e.h*1.28,'rgba(203,180,235,.16)',look.glasses.color,H*.005);if(lenses.length===2)stroke(lenses,H*.004,look.glasses.color,null);}
  if(look.neck&&forward>.05){const a=r.anchors.neck;ctx.beginPath();ctx.moveTo(a.x-H*.04,a.y+H*.015);ctx.quadraticCurveTo(a.x,a.y+H*.09,a.x+H*.04,a.y+H*.015);ctx.strokeStyle=look.neck.color;ctx.lineWidth=H*.006;ctx.stroke();ellipse(a.x,a.y+H*.062,H*.012,H*.015,look.neck.color,ink,H*.002);}
  if(forward>.08){
   const nx=h.x+facing*R*.88,ny=h.y+R*.30;
   ellipse(nx,ny,R*.052,R*.035,skin.shadow);
   const mx=h.x+facing*R*.81,my=h.y+R*.49,mw=R*.11*Math.sqrt(forward);
   ctx.beginPath();ctx.moveTo(mx-mw,my);ctx.quadraticCurveTo(mx,my+R*.065,mx+mw,my);
   ctx.lineWidth=H*.0048;ctx.strokeStyle='#9b626e';ctx.stroke();
  }
  if(guides){
   ctx.strokeStyle='#b98bf0';ctx.lineWidth=Math.max(1,H*.004);ctx.setLineDash([4,3]);
   ctx.strokeRect(h.x-R,h.y-ry,R*2,ry*2);ctx.setLineDash([]);
   for(const p of Object.values(j))ellipse(p.x,p.y,Math.max(1,H*.009),Math.max(1,H*.009),'#f5dc85');
   for(const s of ['left','right']){const p=j[s+'Foot'];ellipse(p.x,p.y,H*.016,H*.016,r.feet[s].planted?'#74dca9':'#e8a67f')}
  }
  return r;}finally{ctx.restore();}
 }
 return Object.freeze({render,skins,directions:core.directions});
});
