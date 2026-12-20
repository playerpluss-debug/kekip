import {liveCard} from '../public/party-lab/nocturne-cards.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { season } from '../public/party-lab/atelier-cuts.mjs';
import { trial, neutral } from '../public/party-lab/market-look.mjs';
import { COLLECTION_PREVIEWS } from '../public/party-lab/avatar-collection-preview.mjs';
import { SHOP_CATALOG, FACE_SHOP_CATALOG } from '../public/party-lab/city-kekip-shop-ui.mjs';
const require = createRequire(import.meta.url);
const wardrobe = require('../home-wardrobe');
const { createCityRooms } = require('../city-motion-core');
const { CATALOG } = require('../home-furniture');
const speech = require('../public/party-lab/city-speech');
test('every collection survives wardrobe and remote room serialization without mutating trial inputs', () => {
  assert.equal(Object.keys(season).length, 50);
  for (const [id, { character: ch }] of Object.entries(season)) {
    const room = createCityRooms({ roomFor: () => 1 });
    room.join('one', 'first', 'One', ch);
    room.join('two', 'second', 'Two', ch === 'gece' ? 'golge' : 'gece');
    const products = SHOP_CATALOG.filter((p) => p.collection === id);
    const base = neutral(),
      look = trial(base, products);
    assert.deepEqual(base, neutral());
    assert.equal(products.length, season[id].slots.length+1);
    assert.throws(() => wardrobe.cleanLook(ch, look, []));
    assert.deepEqual(
      wardrobe.cleanLook(
        ch,
        look,
        products.map((p) => p.id),
      ),
      look,
    );
    assert.ok(room.updateLook3d('first', ch, look));
    assert.deepEqual(room.view('two').players.find((p) => p.character === ch).look3d, look);
  }
});
test('trying a different slot preserves compatible accessories and replaces only that slot', () => {
  const ids = ['moonlight.hat', 'moonlight.bottom', 'opera.bottom', 'match.shoes', 'poppy.top'];
  const items = ids.map((id) => SHOP_CATALOG.find((p) => p.id === 'avatar.gece.' + id));
  const { items: parts } = trial(neutral(), items);
  assert.deepEqual([parts.hat, parts.bottom, parts.shoes, parts.top], ['moonlight', 'opera', 'match', 'poppy']);
});
test('retired styles remain readable and all nineteen offers have distinct IDs', () => {
  const ids = new Set(speech.products.map((p) => p.id));
  assert.equal(ids.size, 19);
  for (const id of ['chat_gold', 'chat_violet']) {
    assert.ok(!ids.has(id));
    assert.equal(speech.normalizeStyle(id), id);
  }
  for (const id of ids) assert.equal(speech.normalizeStyle(id), id);
});
test('each static card has a generated WebP and no obsolete entries', () => {
  for (const key of ['home', 'gece', 'golge']) {
    const pack = JSON.parse(readFileSync(new URL('../public/party-lab/atelier-' + key + '.json', import.meta.url)));
    const catalog =
      key === 'home'
        ? CATALOG
        : [...SHOP_CATALOG, ...FACE_SHOP_CATALOG, ...COLLECTION_PREVIEWS].filter((p) => p.character === key);
    assert.deepEqual(Object.keys(pack).sort(), catalog.filter(p=>!liveCard(p)).map((p) => p.id).sort());
    for (const encoded of Object.values(pack)) {
      const data = Buffer.from(encoded, 'base64');
      assert.equal(data.toString('ascii', 8, 12), 'WEBP');
      assert.equal(data.readUInt32LE(4) + 8, data.length);
    }
  }
});

test('every shop set supplies hair and an accessory, and can be saved by its owner',()=>{
  assert.equal(COLLECTION_PREVIEWS.length,58);
  for(const set of COLLECTION_PREVIEWS){
    const pieces=set.pieces.map(id=>SHOP_CATALOG.find(p=>p.id===id));
    const look=trial(neutral(),pieces);
    assert.equal(look.hair.style,set.hair);
    assert.ok(pieces.some(p=>p.category==='accessories'));
    assert.deepEqual(wardrobe.cleanLook(set.character,look,set.pieces),look);
  }
});

test('admin gift options honor City sales gates and use distinct furniture IDs',async()=>{
  const keys=['KEKIP_CITY_FASHION_SALES_ENABLED','KEKIP_HOME_SALES_ENABLED'];
  const old=keys.map(k=>process.env[k]);
  try{
    const {gifts}=require('../city-admin-products');
    keys.forEach(k=>process.env[k]='false');
    assert.deepEqual(await gifts(),[]);
    keys.forEach(k=>process.env[k]='true');
    const ids=new Set((await gifts()).map(p=>p.id));
    assert.equal(ids.size,SHOP_CATALOG.length+CATALOG.length);
    assert.ok(ids.has('homegift.lunar-kitchen')&&ids.has('avatar.gece.hair.lotusCut'));
  }finally{
    keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]});
  }
});

test('a shoe change keeps the jacket and clip, a haircut refits only the clip',async()=>{
 const {fittingLayers}=await import('../public/party-lab/fitting-layers.mjs');
 const mounts=[],drops=[];
 const layers=fittingLayers(null,{character:'gece'},(_t,_model,_ch,parts)=>{
   const id=Object.entries(parts).find(([,value])=>value!=='none').join('/');
   mounts.push(id);
   return {dispose(){drops.push(id)}};
 });
 const look=neutral();
 Object.assign(look.items,{top:'sprint',shoes:'lotus',clip:'sprint'});
 layers.update(look);
 look.items.shoes='noir';
 layers.update(look);layers.update(look);
 assert.deepEqual(drops,['shoes/lotus']);
 look.hair={style:'noirCut',color:'original'};
 layers.update(look);
 assert.deepEqual(drops,['shoes/lotus','clip/sprint']);
 assert.equal(mounts.filter(id=>id==='top/sprint').length,1);
 layers.dispose();
 assert.equal(drops.length,mounts.length);
});
