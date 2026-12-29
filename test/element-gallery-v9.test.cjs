const { test } = require("node:test"),
  assert = require("node:assert/strict");
const ready = Promise.all(
  [
    "gallery",
    "gallery-art",
    "world",
    "story",
    "tide",
    "online",
    "guidance",
    "dock",
  ]
    .map((n) => import("../public/element/v5/" + n + ".mjs"))
    .concat(import("./tide-pilot.mjs")),
).then((m) => Object.assign({}, ...m));
async function run(role = 0) {
  const api = await ready;
  const s = api.story(api.world(), 4 + role),
    a = s.tale,
    d = a.dock;
  const step = (keys) =>
    api.tick(s, keys || [api.pilot(s, 0), api.pilot(s, 1)]);
  function until(phase, count = 3600) {
    for (let j = 0; j < count; j++) {
      if (d.gallery?.phase === phase) return d.gallery;
      step();
    }
    assert.fail("Did not reach " + phase + " from " + d.gallery?.phase);
  }
  return { ...api, s, a, d, step, until };
}
for (const role of [0, 1])
  test("Climb, match, swap and escape with fire seat " + role, async () => {
    const { s, a, d, step, until, guide, dockHint, galleries, terrain } =
      await run(role);
    const g = until("stairs");
    const seen = new Set(),
      check = (...args) => assert.ok(args.flat().every(Number.isFinite));
    for (let j = 0; j < 2600 && g.phase !== "clear"; j++) {
      seen.add(g.phase);
      if (j % 6 === 0) {
        galleries(g, s.players, s.t / 60, {
          put: (id, ...v) => check(...v),
          rod: check,
          paintRing: check,
          low: !!role,
        });
        for (const p of s.players) {
          assert.ok(guide(a, s.players, p.seat).name);
          assert.ok(dockHint(a, p, s.players[1 - p.seat], "F")[1]);
        }
        assert.deepEqual(s.solids, terrain(a));
      }
      assert.equal(d.haul, 0);
      step();
    }
    assert.deepEqual(
      [...seen],
      [
        "stairs",
        "wash",
        "match",
        "dry",
        "cross",
        "optics",
        "raise",
        "crack",
        "jump",
        "drop",
        "tension",
        "swing",
        "air",
      ],
    );
    assert.equal(g.phase, "clear");
    assert.equal(d.relay.round, 3);
    assert.ok(d.lit);
    assert.equal(g.misses, 0);
  });
test("Wrong lens stays closed, washing and drying cannot overlap", async () => {
  const { until, step, s } = await run();
  const g = until("match");
  step([{}, { press: true }]);
  assert.equal(g.errors, 1);
  assert.equal(g.phase, "match");
  until("dry");
  for (let j = 0; j < 90; j++) step([{ use: true }, { use: true }]);
  assert.equal(g.dry, 0);
  assert.ok(!s.solids.some((b) => b.id === "towerWalk"));
  until("cross");
  assert.ok(s.solids.some((b) => b.id === "towerWalk"));
});
test("The net catches a broken deck without losing the completed relay", async () => {
  const { until, step, d } = await run(1);
  const g = until("crack");
  for (let j = 0; j < 210; j++) step([{}, {}]);
  assert.equal(g.phase, "catchNet");
  assert.equal(g.cracks, 1);
  until("clear");
  assert.equal(d.relay.round, 3);
  assert.ok(d.lit);
});
test("Misses restart at the rope, not at optics", async () => {
  const { until, step, d } = await run();
  const g = until("swing");
  step([{}, {}]);
  step([{ press: true }, {}]);
  assert.equal(g.phase, "air");
  until("net");
  assert.equal(g.misses, 1);
  until("swing");
  for (let j = 0; j < 137; j++) step([{}, {}]);
  assert.equal(g.misses, 2);
  assert.equal(d.haul, 0);
  until("clear");
});
test("Swing preserves radius and resumes from serialized server state", async () => {
  const {
    until,
    s,
    a,
    world,
    reconcile,
    step,
    pivot,
    anchorY,
    radius,
    canRelease,
  } = await run(1);
  const g = until("swing");
  for (let j = 0; j < 25; j++) step([{}, {}]);
  const copy = world();
  reconcile(
    copy,
    structuredClone({ t: s.t, tale: a, players: s.players, z: 0, extra: [] }),
    0,
    0.05,
  );
  const p = copy.players[1];
  assert.equal(copy.tale.dock.gallery.phase, "swing");
  assert.ok(
    Math.abs(Math.hypot(p.x - pivot, p.y + 1.33 - anchorY) - radius) < 1e-6,
  );
  assert.equal(canRelease(p.ride), false);
  assert.equal(g.phase, "swing");
});
test("Brake assist extends the safe arc without changing the rope length", async () => {
  async function duration(assist) {
    const { until, s, step, canRelease } = await run();
    const g = until("swing");
    let ticks = 0;
    while (g.phase === "swing") {
      if (canRelease(s.players[0].ride)) ticks++;
      step([{}, { use: assist }]);
    }
    return ticks;
  }
  assert.ok((await duration(true)) > (await duration(false)));
});
test("A fall from the upper walk leaves both lenses locked and offers a way back", async () => {
  const { s, until, step } = await run();
  const g = until("cross");
  Object.assign(s.players[1], {
    x: 12,
    y: -4,
    z: -8,
    vy: -8,
    floor: null,
    ride: null,
  });
  step([{}, {}]);
  assert.equal(g.phase, "cross");
  assert.equal(g.dry, 65);
  until("optics", 900);
});
test("Outside stair keeps its footing through every rotation step", async () => {
  const { s, until, step, top } = await run();
  const g = until("stairs");
  Object.assign(s.players[0], {
    x: -9,
    y: 3.12,
    z: -7,
    vx: 0,
    vz: 0,
    floor: "towerDeck-1",
  });
  Object.assign(s.players[1], {
    x: 5,
    y: 0,
    z: -7,
    vx: 0,
    vz: 0,
    floor: "far",
  });
  for (let j = 0; j < 100; j++) {
    step([{ use: true }, {}]);
    const p = s.players[1],
      b = s.solids.find((b) => b.id === "towerRamp1");
    assert.equal(p.floor, b.id);
    assert.ok(Math.abs(p.y - top(b, p.x)) < 1e-6);
  }
  assert.equal(g.phase, "wash");
});
