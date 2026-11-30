'use strict';
window.MotionPacks=(()=>{let allowed=new Set();const assets=new Map();const canvas=document.createElement('canvas');canvas.width=640;canvas.height=540;const ctx=canvas.getContext('2d');
 function init(r){allowed=new Set(MotionRegistry.validate(r).map(p=>p.id));}
 function asset(id){if(!allowed.has(id))return null;if(!assets.has(id)){const image=new Image(),entry={image,ready:false};assets.set(id,entry);image.onload=()=>{entry.ready=image.naturalWidth===1280&&image.naturalHeight===4860;if(!entry.ready)console.warn('Hareket paketi ölçüsü geçersiz:',id);};image.onerror=()=>console.warn('Hareket paketi yüklenemedi:',id);image.src='motion-packs/'+id+'.png';}return assets.get(id);}
 function render(id,s,adapter){const a=asset(id);if(!a?.ready)return null;const clip=s.emote||s.mode+'-'+s.dir;const row=MotionRegistry.clips.indexOf(clip);if(row<0)return null;const q=s.emote?s.emoteAge/Math.max(.001,adapter.duration(s.emote)):s.phase;const col=s.mode==='idle'&&!s.emote?0:Math.max(0,Math.min(3,Math.floor(q*4)));ctx.clearRect(0,0,640,540);ctx.drawImage(a.image,col*320,row*270,320,270,0,0,640,540);return canvas;}
 return {init,render};})();
