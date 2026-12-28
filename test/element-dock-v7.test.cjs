const test = require("node:test"),
  assert = require("node:assert/strict");
const ready = Promise.all(
  ["world", "story", "tide", "dock"].map(
    (n) => import("../public/element/v5/" + n + ".mjs"),
  ),
).then((parts) => Object.assign({}, ...parts));
async function init(role = 0) {
  const { story, world, stations } = await ready;
  const s = story(world(), 4 + role);
  s.tale.age = 110;
  s.players.forEach((p, i) => {
    [p.x, p.z] = stations[i];
    p.floor = i ? "far" : "jetty";
  });
  return s;
}
for (const role of [0, 1])
  test("Two distinct pressure bands with fire " + role, async () => {
    const { tideTick } = await ready,
      s = await init(role),
      d = s.tale.dock;
    const K = [{}, {}];
    K[role].use = true;
    for (const pin of [1, 2]) {
      while (d.vent) tideTick(s, K);
      for (let j = 0; j < (pin === 1 ? 80 : 135); j++) tideTick(s, K);
      assert.equal(d.pins, pin - 1);
      K[1 - role].press = true;
      tideTick(s, K);
      K[1 - role].press = false;
      assert.equal(d.pins, pin);
    }
    for (let i = 0; i < 83; i++) tideTick(s, K);
    assert.equal(s.tale.gate, false);
    tideTick(s, K);
    assert.ok(s.solids.some((b) => b.id === "planks"));
  });
test("Early, late and overheated inputs preserve the first pin", async () => {
  const { tideTick } = await ready;
  for (const [pressure, event] of [
    [12, "early"],
    [91, "late"],
    [99.9, "over"],
  ]) {
    const s = await init(),
      d = s.tale.dock;
    Object.assign(d, { pressure, pins: 1 });
    tideTick(s, [{ use: true }, { press: true }]);
    assert.equal(d.event, event);
    assert.equal(d.pins, 1);
    assert.equal(d.pressure, 0);
  }
});
test("A second press is required and both players must occupy separate stations", async () => {
  const { tideTick } = await ready,
    s = await init(),
    d = s.tale.dock;
  d.pressure = 50;
  tideTick(s, [{}, { use: true }]);
  assert.equal(d.pins, 0);
  s.players[0].x = 0;
  tideTick(s, [{}, { press: true }]);
  assert.equal(d.pins, 0);
});
test("All 25 lens states are solvable using the two cranks", async () => {
  const { controls, remaining, dockTick } = await ready;
  for (let i = 0; i < 25; i++) {
    const s = await init(),
      a = s.tale,
      d = a.dock;
    a.gate = true;
    d.angles = [i % 5, Math.floor(i / 5)];
    s.players.forEach((p, k) => {
      [p.x, p.z] = controls[k];
      p.floor = "far";
    });
    for (let t = 0; t < 110 && !d.relay; t++)
      dockTick(
        a,
        s.players,
        remaining(d).map((n) => ({ press: n > 0 })),
      );
    assert.ok(d.relay);
    assert.equal(d.lit, false);
  }
});
test("One player cannot ignite the beacon or skip the lens puzzle", async () => {
  const { tideTick, controls } = await ready,
    s = await init(),
    a = s.tale;
  a.gate = true;
  a.dock.angles = [3, 2];
  [s.players[0].x, s.players[0].z] = controls[0];
  tideTick(s, [{}, {}]);
  assert.equal(a.dock.lit, false);
  for (const p of s.players) {
    p.floor = "far";
    p.z = -14;
  }
  tideTick(s, [{}, {}]);
  assert.ok(!a.skiff);
});
test("Two players stranded on the far shore can return before the bridge", async () => {
  const { tick } = await ready,
    s = await init();
  for (const p of s.players) {
    p.x = 0;
    p.z = -5;
    p.floor = "far";
  }
  tick(s, [{ press: true }, {}]);
  for (let j = 0; j < 55; j++) tick(s, [{}, {}]);
  assert.equal(s.players[0].floor, "jetty");
  assert.equal(s.players[1].floor, "far");
});
test("Moorings require two grounded players and lose tension on release", async () => {
  const { haul, cleats, boatZ } = await ready,
    s = await init(),
    d = s.tale.dock;
  const hold = { use: true };
  for (const p of s.players) {
    p.floor = "far";
    [p.x, p.z] = cleats[p.seat];
  }
  for (let j = 0; j < 90; j++) haul(d, s.players, [hold, {}]);
  assert.equal(boatZ(d), -25);
  for (let j = 0; j < 40; j++) haul(d, s.players, [hold, hold]);
  s.players[0].floor = null;
  haul(d, s.players, [hold, hold]);
  assert.equal(d.haul, 39.5);
  s.players[0].floor = "far";
  for (let j = 0; j < 33; j++) haul(d, s.players, [hold, hold]);
  assert.equal(boatZ(d), -19);
});
test("Boarding uses two arcs, preserves pennant, and clears the rides", async () => {
  const { tick, cleats } = await ready,
    s = await init(),
    d = s.tale.dock;
  Object.assign(d, { lit: true, pennant: true, haul: 71 });
  s.tale.gate = true;
  for (const p of s.players) {
    p.floor = "far";
    [p.x, p.z] = cleats[p.seat];
  }
  tick(s, [{ use: true }, { use: true }]);
  for (let i = 0; i < 23; i++) tick(s);
  assert.ok(s.players.every((p) => p.ride?.kind === "board" && p.y > 1.8));
  for (let i = 0; i < 25; i++) tick(s);
  assert.ok(s.tale.skiff);
  assert.ok(s.players.every((p) => p.floor === "skiff" && !p.ride));
  assert.equal(d.pennant, true);
});
test("Optional pennant requires air steering and never blocks landing", async () => {
  const { tick, story, world } = await ready,
    { pilot } = await import("./tide-pilot.mjs");
  for (const steer of [false, true]) {
    const s = story(world(), 4);
    for (let j = 0; j < 320; j++) {
      const keys = [pilot(s, 0), pilot(s, 1)];
      if (!steer && s.players[1].ride?.kind === "throw") keys[1].x = 0;
      tick(s, keys);
    }
    assert.equal(s.tale.dock.pennant, steer);
    assert.equal(s.players[1].floor, "far");
  }
});
