const test = require('node:test'),
  assert = require('node:assert/strict');
const { games, create } = require('../public/party-lab/festival');
const { ORDER, schedule } = require('../arena-world-live');
const { createBoardMatch } = require('../arena-world-turns');
const kinds = Object.keys(games);
test('live and practice agree, shuffle bag spans consecutive rounds', async () => {
  const { activeGames } = await import('../public/party-lab/kekipoly-active-games.mjs');
  assert.deepEqual(new Set(ORDER), new Set(activeGames));
  assert.equal(ORDER.length, 19);
  const a = schedule(38);
  assert.notEqual(a[18], a[19]);
  for (let i of [0, 19]) assert.equal(new Set(a.slice(i, i + 19)).size, 19);
});
function board(n) {
  const players = Array.from({ length: n }, (_, slot) => ({ slot, id: 'p' + slot })),
    nodes = Array.from({ length: 44 }, (_, i) => ({ id: i + 1, next: ((i + 1) % 44) + 1 }));
  let time = 0;
  const m = createBoardMatch({
    players,
    nodes,
    crownRace: true,
    branching: true,
    offlineTurnMs: 1000,
    now: () => time,
  });
  m.beginClock();
  for (let i = 0; i < 150 && m.phaseInfo().phase !== 'minigame-pending'; i++) {
    time += 130000;
    m.tick();
  }
  assert.equal(m.phaseInfo().phase, 'minigame-pending');
  return m;
}
for (const k of kinds)
  for (const n of [2, 4, 8])
    test(k + ' ' + n + ' seats, sequence, reconnect, final standings, single payout', () => {
      let t = 0,
        seed = 637;
      const slots = Array.from({ length: n }, (_, i) => i),
        g = create(k, {
          slots,
          id: 'round',
          now: () => t,
          random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
        });
      const data = { id: 'round', seq: 1, x: 1, z: 0, keys: 1 };
      assert(!g.input(0, data).ok);
      t = 3000;
      g.tick();
      for (const bad of [{ score: 1 }, { x: NaN }, { keys: 8 }, { id: 'bad' }, { seq: 0 }])
        assert(!g.input(0, { ...data, ...bad }).ok);
      assert(g.input(0, data).ok);
      assert(!g.input(0, data).ok);
      g.setOnline(0, false);
      assert(!g.input(0, data).ok);
      g.setOnline(0, true);
      assert(!g.input(0, data).ok);
      for (let j = 2; j <= 520 && !g.result(); j++) {
        for (let i = 0; i < n; i++)
          g.input(i, {
            ...data,
            seq: j,
            x: Math.sin(i + j * 0.1),
            z: Math.cos(j * 0.12 - i),
            keys: j % 2 ? 7 : 0,
          });
        t += 200;
        g.tick();
        if (j % 30 === 0)
          for (const p of g.snapshot().players) assert([p.x, p.z, p.y, p.score].every(Number.isFinite));
      }
      const rows = g.result();
      assert.equal(rows.length, n);
      assert.deepEqual(
        rows.map((o) => o.rank),
        slots.map((i) => i + 1),
      );
      const m = board(n),
        finish = m['complete' + k[0].toUpperCase() + k.slice(1)];
      assert(finish(1, rows));
      const after = m.snapshot().economy;
      assert(!finish(1, rows));
      assert.deepEqual(m.snapshot().economy, after);
      assert.equal(m.snapshot().lastMiniGame.kind, k);
      assert.deepEqual(g.result(), rows);
    });
const { Server } = require('socket.io'),
  { io } = require('socket.io-client');
const { attachBoardSync } = require('../arena-world-sync');
test(
  'websocket loop: ready, seats, reconnect, input, results and settlement for each hall',
  { timeout: 35000 },
  async () => {
    const server = new Server(0);
    try {
      for (const [i, k] of kinds.entries()) {
        let time = 0;
        const n = [2, 4, 8][i % 3],
          match = board(n),
          namespace = '/test-' + k;
        const sync = attachBoardSync(server, {
          match,
          namespace,
          intervalMs: 8,
          festivalEnabled: true,
          festivalOptions: { now: () => time },
          gateNow: () => time,
          miniGameOrder: [k],
          reflexAutoAdvance: true,
          requireMiniReady: true,
          resultHoldMs: 100,
          authorize: (s) => ({ slot: s.handshake.auth.i, id: 'p' + s.handshake.auth.i }),
        });
        const connect = (i) =>
          io('http://127.0.0.1:' + server.httpServer.address().port + namespace, {
            transports: ['websocket'],
            auth: { i },
            forceNew: true,
            reconnection: false,
          });
        const sockets = Array.from({ length: n }, (_, i) => connect(i));
        const wait = (s, pred) =>
          new Promise((resolve, reject) => {
            const tm = setTimeout(() => reject(Error(k + ' ' + String(pred))), 2000);
            function on(st) {
              if (pred(st)) {
                clearTimeout(tm);
                s.off('board:state', on);
                resolve(st);
              }
            }
            s.on('board:state', on);
          });
        try {
          await Promise.all(sockets.map((s) => wait(s, (v) => v.intro?.kind === k)));
          const launch = wait(sockets[0], (v) => v.intro?.launchAt === 3000);
          for (const s of sockets)
            assert((await s.timeout(1000).emitWithAck('board:mini-ready', { round: 1, ready: true })).ok);
          await launch;
          time = 3000;
          const snap = await wait(sockets[0], (v) => v[k]?.phase === 'countdown');
          time = 6100;
          const rounds = await Promise.all(sockets.map((s) => wait(s, (v) => v[k]?.phase === 'play')));
          for (const [idx, v] of rounds.entries()) {
            assert.equal(v.you, idx);
            assert.equal(v[k].id, snap[k].id);
            const data = { id: v[k].id, x: 0.3, z: -0.7, keys: 1, seq: 1 },
              emit = (d) => sockets[idx].timeout(1000).emitWithAck('board:' + k + '-input', d);
            assert(!(await emit({ ...data, score: 999 })).ok);
            assert((await emit(data)).ok);
          }
          sockets[1].disconnect();
          await wait(sockets[0], (v) => v[k]?.players[1].online === false);
          sockets[1] = connect(1);
          const resumed = await wait(sockets[1], (v) => v[k]?.players[1].online);
          assert.equal(resumed[k].id, snap[k].id);
          time = 110000;
          const results = await Promise.all(sockets.map((s) => wait(s, (v) => v[k]?.phase === 'results')));
          for (const v of results) {
            assert.deepEqual(v[k].ranking, results[0][k].ranking);
            assert.equal(v[k].awards.length, n);
          }
          time += 150;
          const settled = await wait(sockets[0], (v) => v.round === 2);
          assert.equal(settled.lastMiniGame.kind, k);
          assert.equal(settled[k], null);
        } finally {
          sockets.forEach((s) => s.disconnect());
          sync.close();
        }
      }
    } finally {
      await server.close();
    }
  },
);
test('destruction state survives compact wire snapshots and reconnects', () => {
  const { pack, unpack } = require('../public/party-lab/festival');
  let time = 0;
  const g = create('rubble', { slots: [0, 1, 2, 3, 4, 5, 6, 7], now: () => time });
  for (time of [0, 12200, 13500, 23000]) {
    g.tick();
    const state = g.snapshot(),
      wire = pack(state);
    const tiles = (r) =>
      r.objects.filter((o) => o.type === 'tile').map((o) => [o.x, o.z, o.level, o.breakAt]);
    assert.deepEqual(tiles(unpack(wire)), tiles(state));
    assert(JSON.stringify(wire).length < JSON.stringify(state).length * 0.6);
  }
});
test('fuse changes hands, suppresses immediate return and hides its last seconds', () => {
  let t = 3000,
    seq = 0;
  const g = create('fuse', { id: 'f', slots: [2, 7], random: () => 0.1, now: () => t - 3000 });
  const run = () => {
    g.tick();
    return g.snapshot().players;
  };
  t = 6000;
  assert(run()[0].bomb);
  let change;
  for (; t < 8500; t += 50) {
    const [p, q] = run();
    if (q.bomb) {
      change = t;
      break;
    }
    for (const [slot, z] of [
      [2, -1],
      [7, 1],
    ])
      g.input(slot, { id: 'f', seq: ++seq, x: 0, z, keys: 0 });
  }
  assert(change);
  t += 450;
  assert(run()[1].bomb);
  t = 6000 + 18000;
  assert(run().some((p) => p.bomb === -1));
  assert(!JSON.stringify(g.snapshot().players).includes('fuse'));
});
test('swap redirects movement, then restores owners for final sprint', () => {
  let t = 0,
    seq = 0;
  const g = create('swap', { slots: [0, 1], id: 's', now: () => t });
  for (t = 3000; t <= 83500; t += 100) {
    g.tick();
    const r = g.snapshot();
    if (t === 9700)
      assert.deepEqual(
        r.players.map((p) => p.driver),
        [1, 0],
      );
    if (t >= 83000)
      assert.deepEqual(
        r.players.map((p) => p.driver),
        [0, 1],
      );
    for (const slot of [0, 1]) g.input(slot, { id: 's', seq: ++seq, x: slot ? -0.1 : 0.1, z: 0, keys: 0 });
  }
});
