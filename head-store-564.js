'use strict';
(()=>{
 const patchDoc=(ch,fn)=>{let doc=window.AVATAR_DOCS[ch];const patch=(a,b)=>{if(doc.split(a).length!==2)throw Error('5.6.4 '+ch+' kaynak uyuşmazlığı: '+a.slice(0,65));doc=doc.replace(a,b);};fn(patch);window.AVATAR_DOCS[ch]=doc;};
 patchDoc('gece',patch=>{
 patch("['Saçsız','Katlı bob','Uzun dalgalı'].entries()", "['Saçsız','Katlı bob','Uzun dalgalı','Çift topuz','At kuyruğu','Dağınık topuz','Kısa katlı'].entries()");
 patch('if(hairStyle===2){',`if(hairStyle>=3){
 const bun=(x,y,r)=>{ctx.beginPath();ctx.ellipse(x,y,r,r*.92,-.2,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=dark;ctx.lineWidth=.013;ctx.stroke();path(\x60M \x24{x-r*.60} \x24{y-r*.35} Q \x24{x} \x24{y-r*.87} \x24{x+r*.55} \x24{y-r*.45}\x60,null,light+'a0',.018);};
 if(hairStyle===3){if(back){bun(-.42,.02,.23);if(front||rear)bun(.42,.02,.23);ctx.restore();return;}}
 if(hairStyle===4){if(back){const dx=front?0:-.29;ctx.save();ctx.translate(dx,.16);ctx.rotate(sw*.75);path('M -.12 0 Q -.53 .10 -.49 .56 C -.48 .86 -.66 1.23 -.38 1.66 Q -.40 1.37 -.16 1.14 Q .12 .86 .19 .42 Q .23 .03 -.12 0 Z',shade);path('M -.24 .21 Q -.37 .58 -.34 .89 T -.39 1.48',null,light+'80',.017);ctx.restore();ctx.restore();return;}}
 if(hairStyle===5&&back){bun(front||rear?0:-.20,-.06,.30);ctx.restore();return;}
 if(back){ctx.restore();return;}
 if(rear){path('M -.52 .50 C -.60 .16 -.34 -.14 .02 -.13 C .35 -.14 .58 .11 .55 .45 Q .58 .76 .38 .94 Q .02 1.03 -.38 .94 Q -.57 .79 -.52 .50 Z',g);path('M -.30 .04 Q -.43 .45 -.28 .90 M .14 -.07 Q .38 .32 .30 .86',null,mid,.012);}
 else {path('M -.53 .57 C -.60 .20 -.40 -.12 -.06 -.13 C .30 -.16 .55 .08 .56 .39 Q .57 .53 .48 .63 Q .33 .53 .18 .37 Q .06 .48 -.13 .54 L -.06 .39 Q -.28 .58 -.43 .61 L -.42 .78 Q -.54 .73 -.53 .57 Z',g);path('M .18 .02 Q .04 .26 -.13 .42 Q -.30 .53 -.43 .54 M .26 .08 Q .38 .23 .49 .45',null,mid,.009);}
 if(hairStyle===4)path(rear?'M -.15 .23 Q 0 .12 .15 .23 L .14 .30 Q 0 .25 -.14 .30 Z':'M -.45 .14 Q -.36 .09 -.29 .16 L -.31 .22 Q -.38 .16 -.45 .22 Z','#b18ae2',dark,.012);
 ctx.restore();return;
}
if(hairStyle===2){`);
 patch("['Klasik','Yıldız','Kedi bakışı'],i=>eyeStyle=i", "['Klasik','Yıldız','Kedi bakışı','Piksel'],i=>eyeStyle=i");
 patch("}else{let g=cc.createRadialGradient(w*.5,h*.52", "}else if(eyeStyle===3){cc.fillStyle='#fff4dd';const q=Math.max(1,Math.floor(Math.min(w,h)*.14)),cx=Math.round(w*.5),cy=Math.round(h*.5);cc.fillRect(cx-q,cy-2*q,2*q,4*q);cc.fillRect(cx-2*q,cy-q,4*q,2*q);cc.fillStyle='#e5b5ff';cc.fillRect(cx+q,cy+q,q,q);}else{let g=cc.createRadialGradient(w*.5,h*.52");
 patch("['Doğal','Yumuşak','Belirgin'],i=>browStyle=i", "['Doğal','Yumuşak','Belirgin','Kavisli','Düz','Keskin'],i=>browStyle=i");
 patch('const ang=mood===2?inward*3.1:', 'const ang=browStyle===5?inward*4:mood===2?inward*3.1:');
 patch('const arch=browStyle===1?3.5:', 'const arch=browStyle===3?5:browStyle===4?0:browStyle===5?1:browStyle===1?3.5:');
 patch("['Doğal','Neşeli','Kararlı','Otomatik'],i=>{faceMood=i", "['Doğal','Neşeli','Kararlı','Otomatik','Üzgün','Şaşkın','Utangaç'],i=>{faceMood=i");
 patch("'Otomatik · koşarken kararlı, selamda neşeli'][i]", "'Otomatik · koşarken kararlı, selamda neşeli','Üzgün','Şaşkın','Utangaç'][i]");
 patch('if(mood===1){const es=data.eyes.length?', 'if(mood===1||mood===6){const es=data.eyes.length?');
 patch("['Yok','Metal','Dokuma'],i=>braceletStyle=i", "['Yok','Metal','Dokuma','Piksel','Pembe manşet','Siyah zımba'],i=>braceletStyle=i");
 patch("'Dokuma bileklik'][braceletStyle]", "'Dokuma bileklik','Piksel bileklik','Pembe manşet','Siyah zımba'][braceletStyle]");
 patch("if(braceletStyle===1){g.addColorStop(0,'#89643b');", "if(braceletStyle>=3){const colors=braceletStyle===3?['#392b60','#78e0da','#f0c66a']:braceletStyle===4?['#9d426e','#ee91bd','#ffd5e8']:['#211d2b','#4d4759','#c3c0cd'];path('M -2.5 -3.7 L 2.5 -3.7 L 2.5 3.7 L -2.5 3.7 Z',colors[1],colors[0],.5);ctx.fillStyle=colors[2];for(let y=-2.5;y<3;y+=2.5)ctx.fillRect(-.9,y,1.8,1.1);}else if(braceletStyle===1){g.addColorStop(0,'#89643b');");
 });
 patchDoc('golge',patch=>{
 patch('const storeVariants={top:',"const storeVariants={eye:{ice:'Buzul',crimson:'Kızıl tutulma',scan:'Altın tarama',star:'Parıltı'},brow:{thin:'İnce ton',natural:'Koyu doğal'},top:");
 patch('C=[v*.59,v*1.20,v*1.70];',"C=sampleProducts.eye==='ice'?[v*.60,v*1.25,v*1.75]:sampleProducts.eye==='crimson'?[v*1.85,v*.48,v*.65]:sampleProducts.eye==='scan'?[v*1.75,v*1.30,v*.35]:sampleProducts.eye==='star'?[v*1.25+30,v*.86+20,v*1.65+35]:[v*.59,v*1.20,v*1.70];");
 patch('C=[r*.76,g*.70,b*.75];',"C=sampleProducts.brow==='thin'?[r*.85+25,g*.82+19,b*.85+18]:sampleProducts.brow==='natural'?[r*.52,g*.55,b*.65]:[r*.76,g*.70,b*.75];");
 });
})();
