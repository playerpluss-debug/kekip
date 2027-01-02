'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const { create, near, cast } = require('../city-residents');
const { fallback, select, model } = require('../city-resident-chat');
const W = require('../public/party-lab/city-world-1301'),
  C = require('../public/party-lab/city-cafe-layout');
test('outfits and simulation stay on walkable surfaces', () => {
  const a = create();
  assert.equal(new Set(cast.map((n) => n.look3d.items.top)).size, 20);
  const seen = new Set();
  for (let i = 0; i < 4800; i++) {
    a.step(i * 150, [], (8 + i / 200) % 24);
    for (const n of a.all) {
      assert.ok((n.scene === 'city' ? W : C).free(n.x, n.y));
      seen.add(n.activity);
    }
  }
  for (const key of ['bank', 'balık', 'kahve', 'yürüyüş', 'vitrin']) assert.ok(seen.has(key), key);
});
const inputs = [
  'slm',
  'napıyon',
  'kombin güzel',
  'nerden aldın',
  'balık çıktı mı',
  'yanına otursam',
  'ahah yanlış atıyon',
  'canım sıkıldı',
  'beni hatırladın mı',
  'görüşürüz',
  'en sevdiğin hobi',
  'kekipoly oynar mısın',
];
for (const [i, n] of create().all.entries())
  test(n.name + ' named addressing, distance and twelve turns', () => {
    const m = { turns: [], count: 0 },
      p = { x: 17, y: 16, scene: 'city' },
      a = { ...n, ...p },
      b = { ...cast[(i + 1) % 20], ...p };
    for (const text of inputs) {
      assert.equal(select([b, a], p, n.name + ' ' + text, {}, 0), a);
      assert.equal(select([b, { ...a, x: 45 }], p, n.name + ' ' + text, {}, 0), undefined);
      assert.equal(select([b, a], p, text, { target: a.id, until: 500 }, 1), a);
      const answer = fallback(a, m, text);
      assert.ok(answer.length && answer.length < 160);
      m.turns.push({ content: answer });
      m.count++;
      if (text.includes('kombin')) m.topic = 'moda';
    }
    assert.equal(near({ ...a, scene: 'cafe-interior' }, p), false);
  });
test('unavailable inference returns control', async () => {
  const old = process.env.CITY_OLLAMA;
  process.env.CITY_OLLAMA = 'http://127.0.0.1:1';
  try {
    assert.equal(await model(cast[0], { turns: [] }, 'selam'), undefined);
  } finally {
    if (old) process.env.CITY_OLLAMA = old;
    else delete process.env.CITY_OLLAMA;
  }
});
test('two sockets, shared position, private NPC response, reconnect', async (t) => {
  const server = require('http').createServer(),
    io = require('socket.io')(server);
  const instance = require('../city-motion').attachCityMotion(
    io,
    {
      socketAccount: async (s) => ({
        id: s.handshake.auth.name,
        username: s.handshake.auth.name,
        onboarded: true,
      }),
      sessionToken: () => 'token',
    },
    {},
    { publicCity: true, readAppearance: async () => null },
  );
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const sockets = [];
  t.after(() => {
    for (const s of sockets) s.disconnect();
    instance.close();
    io.close();
  });
  const connect = async (name) => {
    const s = require('socket.io-client').io('http://127.0.0.1:' + server.address().port + '/city-motion', {
      auth: { name },
      forceNew: true,
    });
    sockets.push(s);
    const r = await s.timeout(6000).emitWithAck('city:join', { version: 1 });
    assert.ok(r.ok, r.error);
    return s;
  };
  const once = (s, k) =>
    new Promise((res, rej) => {
      const timer = setTimeout(() => rej(Error(k)), 5000);
      s.once(k, (v) => {
        clearTimeout(timer);
        res(v);
      });
    });
  const a = await connect('A'),
    b = await connect('B');
  const [x, y] = await Promise.all([a, b].map((s) => once(s, 'city:residents')));
  const n = x.players.find((v) => near({ ...v, scene: x.scene }, { x: 17, y: 16, scene: 'city' }, 3));
  assert.deepEqual(
    n,
    y.players.find((v) => v.id === n.id),
  );
  let leak = false;
  b.on('city:residentReply', () => (leak = true));
  const reply = once(a, 'city:residentReply');
  assert.ok(await a.emitWithAck('city:resident', { id: n.id, op: 'talk' }));
  assert.ok(
    (await a.emitWithAck('city:chat', { kind: 'message', text: n.name.split(' ')[0] + ' napıyon' })).ok,
  );
  assert.equal((await reply).sender, n.id);
  a.disconnect();
  await new Promise((r) => setTimeout(r, 300));
  const c = await connect('A');
  assert.equal((await once(c, 'city:residents')).players.filter((v) => v.id === n.id).length, 1);
  assert.equal(leak, false);
});
test('120 distinct prompts, bounded fallback and repeated turns', () => {
  const personas = create().all;
  const starters = [
    'selam',
    'slm',
    'napıyon',
    'ne yapıyosun',
    'naber',
    'beni hatırladın mı',
    'kombin güzel',
    'yanına otursam',
    'sıkıldım',
    'balık çıktı mı',
    'kekipoly sever misin',
    'olta yanlış ahah',
    'nerden aldın',
    'en sevdiğin hobi',
    'sen bot musun',
    'merhaba',
    'görüşürüz',
    'nasılsın',
    'canım sıkkın',
    'şaka yaptım',
  ];
  const cases = new Set();
  for (const start of starters)
    for (const end of ['', ' ya', ' bugün', ' burda', ' :)', ' sen de mi']) {
      const q = start + end;
      cases.add(q);
      const n = personas[cases.size % 20],
        m = { turns: [], count: 1, topic: 'moda' };
      const first = fallback(n, m, q);
      assert.ok(first && first.length <= 160);
      m.turns.push({ content: first });
      const second = fallback(n, m, q);
      assert.ok(second && second.length <= 160);
    }
  assert.equal(cases.size, 120);
});
test('concurrent social memory, explicit erase, delayed reply cancellation and walk', async () => {
  const world = create(),
    n = world.all[0];
  Object.assign(n, { x: 17, y: 16, activity: 'meydan', seat: null });
  const entries = new Map(),
    data = new Map(),
    messages = [];
  const rooms = { islandMember: (id) => entries.get(id) };
  const accounts = {
    database: async () => ({
      query: async (sql, args = []) => {
        const key = args.slice(0, 2).join('/');
        if (sql.startsWith('INSERT')) data.set(key, { topic: args[2], visits: args[3] });
        if (sql.startsWith('DELETE') && args.length) data.delete(key);
        return { rows: data.has(key) ? [data.get(key)] : [] };
      },
    }),
  };
  let t = 0;
  const social = require('../city-resident-chat').chat(world, rooms, accounts, () => t);
  function actor(id) {
    const p = { id, x: 17.75, y: 16, scope: 'public', regions: { current: 'city' } };
    entries.set(id, p);
    const s = { id, emit: (event, msg) => messages.push([id, msg.text]) },
      u = { account: id, joined: true };
    return {
      p,
      say: (text) => social.send(s, u, text),
      act: (op) => new Promise((ack) => social.action(s, u, { id: n.id, op }, ack)),
    };
  }
  const a = actor('one'),
    b = actor('two');
  const old = process.env.CITY_OLLAMA;
  delete process.env.CITY_OLLAMA;
  try {
    await Promise.all([a.say('ece kombin güzel'), b.say('ece balık var mı')]);
    await new Promise((r) => setImmediate(r));
    assert.equal(data.get('one/' + n.id).topic, 'moda');
    assert.equal(data.get('two/' + n.id).topic, 'balık');
    t += 2000;
    assert.ok(await a.act('forget'));
    assert.equal(data.size, 1);
    const pending = b.say('ece nerdesin');
    b.p.x = 40;
    await pending;
    assert.equal(messages.length, 2);
    t += 2000;
    assert.ok(await a.act('walk'));
    assert.equal(n.follow, 'one');
    t += 1000;
    assert.ok(await a.act('bye'));
    assert.equal(n.follow, null);
  } finally {
    if (old) process.env.CITY_OLLAMA = old;
  }
});
