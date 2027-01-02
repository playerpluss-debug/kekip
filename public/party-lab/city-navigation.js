/* City navigation: routes are advisory; collision authority never changes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityNavigation=api;})(globalThis,()=>{
 'use strict';
 function clearSegment(world,a,b){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.16));for(let i=0;i<=n;i++)if(!world.free(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;if(typeof world.move==='function'){const probe={...a};world.move(probe,b.x-a.x,b.y-a.y);if(Math.hypot(probe.x-b.x,probe.y-b.y)>1e-6)return false;}return true;}
 function destination(world,id){
  if(id==='island-hub'&&globalThis.IslandLand)return globalThis.IslandLand.isScene(world.sceneId)?globalThis.IslandLand.gate:null;
  if(world.sceneId==='city'&&id==='market-stall')return null;
  const o=(world.objects||[]).find(a=>a.id===id),l=(world.lifePlaces||[]).find(a=>a.id===id);
  if(!o&&!l)return null;
  if(o?.entry&&world.free(o.entry.x,o.entry.y))return {...o.entry};
  const p=o||l;if(!o&&world.free(p.x,p.y))return {x:p.x,y:p.y};
  const radius=o?Math.max(o.w||0,o.h||0)/2+1:Math.min(5,l.r||3);
  for(let r=o?Math.max(.6,Math.min(o.w||0,o.h||0)/2+.4):.5;r<=radius+3;r+=.5)for(let k=0;k<24;k++){
   const angle=k*Math.PI/12,x=p.x+Math.cos(angle)*r,y=p.y+Math.sin(angle)*r;
   if(world.free(x,y)&&world.walkClass?.(x,y)!=='none')return {x,y};
  }
  for(let r=.5;r<=radius+3;r+=.5)for(let k=0;k<24;k++){const angle=k*Math.PI/12,x=p.x+Math.cos(angle)*r,y=p.y+Math.sin(angle)*r;if(world.free(x,y))return{x,y};}
  return null;
 }
 function route(world,start,end,{step=.5,maxVisits=65000}={}){
  if(!start||!end||!world.free(start.x,start.y)||!world.free(end.x,end.y))return null;
  if(clearSegment(world,start,end))return [{...start},{...end}];
  const cols=Math.ceil((world.WIDTH||world.SIZE)/step),rows=Math.ceil((world.playableHeight||world.HEIGHT||world.SIZE)/step),size=cols*rows;
  if(!Number.isSafeInteger(size)||size<=0||size>300000)return null;
  const point=i=>({x:(i%cols+.5)*step,y:(Math.floor(i/cols)+.5)*step});
  const free=new Int8Array(size),cost=new Float64Array(size).fill(Infinity),parent=new Int32Array(size).fill(-1),closed=new Uint8Array(size),heap=[];
  const valid=i=>{if(!free[i]){const p=point(i);free[i]=world.free(p.x,p.y)?1:-1;}return free[i]===1;};
  function anchors(p){const x=Math.floor(p.x/step),y=Math.floor(p.y/step),out=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const a=x+dx,b=y+dy;if(a<0||b<0||a>=cols||b>=rows)continue;const i=b*cols+a;if(valid(i)&&clearSegment(world,p,point(i)))out.push(i);}return out;}
  const starts=anchors(start),ends=new Set(anchors(end));if(!starts.length||!ends.size)return null;
  function push(i,f){const item={i,f};let k=heap.length;heap.push(item);while(k){const p=(k-1)>>1;if(heap[p].f<=f)break;heap[k]=heap[p];k=p;}heap[k]=item;}
  function pop(){const top=heap[0],last=heap.pop();if(heap.length){let k=0;while(k*2+1<heap.length){let child=k*2+1;if(child+1<heap.length&&heap[child+1].f<heap[child].f)child++;if(heap[child].f>=last.f)break;heap[k]=heap[child];k=child;}heap[k]=last;}return top;}
  const h=p=>Math.hypot(end.x-p.x,end.y-p.y);
  for(const i of starts){const p=point(i);cost[i]=Math.hypot(p.x-start.x,p.y-start.y);push(i,cost[i]+h(p));}
  let found=-1,visits=0;
  while(heap.length&&visits<maxVisits){const {i}=pop();if(closed[i])continue;closed[i]=1;visits++;if(ends.has(i)){found=i;break;}const p=point(i),x=i%cols,y=Math.floor(i/cols);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=x+dx,b=y+dy;if(a<0||b<0||a>=cols||b>=rows)continue;const j=b*cols+a;if(closed[j]||!valid(j))continue;const q=point(j);if(!clearSegment(world,p,q))continue;const next=cost[i]+Math.hypot(dx,dy)*step*(world.walkClass?.(q.x,q.y)==='none'?1.18:1);if(next>=cost[j])continue;cost[j]=next;parent[j]=i;push(j,next+h(q));}
  }
  if(found<0)return null;
  const raw=[{...end}];for(let i=found;i!==-1;i=parent[i])raw.push(point(i));raw.push({...start});raw.reverse();
  const result=[raw[0]];for(let i=0;i<raw.length-1;){let j=Math.min(raw.length-1,i+24);while(j>i+1&&!clearSegment(world,raw[i],raw[j]))j--;result.push(raw[j]);i=j;}return result;
 }
 function distanceToSegment(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
 function create(){
  let target=null,path=null,scene=null,revision=null,last=-Infinity,message='';
  function clear(){target=null;path=null;message='';}
  function select(world,p,id,name){const end=destination(world,id);if(!end){clear();message='Bu noktaya yürünebilir giriş bulunamadı.';return false;}target={id,name,end};scene=world.sceneId;revision=world.spatialRevision;path=route(world,p,end);last=-Infinity;message=path?'':'Yürünebilir rota bulunamadı.';return !!path;}
  function update(world,p,t){if(!target)return;if(world.sceneId!==scene){clear();return;}if(t-last<600)return;last=t;if(Math.hypot(p.x-target.end.x,p.y-target.end.y)<.75){clear();message='Hedefe ulaştın.';return;}
   if(path){while(path.length>2&&Math.hypot(p.x-path[1].x,p.y-path[1].y)<.8)path.shift();}
   if(world.spatialRevision!==revision||path&&distanceToSegment(p,path[0],path[1])>1.4){revision=world.spatialRevision;path=route(world,p,target.end);message=path?'':'Yürünebilir rota bulunamadı.';}
  }
  function draw(ctx,project,p){if(!path||!target)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();const a=project(p.x,p.y);ctx.moveTo(...a);for(const q of path.slice(1))ctx.lineTo(...project(q.x,q.y));ctx.strokeStyle='#221a32';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#a8f1db';ctx.lineWidth=2.6;ctx.stroke();const [x,y]=project(target.end.x,target.end.y);ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle='#a8f1db';ctx.fill();ctx.restore();}
  return {select,update,draw,clear,get target(){return target;},get path(){return path;},get message(){return message;}};
 }
 return {create,route,destination,clearSegment};
});
