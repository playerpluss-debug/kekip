/* KEKIP 22 — shared base-model renderer, art approval candidate. */
(function(root,factory){
 const core=typeof module==='object'&&module.exports?require('./avatar-core-shared.js'):root.KEKIPAvatarCore;
 const api=factory(core);if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPBaseAvatar=api;
})(globalThis,core=>{
 'use strict';
 const skins=Object.freeze({
  gece:Object.freeze({skin:'#edbcaa',shadow:'#b98283',light:'#ffe4d3',eye:'#9b64bd',suit:'#82728e',suitDark:'#52475f'}),
  golge:Object.freeze({skin:'#e5b5a2',shadow:'#af7e79',light:'#ffe1c9',eye:'#c28a3f',suit:'#716e81',suitDark:'#484858'})
 });
 function render(ctx,{character='gece',dir='front',mode='idle',phase=0,height=200,x=0,y=0,guides=false}={}){
  const skin=skins[character];if(!skin)throw Error('Unknown base avatar');
  const r=core.rig(dir,mode,phase,height),j=r.joints,H=height;
  const facing=-Math.sin(r.angle),front=Math.cos(r.angle);
  const ellipse=(x,y,rx,ry,fill,stroke,width=H*.008)=>{
   ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);
   if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
  };
  const limb=(points,w,color)=>{
   ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);
   ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=w+H*.014;ctx.strokeStyle='#403649';ctx.stroke();
   ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
  };
  const poly=(points,fill)=>{
   ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#403649';ctx.lineWidth=H*.008;ctx.stroke();
  };
  const gradient=(cx,cy,rx,ry,light,dark)=>{
   const g=ctx.createRadialGradient(cx-rx*.35,cy-ry*.45,0,cx,cy,Math.max(rx,ry)*1.18);g.addColorStop(0,light);g.addColorStop(1,dark);return g;
  };
  const sideOrder=['left','right'].sort((a,b)=>j[a+'Shoulder'].depth-j[b+'Shoulder'].depth);
  const arm=(s)=>{limb([j[s+'Shoulder'],j[s+'Elbow'],j[s+'Hand']],H*.058,skin.suit);const p=j[s+'Hand'];ellipse(p.x,p.y,H*.035,H*.041,skin.skin,skin.shadow)};
  const leg=(s)=>{limb([j[s+'Hip'],j[s+'Knee'],j[s+'Foot']],H*.082,skin.suitDark);const p=j[s+'Foot'];ellipse(p.x+facing*H*.018,p.y-H*.018,H*(.049+.024*Math.abs(facing)),H*.035,'#5a5265','#403649')};
  ctx.save();ctx.translate(x,y);
  ellipse(0,H*.006,H*.16,H*.036,'rgba(25,16,38,.20)');
  leg(sideOrder[0]);leg(sideOrder[1]);arm(sideOrder[0]);
  const center=j.pelvis.x,top=j.neck.y+H*.025,bottom=j.pelvis.y+H*.04,half=H*(.08+.073*Math.abs(front));
  poly([{x:center-half,y:top+H*.045},{x:center-half*.72,y:bottom},{x:center+half*.72,y:bottom},{x:center+half,y:top+H*.045},{x:center+half*.43,y:top},{x:center-half*.43,y:top}],gradient(center,(top+bottom)/2,half,H*.15,skin.suit,skin.suitDark));
  arm(sideOrder[1]);
  ellipse(j.neck.x,j.neck.y-H*.015,H*.044,H*.065,skin.skin,skin.shadow);
  const h=j.head,R=r.headRadius,ry=R*.96;
  // Head outline dimensions are identical in all eight views and every frame.
  const faceX=h.x+facing*R*.43;
  if(Math.abs(facing)<.85||facing>0)ellipse(h.x-R*.92,h.y+R*.12,R*.16,R*.22,skin.skin,skin.shadow);
  if(Math.abs(facing)<.85||facing<0)ellipse(h.x+R*.92,h.y+R*.12,R*.16,R*.22,skin.skin,skin.shadow);
  ellipse(h.x,h.y,R,ry,gradient(h.x,h.y,R,ry,skin.light,skin.shadow),skin.shadow);
  if(front>-.15){
   const side=Math.abs(facing)>.85,eyeY=h.y+R*.07;
   const centers=side?[faceX+facing*R*.15]:[faceX-R*.33,faceX+R*.33];
   for(const ex of centers){
    ellipse(ex,eyeY,R*.145,R*.22,'#fff8f4',skin.shadow,H*.004);
    ellipse(ex+facing*R*.025,eyeY,R*.105,R*.16,skin.eye);
    ellipse(ex+facing*R*.025,eyeY,R*.052,R*.10,'#34273d');
    ellipse(ex-R*.035,eyeY-R*.075,R*.038,R*.05,'#fff');
   }
   ellipse(faceX+facing*R*.18,h.y+R*.29,R*.07,R*.05,skin.shadow);
   ctx.beginPath();ctx.moveTo(faceX-R*.11,h.y+R*.49);ctx.quadraticCurveTo(faceX,h.y+R*.55,faceX+R*.11,h.y+R*.49);ctx.lineWidth=H*.006;ctx.strokeStyle='#9b626e';ctx.stroke();
  }
  if(guides){ctx.strokeStyle='#b98bf0';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.strokeRect(h.x-R,h.y-ry,R*2,ry*2);ctx.setLineDash([]);for(const p of Object.values(j))ellipse(p.x,p.y,2.5,2.5,'#f5dc85');}
  ctx.restore();return r;
 }
 return Object.freeze({render,skins,directions:core.directions});
});
