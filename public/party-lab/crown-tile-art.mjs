// Original Crown stop badges. Presentation only: no changes to tile rules or coordinates.
export const crownTileTypes=Object.freeze('safe gain luck chest shop loss duel shop gain safe chest portal luck gain loss safe duel gain chest shop portal gain luck safe loss chest duel shop gain luck safe gain chest loss portal shop duel gain luck chest safe shop loss gain'.split(' '));
export const tileArt=Object.freeze({
 safe:['#365c75','#b6e4ed'],gain:['#235f46','#b8f4ad'],loss:['#78354e','#ffc3be'],
 chest:['#78502c','#ffdb86'],shop:['#235e67','#b0f5ea'],duel:['#813e3d','#ffdbb3'],
 portal:['#50347c','#d7b7ff'],luck:['#65416e','#ffe7aa']
});
export function drawCrownTile(ctx,id){
 const kind=crownTileTypes[id-1];if(!kind)throw RangeError('Unknown Crown stop');
 const [base,light]=tileArt[kind];ctx.save();
 ctx.scale(2,2);ctx.clearRect(0,0,128,128);
 // Metallic inset seal, high contrast glyph and separate stop number.
 const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);};
 const path=(points,close=false)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();};
 const line=(points)=>{path(points);ctx.stroke();};
 const round=(x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
 circle(64,50,43);ctx.fillStyle='#1b1725';ctx.fill();
 circle(64,48,41);const metal=ctx.createLinearGradient(25,10,95,87);metal.addColorStop(0,'#fff2c6');metal.addColorStop(.45,'#bc8e4b');metal.addColorStop(1,'#f9dc97');ctx.fillStyle=metal;ctx.fill();
 circle(64,48,36);const surface=ctx.createRadialGradient(47,28,2,64,52,43);surface.addColorStop(0,base);surface.addColorStop(1,'#171629');ctx.fillStyle=surface;ctx.fill();
 ctx.strokeStyle=light;ctx.fillStyle=light;ctx.lineWidth=4.5;ctx.lineCap='round';ctx.lineJoin='round';
 if(kind==='safe'){path([[64,25],[70,41],[88,48],[70,55],[64,71],[58,55],[40,48],[58,41]],true);ctx.fill();}
 else if(kind==='gain'||kind==='loss'){
  round(43,42,42,12,4);ctx.fill();if(kind==='gain'){round(58,27,12,42,4);ctx.fill();}
 }else if(kind==='chest'){
  round(43,40,42,25,5);ctx.stroke();path([[43,40],[47,31],[81,31],[85,40]]);ctx.stroke();
  line([[43,49],[85,49]]);round(59,44,10,12,2);ctx.fill();
 }else if(kind==='shop'){
  round(47,43,34,25,3);ctx.stroke();path([[42,43],[47,29],[81,29],[86,43]],true);ctx.fill();
  ctx.strokeStyle=base;ctx.lineWidth=2.5;line([[56,30],[54,41]]);line([[72,30],[74,41]]);
  ctx.strokeStyle=light;ctx.lineWidth=4;line([[61,66],[61,55],[68,55],[68,66]]);
 }else if(kind==='duel'){
  for(const sign of [-1,1]){ctx.save();ctx.translate(64,48);ctx.scale(sign,1);path([[-19,-20],[-8,-16],[15,8],[8,15],[-16,-8]],true);ctx.fill();line([[4,17],[17,4]]);line([[12,12],[20,20]]);ctx.restore();}
 }else if(kind==='portal'){
  ctx.lineWidth=5;circle(64,48,23);ctx.stroke();ctx.beginPath();ctx.arc(64,48,13,.3,Math.PI*1.8);ctx.stroke();circle(64,48,3);ctx.fill();
 }else{
  ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(51,34);ctx.bezierCurveTo(51,18,82,22,79,37);ctx.bezierCurveTo(77,46,64,45,64,54);ctx.stroke();circle(64,66,3.7);ctx.fill();
 }
 round(42,91,44,24,10);ctx.fillStyle='#251a2e';ctx.fill();ctx.strokeStyle='#e9c68b';ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle='#fff3d6';ctx.font='800 17px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(id).padStart(2,'0'),64,103);
 ctx.restore();return kind;
}
