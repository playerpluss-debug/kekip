'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const { clean, permits } = require('../city-islands');
const L = require('../public/party-lab/city-island-land');
const City = require('../public/party-lab/city-world-1301');
const { createCityRooms } = require('../city-motion-core');
test('Turkish names and access policy default deny', () => {
  assert.equal(clean("  Ağustos'un  İncisi "), "Ağustos'un İncisi");
  for (const bad of ['AB', '123', '<svg>', null, 'x'.repeat(25), 'a\nb', 'x\u200by'])
    assert.throws(() => clean(bad));
  const row = { owner: 'a', name: 'Ada', mode: 'private', friend: true, status: 'accepted', offline: false };
  assert.ok(!permits(row, 'b', true));
  row.mode = 'invite';
  assert.ok(permits(row, 'b', true));
  assert.ok(!permits(row, 'b', false));
  assert.ok(!permits(row, 'b', true, 'harvest'));
  row.friend = false;
  assert.ok(!permits(row, 'b', true));
  row.mode = 'public';
  row.offline = true;
  assert.ok(permits(row, 'b', false));
  row.status = 'blocked';
  assert.ok(!permits(row, 'b', true));
});
test('City hub, coast, dock, collision and connected starter layout', () => {
  for (const pt of [L.hub, L.back]) {
    assert.ok(City.free(pt.x, pt.y));
    assert.ok(!City.parcelAt(pt.x, pt.y) && !City.roadAt(pt.x, pt.y) && !City.nearby(pt));
  }
  for (const o of [...L.trees, ...L.rocks, L.hut, { x: 28, y: 16 }, { x: 20, y: 41 }])
    assert.ok(!L.free(o.x, o.y));
  const q = [L.arrival],
    seen = new Set();
  for (const p of q)
    for (const [dx, dy] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      const x = p.x + dx,
        y = p.y + dy,
        key = x + ',' + y;
      if (!seen.has(key) && L.free(x, y)) {
        seen.add(key);
        q.push({ x, y });
      }
    }
  assert.ok(seen.has('20,40') && seen.has('15,21') && seen.has('20,24'));
  assert.ok(q.filter(({ x, y }) => L.cell(x, y).tillable).length > 400);
});
test('8 guests share movement and nearby chat while other scenes stay isolated', () => {
  const rooms = createCityRooms({ roomFor: () => 'city:public', maxPlayers: 24 });
  const a = { id: 'ac6b9835-2ac7-4e1f-a40d-89118be5c38a', owner: '0' };
  for (let i = 0; i < 10; i++) {
    const id = String(i);
    rooms.join(id, id, id, i % 2 ? 'golge' : 'gece', {}, { scope: 'public', look3d: { outfit: 'active' } });
    if (i < 8) assert.ok(rooms.travel(id, a, L.arrival));
  }
  rooms.travel('8', { ...a, id: a.id.replace('ac6', 'bb6') }, L.arrival);
  assert.equal(rooms.view('9').players.length, 1);
  assert.equal(rooms.view('8').players.length, 1);
  assert.equal(rooms.chatAudience('0').recipients.length, 8);
  assert.equal(rooms.chatAudience('0', 8, 'general').recipients.length, 10);
  rooms.input('0', { seq: 1, x: 1, y: 0, run: true });
  rooms.tick(0.05);
  const peers = rooms.view('1').players;
  assert.equal(peers.length, 8);
  assert.ok(peers.find((p) => p.id === '0').x > 21);
  assert.equal(peers.find((p) => p.id === '1').character, 'golge');
  assert.ok(rooms.travel('0', null));
  assert.equal(rooms.view('0').scene, 'city');
  assert.equal(rooms.view('1').players.length, 7);
});

// Optional isolated PostgreSQL integration. No application credentials or production data.
test(
  'account ownership survives reopen and re-migration, live permissions are enforced',
  { skip: process.env.KEKIP_ISLAND_PGLITE !== '1' },
  async (t) => {
    const { PGlite } = require('@electric-sql/pglite');
    const { create, migrate } = require('../city-islands');
    const fs = require('node:fs'),
      dir = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'islands-'));
    let db = new PGlite(dir);
    t.after(async () => {
      await db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    });
    await db.exec(
      "CREATE TABLE kekip_football_accounts(id text PRIMARY KEY,username text);CREATE TABLE kekip_friendships(low_id text,high_id text,status text);INSERT INTO kekip_football_accounts VALUES ('a','A'),('b','B'),('c','C');INSERT INTO kekip_friendships VALUES ('a','b','accepted')",
    );
    const rooms = createCityRooms({ roomFor: () => 'city:public' });
    for (const k of ['a', 'b', 'c']) {
      rooms.join(k, k, k.toUpperCase(), 'gece', {}, { scope: 'public' });
      Object.assign(rooms.islandMember(k), L.hub);
    }
    const svc = create({ database: async () => db, rooms });
    const run = (id, op, params) => svc.handle(id, { op, ...params });
    const [
      {
        mine: { id },
      },
      second,
    ] = await Promise.all([run('a', 'list'), run('a', 'list')]);
    assert.equal(second.mine.id, id);
    const settings = { name: 'Işık Adası', mode: 'invite', offline: false };
    await run('a', 'save', settings);
    await assert.rejects(run('b', 'go', { id }));
    await run('a', 'invite', { username: 'B' });
    await run('a', 'cancel', { username: 'B' });
    await assert.rejects(run('b', 'accept', { id }));
    await run('a', 'invite', { username: 'B' });
    await run('b', 'accept', { id });
    await db.exec(
      "CREATE TABLE kekip_city_house_leases(tenant_id text,ends_at timestamptz);INSERT INTO kekip_city_house_leases VALUES ('a',now()+interval '1 hour')",
    );
    Object.assign(rooms.islandMember('a'), { x: 17, y: 16 });
    await assert.rejects(run('a', 'go'));
    await run('a', 'go', { home: true });
    await run('a', 'back');
    await db.exec("UPDATE kekip_city_house_leases SET ends_at=now()-interval '1 second'");
    Object.assign(rooms.islandMember('a'), { x: 17, y: 16 });
    await assert.rejects(run('a', 'go', { home: true }));
    Object.assign(rooms.islandMember('a'), L.hub);
    await run('a', 'go');
    await assert.rejects(run('a', 'enter'));
    Object.assign(rooms.islandMember('a'), L.entry);
    await assert.rejects(run('a', 'back'));
    await run('a', 'enter');
    assert.ok(L.cabin(rooms.view('a').scene));
    await run('b', 'go', { id });
    assert.equal(rooms.view('a').players.length, 1);
    assert.deepEqual(rooms.chatAudience('a').recipients, ['a']);
    await assert.rejects(run('a', 'back'));
    await run('a', 'exit');
    assert.equal(rooms.view('a').players.length, 2);
    assert.equal(rooms.view('c').players.length, 1);
    assert.deepEqual(rooms.chatAudience('a').recipients, ['a', 'b']);
    await run('a', 'revoke', { username: 'B' });
    assert.equal(rooms.view('b').scene, 'city');
    await assert.rejects(run('b', 'go', { id }));
    await run('a', 'save', { ...settings, mode: 'public' });
    await run('c', 'go', { id });
    rooms.leave('a');
    svc.departed('a');
    assert.equal(rooms.view('c').scene, 'city');
    await assert.rejects(run('c', 'go', { id }));
    await db.close();
    db = new PGlite(dir);
    await migrate(db);
    assert.equal(
      (await db.query('select name from kekip_islands where id=$1', [id])).rows[0].name,
      settings.name,
    );
  },
);

test('island accepts seven visible native guests without increasing the city budget', () => {
  const view = require('../public/party-lab/city-motion-view');
  const peers = Array.from({ length: 9 }, (_, i) => ({ id: String(i), x: i, y: 0, motion22: {} }));
  const args = [peers, { x: 0, y: 0 }, new Set(), () => true, 7];
  assert.equal(view.chooseNativeRemotes(...args).length, 2);
  assert.equal(view.chooseNativeRemotes(...args, true).length, 7);
});

test('Shared resource footprints, door targets, dock and level field corners', () => {
  assert.equal(new Set(L.resources.map((o) => o.id)).size, L.resources.length);
  for (const o of L.obstacles) assert.equal(L.free(o.x, o.y), false);
  for (const o of L.furniture) assert.equal(L.insideFree(o.x, o.y), false);
  assert.equal(L.target(L.entry).id, 'enter');
  assert.equal(L.target(L.exit, true).id, 'exit');
  assert.equal(L.target({ x: 18.5, y: 21 }).id, 'board');
  assert.equal(L.target({ x: 15, y: 15 }), null);
  const w = L.world(City);
  const p = { x: 20, y: 31 };
  w.move(p, 0, 15);
  assert.ok(p.y > 39.8 && p.y <= 40);
  assert.ok(!L.cell(20, 34).tillable);
  for (let x = 0; x <= 40; x++)
    for (let y = 0; y <= 40; y++) {
      if (!L.cell(x, y).tillable) continue;
      assert.equal(L.floor(x, y), 0);
      for (const dx of [-0.5, 0.5])
        for (const dy of [-0.5, 0.5]) {
          assert.equal(L.elevation(x + dx, y + dy), 0);
          assert.ok(L.free(x + dx, y + dy), x + ',' + y);
        }
    }
});
