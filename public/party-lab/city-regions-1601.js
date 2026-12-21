/* KEKIP WORLD 16.0.1 - extensible local scene registry, no network/account changes. */
(function(root){'use strict';
function create(city){
 const scenes=new Map(),R=.24;
 const bounds=(x,y,r)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
 function register(scene){if(!scene||!scene.id||scenes.has(scene.id)||!scene.world||typeof scene.world.free!=='function'||!Array.isArray(scene.gates))throw Error('Invalid scene');scenes.set(scene.id,scene);return scene;}
 const forestObjects=[];
 for(const [i,[x,y]] of [[4,4],[8,5],[12,3],[17,5],[22,4],[27,6],[5,18],[10,19],[15,18],[21,20],[26,17],[3,8],[29,19]].entries())forestObjects.push({id:'forest-tree-'+i,kind:'tree',x,y,w:.8,h:.8});
 forestObjects.push({id:'forest-bench',kind:'bench',x:17,y:9,w:1.8,h:.7,action:'sit',entry:{x:17,y:10}});
 const road={x:0,y:11,w:32,h:3};
 const forest={SIZE:32,WIDTH:32,HEIGHT:24,TILE:city.TILE,CHUNK:city.CHUNK,project:city.project,inverse:city.inverse,chunk:city.chunk,objects:forestObjects,roads:[road],zones:[{id:'forest',name:'Orman · deneme bölgesi',x:0,y:0,w:32,h:24}],districts:[{id:'forest',x:0,y:0,w:32,h:24}],isSea:()=>false,onDeck:()=>false,roadAt:(x,y)=>bounds(x,y,road),surface:(x,y)=>bounds(x,y,road)?'park-path':'grass',districtName:()=> 'Orman · deneme bölgesi'};
 forest.free=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=R&&y>=R&&x<=32-R&&y<=24-R&&!forestObjects.some(o=>Math.abs(x-o.x)<o.w/2+R&&Math.abs(y-o.y)<o.h/2+R);
 forest.move=(p,dx,dy)=>{if(!Number.isFinite(dx)||!Number.isFinite(dy))return p;const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.1));for(let i=0;i<n;i++){if(forest.free(p.x+dx/n,p.y))p.x+=dx/n;if(forest.free(p.x,p.y+dy/n))p.y+=dy/n;}return p;};
 const entries=forestObjects.filter(o=>o.entry);
 forest.interactionApproach=(p,target)=>city.interactionApproach(p,target,forest.move,forest.free);
 forest.nearby=p=>city.nearestInteraction(p,entries,forest.move,forest.free);
 forest.visible=(p,w,h,z=1)=>{const r=Math.ceil((w+h)/(city.TILE*z))+4;return {minX:Math.max(0,Math.floor(p.x-r)),maxX:Math.min(32,Math.ceil(p.x+r)),minY:Math.max(0,Math.floor(p.y-r)),maxY:Math.min(24,Math.ceil(p.y+r))};};
 register({id:'city',name:'KEKIP CITY',world:city,gates:[{id:'city-west',label:'Orman',x:.24,y:13,w:1.16,h:2,to:'forest',spawn:{x:28.5,y:12.5}}]});
 register({id:'forest',name:'Orman',world:forest,gates:[{id:'forest-east',label:'Şehir',x:30.6,y:11,w:1.16,h:3,to:'city',spawn:{x:3,y:14}}]});
 // Offline interior pilot: a separate physical room, no product or economy integration.
 const shopObjects=[
 {
  "id": "shop-shoe-wall",
  "kind": "shop-display",
  "x": 3,
  "y": 1,
  "w": 2.002,
  "h": 0.8927,
  "asset": "shoe-wall",
  "scale": 0.91
 },
 {
  "id": "shop-fitting",
  "kind": "shop-fitting",
  "x": 12,
  "y": 1.05,
  "w": 2.5925,
  "h": 0.9425,
  "asset": "fitting",
  "scale": 0.88
 },
 {
  "id": "shop-cubby",
  "kind": "shop-display",
  "x": 0.85,
  "y": 4.6,
  "w": 0.3533,
  "h": 1.587,
  "asset": "cubby",
  "scale": 0.92
 },
 {
  "id": "shop-folded",
  "kind": "shop-display",
  "x": 1.05,
  "y": 8.8,
  "w": 0.6109,
  "h": 1.5143,
  "asset": "folded",
  "scale": 0.95
 },
 {
  "id": "shop-rack",
  "kind": "shop-display",
  "x": 4.55,
  "y": 4.65,
  "w": 1.3149,
  "h": 0.5688,
  "asset": "rack",
  "scale": 0.9
 },
 {
  "id": "shop-gondola",
  "kind": "shop-display",
  "x": 10.4,
  "y": 6.2,
  "w": 1.5181,
  "h": 0.741,
  "asset": "gondola",
  "scale": 0.95
 },
 {
  "id": "shop-mirror",
  "kind": "shop-mirror",
  "x": 13.75,
  "y": 3.25,
  "w": 1.6663,
  "h": 1.083,
  "asset": "mirror",
  "scale": 0.95
 },
 {
  "id": "shop-cash",
  "kind": "shop-counter",
  "x": 7.75,
  "y": 1.85,
  "w": 2.173,
  "h": 0.8175,
  "asset": "cash",
  "scale": 0.82
 },
 {
  "id": "shop-rings",
  "kind": "shop-display",
  "x": 13.65,
  "y": 6.9,
  "w": 0.8942,
  "h": 2.024,
  "asset": "rings",
  "scale": 0.92
 },
 {
  "id": "shop-watches",
  "kind": "shop-display",
  "x": 13.65,
  "y": 9.4,
  "w": 0.8942,
  "h": 2.024,
  "asset": "watches",
  "scale": 0.92
 },
 {
  "id": "shop-mannequins",
  "kind": "shop-mannequin",
  "x": 3.3,
  "y": 10.4,
  "w": 1.5744,
  "h": 1.0119,
  "asset": "mannequins",
  "scale": 0.82
 },
 {
  "id": "shop-rack-2",
  "kind": "shop-display",
  "x": 4.55,
  "y": 7.6,
  "w": 1.3149,
  "h": 0.5688,
  "asset": "rack",
  "scale": 0.9
 },
 {
  "id": "shop-fig-left",
  "kind": "shop-decor",
  "asset": "fig",
  "x": 1.05,
  "y": 1.05,
  "w": 0.7558,
  "h": 0.8754,
  "scale": 1.15
 },
 {
  "id": "shop-fig-right",
  "kind": "shop-decor",
  "asset": "fig",
  "x": 15,
  "y": 1,
  "w": 0.7558,
  "h": 0.8754,
  "scale": 1.15
 },
 {
  "id": "shop-lily-left",
  "kind": "shop-decor",
  "asset": "lily",
  "x": 1.15,
  "y": 12.6,
  "w": 1.13,
  "h": 1.0613,
  "scale": 1.25
 },
 {
  "id": "shop-lily-right",
  "kind": "shop-decor",
  "asset": "lily",
  "x": 14.8,
  "y": 12.65,
  "w": 1.13,
  "h": 1.0613,
  "scale": 1.25
 },
 {
  "id": "shop-lobby",
  "kind": "shop-decor",
  "asset": "lobby",
  "x": 7.7,
  "y": 10.35,
  "w": 1.71,
  "h": 1.7007,
  "scale": 0.95
 },
 {
  "id": "shop-pouf",
  "kind": "shop-decor",
  "asset": "pouf",
  "x": 11.9,
  "y": 3.25,
  "w": 0.798,
  "h": 0.798,
  "scale": 1.05
 },
 {
  "id": "shop-seller",
  "kind": "shop-seller",
  "asset": "seller",
  "x": 9.1,
  "y": 1,
  "w": 0.9322,
  "h": 0.75,
  "scale": 1
 }
];
 const shopWorld={...forest,SIZE:16,WIDTH:16,HEIGHT:14,objects:shopObjects,roads:[],zones:[],districts:[],roadAt:()=>false,surface:()=> 'shop-floor',districtName:()=> 'KEKIP Mağaza',nearby:()=>null,interactionApproach:()=>null};
 shopWorld.free=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=.65&&y>=.65&&x<=15.35&&y<=13.35&&!shopObjects.some(o=>Math.abs(x-o.x)<o.w/2+R&&Math.abs(y-o.y)<o.h/2+R);
 shopWorld.move=(p,dx,dy)=>{if(!Number.isFinite(dx)||!Number.isFinite(dy))return p;const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.1));for(let i=0;i<n;i++){if(shopWorld.free(p.x+dx/n,p.y))p.x+=dx/n;if(shopWorld.free(p.x,p.y+dy/n))p.y+=dy/n;}return p;};
 const shopStations=[
 {
  "id": "shop-station-shoe-wall",
  "kind": "display",
  "x": 3,
  "y": 1.95,
  "label": "Ayakkabı bölümü",
  "direction": "back-left"
 },
 {
  "id": "shop-station-fitting",
  "kind": "fitting",
  "x": 12,
  "y": 2.15,
  "label": "Deneme kabini",
  "direction": "back-left"
 },
 {
  "id": "shop-station-cubby",
  "kind": "display",
  "x": 1.55,
  "y": 4.6,
  "label": "Kıyafet rafı",
  "direction": "back-left"
 },
 {
  "id": "shop-station-folded",
  "kind": "display",
  "x": 1.95,
  "y": 8.8,
  "label": "Katlı ürünler",
  "direction": "back-left"
 },
 {
  "id": "shop-station-rack",
  "kind": "display",
  "x": 4.55,
  "y": 5.5,
  "label": "Kıyafet askılığı",
  "direction": "back-left"
 },
 {
  "id": "shop-station-gondola",
  "kind": "display",
  "x": 10.4,
  "y": 7.15,
  "label": "Kıyafet standı",
  "direction": "back-left"
 },
 {
  "id": "shop-station-mirror",
  "kind": "mirror",
  "x": 12.55,
  "y": 3.25,
  "label": "Ayna",
  "direction": "back-left"
 },
 {
  "id": "shop-station-cash",
  "kind": "counter",
  "x": 8.2,
  "y": 2.9,
  "label": "Satıcı",
  "direction": "back-left"
 },
 {
  "id": "shop-station-rings",
  "kind": "display",
  "x": 12.75,
  "y": 6.9,
  "label": "Takı vitrini",
  "direction": "back-left"
 },
 {
  "id": "shop-station-watches",
  "kind": "display",
  "x": 12.75,
  "y": 9.4,
  "label": "Aksesuar vitrini",
  "direction": "back-left"
 },
 {
  "id": "shop-station-mannequins",
  "kind": "display",
  "x": 3.3,
  "y": 11.45,
  "label": "Kombin sergileme",
  "direction": "back-left"
 },
 {
  "id": "shop-station-rack-2",
  "kind": "display",
  "x": 4.55,
  "y": 8.45,
  "label": "Kıyafet askılığı",
  "direction": "back-left"
 },
 {
  "id": "shop-door",
  "kind": "exit",
  "x": 8,
  "y": 12.8,
  "label": "Şehre dön"
 },
 {
  "id": "shop-seat-lobby",
  "kind": "lounge",
  "fixtureId": "shop-lobby",
  "x": 7.7,
  "y": 11.57,
  "seatX": 8.12,
  "seatY": 10.77,
  "seatZ": 25,
  "direction": "front",
  "label": "Oturma alanı"
 },
 {
  "id": "shop-seat-pouf",
  "kind": "lounge",
  "fixtureId": "shop-pouf",
  "x": 11.9,
  "y": 4.14,
  "seatX": 11.9,
  "seatY": 3.25,
  "seatZ": 30,
  "direction": "front",
  "label": "Puf"
 }
];
 shopWorld.stations=shopStations;
 shopWorld.nearby=p=>shopStations.filter(s=>Math.hypot(p.x-s.x,p.y-s.y)<=.85).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]||null;
 shopWorld.visible=()=>({minX:0,maxX:16,minY:0,maxY:14});
 register({id:'shop-interior',name:'KEKIP Mağaza',world:shopWorld,gates:[]});
 // Fishing shop: a distinct scene shared by the browser and authoritative city server.
 const fishObjects=[
  {id:'fish-shop-rods',kind:'fish-rods',x:1.15,y:4.15,w:1.65,h:5},
  {id:'fish-shop-back-stock',kind:'fish-wall-stock',x:3.65,y:1,w:3.1,h:1.55},
  {id:'fish-shop-bait',kind:'fish-bait',x:13,y:1.15,w:4.65,h:1.65},
  {id:'fish-shop-crates',kind:'fish-crates',x:14.45,y:4.6,w:2.1,h:2.75},
  {id:'fish-shop-seller',kind:'fish-seller',x:6.45,y:1.25,w:0.9,h:0.9},
  {id:'fish-shop-counter',kind:'fish-counter',x:8,y:3.25,w:3.85,h:1.30},
  {id:'fish-shop-tackle-display',kind:'fish-tackle-display',x:1.45,y:8.45,w:2.1,h:3},
  {id:'fish-shop-barrel',kind:'fish-barrel',x:1.25,y:11.25,w:1.45,h:1.45},
  {id:'fish-shop-storage',kind:'fish-storage',x:14.35,y:8,w:2.25,h:3.35},
  {id:'fish-shop-net',kind:'fish-net',x:14.55,y:10.75,w:1.55,h:1.7},
  {id:'fish-shop-front-left',kind:'fish-front-cabinet',x:3.55,y:12.65,w:3.1,h:1.65},
  {id:'fish-shop-front-right',kind:'fish-front-cabinet',x:12.4,y:12.65,w:3.2,h:1.65},
  {id:'fish-shop-planter-left',kind:'fish-planter',x:5.65,y:12.55,w:0.85,h:0.85},
  {id:'fish-shop-planter-right',kind:'fish-planter',x:10.35,y:12.55,w:0.85,h:0.85}
 ];
 const fishWorld={...shopWorld,objects:fishObjects,districtName:()=> 'Balıkçı Dükkânı'};
 fishWorld.free=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=.65&&y>=.65&&x<=15.35&&y<=13.35&&!fishObjects.some(o=>Math.abs(x-o.x)<o.w/2+R&&Math.abs(y-o.y)<o.h/2+R);
 fishWorld.move=(p,dx,dy)=>{if(!Number.isFinite(dx)||!Number.isFinite(dy))return p;const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.1));for(let i=0;i<n;i++){if(fishWorld.free(p.x+dx/n,p.y))p.x+=dx/n;if(fishWorld.free(p.x,p.y+dy/n))p.y+=dy/n;}return p;};
 fishWorld.stations=[{id:'fish-shop-trade',kind:'fish-trader',x:8,y:4.55,label:'Balıkçı · Alışveriş',direction:'back-left'},{id:'fish-shop-exit',kind:'exit',x:8,y:12.8,label:'Şehre dön'}];
 fishWorld.nearby=p=>fishWorld.stations.filter(s=>Math.hypot(p.x-s.x,p.y-s.y)<= (s.kind==='fish-trader'?1.25:.85)).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]||null;
 register({id:'fish-shop-interior',name:'Balıkçı Dükkânı',world:fishWorld,gates:[]});
 // Oyun Merkezi: same physical layout in local and server-authoritative simulations.
 const layout=typeof module!=='undefined'&&module.exports?require('./game-center-layout.js'):root.CityGameCenterLayout;
 const gameObjects=layout.objects.map(o=>({...o,kind:o.kind||'game-furniture'}));
 const gameWorld={...shopWorld,objects:gameObjects,districtName:()=> 'Oyun Merkezi'};
 gameWorld.free=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=.65&&y>=.65&&x<=layout.width-.65&&y<=layout.depth-.65&&!gameObjects.some(o=>Math.abs(x-o.x)<o.w/2+R&&Math.abs(y-o.y)<o.h/2+R);
 gameWorld.move=(p,dx,dy)=>{if(!Number.isFinite(dx)||!Number.isFinite(dy))return p;const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.1));for(let i=0;i<n;i++){if(gameWorld.free(p.x+dx/n,p.y))p.x+=dx/n;if(gameWorld.free(p.x,p.y+dy/n))p.y+=dy/n;}return p;};
 const kiosk=gameObjects.find(o=>o.kind==='terminal');
 gameWorld.stations=[{id:'game-center-terminal',kind:'game-terminal',...layout.terminal,label:'Oyunları aç'},{id:'game-center-exit',kind:'exit',...layout.exit,label:'Şehre dön'}];
 gameWorld.nearby=p=>Math.hypot(p.x-layout.exit.x,p.y-layout.exit.y)<=.85?gameWorld.stations[1]:Math.hypot(Math.max(0,Math.abs(p.x-kiosk.x)-kiosk.w/2),Math.max(0,Math.abs(p.y-kiosk.y)-kiosk.h/2))<=.95?gameWorld.stations[0]:null;
 register({id:'game-center-interior',name:'Oyun Merkezi',world:gameWorld,gates:[]});
 const butcherLayout=typeof module!=='undefined'&&module.exports?require('./city-butcher-layout.js'):root.CityButcherLayout;
 const butcherWorld={...shopWorld,objects:butcherLayout.objects,free:butcherLayout.free,move:butcherLayout.move,nearby:butcherLayout.nearby,stations:[butcherLayout.station,butcherLayout.exit],districtName:()=> 'KEKIP Kasap'};
 register({id:'butcher-interior',name:'KEKIP Kasap',world:butcherWorld,gates:[]});
 const groceryLayout=typeof module!=='undefined'&&module.exports?require('./city-grocery-layout.js'):root.CityGroceryLayout;
 const groceryWorld={...shopWorld,objects:groceryLayout.objects,free:groceryLayout.free,move:groceryLayout.move,nearby:groceryLayout.nearby,stations:[groceryLayout.station,groceryLayout.exit],districtName:()=> 'KEKIP Bakkal'};
 register({id:'grocery-interior',name:'KEKIP Bakkal',world:groceryWorld,gates:[]});
 const cafeLayout=typeof module!=='undefined'&&module.exports?require('./city-cafe-layout.js'):root.CityCafeLayout;
 const cafeWorld={...shopWorld,objects:cafeLayout.objects,free:cafeLayout.free,move:cafeLayout.move,nearby:cafeLayout.nearby,stations:[cafeLayout.station,cafeLayout.exit],districtName:()=> 'KEKIP Kafeterya'};
 register({id:'cafe-interior',name:'KEKIP Kafeterya',world:cafeWorld,gates:[]});
 let pendingShop=null,shopReturn=null;
 function requestShop(p,scene='shop-interior'){
  if(current.id!=='city'||!['shop-interior','fish-shop-interior','game-center-interior','butcher-interior','grocery-interior','cafe-interior'].includes(scene)||!city.free(p.x,p.y))return false;
  pendingShop={x:p.x,y:p.y,scene};return true;
 }
 function requestShopExit(){if(!['shop-interior','fish-shop-interior','game-center-interior','butcher-interior','grocery-interior','cafe-interior'].includes(current.id)||!shopReturn)return false;pendingShop='exit';return true;}
 function validate(){for(const s of scenes.values())for(const gate of s.gates){const target=scenes.get(gate.to);if(!target||!target.world.free(gate.spawn.x,gate.spawn.y)||!s.world.free(gate.x+gate.w/2,gate.y+gate.h/2)||target.gates.some(g=>bounds(gate.spawn.x,gate.spawn.y,g)))throw Error('Invalid gate '+gate.id);}return true;}
 validate();
 let current=scenes.get('city'),blockedUntil=-Infinity,arrivalAt=-Infinity;
 const facade=new Proxy({}, {get(_,key){if(key==='sceneId')return current.id;if(key==='gates')return current.gates;return current.world[key];}});
 function advance(p,t,moved){
 if(pendingShop&&Number.isFinite(t)){
  const request=pendingShop;pendingShop=null;
  const from=current.id;
  if(request==='exit'){current=scenes.get('city');Object.assign(p,shopReturn);shopReturn=null;}
  else{shopReturn={x:request.x,y:request.y};current=scenes.get(request.scene);p.x=8;p.y=['butcher-interior','grocery-interior','cafe-interior'].includes(request.scene)?11.8:12;}
  arrivalAt=t;blockedUntil=t+900;return {from,to:current.id,label:current.name};
 }
 if(['shop-interior','fish-shop-interior','game-center-interior','butcher-interior','grocery-interior','cafe-interior'].includes(current.id)&&moved&&p.y>12.9&&Math.abs(p.x-8)<1.4&&t>=blockedUntil){requestShopExit();return advance(p,t,false);}
 if(!moved||!Number.isFinite(t)||t<blockedUntil)return null;const gate=current.gates.find(g=>bounds(p.x,p.y,g));if(!gate)return null;const target=scenes.get(gate.to);if(!target||!target.world.free(gate.spawn.x,gate.spawn.y))return null;const from=current.id;current=target;p.x=gate.spawn.x;p.y=gate.spawn.y;arrivalAt=t;blockedUntil=t+900;return {from,to:current.id,label:current.name};}
 function sync(scene,p,x,y,t){
 const land=typeof module!=='undefined'&&module.exports?require('./city-island-land'):root.IslandLand;
 if(land?.isScene(scene)&&!scenes.has(scene))register({id:scene,name:land.cabin(scene)?'Kulübe':'Özel Ada',world:land.world(city,land.cabin(scene)),gates:[]});
 if(land?.isScene(current.id)&&scene!==current.id&&scenes.has(scene))scenes.delete(current.id);
 const target=scenes.get(scene);if(!target||!target.world.free(x,y))return null;
 const changed=current!==target,from=current.id;
 // Client may lose its party connection indoors. Retain an accessible
 // outdoor doorway for a local exit without trusting remote room coordinates.
 if(changed&&['shop-interior','fish-shop-interior','game-center-interior','butcher-interior','grocery-interior','cafe-interior'].includes(scene)){
  const action=scene==='cafe-interior'?'cafeShop':scene==='grocery-interior'?'groceryShop':scene==='butcher-interior'?'butcherShop':scene==='game-center-interior'?'games':scene==='fish-shop-interior'?'fishShop':'shop';
  const entry=city.objects.find(o=>o.action===action)?.entry;
  shopReturn=entry&&city.free(entry.x,entry.y)?{...entry}:city.free(p.x,p.y)&&from==='city'?{x:p.x,y:p.y}:{x:17,y:16};
  pendingShop=null;
 }
 current=target;p.x=x;p.y=y;
 if(changed&&scene==='city'){pendingShop=null;shopReturn=null;}
 if(changed){arrivalAt=t;blockedUntil=t+900;return {from,to:scene,label:target.name};}
 return null;
 }
 return {facade,register,validate,advance,sync,requestShop,requestShopExit,get current(){return current.id},get gates(){return current.gates},get arrivalAt(){return arrivalAt},list:()=>Array.from(scenes.values(),s=>({id:s.id,name:s.name,width:s.world.WIDTH||s.world.SIZE,height:s.world.HEIGHT||s.world.SIZE,gates:s.gates.map(g=>({...g,spawn:{...g.spawn}}))}))};
}
if(typeof module!=='undefined'&&module.exports)module.exports={create};else{root.CityRegions1601=create(root.KekipCity);root.KekipCity=root.CityRegions1601.facade;}
})(globalThis);
