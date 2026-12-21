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
      "CREATE TABLE kekip_football_accounts(id text PRIMARY KEY,username text);CREATE TABLE kekip_friendships(low_id text,high_id text,status text);INSERT INTO kekip_football_accounts VALUES ('A','A'),('B','B'),('C','C');INSERT INTO kekip_friendships VALUES ('A','B','accepted')",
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
    b.emit('city:suspend');
    await delay(150);
    b.close();
    b = await join('B');
    await until(() => b.snapshot.scene === 'island:' + id);
    a.close();
    await until(() => b.snapshot.players.length === 1);
    await op(b, 'back');
    await op(b, 'go', { id });
    assert.deepEqual(other.messages, []);
    a = await join('A');
    await op(a, 'kick', { username: 'B' });
    await until(() => b.snapshot.scene === 'city');
    await op(b, 'go', { id }, true);
  },
);
