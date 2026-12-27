const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let world, tick, story, deck, pilot;
before(async () => {
  ({ world, tick } = await import("../public/element/v5/world.mjs"));
  ({ story, deck } = await import("../public/element/v5/story.mjs"));
  ({ gardenPilot: pilot } = await import("./garden-pilot.mjs"));
});
for (const fire of [0, 1])
  test("garden by input, both roles " + fire, () => {
    const s = story(world(), fire + 2),
      visited = new Set();
    while (s.t < 10000 && s.tale.chapter < 11) {
      visited.add(s.tale.chapter);
      tick(s, [pilot(s, 0), pilot(s, 1)]);
      if (s.t % 33 === 0) assert.deepEqual(deck(s.tale), s.solids);
    }
    assert.equal(s.tale.chapter, 11, JSON.stringify([s.tale, s.players]));
    assert.deepEqual([...visited], [8, 9, 10]);
    assert.equal(s.players[0].deaths + s.players[1].deaths, 0);
    const total = s.tale.total;
    tick(s, [{ jump: true }, { swap: true }]);
    assert.equal(total, s.tale.total);
  });
test("support must stand on the right pad, not press an action from spawn", () => {
  const s = story(world(), 2);
  for (let k = 0; k < 180; k++) tick(s, [{ press: true }, { use: true }]);
  assert.equal(s.tale.step, 0);
  assert.equal(s.solids.length, 2);
});
test("photo continues only on two fresh presses", async () => {
  const { pilot: walk } = await import("./iskele-pilot.mjs");
  const s = story(world());
  while (s.t < 42000 && s.tale.chapter !== 7) tick(s, [walk(s, 0), walk(s, 1)]);
  for (let i = 0; i < 130; i++) tick(s, [{ use: true }, { use: true }]);
  tick(s, [{ press: true }, {}]);
  assert.equal(s.tale.chapter, 7);
  tick(s, [{}, { press: true }]);
  assert.equal(s.tale.chapter, 8);
  assert.ok(s.players.every((p) => p.floor === "root"));
});
test("a missed gate retries without taking a checkpoint away", () => {
  const s = story(world(), 2);
  while (s.t < 3000 && s.tale.chapter === 8)
    tick(s, [pilot(s, 0), pilot(s, 1)]);
  for (let k = 0; k < 420; k++) tick(s);
  assert.equal(s.tale.chapter, 9);
  assert.equal(s.tale.step, 0);
  assert.ok(s.tale.miss > 0);
});
test("a distant seed cannot be passed by holding an action", () => {
  const s = story(world(), 2);
  while (s.t < 8000 && s.tale.chapter !== 10)
    tick(s, [pilot(s, 0), pilot(s, 1)]);
  for (let k = 0; k < 90; k++) tick(s, [pilot(s, 0), {}]);
  assert.equal(s.tale.phase, 1);
  assert.equal(s.tale.step, 0);
  tick(s, [{ press: true }, {}]);
  assert.equal(s.tale.step, 0);
});
