const test = require("node:test"),
  assert = require("node:assert/strict");
const E = require("../public/element/engine"),
  G = require("../public/element/guardians"),
  P = require("./forest-pilot.cjs");
const arena = () => E.start(1, 1, 4);
test("Locked shore rejects shots, a warned root breaks only its plate and never hits twice", () => {
  const s = arena(),
    b = s.b;
  for (let j = 0; j < 112; j++) E.tick(s, [144 | (128 << 8), 144]);
  assert.equal(s.n[0].value, 0);
  assert.equal(s.n[1].value, 0);
  assert.equal(b.mode, "wind");
  assert.equal(b.action, "root");
  b.tx = -9;
  s.p[0].x = -9;
  s.p[1].x = -7.75;
  while (b.warn) {
    assert.equal(s.p[0].down, 0);
    E.tick(s, [0, 0]);
  }
  assert.equal(b.armor, 2);
  assert.ok(s.p[0].down);
  assert.equal(s.p[1].down, 0);
  assert.equal(E.terrain(s).at(-1)[2], 1.58);
  s.p[0].down = 0;
  E.tick(s, [0, 0]);
  assert.equal(s.p[0].down, 0);
});
test("Attack bounds match the shared hazard surfaces and expire", () => {
  for (const action of Object.keys(G.attacks)) {
    const s = arena(),
      b = s.b;
    b.action = action;
    G.enter(b, "wind", 1);
    const a = G.attacks[action];
    s.p[0].x = 0;
    s.p[1].x = a.radius + 0.2;
    let hits = 0;
    G.pattern(
      s,
      () => {},
      () => hits++,
    );
    assert.equal(hits, 1);
    assert.ok(G.zones(b).length);
    for (let j = 0; j < a.active; j++)
      G.pattern(
        s,
        () => {},
        () => {},
      );
    assert.equal(b.mode, "recover");
    assert.deepEqual(G.zones(b), []);
  }
});
test("Recovery restores each checkpoint and removes stale projectiles and lifts", () => {
  for (let phase = 0; phase < 3; phase++) {
    const s = arena();
    s.b = G.create(phase);
    s.motion[1] = 1;
    s.pressure = 1;
    s.shots = [{}];
    for (const p of s.p) p.down = 30;
    E.tick(s, [0, 0]);
    assert.equal(s.b.phase, phase);
    assert.equal(s.b.hp, 3 - phase);
    assert.ok(s.p.every((p) => !p.down && p.inv));
    assert.equal(s.pressure, 0);
    assert.equal(s.shots.length, 0);
    assert.equal(s.motion[1], 0);
    let keys;
    for (let j = 0; j < 6000 && !s.won; j++) {
      if (j % 3 === 0) keys = s.p.map((_, i) => P(s, i));
      E.tick(s, keys);
    }
    assert.ok(s.won, "phase " + phase);
  }
});
test("No solo finish or passive grip, opposite sockets and true shared lift required", () => {
  for (const i of [0, 1]) {
    const s = arena();
    s.b = G.create(2);
    s.n[6].done = true;
    s.b.carried = 3;
    s.b.chord = [120, 120];
    for (let j = 0; j < 300; j++) E.tick(s, i ? [8, 0] : [0, 8]);
    assert.equal(s.b.hp, 1);
    assert.equal(s.b.bond, 0);
  }
  const s = arena();
  s.b = G.create(1);
  s.b.relay = 1;
  s.p.forEach((p, i) => Object.assign(p, { on: 3, y: 4, x: i ? 1.55 : -1.55 }));
  for (let j = 0; j < 55; j++) E.tick(s, [0, 0]);
  assert.equal(s.b.bond, 0);
});
test("Five independent trial reducers reject incomplete solutions", () => {
  const sequences = {
    forge: [{ fire: true }, { strike: true }, { water: true }],
    frost: [
      { record: 1 },
      { record: 2 },
      { record: 3 },
      ...[3, 2, 1].map((echo) => ({ thaw: true, echo })),
    ],
    sand: [{ glass: 3 }, { tide: 3 }, { eclipse: true }],
    sky: Array.from({ length: 6 }, (_, beacon) => ({
      beacon,
      flare: true,
      mist: true,
    })),
    heart: [
      ...Array.from({ length: 6 }, (_, voice) => ({
        voice,
        seal: true,
        release: true,
      })),
      { answer: true },
    ],
  };
  for (const [k, seq] of Object.entries(sequences)) {
    const state = {};
    seq.forEach((e, i) =>
      assert.equal(G.trials[k](state, e), i === seq.length - 1),
    );
  }
});
test(
  "Socket.IO duet pauses mid-warning, resumes with the same target and saves only after dawn",
  { timeout: 105000 },
  async (t) => {
    // Load the real room transport with only the arena spawn substituted in this test process.
    const original = E.start;
    E.start = arena;
    const attach = require("../element-live");
    E.start = original;
    const server = require("node:http").createServer(),
      io = new (require("socket.io").Server)(server);
    let saves = 0;
    const stop = attach(io, {
      socketAccount: async (c) => ({
        id: c.handshake.auth.id,
        username: "test",
      }),
      database: async () => ({
        query: async (sql) => {
          if (sql.startsWith("INSERT INTO kekip_temple")) saves++;
          return { rows: [] };
        },
      }),
    });
    const sockets = [];
    t.after(() => {
      stop();
      sockets.forEach((c) => c.close());
      io.close();
    });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const wait = async (fn) => {
      for (let i = 0; i < 4200; i++) {
        if (fn()) return;
        await new Promise((r) => setTimeout(r, 18));
      }
      assert.fail(fn.toString());
    };
    function join(id, room) {
      const c = require("socket.io-client").io(
        "http://127.0.0.1:" + server.address().port + "/element",
        { forceNew: true, auth: { id } },
      );
      sockets.push(c);
      c.on("state", (s) => (c.game = s));
      c.on("lobby", (r) => (c.room = r));
      c.emit("join", room, "gece", 0);
      return c;
    }
    const a = join("A");
    await wait(() => a.room);
    let b = join("B", a.room.code);
    await wait(() => b.room);
    for (const c of [a, b]) c.emit("control", "ready");
    await wait(() => a.room.running);
    for (const c of [a, b]) c.emit("control", "loaded");
    await wait(() => a.game && b.game);
    assert.equal(a.game.story.cut, "vigil");
    a.emit("control", "skip", "vigil");
    await wait(() => b.game.story.votes === 1);
    b.emit("control", "skip", "vigil");
    const play = setInterval(() => {
      if (a.game.story.cut) return;
      for (const c of [a, b])
        if (c.connected && c.room)
          c.emit("control", "input", P(a.game, c.room.seat));
    }, 26);
    t.after(() => clearInterval(play));
    await wait(() => a.game.b.warn);
    b.close();
    await wait(() => !a.room.players[1].online);
    const held = a.game;
    await new Promise((r) => setTimeout(r, 165));
    assert.equal(held.t, a.game.t);
    b = join("B", a.room.code);
    await wait(() => b.room);
    b.emit("control", "loaded");
    await wait(() => b.game);
    assert.equal(b.game.b.tx, held.b.tx);
    assert.equal(b.game.b.serial, held.b.serial);
    await wait(
      () => a.game.story.cut === "dawn" && b.game.story.cut === "dawn",
    );
    assert.equal(saves, 0);
    assert.deepEqual(a.game.b, b.game.b);
    assert.equal(a.game.b.hp, 0);
    for (const c of [a, b]) c.emit("control", "skip", "dawn");
    await wait(() => a.game.won && b.game.won && a.room.saved);
    assert.equal(saves, 1);
  },
);

test("Core requires both rescued notes and opposite elements within the chord window", () => {
  const s = arena();
  s.b = G.create(2);
  s.n[6].done = true;
  const pulse = (i) => G.heart(s, { x: 0, y: 3, i }, () => {});
  assert.equal(pulse(0), false);
  s.b.carried = 3;
  assert.ok(pulse(1));
  // Dodge the centre slam so the test measures expiry without a checkpoint reset.
  s.p[0].x = -5;
  s.p[1].x = 5;
  for (let i = 0; i < 242; i++) E.tick(s, [0, 0]);
  assert.equal(s.b.carried, 3);
  assert.equal(s.b.chord[1], 0);
  pulse(0);
  E.tick(s, [0, 0]);
  assert.notEqual(s.b.mode, "weak");
  pulse(1);
  E.tick(s, [0, 0]);
  assert.equal(s.b.mode, "weak");
});
