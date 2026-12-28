const test = require("node:test"),
  assert = require("node:assert/strict");
async function setup(i = 0) {
  const { world, tick } = await import("../public/element/v5/world.mjs");
  const { story } = await import("../public/element/v5/story.mjs");
  const s = story(world(), 4);
  s.tale.age = 100;
  const p = s.players[i],
    q = s.players[1 - i];
  Object.assign(p, { x: 0, y: -0.6, z: 1, vy: -4, floor: null });
  Object.assign(q, { x: 0, z: 5 });
  function step(key = {}, other = {}) {
    tick(s, i ? [other, key] : [key, other]);
  }
  return { s, p, q, step };
}
for (const seat of [0, 1])
  test("Swim and reel onto separate safe positions " + seat, async () => {
    const { s, p, q, step } = await setup(seat);
    for (let j = 0; j < 25; j++) step({ z: 1 });
    assert.equal(p.ride.kind, "float");
    assert.ok(p.z > 1.9);
    step({}, { use: true });
    assert.equal(p.ride.kind, "save");
    for (let j = 0; j < 52; j++) step();
    assert.equal(p.floor, "jetty");
    assert.ok(Math.abs(p.x - q.x) > 1);
    assert.equal(s.tale.falls, 0);
  });
test("A timeout respawns exactly once and clears the swim", async () => {
  const { s, p, step } = await setup();
  for (let j = 0; j < 170; j++) step();
  assert.equal(p.floor, "jetty");
  assert.ok(!p.ride);
  assert.equal(s.tale.falls, 1);
});
test("Rope has finite reach and swimming cannot pass through the deck", async () => {
  const { p, q, step } = await setup();
  q.z = 8;
  step({}, { use: true });
  assert.equal(p.ride.kind, "float");
  for (let j = 0; j < 100; j++) step({ z: 1 });
  assert.ok(p.z < 4);
  assert.ok(p.z > 3.6);
});
