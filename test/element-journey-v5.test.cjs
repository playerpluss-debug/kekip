const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let journal, world, story, tick, pilot, gardenPilot;
before(async () => {
  ({ journal } = await import("../public/element/v5/journey.mjs"));
  ({ world, tick } = await import("../public/element/v5/world.mjs"));
  ({ story } = await import("../public/element/v5/story.mjs"));
  ({ pilot } = await import("./iskele-pilot.mjs"));
  ({ gardenPilot } = await import("./garden-pilot.mjs"));
});
test("account, world and room bookmarks are isolated and cannot regress", () => {
  const m = new Map([["v4", "keep"]]),
    store = () => ({
      getItem: (k) => m.get(k),
      setItem: (k, v) => m.set(k, v),
    });
  const a = journal("a", false, store),
    b = journal("b", false, store),
    room = journal("a", true, store);
  const v = { chapter: 4, step: 12, fire: 1 };
  assert.ok(a.save(v));
  a.save({ ...v, step: 2 });
  assert.deepEqual(a.read(0), v);
  assert.equal(b.read(0), null);
  assert.equal(a.read(8), null);
  assert.equal(room.read(0), null);
  room.save(v);
  assert.equal(room.read(0).step, 0);
  assert.equal(m.get("v4"), "keep");
});
test("corrupt or denied storage is nonfatal", () => {
  for (const get of [
    () => {
      throw Error();
    },
    () => ({
      getItem: () => "{",
      setItem() {
        throw Error();
      },
    }),
  ]) {
    const a = journal("user", false, get);
    assert.equal(a.read(0), null);
    assert.equal(a.save({ chapter: 0, step: 0, fire: 1 }), false);
  }
});
for (const fire of [0, 1])
  test("every checkpoint has a playable exit, fire " + fire, () => {
    for (const [chapter, count] of [
      1, 6, 5, 10, 20, 8, 1, 0, 6, 8, 5,
    ].entries()) {
      for (let step = 0; step < count; step++) {
        const s = story(world(), fire + (chapter >= 8 ? 2 : 0), {
          chapter,
          step,
        });
        assert.equal(s.tale.chapter, chapter);
        assert.equal(s.tale.step, step);
        assert.ok(s.players.every((p) => p.floor));
        const input = chapter >= 8 ? gardenPilot : pilot;
        while (s.t < 3000 && s.tale.chapter === chapter && s.tale.step === step)
          tick(s, [input(s, 0), input(s, 1)]);
        assert.ok(s.t < 3000, JSON.stringify([chapter, step, s.players]));
        if (s.tale.chapter === 11) assert.ok(Number.isFinite(s.tale.total));
      }
    }
  });
