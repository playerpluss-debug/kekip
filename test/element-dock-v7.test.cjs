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
  s.tale.dock.sluice = { stage: "done" }; // Isolate the downstream boiler tests.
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
      K[role].use = pin === 1;
      K[1 - role].use = pin === 2;
      for (let j = 0; j < (pin === 1 ? 80 : 146); j++) tideTick(s, K);
      assert.equal(d.pins, pin - 1);
      K[pin === 1 ? 1 - role : role].press = true;
      tideTick(s, K);
      K[pin === 1 ? 1 - role : role].press = false;
      assert.equal(d.pins, pin);
    }
    for (let i = 0; i < 83; i++) tideTick(s, K);
    assert.equal(s.tale.gate, false);
    tideTick(s, K);
    assert.ok(s.solids.some((b) => b.id === "planks"));
  });
test("Early, late and overheated inputs cannot open the first pin", async () => {
  const { tideTick } = await ready;
  for (const [pressure, event] of [
    [12, "early"],
    [91, "late"],
    [99.9, "over"],
  ]) {
    const s = await init(),
      d = s.tale.dock;
    Object.assign(d, { pressure, pins: 0 });
    tideTick(s, [{ use: true }, { press: true }]);
    assert.equal(d.event, event);
    assert.equal(d.pins, 0);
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
  const step = (left, right, n = 1) => {
    for (let j = 0; j < n; j++)
      haul(d, s.players, [left ? hold : {}, right ? hold : {}]);
  };
  step(false, true, 90);
  assert.equal(boatZ(d), -25);
  assert.ok(d.sway > 1);
  step(true, true, 70);
  assert.equal(d.haul, 0);
  step(true, false, 40);
  assert.equal(d.haul, 20);
  s.players[0].floor = null;
  step(true, false);
  assert.equal(d.haul, 19.75);
  s.players[0].floor = "far";
  step(true, false, 9);
  assert.equal(d.haul, 24);
  step(false, true, 55);
  assert.equal(d.haul, 24);
  step(false, false, 10);
  step(false, true, 48);
  assert.equal(d.haul, 48);
  step(false, false, 10);
  step(true, false, 40);
  assert.equal(d.haul, 48);
  step(true, true, 48);
  assert.equal(d.sway, 0);
  assert.equal(boatZ(d), -19);
});
test("Boarding uses two arcs, preserves pennant, and clears the rides", async () => {
  const { tick, cleats } = await ready,
    s = await init(),
    d = s.tale.dock;
  Object.assign(d, { lit: true, pennant: true, haul: 71.5 });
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
    for (let j = 0; j < 455; j++) {
      const keys = [pilot(s, 0), pilot(s, 1)];
      if (!steer && s.players[1].ride?.kind === "throw") keys[1].x = 0;
      tick(s, keys);
    }
    assert.equal(s.tale.dock.pennant, steer);
    assert.equal(s.players[1].floor, "far");
  }
});

test("Freezing resets only the second gauge", async () => {
  const { tideTick } = await ready,
    s = await init(),
    d = s.tale.dock;
  Object.assign(d, { pins: 1, pressure: 0.4 });
  tideTick(s, [{}, { use: true }]);
  assert.deepEqual(
    [d.pins, d.event, d.pressure, d.stable],
    [1, "freeze", 100, 0],
  );
});
test("Fire needs a fresh edge after both players sustain the green band", async () => {
  const { tideTick, dwell } = await ready,
    s = await init(),
    d = s.tale.dock;
  Object.assign(d, { pins: 1, pressure: 30 });
  tideTick(s, [{ press: true }, {}]);
  assert.equal(d.event, "settle");
  for (let i = 0; i < dwell; i++) tideTick(s, [{ use: true }, {}]);
  assert.equal(d.pins, 1);
  assert.equal(d.stable, dwell);
  s.players[1].x = 0;
  tideTick(s, [{ press: true }, {}]);
  assert.equal(d.stable, 0);
  assert.equal(d.pins, 1);
});
test("Leaving the band loses stability but not the first pin", async () => {
  const { tideTick } = await ready,
    s = await init(),
    d = s.tale.dock;
  Object.assign(d, { pins: 1, pressure: 47.9, stable: 36 });
  tideTick(s, [{ press: true }, {}]);
  assert.deepEqual([d.pins, d.stable, d.event], [1, 0, "outside"]);
});
test("The reveal cannot consume an unseen stroke", async () => {
  const { tideTick, cleats } = await ready,
    s = await init(),
    a = s.tale,
    d = a.dock;
  a.gate = true;
  d.lit = true;
  d.litAt = a.age;
  for (const p of s.players) {
    p.floor = "far";
    [p.x, p.z] = cleats[p.seat];
  }
  for (let i = 0; i < 81; i++) tideTick(s, [{ use: true }, {}]);
  assert.equal(d.haul, 0);
  tideTick(s, [{ use: true }, {}]);
  assert.equal(d.haul, 0.5);
});
test("An interrupted last pull stops precisely at the pier", async () => {
  const { haul, cleats } = await ready,
    s = await init(),
    d = s.tale.dock;
  for (const p of s.players) {
    p.floor = "far";
    [p.x, p.z] = cleats[p.seat];
  }
  d.haul = 71.75;
  assert.ok(haul(d, s.players, [{ use: true }, { use: true }]));
  assert.equal(d.haul, 72);
});
