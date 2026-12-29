const test = require("node:test"),
  assert = require("node:assert/strict");
const ready = Promise.all(
  ["world", "story", "tide", "journey"].map(
    (n) => import("../public/element/v5/" + n + ".mjs"),
  ),
).then((parts) => Object.assign({}, ...parts));
async function setup(n) {
  const { world, story } = await ready;
  const s = story(world(), 4, { chapter: n });
  s.tale.age = 95;
  return s;
}
for (const role of [0, 1])
  test("Tide full journey, fire seat " + role, async () => {
    const { world, story, tick } = await ready,
      { pilot } = await import("./tide-pilot.mjs");
    const s = story(world(), 4 + role),
      seen = new Set(),
      actions = new Set(),
      phases = new Set();
    for (let t = 0; t < 12000 && s.tale.chapter !== 17; t++) {
      const a = s.tale;
      seen.add(a.chapter);
      if (a.warning) phases.add(a.warning.type);
      for (const p of s.players) if (p.ride) actions.add(p.ride.kind);
      tick(s, [pilot(s, 0), pilot(s, 1)]);
    }
    assert.equal(s.tale.chapter, 17);
    assert.equal(s.tale.fire, role);
    assert.deepEqual([...seen], [12, 13, 14, 15, 16]);
    assert.deepEqual([...phases], [0, 1, 2]);
    assert.deepEqual(
      [...actions],
      ["carry", "throw", "descent", "gallery", "board", "climb", "rope"],
    );
  });
test("Only tide chapters can be requested, no finale", async () => {
  const { selectable } = await ready;
  for (let m = 0; m <= 9; m++)
    for (let n = 12; n <= 18; n++)
      assert.equal(selectable(m, n), [7, 8].includes(m) && n <= 16);
});
test("Carry needs consent and a separate throw edge", async () => {
  const s = await setup(12),
    { tideTick } = await ready;
  s.tale.dock.winch = { open: true };
  for (const p of s.players) {
    p.z = 5;
    p.x = 0;
  }
  const key = { use: true, press: true };
  tideTick(s, [key, {}]);
  assert.equal(s.tale.carry, -1);
  tideTick(s, [key, key]);
  assert.equal(s.players[1].ride.kind, "carry");
  tideTick(s, [key, key]);
  assert.equal(s.players[1].ride.kind, "throw");
});
test("A partner can rescue a fall but only within reach", async () => {
  const s = await setup(12),
    { tideTick } = await ready,
    p = s.players[1];
  Object.assign(p, { x: 9, y: -1, vy: -1, floor: null });
  tideTick(s, [{ use: true }]);
  assert.equal(p.ride, null);
  p.x = 1;
  tideTick(s, [{ use: true }]);
  assert.equal(p.ride.kind, "save");
});
test("Islet climb awards the cave memory", async () => {
  const s = await setup(13),
    { tick } = await ready,
    p = s.players[0];
  Object.assign(p, { x: -6.5, z: 1, y: -1.25, floor: "pool" });
  for (let j = 0; j < 55; j++) tick(s, [{ use: true }, {}]);
  assert.equal(s.tale.found, 2);
});
test("Wave resets both seats, preserves memories", async () => {
  const s = await setup(14),
    { tick } = await ready;
  Object.assign(s.tale, { clock: 1, wave: 10, found: 3 });
  tick(s, [{}, {}]);
  assert.equal(s.tale.falls, 1);
  assert.equal(s.tale.found, 3);
  assert.equal(s.tale.wave, 25);
});
test("One player cannot push the ram", async () => {
  const s = await setup(15),
    { tideTick } = await ready;
  s.tale.enemies = [];
  for (const p of s.players) p.z = 10;
  tideTick(s, [{ use: true }, {}]);
  assert.equal(s.tale.stone, 9);
  tideTick(s, [{ use: true }, { use: true }]);
  assert.ok(s.tale.stone < 9);
});
test("Final counter needs two airborne players", async () => {
  const { tideTick } = await ready;
  for (const success of [false, true]) {
    const s = await setup(16);
    Object.assign(s.tale, { boss: 2, warning: { time: 1, type: 2 } });
    for (const p of s.players) {
      p.z = -3;
      p.y = success || p.seat ? 1 : 0;
    }
    tideTick(s, [{}, {}]);
    assert.equal(!!s.tale.opening, success);
    assert.equal(s.players[0].hp, success ? 4 : 3);
  }
});
test("Local and online bookmarks are separate from older campaigns", async () => {
  const { journal } = await ready,
    data = new Map(),
    store = () => ({
      getItem: (k) => data.get(k),
      setItem: (k, v) => data.set(k, v),
    });
  const book = journal("a", false, store);
  book.save({ chapter: 15, step: 0, fire: 1 });
  assert.equal(book.read(12).chapter, 15);
  for (const n of [0, 8]) assert.equal(book.read(n), null);
  assert.equal(journal("a", true, store).read(12), null);
});
const passage = import("../public/element/v5/passage.mjs");
test("Channel impact returns to last marker, never back to the pier", async () => {
  const s = await setup(12),
    { board, sail, cuts } = await passage;
  board(s);
  const b = s.tale.skiff;
  Object.assign(b, { index: 4, x: cuts[4], d: 0.01, sail: 1 });
  const k = [{}, { use: true }];
  sail(s, k);
  assert.match(b.reason, /kemere/);
  for (let tick = 0; tick < 54; tick++) sail(s, k);
  assert.deepEqual([b.index, b.x, b.d, b.stun], [4, cuts[3], 27, 0]);
  assert.equal(s.tale.falls, 1);
});
test("Only the designated helm steers, after cut six seats reverse", async () => {
  const { board, sail, channel } = await passage;
  for (const index of [0, 6]) {
    const s = await setup(12);
    board(s);
    const b = s.tale.skiff;
    b.index = index;
    const k = [{ x: -1 }, { x: 1 }];
    sail(s, k);
    assert.equal(channel(b).helm, index / 6);
    assert.equal(Math.sign(b.v), index ? 1 : -1);
  }
});
test("Open water rejects lowered sail and rocks reject wrong lane", async () => {
  const { board, sail } = await passage,
    s = await setup(12);
  for (const [x, sailHeight, error] of [
    [-5, 0, /Akıntı/],
    [6, 1, /Kayalığa/],
  ]) {
    board(s);
    Object.assign(s.tale.skiff, { x, d: 0.01, sail: sailHeight });
    sail(s, [{}, {}]);
    assert.match(s.tale.skiff.reason, error);
  }
});
test("Cave requires both elements and charge decays when released", async () => {
  const { charge, pad } = await passage,
    s = await setup(13),
    a = s.tale,
    P = s.players;
  for (const p of P) [p.x, p.z] = pad(a, p.seat);
  const held = { use: true };
  for (let j = 0; j < 60; j++) charge(a, P, [held, {}]);
  assert.equal(a.fill, 0);
  for (let j = 0; j < 20; j++) charge(a, P, [held, held]);
  charge(a, P, [{}, held]);
  assert.equal(a.fill, 18);
  a.fire = 1;
  for (let j = 0; j < 60; j++) charge(a, P, [held, held]);
  assert.equal(a.lock, 0);
  a.fire = 0;
  for (let j = 0; j < 42; j++) charge(a, P, [held, held]);
  assert.equal(a.lock, 1);
});
test("Shield stops damage and stale strikes do not pierce a new phase", async () => {
  const { tideTick } = await ready,
    { pad } = await passage,
    s = await setup(16),
    a = s.tale;
  Object.assign(a, { boss: 4, shield: 1 });
  const K = [{ use: true }, { use: true }];
  for (const p of s.players) p.z = -2;
  for (let j = 0; j < 100; j++) tideTick(s, K);
  assert.equal(a.boss, 4);
  for (const p of s.players) [p.x, p.z] = pad(a, p.seat);
  for (let j = 0; j < 42; j++) tideTick(s, K);
  assert.equal(a.shield, 0);
  assert.deepEqual(a.hits, [0, 0]);
});
