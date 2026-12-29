const test = require("node:test"),
  assert = require("node:assert/strict");
const ready = Promise.all(
  ["world", "story", "tide", "dock", "sluice", "online"].map(
    (n) => import("../public/element/v5/" + n + ".mjs"),
  ),
).then((ms) => Object.assign({}, ...ms));
async function fixture(role = 0) {
  const { world, story, stations, tick } = await ready;
  const s = story(world(), 4 + role),
    a = s.tale,
    d = a.dock;
  a.age = 400;
  d.winch = { open: true, heat: 48, water: 48, turn: 30 };
  const move = (points) =>
    s.players.forEach((p, i) =>
      Object.assign(p, {
        x: points[i][0],
        z: points[i][1],
        floor: i ? "far" : "jetty",
        vx: 0,
        vz: 0,
        y: 0,
      }),
    );
  move(stations);
  const run = (n, f = {}, w = {}) => {
    while (n--) tick(s, role ? [w, f] : [f, w]);
  };
  run(1);
  return { s, a, d, g: d.sluice, run, move };
}
const hold = { use: true },
  press = { use: true, press: true };
for (const role of [0, 1])
  for (const wide of [true, false])
    test(
      "Moving piston and bridge, bank " + role + " relief " + wide,
      async () => {
        const { stations, outlets, band, reconcile, world, terrain, tick } =
          await ready;
        const { pilot } = await import("./tide-pilot.mjs");
        const { s, a, d, g, run, move } = await fixture(role);
        d.buffer = 90;
        if (wide) {
          move(outlets);
          run(90, hold, {});
          assert.equal(g.relief, 0);
          run(90, hold, hold);
          move(stations);
        }
        assert.equal(g.wide, wide);
        assert.deepEqual(band(d), wide ? [25, 72] : [32, 60]);
        const phases = new Set();
        let checked = false;
        for (let n = 0; n < 1550 && !a.gate; n++) {
          phases.add(g.stage);
          tick(s, [pilot(s, 0), pilot(s, 1)]);
          for (const p of s.players)
            if (p.floor?.startsWith("sluice")) {
              const b = s.solids.find((b) => b.id === p.floor);
              assert.ok(Math.abs(p.y - b.y) < 0.001);
            }
          if (!checked && g.stage === "push") {
            const copy = world();
            reconcile(
              copy,
              structuredClone({
                t: s.t,
                z: 0,
                tale: a,
                players: s.players,
                extra: [],
              }),
              0,
              0.03,
            );
            assert.deepEqual(copy.solids, terrain(a));
            assert.equal(copy.players[role].y, 2.4);
            assert.equal(d.buffer, 90);
            checked = true;
          }
        }
        assert.ok(checked);
        assert.deepEqual(
          [...phases],
          ["prime", "pump", "push", "catch", "return", "done"],
        );
        assert.ok(a.gate);
        assert.equal(d.pins, 2);
        assert.ok(!s.solids.some((b) => b.id.startsWith("sluice")));
      },
    );
test("A held key cannot substitute for either fresh latch edge", async () => {
  const { g, run, d } = await fixture();
  run(60, hold, hold);
  assert.equal(g.stage, "prime");
  run(1, {}, press);
  run(24, {}, hold);
  for (let j = 0; j < 140; j++) run(1, {}, g.flow < 50 ? hold : {});
  assert.equal(g.stage, "push");
  run(30, { use: true, x: 1 }, {});
  assert.equal(g.slide, 0);
  run(130, { use: true, x: 1 }, hold);
  assert.equal(g.stage, "catch");
  run(1, {}, press);
  assert.equal(g.stage, "catch");
  run(1);
  run(1, {}, press);
  assert.equal(g.stage, "return");
  assert.equal(d.pins, 0);
});
test("Early quench, thermal fuse and overflow are recoverable", async () => {
  const { g, run, d } = await fixture();
  run(1, {}, press);
  assert.equal(d.event, "coldValve");
  run(100, hold);
  assert.equal(d.event, "fuse");
  run(60);
  run(58, hold);
  run(1, {}, press);
  run(76, {}, hold);
  assert.equal(d.event, "spill");
  run(55);
  assert.equal(g.stage, "prime");
  assert.equal(g.attempts, 3);
  assert.equal(g.rise, 0);
  assert.equal(g.flow, 0);
});
test("Leaving mid lift lowers both surfaces and preserves the relief", async () => {
  const { stations, outlets } = await ready;
  const { s, g, move, run, d } = await fixture();
  move(outlets);
  run(90, hold, hold);
  move(stations);
  run(42, hold);
  run(1, {}, press);
  run(39, {}, hold);
  assert.ok(g.rise > 0);
  s.players[1].x = 2;
  run(1);
  assert.equal(d.event, "lostLift");
  run(60);
  assert.equal(g.stage, "prime");
  assert.equal(g.wide, true);
  assert.equal(s.players[0].floor, "jetty");
});
test("Element switch before heating selects the opposite lift", async () => {
  const { run, g, a } = await fixture();
  run(1, { swap: true });
  assert.equal(g.bank, 1);
  run(60, {}, hold);
  run(1, press);
  assert.equal(g.stage, "pump");
  run(1, { swap: true });
  assert.equal(a.fire, 1);
});
