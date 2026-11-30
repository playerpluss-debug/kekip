'use strict';
// Four directions are stored; the current shared room uses right-facing furniture.
const Furniture532=(()=>{
 const cols={front:0,back:1,right:2,left:3},images={};
 for(const ch of ['gece','golge']){const im=new Image();images[ch]=im;im.src=ch+'-furniture-532.png';}
 function ready(){return Object.values(images).every(im=>im.complete&&im.naturalWidth===960&&im.naturalHeight===1980);}
 function chair(x,y){ctx.fillStyle='#100b1c77';ctx.beginPath();ctx.ellipse(x-12,y+3,37,8,0,0,7);ctx.fill();ctx.strokeStyle='#9077b4';ctx.lineWidth=5;ctx.lineCap='round';for(const dx of [-31,10]){ctx.beginPath();ctx.moveTo(x+dx,y-49);ctx.lineTo(x+dx-4,y);ctx.stroke();}roundBox(x-42,y-133,17,87,7,'#725399','#ad90d0');roundBox(x-35,y-53,58,12,5,'#9b7cc8','#d0b5e9');}
 function desk(x,y){const px=x-43,ground=y+8;chair(px,ground);ctx.fillStyle='#100b1c55';ctx.beginPath();ctx.ellipse(x+32,ground+1,61,9,0,0,7);ctx.fill();ctx.strokeStyle='#8e77ad';ctx.lineWidth=6;for(const dx of [7,77]){ctx.beginPath();ctx.moveTo(x+dx,ground-70);ctx.lineTo(x+dx,ground);ctx.stroke();}poly([[x-30,ground-74],[x+67,ground-74],[x+89,ground-66],[x+4,ground-66]],'#9377b9','#c8afe6');roundBox(x+4,ground-66,85,9,3,'#513968');roundBox(x-24,ground-76,24,5,2,'#252135','#a58ccc');ctx.strokeStyle='#b393da';ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(x-22+i*4,ground-74);ctx.lineTo(x-20+i*4,ground-74);ctx.stroke();}roundBox(x+33,ground-78,29,5,2,'#5b487a');ctx.fillStyle='#7d64a5';ctx.fillRect(x+46,ground-98,5,20);poly([[x+39,ground-145],[x+64,ground-136],[x+64,ground-91],[x+39,ground-100]],'#252038','#af91dc');poly([[x+43,ground-139],[x+60,ground-133],[x+60,ground-98],[x+43,ground-104]],'#7954c2');}
 function position(id){const o=layout49[id];return id==='chair'?{x:o.x,y:o.y+4,depth:o.y+5}:{x:o.x-43,y:o.y+8,depth:o.y+9};}
 function drawFurniture(id){if(!ready()||!['chair','desk'].includes(id))return false;const o=layout49[id];if(id==='chair')chair(o.x,o.y+4);else desk(o.x,o.y);return true;}
 function draw(s,id){if(!ready()||!['chair','desk'].includes(id)||!images[s.character])return false;const p=position(id),col=cols.right,age=Number.isFinite(s.age)?s.age:0,row=id==='chair'?0:1+(Math.floor(Math.max(0,age)*1000/110)%8),scale=.86;
 ctx.drawImage(images[s.character],col*240,row*220,240,220,p.x-120*scale,p.y-210*scale,240*scale,220*scale);return true;}
 return {ready,drawFurniture,position,draw};
})();
