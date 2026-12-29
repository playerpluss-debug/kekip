const test = require("node:test"),
  assert = require("node:assert/strict");
const ready = Promise.all(
  ["guidance", "harbor-cues", "world", "story", "passage", "dock"].map(
    (n) => import("../public/element/v5/" + n + ".mjs"),
  ),
).then((parts) => Object.assign({}, ...parts));
for (const seat of [0, 1])
  test(
    "Every phase displays valid per-player guidance and reaches the cave " +
      seat,
    async () => {
      const { world, story, tick, guide, transitions } = await ready,
        { pilot } = await import("./tide-pilot.mjs");
      const s = story(world(), 4 + seat),
        seen = new Set(),
        events = new Set(),
        audio = transitions();
      for (let t = 0; t < 7200 && s.tale.chapter === 12; t++) {
        const a = s.tale;
        for (const i of [0, 1]) {
          const g = guide(a, s.players, i);
          seen.add(g.stage);
          assert.ok(g.value === null || (g.value >= 0 && g.value <= 1));
          if (g.range)
            assert.ok(
              g.range[0] >= 0 && g.range[1] <= 1 && g.range[1] > g.range[0],
            );
          assert.ok(g.name && !g.name.includes("undefined"));
        }
        if (t % 3 === 0) for (const k of audio(a)) events.add(k);
        tick(s, [pilot(s, 0), pilot(s, 1)]);
      }
      assert.equal(s.tale.chapter, 13);
      assert.deepEqual([...seen], [0, 1, 2, 3, 4, 5]);
      for (const event of [
        "heat",
        "cool",
        "grab",
        "haul",
        "wave",
        "lock",
        "open",
      ])
        assert.ok(events.has(event), event);
    },
  );
test("Only repeated collisions slow the approach, cleared gates return to normal", async () => {
  const { world, story, sail, board, cuts } = await ready,
    s = story(world(), 4);
  board(s);
  const b = s.tale.skiff;
  for (let n = 1; n <= 2; n++) {
    b.x = 5;
    b.d = 0.05;
    sail(s, [{}, {}]);
    assert.equal(b.retries, n);
    for (let i = 0; i < 54; i++) sail(s, [{}, {}]);
    sail(s, [{}, {}]);
    assert.equal(b.lastSpeed, n === 1 ? 0.112 : 0.112 * 0.76);
  }
  b.x = cuts[0];
  b.sail = 1;
  b.d = 0.02;
  sail(s, [{}, { use: true }]);
  assert.equal(b.index, 1);
  assert.equal(b.retries, 0);
});
test("Reconciled duplicate snapshots cannot replay splash or rescue audio", async () => {
  const { transitions, dockState } = await ready,
    read = transitions(),
    a = { chapter: 12, age: 5, dock: dockState() };
  read(a);
  a.age += 3;
  a.dock.splash = { at: a.age };
  assert.deepEqual(read(a), ["swim"]);
  assert.deepEqual(read(a), []);
  a.age += 3;
  a.dock.rescueAt = a.age;
  assert.deepEqual(read(a), ["save"]);
  a.age += 90;
  a.dock.splash.at = a.age;
  assert.deepEqual(read(a), []);
});
