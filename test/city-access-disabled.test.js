'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const {create}=require('../city-islands');
test('stale city clients cannot open the market or village portal',async()=>{
 const p={scope:'public',account:'a',regions:{current:'city'},x:12,y:17};
 const svc=create({rooms:{islandMember:()=>p},database:()=>{assert.fail('closed city routes must not touch the database');},cityAccessEnabled:false});
 await assert.rejects(svc.handle('a',{op:'go'}),/portalı kapalı/);
 await assert.rejects(svc.handle('a',{op:'market',action:'view',tab:'sell'}),/pazarı kapalı/);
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
