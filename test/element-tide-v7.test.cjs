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
    for (let t = 0; t < 5500 && s.tale.chapter !== 17; t++) {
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
    assert.deepEqual([...actions], ["carry", "throw", "climb", "rope"]);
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
