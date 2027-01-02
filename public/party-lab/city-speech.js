/* KEKIP City — nearby speech bubbles. No HTML interpolation or persistent history. */
(function(root){'use strict';
 const MAX=160,TTL=6500,TYPING=2400,MAX_STACK=3,ENTER=220,EXIT=340,SHIFT=240;
 const clamp01=n=>Math.max(0,Math.min(1,n));
 const ease=n=>1-Math.pow(1-clamp01(n),3);
 const reducedMotion=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 function motionAt(age,remaining,reduced=false){const enter=ease(age/ENTER),exit=clamp01(remaining/EXIT),alpha=Math.min(enter,exit*exit);return {alpha,scale:reduced?1:(.86+.14*enter)*(1-.035*(1-exit)),dy:reduced?0:7*(1-enter)-5*(1-exit),age:Math.max(0,age),reduced};}
 // Interpolate only stack-relative offsets, never the avatar/camera position.
 function stackOffset(b,target,t,reduced){if(reduced||!Number.isFinite(b.layoutTarget)){b.layoutFrom=b.layoutTarget=target;b.layoutAt=t;return target;}const current=b.layoutFrom+(b.layoutTarget-b.layoutFrom)*ease((t-b.layoutAt)/SHIFT);if(target!==b.layoutTarget){b.layoutFrom=current;b.layoutTarget=target;b.layoutAt=t;return current;}return current;}
 // Each message owns its lifetime; typing never replaces a visible message.
 function live(list,t){return (list||[]).filter(b=>b.until>t);}
 function appendBubble(list,b,t){const current=live(list,t);if(b.kind==='typing')return current.some(v=>v.kind==='message')?current:[b];return [...current.filter(v=>v.kind==='message'),b].slice(-MAX_STACK);}
 // Reference-approved animated chat collection. KC prices are authoritative in the server catalog.
 const specials=[
  ['orbit','Satürn','Halkalı gezegen',310,'#372e72','#130d38','#ffd690',[16,6,16,6]],
  ['volt','Yüksek Voltaj','Çatallanan şimşek',300,'#303647','#121931','#d9ff32',[3,12,3,12]],
  ['moss','Orman Ruhu','Ateş böcekleri',260,'#155453','#0c292e','#bcf581',[16,16,4,16]],
  ['radar','Sonar','Dönen tarayıcı',280,'#153754','#052036','#61ffdc',4],
  ['cloud','Bulut Treni','Süzülen bulutlar',230,'#426595','#353268','#d3f4ff',18],
  ['quartz','Ametist','Kristal büyümesi',320,'#752983','#301649','#ffb6fb',[2,10,10,2]],
  ['lace','İpek Kurdele','Dalgalanan fiyonk',250,'#9e3258','#4c1639','#ffd7c8',[6,14,14,6]],
  ['tide','Gelgit','Akıntı çizgileri',240,'#145685','#09315c','#65e6ff',[14,3,14,3]],
  ['sun','Gündönümü','Altın ışınlar',290,'#95401a','#511625','#ffdf77',[15,15,5,5]],
  ['byte','Veri Akışı','Kayan devre izleri',300,'#14374c','#331e56','#65f3fd',1]
 ];
 const editions=[
  ['reef','Mercan Resifi','Yükselen köpükler',230,'#124654','#07293f','#72ffdd',15],
  ['ember','Kor Ateşi','Süzülen kıvılcımlar',290,'#692537','#361627','#ffae53',7],
  ['sakura','Kiraz Baharı','Savrulan taç yapraklar',260,'#fff4ed','#ffdce4','#db6486',13],
  ['vinyl','Disko Gecesi','Ritme eşlik eden ışıklar',330,'#39116a','#150f45','#f178ed',5],
  ['frost','Kırağı','Dönen kar kristalleri',320,'#e7ffff','#b9d5ff','#568bde',9],...specials
 ];
 const concepts=Object.freeze([
  ...editions.map(([key,name,description])=>({id:'chat_'+key,name,description,rarity:'Epik'})),
  {id:'chat_lavender_bloom',name:'Lavanta Çiçeği',description:'Porselen, altın kıvrımlar ve lavanta çiçekleri',rarity:'Epik'},
  {id:'chat_night_sky',name:'Gece Göğü',description:'Ay, takımyıldızları ve mor cam',rarity:'Epik'},
  {id:'chat_neon_prism',name:'Neon Kristal',description:'Holografik kristal, fasetli çerçeve',rarity:'Efsanevi'},
  {id:'chat_royal_filigree',name:'Kraliyet',description:'Kadife mürdüm, altın filigran ve mücevherler',rarity:'Efsanevi'}
 ].map(Object.freeze));
 const prices=Object.freeze({...Object.fromEntries(editions.map(([key,,,kc])=>['chat_'+key,kc])),chat_lavender_bloom:200,chat_night_sky:250,chat_neon_prism:350,chat_royal_filigree:400});
 const products=Object.freeze(concepts.map(p=>Object.freeze({...p,slot:'chat',price:prices[p.id]})));
 const themes=Object.freeze({
  ...Object.fromEntries(editions.map(([key,,,,a,b,edge,r])=>['chat_'+key,[a,b,edge,['frost','sakura'].includes(key)?'#352245':'#ffffff',key,r]])),
  default:['#fcf9ff','#fcf9ff','#a98bd7','#362747','',10],
  chat_violet:['#e9d5ff','#c7a5f0','#9764d6','#43216b','',10],
  chat_gold:['#fff7db','#f0d298','#bb873e','#4d2e15','',10],
  chat_lavender_bloom:['#fff8ef','#e5c3ed','#d5a47e','#49294f','bloom',12],
  chat_night_sky:['#332450','#100d29','#b5a5ff','#fff2ff','night',12],
  chat_neon_prism:['#32274a','#171c36','#a8dcff','#fdf4ff','prism',9],
  chat_royal_filigree:['#79345f','#320d30','#ebbf75','#fff0d3','royal',12]
 });
 const normalizeStyle=id=>typeof id==='string'&&Object.hasOwn(themes,id)?id:'default';
 const premium=id=>['bloom','night','prism','royal'].includes(themes[normalizeStyle(id)][4]);
 function gradient(g,x1,y1,x2,y2,stops){const v=g.createLinearGradient(x1,y1,x2,y2);stops.forEach(([at,color])=>v.addColorStop(at,color));return v;}
 function star(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x+r*.23,y-r*.23,x+r,y);g.quadraticCurveTo(x+r*.23,y+r*.23,x,y+r);g.quadraticCurveTo(x-r*.23,y+r*.23,x-r,y);g.quadraticCurveTo(x-r*.23,y-r*.23,x,y-r);g.fill();}
 function jewel(g,x,y,r,colors){g.fillStyle=colors[0];g.strokeStyle=colors[2];g.lineWidth=.65;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.65,y);g.lineTo(x,y+r);g.lineTo(x-r*.65,y);g.closePath();g.fill();g.stroke();g.fillStyle=colors[1];g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.65,y);g.lineTo(x,y+r*.18);g.lineTo(x-r*.65,y);g.closePath();g.fill();g.strokeStyle=colors[2];g.beginPath();g.moveTo(x,y-r);g.lineTo(x,y+r);g.stroke();}
 function flower(g,x,y,r,angle){g.save();g.translate(x,y);g.rotate(angle);for(let k=0;k<5;k++){g.save();g.rotate(k*Math.PI*2/5);g.fillStyle=gradient(g,0,-r,0,2,[[0,'#fff1ff'],[.35,'#d7a6ff'],[.78,'#9756ce'],[1,'#7b3d9f']]);g.strokeStyle='#f4d8ff';g.lineWidth=.45;g.beginPath();g.moveTo(0,1);g.bezierCurveTo(-r*.66,-r*.23,-r*.42,-r*.84,0,-r);g.bezierCurveTo(r*.48,-r*.84,r*.67,-r*.25,0,1);g.fill();g.stroke();g.strokeStyle='#ffffff77';g.beginPath();g.moveTo(0,-r*.8);g.quadraticCurveTo(-r*.2,-r*.38,0,0);g.stroke();g.restore();}g.fillStyle='#f9dc92';g.beginPath();g.arc(0,0,r*.17,0,Math.PI*2);g.fill();g.restore();}
 function premiumPath(g,x,y,w,h,kind,tail,tip,inset=0){
  x+=inset;y+=inset;w-=inset*2;h-=inset*2;const r=Math.min(h*.43,12,w*.22),b=y+h,q=x+w,c=x+w/2,tx=Math.max(x+12,Math.min(q-12,tip));
  g.beginPath();
  if(kind==='prism'){const n=Math.min(9,h*.26);g.moveTo(x+n,y);g.lineTo(q-n,y);g.lineTo(q,y+n);g.lineTo(q,b-n);g.lineTo(q-n,b);}
  else {const dip=kind==='royal'?2.5:kind==='night'?1.5:3;g.moveTo(x+r,y);g.bezierCurveTo(x+w*.27,y-2,c-9,y-1,c,y+dip);g.bezierCurveTo(c+9,y-1,q-w*.27,y-2,q-r,y);g.bezierCurveTo(q-r*.24,y,q,y+r*.32,q,y+r);g.lineTo(q,b-r);g.bezierCurveTo(q,b-r*.26,q-r*.3,b,q-r,b);}
  if(tail){g.lineTo(tx+7,b);g.quadraticCurveTo(tx+3,b+2,tx,b+8-inset);g.quadraticCurveTo(tx-3,b+2,tx-7,b);}
  if(kind==='prism'){const n=Math.min(9,h*.26);g.lineTo(x+n,b);g.lineTo(x,b-n);g.lineTo(x,y+n);g.lineTo(x+n,y);}
  else {g.lineTo(x+r,b);g.bezierCurveTo(x+r*.3,b,x,b-r*.26,x,b-r);g.lineTo(x,y+r);g.bezierCurveTo(x,y+r*.32,x+r*.24,y,x+r,y);}
  g.closePath();
 }
 function paintPremium(g,{cx,top,w,h,lines,style,tail,tip,age=0,animate=false}){
  const [a,b,edge,ink,kind]=themes[style],x=cx-w/2,right=x+w,bottom=top+h;
  g.save();
  const metal=gradient(g,x,top,right,bottom,kind==='bloom'||kind==='royal'?[[0,'#fff0b9'],[.23,'#bd734f'],[.48,'#fff3cd'],[.72,'#ae694e'],[1,'#ffe0a2']]:kind==='prism'?[[0,'#8af6ff'],[.25,'#f396ff'],[.5,'#ffffff'],[.73,'#83bcff'],[1,'#f6a2ff']]:[[0,'#e9ddff'],[.3,'#7568d2'],[.55,'#f4e8ff'],[1,'#9a75f0']]);
  g.shadowColor=kind==='prism'?'#c56dff99':kind==='night'?'#9380ff88':'#210d284d';g.shadowBlur=kind==='prism'?5:3;g.shadowOffsetY=1;
  premiumPath(g,x,top,w,h,kind,tail,tip);g.fillStyle=gradient(g,x,top,x,bottom,[[0,a],[.35,kind==='bloom'?'#fae7eb':a],[1,b]]);g.fill();g.strokeStyle=metal;g.lineWidth=2.7;g.stroke();g.shadowBlur=0;g.shadowOffsetY=0;
  premiumPath(g,x,top,w,h,kind,tail,tip,1.2);g.strokeStyle=gradient(g,x,top,x,bottom,[[0,'#ffffffbb'],[.42,'#ffffff18'],[1,'#240e3d55']]);g.lineWidth=.8;g.stroke();
  g.save();premiumPath(g,x,top,w,h,kind,tail,tip,2.1);g.clip();
  if(kind==='night'){
   const glow=g.createRadialGradient(cx,bottom,0,cx,bottom,Math.max(w,h)*.55);glow.addColorStop(0,'#8d65e26b');glow.addColorStop(1,'#32245100');g.fillStyle=glow;g.fillRect(x,top,w,h);
   for(let k=0;k<14;k++){const xx=x+5+((k*29+13)%(Math.max(1,w-10))),yy=top+4+((k*17+7)%(Math.max(1,h-8)));if(k%4===0)star(g,xx,yy,1.6,'#f5d6ffb0');else{g.fillStyle='#efdfff80';g.fillRect(xx,yy,.7,.7);}}
   for(const side of [-1,1])for(let k=0;k<3;k++){g.fillStyle=gradient(g,0,bottom-9,0,bottom,[[0,'#c3b3fcb0'],[1,'#8a70d84d']]);g.beginPath();g.ellipse(cx+side*(w*.36-k*5),bottom-2,5+k,3+k*.6,0,0,Math.PI*2);g.fill();}
   g.strokeStyle='#cbbcff77';g.lineWidth=.65;g.beginPath();g.moveTo(right-17,top+5);g.lineTo(right-10,top+9);g.lineTo(right-13,top+17);g.stroke();star(g,right-17,top+5,1.8,'#fff0e8');star(g,right-10,top+9,1.2,'#fff0e8');star(g,right-13,top+17,1.4,'#fff0e8');
  }else if(kind==='bloom'){
   g.fillStyle=gradient(g,x,top,x,bottom,[[0,'#ffffff95'],[.6,'#ffffff00']]);g.fillRect(x,top,w,h*.6);
   for(const side of [-1,1]){g.save();g.translate(cx+side*(w/2-6),bottom-5);g.scale(side,1);g.fillStyle='#b386d242';for(let k=0;k<3;k++){g.rotate(.32);g.beginPath();g.ellipse(-3,-3-k*2,4,2,0,0,Math.PI*2);g.fill();}g.restore();}
  }else if(kind==='prism'){
   g.fillStyle='#b3d1ff14';g.beginPath();g.moveTo(x,top);g.lineTo(x+w*.65,top);g.lineTo(x+w*.25,bottom);g.lineTo(x,bottom);g.closePath();g.fill();
   for(const side of [-1,1]){g.strokeStyle=side<0?'#7feaff99':'#f69bff99';g.lineWidth=.7;for(let k=0;k<3;k++){g.beginPath();g.moveTo(cx+side*(w/2-5),top+5+k*2);g.lineTo(cx+side*(w/2-10-k*3),top+5+k*2);g.stroke();}}
  }else{
   g.strokeStyle='#d69abe19';g.lineWidth=.7;for(let k=-h;k<w;k+=10){g.beginPath();g.moveTo(x+k,top);g.lineTo(x+k+h,bottom);g.moveTo(x+k+h,top);g.lineTo(x+k,bottom);g.stroke();}
  }
  g.restore();
  premiumPath(g,x,top,w,h,kind,tail,tip,3);g.strokeStyle=kind==='royal'?'#ffe7bbaa':kind==='bloom'?'#fff4e7cc':'#e6ddff88';g.lineWidth=.75;g.stroke();
  // Subtle, local accent motion; no continuous text scaling or full-screen particles.
  const phase=animate?age/1000:0;
  // Corner ornaments stay outside the text-safe area, independent of message length.
  if(kind==='bloom'){
   for(const [xx,yy,scale,rotation] of [[x+3,top+3,1,-.3],[right-2,bottom-3,.8,.4]]){g.save();g.translate(xx,yy);g.rotate(rotation+(animate?Math.sin(phase*2.2+xx*.04)*.08:0));g.strokeStyle='#b98a68';g.lineWidth=.75;g.beginPath();g.moveTo(-4,2);g.quadraticCurveTo(7,-9,13,-4);g.stroke();g.fillStyle='#b491d7';g.beginPath();g.ellipse(9,-5,3.7,1.8,-.6,0,Math.PI*2);g.fill();flower(g,0,0,8.2*scale,.2);flower(g,6,-3,4.1*scale,.6);g.restore();}
   if(animate){const p=(phase*.32)%1;g.save();g.globalAlpha*=Math.sin(p*Math.PI)*.7;g.translate(x+5+6*p,top-2-9*p);g.rotate(p*1.4);g.fillStyle='#dbb2f5';g.beginPath();g.ellipse(0,0,2.2,1.1,.45,0,Math.PI*2);g.fill();g.restore();}
  }else if(kind==='night'){
   const mx=x+6,my=top+5;g.save();g.fillStyle=gradient(g,mx-7,my-7,mx+7,my+7,[[0,'#fff8ce'],[.45,'#ffe4a2'],[1,'#dda174']]);g.strokeStyle='#fff5ce';g.lineWidth=.65;g.beginPath();g.moveTo(mx+4.4,my-6.1);g.bezierCurveTo(mx-6.3,my-9.8,mx-11.1,my+2.9,mx-3.1,my+7.1);g.bezierCurveTo(mx+1.4,my+9.4,mx+6.1,my+5.7,mx+6.9,my+2.2);g.bezierCurveTo(mx-1.5,my+6.1,mx-4.1,my-2.9,mx+4.4,my-6.1);g.closePath();g.fill();g.stroke();g.restore();star(g,right-5,top+3,3,'#fff3dc');if(animate){for(let k=0;k<2;k++){g.save();g.globalAlpha*=.35+.55*(.5+.5*Math.sin(phase*2.4+k*2.1));star(g,right-12-k*8,top+4+k*3,1.5+.7*Math.sin(phase*2.4+k*2.1),'#fff2ff');g.restore();}}
  }else if(kind==='prism'){
   for(const [xx,yy,rr] of [[x+3,top+4,9.4],[x-2,top+12,4.6],[right-1,bottom-5,7.8]]){jewel(g,xx,yy,rr,['#9274ed','#cce8ff','#ffe1ff']);}
   star(g,right-10,top+2,2.8,'#9ff9ff');if(animate){const p=(phase*.52)%1,xx=x+w*p;g.save();premiumPath(g,x,top,w,h,kind,tail,tip);g.clip();g.strokeStyle=gradient(g,xx-15,top,xx+15,top,[[0,'#ffffff00'],[.5,'#f4d7ffaa'],[1,'#ffffff00']]);g.lineWidth=2.5;premiumPath(g,x,top,w,h,kind,tail,tip,1);g.stroke();g.restore();}
  }else{
   g.strokeStyle=metal;g.lineWidth=1.35;for(const side of [-1,1]){g.save();g.translate(cx+side*(w/2-3),top+4);g.scale(side,1);g.beginPath();g.moveTo(-12,-2);g.bezierCurveTo(-9,-7,-3,-7,-2,-2);g.bezierCurveTo(-1,1,5,-2,3,-5);g.bezierCurveTo(9,0,5,7,0,7);g.stroke();g.restore();}
   g.strokeStyle=metal;g.lineWidth=.85;for(const side of [-1,1]){g.save();g.translate(cx+side*(w/2-5),bottom-5);g.scale(side,1);g.beginPath();g.moveTo(-11,3);g.bezierCurveTo(-5,6,-1,3,-4,0);g.bezierCurveTo(-7,-3,-9,1,-6,2);g.stroke();g.restore();}
   g.fillStyle=metal;g.beginPath();g.moveTo(cx-9,top+1);g.quadraticCurveTo(cx-8,top-6,cx-5,top-4);g.lineTo(cx,top-9);g.lineTo(cx+5,top-4);g.quadraticCurveTo(cx+8,top-6,cx+9,top+1);g.closePath();g.fill();jewel(g,cx,top-3,4.8,['#b574e2','#f0c5ff','#ffdf9b']);
   for(const xx of [x+5,right-5]){g.strokeStyle='#deb16e';g.lineWidth=.8;g.beginPath();g.moveTo(xx,bottom-2);g.lineTo(xx,bottom+3);g.stroke();jewel(g,xx,bottom+4,3,['#bd75db','#ffe1f2','#f9d08a']);}
   if(animate){const p=(phase*.38)%1;g.save();g.globalAlpha*=Math.pow(Math.sin(p*Math.PI),4)*.85;star(g,cx,top-5,3.8,'#fff7cf');star(g,right-7,top+4,2.4,'#fff4c7');g.restore();}
  }
  g.fillStyle=ink;lines.forEach((line,j)=>g.fillText(line,cx,top+h/2+(j-(lines.length-1)/2)*16));g.restore();
 }
 function skyline(g,key,l,r,y,b,c,t){
  const tau=2*Math.PI, pulse=Math.sin(3*t), mid=(l+r)/2;
  g.save();g.fillStyle=g.strokeStyle=c;g.lineWidth=1.4;g.lineCap='round';
  const oval=(x,y,a,d,angle=0,ring=false)=>{g.beginPath();g.ellipse(x,y,a,d,angle,0,tau);ring?g.stroke():g.fill()};
  const line=(...points)=>{g.beginPath();for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.stroke()};
  switch(key){
   case 'orbit':
    oval(r-6,y+3,5,5);oval(r-6,y+3,11,3,-.45,true);
    star(g,r-6+10*Math.cos(t*2),y+3-5*Math.cos(t*2)+2*Math.sin(t*2),2.6,'white');break;
   case 'volt':
    for(const x of [l,r])line(x,y,x+3*pulse,y+8,x-3,y+15,x+3*Math.sin(21*t),b-6,x,b);break;
   case 'moss':
    for(let i=0;i<4;i++){oval(l+3+i*5,y+1,4,1.9,i%2?.7:-.7);star(g,r-3+3*Math.sin(i+t*2),y+5+i*5,1.6+Math.cos(i+t*3),'#fff7ab')}break;
   case 'radar':
    oval(r-4,y+4,7,7,0,true);line(r-4,y+4,r-4+7*Math.cos(3*t),y+4+7*Math.sin(3*t));oval(r-7,y+2,1.3,1.3);break;
   case 'cloud':
    for(let i=0;i<5;i++)oval(l+7+i*5,y+2*Math.sin(i+t*2),5,i%2?3:5);break;
   case 'quartz':
    for(let i=-1;i<=1;i++)jewel(g,r-6+i*5,b-3,5+2*Math.cos(i*2+t*3),['#953bf6',c,'#fff']);break;
   case 'lace':
    for(const d of [-1,1]){oval(mid+5*d,y,6,3,d*(.5+pulse*.2));line(mid,y,mid+9*d,y+4)}star(g,mid,y,4,'white');break;
   case 'tide':
    for(let i=0;i<2;i++){g.beginPath();for(let j=0;j<=32;j++)g.lineTo(l+8+(r-l-16)*j/32,b-1+i*2+2*Math.sin(j*.6-t*3+i));g.stroke()}break;
   case 'sun':
    g.translate(l+6,y+4);oval(0,0,4,4);g.rotate(t*.6);
    for(let i=0;i<12;i++){g.rotate(tau/12);line(6,0,i%2?8:10,0)}break;
   case 'byte':
    for(let i=0;i<3;i++){g.fillStyle=i===1?'#ff8edf':c;g.fillRect(l+(r-l-12)*((t*.5+i/3)%1),i===1?b-2:y-1,12,3);g.fillRect(r-4,y+5+i*5,5,2)}break;
  }
  g.restore();
 }
 function paintBubble(g,{cx,top,w,h,lines,style,tail=true,tip=cx,age=0,animate=false}){
  style=normalizeStyle(style);if(premium(style)){paintPremium(g,{cx,top,w,h,lines,style,tail,tip,age,animate});return;}
  const [a,b,border,ink,ornament,radius]=themes[style],left=cx-w/2;
  const fill=a===b?a:(()=>{const gradient=g.createLinearGradient(left,top,left+w,top+h);gradient.addColorStop(0,a);gradient.addColorStop(1,b);return gradient;})();
  g.save();g.fillStyle=fill;g.strokeStyle=border;g.lineWidth=ornament?1.5:1;
  g.beginPath();g.roundRect(left,top,w,h,radius);g.fill();g.stroke();
  if(tail){const x=Math.max(left+10,Math.min(left+w-10,tip));g.beginPath();g.moveTo(x-5,top+h-1);g.lineTo(x,top+h+6);g.lineTo(x+5,top+h-1);g.fill();if(ornament)g.stroke();}
  if(ornament){
   g.strokeStyle=border;g.globalAlpha*=.72;g.lineWidth=.65;g.beginPath();g.roundRect(left+3,top+3,w-6,h-6,Array.isArray(radius)?radius.map(n=>Math.max(0,n-3)):Math.max(3,radius-3));g.stroke();g.globalAlpha/=.72;
   const x=left+w-5,y=top+4;g.fillStyle=border;g.beginPath();
   const time=animate?age/1000:0;
   if(specials.some(([k])=>k===ornament))skyline(g,ornament,left,left+w,top,top+h,border,time);
   else if(ornament==='reef'){
    for(let k=0;k<5;k++){const t=(time*.48+k*.23)%1;g.beginPath();g.arc(x-2+3*Math.sin(t*6),top+h*(1-t),1+k*.52,0,Math.PI*2);g.stroke()}
   }else if(ornament==='ember'){
    for(let k=0;k<6;k++){const t=(time*.75+k*.17)%1;star(g,left+3+t*5,top+h-22*t,3.8*(1-t),k%2?border:'#ffe898')}
   }else if(ornament==='sakura'){
    flower(g,x,y,7,time*.5);for(let k=0;k<3;k++){const t=(time*.3+k*.34)%1;g.fillStyle=border;g.beginPath();g.ellipse(left+4+Math.sin(t*7)*3,top+t*h,3,1.6,t*6,0,7);g.fill()}
   }else if(ornament==='vinyl'){
    for(let k=0;k<9;k++){const n=2+4*(.5+.5*Math.cos(k*2+time*6));g.fillStyle=k%2?border:'#77f4ff';g.fillRect(x-4*k,top+h-n,2.5,n)}
   }else if(ornament==='frost'){
    g.save();g.translate(left+4,top+4);g.rotate(time*.68);g.lineWidth=1.4;
    for(let k=0;k<6;k++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-8);g.moveTo(-2,-6);g.lineTo(0,-4);g.lineTo(2,-6);g.stroke()}g.restore();
   }else if(ornament==='moon'){g.arc(x,y,5,0,Math.PI*2);g.fill();g.fillStyle=a;g.beginPath();g.arc(x+2,y-2,4,0,Math.PI*2);g.fill();}
   else if(ornament==='crown'){g.moveTo(x-6,y-3);g.lineTo(x-3,y);g.lineTo(x,y-6);g.lineTo(x+3,y);g.lineTo(x+6,y-3);g.lineTo(x+4,y+5);g.lineTo(x-4,y+5);g.closePath();g.fill();}
   else{g.moveTo(x,y-6);g.lineTo(x+4,y);g.lineTo(x,y+6);g.lineTo(x-4,y);g.closePath();g.fill();}
  }
  g.fillStyle=ink;lines.forEach((line,j)=>g.fillText(line,cx,top+14+j*16));g.restore();
 }
 function paintAnimated(g,opts,motion){
  if(motion.alpha<=0)return;
  g.save();g.globalAlpha*=motion.alpha;const anchor=opts.top+opts.h;g.translate(opts.cx,anchor+motion.dy);const variant=editions.findIndex(([key])=>'chat_'+key===opts.style);
  if(variant>=0&&!motion.reduced){
   const a=1-ease(motion.age/ENTER),z=1-Math.sqrt(motion.alpha),v=motion.age<ENTER?a:-z;
   if(variant===0)g.translate(0,8*v);
   if(variant===1)g.scale(1+.18*v,1-.28*v);
   if(variant===2)g.rotate(.13*v);
   if(variant===3)g.translate(-14*v,0);
   if(variant===4)g.scale(1-.47*Math.abs(v),1+.16*v);
  }
  g.scale(motion.scale,motion.scale);g.translate(-opts.cx,-anchor);
  paintBubble(g,{...opts,age:motion.age,animate:!motion.reduced});g.restore();
 }
 function preview(g,style,width,height,elapsed=null){
  g.save();g.clearRect(0,0,width,height);const scale=Math.min(width/170,height/116);g.translate(width/2,height/2);g.scale(scale,scale);g.font='500 12px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  const reduced=reducedMotion();
  if(elapsed===null||reduced){
   paintBubble(g,{cx:0,top:-36,w:108,h:29,lines:['Selam!'],style,tail:false});
   paintBubble(g,{cx:0,top:6,w:128,h:30,lines:['Nasılsınız?'],style,tail:true});
  }else{
   const t=((elapsed%8100)+8100)%8100,second=1100,shift=ease((t-second)/SHIFT),base=36;
   if(t<TTL)paintAnimated(g,{cx:0,top:base-29-42*shift,w:108,h:29,lines:['Selam!'],style,tail:t<second},motionAt(t,TTL-t));
   if(t>=second&&t<second+TTL){const motion=motionAt(t-second,second+TTL-t);motion.alpha*=clamp01((6-(base-42*shift)+2)/12);paintAnimated(g,{cx:0,top:6,w:128,h:30,lines:['Nasılsınız?'],style,tail:true},motion);}
  }g.restore();
 }
 function create({send,canOpen,stopMovement,doc=root.document,now=()=>performance.now()}){
  const bubbles=new Map(),history=[];let active=false,pending=false,epoch=0,lastTyping=-Infinity,scene=null,self=null,channel='nearby',roster=[],peer='',unread=0,rosterKey='';
  const css=doc.createElement('style');
  css.textContent=`
  #citySpeechButton,#citySpeechForm{position:fixed;z-index:8;left:max(14px,env(safe-area-inset-left,0px));transform:none;bottom:max(14px,env(safe-area-inset-bottom,0px));font:500 13px system-ui;color:#f5eeff}
  #citySpeechButton{display:flex;align-items:center;gap:7px;background:#281e3aee;border:1px solid #c9b1f65c;border-radius:12px;min-height:40px;padding:8px 14px;cursor:pointer}
  #citySpeechButton:disabled{opacity:.55;cursor:default}
  #citySpeechForm{display:flex;flex-direction:column;align-items:stretch;gap:8px;width:min(430px,calc(100vw - 28px));box-sizing:border-box;padding:8px;background:#281e3af5;border:1px solid #c9b1f675;border-radius:14px;box-shadow:0 8px 26px #100a2455}
  #citySpeechTabs,#citySpeechCompose{display:flex;gap:6px;align-items:center}
  #citySpeechTabs button{flex:1;background:#392b4e;font-size:12px}
  #citySpeechTabs button[aria-pressed="true"]{background:#7952bf}
  #citySpeechLog{height:min(160px,24dvh);overflow-y:auto;overscroll-behavior:contain;background:#1c152b;border-radius:9px;padding:8px;display:flex;flex-direction:column;gap:6px}
  #citySpeechLog p{margin:0;line-height:1.45;overflow-wrap:anywhere;color:#f5eeff}
  #citySpeechLog strong{color:#c9b1f6;font-weight:650}#citySpeechLog .city-admin-label{color:#f5d18c}#citySpeechLog .city-official{padding:7px;border:1px solid #c99c59;border-radius:7px;background:#332740} #cityAdminNotices{position:fixed;top:clamp(76px,14vh,140px);left:50%;transform:translateX(-50%);width:min(440px,calc(100vw - 36px));z-index:45;display:flex;flex-direction:column;gap:8px;pointer-events:none;font:500 13px system-ui;color:#fff4e0}#cityAdminNotices:empty{display:none}#cityAdminNotices article{pointer-events:auto;display:grid;grid-template-columns:1fr auto;gap:5px 12px;padding:12px 14px;border-radius:13px;border:1px solid #c7a369;background:linear-gradient(135deg,#392747f5,#20162ff5);box-shadow:0 8px 24px #120b2499;animation:cityNoticeEnter .22s ease-out}#cityAdminNotices article.warning{border-color:#e9aa78;background:linear-gradient(135deg,#523140f5,#271a30f5)}#cityAdminNotices strong{color:#f8d697}#cityAdminNotices p{grid-column:1/-1;margin:0;white-space:pre-wrap;overflow-wrap:anywhere}#cityAdminNotices button{grid-column:2;grid-row:1;border:0;background:transparent;color:#fff;font-size:18px;cursor:pointer;line-height:1} @keyframes cityNoticeEnter{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){#cityAdminNotices article{animation:none}}
  #citySpeechPeer{width:100%;box-sizing:border-box;border:1px solid #c9b1f655;border-radius:8px;background:#1c152b;color:#fff;padding:9px;font:inherit}
  #citySpeechForm [hidden]{display:none!important}
  #citySpeechForm input{flex:1;min-width:0;border:1px solid #c9b1f633;border-radius:9px;background:#1c152b;color:#fff;padding:11px 10px;font:inherit;outline:none}
  #citySpeechForm input:focus{border-color:#ba99fb}
  #citySpeechForm button{border:0;border-radius:9px;min-width:40px;min-height:40px;background:#7952bf;color:#fff;padding:6px 10px;cursor:pointer}
  #citySpeechForm button:disabled{opacity:.55}
  #citySpeechForm [role=status]{position:absolute;bottom:100%;left:0;right:0;color:#f4c5cf;text-align:center;font-size:12px;padding:4px;text-shadow:0 1px 3px #170e2b}
  #citySpeechForm[hidden],#citySpeechButton[hidden]{display:none!important}
  @media(pointer:coarse),(max-width:600px){#citySpeechButton,#citySpeechForm{bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 116px)}#citySpeechForm input{font-size:16px}}
  @media(max-width:1000px){#citySpeechButton,#citySpeechForm{bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 116px)}}
  @media(pointer:coarse) and (max-height:450px){#citySpeechButton,#citySpeechForm{bottom:calc(max(10px,env(safe-area-inset-bottom,0px)) + 104px)}}
  `;
  doc.head.append(css);
  const button=doc.createElement('button');button.id='citySpeechButton';button.type='button';button.textContent='Sohbet';button.title='Enter — Sohbeti aç';button.disabled=true;
  const form=doc.createElement('form');form.id='citySpeechForm';form.hidden=true;form.autocomplete='off';
  const input=doc.createElement('input');input.type='text';input.placeholder='Yakınındaki oyunculara yaz…';input.setAttribute('aria-label','Sohbet mesajı');input.maxLength=MAX*2;
  const submit=doc.createElement('button');submit.type='submit';submit.textContent='Gönder';
  const cancel=doc.createElement('button');cancel.type='button';cancel.textContent='×';cancel.setAttribute('aria-label','Sohbeti kapat');
  const status=doc.createElement('span');status.setAttribute('role','status');
  const tabs=doc.createElement('div');tabs.id='citySpeechTabs';
  const tabButtons=new Map();
  for(const [key,label] of [['nearby','Yakın'],['general','Genel'],['private','Özel']]){
   const tab=doc.createElement('button');tab.type='button';tab.textContent=label;tab.onclick=()=>switchChannel(key);tabs.append(tab);tabButtons.set(key,tab);
  }
  const picker=doc.createElement('select');picker.id='citySpeechPeer';picker.setAttribute('aria-label','Özel mesaj alıcısı');picker.onchange=()=>{peer=picker.value;renderLog();updateControls();};
  const log=doc.createElement('div');log.id='citySpeechLog';log.setAttribute('role','log');log.setAttribute('aria-label','Sohbet geçmişi');
  const compose=doc.createElement('div');compose.id='citySpeechCompose';compose.append(input,submit,cancel);
  const notices=doc.createElement('div');notices.id='cityAdminNotices';notices.setAttribute('aria-live','polite');const noticeTimers=new Map();function removeNotice(row){const timer=noticeTimers.get(row);if(timer!==undefined)root.clearTimeout(timer);noticeTimers.delete(row);row.remove();}function clearNotices(){for(const row of noticeTimers.keys())removeNotice(row);}function showNotice(v){while(noticeTimers.size>=3)removeNotice(noticeTimers.keys().next().value);const row=doc.createElement('article'),title=doc.createElement('strong'),dismiss=doc.createElement('button'),body=doc.createElement('p');row.className=v.noticeKind==='warning'?'warning':'announcement';title.textContent=v.noticeKind==='warning'?'Yönetici uyarısı · Yalnızca sana':'♛ Şehir duyurusu';body.textContent=v.text;dismiss.type='button';dismiss.textContent='×';dismiss.setAttribute('aria-label','Bildirimi kapat');dismiss.onclick=()=>removeNotice(row);row.append(title,dismiss,body);notices.append(row);noticeTimers.set(row,root.setTimeout(()=>removeNotice(row),v.noticeKind==='warning'?18000:12000));}
  form.append(tabs,picker,log,compose,status);doc.body.append(button,form,notices);
  function updateControls(){for(const [key,tab] of tabButtons)tab.setAttribute('aria-pressed',String(channel===key));picker.hidden=channel!=='private';picker.disabled=pending;for(const tab of tabButtons.values())tab.disabled=pending;submit.disabled=pending||(channel==='private'&&!roster.some(a=>a.id===peer));input.placeholder=channel==='nearby'?'Yakınındaki oyunculara yaz…':channel==='general'?'Şehre mesaj yaz…':'Özel mesaj yaz…';}
  function renderLog(){log.replaceChildren();const visible=history.filter(v=>v.channel===channel&&(channel!=='private'||(v.sender===self?v.target===peer:v.sender===peer))&&(channel!=='nearby'||v.scene===scene));if(!visible.length){const row=doc.createElement('p');row.textContent=channel==='private'&&!peer?'Mesaj göndereceğin oyuncuyu seç.':'Henüz mesaj yok.';log.append(row);}for(const v of visible){const row=doc.createElement('p'),name=doc.createElement('strong'),text=doc.createElement('span');if(v.admin===true||v.official){name.className='city-admin-label';name.textContent=v.official?'♛ Duyuru: ':'♛ Yönetici · '+(v.sender===self?'Sen':v.senderName)+': ';}else name.textContent=v.sender===self?'Sen: ':v.senderName+': ';if(v.official)row.className='city-official';text.textContent=v.text;row.append(name,text);log.append(row);}log.scrollTop=log.scrollHeight;}
  function updateBadge(){button.textContent='Sohbet'+(unread?' ('+Math.min(99,unread)+')':'');}
  function switchChannel(next){if(pending)return;channel=next;status.textContent='';updateControls();renderLog();input.focus();}
  function setRoster(state){self=state.self;const next=(state.chatRoster||state.players||[]).filter(a=>a.id!==self&&typeof a.id==='string').map(a=>({id:a.id,name:String(a.name||'Oyuncu').slice(0,32)}));const key=JSON.stringify(next);if(key===rosterKey)return;rosterKey=key;roster=next;picker.replaceChildren();const empty=doc.createElement('option');empty.value='';empty.textContent='Oyuncu seç';picker.append(empty);for(const a of roster){const opt=doc.createElement('option');opt.value=a.id;opt.textContent=a.name;picker.append(opt);}if(!roster.some(a=>a.id===peer))peer='';picker.value=peer;updateControls();if(active&&channel==='private')renderLog();}
  updateControls();
  function close(){epoch++;active=false;pending=false;form.hidden=true;button.hidden=false;input.value='';status.textContent='';updateControls();input.blur();stopMovement();}
  function open(){if(active||!canOpen())return;active=true;stopMovement();form.hidden=false;button.hidden=true;status.textContent='';unread=0;updateBadge();updateControls();renderLog();input.focus();}
  function reset(next=null){clearNotices();bubbles.clear();scene=next;history.length=0;self=null;roster=[];rosterKey='';peer='';channel='nearby';unread=0;picker.replaceChildren();updateBadge();if(active)close();updateControls();}
  function accept(v){if(v.kind==='admin-notice'){if(!['announcement','warning'].includes(v.noticeKind)||typeof v.text!=='string'||!v.text.trim()||Array.from(v.text).length>240)return;showNotice(v);if(v.noticeKind==='announcement'){history.push({channel:'general',official:true,text:v.text});if(history.length>100)history.shift();if(active&&channel==='general')renderLog();else{unread++;updateBadge();}}return;}if(v.kind==='remove'){if(typeof v.messageId!=='string')return;for(const [id,list] of bubbles){const remaining=list.filter(b=>b.messageId!==v.messageId);if(remaining.length)bubbles.set(id,remaining);else bubbles.delete(id);}const index=history.findIndex(m=>m.messageId===v.messageId);if(index>=0){history.splice(index,1);if(active)renderLog();}return;}const ch=v.channel??'nearby',t=now();if(ch==='nearby'&&v.scene!==scene)return;
   if(v.kind==='typing'){if(ch!=='nearby')return;bubbles.set(v.sender,appendBubble(bubbles.get(v.sender),{kind:'typing',text:'',start:t,until:t+TYPING},t));return;}
   if(v.kind!=='message')return;
   if(ch==='nearby')bubbles.set(v.sender,appendBubble(bubbles.get(v.sender),{kind:'message',messageId:v.messageId,text:v.text,admin:v.admin===true,style:normalizeStyle(v.style),start:t,until:t+TTL},t));
   history.push({...v,channel:ch,senderName:String(v.senderName||roster.find(a=>a.id===v.sender)?.name||'Oyuncu').slice(0,32)});if(history.length>100)history.shift();
   if(ch==='private'&&v.sender!==self&&!peer&&roster.some(a=>a.id===v.sender)){peer=v.sender;picker.value=peer;updateControls();}
   const shown=active&&ch===channel&&(ch!=='private'||(v.sender===self?v.target===peer:v.sender===peer));
   if(shown)renderLog();else if(v.sender!==self){unread++;updateBadge();}if(v.sender!==self)root.CityAudioEvent?.('ui.chat',{cooldown:.7});
  }
  function setScene(next){if(next!==scene){bubbles.clear();scene=next;if(active&&channel==='nearby')close();}}
  button.onclick=open;cancel.onclick=close;
  input.addEventListener('input',()=>{const t=now();if(channel==='nearby'&&input.value.trim()&&t-lastTyping>=1100){lastTyping=t;send('typing','');}});
  form.addEventListener('submit',event=>{event.preventDefault();if(pending||channel==='private'&&!roster.some(a=>a.id===peer))return;const text=input.value.trim();if(!text)return;if(Array.from(text).length>MAX){status.textContent='En fazla 160 karakter yazabilirsin.';return;}const token=epoch;pending=true;updateControls();status.textContent='';if(!send('message',text,(ok,error)=>{if(token!==epoch)return;pending=false;updateControls();if(ok){if(channel==='nearby')close();else{input.value='';input.focus();}}else{status.textContent=error;input.focus();}},channel,channel==='private'?peer:null)){pending=false;updateControls();status.textContent='Şehir bağlantısı yok.';}});
  // Let the focused input receive normal text, IME and native form submission.
  form.addEventListener('keydown',event=>event.stopPropagation());
  form.addEventListener('keyup',event=>event.stopPropagation());
  root.addEventListener('keydown',event=>{
   if(active){if(event.isComposing)return;if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();return;}if(form.contains(event.target))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','e','Enter'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();}return;}
   if(event.key==='Enter'&&!event.isComposing&&!event.repeat&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.target?.closest?.('input,textarea,select,button,[contenteditable],dialog')&&canOpen()){event.preventDefault();event.stopImmediatePropagation();open();}
  },true);
  function syncUI(online){button.disabled=!online;if(!online&&active)close();}
  function linesFor(g,text,maxWidth){const out=[];let line='';for(const word of text.split(/\s+/)){for(const char of Array.from(word)){if(line&&g.measureText(line+char).width>maxWidth){out.push(line.trimEnd());line='';}line+=char;}if(line)line+=' ';}if(line.trim())out.push(line.trimEnd());return out;}
  function draw({g,project,local,remotes,self,zoom,width,height,dpr=1,t=now()}){
   for(const [id,list] of bubbles){const current=live(list,t);if(!current.length)bubbles.delete(id);else if(current.length!==list.length)bubbles.set(id,current);}
   if(!bubbles.size||!self)return;
   const candidates=[{id:self,x:local.x,y:local.y,anchor:local.speechAnchor},...remotes.filter(a=>a.state?.id).map(a=>({id:a.state.id,x:a.x,y:a.y,anchor:a.speechAnchor}))].filter(a=>bubbles.has(a.id));
   if(!candidates.length)return;
   g.save();g.setTransform(dpr,0,0,dpr,0,0);g.font='500 12px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
   const placed=[],reduced=reducedMotion();
   for(const a of candidates){
    const anchored=a.anchor&&Number.isFinite(a.anchor.x)&&Number.isFinite(a.anchor.y);const [x,y]=anchored?[a.anchor.x,a.anchor.y]:project(a.x,a.y);if(x<-20||x>width+20||y<0||y>height+120)continue;
    const maxW=Math.max(40,Math.min(190,width-44));
    // Measure newest first, then pack older messages above it as one group.
    const items=bubbles.get(a.id).slice().reverse().map(b=>{
     const fancy=premium(b.style),pad=fancy?38:20;
     if(!b.measured||b.measured.maxW!==maxW){const lines=b.kind==='typing'?['•••']:linesFor(g,b.text,Math.max(12,maxW-pad));if(b.admin)lines.unshift('♛ Yönetici');const w=Math.min(maxW,Math.max(fancy?76:42,...lines.map(l=>g.measureText(l).width+pad))),h=lines.length*16+(fancy?18:12);b.measured={maxW,lines,w,h};}
     const {lines,w,h}=b.measured;if(!lines.length)return null;return {b,lines,w,h};
    }).filter(Boolean);
    if(!items.length)continue;
    const bottom=anchored?y-Math.max(12,20*zoom):y-Math.max(78,(a.id===self?119:160)*zoom),gap=items.some(v=>premium(v.b.style))?15:5;
    const groupWidth=Math.max(...items.map(v=>v.w));
    const margin=items.some(v=>premium(v.b.style))?12:6,cx=Math.max(groupWidth/2+margin,Math.min(width-groupWidth/2-margin,x));
    let groupBottom=bottom;
    while(items.length){
     const groupHeight=items.reduce((n,v)=>n+v.h,0)+(items.length-1)*gap;
     const top=groupBottom-groupHeight;
     const hit=placed.find(r=>cx+groupWidth/2>r.left&&cx-groupWidth/2<r.right&&groupBottom+7>r.top&&top<r.bottom+5);
     if(hit){groupBottom=hit.top-12;continue;}
     if(top<16&&items.length>1){items.pop();groupBottom=bottom;continue;}
     if(top<16)break;
     placed.push({left:cx-groupWidth/2-margin,right:cx+groupWidth/2+margin,top:top-margin,bottom:groupBottom+9});
     let cursor=groupBottom;
     const layout=items.map(({b,lines,w,h},i)=>{const target=cursor-h;cursor=target-gap;return {b,lines,w,h,i,top:groupBottom+stackOffset(b,target-groupBottom,t,reduced)};});
     // Draw old messages first, and reveal a new one only as its space opens.
     for(let i=layout.length-1;i>=0;i--){const {b,lines,w,h,top}=layout[i],motion=motionAt(t-b.start,b.until-t,reduced);if(!reduced&&i===0&&layout[1]&&t-b.start<SHIFT){const clearance=top-(layout[1].top+layout[1].h);motion.alpha*=clamp01((clearance+2)/Math.max(4,gap));}paintAnimated(g,{cx,top,w,h,lines,style:b.style,tail:i===0,tip:x},motion);}
     break;
    }
   }
   g.restore();
  }
  return {open,openNearby(){switchChannel('nearby');open()},accept,setScene,setRoster,reset,syncUI,draw,get active(){return active;}};
 }
 const api={create,products,concepts,normalizeStyle,preview,motionAt};if(typeof module==='object'&&module.exports)module.exports=api;else root.CitySpeech=api;
})(globalThis);
