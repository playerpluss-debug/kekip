const test = require("node:test"),
  assert = require("node:assert/strict");
const E = require("../public/element/engine"),
  G = require("../public/element/guardians"),
  C = require("../public/element/crossings");
const silent = () => {};
function arena(id, k = 0, m = 1) {
  const s = E.start(id, m, id === 1 ? 4 : 1);
  if (id === 1) s.b = G.create(k);
  else C.init(s, k);
  return s;
}
function tick(s, n = 1, keys = [0, 0]) {
  while (n--) E.tick(s, keys);
}
const fire = (s, i, x, y = 1, air = false) =>
  C.projectile(s, { i, x, y, air }, silent);
function at(s, i, x, y = 0) {
  Object.assign(s.p[i], { x, y, on: 0, grip: true });
}
test("Kök Ana • one exposed shore cannot spend both bonds", () => {
  const s = arena(1);
  s.b.armor = 2;
  s.n[0].done = s.n[1].done = true;
  tick(s);
  assert.equal(s.b.hp, 3);
  s.b.armor = 0;
  tick(s);
  assert.equal(s.b.phase, 1);
  assert.equal(s.b.hp, 2);
});
test("Kök Ana • lingering roots cannot hit either returning player twice", () => {
  const s = arena(1);
  s.b.action = "root";
  s.b.tx = 9;
  G.enter(s.b, "wind", 1);
  let hits = 0;
  for (let j = 0; j < 20; j++) {
    s.p.forEach((p) => (p.x = j === 3 ? 0 : 9));
    G.pattern(s, silent, () => hits++);
  }
  assert.equal(hits, 2);
  assert.equal(s.b.hit, 3);
  assert.equal(s.b.armor, 1);
  assert.ok(E.terrain(s).length > E.layout(s).slabs.length);
});
test("Kök Ana • a single chord and a lone rider cannot resolve the core", () => {
  const s = arena(1, 2);
  s.n[6].done = true;
  s.b.carried = 3;
  G.heart(s, { x: 0, y: 3, i: 0 }, silent);
  tick(s, 2);
  assert.notEqual(s.b.mode, "weak");
  G.heart(s, { x: 0, y: 3, i: 1 }, silent);
  tick(s, 65, [8, 0]);
  assert.equal(s.b.mode, "weak");
  assert.equal(s.b.hp, 1);
  assert.ok(!s.open);
});
test("Dökümcü • quenching between blows cancels the dent and second lock", () => {
  const s = arena(3, 2);
  at(s, 0, 9);
  fire(s, 0, 9);
  for (let j = 0; j < 300 && !s.b.double; j++) tick(s);
  assert.ok(s.b.double);
  fire(s, 1, 9);
  assert.equal(s.b.trial.hot, 0);
  assert.equal(s.b.trial.dent, 0);
  assert.ok(!s.b.double && s.b.notice);
});
test("Dökümcü • a hot but missed mould cannot be quenched into a seal", () => {
  const s = arena(3);
  at(s, 1, 9);
  fire(s, 0, -9);
  tick(s, 218);
  assert.equal(s.b.action, "hammer");
  assert.ok(!s.b.trial.stamp);
  fire(s, 1, -9);
  assert.ok(!s.b.trial.cast);
  assert.equal(s.b.hp, 3);
});
test("Dökümcü • two cracks accept only their own element", () => {
  const s = arena(3, 2);
  s.b.step = 1;
  assert.ok(fire(s, 0, 1.15, 2.3));
  assert.ok(!fire(s, 0, -1.15, 2.3));
  tick(s);
  assert.equal(s.b.hp, 1);
  fire(s, 1, -1.15, 2.3);
  tick(s);
  assert.equal(s.b.hp, 0);
});
test("Ayaz • the three deck records are answered in reverse", () => {
  const s = arena(5, 2),
    order = [...s.b.trial.notes].reverse();
  for (const n of order) {
    const x = 6 * n - 6;
    assert.equal(C.targets(s).find((o) => o.lit).x, x);
    fire(s, 0, x);
    at(s, 1, x);
    C.step(s, silent, silent);
  }
  assert.equal(s.b.hp, 0);
});
test("Ayaz • a false note preserves recordings, retries and the deck clock", () => {
  const s = arena(5, 2);
  s.b.trial.cursor = 2;
  s.b.retries = 2;
  tick(s, 8);
  const old = structuredClone(s.b);
  fire(s, 0, C.targets(s).find((o) => !o.lit).x);
  assert.equal(s.b.trial.cursor, 0);
  assert.deepEqual(s.b.trial.notes, old.trial.notes);
  assert.equal(s.b.age, old.age);
  assert.equal(s.b.retries, 2);
});
test("Ayaz • reverse tide carries a passenger by exactly the floe displacement", () => {
  const s = arena(5, 1);
  tick(s, 20);
  const b = s.b;
  b.action = "wave";
  G.enter(b, "strike", 160);
  const p = s.p[0];
  Object.assign(p, { on: 3, y: 2, x: -7.5 });
  const before = p.x - s.motion[3];
  C.step(s, silent, silent);
  assert.equal(b.drift, 19);
  assert.ok(Math.abs(p.x - s.motion[3] - before) < 1e-8);
});
test("Kum Saati • both bodies can supply the last equal load", () => {
  const s = arena(7, 2);
  Object.assign(s.b.trial, { left: 2, right: 2 });
  at(s, 0, -4);
  C.step(s, silent, silent);
  assert.equal(s.b.step, 0);
  at(s, 1, 4);
  C.step(s, silent, silent);
  assert.equal(s.b.step, 1);
  assert.equal(s.b.glass, 450);
});
test("Kum Saati • early water fails and glass collision expires with its clock", () => {
  const s = arena(7, 1, 0);
  fire(s, 1, 3);
  fire(s, 0, -3);
  tick(s);
  assert.ok(!s.b.glass);
  fire(s, 1, 3);
  tick(s);
  assert.equal(s.b.glass, 450);
  tick(s, 1);
  assert.ok(!E.terrain(s)[3][4]);
  s.b.glass = 1;
  tick(s);
  assert.equal(s.b.glass, 0);
  assert.ok(E.terrain(s)[3][4]);
});
test("Kum Saati • a missed eclipse retains two loads and the final checkpoint", () => {
  const s = arena(7, 2);
  Object.assign(s.b.trial, { left: 3, right: 3 });
  tick(s);
  s.b.wait = 1;
  tick(s);
  assert.equal(s.b.step, 0);
  assert.equal(s.b.phase, 2);
  assert.equal(s.b.trial.left, 2);
  assert.equal(s.b.trial.right, 2);
});
test("Şimşekkuş • repeated lights cannot fill missing bits", () => {
  const t = {};
  for (const beacon of [4, 2, 0, 1, 3, 4, 3, 0, 1])
    assert.ok(!G.trials.sky(t, { beacon, flare: true, mist: true }));
  assert.equal(t.lit, 31);
  assert.ok(G.trials.sky(t, { beacon: 5, flare: true, mist: true }));
});
test("Şimşekkuş • sustained lift remains bounded through successive dives", () => {
  const s = arena(9);
  at(s, 0, -4.3);
  let top = 0;
  for (let j = 0; j < 3600; j++) {
    tick(s, 1, [8, 0]);
    top = Math.max(top, s.p[0].y);
    assert.ok(Math.abs(s.p[0].x) <= 11.65);
  }
  assert.ok(top > 5 && top <= 9);
  assert.equal(s.b.hp, 3);
});
test("Şimşekkuş • a lone airborne shot expires without a hold", () => {
  const s = arena(9);
  const o = C.targets(s)[1];
  fire(s, 1, o.x, o.y, true);
  assert.equal(s.b.timers[1], 150);
  tick(s, 151);
  assert.equal(s.b.trial.lit, 0);
});
test("İlk Kıvılcım • wrong dock cannot lend a print, all six are distinct", () => {
  const s = arena(11);
  fire(s, 0, 8.5);
  tick(s);
  assert.ok(s.b.wrong);
  assert.deepEqual(s.b.trial.prints, []);
  const P = require("./crossing-pilot.cjs");
  let keys;
  for (let j = 0; j < 10000 && s.b.phase < 3; j++) {
    if (j % 3 === 0) keys = [P(s, 0), P(s, 1)];
    tick(s, 1, keys);
  }
  assert.deepEqual(s.b.trial.prints, [0, 1, 2, 3, 4, 5]);
  assert.equal(s.b.phase, 3);
});
test("İlk Kıvılcım • overlong first press clears only the response", () => {
  const s = arena(11, 3);
  tick(s);
  tick(s, 40, [8, 8]);
  assert.equal(s.b.step, 0);
  assert.equal(s.b.trial.prints.length, 6);
  for (const key of [0, 8, 0, 8, 0]) tick(s, 1, [key, key]);
  tick(s, 94, [8, 8]);
  assert.ok(s.b.dead && s.open);
});
test("İlk Kıvılcım • no open exit or saved victory from a single responder", () => {
  const s = arena(11, 3);
  for (let j = 0; j < 360; j++) tick(s, 1, [j % 6 ? 8 : 0, 0]);
  assert.equal(s.b.hp, 1);
  assert.ok(!s.open && !s.won);
  assert.equal(s.b.progress, 0);
});
test("All six • double fall clears active front and keeps the checkpoint", () => {
  for (const id of [1, 3, 5, 7, 9, 11]) {
    const s = arena(id, 1);
    s.b.action = "wave";
    G.enter(s.b, "strike", 80);
    s.p.forEach((p) => (p.down = 40));
    tick(s);
    assert.equal(s.b.phase, 1);
    assert.equal(s.b.retries, 1);
    assert.deepEqual(G.zones(s.b), []);
    assert.ok(s.p.every((p) => p.inv && !p.down));
  }
});
test("All six • capped retry tells, no changes to damage widths", () => {
  for (const id of [1, 3, 5, 7, 9, 11])
    for (let m = 0; m < 3; m++) {
      const a = arena(id, 0, m),
        b = arena(id, 0, m);
      b.b.retries = 12;
      tick(a, id === 1 ? 112 : 125);
      tick(b, id === 1 ? 112 : 125);
      assert.equal(b.b.delay - a.b.delay, [24, 12, 0][m]);
      assert.deepEqual(
        G.zones(a.b, C.book[a.b.action] ? C.book : G.attacks),
        G.zones(b.b, C.book[b.b.action] ? C.book : G.attacks),
      );
    }
});
test("İlk Kıvılcım • a complete rhythm cannot replace a missing water print", () => {
  const s = arena(11, 3);
  s.b.trial.hands[1] &= ~8;
  for (const key of [0, 8, 0, 8, 0]) tick(s, 1, [key, key]);
  tick(s, 100, [8, 8]);
  assert.equal(s.b.step, 2);
  assert.ok(!s.b.dead && !s.won && !s.open);
});
test("Ayaz • a water shot on a false echo clears the reply but keeps the ferry", () => {
  const s = arena(5, 2);
  s.b.trial.cursor = 1;
  const old = [...s.b.trial.notes];
  fire(s, 0, C.targets(s).find((o) => o.lit).x);
  assert.ok(s.b.timers[0]);
  fire(s, 1, C.targets(s).find((o) => o.i === 2).x);
  assert.equal(s.b.trial.cursor, 0);
  assert.deepEqual(s.b.trial.notes, old);
  assert.equal(s.b.timers[0], 0);
});
test("Kök Ana • a shore root intercepts only its own front", () => {
  const s = arena(1);
  const b = s.b;
  Object.assign(b, { action: "wave", attack: 1, shelter: -9, wave: 11 });
  const [a, c] = G.zones(b);
  assert.ok(a.x - a.r > -9);
  assert.equal(c.x, 11);
});
test("İlk Kıvılcım • stale frames, duplicate keys and forged result fields never drive a seat", async (t) => {
  const original = E.start;
  let attach;
  try {
    E.start = () => original(11, 1, 1);
    attach = require("../element-live");
  } finally {
    E.start = original;
  }
  const server = require("node:http").createServer(),
    io = new (require("socket.io").Server)(server);
  let saves = 0;
  const stop = attach(io, {
    socketAccount: async (c) => ({
      id: c.handshake.auth.id,
      username: "fixture",
    }),
    database: async () => ({
      query: async (sql) => {
        if (sql.startsWith("INSERT INTO kekip_temple")) saves++;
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
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  async function wait(fn) {
    for (let j = 0; j < 500; j++) {
      if (fn()) return;
      await new Promise((r) => setTimeout(r, 10));
    }
    assert.fail(String(fn));
  }
  function join(id, code) {
    const c = require("socket.io-client").io(
      "http://127.0.0.1:" + server.address().port + "/element",
      { auth: { id }, forceNew: true },
    );
    clients.push(c);
    c.on("lobby", (v) => (c.room = v));
    c.on("state", (v) => (c.game = v));
    c.emit("join", code, "gece", 1);
    return c;
  }
  const a = join("one");
  await wait(() => a.room);
  const b = join("two", a.room.code);
  await wait(() => b.room);
  assert.equal(a.room.seat, 1);
  assert.equal(b.room.seat, 0);
  for (const c of clients) c.emit("control", "ready");
  await wait(() => a.room.running);
  for (const c of clients) c.emit("control", "loaded");
  await wait(() => a.game && b.game);
  for (const c of clients) c.emit("control", "skip", a.game.story.cut);
  await wait(() => a.game.t >= 45);
  const { t: stamp, id: level, room } = a.game;
  function send(seq, n, tick = stamp) {
    a.emit("control", "input", n, {
      seq,
      tick,
      level,
      room,
      hp: 0,
      won: true,
      phase: 4,
      x: 1e6,
    });
  }
  send(4, 8);
  send(4, 16);
  send(3, 16);
  send(5, 16, 0);
  send(6, 16, stamp + 600);
  send(7, { won: true });
  a.emit("control", "input", 16);
  await wait(() => a.game.t > stamp + 9);
  assert.ok(a.game.p[1].grip && !a.game.p[0].grip);
  assert.equal(a.game.shots.length, 0);
  assert.equal(a.game.b.hp, 4);
  assert.equal(a.game.b.phase, 0);
  assert.ok(!a.game.won && Math.abs(a.game.p[1].x) < 12);
  assert.equal(saves, 0);
  send(8, 0, a.game.t);
  await wait(() => !b.game.p[1].grip);
});
test("All six • either seat alone, the other idle, cannot defeat the guardian", () => {
  for (const id of [1, 3, 5, 7, 9, 11])
    for (const active of [0, 1]) {
      const s = arena(id),
        p = require(id === 1 ? "./forest-pilot.cjs" : "./crossing-pilot.cjs");
      let keys = [0, 0];
      for (let j = 0; j < 1800; j++) {
        if (j % 3 === 0) keys[active] = p(s, active);
        tick(s, 1, keys);
      }
      assert.ok(!s.open && !s.won && !s.b.dead);
      assert.equal(s.b.phase, 0);
    }
});
test("All six • camera sampling cannot change authoritative fronts or duplicate hits", async () => {
  const { sample } = await import("../public/element/sample.mjs");
  for (const id of [1, 3, 5, 7, 9, 11]) {
    const s = arena(id);
    s.p[0].x = -9;
    s.p[1].x = 9;
    tick(s, id === 1 ? 112 : 125);
    const old = structuredClone(s);
    tick(s, 3);
    const data = structuredClone(s);
    for (const ms of [0, 10, 30, 50]) {
      const view = sample(old, s, ms),
        book = id === 1 ? G.attacks : C.book;
      assert.deepEqual(G.zones(view.b, book), G.zones(s.b, book));
      assert.equal(view.b.serial, s.b.serial);
    }
    assert.deepEqual(s, data);
  }
});
test("Kök Ana • repeated fire cannot renew the chord deadline", () => {
  const s = arena(1, 2);
  s.n[6].done = true;
  s.b.carried = 3;
  const q = { x: 0, y: 3, i: 0 };
  G.heart(s, q, silent);
  tick(s, 15);
  G.heart(s, q, silent);
  assert.equal(s.b.chord[0], 225);
  assert.equal(s.b.chord[1], 0);
});
test("All six • expiry and warning cues stay readable in every phase", () => {
  for (const id of [1, 3, 5, 7, 9, 11])
    for (let k = 0; k < (id === 11 ? 4 : 3); k++) {
      const s = arena(id, k);
      const rules = id === 1 ? G : C;
      s.b.notice = 70;
      for (const action of [null, "wave"]) {
        s.b.warn = Number(!!action);
        s.b.action = action;
        for (const str of [rules.hint(s), rules.goal(s)]) {
          assert.ok(str.length > 3);
          assert.doesNotMatch(str, /undefined|NaN/);
        }
      }
    }
});
