'use strict';
function tintHair8084(data,w,h,hex,{standalone=false,reference=null,pad=0}={}){
 if(!/^#[0-9a-f]{6}$/i.test(hex)||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||data.length!==w*h*4)return 0;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));let top=h,bottom=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>150){top=Math.min(top,y);bottom=Math.max(bottom,y);}
 if(bottom<=top)return 0;
 const end=Math.min(h-1,Math.ceil(top+(bottom-top)*(standalone?.96:.355))),seedEnd=top+Math.max(2,Math.ceil((end-top)*.45)),n=w*(end+1),mask=new Uint8Array(n),queue=new Int32Array(n);
 let head=0,tail=0;
 const ref=reference&&reference.width+2*pad===w&&reference.height+2*pad===h?reference:null;
 for(let y=top;y<=end;y++)for(let x=0;x<w;x++){
  const p=y*w+x,i=p*4,r=data[i],g=data[i+1],b=data[i+2],a=data[i+3],lum=(r+g+b)/3;
  // Conservative purple/neutral hair tones; warm skin, gold irises and white highlights excluded.
  if(a<100||lum>180||r-g<3||b-g<4||b<r*.77||r>g*1.65+12)continue;
  if(ref){const bx=x-pad,by=y-pad;if(bx>=0&&by>=0&&bx<ref.width&&by<ref.height){const j=(by*ref.width+bx)*4,other=ref.data;if(other[j+3]>=a-12&&Math.abs(r-other[j])+Math.abs(g-other[j+1])+Math.abs(b-other[j+2])<24)continue;}}
  mask[p]=1;if(y<=seedEnd){mask[p]=2;queue[tail++]=p;}
 }
 while(head<tail){const p=queue[head++],x=p%w;for(const q of [x>0?p-1:-1,x+1<w?p+1:-1,p-w,p+w]){if(q>=0&&q<n&&mask[q]===1){mask[q]=2;queue[tail++]=q;}}}
 for(let k=0;k<tail;k++){const i=queue[k]*4,lum=(data[i]+data[i+1]+data[i+2])/3;const factor=.55+lum/170,highlight=Math.max(0,lum-95)*.45;for(let j=0;j<3;j++)data[i+j]=Math.max(0,Math.min(255,rgb[j]*factor+highlight));}
 return tail;
}
window.MotionStore691=Object.freeze({tintHair8084,apply(ch,doc){const window={AVATAR_DOCS:{[ch]:doc}};
if(ch==='gece'){
(()=>{
 let doc=window.AVATAR_DOCS.gece;
 const patch=(a,b)=>{if(doc.split(a).length!==2)throw Error('Gece 5.6.2: uyumsuz çizim kaynağı: '+a.slice(0,60));doc=doc.replace(a,b);};
 patch('"Petrol","#327c7b",[50,124,123]]];','"Petrol","#327c7b",[50,124,123]],["Kömür","#292731",[41,39,49]],["Pudra","#dc87ae",[220,135,174]],["E-spor","#39294f",[57,41,79]]];');
 patch("modelOptions('topStyles',['Klasik','Varsity','Astral']", "modelOptions('topStyles',['Klasik','Varsity','Astral','Kalp','Yıldız']");
 // These patterns use the existing per-frame garment mask. No head/hand pixels are repainted.
 patch('if(k===1&&style===1){',`if(k===0&&(style===3||style===4)&&!rear){const cx=f>=32&&f<40?.50:.64,dx=(u-cx)/.17,dy=(v-.39)/.24;if(style===3){const x=dx*1.14,y=-dy*1.15;const z=x*x+y*y-1;if(z*z*z-x*x*y*y*y<0){ink=[232,93,150];opacity=.90;}}else{const a=Math.atan2(dy,dx)+Math.PI/2,r=Math.hypot(dx,dy),limit=.50+.35*Math.cos(5*a);if(r<limit){ink=[121,79,193];opacity=.90;}}}
if(k===1&&style===1){`);
 patch('if(cuff||hem)shade*=.77;',`if(cuff||hem)shade*=.77;
 if(outerColor===5&&!sleeve&&v>.18&&v<.67&&(Math.abs(abs-.30)<.032)){ink=[154,87,228];shade=.97;}
 if(outerStyle===1&&outerColor===3&&!rear&&!sleeve){const dx=(u-(front?.50:.72))/.16,dy=(v-.43)/.19;const skull=dx*dx+dy*dy<.66||Math.abs(dx)<.42&&dy>.35&&dy<.85;if(skull){ink=[211,207,222];shade=.96;if((Math.abs(dx-.32)<.18||Math.abs(dx+.32)<.18)&&Math.abs(dy)<.22||Math.abs(dx)<.12&&dy>.15&&dy<.40){ink=col;shade=.78;}}}`);
 window.AVATAR_DOCS.gece=doc;
})();

}
if(ch==='golge'){
(()=>{
 let doc=window.AVATAR_DOCS.golge;
 const patch=(a,b)=>{if(doc.split(a).length!==2)throw Error('Gölge 5.6.3: uyumsuz kaynak '+a.slice(0,70));doc=doc.replace(a,b);};
 patch('const sampleCache=new Map(), sampleSource=new WeakMap();',`const sampleCache=new Map(), sampleSource=new WeakMap();
 const storeVariants={top:{tee:'Oversize tişört',hoodie:'Mor detaylı hoodie',denim:'Kot ceket',bomber:'Bomber ceket',plaid:'Ekoseli gömlek',esports:'E-spor ceketi',track:'Analog Yarışçı'},bottom:{tech:'Techwear',ripped:'Yırtık denim',pleats:'Krem pileli',parachute:'Bordo paraşüt',layered:'Katmanlı şort',utility:'Haki utility',panel:'Frekans Pantolonu'},shoe:{chunky:'Chunky sneaker',retro:'Basketbol sneaker',boots:'Combat bot',runner:'Turkuaz koşu',skate:'Kahve süet',tech:'Neon tech',court:'Analog Court'}};
 const validProduct=(id,v)=>typeof v==='boolean'||(typeof v==='string'&&Object.hasOwn(storeVariants[id]||{},v));
 const tone=(v,col,boost=0)=>col.map(c=>c*(.45+v/125)+boost);
 function storeTop(id,v,t,u,back,side){const center=side?.52:.5,dx=Math.abs(u-center);switch(id){case 'tee':return tone(v,[104,109,119]);case 'hoodie':return tone(v,dx>.20||Math.abs(t-.42)<.009?[112,61,168]:[43,39,52]);case 'denim':return tone(v,Math.abs(dx-.12)<.009||Math.abs(t-.48)<.006?[133,163,193]:[65,102,150]);case 'bomber':return tone(v,t>.57||dx>.23?[35,40,46]:[73,98,85]);case 'plaid':return tone(v,(Math.floor(u*25)%4===0||Math.floor(t*47)%4===0)?[155,132,146]:(Math.floor(u*25)%4===1||Math.floor(t*47)%4===1)?[55,40,60]:[101,58,80]);case 'esports':return tone(v,Math.abs(dx-.19)<.025||(!back&&t>.44&&t<.46&&dx<.08)?[151,67,228]:[38,35,50]);case 'track':return tone(v,dx>.19?[235,114,64]:Math.abs(t-.48)<.015?[230,194,85]:[44,52,84]);}}
 function storeBottom(id,v,t,u){switch(id){case 'tech':return tone(v,Math.abs(t-.69)<.009||Math.abs(t-.75)<.009?[117,122,133]:[38,43,50]);case 'ripped':return tone(v,Math.abs(t-.70)<.012&&Math.sin(u*32)>0?[169,191,207]:[92,135,171]);case 'pleats':return tone(v,Math.floor(u*35)%4===0?[151,137,112]:[196,180,151]);case 'parachute':return tone(v,Math.abs(t-.76)<.007?[109,69,83]:[110,45,68]);case 'layered':return tone(v,t>.73&&u>.5?[91,85,108]:[46,41,59]);case 'utility':return tone(v,Math.abs(t-.73)<.009?[143,143,99]:[91,105,66]);case 'panel':return tone(v,Math.floor(u*12)%4===0?[104,61,171]:[48,55,82]);}}
 function storeShoe(id,v,t,u){switch(id){case 'chunky':return tone(v,t>.94?[187,173,150]:Math.floor(u*20)%4===0?[114,69,167]:[171,158,141]);case 'retro':return tone(v,t>.95?[195,183,172]:Math.floor(u*18)%3===0?[139,54,69]:[87,83,103]);case 'boots':return tone(v,t>.95?[83,84,91]:[35,38,45]);case 'runner':return tone(v,t>.95?[174,196,196]:[43,140,145]);case 'skate':return tone(v,t>.95?[170,148,112]:[119,81,53]);case 'tech':return tone(v,Math.floor(u*24)%4===0?[178,79,249]:[46,39,63]);case 'court':return tone(v,t>.95?[196,175,141]:Math.floor(u*16)%3===0?[225,113,68]:[68,91,140]);}}
 `);
 patch('C=stripe?[v*1.38+36,v*.83+10,v*1.55+45]:[r*.93,g*.83,b*1.19];',`C=typeof sampleProducts.top==='string'?storeTop(sampleProducts.top,v,t,u,back,side):stripe?[v*1.38+36,v*.83+10,v*1.55+45]:[r*.93,g*.83,b*1.19];`);
 patch('C=[r*.70,g*.77,b*.94];',`C=typeof sampleProducts.bottom==='string'?storeBottom(sampleProducts.bottom,v,t,u):[r*.70,g*.77,b*.94];`);
 patch('C=[r*1.08+9,g*.82,b*1.22+14];',`C=typeof sampleProducts.shoe==='string'?storeShoe(sampleProducts.shoe,v,t,u):[r*1.08+9,g*.82,b*1.22+14];`);
 patch("{value:true,label:'Test ürünü'}]", "{value:true,label:'Test ürünü'},...Object.entries(storeVariants[id]||{}).map(([value,label])=>({value,label}))]");
 patch('for(const k of Object.keys(sampleProducts))sampleProducts[k]=v[k]===true;sampleSync();return true;',`for(const k of Object.keys(sampleProducts))if(v[k]!==undefined&&!validProduct(k,v[k]))return false;for(const k of Object.keys(sampleProducts))sampleProducts[k]=v[k]??false;sampleSync();return true;`);
 patch("v[id]=id==='hair'?value:value==='true'||value===true;", "v[id]=id==='hair'?value:value==='true'?true:value==='false'?false:value;");
 window.AVATAR_DOCS.golge=doc;
})();

}
(()=>{
 const patchDoc=(ch,fn)=>{let doc=window.AVATAR_DOCS[ch];if(!doc)return;const patch=(a,b)=>{if(doc.split(a).length!==2)throw Error('5.6.4 '+ch+' kaynak uyuşmazlığı: '+a.slice(0,65));doc=doc.replace(a,b);};fn(patch);window.AVATAR_DOCS[ch]=doc;};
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

(()=>{
 const edit=(ch,fn)=>{let doc=window.AVATAR_DOCS[ch];if(!doc)return;fn((a,b)=>{if(doc.split(a).length!==2)throw Error('5.6.5 '+ch+' kaynak uyuşmazlığı: '+a.slice(0,70));doc=doc.replace(a,b);});window.AVATAR_DOCS[ch]=doc;};
 edit('gece',p=>{
 p("['Gümüş','#444252','#9b9aaa','#e5e2eb']]", "['Gümüş','#444252','#9b9aaa','#e5e2eb'],['Ay gümüşü','#39354e','#b6b2d9','#f0e9ff'],['Gece ipeği','#171022','#51345d','#a778b7']]");
 p('["E-spor","#39294f",[57,41,79]]]', '["E-spor","#39294f",[57,41,79]],["Ay muhafızı","#40355f",[64,53,95]],["Göksel zırh","#b6abd4",[182,171,212]],["Ay tutulması","#30264d",[48,38,77]]]');
 p('if(cuff||hem)shade*=.77;',`if(cuff||hem)shade*=.77;
 if(outerColor>=6){const edge=Math.abs(abs-.26)<.027||Math.abs(v-.74)<.022||cuff||hem;const plate=Math.abs(v-.32-.33*abs)<.024||Math.abs(v-.53+.22*abs)<.018; if(edge||plate){ink=outerColor===7?[236,217,161]:[187,159,233];shade=.98;} if(!rear&&!sleeve&&abs<.08&&Math.abs(v-.39)<.05){ink=[239,218,172];shade=1;}}`);
 p("['Kestane','#9c7154']]", "['Kestane','#9c7154'],['Yıldız','#b4a3d8']]");
 p('const colors=[[[222,214,216],[53,48,73],[156,105,77]],[[220,214,221],[57,48,86],[148,97,75]],[[161,145,132],[51,47,65],[115,75,54]]];', 'const colors=[[[222,214,216],[53,48,73],[156,105,77],[180,163,216]],[[220,214,221],[57,48,86],[148,97,75],[180,163,216]],[[161,145,132],[51,47,65],[115,75,54],[151,132,190]]];');
 });
 edit('golge',p=>{
 p("top:{tee:'Oversize", "top:{hunter:'Gölge Avcısı',armor:'Karanlık Zırh',mythic:'Karanlık Hükümdar',tee:'Oversize");
 p("bottom:{tech:'Techwear'", "bottom:{tactic:'Taktik Pantolon',mythic:'Hükümdar altı',tech:'Techwear'");
 p("shoe:{chunky:'Chunky", "shoe:{obsidian:'Obsidyen Botlar',mythic:'Hükümdar botu',chunky:'Chunky");
 p("switch(id){case 'tee':", "switch(id){case 'hunter':return tone(v,Math.abs(dx-.19)<.024||Math.abs(t-.52)<.012?[108,82,139]:[33,34,49]);case 'armor':return tone(v,Math.abs(t-.38-.22*dx)<.016||Math.abs(t-.54+.18*dx)<.014?[151,119,173]:[43,39,57]);case 'mythic':return tone(v,Math.abs(dx-.19)<.025||Math.abs(t-.38-.24*dx)<.018||Math.abs(t-.54+.20*dx)<.016?[211,102,151]:(!back&&dx<.045&&Math.abs(t-.46)<.032)?[248,172,190]:[30,23,44]);case 'tee':");
 p("switch(id){case 'tech':return tone(v,Math.abs(t-.69)", "switch(id){case 'tactic':return tone(v,Math.abs(t-.68)<.012||Math.abs(t-.76)<.009?[102,100,123]:[42,43,55]);case 'mythic':return tone(v,Math.abs(t-.69)<.012||Math.floor(u*18)%5===0?[133,67,111]:[32,27,46]);case 'tech':return tone(v,Math.abs(t-.69)");
 p("switch(id){case 'chunky':", "switch(id){case 'obsidian':return tone(v,t>.95||Math.abs(t-.91)<.009?[99,83,125]:[27,26,38]);case 'mythic':return tone(v,t>.95||Math.floor(u*20)%5===0?[154,76,117]:[29,23,40]);case 'chunky':");
 });
})();

if(ch==='gece'){
(()=>{let doc=window.AVATAR_DOCS.gece;
const p=(a,b)=>{if(doc.split(a).length!==2)throw Error('5.6.6 kaynak uyuşmazlığı: '+a.slice(0,65));doc=doc.replace(a,b);};
p("['Yıldız','#b4a3d8']]","['Yıldız','#b4a3d8'],['Pembe','#d98eae'],['Siyah','#343039'],['Disko','#8664d4']]");
p('[[[222,214,216],[53,48,73],[156,105,77],[180,163,216]],[[220,214,221],[57,48,86],[148,97,75],[180,163,216]],[[161,145,132],[51,47,65],[115,75,54],[151,132,190]]]','[[[222,214,216],[53,48,73],[156,105,77],[180,163,216],[217,142,174],[52,48,57],[134,100,212]],[[220,214,221],[57,48,86],[148,97,75],[180,163,216],[218,133,175],[49,46,57],[135,105,222]],[[161,145,132],[51,47,65],[115,75,54],[151,132,190],[192,111,150],[43,41,51],[107,77,181]]]');
p("['Klasik','Varsity','Astral','Kalp','Yıldız']","['Klasik','Varsity','Astral','Kalp','Yıldız','Sportif','Arcade']");
p("['Klasik','Sport','Cepli']","['Klasik','Sport','Cepli','Pile deseni','Ekose','Ritim deseni']");
p('if(k===1&&style===1){',`if(k===0&&style===5){ink=(u<.16||u>.84||Math.abs(v-.8)<.045)?[146,132,166]:[43,39,53];opacity=.97;}
if(k===0&&style===6){ink=[56,46,83];opacity=.94;if(v>.27&&v<.60&&Math.abs(u-.5)<.22){const x=Math.floor(u*24),y=Math.floor(v*21);ink=(x+y)%3===0?[92,221,215]:[208,125,242];}if(v>.84)ink=[226,177,91];}
if(k===1&&style===3){ink=Math.floor(u*16)%2===0?[39,34,48]:[73,65,87];opacity=.95;}
if(k===1&&style===4){ink=(Math.floor(u*16)%4===0||Math.floor(v*13)%4===0)?[157,111,188]:(Math.floor(u*16)%4===1||Math.floor(v*13)%4===1)?[60,39,84]:[96,59,128];opacity=.95;}
if(k===1&&style===5){ink=Math.abs(v-.22-.50*u)<.065?[233,180,113]:Math.abs(v-.34-.50*u)<.10?[94,202,205]:[81,47,121];opacity=.96;}
if(k===1&&style===1){`);
// Carry new patterns to the existing special pose recolor path as well.
p('if(topStyle===2){const d=Math.abs(u)*.65+Math.abs(v-.37);',`if(topStyle===5)tint(i,Math.abs(u)>.68?[146,132,166]:[43,39,53],Math.max(.5,lum/215),.96);if(topStyle===6)tint(i,v>.27&&v<.60&&Math.abs(u)<.40?[92,221,215]:[56,46,83],Math.max(.5,lum/215),.94);if(topStyle===2){const d=Math.abs(u)*.65+Math.abs(v-.37);`);
p('if(bottomStyle===1&&Math.abs(u)>.68)',`if(bottomStyle>=3){const a=Math.floor((u+1)*8),b=Math.floor(v*13);const col=bottomStyle===3?(a%2?[39,34,48]:[73,65,87]):bottomStyle===4?(a%4===0||b%4===0?[157,111,188]:[96,59,128]):Math.abs(v-.47-.25*u)<.10?[94,202,205]:[81,47,121];tint(i,col,Math.max(.5,lum/95),.93);}if(bottomStyle===1&&Math.abs(u)>.68)`);
p('const shCol=[[[222,214,216],[53,48,73],[156,105,77]],[[220,214,221],[57,48,86],[148,97,75]],[[161,145,132],[51,47,65],[115,75,54]]][shoeStyle][shoeColor];','const shCol=[[[222,214,216],[53,48,73],[156,105,77],[180,163,216],[217,142,174],[52,48,57],[134,100,212]],[[220,214,221],[57,48,86],[148,97,75],[180,163,216],[218,133,175],[49,46,57],[135,105,222]],[[161,145,132],[51,47,65],[115,75,54],[151,132,190],[192,111,150],[43,41,51],[107,77,181]]][shoeStyle][shoeColor];');
window.AVATAR_DOCS.gece=doc;
})();

}
if(ch==='gece'){
(()=>{let doc=window.AVATAR_DOCS.gece;const p=(a,b)=>{if(doc.split(a).length!==2)throw Error('5.6.7 Gece kaynak uyuşmazlığı: '+a.slice(0,70));doc=doc.replace(a,b);};
p("'Dağınık topuz','Kısa katlı'].entries()", "'Dağınık topuz','Kısa katlı','Kurdeleli taç örgüsü'].entries()");
p('if(hairStyle===3){if(back)',`if(hairStyle===7){if(back){ctx.restore();return;}const braid=(x,y,rot)=>{ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.beginPath();ctx.ellipse(0,0,.115,.072,0,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=dark;ctx.lineWidth=.012;ctx.stroke();ctx.restore();};if(rear)path('M -.52 .53 C -.58 .12 -.29 -.13 .04 -.13 C .43 -.14 .58 .13 .56 .51 Q .59 .86 .36 1.02 Q 0 1.10 -.40 .99 Q -.57 .80 -.52 .53 Z',g);else path('M -.52 .58 C -.59 .12 -.30 -.15 .04 -.13 C .43 -.14 .58 .13 .55 .45 Q .52 .59 .45 .63 Q .29 .45 .16 .36 Q -.09 .54 -.43 .58 L -.42 .82 Q -.54 .76 -.52 .58 Z',g);for(let i=0;i<11;i++){const a=Math.PI+i*Math.PI/10;braid(Math.cos(a)*.46,.29+Math.sin(a)*.32,a+Math.PI/2);}const rx=rear?0:-.35,ry=rear?.75:.17;path(\x60M \x24{rx} \x24{ry} l -.16 -.10 q -.09 .13 0 .22 l .16 -.09 l .16 .09 q .09 -.13 0 -.22 Z\x60,'#bd78c9','#67396e',.012);braid(rx,ry,0);ctx.restore();return;}
 if(hairStyle===3){if(back)`);
p("'Kedi bakışı','Piksel'],i=>eyeStyle=i", "'Kedi bakışı','Piksel','Yuvarlak','Badem','Uykulu'],i=>eyeStyle=i");
p('}else if(eyeStyle===3){',` }else if(eyeStyle>=4){const cx=w*.52,cy=h*.51,rx=w*(eyeStyle===4?.25:.30),ry=h*(eyeStyle===4?.33:eyeStyle===5?.20:.11);cc.fillStyle=eyePalettes[eyeColor][1];cc.beginPath();cc.ellipse(cx,cy,rx,ry,eyeStyle===5?-.18:0,0,Math.PI*2);cc.fill();cc.fillStyle='#39243e';cc.beginPath();cc.ellipse(cx,cy,rx*.46,ry*.85,0,0,Math.PI*2);cc.fill();cc.fillStyle='#fff7ff';cc.beginPath();cc.ellipse(cx-rx*.35,cy-ry*.36,Math.max(1,rx*.23),Math.max(.8,ry*.19),0,0,Math.PI*2);cc.fill();if(eyeStyle===6){cc.strokeStyle='#382634';cc.lineWidth=Math.max(1,h*.08);cc.beginPath();cc.moveTo(cx-rx,cy-ry*.45);cc.quadraticCurveTo(cx,cy-ry*1.1,cx+rx,cy-ry*.45);cc.stroke();}}else if(eyeStyle===3){`);
window.AVATAR_DOCS.gece=doc;
})();

}

 // 8.0.8.2: extend the existing iris-only masks, leaving other pixels untouched.
 const iris8082={gece:{brown:'#895331',pink:'#e877b2',red:'#d94b51',grey:'#a5aebc',teal:'#37c9c8',black:'#3b3b44'},golge:{gold:'#eab308',brown:'#85502e',blue:'#3085d6',green:'#32b66b',purple:'#9254dc',pink:'#e66ba5',red:'#c62b41',grey:'#aab2bf',teal:'#20c4c5',black:'#242329'}};
 const replace8082=(a,b)=>{const src=window.AVATAR_DOCS[ch];if(src.split(a).length!==2)throw Error('8.0.8.2 iris kaynak uyuşmazlığı: '+a.slice(0,60));window.AVATAR_DOCS[ch]=src.replace(a,b);};
 if(ch==='gece'){
  const palette=Object.entries(iris8082.gece),extra=palette.map(([k,hex])=>[k,hex,0]);
  replace8082("['Kehribar','#d5a054',105]];","['Kehribar','#d5a054',105],"+extra.map(e=>JSON.stringify(e)).join(',')+"];\nconst iris8082="+JSON.stringify(palette.map(([,hex])=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))))+";\nfunction irisTone8082(r,g,b,color){if(color<4)return hueShift(r,g,b,eyePalettes[color][2]);const mid=iris8082[color-4],shade=(r+g+b)/3-116;return mid.map(c=>Math.round(Math.max(0,Math.min(255,c+shade*.65))));}");
  replace8082("eyeColor?hueShift(r,g,b,eyePalettes[eyeColor][2]):[r,g,b]","eyeColor?irisTone8082(r,g,b,eyeColor):[r,g,b]");
  replace8082("const h=hueShift(r,g,b,eyePalettes[eyeColor][2]);blend(i,h,.9);","const h=irisTone8082(r,g,b,eyeColor);blend(i,h,.9);");
 }else if(ch==='golge'){
  const palette=iris8082.golge,options=Object.keys(palette).flatMap(k=>[['iris_'+k,k],['iris_star_'+k,k+' · yıldız']]);
  replace8082("eye:{ice:'Buzul',crimson:'Kızıl tutulma',scan:'Altın tarama',star:'Parıltı'}","eye:{ice:'Buzul',crimson:'Kızıl tutulma',scan:'Altın tarama',star:'Parıltı',..."+JSON.stringify(Object.fromEntries(options))+"}");
  replace8082("const storeVariants={","const iris8082="+JSON.stringify(Object.fromEntries(Object.entries(palette).map(([k,hex])=>[k,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))])))+";\nconst storeVariants={");
  replace8082("C=sampleProducts.eye==='ice'?","C=typeof sampleProducts.eye==='string'&&sampleProducts.eye.startsWith('iris_')?iris8082[sampleProducts.eye.replace(/^iris_(?:star_)?/,'')].map(c=>Math.max(0,Math.min(255,c+(v-105)*.72+(sampleProducts.eye.startsWith('iris_star_')?Math.max(0,v-115)*.25:0)))):sampleProducts.eye==='ice'?");
 }
if(ch==='golge'){
 const change=(a,b,count=1)=>{const src=window.AVATAR_DOCS[ch];if(src.split(a).length!==count+1)throw Error('8.0.8.4 saç kaynak uyuşmazlığı: '+a.slice(0,60));window.AVATAR_DOCS[ch]=src.split(a).join(b);};
 change("function drawSample(im,...args){ctx.drawImage(sampleImage(im),...args);}",tintHair8084.toString()+`
 let hairTint8084=null;const tintMeta8084=new WeakMap(),tintCache8084=new Map(),referenceCache8084=new WeakMap();
 function releaseTint8085(key,value){if(value!==key){value.width=0;value.height=0;}}
 function clearTint8084(){for(const [key,value] of tintCache8084)releaseTint8085(key,value);tintCache8084.clear();}
 function rememberTint8085(key,value){tintCache8084.set(key,value);if(tintCache8084.size>24){const old=tintCache8084.keys().next().value,entry=tintCache8084.get(old);tintCache8084.delete(old);releaseTint8085(old,entry);}return value;}
 function setHairTint8084(hex){const v=typeof hex==='string'&&/^#[0-9a-f]{6}$/i.test(hex)?hex:null;if(v!==hairTint8084){hairTint8084=v;clearTint8084();}}
 function reference8084(im){if(!im)return null;if(referenceCache8084.has(im))return referenceCache8084.get(im);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const z=g.getImageData(0,0,c.width,c.height);c.width=c.height=0;referenceCache8084.set(im,z);return z;}
 function tinted8084(im,source=im){if(!hairTint8084||!tintMeta8084.has(source))return im;if(tintCache8084.has(im))return tintCache8084.get(im);const meta=tintMeta8084.get(source),c=document.createElement('canvas');c.width=source.width;c.height=source.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0);const mask=g.getImageData(0,0,c.width,c.height),before=new Uint8ClampedArray(mask.data),changed=tintHair8084(mask.data,c.width,c.height,hairTint8084,{standalone:meta.standalone,reference:reference8084(meta.base),pad:meta.pad||0});if(!changed){c.width=c.height=0;return rememberTint8085(im,im);}if(im!==source){g.clearRect(0,0,c.width,c.height);g.drawImage(im,0,0);const out=g.getImageData(0,0,c.width,c.height);for(let i=0;i<mask.data.length;i+=4)if(mask.data[i]!==before[i]||mask.data[i+1]!==before[i+1]||mask.data[i+2]!==before[i+2]){out.data[i]=mask.data[i];out.data[i+1]=mask.data[i+1];out.data[i+2]=mask.data[i+2];}g.putImageData(out,0,0);}else g.putImageData(mask,0,0);return rememberTint8085(im,c);}
 function stableMotionHead2110(current,reference,dx,dy,join,padDelta=0){
 const pad=16,w=current.width,h=current.height;
 if(w!==reference.width||h-reference.height!==padDelta||!Number.isFinite(join)||!Number.isFinite(dx)||!Number.isFinite(dy)||join<24||join>h-12||Math.abs(dx)>12||Math.abs(dy)>16)return null;
 const c=document.createElement('canvas'),layer=document.createElement('canvas');c.width=layer.width=w;c.height=layer.height=h+pad;
 const g=c.getContext('2d'),q=layer.getContext('2d');
 // Keep the original torso/legs and foot anchor; use one consistent head at its frame-relative location.
 const gradient=ctx=>{const a=ctx.createLinearGradient(0,pad+join-9,0,pad+join);a.addColorStop(0,'rgba(0,0,0,1)');a.addColorStop(1,'rgba(0,0,0,0)');return a;};
 g.drawImage(current,0,pad);g.globalCompositeOperation='destination-out';g.fillStyle=gradient(g);g.fillRect(0,0,w,pad+join);
 q.drawImage(reference,dx,pad+dy);q.globalCompositeOperation='destination-in';q.fillStyle=gradient(q);q.fillRect(0,0,w,h+pad);
 g.globalCompositeOperation='lighter';g.drawImage(layer,0,0);g.globalCompositeOperation='source-over';layer.width=layer.height=0;
 return c;
}
 const frontHeadCache2105=new WeakMap();
 function drawSample(im,...args){
  const current=tinted8084(sampleImage(im),im),key=sampleSource.get(im)?.key;
  const cycle=/^(front|back|left|right|side)-(walk|run)-([0-7])$/.exec(key||'');
  if(args.length===4&&moving&&cycle&&cycle[3]!=='2'){
   const refKey=cycle[1]+'-'+cycle[2]+'-2';let reference=null,pad=0,refPad=0;
   if(im===images[key])reference=images[refKey];
   else if(im===curtainMotionImages[key]){reference=curtainMotionImages[refKey];pad=curtainMotionPads[key];refPad=curtainMotionPads[refKey];}
   else if(im===fittedMotionImages[key]){reference=fittedMotionImages[refKey];pad=fittedMotionPads[key];refPad=fittedMotionPads[refKey];}
   else if(im===fittedMotionImages['raven:'+key]){reference=fittedMotionImages['raven:'+refKey];pad=fittedMotionPads['raven:'+key];refPad=fittedMotionPads['raven:'+refKey];}
   const m=shortMeta[key],ref=shortMeta[refKey];
   if(reference&&m&&ref&&Number.isFinite(pad)&&Number.isFinite(refPad)){
    const canonical=tinted8084(sampleImage(reference),reference);
    let cached=frontHeadCache2105.get(current);
    if(!cached||cached.reference!==canonical){
     const dx=m[1]+m[3]/2-ref[1]-ref[3]/2,dy=m[2]-ref[2]+pad-refPad;
     cached={reference:canonical,frame:stableMotionHead2110(current,canonical,dx,dy,refPad+ref[2]+ref[4]+20+dy,pad-refPad)};
     frontHeadCache2105.set(current,cached);
    }
    if(cached.frame){const [x,y,w,h]=args,scale=h/current.height;ctx.drawImage(cached.frame,x,y-16*scale,w,h+16*scale);return;}
   }
  }
  ctx.drawImage(current,...args);
 }

 `);
 change("ready=true;setDir('front');setHair('curtain');","for(const [k,im] of Object.entries(fittedMotionImages)){const key=k.replace(/^raven:/,'');tintMeta8084.set(im,{base:images[key],pad:fittedMotionPads[k]});}for(const im of Object.values(modernClapImages))tintMeta8084.set(im,{});for(const src of [hairImages,sideHairImages,emoteHairImages])for(const im of Object.values(src))tintMeta8084.set(im,{standalone:true});ready=true;setDir('front');setHair('curtain');");
 change("ctx.drawImage(eh,x-w/2-40*scale","ctx.drawImage(tinted8084(eh),x-w/2-40*scale",2);
 change("ctx.drawImage(hi,-hw*scale*.5","ctx.drawImage(tinted8084(hi),-hw*scale*.5",2);
 change("window.avatarAdapter={get ready()","window.avatarAdapter={setHairTint:setHairTint8084,get ready()");
}
return window.AVATAR_DOCS[ch];}});
