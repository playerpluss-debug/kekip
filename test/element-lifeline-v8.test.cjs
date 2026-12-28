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
for (const i of [0, 1])
  test("Long cast needs a catch and a shore pull, seat " + i, async () => {
    const { p, q, s, step } = await setup(i);
    q.z = 8;
    step({}, { use: true });
    for (let j = 0; j < 31; j++) step({ use: true }, { use: true });
    assert.equal(p.ride.kind, "float");
    assert.ok(!p.ride.buoy.held);
    step({ press: true, use: true });
    assert.equal(p.ride.buoy.held, true);
    step({}, { use: true });
    assert.equal(p.ride.long, true);
    for (let j = 0; j < 72; j++) step();
    assert.equal(p.floor, "jetty");
    assert.equal(s.tale.falls, 0);
    assert.ok(Math.abs(q.x - p.x) > 1);
  });
test("A moving swimmer must return to the buoy before a catch", async () => {
  const { p, q, step } = await setup();
  q.z = 8;
  step({}, { use: true });
  for (let j = 0; j < 38; j++) step({ x: 1 });
  step({ press: true }, { use: true });
  assert.ok(!p.ride.buoy.held);
  for (let j = 0; j < 18; j++) step({ x: -1 });
  step({ press: true }, { use: true });
  assert.equal(p.ride.long, true);
});
test("Breaking range removes the line and cannot extend a swim repeatedly", async () => {
  const { p, q, step, s } = await setup();
  q.z = 8;
  for (let j = 0; j < 132; j++) step();
  step({}, { use: true });
  const deadline = p.ride.len;
  assert.equal(deadline, 224);
  q.z = 10;
  step();
  assert.ok(!p.ride.buoy);
  q.z = 8;
  step({}, { use: true });
  assert.equal(p.ride.len, deadline);
  for (let j = 0; j < 110; j++) step({}, { use: true });
  assert.equal(s.tale.falls, 1);
  assert.equal(p.floor, "jetty");
});
test("A premature press cannot catch a flying buoy", async () => {
  const { p, q, step } = await setup();
  q.z = 8;
  step({ press: true }, { use: true });
  for (let j = 0; j < 25; j++) step({ press: true }, { use: true });
  assert.equal(p.ride.kind, "float");
  step({ press: true }, { use: true });
  assert.equal(p.ride.kind, "save");
});
