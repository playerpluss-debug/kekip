'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const delay = require('node:timers/promises').setTimeout;
test(
  'real island sockets: proximity, ongoing offline visits, chat isolation, resume and removal',
  { skip: process.env.KEKIP_ISLAND_PGLITE !== '1', timeout: 90000 },
  async (t) => {
    const db = new (require('@electric-sql/pglite').PGlite)();
    const server = require('node:http').createServer(),
      io = new (require('socket.io').Server)(server);
    const clients = [];
    const svc = require('../city-motion').attachCityMotion(
      io,
      {
        socketAccount: async (s) => ({
          id: s.handshake.auth.user,
          username: s.handshake.auth.user,
          onboarded: true,
        }),
        sessionToken: (req) => req.get('x-qa'),
        database: async () => db,
      },
      { motionRoom: () => null },
      {
        publicCity: true,
        cityAccessEnabled: true, // Exercise the preserved island subsystem with its legacy portal enabled.
        readAppearance: async (a) => ({ character: a.id === 'B' ? 'golge' : 'gece' }),
        readLook22: async () => ({}),
        readLook3d: async () => null,
        readChatStyle: async () => null,
      },
    );
    t.after(async () => {
      for (const c of clients) c.close();
      svc.close();
      await new Promise((r) => io.close(r));
      await db.close();
    });
    await db.exec(
      "CREATE TABLE kekip_coin_ledger(account_id text,source_kind text,source_id text,label text,amount int,unique(account_id,source_kind,source_id));CREATE TABLE kekip_football_accounts(id text PRIMARY KEY,username text);CREATE TABLE kekip_friendships(low_id text,high_id text,status text);INSERT INTO kekip_football_accounts VALUES ('A','A'),('B','B'),('C','C');INSERT INTO kekip_friendships VALUES ('A','B','accepted')",
    );
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    async function join(user) {
      const c = require('socket.io-client').io('http://127.0.0.1:' + server.address().port + '/city-motion', {
        forceNew: true,
        auth: { user },
        extraHeaders: { 'x-qa': user },
        transports: ['websocket'],
        reconnection: false,
      });
      clients.push(c);
      c.messages = [];
      c.on('city:chat', (m) => c.messages.push(m.text));
      c.on('city:state', (s) => (c.snapshot = s));
      const result = await c.timeout(5000).emitWithAck('city:join', { version: 1, scope: 'public' });
      assert.ok(result.ok);
      c.snapshot = result.state;
      return c;
    }
    async function until(ok) {
      for (let i = 0; i < 100; i++) {
        if (ok()) return;
        await delay(50);
      }
      assert.fail('missing state transition');
    }
    async function op(c, op, data = {}, denied = false) {
      await delay(105);
      const r = await c.timeout(9000).emitWithAck('city:islands', { op, ...data });
      assert.equal(!!r.error, denied, r.error || op);
      return r;
    }
    async function approach(c) {
      c.emit('city:input', { x: -1, y: 0.16, run: true, seq: 1 });
      await until(() => c.snapshot.players.find((p) => p.id === c.id).x < 13.45);
      c.emit('city:input', { x: 0, y: 0, run: false, seq: 2 });
    }
    let a = await join('A'),
      b = await join('B');
    const other = await join('C');
    const {
      mine: { id },
    } = await op(a, 'list');
    await op(a, 'save', { name: 'Liman', mode: 'invite', offline: true });
    await op(a, 'go', {}, true);
    await Promise.all([approach(a), approach(b)]);
    await op(b, 'go', { id }, true);
    await op(a, 'invite', { username: 'B' });
    await op(b, 'accept', { id });
    await op(a, 'go');
    await op(b, 'go', { id });
    await until(() => a.snapshot.scene === 'island:' + id && a.snapshot.players.length === 2);
    assert.equal(a.snapshot.players.find((p) => p.id === b.id).character, 'golge');
    await b.timeout(3000).emitWithAck('city:chat', { kind: 'message', channel: 'nearby', text: 'Selam' });
    await until(() => a.messages.includes('Selam'));
    const farm = (c, kind, args) => op(c, 'farm', { scene: 'island:' + id, kind, ...args });
    const events = [],
      outside = [];
    b.on('city:farm', (event) => events.push(event));
    other.on('city:farm', (event) => outside.push(event));
    assert.equal((await farm(a, 'read')).fresh, true);
    assert.deepEqual((await farm(b, 'read')).allowed, []);
    await farm(a, 'equip', { tool: 'farm_hoe' });
    await until(() => events.some((x) => x.actor === a.id && x.tool === 'farm_hoe'));
    const changes = [];
    a.on('city:farm', (event) => changes.push(event));
    const patch = { x: 23, y: 24 };
    await op(a, 'farmRights', { username: 'B', rights: ['till', 'sow'] });
    const original = await farm(b, 'read');
    await db.query(
      "UPDATE kekip_city_professions SET progress=jsonb_set(progress,'{tools,farm_hoe}','1') WHERE account_id='B'",
    );
    const dug = await farm(b, 'till', { ...patch, rev: 0, mode: 1, direction: 0, version: original.version });
    await until(() => changes.some((e) => e.actor === b.id && e.delta?.cell.soil));
    await delay(550);
    const update = changes.find((e) => e.kind === 'till');
    assert.equal(update.extra[0].key, '24,24');
    assert.equal(update.ranks.farm_hoe, 1);
    assert.equal(update.job, undefined);
    assert.equal((await farm(a, 'read')).job.xp, 0);
    const planted = await farm(b, 'sow', { ...patch, rev: dug.version, crop: 'lettuce' });
    await until(() => changes.some((e) => e.delta?.cell.crop === 'lettuce'));
    await op(a, 'farmRights', { username: 'B', rights: ['water'] });
    await until(() => events.some((x) => x.kind === 'rights'));
    b.emit('city:suspend');
    await delay(150);
    b.close();
    b = await join('B');
    await until(() => b.snapshot.scene === 'island:' + id);
    const restored = await farm(b, 'read');
    assert.equal(restored.fresh, false);
    assert.equal(restored.job.xp, 4);
    assert.equal(restored.cells['24,24'].soil, true);
    assert.equal(restored.equipped[a.id], 'farm_hoe');
    assert.deepEqual(restored.allowed, ['water']);
    assert.equal(restored.cells['23,24'].rev, planted.version);
    assert.equal(restored.inventory.seed_lettuce, 5);
    assert.deepEqual(outside, []);
    a.close();
    await until(() => b.snapshot.players.length === 1);
    await delay(550);
    const watered = await farm(b, 'water', { ...patch, rev: planted.version });
    assert.equal(watered.water, 17);
    assert.deepEqual(outside, []);
    await op(b, 'back');
    await op(b, 'go', { id });
    assert.deepEqual(other.messages, []);
    a = await join('A');
    await op(a, 'kick', { username: 'B' });
    await until(() => b.snapshot.scene === 'city');
    await op(b, 'go', { id }, true);
  },
);
