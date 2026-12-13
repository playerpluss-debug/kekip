const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const city=fs.readFileSync(require('node:path').join(__dirname,'../public/party-lab/city.html'),'utf8');
test('city inline scripts are syntactically valid',()=>{for(const m of city.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){if(m[1].trim())new vm.Script(m[1]);}});
test('shops are lazy and inventory is staged after first frame',()=>{assert.match(city,/loadCityFashionShop=lazyCityUI\(\(\)=>import/);assert.match(city,/loadCityFishingShop=lazyCityUI\(\(\)=>import/);assert.match(city,/requestAnimationFrame\(\(\)=>requestAnimationFrame\(warmInventory\)\)/);assert.match(city,/W\.sceneId===scene&&W\.nearby\(p\)\?\.id===stationId/);assert.match(city,/markCityBoot\('world-frame'\)/);assert.match(city,/markCityBoot\('avatar-visible'\)/);});
test('lazy loader shares concurrent requests and retries failed loads',async()=>{const source=city.match(/function lazyCityUI\(factory\)\{[^\n]+\}/)[0];const lazy=vm.runInNewContext('('+source+')');let calls=0;const load=lazy(async()=>{if(++calls===1)throw Error('retry');return 42;});const a=load(),b=load();assert.equal(a,b);await assert.rejects(a);assert.equal(await load(),42);assert.equal(await load(),42);assert.equal(calls,2);});
