'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const {create}=require('../city-islands');
test('all island and market operations, home bypass and restored visits are denied before DB access',async()=>{
 const p={scope:'public',account:'a',regions:{current:'city'},x:12,y:17};
 const svc=create({rooms:{islandMember:()=>p},database:()=>{assert.fail('disabled routes must not touch the database');},cityAccessEnabled:false});
 for(const request of [{op:'go'},{op:'go',home:true},{op:'go',id:'anything',home:true},{op:'market',action:'view',tab:'sell'},{op:'list'},{op:'save'},{op:'invite'},{op:'farm'},{op:'farmRights'},{op:'farmFriends'},{op:'enter'},{op:'exit'},{op:'back'}])await assert.rejects(svc.handle('a',request),{message:'Bu işlem kullanılamıyor.'});
 await assert.rejects(svc.handle('a',{op:'go',id:'anything'},{visit:{id:'anything'}}),{message:'Bu işlem kullanılamıyor.'});
});
test('disabled socket registers no market/farm notifications and never divulges island records',()=>{
 const events=new Map(),socket={on(name,fn){events.set(name,fn)}};
 const svc=create({rooms:{},database:()=>{assert.fail('disabled socket must not touch DB');},cityAccessEnabled:false});
 svc.bind(socket,{joined:true});
 assert.deepEqual([...events.keys()],['city:islands']);
 events.get('city:islands')({op:'list'},result=>assert.deepEqual(result,{error:'Bu işlem kullanılamıyor.'}));
});
test('disabled audit returns both owners and visitors to city',async()=>{
 const members=[{id:'a',account:'a',visit:{owner:'a'}},{id:'b',account:'b',visit:{owner:'a'}},{id:'c',account:'c'}],travel=[];
 const svc=create({rooms:{islandMembers:()=>members,travel:(id,v)=>travel.push([id,v])},database:async()=>null,cityAccessEnabled:false});
 await svc.audit(); assert.deepEqual(travel,[['a',null],['b',null]]);
});
test('home portal fixture, keyboard, click and URL entry points do not exist',()=>{
 const home=fs.readFileSync('public/party-lab/home-studio.html','utf8');
 assert.doesNotMatch(home,/tideIntent|tidePortal|tideButton|createTidePortal|islandHome|Adama git/);
 assert.match(home,/function homeTarget\(\)\{\s*if\(nearExit\(\)\)return EXIT_INTENT\s*return closestItem\(\)/);
 assert.match(home,/if\(g===EXIT_INTENT\)\{void leaveHome\(\);return\}/);
 const islands=fs.readFileSync('public/party-lab/city-islands.js','utf8');
 assert.doesNotMatch(islands,/open\(true\)|fromHome|home:\s*fromHome/);
 assert.match(islands,/url\.searchParams\.delete\('islandHome'\)/);
 assert.match(islands,/function open\(\) \{[\s\S]*?if \(busy \|\| !L\.isScene\(scene\)\) return;/);
});
test('city-only minimap destinations removed; island return gate remains navigable',()=>{
 const nav=require('../public/party-lab/city-navigation');
 globalThis.IslandLand=require('../public/party-lab/city-island-land');
 assert.equal(nav.destination({sceneId:'city'},'island-hub'),null);
 assert.equal(nav.destination({sceneId:'city'},'market-stall'),null);
 assert.deepEqual(nav.destination({sceneId:'island:12345678-1234-1234-1234-123456789abc'},'island-hub'),globalThis.IslandLand.gate);
});
test('city rendering and launch notices do not expose retired access points',()=>{
 const art=fs.readFileSync('public/party-lab/city-art-1501.js','utf8');
 assert.doesNotMatch(art,/visible\.push\(\{id:'@city-commerce'/);
 assert.doesNotMatch(art,/visible\.push\(\{id:'@island-hub'/);
 const market=fs.readFileSync('public/party-lab/city-market.js','utf8');
 assert.match(market,/function open\(next\) \{\s*if \(!window\.IslandLand\?\.isScene\(sceneId\)/);
});
