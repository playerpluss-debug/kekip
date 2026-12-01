'use strict';
// Place jewelry on visible facial and ear landmarks without changing source pixels.
window.Jewelry566=(()=>{
 const skin=(a,i)=>a[i+3]>200&&a[i]>145&&a[i+1]>90&&a[i]>a[i+1]*1.04&&a[i]-a[i+2]>18&&a[i+1]>a[i+2]*.94;
 function visibleEar(a,w,h,x,y,u){const radius=Math.max(1,Math.round(u*.30));let visible=0,total=0;for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){const px=Math.round(x)+dx,py=Math.round(y)+dy;if(px<0||py<0||px>=w||py>=h)continue;total++;if(skin(a,(py*w+px)*4))visible++;}return total>0&&visible/total>=.55;}
 function verticalBounds(a,w,h,threshold=150){
  const stride=w*4;
  const occupied=y=>{
   const end=(y+1)*stride;
   for(let index=y*stride+3;index<end;index+=4)if(a[index]>threshold)return true;
   return false;
  };
  let top=0,bottom=h-1;
  while(top<h&&!occupied(top))top++;
  if(top===h)return null;
  while(bottom>top&&!occupied(bottom))bottom--;
  return {top,bottom};
 }
 function landmarks(im,s,pixels){if(s.dir==='back')return null;const w=im.width,h=im.height,a=pixels||im.getContext('2d').getImageData(0,0,w,h).data;const vertical=verticalBounds(a,w,h);if(!vertical)return null;const {top:t,bottom:b}=vertical;const H=b-t;if(H<60)return null;const rows=[];for(let y=Math.max(0,t+Math.floor(H*.10));y<Math.min(h,t+H*.43);y++){let l=w,r=-1,n=0;for(let x=0;x<w;x++){const i=(y*w+x)*4,R=a[i],G=a[i+1],B=a[i+2];if(a[i+3]>200&&R>145&&G>90&&R>G*1.04&&R-B>18&&G>B*.94){l=Math.min(l,x);r=Math.max(r,x);n++;}}if(n>H*.025)rows.push({y,l,r,n});}if(rows.length<8)return null;const max=Math.max(...rows.map(r=>r.n));const face=rows.filter(r=>r.n>max*.60);if(face.length<5)return null;const top=face[0].y,bot=face.at(-1).y,mid=face[Math.floor(face.length*.48)],cx=(mid.l+mid.r)/2,fw=mid.r-mid.l;if(fw<12||fw>H*.6)return null;return {cx,fw,top,bot,eye:top+(bot-top)*.43,side:s.dir!=='front',sign:s.dir==='left'?-1:1};}
 function rearEars(im,data) {
  const {width:w,height:h}=im;
  const bounds=verticalBounds(data,w,h);
  if(!bounds)return null;
  const {top,bottom}=bounds;
  const height=bottom-top;
  if(height<60)return null;
  const center=w/2, positions=[];
  for(const side of [-1,1]){
    const inner=center+side*height*.09,outer=center+side*height*.20,pixels=[];
    for(let y=Math.floor(top+height*.16);y<=Math.ceil(top+height*.30);y++){
      for(let x=Math.max(0,Math.ceil(Math.min(inner,outer)));x<=Math.min(w-1,Math.floor(Math.max(inner,outer)));x++){
        if(skin(data,(y*w+x)*4))pixels.push({x,y});
      }
    }
    if(pixels.length>=Math.max(8,height*.035)){
      const point=pixels[Math.floor(pixels.length*.68)];
      positions.push(point);
    }
  }
  return {positions,u:Math.max(2,height*.014)};
 }
 function measure(im,s,pixels){const back=s.dir==='back',data=pixels??im.getContext('2d').getImageData(0,0,im.width,im.height).data,p=back?null:landmarks(im,s,data),rear=back?rearEars(im,data):null;if(!p&&!rear?.positions.length)return null;const u=rear?.u??Math.max(2,p.fw*.07),positions=rear?.positions??(p.side?[p.cx-p.sign*p.fw*.40]:[p.cx-p.fw*.45,p.cx+p.fw*.45]).map(x=>({x,y:p.top+(p.bot-p.top)*.73}));return {p,back,u,positions:back?positions:positions.filter(({x,y})=>visibleEar(data,im.width,im.height,x,y,u))};}
 function draw(g,im,s,sel,pixels,measured){if(!sel.ear566&&!sel.neck566&&!sel.glasses566)return;const back=s.dir==='back';if(back&&!sel.ear566)return;const geometry=measured===undefined?measure(im,s,pixels):measured;if(!geometry)return;const {p,u,positions}=geometry;g.save();g.lineJoin='round';g.lineCap='round';g.lineWidth=Math.max(1,u*.26);
 const ring=(x,y,r,color)=>{g.strokeStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();};
 const gem=(x,y,color)=>{g.fillStyle=color;g.strokeStyle='#51405d';g.beginPath();g.moveTo(x,y-u);g.lineTo(x+u*.65,y);g.lineTo(x,y+u);g.lineTo(x-u*.65,y);g.closePath();g.fill();g.stroke();};
 if(sel.ear566){for(const {x,y} of positions){switch(sel.ear566){case 'gold':ring(x,y+u*.7,u*.75,'#eac56b');break;case 'silver':ring(x,y+u*.7,u*.75,'#dedce9');break;case 'star':{g.fillStyle='#e7dcfb';g.strokeStyle='#817494';g.beginPath();for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,r=j%2?u*.42:u;const X=x+Math.cos(a)*r,Y=y+u+Math.sin(a)*r;j?g.lineTo(X,Y):g.moveTo(X,Y);}g.closePath();g.fill();g.stroke();break;}case 'cassette':g.fillStyle='#b274da';g.fillRect(x-u,y,u*2,u*1.3);g.fillStyle='#84ebe0';g.fillRect(x-u*.65,y+u*.3,u*1.3,u*.42);break;case 'crescent':g.strokeStyle='#f0dc9c';g.lineWidth=u*.43;g.beginPath();g.arc(x,y+u,u*.8,.35,Math.PI*1.65);g.stroke();break;case 'stud':gem(x,y,'#bb83f2');break;}}}
 if(!back&&sel.glasses566){const y=p.eye,r=p.fw*.19;g.strokeStyle=sel.glasses566==='shade'?'#51316b':'#a1a0b2';g.lineWidth=Math.max(1,u*.3);const xs=p.side?[p.cx+p.sign*p.fw*.15]:[p.cx-p.fw*.23,p.cx+p.fw*.23];for(const x of xs){g.beginPath();g.ellipse(x,y,r,r*.76,0,0,Math.PI*2);if(sel.glasses566==='shade'){g.fillStyle='rgba(73,35,110,.65)';g.fill();}g.stroke();}if(!p.side){g.beginPath();g.moveTo(xs[0]+r,y);g.lineTo(xs[1]-r,y);g.stroke();}}
 if(!back&&sel.neck566&&!p.side){const x=p.cx,y=p.bot+u*1.8,span=p.fw*.27;g.strokeStyle=sel.neck566==='pendant'?'#eac174':sel.neck566==='obsidian'?'#877495':'#c5bdcf';g.beginPath();g.moveTo(x-span,p.bot+u*.5);g.quadraticCurveTo(x,y+u*1.25,x+span,p.bot+u*.5);g.stroke();if(sel.neck566==='obsidian')gem(x,y+u*.4,'#39264b');else if(sel.neck566==='token'){ring(x,y+u*.4,u*.8,'#efc271');}else if(sel.neck566==='pendant'){g.fillStyle='#efcc6f';g.beginPath();g.moveTo(x+u*.3,y-u*.45);g.lineTo(x-u*.55,y+u*.4);g.lineTo(x,y+u*.4);g.lineTo(x-u*.2,y+u*1.45);g.lineTo(x+u*.65,y+u*.15);g.lineTo(x+u*.05,y+u*.15);g.closePath();g.fill();}}
 g.restore();}
 return {landmarks,draw,measure,visibleEar,verticalBounds};})();
