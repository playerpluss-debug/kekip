const { test } = require("node:test");
const assert = require("node:assert/strict");
async function setup() {
  const { beaconState } = await import("../public/element/v5/beacon.mjs");
  const a = {
    chapter: 12,
    age: 120,
    fire: 0,
    dock: { pins: 0, winch: { heat: 18, water: 0 } },
    carry: -1,
  };
  const P = [0, 1].map((seat) => ({ seat, x: 0, y: 0, z: 10, floor: "jetty" }));
  return { a, P, get: (...args) => beaconState(a, P, ...args) };
}
test("Each camera follows its element even after a swap", async () => {
  const { a, P, get } = await setup();
  P[0].x = -3;
  P[1].x = 3;
  assert.equal(get(0).wrong, true);
  assert.equal(get(0).x, 3);
  assert.equal(get(1).x, -3);
  assert.equal(get(0).charge, 0.5);
  a.fire = 1;
  assert.equal(get(0).charge, 0);
  assert.equal(get(0).action, "F tut");
  assert.equal(get(1).action, "L tut");
  assert.equal(get(1, 1).action, "F tut");
  assert.equal(get(1, 1, true).action, "Etkileşim tut");
});
test("Winch charge respects use and actual radius", async () => {
  const { a, P, get } = await setup();
  P[0].x = 1.75;
  assert.equal(get(0).ready, false);
  P[0].x += 0.01;
  assert.equal(get(0).ready, true);
  Object.assign(a.dock.winch, { heat: 48, active: 1 });
  assert.equal(get(0).charge, 1);
  assert.equal(get(0).action, "Tutmaya devam");
  a.dock.winch.active = 0;
  assert.equal(get(0).action, "F tut");
});
test("No circles under partners or during sailing", async () => {
  const { a, get } = await setup();
  a.dock.winch.open = true;
  assert.equal(get(0), null);
  a.skiff = {};
  assert.equal(get(1), null);
});
