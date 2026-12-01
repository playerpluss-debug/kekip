'use strict';
// Independent accessory pass; coordinates are in the adapter's 640x540 space.
// Head/spine are silhouette estimates, not skeletal joints. Native Gece bags and
// bracelets use the original frame-specific landmarks inside its adapter.
window.AccessoryCore=(()=>{
 const out=document.createElement('canvas'),g=out.getContext('2d',{willReadFrequently:true});
 const geometry805=new Map(),limit805=512;let hits805=0,misses805=0;
 function clearGeometry(){geometry805.clear();hits805=misses805=0;}
 function geometryStats(){return {entries:geometry805.size,hits:hits805,misses:misses805};}
 function anchors665(a,w,h,s,ch,needWrist=true){
 let l=w,r=-1,t=h,b=-1;
 const alpha=(x,y)=>a[(y*w+x)*4+3];
 for(let y=0;y<h;y++){let left=0;while(left<w&&alpha(left,y)<=100)left++;if(left===w)continue;if(t===h)t=y;b=y;l=Math.min(l,left);for(let x=w-1;x>r&&x>=left;x--)if(alpha(x,y)>100){r=x;break;}}
 if(b<=t)return null;
 const H=b-t,side=s.dir==='left'||s.dir==='right',back=s.dir==='back',sign=s.dir==='left'?-1:1;
 const median=v=>{if(!v.length)return null;v.sort((x,y)=>x-y);return v[Math.floor(v.length/2)];};
 function rowCenters(from,to){const centers=[];for(let y=Math.max(0,Math.round(t+H*from));y<=Math.min(b,Math.round(t+H*to));y+=2){let lo=w,hi=-1,n=0;for(let x=l;x<=r;x++)if(alpha(x,y)>160){lo=Math.min(lo,x);hi=Math.max(hi,x);n++;}if(n>=Math.max(3,H*.035))centers.push((lo+hi)/2);}return median(centers);}
 const hx=rowCenters(.055,.22)??(l+r)/2,torso=rowCenters(.37,.49)??hx;
 const head={x:hx,y:t+4},spine={x:side?torso-sign*H*.035:torso,y:t+H*.46};
 let wrist=null;
 if(ch==='golge'&&needWrist&&!s.emote){
  const y0=Math.max(t,Math.floor(t+H*.39)),y1=Math.min(b,Math.ceil(t+H*.71)),rw=r-l+1,rh=y1-y0+1;
  const mask=new Uint8Array(rw*rh);
  for(let y=y0;y<=y1;y++)for(let x=l;x<=r;x++){
   const i=(y*w+x)*4,R=a[i],G=a[i+1],B=a[i+2];
   if(a[i+3]>200&&R>135&&G>75&&R>G*1.12&&G>B*1.07&&R-B>30&&(side|| (back?x>=torso+H*.025:x<=torso-H*.025)))mask[(y-y0)*rw+x-l]=1;
  }
  const components=[];
  for(let i=0;i<mask.length;i++){
   if(mask[i]!==1)continue;
   const q=[i];mask[i]=2;
   for(let j=0;j<q.length;j++){const v=q[j],x=v%rw,y=Math.floor(v/rw);for(const k of [x>0?v-1:-1,x+1<rw?v+1:-1,y>0?v-rw:-1,y+1<rh?v+rw:-1])if(k>=0&&mask[k]===1){mask[k]=2;q.push(k);}}
   if(q.length>=Math.max(15,H*H*.00022))components.push(q);
  }
  const sx=side?spine.x:torso+(back?1:-1)*H*.095,sy=t+H*.40;
  let best=null;
  for(const q of components){
   const pts=q.map(v=>{const x=l+v%rw,y=y0+Math.floor(v/rw);return {x,y,d:Math.hypot(x-sx,y-sy)};});
   let far=0,near=Infinity;for(const p of pts){far=Math.max(far,p.d);near=Math.min(near,p.d);}
   if(far<H*.09||far-near<H*.025)continue;
   const tip=pts.filter(p=>p.d>=far-H*.035),tx=tip.reduce((v,p)=>v+p.x,0)/tip.length,ty=tip.reduce((v,p)=>v+p.y,0)/tip.length;
   const len=Math.hypot(tx-sx,ty-sy);if(len<H*.09)continue;
   const ux=(tx-sx)/len,uy=(ty-sy)/len,x=tx-ux*H*.035,y=ty-uy*H*.035;
   const hits=pts.filter(p=>Math.hypot(p.x-x,p.y-y)<Math.max(2,H*.027));
   if(hits.length<4)continue;
   const cx=hits.reduce((v,p)=>v+p.x,0)/hits.length,cy=hits.reduce((v,p)=>v+p.y,0)/hits.length;
   // Require the accessory centre and enough of its cross-section to be on the visible hand.
   const unit=H/300,span=6*unit;let visible=0,total=0;
   for(const along of [-2,0,2])for(const across of [-1,-.5,0,.5,1]){const px=Math.round(cx+ux*along*unit-uy*across*span),py=Math.round(cy+uy*along*unit+ux*across*span);total++;if(px>=l&&px<=r&&py>=y0&&py<=y1&&mask[(py-y0)*rw+px-l]===2)visible++;}
   const centerX=Math.round(cx),centerY=Math.round(cy);if(centerX<l||centerX>r||centerY<y0||centerY>y1||mask[(centerY-y0)*rw+centerX-l]!==2||visible<9)continue;
   const score=q.length/(1+near/H);
   if(!best||score>best.score)best={score,x:cx,y:cy,angle:Math.atan2(uy,ux),widthScale:Math.max(.55,Math.min(1,visible/total))};
  }
  if(best)wrist={x:best.x,y:best.y,angle:best.angle,widthScale:best.widthScale};
 }
 return {head,spine,wrist,height:H,side,back,sign};
}
 function analyze(im,s,ch,needWrist=true){return anchors665(im.getContext('2d').getImageData(0,0,im.width,im.height).data,im.width,im.height,s,ch,needWrist);}
 function wing(p,H,flip,age,mode){g.save();g.translate(p.x,p.y);g.scale(flip*H/300,H/300);g.rotate(Math.sin(age*6)*(mode==='idle'?.035:.065));const grad=g.createLinearGradient(0,0,69,-54);grad.addColorStop(0,'#4e2c83');grad.addColorStop(.5,'#aa7beb');grad.addColorStop(1,'#e9dfff');g.fillStyle=grad;g.strokeStyle='#382453';g.lineWidth=2;g.beginPath();g.moveTo(0,13);g.quadraticCurveTo(15,-33,66,-53);g.lineTo(59,-24);g.lineTo(76,-32);g.lineTo(53,-5);g.lineTo(63,-4);g.lineTo(29,25);g.quadraticCurveTo(13,27,0,13);g.closePath();g.fill();g.stroke();g.strokeStyle='#ead9fb';g.lineWidth=1.3;g.beginPath();g.moveTo(5,13);g.lineTo(53,-33);g.moveTo(17,11);g.lineTo(52,-12);g.stroke();g.restore();}
 function star(p,H){g.save();g.translate(p.x,p.y-H*.045);g.scale(H/300,H/300);g.fillStyle='#f6df9a';g.strokeStyle='#705333';g.lineWidth=1.5;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?4:9;const x=Math.cos(a)*rad,y=Math.sin(a)*rad;i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.fill();g.stroke();g.restore();}
 function bracelet(p,H,style){g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.scale(H/300,H/300*(p.widthScale??1));g.fillStyle=style==='leather'?'#37313e':style==='watch'?'#333b50':'#8e65d3';g.strokeStyle='#3e265d';g.lineWidth=1.2;g.beginPath();g.roundRect(-3,-6,6,12,2);g.fill();g.stroke();if(style==='watch'){g.fillStyle='#18212c';g.fillRect(-4,-4,8,8);g.fillStyle='#8ef7ee';g.fillRect(-2,-1,4,2);}else if(style==='beads'){g.fillStyle='#c6a4f4';for(let y=-4;y<=4;y+=4){g.beginPath();g.arc(0,y,2.2,0,Math.PI*2);g.fill();}}else{g.fillStyle=style==='leather'?'#9d929f':'#d7c2ff';g.fillRect(-1,-4,2,8);}g.restore();}
 function compose(im,s,sel={},debug=false,ch,frameKey=null){const needsAnchors=debug||sel.wings||sel.star||sel.wrist;const needsJewelry=!!window.Jewelry566&&(sel.ear566||(s.dir!=='back'&&(sel.neck566||sel.glasses566)));if(!needsAnchors&&!needsJewelry)return im;const cacheKey=!debug&&typeof frameKey==='string'&&frameKey.length?JSON.stringify([frameKey,ch,im.width,im.height,s.dir,!!needsAnchors,!!sel.wrist,!!needsJewelry]):null;let geometry=cacheKey?geometry805.get(cacheKey):null;let pixels;if(geometry){geometry805.delete(cacheKey);geometry805.set(cacheKey,geometry);hits805++;}else{pixels=im.getContext('2d').getImageData(0,0,im.width,im.height).data;geometry={anchors:needsAnchors?anchors665(pixels,im.width,im.height,s,ch,debug||!!sel.wrist):null,jewelry:needsJewelry?window.Jewelry566.measure?.(im,s,pixels):undefined};if(cacheKey){misses805++;geometry805.set(cacheKey,geometry);while(geometry805.size>limit805)geometry805.delete(geometry805.keys().next().value);}}const p=geometry.anchors;if(needsAnchors&&!p)return im;if(out.width!==im.width||out.height!==im.height){out.width=im.width;out.height=im.height;}g.clearRect(0,0,out.width,out.height);if(sel.wings&&!p.back){if(p.side)wing(p.spine,p.height,-p.sign,s.age,s.mode);else{wing(p.spine,p.height,-1,s.age,s.mode);wing(p.spine,p.height,1,s.age,s.mode);}}g.drawImage(im,0,0);if(sel.wings&&p.back){wing(p.spine,p.height,-1,s.age,s.mode);wing(p.spine,p.height,1,s.age,s.mode);}if(sel.star)star(p.head,p.height);if(sel.wrist&&p.wrist)bracelet(p.wrist,p.height,sel.wrist);if(needsJewelry)Jewelry566.draw(g,im,s,sel,pixels,geometry.jewelry);if(debug){for(const [name,v] of Object.entries({head:p.head,spine:p.spine,wrist:p.wrist})){if(!v)continue;g.strokeStyle='#87f8b7';g.lineWidth=1.5;g.beginPath();g.arc(v.x,v.y,5,0,Math.PI*2);g.stroke();g.fillStyle='#87f8b7';g.font='12px system-ui';g.fillText({head:'Baş',spine:'Sırt',wrist:'Bilek'}[name],v.x+7,v.y-5);}}return out;}
 function different(a,b){const x=a.getContext('2d').getImageData(0,0,a.width,a.height).data,y=b.getContext('2d').getImageData(0,0,b.width,b.height).data;let n=0;for(let i=0;i<x.length;i+=4)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2]||x[i+3]!==y[i+3])n++;return n;}
 return {analyze,compose,different,clearGeometry,geometryStats};
})();
