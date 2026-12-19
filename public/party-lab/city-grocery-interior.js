/* KEKIP City grocery interior painter. Uses existing city actor renderer. */
(function(root){'use strict';
 let assets=null,task=null,error=null,clip=null,near=false,lastPaint=-Infinity;
 const clock=()=>root.performance?.now?.()??Date.now();
 function play(name){if(!['greet','work'].includes(name))return;clip={name,start:clock()};}
 function frame(p,W,t){const now=clock();if(now-lastPaint>1500){near=false;if(clip&&now-clip.start>1800)clip=null;}lastPaint=now;const station=W.stations?.find(x=>x.kind==='grocery-trader')||{x:8,y:5.4};const close=Math.hypot(p.x-station.x,p.y-station.y)<2.1;if(close&&!near&&!clip)play('greet');near=close;if(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return '';if(clip){const ms=clip.name==='work'?1400:850,count=clip.name==='work'?12:8,a=now-clip.start;if(a<ms)return '-'+clip.name+'-'+Math.min(count-1,Math.max(0,Math.floor(a/ms*count)));clip=null;}if(t%4900>4740)return '-blink';return '-idle-'+Math.floor(now/420)%4;}
 function prepare(){if(!task)task=import('./city-grocery-interior-sprites.mjs?v=city-market-01').then(m=>{assets=m;return m.prepare();}).catch(e=>{error=String(e);console.warn('Bakkal',e);});return task;}
 function status(){return assets?.status()||{phase:error?'failed':task?'loading':'idle',error};}
 function paint({g,P,W,zoom,p,actors,t=0,drawPlayer,drawRemote}){
  prepare();const npcFrame=frame(p,W,t);
  const state=status().phase;
  if(state!=='ready'&&state!=='failed'){
   // Never paint a temporary floor or substitute furniture during baking.
   const {width,height}=g.canvas;
   g.save();g.setTransform(1,0,0,1,0,0);
   g.fillStyle='#251934';g.fillRect(0,0,width,height);
   g.fillStyle='#ffe8c7';g.textAlign='center';g.font='600 '+Math.max(15,Math.min(width/23,height/16,32))+'px system-ui';
   g.fillText('Dükkân hazırlanıyor…',width/2,height/2,width*.9);
   g.restore();return;
  }
  const poly=(pts,color)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fillStyle=color;g.fill();};
  const top=(x,y,w,h,z,color)=>poly([P(x,y,z),P(x+w,y,z),P(x+w,y+h,z),P(x,y+h,z)],color);
  function solid(x,y,w,h,z,colors){poly([P(x,y+h),P(x+w,y+h),P(x+w,y+h,z),P(x,y+h,z)],colors[1]);poly([P(x+w,y),P(x+w,y+h),P(x+w,y+h,z),P(x+w,y,z)],colors[2]);top(x,y,w,h,z,colors[0]);}
  const tile=W.TILE,draw=(id,x,y)=>{const q=P(x,y);return status().phase==='ready'&&assets.drawSprite(g,id,q[0],q[1],zoom,tile);};
  if(!draw('room',0,0)){
   top(0,0,16,14,0,'#bd9db9');for(let i=0;i<16;i++)for(let j=0;j<14;j++)if((i+j)%2)top(i+.02,j+.02,.96,.96,0,'#cbb1c6');
   solid(0,0,16,.24,3.46*tile,['#58356b','#a97eae','#825a96']);solid(0,0,.24,14,3.46*tile,['#58356b','#a97eae','#825a96']);top(5.45,8.4,5.1,3.6,1,'#744185');
  }
  root.CityLivingRooms?.floor(t);
  const entries=[...W.objects,...actors,{...p,id:'local',kind:'localActor'}],bounds=entries.map(o=>({x0:o.x-(o.w||0)/2,x1:o.x+(o.w||0)/2,y0:o.y-(o.h||0)/2,y1:o.y+(o.h||0)/2}));
  const edges=entries.map(()=>[]),incoming=entries.map(()=>0);
  for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){const a=bounds[i],b=bounds[j];if(a.x1-a.y0+.45<b.x0-b.y1||b.x1-b.y0+.45<a.x0-a.y1)continue;const ab=a.x1<=b.x0+.001||a.y1<=b.y0+.001,ba=b.x1<=a.x0+.001||b.y1<=a.y0+.001;if(ab===ba)continue;const from=ab?i:j,to=ab?j:i;edges[from].push(to);incoming[to]++;}
  const todo=new Set(entries.map((_,i)=>i)),byDepth=(i,j)=>entries[i].x+entries[i].y-entries[j].x-entries[j].y||i-j;
  while(todo.size){const i=[...todo].filter(i=>!incoming[i]).sort(byDepth)[0]??[...todo].sort(byDepth)[0];todo.delete(i);for(const j of edges[i])incoming[j]--;const o=entries[i];if(o.kind==='localActor'){drawPlayer();continue;}if(o.kind==='remoteActor'){drawRemote(o);continue;}
   const suffix=o.kind==='grocer'?npcFrame:'';
   if(!(suffix&&draw(o.id+suffix,o.x,o.y))&&!draw(o.id,o.x,o.y))solid(o.x-o.w/2,o.y-o.h/2,o.w,o.h,(o.kind==='grocer'?1.7:['pantry','pantry-side','pantry-side-right','bakery'].includes(o.kind)?2.6:1.1)*tile,['#ae86ba','#674374','#593660']);
  }
 }
 root.CityGroceryInterior={paint,prepare,status,play};
})(globalThis);
