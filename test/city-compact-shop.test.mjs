import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {HOME_SHOP_CATEGORIES,furnitureProducts,shopProducts} from '../public/party-lab/city-kekip-shop-ui.mjs';
const require=createRequire(import.meta.url),{CATALOG}=require('../home-furniture.js');
const read=n=>readFileSync(new URL('../public/party-lab/'+n,import.meta.url),'utf8');
test('city shop exposes all 306 authoritative furniture products in nine non-overlapping categories',()=>{assert.equal(furnitureProducts(CATALOG).length,306);assert.equal(HOME_SHOP_CATEGORIES.length,10);const groups=HOME_SHOP_CATEGORIES.slice(1).flatMap(c=>furnitureProducts(CATALOG,c.id));assert.deepEqual(groups.map(p=>p.id).sort(),CATALOG.map(p=>p.id).sort());assert.equal(new Set(groups.map(p=>p.id)).size,306);assert.equal(shopProducts('all','gece').length+shopProducts('all','golge').length,352);assert.equal(shopProducts('face','gece').length,26);assert.equal(shopProducts('face','golge').length,26)});
test('furniture catalog ignores invalid prices, categories and missing data',()=>{assert.deepEqual(furnitureProducts(null),[]);assert.deepEqual(furnitureProducts([{id:'x',name:'X',category:'Oturma',price:-1},{id:'y',name:'Y',category:'Bilinmeyen',price:10}]),[])});
test('all departments use authoritative endpoints and fitting stays local',()=>{
 const shop=read('city-kekip-shop-ui.mjs');
 for(const action of ['home-furniture-list','home-furniture-buy','city-fashion-list','city-fashion-buy','market-favorites','home-wardrobe-save'])assert.ok(shop.includes(action));
 assert.match(shop,/table\.dress\(look/);
});
test('compact layout and chat left anchor preserve existing inventory features',()=>{assert.match(read('city-inventory-ui.mjs'),/width:min\(980px,calc\(100vw - 44px\)\)/);assert.match(read('city-speech.js'),/left:max\(14px,env\(safe-area-inset-left,0px\)\);transform:none/);const html=read('city.html');// Check the current versioned entry points, not a historical release number.
 assert.match(html,/import\(['"]\.\/city-inventory-ui\.mjs\?v=[a-zA-Z0-9-]+['"]\)/);
 assert.match(html,/<script src="city-speech\.js\?v=[a-zA-Z0-9-]+"/);
 assert.match(html,/import\(['"]\.\/city-kekip-shop-ui\.mjs\?v=[a-zA-Z0-9-]+['"]\)/);
 assert.match(html,/createCityInventoryUI\(\{/);
 assert.match(html,/createKekipShopUI\(\{/);});
