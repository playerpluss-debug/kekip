'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SceneTheme699=api;})(globalThis,()=>{
const themes=Object.freeze({
arena:{name:'Neon Championship',floor:['#242039','#131421'],accent:'#a38aff',zones:{stage:['Şampiyonluk sahnesi','#7454b4'],lounge:['Dinlenme salonu','#326b98'],center:['Yarışma merkezi','#6946a4'],arcade:['Antrenman alanı','#25887f'],entry:['Arena girişi','#53467b']}},
late_answer:{name:'Gecikmeli Cevap · Prime Time',floor:['#202a42','#141727'],accent:'#74c9ff',zones:{stage:['Soru sahnesi','#355b9c'],teamA:['Yarışmacı alanı','#357aa3'],center:['Cevap alanı','#5358a4'],teamB:['Soru okuyan alanı','#7458a0'],entry:['Stüdyo girişi','#3d5075'],audience:['Bekleyen oyuncular','#435778'],control:['Yayın kontrol odası','#394b77']}},
microphone:{name:'Mikrofon Sende · Neon Live',floor:['#39243e','#1c1529'],accent:'#ff94ce',zones:{stage:['Performans sahnesi','#a34988'],teamA:['Backstage','#594b99'],center:['Dans pisti','#8145a7'],teamB:['Dinleyici locası','#955178'],entry:['Konser girişi','#63436e'],control:['Ses ve DJ kontrolü','#35647c'],lounge:['VIP sohbet alanı','#70588f']}},
court:{name:'KEKIP Mahkeme · Adalet Sarayı',floor:['#392e31','#211b22'],accent:'#e3bd84',zones:{stage:['Hakim ve mahkeme heyeti','#786047'],teamA:['Savcılık masası','#7b515a'],center:['Tanık ve ifade alanı','#68536e'],teamB:['Savunma masası','#52677b'],entry:['Adalet sarayı girişi','#6b5447'],audience:['İzleyici ve jüri alanı','#655646'],archive:['Delil ve dosya arşivi','#525e60']}},
auction:{name:'KEKIP Açık Artırma · Kraliyet Galerisi',floor:['#242b36','#171625'],accent:'#dfbd78',zones:{stage:['Müzayede sahnesi','#795d83'],gallery:['Sanat galerisi','#375e61'],vault:['Koleksiyon vitrini','#71613e'],center:['Teklif salonu','#624b83'],lounge:['VIP locası','#405d55'],appraisal:['Eser inceleme alanı','#65536d'],entry:['Galeri girişi','#68513e']}}
});
function get(id){return Object.hasOwn(themes,id)?themes[id]:null;}
function visualMap(map,id){const t=get(id);if(!t)return map;return {...map,name:t.name,zones:map.zones.map(z=>{const v=t.zones[z.id];return v?{...z,name:v[0],color:v[1]}:{...z};})};}
function paintPrimeTime(g,map){
 const zones=Object.fromEntries(map.zones.map(z=>[z.id,z]));
 const {stage,teamA,teamB,center,audience,control,entry}=zones;
 const cx=center.x+center.w/2;
 const line=(points,color,width=1,close=false)=>{
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();
  g.strokeStyle=color;g.lineWidth=width;g.stroke();
 };
 const polygon=(points,color)=>{
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=color;g.fill();
 };
 const shape=(z,inset=0,cut=20)=>{
  const x=z.x+inset,y=z.y+inset,w=z.w-2*inset,h=z.h-2*inset;
  return [[x,y+cut],[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h-cut],[x+w-cut,y+h],[x+cut,y+h],[x,y+h-cut]];
 };
 const gradient=(y,h,a,b)=>{
  const d=g.createLinearGradient(0,y,0,y+h);d.addColorStop(0,a);d.addColorStop(1,b);return d;
 };
 const panel=(z,a,b,accent)=>{
  const points=shape(z);
  polygon(points,gradient(z.y,z.h,a,b));
  line(points,accent+'a0',2,true);
  line(shape(z,9,14),accent+'3e',1,true);
 };
 const label=(text,x,y,size,color,align='center')=>{
  g.font='800 '+size+'px system-ui';g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y);
 };
 const signal=(x,y,w,accent)=>{
  g.fillStyle=accent+'22';g.fillRect(x,y,w,24);
  for(let i=0;i<Math.floor(w/11);i++){
   const h=4+(i*7%17);g.fillStyle=accent+(i%5===0?'b0':'65');g.fillRect(x+i*11+2,y+22-h,7,h);
  }
 };
 g.save();
 g.fillStyle=gradient(0,map.height,'#18263c','#171626');g.fillRect(0,0,map.width,map.height);
 for(let y=56;y<map.height-43;y+=64)line([[42,y],[map.width-42,y]],'#b2c5ef13');
 for(let x=42;x<map.width-42;x+=104)line([[x,44],[x,map.height-44]],'#b2c5ef12');
 // The broadcast roof ribs remain in the existing wall margin.
 g.fillStyle='#182132';g.fillRect(0,0,map.width,44);
 for(let x=54;x<map.width-75;x+=58){g.fillStyle=x%4===2?'#7ee5ff78':'#b2a5fa50';g.fillRect(x,25,39,4);}
 line([[42,map.height-42],[42,43],[map.width-42,43],[map.width-42,map.height-42]],'#61799c',2);
 panel(stage,'#31496e','#24364f','#86d9ff');
 const sy=stage.y,sx=stage.x,sw=stage.w;
 for(let i=0;i<9;i++)for(const x of [sx+38+i*24,sx+sw-50-i*24]){
  g.fillStyle=i%3===0?'#8edfff82':'#a88fff45';g.fillRect(x,sy+34,7,111);
 }
 line([[sx+28,sy+160],[sx+28,sy+204],[sx+68,sy+223],[sx+sw-68,sy+223],[sx+sw-28,sy+204],[sx+sw-28,sy+160]],'#96e2ff',3);
 label('YAYIN SAHNESİ',cx,stage.y+stage.h-11,16,'#e3edff');
 for(const side of [-1,1]){const x=cx+side*stage.w*.34;for(let i=0;i<4;i++){const y=sy+45+i*25;line([[x-22,y],[x+22,y]],i%2?'#7edbff99':'#c0aaff99',3);}}
 for(let i=0;i<3;i++)line([[sx+65+i*10,sy+stage.h-38+i*7],[sx+sw-65-i*10,sy+stage.h-38+i*7]],'#8bdcff66',2);
 for(const [x,side] of [[610,-1],[1150,1]]){
  line([[x,355],[x+side*25,385],[x+side*102,385]],'#83c8ed70',2);
  for(let d=-1;d<=1;d++)line([[x-29,355+14*d],[x+29,355+14*d]],'#b0a5fa66');
 }
 panel(teamA,'#24415d','#192c43','#70ddfa');panel(teamB,'#373454','#282740','#bd9af9');
 for(const [z,accent,text] of [[teamA,'#a0e9ff','YARIŞMACI KÜRSÜLERİ'],[teamB,'#dcc9ff','SORU OKUYAN']]){
  const x=z.x+22,y=z.y+z.h-45;
  signal(x,y-61,z.w-44,accent);
  label(text,x,y,19,accent,'left');
  for(let i=0;i<5;i++)line([[x+i*37,z.y+25],[x+i*37+18,z.y+25]],accent+'88',2);
 }
 panel(center,'#2e3959','#22253e','#a4a1ef');
 const cy=center.y+center.h*.57;
 for(const [rx,ry,color] of [[174,98,'#aeb2ff66'],[148,75,'#9bc5f28c'],[111,53,'#8d9ce256']]){
  g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=2;g.stroke();
 }
 for(let i=0;i<14;i++){const theta=i*Math.PI/7;line([[cx+158*Math.cos(theta),cy+81*Math.sin(theta)],[cx+169*Math.cos(theta),cy+88*Math.sin(theta)]],i%7?'#b8a9fa88':'#83ecfa',2);}
 for(let i=0;i<32;i++){const a=i*Math.PI/16;line([[cx+185*Math.cos(a),cy+105*Math.sin(a)],[cx+193*Math.cos(a),cy+112*Math.sin(a)]],i%4===0?'#8aeaff':'#7588bd66',2);}
 label('CEVAP ALANI',cx,cy+12,24,'#dce7ff');
 label('PRIME TIME',cx,cy-23,15,'#91d9ff');
 line([[cx-92,cy+111],[cx-92,entry.y-11]],'#7ec3ed76',2);
 line([[cx+92,cy+111],[cx+92,entry.y-11]],'#b59ce976',2);
 panel(audience,'#27364b','#1c2738','#88aed7');panel(control,'#293752','#202740','#a5a9f5');
 label('İZLEYİCİ',audience.x+24,audience.y+audience.h-24,17,'#c5e2ff','left');
 label('YAYIN KONTROL',control.x+24,control.y+31,17,'#d8d1ff','left');
 signal(control.x+31,control.y+65,control.w-62,'#82dff3');
 signal(control.x+31,control.y+110,control.w-62,'#bca4fc');
 for(let i=0;i<8;i++){const x=control.x+39+i*56;line([[x,control.y+157],[x,control.y+188]],'#bfd0f666',2);line([[x-6,control.y+165+i%3*7],[x+6,control.y+165+i%3*7]],'#bacfff',3);}
 panel(entry,'#293853','#1c2338','#93bdf0');
 for(const offset of [-116,116])line([[cx+offset,entry.y+entry.h-19],[cx+offset,entry.y+56],[cx+offset*.66,entry.y+24]],'#8edcff9e',3);
 for(let i=0;i<4;i++){const y=entry.y+65+i*24;line([[cx-22,y+9],[cx,y],[cx+22,y+9]],'#8edcff88',2);}
 label('STÜDYO GİRİŞİ',cx,entry.y+30,20,'#dbeaff');
 g.restore();
}
function paintNeonLive(g,map){
 const zones=Object.fromEntries(map.zones.map(z=>[z.id,z]));
 const {stage,teamA:backstage,teamB:audience,center,control,lounge,entry}=zones;
 const cx=center.x+center.w/2;
 const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 const gradient=(y,h,a,b)=>{const grad=g.createLinearGradient(0,y,0,y+h);grad.addColorStop(0,a);grad.addColorStop(1,b);return grad;};
 const line=(points,color,width=1)=>{
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.stroke();
 };
 const glow=(points,color)=>{
  line(points,color+'22',18);line(points,color+'72',6);line(points,color+'df',2);
 };
 const label=(text,x,y,size,color)=>{
  g.textAlign='center';g.textBaseline='middle';g.font='800 '+size+'px system-ui';g.fillStyle=color;g.fillText(text,x,y);
 };
 const room=(z,base,end,accent)=>{
  const {x,y,w,h}=z;
  g.beginPath();g.roundRect(x,y,w,h,18);g.fillStyle=gradient(y,h,base,end);g.fill();g.strokeStyle=accent+'77';g.lineWidth=2;g.stroke();
  g.beginPath();g.roundRect(x+11,y+11,w-22,h-22,13);g.strokeStyle=accent+'35';g.lineWidth=1;g.stroke();
 };
 const ropes=(z,color)=>{
  const {x,y,w,h}=z;
  for(const px of [x+20,x+w-20]){
   line([[px,y+43],[px,y+h-43]],color+'73',2);
   for(let py=y+43;py<=y+h-43;py+=44){g.beginPath();g.arc(px,py,2.5,0,Math.PI*2);g.fillStyle=color;g.fill();}
  }
 };
 g.save();
 fill(0,0,map.width,map.height,gradient(0,map.height,'#24142f','#0c1425'));
 for(let y=53;y<map.height-41;y+=54)line([[44,y],[map.width-44,y]],'#b48bc815');
 for(let x=64;x<map.width-44;x+=117)line([[x,45],[x,map.height-40]],'#a78fc514');
 fill(0,0,map.width,44,'#20172b');
 for(let x=55;x<map.width-55;x+=70)fill(x,27,51,3,x%4===1?'#ee96d172':'#7de2e87a');
 line([[43,map.height-37],[43,44],[map.width-43,44],[map.width-43,map.height-37]],'#79568a',2);

 room(stage,'#40203f','#321f3b','#f398db');
 const sx=stage.x,sy=stage.y,sw=stage.w,sh=stage.h;
 fill(sx+31,sy+105,sw-62,sh-138,gradient(sy+105,sh-138,'#503052','#211d39'));for(const side of [-1,1]){const x=cx+side*sw*.29;glow([[x,sy+sh-65],[cx+side*sw*.12,sy+sh-105],[cx+side*sw*.06,sy+sh-105]],side<0?'#f398db':'#80e8e5');}
 for(let y=sy+117;y<sy+sh-33;y+=13)line([[sx+37,y],[sx+sw-37,y]],'#c881b125');
 for(const side of [-1,1]){
  const x=cx+side*312;
  for(let i=0;i<5;i++)line([[x+side*i*14,sy+39],[x+side*(i*14-32),sy+143]],i%2?'#88e9e768':'#e885c482',3);
 }
 glow([[sx+28,sy+173],[sx+28,sy+sh-57],[sx+76,sy+sh-26],[sx+sw-76,sy+sh-26],[sx+sw-28,sy+sh-57],[sx+sw-28,sy+173]],'#f59ae0');
 label('PERFORMANS SAHNESİ',cx,sy+sh-46,18,'#f7c7ea');

 room(center,'#281d3a','#21182f','#bd8ceb');
 for(let row=0;row<7;row++)for(let col=0;col<12;col++){
  const cellW=(center.w-72)/12,cellH=(center.h-110)/7,x=center.x+36+col*cellW,y=center.y+42+row*cellH;
  const shades=['#433057','#3b2c4f','#4b2b4e','#303b4f'];
  fill(x,y,cellW-4,cellH-4,shades[(col+row*3)%4]);
  line([[x,y+cellH-5],[x,y],[x+cellW-5,y]],(col+row)%3?'#9f7bdc55':'#83ddeb92',1);if((col+row)%4===0)fill(x+5,y+5,cellW-14,2,'#f4a2dc55');
 }
 for(const x of [center.x+45,center.x+center.w-45])glow([[x,center.y+65],[x,center.y+center.h-65]],'#d18eea');
 fill(cx-135,center.y+center.h-42,270,25,'#251832d9');
 label('DANS PİSTİ',cx,center.y+center.h-29,20,'#e7caff');

 room(backstage,'#322746','#282139','#b196e7');
 room(control,'#1e3c46','#1c2b3a','#80e8e5');
 room(lounge,'#37283d','#2b2035','#efb8d6');
 room(audience,'#412341','#2b2035','#e9a6d5');
 for(const z of [backstage,lounge,audience])ropes(z,'#c99dd2');
 for(let i=0;i<12;i++){
  const x=control.x+34+i*20,h=10+(i*11%34);
  fill(x,control.y+control.h-65-h,12,h,i%3?'#79dfdbaa':'#e99bd1aa');
 }
 for(let i=0;i<7;i++)for(let j=0;j<10;j++){
  const x=lounge.x+44+i*31,y=lounge.y+40+j*26;
  line([[x-4,y],[x,y-4],[x+4,y],[x,y+4],[x-4,y]],'#d999bf33');
 }
 label('BACKSTAGE',backstage.x+backstage.w/2,backstage.y+backstage.h-35,17,'#decbfa');
 label('DJ KONTROL',control.x+control.w/2,control.y+control.h-35,17,'#b9ffff');
 label('VIP LOCA',lounge.x+lounge.w/2,lounge.y+lounge.h-36,18,'#f7cde1');
 label('DİNLEYİCİ LOCASI',audience.x+audience.w/2,audience.y+audience.h-32,16,'#f3c4e6');
 room(entry,'#362641','#221a30','#df9ad7');for(let k=0;k<5;k++){const y=entry.y+65+k*(entry.h-90)/5;line([[cx-95,y],[cx+95,y]],k%2?'#80e8e533':'#f398db44',2);}
 for(const offset of [-133,133]){
  glow([[cx+offset,entry.y+entry.h-24],[cx+offset,entry.y+47],[cx+offset*.72,entry.y+18]],offset<0?'#eaa4db':'#81e3eb');
  line([[cx+offset*.72,entry.y-7],[cx+offset*.72,center.y+center.h+12]],'#d8a1e862',2);
 }
 label('KONSER GİRİŞİ',cx,entry.y+30,17,'#eed0ee');
 g.restore();
}
function paintJusticePalace(g,map){
 const zones=Object.fromEntries(map.zones.map(z=>[z.id,z]));
 const {stage,teamA,teamB,center,audience,archive,entry}=zones;
 const cx=center.x+center.w/2;
 const gradient=(y,h,a,b)=>{const d=g.createLinearGradient(0,y,0,y+h);d.addColorStop(0,a);d.addColorStop(1,b);return d;};
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const stroke=(points,c,w=1,closed=false)=>{
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(closed)g.closePath();
  g.strokeStyle=c;g.lineWidth=w;g.stroke();
 };
 const label=(value,x,y,sz,c)=>{
  g.fillStyle=c;g.font='700 '+sz+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(value,x,y);
 };
 const border=(z,accent,outer,inner)=>{
  const {x,y,w,h}=z;
  fill(x,y,w,h,gradient(y,h,outer,inner));
  for(const offset of [1,9]){
   g.strokeStyle=accent+(offset===1?'a0':'55');g.lineWidth=offset===1?2:1;g.strokeRect(x+offset,y+offset,w-2*offset,h-2*offset);
  }
  for(const dx of [14,w-20])for(const dy of [14,h-20])fill(x+dx,y+dy,6,6,accent);
 };
 const carpet=(x,y,w,h)=>{
  fill(x,y,w,h,gradient(y,h,'#713b46','#442735'));
  g.strokeStyle='#b58c68';g.lineWidth=2;g.strokeRect(x+4,y+4,w-8,h-8);
  g.strokeStyle='#cc9d6461';g.lineWidth=1;g.strokeRect(x+10,y+10,w-20,h-20);
 };
 const plate=(text,x,y,w)=>{
  fill(x-w/2,y-15,w,30,'#3f3031');g.strokeStyle='#b7996c';g.strokeRect(x-w/2,y-15,w,30);
  label(text,x,y,16,'#f4dfbd');
 };
 g.save();
 fill(0,0,map.width,map.height,gradient(0,map.height,'#504943','#353037'));
 for(let y=49,row=0;y<map.height-43;y+=95,row++)for(let x=48,col=0;x<map.width-43;x+=110,col++){
  const w=Math.min(108,map.width-47-x),h=Math.min(93,map.height-45-y);
  if(w<1||h<1)continue;
  const tones=['#82766a','#8b7e70','#796f68','#756963'];
  fill(x,y,w,h,tones[(col+row*3)%4]);
  if((col+row)%3===0&&w>38&&h>36){
   g.beginPath();g.moveTo(x+3,y+h*.77);
   g.bezierCurveTo(x+w*.30,y+h*.23,x+w*.53,y+h*.84,x+w*.92,y+h*.17);
   g.strokeStyle='#c0b1a639';g.lineWidth=1;g.stroke();
  }
 }
 fill(0,0,map.width,45,gradient(0,45,'#443335','#31272b'));
 for(let x=50;x<map.width-105;x+=130){fill(x,10,108,26,'#694b3f');g.strokeStyle='#b695674b';g.strokeRect(x+2,12,104,22);}
 stroke([[46,map.height-43],[46,46],[map.width-46,46],[map.width-46,map.height-43]],'#c4a875',2);

 border(stage,'#d6b680','#695044','#49382f');
 const sx=stage.x,sy=stage.y,sw=stage.w,sh=stage.h;
 for(let y=sy+23;y<sy+sh-20;y+=22)stroke([[sx+26,y],[sx+sw-26,y]],'#ddc5a139');for(const side of [-1,1]){const x=sx+sw/2+side*sw*.36;for(let k=0;k<3;k++)stroke([[x-22+k*22,sy+30],[x-22+k*22,sy+sh-62]],'#d6b68055',2);}
 fill(sx+128,sy+149,sw-256,78,gradient(sy+149,78,'#6e4e42','#65453c'));
 for(let x=sx+156;x<sx+sw-152;x+=69)stroke([[x,sy+151],[x,sy+222]],'#b88c6639');
 for(let i=0;i<3;i++)stroke([[sx+97+i*12,sy+sh-47+i*9],[sx+sw-97-i*12,sy+sh-47+i*9]],i===2?'#ead5ac77':'#cfae795c',2);
 plate('HÂKİM VE MAHKEME HEYETİ',cx,stage.y+stage.h+20,318);

 border(center,'#bba379','#827264','#756458');
 carpet(center.x+105,center.y+22,center.w-210,center.h-44);
 const cy=center.y+center.h*.58;
 for(const [rx,ry] of [[126,65],[111,54]]){g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.strokeStyle='#d5ac7e70';g.lineWidth=2;g.stroke();}stroke([[cx-45,cy],[cx,cy-24],[cx+45,cy],[cx,cy+24]],'#d5ac7e88',2,true);
 for(const side of [-1,1])stroke([[cx+side*129,cy],[cx+side*152,cy-13],[cx+side*175,cy],[cx+side*152,cy+13],[cx+side*129,cy]],'#d5ac7e70');
 plate('TANIK VE İFADE ALANI',cx,center.y+center.h-43,248);
 for(const [z,txt,accent] of [[teamA,'SAVCILIK','#d4a484'],[teamB,'SAVUNMA','#adbbbf']]){
  border(z,accent,z===teamA?'#765b57':'#626f75',z===teamA?'#5d4b4c':'#515c64');
  carpet(z.x+42,z.y+81,z.w-84,155);
  for(let i=0;i<4;i++)stroke([[z.x+32+i*31,z.y+27],[z.x+50+i*31,z.y+27]],accent+'be',2);
  plate(txt,z.x+z.w/2,z.y+z.h-106,177);
 }
 border(audience,'#c5ac80','#786858','#69574c');
 border(archive,'#b1a284','#737366','#5d6059');
 for(let i=0;i<5;i++){
  const y=audience.y+58+i*49;
  stroke([[audience.x+38,y],[audience.x+audience.w-38,y]],'#e1c19b4a',2);
 }
 for(let i=0;i<5;i++){
  const x=archive.x+41+i*99;
  stroke([[x,archive.y+68],[x,archive.y+archive.h-82]],'#d5c7a64c',2);
 }
 plate('İZLEYİCİ VE JÜRİ',audience.x+audience.w/2,audience.y+audience.h-31,231);
 plate('DELİL VE DOSYA ARŞİVİ',archive.x+archive.w/2,archive.y+archive.h-31,246);
 carpet(cx-90,center.y+center.h+12,180,entry.y-center.y-center.h-20);
 border(entry,'#c9aa77','#7c6b5b','#66554c');
 carpet(cx-143,entry.y+21,286,entry.h-24);for(const dx of [-155,155])stroke([[cx+dx,entry.y+26],[cx+dx,entry.y+entry.h-16]],'#d6b68099',2);
 plate('ADALET SARAYI GİRİŞİ',cx,entry.y-23,245);
 g.restore();
}
function paintRoyalGallery(g,map){
 const zones=Object.fromEntries(map.zones.map(z=>[z.id,z]));
 const {stage,gallery,vault,center,lounge,appraisal,entry}=zones;
 const cx=center.x+center.w/2;
 const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 const gradient=(y,h,a,b)=>{const d=g.createLinearGradient(0,y,0,y+h);d.addColorStop(0,a);d.addColorStop(1,b);return d;};
 const line=(points,color,width=1,closed=false)=>{
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(closed)g.closePath();
  g.strokeStyle=color;g.lineWidth=width;g.stroke();
 };
 const label=(value,x,y,size,color='#fae5b5')=>{
  g.font='700 '+size+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(value,x,y);
 };
 const plate=(value,x,y,w)=>{
  fill(x-w/2,y-15,w,30,'#233336');
  g.strokeStyle='#c9ab74';g.lineWidth=1;g.strokeRect(x-w/2,y-15,w,30);
  label(value,x,y,17);
 };
 const room=(z,top,bottom,accent)=>{
  const {x,y,w,h}=z;
  fill(x,y,w,h,gradient(y,h,top,bottom));
  g.strokeStyle=accent+'ac';g.lineWidth=2;g.strokeRect(x+1,y+1,w-2,h-2);
  g.strokeStyle=accent+'55';g.lineWidth=1;g.strokeRect(x+12,y+12,w-24,h-24);
  for(const px of [x+8,x+w-8])for(const py of [y+8,y+h-8])line([[px-4,py],[px,py-4],[px+4,py],[px,py+4]],accent,1,true);
 };
 const runner=(x,y,w,h,top='#28534b',bottom='#233e3a')=>{
  fill(x,y,w,h,gradient(y,h,top,bottom));
  g.strokeStyle='#d1af76a0';g.lineWidth=1.5;g.strokeRect(x+4,y+4,w-8,h-8);
  g.strokeStyle='#d1af7649';g.strokeRect(x+10,y+10,w-20,h-20);
 };
 const medallion=(x,y,a,b,accent)=>{
  for(const [w,h] of [[a,b],[a*.79,b*.79]]){
   g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.strokeStyle=accent;g.lineWidth=1.6;g.stroke();
  }
  line([[x-a*.40,y],[x,y-b*.58],[x+a*.40,y],[x,y+b*.58]],accent,1,true);
 };
 g.save();
 fill(0,0,map.width,map.height,gradient(0,map.height,'#283839','#1b292d'));
 for(let y=51,row=0;y<map.height-44;y+=92,row++)for(let x=47,col=0;x<map.width-47;x+=112,col++){
  const w=Math.min(110,map.width-x-47),h=Math.min(90,map.height-y-45);
  if(w<=0||h<=0)continue;
  fill(x,y,w,h,['#394848','#3b4848','#354445'][(col+row)%3]);
  if((col+row)%4===0){
   g.beginPath();g.moveTo(x+4,y+h*.71);g.quadraticCurveTo(x+w*.54,y+h*.23,x+w-3,y+h*.45);
   g.strokeStyle='#a8b7aa2e';g.lineWidth=1;g.stroke();
  }
 }
 fill(0,0,map.width,43,gradient(0,43,'#4c4536','#282d2c'));
 for(let x=64;x<map.width-80;x+=108){fill(x,13,72,13,'#82734c');fill(x+5,16,62,6,'#c4ad726b');}
 line([[45,map.height-43],[45,43],[map.width-45,43],[map.width-45,map.height-43]],'#bea575',2);
 room(stage,'#594c56','#423845','#daa976');
 const x=stage.x,y=stage.y,w=stage.w;
 for(let i=0;i<8;i++){
  const offset=22+i*12;
  line([[x+offset,y+18],[x+offset,y+stage.h-70]],'#c88e8f38',2);
  line([[x+w-offset,y+18],[x+w-offset,y+stage.h-70]],'#c88e8f38',2);
 }
 runner(x+146,y+113,w-292,130,'#66515c','#4c3948');
 for(let i=0;i<3;i++)line([[x+107+i*11,y+stage.h-17+i*7],[x+w-107-i*11,y+stage.h-17+i*7]],'#e6be7a75',2);
 plate('MÜZAYEDE SAHNESİ',cx,y+stage.h+24,248);
 room(gallery,'#3c655a','#314b49','#b0c092');
 room(vault,'#5e5942','#514b3b','#e5c682');
 room(lounge,'#406456','#334f49','#c4c59a');
 room(appraisal,'#514d5e','#413e4c','#cfbaa5');
 for(const [z,accent] of [[gallery,'#cdd7a4'],[vault,'#e0c683']]){
  for(let i=0;i<3;i++){
   const px=z.x+61+i*(z.w-122)/2;
   g.beginPath();g.ellipse(px,z.y+195,36,14,0,0,Math.PI*2);g.strokeStyle=accent+'48';g.lineWidth=1.5;g.stroke();
  }
  runner(z.x+38,z.y+274,z.w-76,116,z===gallery?'#426d60':'#6a6044',z===gallery?'#35544b':'#585040');
 }
 medallion(lounge.x+lounge.w/2,lounge.y+lounge.h*.50,138,76,'#bfd0a65c');
 for(let i=0;i<6;i++){const offset=24+i*34;line([[appraisal.x+35,appraisal.y+102+offset],[appraisal.x+appraisal.w-35,appraisal.y+102+offset]],'#d4c4b542');}
 plate('SANAT GALERİSİ',gallery.x+gallery.w/2,gallery.y+gallery.h-42,234);
 plate('KOLEKSİYON VİTRİNİ',vault.x+vault.w/2,vault.y+vault.h-42,272);
 plate('VIP LOCA',lounge.x+lounge.w/2,lounge.y+lounge.h-44,196);
 plate('ESER İNCELEME ALANI',appraisal.x+appraisal.w/2,appraisal.y+289,262);
 room(center,'#475a55','#394b48','#cfb47c');
 runner(cx-72,center.y+23,144,center.h-46);
 medallion(cx,center.y+center.h*.49,129,83,'#d9c291ae');
 for(const px of [center.x+93,center.x+center.w-93]){
  line([[px,center.y+45],[px,center.y+center.h-45]],'#debf8066',2);
  for(let i=0;i<4;i++)line([[px-16,center.y+98+i*92],[px+16,center.y+98+i*92]],'#dbb87f7a');
 }
 plate('TEKLİF SALONU',cx,center.y+center.h-29,211);
 room(entry,'#50594a','#3b493f','#d5b77c');
 runner(cx-139,entry.y+26,278,entry.h-42);
 for(const px of [cx-168,cx+168])line([[px,entry.y+34],[px,entry.y+entry.h-24]],'#e3c38599',2);
 plate('GALERİ GİRİŞİ',cx,entry.y+43,208);
 g.restore();
}
function paintArena900(g,map){
 const zones=Object.fromEntries(map.zones.map(z=>[z.id,z]));
 const {stage,center,lounge,arcade,entry}=zones;
 const cx=center.x+center.w/2,cy=center.y+center.h/2;
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const gradient=(y,h,a,b)=>{const d=g.createLinearGradient(0,y,0,y+h);d.addColorStop(0,a);d.addColorStop(1,b);return d;};
 const line=(pts,c,w=1,closed=false)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(closed)g.closePath();g.strokeStyle=c;g.lineWidth=w;g.stroke();};
 const label=(s,x,y,c,size=18)=>{g.fillStyle=c;g.font='800 '+size+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);};
 const panel=(z,a,b,c)=>{const {x,y,w,h}=z;g.beginPath();g.roundRect(x,y,w,h,24);g.fillStyle=gradient(y,h,a,b);g.fill();g.strokeStyle=c+'aa';g.lineWidth=3;g.stroke();g.beginPath();g.roundRect(x+10,y+10,w-20,h-20,16);g.strokeStyle=c+'40';g.lineWidth=1;g.stroke();};
 g.save();
 fill(0,0,map.width,map.height,gradient(0,map.height,'#202039','#101323'));
 for(let y=48;y<map.height-48;y+=72)for(let x=48;x<map.width-48;x+=96){const w=Math.min(94,map.width-48-x),h=Math.min(70,map.height-48-y);fill(x,y,w,h,(Math.floor(x/96)+Math.floor(y/72))%2?'#202338':'#25283e');}
 fill(0,0,map.width,44,'#111526');
 for(let x=56;x<map.width-60;x+=80)fill(x,23,56,4,x%3?'#9275ed':'#64e4e6');
 line([[48,map.height-48],[48,48],[map.width-48,48],[map.width-48,map.height-48]],'#65598e',2);
 panel(stage,'#413360','#24243e','#b397ff');
 panel(center,'#343051','#20233b','#a38aff');
 panel(lounge,'#293d54','#202b40','#72b9ec');
 panel(arcade,'#20464b','#20343e','#65e1c8');
 panel(entry,'#332b4b','#202337','#a38aff');
 for(let i=0;i<3;i++){const y=stage.y+stage.h-22+i*7;line([[stage.x+100+i*12,y],[stage.x+stage.w-100-i*12,y]],'#c3a5ff99',2);}
 for(const [rx,ry,c] of [[280,168,'#a38aff88'],[250,144,'#76dbe888'],[176,100,'#a38aff55']]){g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=3;g.stroke();}
 for(let i=0;i<12;i++){const a=i*Math.PI/6;line([[cx+258*Math.cos(a),cy+151*Math.sin(a)],[cx+274*Math.cos(a),cy+163*Math.sin(a)]],i%3?'#b6a0fa':'#79e7e7',3);}
 label('K',cx,cy,'#d4c5ff55',100);
 label('YARIŞMA MERKEZİ',cx,center.y+center.h-28,'#d9cfff');
 for(const [z,c,s] of [[lounge,'#80c6f5','DİNLENME SALONU'],[arcade,'#78e6d1','ANTRENMAN ALANI']]){for(let i=0;i<5;i++)line([[z.x+28+i*40,z.y+28],[z.x+48+i*40,z.y+28]],c+'99',3);label(s,z.x+z.w/2,z.y+z.h-25,c,17);}
 for(const offset of [-180,180]){line([[cx+offset,entry.y+entry.h-18],[cx+offset,entry.y+35],[cx+offset*.75,entry.y+12]],'#a38aff88',4);line([[cx+offset*.75,entry.y-8],[cx+offset*.75,center.y+center.h+10]],'#76dbe855',2);}
 label('ARENA GİRİŞİ',cx,entry.y+22,'#d9cfff',17);
 g.restore();
}
function paint(g,map,id){if(id==='arena'&&map.id==='arena_championship'){paintArena900(g,map);return;}if(id==='auction'&&map.id==='auction_royal_gallery'){paintRoyalGallery(g,map);return;}if(id==='court'&&map.id==='court_grand_hall'){paintJusticePalace(g,map);return;}if(id==='microphone'&&map.id==='microphone_neon_live'){paintNeonLive(g,map);return;}if(id==='late_answer'&&map.id==='late_answer_studio'){paintPrimeTime(g,map);return;}const t=get(id);if(!t)return;const stage=map.zones.find(z=>z.id==='stage'),center=map.zones.find(z=>z.id==='center');if(!stage||!center)return;const cx=center.x+center.w/2,cy=center.y+center.h/2;g.save();g.strokeStyle=t.accent+'66';g.fillStyle=t.accent+'22';g.lineWidth=3;const line=(x1,y1,x2,y2)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();};const circle=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();};const rect=(x,y,w,h)=>{g.beginPath();g.roundRect(x,y,w,h,8);g.fill();g.stroke();};if(id==='arena'){circle(cx,cy,Math.min(center.w,center.h)*.32);circle(cx,cy,Math.min(center.w,center.h)*.22);line(center.x+24,cy,center.x+center.w-24,cy);line(cx,center.y+65,cx,center.y+center.h-22);if(map.id==='arena_championship'){rect(stage.x+stage.w*.20,stage.y+stage.h*.24,stage.w*.60,stage.h*.23);g.fillStyle=t.accent+'bb';g.font='700 28px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('KEKIP ARENA',stage.x+stage.w*.5,stage.y+stage.h*.355);g.fillStyle=t.accent+'22';for(let i=0;i<3;i++)rect(stage.x+stage.w*(.35+i*.10),stage.y+stage.h*(i===1?.60:.67),stage.w*.085,stage.h*(i===1?.22:.15));for(let i=0;i<8;i++){const a=i*Math.PI/4,rx=Math.min(center.w,center.h)*.40;circle(cx+Math.cos(a)*rx,cy+Math.sin(a)*rx,12);}const entry=map.zones.find(z=>z.id==='entry');if(entry){line(entry.x+entry.w*.5,entry.y+12,entry.x+entry.w*.5,entry.y+entry.h-12);}}else for(let i=0;i<5;i++)rect(stage.x+stage.w*.12+i*stage.w*.16,stage.y+stage.h*.40,stage.w*.12,stage.h*.38);}else if(id==='late_answer'){const w=stage.w*.5;rect(stage.x+(stage.w-w)/2,stage.y+stage.h*.28,w,stage.h*.43);g.fillStyle=t.accent+'bb';g.font='700 54px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('?',stage.x+stage.w/2,stage.y+stage.h*.50);for(let i=0;i<3;i++)circle(cx-80+i*80,cy,25);}else if(id==='microphone'){const x=stage.x+stage.w/2,y=stage.y+stage.h*.58;for(let i=0;i<9;i++){const h=20+Math.sin(i*1.5+1)**2*55;rect(x-135+i*30,y-h/2,18,h);}if(map.id==='microphone_neon_live'){for(let i=0;i<12;i++)for(let j=0;j<7;j++){g.fillStyle=t.accent+((i+j)%2?'13':'29');g.fillRect(cx-360+i*60,cy-210+j*60,56,56);}circle(x,y+55,70);circle(x,y+55,78);const entry=map.zones.find(z=>z.id==='entry');if(entry){line(entry.x+20,entry.y+35,entry.x+entry.w-20,entry.y+35);line(entry.x+20,entry.y+entry.h-20,entry.x+entry.w-20,entry.y+entry.h-20);}}else{for(let i=0;i<5;i++)for(let j=0;j<3;j++){g.fillStyle=t.accent+((i+j)%2?'16':'32');g.fillRect(cx-130+i*52,cy-78+j*52,48,48);}}}else if(id==='court'){rect(stage.x+stage.w*.26,stage.y+stage.h*.36,stage.w*.48,stage.h*.34);const x=stage.x+stage.w/2,y=stage.y+stage.h*.47;line(x,y-12,x,y+28);line(x-45,y,x+45,y);for(const dx of [-45,45]){line(x+dx,y,x+dx-15,y+20);line(x+dx,y,x+dx+15,y+20);line(x+dx-15,y+20,x+dx+15,y+20);}rect(cx-90,cy-30,180,60);if(map.id==='court_grand_hall'){g.fillStyle='#d8b47c14';rect(center.x+30,center.y+54,center.w-60,center.h-84);g.strokeStyle='#e3bd8455';for(let i=0;i<3;i++){rect(stage.x+18+i*11,stage.y+18+i*11,stage.w-36-i*22,stage.h-36-i*22);}for(const zoneId of ['teamA','teamB','audience','archive']){const z=map.zones.find(z=>z.id===zoneId);if(!z)continue;for(let i=0;i<4;i++)line(z.x+24,z.y+70+i*22,z.x+z.w-24,z.y+70+i*22);}const entry=map.zones.find(z=>z.id==='entry');if(entry){line(entry.x+24,entry.y+40,entry.x+entry.w-24,entry.y+40);line(entry.x+24,entry.y+entry.h-24,entry.x+entry.w-24,entry.y+entry.h-24);}}}else if(id==='auction'){g.fillStyle='#dfbd7818';rect(stage.x+40,stage.y+45,stage.w-80,stage.h-75);for(let i=0;i<3;i++)rect(stage.x+52+i*10,stage.y+57+i*10,stage.w-104-i*20,stage.h-99-i*20);g.fillStyle='#8c63bc26';rect(center.x+40,center.y+45,center.w-80,center.h-80);circle(cx,cy,95);circle(cx,cy,105);for(const k of ['gallery','vault','appraisal','lounge']){const z=map.zones.find(q=>q.id===k);if(!z)continue;g.fillStyle='#dfbd7814';rect(z.x+20,z.y+35,z.w-40,z.h-60);for(let i=0;i<3;i++)line(z.x+35,z.y+60+i*20,z.x+z.w-35,z.y+60+i*20);}const entry=map.zones.find(q=>q.id==='entry');if(entry){rect(entry.x+24,entry.y+30,entry.w-48,entry.h-55);line(entry.x+entry.w/2,entry.y+42,entry.x+entry.w/2,entry.y+entry.h-37);}}g.restore();}
return Object.freeze({get,visualMap,paint});
});
