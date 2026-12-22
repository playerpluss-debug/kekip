const test = require('node:test'),
  assert = require('node:assert/strict');
test('Pazar, alım, kalite, takas ve emanet', { skip: !process.env.KEKIP_ISLAND_PGLITE }, async (t) => {
  const { PGlite } = require('@electric-sql/pglite'),
    db = new PGlite();
  t.after(() => db.close());
  await db.exec(`CREATE TABLE kekip_football_accounts(id text PRIMARY KEY,username text,blocked_at timestamptz);
 CREATE TABLE kekip_friendships(low_id text,high_id text,status text);
 CREATE TABLE kekip_island_visits(owner text,guest text,status text);
 CREATE TABLE kekip_coin_ledger(account_id text,source_kind text,source_id text,label text,amount int,unique(account_id,source_kind,source_id));
 INSERT INTO kekip_football_accounts VALUES ('a','A'),('b','B'),('c','C');
 INSERT INTO kekip_friendships VALUES('a','b','accepted');
 INSERT INTO kekip_coin_ledger SELECT id,'init','1','start',200 FROM kekip_football_accounts;`);
  const players = ['a', 'b', 'c'].map((account) => ({
    id: account,
    account,
    scope: 'public',
    regions: { current: 'city' },
    x: 14,
    y: 18,
  }));
  const m = require('../city-commerce').create({ members: () => players, allowed: () => true });
  const run = (i, action, data = {}) =>
    m.handle(db, players[i], { request: crypto.randomUUID(), action, ...data });
  const view = (i) => run(i, 'view', { tab: 'sell', page: 0, min: 0, max: 100000, grade: -1 });
  assert.equal((await view(0)).kc, 200);
  const item = 'crop_tomato',
    lot = { item, grade: 3, qty: 3, price: 5 };
  await db.exec(
    "INSERT INTO kekip_city_inventory(id,account_id,item_key,category,stackable,quantity,granted_quantity,metadata,source) VALUES ('1','a','crop_tomato','material',true,3,3,'{\"farmQuality\":3}','island_farm')",
  );
  await assert.rejects(run(0, 'sell', { ...lot, price: -1 }));
  await run(0, 'sell', lot);
  const { id } = (await view(1)).orders[0];
  await assert.rejects(run(1, 'cancel', { id, expected: 5 }));
  await assert.rejects(run(0, 'fill', { id, qty: 1, expected: 5 }));
  const fill = { id, expected: 5, qty: 2, request: crypto.randomUUID() };
  await run(1, 'fill', fill);
  await assert.rejects(run(1, 'fill', { ...fill, qty: 1 }));
  const race = await Promise.allSettled([1, 2].map((i) => run(i, 'fill', { id, expected: 5, qty: 1 })));
  assert.equal(race.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal((await view(0)).kc, 215);
  assert.equal((await view(1)).stock[0].grade, 3);
  await run(0, 'buy', lot);
  assert.equal((await view(0)).kc, 200);
  const buy = (await db.query("select id from city_orders where kind='buy'")).rows[0];
  await run(1, 'fill', { id: buy.id, expected: 5, qty: 1 });
  await run(0, 'cancel', { id: buy.id, expected: 5 });
  assert.equal((await view(0)).kc, 210);
  await run(0, 'invite', { name: 'B', rev: 0 });
  const swap = (await view(1)).swap;
  const step = (i, action, rev, extra) => run(i, action, { id: swap.id, rev, ...extra });
  await step(1, 'accept', 0);
  await step(0, 'offer', 1, { lines: [{ ...lot, qty: 1 }], kc: 0 });
  await step(0, 'ready', 2);
  await step(1, 'offer', 3, { lines: [], kc: 10 });
  assert.equal((await view(1)).swap.data.a.ready, false);
  await step(0, 'ready', 4);
  await step(1, 'ready', 5);
  await assert.rejects(step(1, 'offer', 6, { lines: [], kc: 1 }));
  await step(0, 'confirm', 6);
  await step(1, 'confirm', 7);
  assert.equal((await view(0)).kc, 220);
  assert.equal((await db.query('select sum(amount) n from kekip_coin_ledger')).rows[0].n, 600);
  await run(0, 'buy', lot);
  await db.exec("UPDATE city_orders SET expires=now()-interval '1 hour'");
  await require('../city-commerce')
    .create({ members: () => [] })
    .sweep(db);
  assert.equal((await view(0)).kc, 220);

  const fishId = 'fish:' + crypto.randomUUID();
  await db.query(
    "insert into kekip_city_fish_catches(id,account_id,species,habitat,rarity,length_mm,weight_g) values($1,'a','goldfish','pond','uncommon',160,140)",
    [fishId.slice(5)],
  );
  await db.query(
    "insert into kekip_city_inventory(id,account_id,item_key,category,stackable,quantity,granted_quantity,metadata,source) values($1,'a','goldfish','fish',false,1,1,$2,'fishing')",
    [fishId, JSON.stringify({ lengthMm: 160, weightG: 140 })],
  );
  const fish = { item: 'goldfish', qty: 1, grade: 0, price: 20, fish: { id: fishId, grams: 123456 } };
  await run(0, 'sell', fish);
  const listing = (await view(1)).orders[0];
  assert.equal(listing.fish.grams, 140);
  await run(0, 'reprice', { id: listing.id, expected: 20, price: 22 });
  await assert.rejects(run(1, 'fill', { id: listing.id, expected: 20, qty: 1 }));
  await run(1, 'fill', { id: listing.id, expected: 22, qty: 1 });
  const { readFishingBook } = require('../city-fishing-book');
  assert.equal((await readFishingBook(db, 'a')).discovered, 1);
  const book = await readFishingBook(db, 'b');
  assert.equal(book.discovered, 0);
  assert.equal(book.inventory[0].weightG, 140);
  await run(1, 'invite', { name: 'A', rev: 0 });
  const second = (await view(0)).swap;
  await run(0, 'accept', { id: second.id, rev: 0 });
  await run(1, 'offer', { id: second.id, rev: 1, lines: [fish], kc: 3 });
  assert.equal((await readFishingBook(db, 'b')).inventory.length, 0);
  const before = (await view(1)).kc;
  players[1].id = 'new-socket';
  await require('../city-commerce')
    .create({ members: () => players })
    .sweep(db);
  assert.equal((await view(1)).kc, before + 3);
  assert.equal((await readFishingBook(db, 'b')).inventory[0].weightG, 140);
  const seed = { item: 'seed_lettuce', grade: 0, price: 4, qty: 1 };
  await assert.rejects(run(0, 'seed', { ...seed, price: 1 }));
  await run(0, 'seed', seed);
  await assert.rejects(run(0, 'npc', seed));
  await assert.rejects(run(0, 'sell', { ...seed, item: 'farm_hoe' }));
  await assert.rejects(run(0, 'sell', { ...seed, qty: 1.5 }));
  await run(0, 'sell', seed);
  const order = (await view(1)).orders[0];
  await run(0, 'cancel', { id: order.id, expected: 4 });
  assert((await view(0)).stock.some((x) => x.item === seed.item && x.qty === 1));
  assert.equal((await db.query('select sum(amount) n from kekip_coin_ledger')).rows[0].n, 596);
  assert((await run(1, 'view', { tab: 'history', page: 0 })).history.length);
  assert.equal((await run(1, 'view', { tab: 'new', item: 'goldfish', quality: 0 })).last, 22);
});

test(
  'Arkadaş adası • kalıcı ilan, izin ve çevrimdışı teslimat',
  { skip: process.env.KEKIP_ISLAND_PGLITE !== '1' },
  async (t) => {
    const { PGlite } = require('@electric-sql/pglite'),
      fs = require('node:fs'),
      dir = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'shop-'));
    let db = new PGlite(dir);
    t.after(async () => {
      await db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    });
    await db.exec(`CREATE TABLE kekip_football_accounts(id text PRIMARY KEY,username text,blocked_at timestamptz);
 CREATE TABLE kekip_friendships(low_id text,high_id text,status text);
 CREATE TABLE kekip_coin_ledger(account_id text,source_kind text,source_id text,label text,amount int,unique(account_id,source_kind,source_id));
 INSERT INTO kekip_football_accounts VALUES ('a','A'),('b','B'),('c','C');
 INSERT INTO kekip_friendships VALUES('a','b','accepted');
 INSERT INTO kekip_coin_ledger SELECT id,'init','1','start',200 FROM kekip_football_accounts;`);
    function setup() {
      const rooms = require('../city-motion-core').createCityRooms({ roomFor: () => 'city:public' });
      const svc = require('../city-islands').create({ database: () => db, rooms });
      return async (u, op, params = {}) => {
        if (!rooms.islandMember(u)) {
          rooms.join(u, u, u.toUpperCase(), u === 'a' ? 'gece' : 'golge', {}, { scope: 'public' });
          Object.assign(rooms.islandMember(u), { x: 12, y: 17 });
        }
        if (op === 'market') Object.assign(rooms.islandMember(u), { x: 18, y: 23 });
        return svc.handle(u, { op, request: crypto.randomUUID(), ...params });
      };
    }
    let act = setup();
    await act('a', 'save', { name: 'Ada Test', mode: 'friends', offline: true });
    const {
      mine: { id },
    } = await act('a', 'list');
    await act('a', 'go');
    await act('a', 'farm', { scene: 'island:' + id, kind: 'read' });
    await act('a', 'market', { action: 'sell', item: 'seed_lettuce', grade: 0, qty: 2, price: 3 });
    await db.close();
    db = new PGlite(dir);
    act = setup();
    await assert.rejects(act('c', 'go', { id }));
    await act('b', 'go', { id });
    const view = { action: 'view', tab: 'sell', page: 0, min: 0, max: 100000, grade: -1 };
    const { orders } = await act('b', 'market', view);
    assert.equal(orders.length, 1);
    const order = { id: orders[0].id, expected: 3 };
    await assert.rejects(act('b', 'market', { ...order, action: 'reprice', price: 1 }));
    await act('b', 'market', { ...order, action: 'fill', qty: 1 });
    assert.equal((await act('b', 'market', view)).stock.find((x) => x.item === 'seed_lettuce').qty, 1);
    assert.equal(
      (await db.query("SELECT sum(amount) kc FROM kekip_coin_ledger WHERE account_id='a'")).rows[0].kc,
      203,
    );
    await db.exec("UPDATE kekip_islands SET offline=false WHERE owner='a'");
    await assert.rejects(act('b', 'market', { ...order, action: 'fill', qty: 1 }));
  },
);
