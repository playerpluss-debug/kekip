const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../public/element/engine");
const G = require("../public/element/guardians");
const Story = require("../public/element/story");
const pilot = require("./forest-pilot.cjs");

test("Room bookmarks retain earned time, rain and discoveries, never keys or medals", () => {
  for (const id of [0, 1, 3, 5, 7, 9, 11]) {
    const s = E.start(id, 1, id < 2 ? 4 : 1);
    Object.assign(s, {
      t: 777,
      secrets: 1,
      deaths: 2,
      rescues: 3,
      rain: 0.4,
      memory: 1,
    });
    s.p[0].keys = 31;
    const mark = JSON.parse(JSON.stringify(E.checkpoint(s)));
    const copy = Story.start(
      E.resume(id, 1, { ...mark, won: true, stars: 3, roomKey: "fake" }),
    );
    assert.equal(copy.p[0].keys, 0);
    assert.equal(copy.won, false);
    assert.equal(copy.stars, 0);
    assert.equal(copy.since, 777);
    assert.deepEqual(E.checkpoint(copy), mark);
    if (id > 1) assert.equal(copy.story.cut, "arrival" + (id >> 1));
    assert.equal(E.resume(id, 0, mark), null);
    assert.equal(E.resume(id, 1, { ...mark, room: 5 }), null);
    assert.equal(E.resume(id, 1, { ...mark, t: -1 }), null);
  }
});

test("Ordered mirror duet banks a single rescue and a solo beam cannot renew a seal", () => {
  const s = E.start(7, 1),
    left = 144 | (128 << 8);
  for (let j = 0; j < 90; j++) E.tick(s, j < 25 ? [left, 0] : [0, left]);
  assert.equal(s.duet, true);
  // Spend a real duet at a nearby lava lip, then reject a remote fall.
  const pair = E.start(0);
  pair.duet = s.duet;
  pair.p[0].x = 2.8;
  E.tick(pair, [0, 0]);
  Object.assign(pair.p[1], { x: 3.6, y: -0.4, on: -1 });
  E.tick(pair, [0, 0]);
  assert.equal(pair.rescues, 1);
  assert.equal(pair.duet, false);
  assert.ok(pair.p[1].inv && pair.p[1].haul);
  for (let j = 0; j < 40; j++) E.tick(pair, [0, 0]);
  assert.ok(pair.p[1].on >= 0 && pair.p[1].x < 3);
  Object.assign(s.p[0], { x: -1, y: -12, on: -1, vy: -1 });
  E.tick(s, [0, 0]);
  assert.ok(s.p[0].down);
  assert.equal(s.rescues, 0);
  const solo = E.start(11, 1);
  const aim = (p) =>
    144 |
    ((Math.round((Math.atan2(6 - p.y, -9 - p.x) * 128) / Math.PI) & 255) << 8);
  for (let j = 0; j < 130; j++) E.tick(solo, [aim(solo.p[0]), 0]);
  assert.equal(solo.n[0].bits, 1);
  assert.equal(solo.n[0].time, 400 - (solo.t - solo.n[0].first));
  assert.ok(!solo.duet);
});

test("Retry assistance changes only the learning window, with a cap", () => {
  for (const mode of [0, 1, 2]) {
    const timing = (n) => {
      const s = E.start(1, mode, 4);
      Object.assign(s.b, { retries: n, time: 0, delay: 1, attack: 0, warn: 0 });
      G.pattern(
        s,
        () => {},
        () => {},
      );
      assert.ok(s.b.warn);
      return s.b.delay;
    };
    assert.equal(timing(30) - timing(0), [24, 12, 0][mode]);
  }
});

test("24 Hz and 60 Hz views preserve boss cues through dropped and duplicated 20 Hz snapshots", async () => {
  const { sample } = await import("../public/element/sample.mjs");
  for (const id of [1, 3, 5, 7, 9, 11]) {
    const s = Story.start(E.start(id, 1, id === 1 ? 4 : 1));
    let controls,
      current,
      previous,
      nextSlow = 0,
      gaps = 0;
    const drive = id === 1 ? pilot : require("./crossing-pilot.cjs");
    for (let i = 0; i < 18000 && !s.won; i++) {
      if (s.story?.cut) {
        Story.vote(s, 0, s.story.cut);
        Story.vote(s, 1, s.story.cut);
      }
      if (!s.story?.cut && (!controls || i % 3 === 0))
        controls = s.p.map((_, k) => drive(s, k));
      Story.step(s, controls || [0, 0], E.tick);
      if (i % 3 === 0 || s.won) {
        if (i % 33 < 6 && current && !s.won) continue;
        previous = current;
        current = structuredClone(s);
        assert.equal(sample(current, current, 10), current);
        if (previous && current.t - previous.t > 6) {
          assert.equal(sample(previous, current, 0), current);
          gaps++;
        }
      }
      const view = sample(previous, current, ((i % 3) * 1000) / 60);
      assert.equal(view.b.phase, current.b.phase);
      assert.equal(view.b.warn, current.b.warn);
      if (i >= nextSlow || s.won) {
        nextSlow += 60 / 24;
        const slow = sample(previous, current, 42);
        assert.equal(slow.b.hp, view.b.hp);
        assert.equal(slow.story.cut, view.story.cut);
        for (let k = 0; k < 2; k++)
          assert.ok(Math.abs(slow.p[k].x - current.p[k].x) < 2);
      }
    }
    assert.ok(gaps > 0 && s.won);
    assert.equal(current.b.hp, 0);
  }
});
test("Only the server-selected pair can resume. Paused controls and forged progress have no effect", async (t) => {
  const server = require("node:http").createServer();
  const io = new (require("socket.io").Server)(server);
  const accounts = ["host", "friend"];
  const mark = E.checkpoint(E.start(3, 1, 1));
  mark.t = 890;
  let writes = 0;
  const stop = require("../element-live")(io, {
    socketAccount: async (s) => ({
      id: s.handshake.auth.id,
      username: "player",
    }),
    database: async () => ({
      query: async (sql, args) => {
        if (sql.startsWith("SELECT owner"))
          return {
            rows: [0, 1, 2].map((stage) => ({
              owner: "host",
              stars: 2,
              ticks: 400,
              secrets: 0,
              stage: stage === 2 ? 202 : 300 + stage,
            })),
          };
        if (sql.startsWith("SELECT mark")) {
          await new Promise((resolve) => setTimeout(resolve, 35));
          return {
            rows:
              args[0] === JSON.stringify([...accounts].sort())
                ? [{ mark }]
                : [],
          };
        }
        if (sql.startsWith("INSERT")) writes++;
        return { rows: [] };
      },
    }),
  });
  const clients = [];
  t.after(() => {
    stop();
    clients.forEach((c) => c.close());
    io.close();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const sleep = (n) => new Promise((resolve) => setTimeout(resolve, n));
  async function wait(test) {
    for (let i = 0; i < 500; i++) {
      if (test()) return;
      await sleep(10);
    }
    assert.fail(test.toString());
  }
  function join(id, code) {
    const c = require("socket.io-client").io(
      "http://127.0.0.1:" + server.address().port + "/element",
      { auth: { id }, forceNew: true },
    );
    clients.push(c);
    c.on("lobby", (v) => (c.room = v));
    c.on("state", (v) => (c.state = v));
    c.emit("join", code, "gece", 0);
    c.sendKey = (...a) => c.emit("control", ...a);
    return c;
  }
  const a = join("host");
  await wait(() => a.room);
  const b = join("friend", a.room.code);
  await wait(() => b.room && !b.room.syncing);
  a.sendKey("select", 3, 1);
  await wait(() => b.room.checkpoint === 1);
  b.sendKey("restart");
  b.sendKey("select", 11, 2);
  a.sendKey("ready");
  b.sendKey("ready");
  await wait(() => b.room.running);
  for (const c of clients) c.sendKey("loaded");
  await wait(() => a.state && b.state);
  assert.equal(a.state.t, 890);
  assert.equal(b.state.id, 3);
  assert.equal(a.state.story.cut, "arrival1");
  for (const c of clients) c.sendKey("skip", "arrival1");
  await wait(() => a.state.t > 894);
  b.sendKey("pause", 1);
  await wait(() => a.room.paused);
  const held = a.state.t,
    x = a.state.p[0].x;
  a.sendKey("input", 2);
  a.sendKey("win", 3);
  a.sendKey("save");
  a.sendKey("select", 11, 1);
  await sleep(115);
  assert.equal(a.state.t, held);
  b.sendKey("pause", 0);
  await wait(() => a.state.t > held + 6);
  assert.equal(a.state.p[0].x, x);
  assert.equal(writes, 0);
  assert.equal(a.state.id, 3);
  assert.equal(a.state.b.hp, a.state.b.max);
});

test("A held swim jump survives a late ledge grab without forcing a neutral player to climb", () => {
  const s = E.start(0, 0, 1),
    p = s.p[1];
  Object.assign(p, {
    x: -9.76,
    y: -1.13,
    face: -1,
    hang: 1,
    grabAge: 0,
    keys: 5,
  });
  for (let n = 0; n < 30; n++) E.tick(s, [0, 0]);
  assert.equal(p.hang, 1);
  p.keys = 5;
  for (let n = 0; n < 6; n++) E.tick(s, [0, 5]);
  assert.ok(!p.hang && p.climb && p.vy > 0);
  for (let n = 0; n < 36; n++) E.tick(s, [0, 5]);
  assert.ok(p.x < -10 && p.y >= 0);
});
