'use strict';
const { test } = require('node:test'),
  assert = require('node:assert/strict');
const C = require('../public/party-lab/city-farm'),
  L = require('../public/party-lab/city-island-land');
test('Moisture caps offline growth, stages and time reversal', () => {
  assert.equal(Object.keys(C.crops).length, 12);
  for (const c of Object.values(C.crops)) {
    const cell = { crop: c.id, updated: 100, until: 100 + c.wet, age: 0 };
    assert.equal(C.status(cell, -1).age, 0);
    assert.equal(C.status(cell, 1e12).age, Math.min(c.wet, c.duration));
    assert.deepEqual(
      [0, 0.1, 0.4, 0.75, 1].map((p) => C.status({ ...cell, until: 1e12 }, 100 + c.duration * p).stage),
      [0, 1, 2, 3, 4],
    );
  }
});
test(
  'Farm ledger, restart, dry time, helpers and competing harvests',
  { skip: process.env.KEKIP_ISLAND_PGLITE !== '1' },
  async (t) => {
    const { PGlite } = require('@electric-sql/pglite'),
      fs = require('node:fs'),
      path = fs.mkdtempSync('/tmp/kfarm-');
    let db = new PGlite(path);
    t.after(async () => {
      await db.close();
      fs.rmSync(path, { recursive: true, force: true });
    });
    await db.exec(
      "CREATE TABLE kekip_football_accounts(id text PRIMARY KEY,username text);CREATE TABLE kekip_friendships(low_id text,high_id text,status text);CREATE TABLE kekip_coin_ledger(account_id text,source_kind text,source_id text,label text,amount int,unique(account_id,source_kind,source_id));INSERT INTO kekip_football_accounts VALUES ('a','A'),('b','B'),('c','C');INSERT INTO kekip_friendships VALUES ('a','b','accepted')",
    );
    const rooms = require('../city-motion-core').createCityRooms({ roomFor: () => 'city:public' });
    const service = () => require('../city-islands').create({ database: () => db, rooms });
    let svc = service();
    const join = (u) => {
      rooms.join(u, u, u.toUpperCase(), 'gece', {}, { scope: 'public' });
      Object.assign(rooms.islandMember(u), L.hub);
    };
    for (const u of ['a', 'b', 'c']) join(u);
    const command = (id, op, data) => svc.handle(id, { op, ...data });
    await command('a', 'save', { name: 'Ferahlık', mode: 'public', offline: true });
    const {
      mine: { id },
    } = await command('a', 'list');
    const scene = 'island:' + id;
    const point = { x: 25, y: 22 };
    const farm = (user, kind, rev = 0, extra = {}) =>
      command(user, 'farm', { scene, kind, ...point, rev, ...extra });
    const inventory = async (u, k) =>
      Number(
        (
          await db.query(
            'select sum(quantity) as n from kekip_city_inventory where account_id=$1 and item_key=$2',
            [u, k],
          )
        ).rows[0].n,
      );
    for (const u of ['a', 'b', 'c']) {
      await command(u, 'go', { id });
      Object.assign(rooms.islandMember(u), point);
    }
    const grants = await Promise.all([farm('a', 'read'), farm('a', 'read')]);
    assert.equal(grants.filter((x) => x.fresh).length, 1);
    const initial = grants[0];
    assert.equal(initial.inventory.farm_can, 1);
    await assert.rejects(farm('a', 'equip', 0, { tool: ['farm_can'] }));
    await assert.rejects(farm('a', 'sow', 0, { crop: ['tomato'] }));
    await assert.rejects(farm('a', 'read', 0, { scene: 'city' }));
    assert.equal((await farm('a', 'read')).fresh, false);
    const advance = async (ms) => {
      const row = (await db.query("select land from kekip_islands where owner='a'")).rows[0].land;
      const cell = row.cells['25,22'];
      cell.updated -= ms;
      cell.until -= ms;
      await db.query("update kekip_islands set land=$1 where owner='a'", [JSON.stringify(row)]);
    };
    const ready = (u) => (rooms.islandMember(u).nextFarm = 0);
    await assert.rejects(farm('a', 'till', 0, { x: 15, y: 18 }));
    await assert.rejects(farm('a', 'till', 0, { x: 19, y: 14 }));
    await assert.rejects(farm('c', 'till'));
    await assert.rejects(farm('b', 'till'));
    await assert.rejects(farm('a', 'sow', 0, { crop: 'lettuce' }));
    await command('a', 'farmRights', { username: 'B', rights: ['till', 'sow', 'water', 'harvest'] });
    await assert.rejects(command('a', 'farmRights', { username: 'C', rights: ['sow'] }));
    let v = (await farm('b', 'till')).version;
    ready('b');
    const both = await Promise.allSettled(['b', 'a'].map((u) => farm(u, 'sow', v, { crop: 'tomato' })));
    assert.deepEqual(
      both.map((r) => r.status),
      ['fulfilled', 'rejected'],
    );
    v = both[0].value.version;
    assert.equal(await inventory('b', 'seed_tomato'), 2);
    assert.equal(await inventory('a', 'seed_tomato'), 3);
    await assert.rejects(farm('a', 'restore', v));
    await assert.rejects(farm('a', 'harvest', v, { now: 1e12 }));
    ready('b');
    v = (await farm('b', 'water', v)).version;
    await assert.rejects(farm('a', 'water', v));
    await assert.rejects(farm('a', 'supply'));
    rooms.leave('a');
    svc.departed('a');
    await advance(3700000);
    await db.close();
    db = new PGlite(path);
    svc = service();
    const snap = await farm('b', 'read');
    assert.equal(snap.job.xp, 5);
    assert.equal(snap.job.skills.water, 1);
    assert.equal(snap.water, C.capacity - 1);
    assert.equal(snap.inventory.seed_tomato, 2);
    assert.ok(C.status(snap.cells['25,22'], snap.now).ready);
    ready('b');
    v = (await farm('b', 'harvest', v)).version;
    assert.equal(await inventory('a', 'crop_tomato'), 3);
    assert.equal(await inventory('b', 'crop_tomato'), 0);
    join('a');
    await command('a', 'go');
    Object.assign(rooms.islandMember('a'), point);
    for (let i = 0; i < 2; i++) {
      ready('a');
      v = (await farm('a', 'water', v)).version;
      await advance(4000000);
      ready('a');
      ready('b');
      const race = await Promise.allSettled(['a', 'b'].map((u) => farm(u, 'harvest', v)));
      assert.equal(race.filter((x) => x.status === 'fulfilled').length, 1);
      v = race[0].value.version;
    }
    assert.equal(await inventory('a', 'crop_tomato'), 9);
    assert.equal(await inventory('a', 'seed_tomato'), 4);
    ready('a');
    v = (await farm('a', 'restore', v)).version;
    await command('a', 'farmRights', { username: 'B', rights: [] });
    await assert.rejects(farm('b', 'till', v));
    await assert.rejects(farm('b', 'fill'));
    Object.assign(rooms.islandMember('b'), { x: 28, y: 19.3 });
    assert.equal((await farm('b', 'fill')).water, C.capacity);
    await db.query(
      "update kekip_city_inventory set quantity=0 where account_id='b' and category='consumable'",
    );
    assert.equal((await farm('b', 'supply')).inventory.seed_lettuce, 3);
    await assert.rejects(farm('b', 'supply'));
    assert.equal(await inventory('b', 'farm_can'), 1);
    ready('a');
    await assert.rejects(farm('a', 'till', 0));
    v = (await farm('a', 'till', v)).version;
    ready('a');
    v = (await farm('a', 'sow', v, { crop: 'corn' })).version;
    ready('a');
    v = (await farm('a', 'water', v)).version;
    await advance(86400000);
    const dry = await farm('a', 'read');
    const before = C.status(dry.cells['25,22'], dry.now);
    assert.equal(before.wet, false);
    assert.equal(before.remaining, 35 * 60000);
    ready('a');
    await assert.rejects(farm('a', 'harvest', v));
    v = (await farm('a', 'water', v)).version;
    await advance(36 * 60000);
    ready('a');
    await farm('a', 'harvest', v);
    assert.equal((await farm('a', 'read')).lesson, 4);
    assert.equal(await inventory('a', 'crop_corn'), 2);
    await command('a', 'farmRights', { username: 'B', rights: ['till'] });
    await command('a', 'kick', { username: 'B' });
    await assert.rejects(command('a', 'farmRights', { username: 'B', rights: ['till'] }));
    await command('a', 'allow', { username: 'B' });
    assert.deepEqual((await command('a', 'farmFriends')).friends, []);
    const P = require('../public/party-lab/city-professions');
    await db.exec('ALTER TABLE kekip_football_accounts ADD COLUMN blocked_at timestamptz');
    const buy = { tool: 'farm_hoe', target: 1, price: 20, confirm: true };
    await assert.rejects(farm('a', 'upgrade', 0, buy));
    await db.exec("INSERT INTO kekip_coin_ledger VALUES ('a','test','1','test',50)");
    await assert.rejects(farm('a', 'upgrade', 0, { ...buy, price: 0 }));
    await assert.rejects(farm('a', 'upgrade', 0, { ...buy, confirm: false }));
    const purchases = await Promise.allSettled([1, 2].map(() => farm('a', 'upgrade', 0, buy)));
    assert.equal(purchases.filter((x) => x.status === 'fulfilled').length, 1);
    const can = await farm('a', 'upgrade', 0, { ...buy, tool: 'farm_can' });
    assert.equal(can.balance, 10);
    assert.equal(await inventory('a', 'farm_can'), 1);
    await db.close();
    db = new PGlite(path);
    svc = service();
    const resumedJob = await farm('a', 'read');
    assert.equal(resumedJob.job.tools.farm_hoe, 1);
    assert.equal(resumedJob.balance, 10);
    assert.equal(resumedJob.job.xp, can.job.xp);
    const anchor = { x: 23, y: 23 },
      area = { ...anchor, direction: 0, mode: 1, version: resumedJob.version };
    Object.assign(rooms.islandMember('a'), { x: 22, y: 23 });
    ready('a');
    await assert.rejects(farm('a', 'till', 0, { ...area, mode: 5 }));
    await assert.rejects(farm('a', 'till', 0, { ...area, direction: 3 }));
    const bothPlots = await farm('a', 'till', 0, { ...area, xp: 99999 });
    assert.equal(bothPlots.extra.length, 1);
    assert.equal(bothPlots.gain, 2);
    ready('a');
    await assert.rejects(farm('a', 'till', 0, area));
    const reset = await farm('a', 'restore', bothPlots.version, anchor);
    ready('a');
    const redo = await farm('a', 'till', reset.version, anchor);
    assert.equal(redo.gain, 0);
    Object.assign(rooms.islandMember('a'), { x: 23.2, y: 23 });
    ready('a');
    const one = await farm('a', 'sow', redo.version, { ...anchor, crop: 'lettuce' });
    ready('a');
    const two = await farm('a', 'sow', bothPlots.version, { x: 24, y: 23, crop: 'lettuce' });
    Object.assign(rooms.islandMember('a'), { x: 22, y: 23 });
    ready('a');
    const water = { ...area, version: two.version };
    await db.query("UPDATE kekip_city_farmers SET water=1 WHERE account_id='a'");
    await assert.rejects(farm('a', 'water', one.version, water));
    assert.equal((await farm('a', 'read')).water, 1);
    await db.query("UPDATE kekip_city_farmers SET water=10 WHERE account_id='a'");
    const race = await Promise.allSettled([1, 2].map(() => farm('a', 'water', one.version, water)));
    assert.equal(race.filter((x) => x.status === 'fulfilled').length, 1);
    const watered = await farm('a', 'read');
    assert.equal(watered.water, 8);
    assert.equal(watered.job.xp, two.job.xp + 4);
    assert.ok(watered.cells['24,23'].until > watered.now);
    // Exercise the same grouped slot read as the City bag. Adapt PGlite to the pool interface.
    const pool = {
      query: db.query.bind(db),
      connect: async () => ({ query: db.query.bind(db), release() {} }),
    };
    // A pre-profession profile has water, a lesson and inventory but no career row.
    await db.exec("INSERT INTO kekip_city_farmers(account_id,water,lesson) VALUES('c',7,3)");
    await require('../city-inventory').grantInventoryItem(db, {
      accountId: 'c',
      id: 'previous-kit',
      definition: require('../city-farm').definitions.seed_lettuce,
      quantity: 2,
      metadata: { name: 'Marul' },
      source: 'island_farm',
    });
    const legacy = await farm('c', 'read');
    assert.equal(legacy.fresh, false);
    assert.equal(legacy.job.xp, 0);
    assert.equal(legacy.water, 7);
    assert.equal(legacy.lesson, 3);
    assert.equal(legacy.inventory.seed_lettuce, 2);
    assert.deepEqual(legacy.cells, watered.cells);
    const slots = await require('../city-inventory').readInventorySlots(pool, 'a', {
      category: 'ingredients',
    });
    assert.deepEqual(
      slots.items.filter((i) => i.itemKey === 'crop_tomato').reduce((n, i) => n + i.quantity, 0),
      9,
    );
    const gear = await require('../city-inventory').readInventorySlots(pool, 'a', { category: 'equipment' });
    assert.equal(gear.items.find((i) => i.itemKey === 'farm_can').metadata.farmTier, 1);
    assert.deepEqual(
      gear.items.filter((i) => i.itemKey === 'seed_tomato').map((i) => i.quantity),
      [4],
    );
  },
);
test('Progression milestones, capped quality odds and rotated tool patterns', () => {
  const P = require('../public/party-lab/city-professions'),
    p = P.create();
  P.thresholds.forEach((v, i) => assert.equal(P.level(v), i + 1));
  assert.equal(P.reward(p, 'till', 0), 0);
  const fast = P.reward(p, 'harvest', 1, C.crops.lettuce, true);
  assert.ok(P.reward(p, 'harvest', 1, C.crops.pumpkin, true) > fast);
  const base = P.rates(p, 'lettuce', false);
  for (const crop of Object.values(C.crops))
    for (let n = 0; n < 36; n++) P.reward(p, 'harvest', 1, crop, true);
  assert.equal(P.rank(p, 'garden'), 3);
  assert.equal(P.spec(p, 'corn'), 3);
  P.reward(p, 'water', 60);
  P.reward(p, 'sow', 60);
  assert.equal(P.moisture(p), 1.15);
  assert.equal(P.cost(p, 12), 10);
  assert.ok(P.reach(p, 'till') > 1.85);
  const odds = P.rates(p, 'lettuce', true),
    counts = [0, 0, 0, 0];
  for (let i = 0; i < 100; i++) counts[P.quality(p, 'lettuce', true, i)]++;
  assert.deepEqual(counts, odds);
  assert.ok(odds[0] < base[0] && odds[3] <= 5);
  for (const [i, n] of [1, 2, 3, 4, 9, 12].entries()) {
    const cells = P.area({ x: 0, y: 1 }, 0, 0, i, 'water', p);
    assert.equal(new Set(cells.map((q) => q.x + ',' + q.y)).size, n);
    assert.ok(cells.every((q) => q.y <= 0 && q.close));
  }
});
test('Every tier keeps smaller patterns, no extra yield or grade beyond the ceiling', () => {
  const P = require('../public/party-lab/city-professions'),
    p = P.create();
  P.addXP(p, 1e7);
  assert.equal(p.level, 100);
  assert.equal(P.addXP(p, 25), 0);
  for (const id in p.skills) p.skills[id] = 100;
  p.crops.pumpkin = 100;
  assert.deepEqual(P.rates(p, 'pumpkin', true), [44, 38, 14, 4]);
  for (const t of P.tiers) {
    for (const q of [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ]) {
      const cells = P.area(q, 0, 0, t.index, 'water', p);
      assert.equal(cells.length, t.width * t.length);
      assert.ok(cells.every((c) => c.close && c.x * q.x + c.y * q.y <= 0));
    }
  }
});
