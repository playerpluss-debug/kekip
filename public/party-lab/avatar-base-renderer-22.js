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
 function render(ctx,{character='gece',dir='front',mode='idle',phase=0,height=200,x=0,y=0,guides=false,shadow=true,motion=null,selection=null,residentColors=null}={}){
  const base=skins[character];if(!base)throw Error('Unknown base avatar');
  let look=cosmetics?.resolve(character,selection)||{},skin=cosmetics?cosmetics.palette(base,look):{...base,brow:'#654650',bottom:base.suitDark,shoe:'#81788c',shoeDark:'#4d455d'};
  if(residentColors){
   const [top,bottom,hair]=residentColors;
   Object.assign(skin,{suit:top,suitDark:bottom,bottom,shoe:top,shoeDark:bottom});
   if(look.hair)look={...look,hair:{...look.hair,color:hair,light:top}};
  }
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
  // Tapered connected contours avoid round disconnected tube joints.
  function limb(a,b,c,r0,r1,r2,light,dark,outline=ink){
   const normal=(u,v)=>{const dx=v.x-u.x,dy=v.y-u.y,n=Math.hypot(dx,dy)||1;return {x:-dy/n,y:dx/n};};
   const n0=normal(a,b),n1=normal(b,c),len=Math.hypot(n0.x+n1.x,n0.y+n1.y);
   const n=len>.05?{x:(n0.x+n1.x)/len,y:(n0.y+n1.y)/len}:n0;
   const side=(v,k,d)=>({x:v.x+k.x*d,y:v.y+k.y*d});
   const A=side(a,n0,r0),B=side(b,n,r1),C=side(c,n1,r2),D=side(c,n1,-r2),E=side(b,n,-r1),F=side(a,n0,-r0);
   ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.quadraticCurveTo(B.x,B.y,C.x,C.y);ctx.lineTo(D.x,D.y);ctx.quadraticCurveTo(E.x,E.y,F.x,F.y);ctx.closePath();
   ctx.fillStyle=shade(b.x,b.y,H*.055,H*.16,light,dark);ctx.fill();ctx.strokeStyle=outline;ctx.lineWidth=H*.003;ctx.stroke();
  }
  function arm(s){
   const a=j[s+'Shoulder'],e=j[s+'Elbow'],h=j[s+'Hand'];
   const mix=(u,v,t)=>({x:u.x+(v.x-u.x)*t,y:u.y+(v.y-u.y)*t});
   const wrist=mix(e,h,.86),sleeve=mix(a,e,.62);
   limb(a,e,wrist,H*.031,H*.024,H*.017,skin.light,skin.shadow,skin.shadow);
   limb(a,mix(a,sleeve,.5),sleeve,H*.042,H*.038,H*.030,skin.suit,skin.suitDark);
   const angle=Math.atan2(h.y-e.y,h.x-e.x)-Math.PI/2;
   ctx.save();ctx.translate(h.x,h.y);ctx.rotate(angle);
   ctx.beginPath();ctx.moveTo(-H*.017,-H*.021);ctx.quadraticCurveTo(-H*.027,-H*.008,-H*.023,H*.013);ctx.quadraticCurveTo(-H*.015,H*.036,H*.006,H*.031);ctx.quadraticCurveTo(H*.024,H*.024,H*.023,H*.003);ctx.quadraticCurveTo(H*.028,-H*.011,H*.015,-H*.017);ctx.closePath();
   ctx.fillStyle=shade(0,0,H*.025,H*.035,skin.light,skin.shadow);ctx.fill();ctx.strokeStyle=skin.shadow;ctx.lineWidth=H*.003;ctx.stroke();ctx.restore();
   if(look.wrist){const wx=e.x+(h.x-e.x)*.82,wy=e.y+(h.y-e.y)*.82;ctx.save();try{ctx.translate(wx,wy);ctx.rotate(Math.atan2(h.y-e.y,h.x-e.x)+Math.PI/2);ellipse(0,0,H*.028,H*.009,look.wrist.color,ink,H*.002);}finally{ctx.restore();}}
  }
  function leg(s){
   const a=j[s+'Hip'],k=j[s+'Knee'],f=j[s+'Foot'];
   const cuff={x:f.x,y:f.y-H*.036};
   limb(a,k,cuff,H*.050,H*.037,H*.026,skin.bottom,skin.suitDark);
   const sx=f.x+facing*H*.022,sy=f.y-H*.026,rw=H*Math.hypot(.043*forward,.077*facing);
   const angle=-facing*(r.feet[s].pitch||0),soleRise=Math.max(0,rw*Math.abs(Math.sin(angle))+H*.024*Math.cos(angle)-H*.026);
   ctx.save();ctx.translate(sx,sy-soleRise);ctx.rotate(angle);
   const sign=facing<0?-1:1;
   ctx.beginPath();ctx.moveTo(-rw*.79,-H*.019);ctx.quadraticCurveTo(-rw*.40,-H*.040,rw*.05,-H*.029);ctx.quadraticCurveTo(rw*sign,-H*.025,rw,H*.007);ctx.lineTo(rw*.87,H*.020);ctx.lineTo(-rw*.85,H*.020);ctx.quadraticCurveTo(-rw,H*.006,-rw*.79,-H*.019);ctx.closePath();
   ctx.fillStyle=shade(0,0,rw,H*.034,skin.shoe,skin.shoeDark);ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=H*.004;ctx.stroke();
   ctx.beginPath();ctx.moveTo(-rw*.83,H*.015);ctx.lineTo(rw*.86,H*.015);ctx.strokeStyle=skin.shoeDark;ctx.lineWidth=H*.008;ctx.stroke();ctx.restore();
  }
  const order=(part)=>['left','right'].sort((a,b)=>j[a+part].depth-j[b+part].depth);
  function torso(){
   const cx=j.pelvis.x,cy=j.pelvis.y,top=j.neck.y+H*.015,bot=cy+H*.026;
   const topX=(j.leftShoulder.x+j.rightShoulder.x)/2;
   const w=H*Math.hypot(.092*facing,.151*forward),waist=H*Math.hypot(.076*facing,.107*forward);
   const mid=(top+bot)/2,midX=topX+(cx-topX)*.60;
   const sl=j.leftShoulder.y-j.rightShoulder.y;
   const sideTilt=sl*Math.sign(forward)*.25;
   ctx.beginPath();ctx.moveTo(topX-w*.31,top);
   ctx.bezierCurveTo(topX-w*.58,top+H*.010,topX-w*.94,top+H*.015+sideTilt,topX-w,top+H*.047+sideTilt);
   ctx.bezierCurveTo(topX-w*1.04,top+H*.081,midX-waist*.99,mid+H*.015,cx-waist,bot-H*.027);
   ctx.quadraticCurveTo(cx-waist*.82,bot+H*.007,cx,bot+H*.006);
   ctx.quadraticCurveTo(cx+waist*.82,bot+H*.007,cx+waist,bot-H*.027);
   ctx.bezierCurveTo(midX+waist*.99,mid+H*.015,topX+w*1.04,top+H*.081,topX+w,top+H*.047-sideTilt);
   ctx.bezierCurveTo(topX+w*.94,top+H*.015-sideTilt,topX+w*.58,top+H*.010,topX+w*.31,top);
   ctx.closePath();
   const material=ctx.createRadialGradient(topX-w*.35,top+H*.045,H*.008,midX,mid,w*1.5);
   material.addColorStop(0,skin.suit);material.addColorStop(.66,skin.suit);material.addColorStop(1,skin.suitDark);
   ctx.fillStyle=material;ctx.fill();ctx.lineWidth=H*.0025;ctx.strokeStyle=skin.suitDark;ctx.stroke();
   // A restrained curved collar and waist hem; no rigid central seam.
   ctx.beginPath();ctx.moveTo(topX-w*.29,top+H*.005);ctx.quadraticCurveTo(topX,top+H*.036,topX+w*.29,top+H*.005);
   ctx.lineWidth=H*.004;ctx.strokeStyle=skin.suitDark;ctx.stroke();
   ctx.beginPath();ctx.moveTo(cx-waist*.78,bot-H*.005);ctx.quadraticCurveTo(cx,bot+H*.005,cx+waist*.78,bot-H*.005);
   ctx.lineWidth=H*.003;ctx.strokeStyle=skin.suitDark;ctx.stroke();
  }
  ctx.save();try{ctx.translate(x,y);
  if(shadow)ellipse(0,H*.006,H*.155,H*.032,'rgba(25,16,38,.18)');
  const h=j.head,R=r.headRadius,ry=R*1.11;
  function longHair(){ellipse(h.x-facing*R*.14,h.y+R*.48,R*.99,R*fit.hairBack,shade(h.x,h.y,R,R,look.hair.light,look.hair.color),ink);}
  if(look.hair?.style==='long')longHair();
  const legs=order('Foot'),arms=order('Shoulder');
  leg(legs[0]);leg(legs[1]);arm(arms[0]);
  ellipse(j.neck.x,j.neck.y-H*.020,H*.043,H*.060,shade(j.neck.x,j.neck.y,H*.043,H*.060,skin.skin,skin.shadow),skin.shadow,H*.002);
  torso();arm(arms[1]);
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
  // View-dependent facial contour: temple, nose bridge, jaw and chin.
  // The radius is constant across movement phases; only yaw changes the profile.
  ctx.save();ctx.translate(h.x,h.y);
  const profile=Math.abs(facing)*Math.max(0,(forward+.38)/1.38),side=facing<0?-1:1;
  const jawShift=side*R*.17*Math.abs(facing),chinY=ry*.99;
  ctx.beginPath();ctx.moveTo(0,-ry);
  ctx.bezierCurveTo(R*.68,-ry,R*1.02,-ry*.56,R*.99,-ry*.13);
  ctx.bezierCurveTo(R*(.96+(side===1?profile*.09:0)),ry*.10,R*(.91+(side===1?profile*.08:0)),ry*.29,R*.79,ry*.49);
  ctx.bezierCurveTo(R*.63,ry*.77,jawShift+R*.31,chinY,jawShift,chinY);
  ctx.bezierCurveTo(jawShift-R*.31,chinY,-R*.63,ry*.77,-R*.79,ry*.49);
  ctx.bezierCurveTo(-R*(.91+(side===-1?profile*.08:0)),ry*.29,-R*(.96+(side===-1?profile*.09:0)),ry*.10,-R*.99,-ry*.13);
  ctx.bezierCurveTo(-R*1.02,-ry*.56,-R*.68,-ry,0,-ry);ctx.closePath();
  ctx.fillStyle=shade(0,0,R,ry,skin.light,skin.shadow);ctx.fill();ctx.strokeStyle=skin.shadow;ctx.lineWidth=H*.003;ctx.stroke();ctx.restore();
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
   const ew=R*lens.width,eh=R*.169;lenses.push({x:ex,y:ey,w:ew,h:eh,visibility:lens.visibility});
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
   ctx.beginPath();ctx.moveTo(nx-facing*R*.07,ny-R*.09);ctx.quadraticCurveTo(nx+facing*R*.045,ny-R*.005,nx+facing*R*.025,ny+R*.04);ctx.quadraticCurveTo(nx-facing*R*.018,ny+R*.065,nx-facing*R*.055,ny+R*.035);ctx.strokeStyle=skin.shadow;ctx.lineWidth=H*.0026;ctx.stroke();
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
