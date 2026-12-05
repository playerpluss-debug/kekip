/* 19.2.16 — deterministic green-tree variation planning; no live placement. */
(function(root){'use strict';
const variants=Object.freeze(['1','2','4']);
function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
function plan(points,seed='kekip',radius=5){
 if(!Array.isArray(points))return [];
 radius=Number.isFinite(radius)?Math.max(0,radius):5;
 const seen=new Set(),items=[];
 for(const p of points){if(!p||p.species!=='tree-green'||typeof p.id!=='string'||!p.id||!Number.isFinite(p.x)||!Number.isFinite(p.y)||seen.has(p.id))continue;seen.add(p.id);items.push(p);}
 items.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const assigned=[],counts={'1':0,'2':0,'4':0},buckets=new Map(),cell=Math.max(1,radius);
 for(const p of items){
  const cx=Math.floor(p.x/cell),cy=Math.floor(p.y/cell),near={'1':0,'2':0,'4':0};
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const a of buckets.get((cx+i)+','+(cy+j))||[]){const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<=radius)near[a.variant]+=1+(radius-d)/Math.max(1,radius);}
  const rank=variants.slice().sort((a,b)=>near[a]-near[b]||counts[a]-counts[b]||(hash(seed+'|'+p.id+'|'+a)-hash(seed+'|'+p.id+'|'+b)));
  const variant=rank[0],v={id:p.id,x:p.x,y:p.y,variant,phase:hash(seed+'|phase|'+p.id)/4294967296*Math.PI*2,src:'city-art/nature/tree-green-variant-'+variant+'-v1.webp'};
  counts[variant]++;assigned.push(v);const key=cx+','+cy;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(v);
 }
 return assigned;
}
const api=Object.freeze({version:'19.2.16',variants,plan});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityTreeVariants=api;
})(globalThis);