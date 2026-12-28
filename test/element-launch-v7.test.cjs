const test = require("node:test"),
  assert = require("node:assert/strict");
const ready = Promise.all(
  ["story", "world", "dock", "launch"].map(
    (name) => import("../public/element/v5/" + name + ".mjs"),
  ),
).then((all) => Object.assign({}, ...all));
async function run(role, help = true, brace = true, steer = true) {
  const { world, tick, story } = await ready,
    { pilot } = await import("./tide-pilot.mjs");
  const s = story(world(), 4 + role);
  for (let j = 0; j < 370; j++) {
    const K = [pilot(s, 0), pilot(s, 1)];
    const water = s.players[1 - role];
    if (water.ride?.kind === "throw") {
      if (!help) K[role].use = false;
      if (!steer) K[1 - role].x = 0;
      if (!brace) K[1 - role].press = false;
    }
    tick(s, K);
    if (s.tale.dock.touchdown) break;
  }
  assert.ok(s.tale.dock.touchdown);
  return s;
}
for (const role of [0, 1])
  test(
    "Both roles can link, collect the pennant and brace " + role,
    async () => {
      const s = await run(role);
      const d = s.tale.dock;
      assert.equal(d.combo, true);
      assert.equal(d.pennant, true);
      assert.equal(d.buffer, 90);
      assert.equal(s.players[1 - role].ride, null);
    },
  );
test("Missing either input or the mark still lands, with no pressure bonus", async () => {
  for (const opts of [
    [false, true, true],
    [true, false, true],
    [true, true, false],
  ]) {
    const s = await run(0, ...opts),
      d = s.tale.dock;
    assert.equal(d.combo, false);
    assert.equal(d.buffer, 0);
    assert.ok(Math.abs(d.landing) <= 5);
    assert.equal(s.players[1].z, -5);
  }
});
test("Heat alone cannot open a pin and the bonus lasts exactly 90 steps", async () => {
  const { dockTick, stations } = await ready,
    s = await run(0),
    a = s.tale,
    d = a.dock;
  s.players.forEach((p, i) => {
    [p.x, p.z] = stations[i];
    p.floor = i ? "far" : "jetty";
  });
  const keys = [{ use: true }, {}];
  d.pressure = 35;
  for (let t = 0; t < 90; t++) dockTick(a, s.players, keys);
  assert.equal(d.pressure, 35);
  assert.equal(d.buffer, 0);
  assert.equal(d.pins, 0);
  dockTick(a, s.players, keys);
  assert.ok(d.pressure > 35);
  keys[1].press = true;
  dockTick(a, s.players, keys);
  assert.equal(d.pins, 1);
});
test("The hoop checks the swept path, including height", async () => {
  const { crossesHoop } = await ready;
  const r = { age: 40, len: 82, from: [1.85, 1, 4.66], x: 1.85 };
  assert.ok(crossesHoop({ x: 1.85, y: 5.1, z: 0.08 }, r));
  assert.ok(
    !crossesHoop({ x: 1.85, y: 0, z: 0.08 }, { ...r, from: [1.85, -9, 4.66] }),
  );
});
