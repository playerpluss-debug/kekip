/* 19.2.16 — deterministic green-tree variation planning; no live placement. */
(function(root){'use strict';
const variants=Object.freeze(['1','2','4']);
function hash(s){let h=2166136261;for(const c of String(s)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
function planSpecies(points,ids,seed='kekip',radius=5){
 if(!Array.isArray(points))return [];
 radius=Number.isFinite(radius)?Math.max(0,radius):5;
 const seen=new Set(),items=[];
 for(const p of points){if(!p||typeof p.id!=='string'||!p.id||!Number.isFinite(p.x)||!Number.isFinite(p.y)||seen.has(p.id))continue;seen.add(p.id);items.push(p);}
 items.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const assigned=[],counts=Object.fromEntries(ids.map(id=>[id,0])),buckets=new Map(),cell=Math.max(1,radius);
 for(const p of items){
  const cx=Math.floor(p.x/cell),cy=Math.floor(p.y/cell),near=Object.fromEntries(ids.map(id=>[id,0]));
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const a of buckets.get((cx+i)+','+(cy+j))||[]){const d=Math.hypot(a.x-p.x,a.y-p.y);if(d<=radius)near[a.variant]+=1+(radius-d)/Math.max(1,radius);}
  const rank=ids.slice().sort((a,b)=>near[a]-near[b]||counts[a]-counts[b]||(hash(seed+'|'+p.id+'|'+a)-hash(seed+'|'+p.id+'|'+b)));
  const variant=rank[0],v={id:p.id,x:p.x,y:p.y,variant,phase:hash(seed+'|phase|'+p.id)/4294967296*Math.PI*2};
  counts[variant]++;assigned.push(v);const key=cx+','+cy;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(v);
 }
 return assigned;
}

// Shared catalog for all approved vegetation; existing green-only planner remains compatible.
const catalog=Object.freeze(Object.fromEntries([
 ...['green','cherry','wisteria','gold','maple','pine','willow','flower-white','palm'].map(name=>['tree-'+name,Object.freeze({ids:name==='green'?variants:Object.freeze(['1','2','3']),prefix:'tree-'+name,kind:'tree',flex:name==='pine'?.48:1,motion:['willow','wisteria','palm'].includes(name)?'hanging':'sway'})]),
 ...Object.entries({'shrub-green':'shrub-green','shrub-pink':'shrub-pink','flower-bed-mixed':'flower-bed-mixed','flower-daisy':'flower-daisy','flower-lavender':'flower-lavender','fern':'fern','reeds':'reeds','ornamental-grass':'ornamental-grass','water-lily':'water-lily'}).map(([name,prefix])=>[name,Object.freeze({ids:Object.freeze(['1']),prefix,kind:'small',flex:name==='water-lily'?0:.85,motion:name==='water-lily'?'float':'sway'})])
]));
function source(species,id,season='summer'){
 const p=Object.hasOwn(catalog,species)?catalog[species]:null;if(!p||!p.ids.includes(String(id)))return null;
 return 'city-art/nature/'+p.prefix+(p.kind==='small'?'-painted-v1.webp':(species==='tree-pine'&&season==='winter'?'-winter':'')+'-variant-'+id+'-v1.webp');
}
function planAll(points,seed='kekip',radius=5,season='summer'){
 if(!Array.isArray(points))return [];
 const groups=new Map(),seen=new Set();
 for(const p of points){if(!p||!Object.hasOwn(catalog,p.species)||typeof p.id!=='string'||!p.id||seen.has(p.id)||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;seen.add(p.id);if(!groups.has(p.species))groups.set(p.species,[]);groups.get(p.species).push(p);}
 const result=[];
 for(const [species,items] of groups){const profile=catalog[species];const planned=planSpecies(items,profile.ids,seed,radius);
 for(const p of planned)result.push({...p,species,src:source(species,p.variant,season),kind:profile.kind,motion:profile.motion,flex:profile.flex});}
 return result.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
function motionBudget(quality,mobile=false,reduced=false){
 if(reduced||quality<=0)return 0;return quality>=2?(mobile?20:36):(mobile?6:10);
}
function selectAnimated(points,camera,quality,mobile=false,reduced=false){
 const cap=motionBudget(quality,mobile,reduced);if(!cap||!Array.isArray(points)||!camera||!Number.isFinite(camera.x)||!Number.isFinite(camera.y))return [];
 return points.filter(p=>p&&p.visible!==false&&Number.isFinite(p.x)&&Number.isFinite(p.y)).slice().sort((a,b)=>Math.hypot(a.x-camera.x,a.y-camera.y)-Math.hypot(b.x-camera.x,b.y-camera.y)||(String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0)).slice(0,cap).map(p=>p.id);
}
function plan(points,seed='kekip',radius=5){return planSpecies(Array.isArray(points)?points.filter(p=>p&&p.species==='tree-green'):[],variants,seed,radius).map(p=>({...p,src:source('tree-green',p.variant)}));}
const api=Object.freeze({version:'19.2.30',variants,plan,catalog,source,planAll,motionBudget,selectAnimated});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityTreeVariants=api;
})(globalThis);