/* Game center City painter: cached model sprites, existing avatar and motion renderer. */
(function(root){'use strict';
 let assets=null,requested=false,loadError=null;
 function prepare(){if(requested)return;requested=true;import('./city-game-center-sprites.mjs?v=5').then(m=>{assets=m;return m.prepare();}).catch(e=>{loadError=String(e);console.warn('Game center load',e);});}
 function paint({g,P,W,zoom,p,actors,drawPlayer,drawRemote}){
  prepare();
  const poly=(pts,color)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fillStyle=color;g.fill();};
  const top=(x,y,w,h,z,color)=>poly([P(x,y,z),P(x+w,y,z),P(x+w,y+h,z),P(x,y+h,z)],color);
  function solid(x,y,w,h,z,colors){poly([P(x,y+h),P(x+w,y+h),P(x+w,y+h,z),P(x,y+h,z)],colors[1]);poly([P(x+w,y),P(x+w,y+h),P(x+w,y+h,z),P(x+w,y,z)],colors[2]);top(x,y,w,h,z,colors[0]);}
  const tile=W.TILE,draw=(id,x,y)=>{const q=P(x,y);return assets?.drawSprite(g,id,q[0],q[1],zoom,tile);};
  if(!draw('room',0,0)){
   top(0,0,16,14,0,'#a99ab9');for(let i=0;i<16;i++)for(let j=0;j<14;j++)if((i+j)%2)top(i,j,1,1,0,'#ada0bd');
   solid(0,0,16,.24,3.45*tile,['#52425f','#75648a','#5a4a70']);solid(0,0,.24,14,3.45*tile,['#52425f','#75648a','#5a4a70']);top(5.8,3.9,4.4,4.4,1,'#79618e');top(6.2,13.2,3.6,.6,1,'#c7b0a0');
  }
  root.CityLivingRooms?.floor();
  const entries=[...W.objects,...actors,{...p,id:'local',kind:'localActor'}],bounds=entries.map(o=>({x0:o.x-(o.w||0)/2,x1:o.x+(o.w||0)/2,y0:o.y-(o.h||0)/2,y1:o.y+(o.h||0)/2}));
  const edges=entries.map(()=>[]),incoming=entries.map(()=>0);
  for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){const a=bounds[i],b=bounds[j];if(a.x1-a.y0+.45<b.x0-b.y1||b.x1-b.y0+.45<a.x0-a.y1)continue;const ab=a.x1<=b.x0+.001||a.y1<=b.y0+.001,ba=b.x1<=a.x0+.001||b.y1<=a.y0+.001;if(ab===ba)continue;const from=ab?i:j,to=ab?j:i;edges[from].push(to);incoming[to]++;}
  const todo=new Set(entries.map((_,i)=>i)),byDepth=(i,j)=>entries[i].x+entries[i].y-entries[j].x-entries[j].y||i-j;
  while(todo.size){const i=[...todo].filter(i=>!incoming[i]).sort(byDepth)[0]??[...todo].sort(byDepth)[0];todo.delete(i);for(const j of edges[i])incoming[j]--;const o=entries[i];if(o.kind==='localActor'){drawPlayer();continue;}if(o.kind==='remoteActor'){drawRemote(o);continue;}// Contact shadows ground all furniture without an extra WebGL pass.
   const q=P(o.x,o.y),rx=Math.max(8,(o.w+o.h)*tile*.42)*zoom,ry=Math.max(4,(o.w+o.h)*tile*.17)*zoom;
   g.save();g.translate(q[0],q[1]);g.scale(1,ry/rx);const shade=g.createRadialGradient(0,0,0,0,0,rx);shade.addColorStop(0,'#22132b50');shade.addColorStop(.65,'#22132b28');shade.addColorStop(1,'#22132b00');g.fillStyle=shade;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore();
   if(!draw(o.id,o.x,o.y))solid(o.x-o.w/2,o.y-o.h/2,o.w,o.h,Math.max(.2,o.height||.8)*tile,['#a08db9','#746288','#594c70']);}
 }
 root.CityGameCenterInterior={paint,status:()=>assets?.status()||{phase:loadError?'failed':'loading',error:loadError,ready:0}};
})(globalThis);
