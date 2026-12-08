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
  const fit=cosmetics?.fit(look,r.angle)||{forward,facing,face:Math.max(0,forward),noseX:facing*.87,mouthX:facing*.74,ears:[-1,1].map(side=>({side,x:side*forward*.91,y:.13,visibility:1,depth:-side*facing})),hairTop:1.13,hairWidth:1.015,hairBack:1.12,hatLift:0,browVisibility:1,neckVisibility:Math.max(0,forward),hatBrimWidth:1.075};
  function opacity(alpha,fn){if(alpha<=.001)return;ctx.save();try{ctx.globalAlpha=(Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1)*Math.min(1,alpha);fn();}finally{ctx.restore();}}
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
   stroke([a,e],H*.067,skin.suit);
   stroke([e,h],H*.048,skin.skin,skin.shadow);
   ellipse(h.x,h.y,H*.025,H*.037,shade(h.x,h.y,H*.03,H*.04,skin.light,skin.shadow),skin.shadow);
   if(look.wrist){const wx=e.x+(h.x-e.x)*.82,wy=e.y+(h.y-e.y)*.82;ctx.save();try{ctx.translate(wx,wy);ctx.rotate(Math.atan2(h.y-e.y,h.x-e.x)+Math.PI/2);ellipse(0,0,H*.028,H*.009,look.wrist.color,ink,H*.002);}finally{ctx.restore();}}
  }
  function leg(s){
   const a=j[s+'Hip'],k=j[s+'Knee'],f=j[s+'Foot'];
   const cuff={x:f.x,y:f.y-H*.042};
   stroke([a,k],H*.092,skin.bottom);
   stroke([k,cuff],H*.074,skin.bottom);
   const sx=f.x+facing*H*.018,sy=f.y-H*.028;
   ctx.save();ctx.translate(sx,sy);ctx.rotate(-facing*(r.feet[s].pitch||0));ctx.translate(-sx,-sy);
   const rw=H*Math.hypot(.046*forward,.071*facing),sole=H*.009;
   // Ankle is above the sole; no rounded trouser cap below the foot.
   ellipse(sx,sy+H*.018,rw,H*.014,'#30283c',ink,H*.003);
   ellipse(sx,sy-H*.003,rw,H*.023,shade(sx,sy,rw,H*.03,skin.shoe,skin.shoeDark),ink,H*.004);
   ctx.beginPath();ctx.moveTo(sx-rw*.77,sy+sole);ctx.quadraticCurveTo(sx,sy+sole*1.4,sx+rw*.77,sy+sole);ctx.strokeStyle=skin.shoeDark;ctx.lineWidth=H*.004;ctx.stroke();ctx.restore();
  }
  const order=(part)=>['left','right'].sort((a,b)=>j[a+part].depth-j[b+part].depth);
  function torso(){
   const cx=j.pelvis.x,top=j.neck.y+H*.024,bot=j.pelvis.y+H*.038;
   const shoulderX=(j.leftShoulder.x+j.rightShoulder.x)/2,topX=shoulderX,midX=(topX+cx)/2;
   const half=H*Math.hypot(.085*facing,.150*forward),w=half,mid=(top+bot)/2;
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
  const h=j.head,R=r.headRadius,ry=R*1.11;
  function longHair(){ellipse(h.x-facing*R*.14,h.y+R*.48,R*.99,R*fit.hairBack,shade(h.x,h.y,R,R,look.hair.light,look.hair.color),ink);}
  if(look.hair?.style==='long')longHair();
  const legs=order('Foot'),arms=order('Shoulder');
  leg(legs[0]);leg(legs[1]);arm(arms[0]);torso();arm(arms[1]);
  ellipse(j.neck.x,j.neck.y-H*.016,H*.032,H*.061,shade(j.neck.x,j.neck.y,H*.037,H*.047,skin.skin,skin.shadow),skin.shadow);
  if(look.hair?.style==='long')opacity(1-fit.face,longHair);
  // Fixed head silhouette: no scaling, warping or frame-dependent crop.
  const ear=e=>opacity(e.visibility,()=>{
   const ex=h.x+e.x*R,ey=h.y+e.y*R;
   ellipse(ex,ey,R*.115,R*.18,skin.skin,skin.shadow);
   ellipse(ex,ey+R*.015,R*.056,R*.09,skin.shadow);
   if(look.ear)ellipse(ex,ey+R*.15,R*.047,R*.055,look.ear.color,ink,H*.002);
  });
  // The far ear belongs behind the skull; the near ear stays on its surface.
  // At axial views both ears sit behind the skull; transition at the side seam.
  for(const e of fit.ears)if(e.depth<=0)ear(e);
  ctx.beginPath();ctx.moveTo(h.x,h.y-ry);ctx.bezierCurveTo(h.x+R*.84,h.y-ry,h.x+R*1.10,h.y-ry*.40,h.x+R*.97,h.y+ry*.12);ctx.bezierCurveTo(h.x+R*.84,h.y+ry*.65,h.x+R*.42,h.y+ry,h.x,h.y+ry);ctx.bezierCurveTo(h.x-R*.42,h.y+ry,h.x-R*.84,h.y+ry*.65,h.x-R*.97,h.y+ry*.12);ctx.bezierCurveTo(h.x-R*1.10,h.y-ry*.40,h.x-R*.84,h.y-ry,h.x,h.y-ry);ctx.closePath();ctx.fillStyle=shade(h.x,h.y,R,ry,skin.light,skin.shadow);ctx.fill();ctx.strokeStyle=skin.shadow;ctx.lineWidth=H*.004;ctx.stroke();
  if(look.hair){
   const item=look.hair,sections=[];
   for(let i=0;i<=32;i++){const y=-1.015+i*(1.965/32);sections.push({y,...cosmetics.hairSection(fit,y)});}
   ctx.beginPath();ctx.moveTo(h.x+sections[0].left*R,h.y+sections[0].y*R);
   for(const v of sections.slice(1))ctx.lineTo(h.x+v.left*R,h.y+v.y*R);
   for(const v of sections.slice().reverse())ctx.lineTo(h.x+v.right*R,h.y+v.y*R);
   ctx.closePath();ctx.fillStyle=shade(h.x,h.y-R*.45,R,R,item.light,item.color);ctx.fill();
  }
  for(const e of fit.ears)if(e.depth>0)ear(e);
  if(look.hat){
   const hat=cosmetics.hatGeometry(fit),cy=h.y+hat.crownY*R,by=h.y+hat.brimY*R;
   ellipse(h.x,cy,R*hat.crownWidth,R*hat.crownHeight,shade(h.x,cy,R,R*.4,look.hat.light,look.hat.color),ink);
   ellipse(h.x+facing*R*.07,by,R*hat.brimWidth,R*hat.brimHeight,look.hat.color,ink);
  }
  // Facial landmarks are points on a sphere, projected at the same yaw as the body.
  // At oblique angles the far eye naturally narrows or disappears.
  const lenses=[];
  for(const offset of [-.43,.43]){
   const a=yaw+offset,vis=Math.max(0,Math.cos(a)),lens=cosmetics?.lens(r.angle,offset)||{x:Math.sin(a)*.91,y:.075,width:.165*Math.sqrt(vis),visibility:vis};if(lens.visibility<=.001)continue;
   const ex=h.x+lens.x*R,ey=h.y+lens.y*R;
   const ew=R*lens.width,eh=R*.202;lenses.push({x:ex,y:ey,w:ew,h:eh,visibility:lens.visibility});
   opacity(lens.visibility,()=>{
   ellipse(ex,ey,ew,eh,'#fff8f3',skin.shadow,H*.0035);
   ellipse(ex+facing*ew*.12,ey,ew*.68,eh*.83,skin.eye);
   ellipse(ex+facing*ew*.12,ey,ew*.36,eh*.52,'#34263d');
   ellipse(ex-ew*.22,ey-eh*.34,ew*.25,eh*.22,'#fff');
   ctx.beginPath();ctx.moveTo(ex-ew*.93,ey-eh*.95);
   ctx.quadraticCurveTo(ex,ey-eh*1.30,ex+ew*.9,ey-eh*.95);
   ctx.strokeStyle=skin.brow;ctx.lineWidth=H*.0045;opacity(fit.browVisibility,()=>ctx.stroke());
   const cheekY=ey+R*.27;
   ellipse(ex,cheekY,R*.095*Math.sqrt(vis),R*.045,'rgba(207,112,123,.20)');
   });
  }
  if(look.glasses&&lenses.length){
   // Connect the inner rim edges, not the pupils; keep the bridge off the eyes.
   if(lenses.length===2){
    const [a,b]=lenses.slice().sort((a,b)=>a.x-b.x);
    const left=a.x+a.w*1.45,right=b.x-b.w*1.45;
    if(right>left)opacity(Math.min(a.visibility,b.visibility),()=>stroke([{x:left,y:a.y},{x:right,y:b.y}],H*.004,look.glasses.color,null));
   }
   for(const e of lenses)opacity(e.visibility,()=>ellipse(e.x,e.y,e.w*1.45,e.h*1.28,'rgba(203,180,235,.16)',look.glasses.color,H*.005));
  }
  if(look.neck)opacity(fit.neckVisibility,()=>{const a=r.anchors.neck;ctx.beginPath();ctx.moveTo(a.x-H*.04,a.y+H*.015);ctx.quadraticCurveTo(a.x,a.y+H*.09,a.x+H*.04,a.y+H*.015);ctx.strokeStyle=look.neck.color;ctx.lineWidth=H*.006;ctx.stroke();ellipse(a.x,a.y+H*.062,H*.012,H*.015,look.neck.color,ink,H*.002);});
  const profileVisibility=Math.max(fit.face,Math.max(0,1-Math.abs(forward+.05)/.30)*.85);
  opacity(profileVisibility,()=>{
   const nx=h.x+fit.noseX*R,ny=h.y+R*.30;
   ellipse(nx,ny,R*(.048+.015*Math.abs(facing)),R*.04,skin.skin,skin.shadow,H*.0025);
   const mx=h.x+fit.mouthX*R,my=h.y+R*.49,mw=R*(.035+.075*Math.sqrt(Math.max(0,forward)));
   ctx.beginPath();ctx.moveTo(mx-mw,my);ctx.quadraticCurveTo(mx,my+R*.035,mx+mw,my);
   ctx.lineWidth=H*.0048;ctx.strokeStyle='#9b626e';ctx.stroke();
  });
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
