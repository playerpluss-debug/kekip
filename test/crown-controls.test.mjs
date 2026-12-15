import test from 'node:test';
import assert from 'node:assert/strict';
import {crownUI} from '../public/party-lab/crown-ui.mjs';
function element(tag){
 return {tag,children:[],dataset:{},classList:{add(){}},setAttribute(){},
 append(child){this.children.push(child)},prepend(child){this.children.unshift(child)},replaceChildren(){this.children=[]}};
}
function setup(t){
 globalThis.document={createElement:element};globalThis.matchMedia=()=>({matches:true});
 t.after(()=>{delete globalThis.document;delete globalThis.matchMedia});
 const host=element('div'),actions=[];
 const ui=crownUI({host,send:(...a)=>actions.push(a)});
 const state={turn:1,phase:'moving',activeSlot:0,you:0,received:100,serverTime:1000,
 players:[{slot:0,name:'A'},{slot:1,name:'B'}],
 economy:{race:true,players:[{slot:0,cash:50,crowns:0}],crowns:[6],tiles:Array(44).fill('gain'),forks:[2],traps:[]}};
 return {state,ui,host,actions}
}
test('Mobile fork starts on arrival, remains reachable and expires on server time',t=>{
 const {state,ui,host,actions}=setup(t);
 state.motion={fork:{node:2,index:1,at:2000,until:7000},moveAt:1350,path:[2,3],faces:[2],total:2,value:2};
 ui.update(state);host.scrollTop=150;
 const box=host.children[0],toggle=host.children[1];
 ui.frame(1099);assert.equal(box.hidden,true);
 ui.frame(1100);assert.equal(host.scrollTop,0);assert.equal(box.hidden,false);
 assert.equal(toggle.disabled,true);assert.equal(box.children[1].textContent,'5 sn');
 assert.match(box.children[3].textContent,/#6.*♛/);
 box.children[3].onclick();assert.deepEqual(actions[0].slice(0,2),['fork',{fast:true}]);
 ui.frame(6100);assert.equal(box.hidden,true);assert.equal(toggle.disabled,false);
});
test('Non-active duel participant gets all three actions before other panel content',t=>{
 const {state,ui,host,actions}=setup(t);
 state.you=1;state.phase='property-action';state.offlineDeadline=8500;
 state.economy.players.push({slot:1,cash:20,crowns:0});state.economy.duel={slots:[0,1],ready:[0]};
 ui.update(state);ui.frame(600);
 const row=host.children[0];
 assert.equal(row.children[1].textContent,'7 sn');
 assert.deepEqual(row.children.slice(2).map(x=>x.textContent),['Taş','Kağıt','Makas']);
 row.children[4].onclick();assert.deepEqual(actions[0].slice(0,2),['duel',{move:2}]);
});

test('An unrelated board snapshot preserves the chosen item target and route panel',t=>{
 const {state,ui,host,actions}=setup(t);
 document.createElementNS=(ns,tag)=>({...element(tag),namespaceURI:ns});
 state.phase='await-roll';state.players[0].node=1;state.players.push({slot:2,name:'C'});
 state.economy.players=[{slot:0,cash:50,crowns:0,items:[2]},{slot:1,cash:50,crowns:0,items:[]},{slot:2,cash:50,crowns:0,items:[]}];
 state.economy.catalog={2:{id:2,name:'Buz Kristali',info:'Rakip seç'}};
 const find=(node,predicate)=>predicate(node)?node:node.children.map(c=>find(c,predicate)).find(Boolean);
 ui.update(state);
 assert.equal(host.dataset.collapsed,'true');host.children[0].onclick();assert.equal(host.dataset.collapsed,'false');
 let choose=find(host,n=>n.tag==='select');choose.value='2';choose.onchange();
 const guide=find(host,n=>n.tag==='details'&&n.children[0]?.textContent==='Yol rehberi');guide.open=true;guide.ontoggle();
 host.scrollTop=80;
 ui.update({...state,received:200});
 choose=find(host,n=>n.tag==='select');assert.equal(choose.value,'2');
 assert.equal(find(host,n=>n.tag==='details'&&n.children[0]?.textContent==='Yol rehberi').open,true);
 assert.equal(host.scrollTop,80);
 find(host,n=>n.tag==='button'&&n.textContent==='Buz Kristali').onclick();
 assert.deepEqual(actions[0].slice(0,2),['use',{item:2,toSlot:2}]);
});


import {createArrivalCard,landingSummary,stops} from '../public/party-lab/crown-arrival.mjs';
test('landing notice explains all eight tiles without replaying on duplicate snapshots',t=>{
 const {state}=setup(t),host=element('aside'),card=createArrivalCard(host);
 for(const tile of Object.keys(stops))assert.ok(landingSummary({tile,node:1,to:1}).info);
 state.connected=true;state.id='match';state.phase='property-action';state.economy.arrival={serial:3,slot:0,node:12,tile:'portal',to:23,cashDelta:0};
 card.update(state,100);assert.equal(host.hidden,false);assert.equal(host.dataset.tone,'portal');assert.match(host.children[1].children[3].textContent,/#23/);
 const first=host.children[1];card.update(state,2000);assert.equal(host.children[1],first);card.frame(4300);assert.equal(host.hidden,true);card.update(state,5000);assert.equal(host.hidden,true);
 state.turn++;state.economy.arrival={serial:4,slot:1,node:2,tile:'gain',to:2,cashDelta:14};card.update(state,5100);assert.equal(host.hidden,false);assert.match(host.children[1].children[3].textContent,/\+14 KA/);state.phase='minigame-pending';card.update(state,5200);assert.equal(host.hidden,true);
});


test('active shop exposes ten cards with prices, real disabled states and one purchase action',t=>{
 const {state,host,actions}=setup(t),shopHost=element('section');document.createElementNS=(ns,tag)=>({...element(tag),namespaceURI:ns});
 const ui=crownUI({host,shopHost,nodes:[],focus(){},send:(...a)=>actions.push(a)});
 state.phase='property-action';state.economy.offer={shop:true,buy:null};state.economy.serial=1;state.economy.players[0].cash=15;state.economy.players[0].items=[];state.offlineDeadline=36000;
 state.economy.catalog=Array.from({length:10},(_,id)=>({id,name:'Kart '+id,price:10+id,rarity:'Yaygın',info:'Avantaj '+id}));
 ui.update(state);assert.equal(shopHost.hidden,false);const grid=shopHost.children[2];assert.equal(grid.children.length,10);assert.equal(grid.children[0].disabled,false);assert.equal(grid.children[9].disabled,true);assert.equal(grid.children[0].children[4].textContent,'10 KA');
 ui.update({...state,received:200});assert.equal(shopHost.children[2],grid);grid.children[0].onclick();grid.children[1].onclick();assert.deepEqual(actions[0].slice(0,2),['shop',{item:0}]);assert.equal(actions.length,1);
 state.economy.offer.shop=false;ui.update(state);assert.equal(shopHost.hidden,true);
 state.economy.offer.shop=true;state.activeSlot=1;ui.update(state);assert.equal(shopHost.hidden,true);
});
