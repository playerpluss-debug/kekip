const test = require("node:test"),
  assert = require("node:assert/strict");
const api = import("../public/element/v5/footing.mjs");
const actor = () => ({
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 5.6,
  floor: "jetty",
  scene: 12,
  deaths: 0,
});
test("Running contacts follow distance at 30 and 60 FPS and alternate", async () => {
  const { footing } = await api;
  for (const rate of [30, 60]) {
    const sample = footing(),
      p = actor(),
      hits = [];
    for (let i = 0; i <= rate; i++) {
      p.z = (i * 5.6) / rate;
      const { contact } = sample(p, 1 / rate);
      if (contact) hits.push(contact);
    }
    assert.deepEqual(hits.slice(0, 4), [-1, 1, -1, 1]);
  }
});
test("Blocked motion, rides and position corrections leave no footprints", async () => {
  const { footing } = await api,
    sample = footing(),
    p = actor();
  for (let i = 0; i < 90; i++) {
    if (i === 60) p.z = 10;
    if (i > 60) {
      p.ride = true;
      p.z += 0.1;
    }
    assert.equal(sample(p, 1 / 60).contact, 0);
  }
});
test("One takeoff and one touchdown per jump, no landing on respawn", async () => {
  const { footing } = await api,
    sample = footing(),
    p = actor(),
    read = () => sample(p, 1 / 60);
  read();
  p.floor = null;
  p.vy = 8;
  assert.equal(read().launch, true);
  assert.equal(read().launch, false);
  p.floor = "jetty";
  p.land = 9;
  assert.equal(read().landing, true);
  assert.equal(read().landing, false);
  p.floor = null;
  read();
  p.floor = "jetty";
  p.deaths++;
  assert.equal(read().landing, false);
});
test("Air shadow stops at the pier edge and follows the assembled bridge", async () => {
  const { below } = await api,
    p = { ...actor(), floor: null, y: 1 };
  const b = { x: 0, y: 0, z: 1, w: 4, d: 6 };
  assert.equal(below(p, []), undefined);
  assert.equal(below(p, [b]), b);
  p.x = 2.1;
  assert.equal(below(p, [b]), undefined);
});
