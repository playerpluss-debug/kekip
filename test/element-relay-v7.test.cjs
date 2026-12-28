const test = require("node:test"),
  assert = require("node:assert/strict");
const ready = Promise.all(
  ["relay", "dock"].map((n) => import("../public/element/v5/" + n + ".mjs")),
).then((m) => Object.assign({}, ...m));
async function setup(reverse = false) {
  const { dockState, dockTick, goal } = await ready;
  const d = dockState(),
    a = { age: 90, gate: true, dock: d, beat: 0 },
    P = [0, 1].map((seat) => ({
      seat,
      x: seat === +reverse ? -4 : 4,
      z: -10,
      floor: "far",
    }));
  d.angles = [3, 2];
  function step(...keys) {
    a.age++;
    dockTick(
      a,
      P,
      P.map((p) => keys[p.seat] || {}),
    );
  }
  step();
  const r = d.relay;
  function position() {
    for (const p of P) [p.x, p.z] = goal(r, p);
  }
  function start() {
    position();
    while (r.cool) step();
    step({ use: true }, { use: true });
    assert.equal(r.clock, 1);
  }
  function until(t) {
    for (let i = 0; i < 200 && r.clock < t; i++) step();
    assert.equal(r.clock, t);
  }
  return { a, d, r, P, step, position, start, until };
}
const press = { press: true, use: true };
for (const reverse of [false, true])
  test("Three relay legs, physical sides reversed " + reverse, async () => {
    const { d, r, start, until, step, position } = await setup(reverse);
    assert.equal(r.left, +reverse);
    for (let j = 0; j < 3; j++) {
      start();
      if (j === 2) position();
      until(j === 2 ? 86 : 48);
      step(press, press);
      until(j === 2 ? 155 : 87);
      step();
      assert.equal(r.round, j + 1);
      assert.equal(d.lit, j === 2);
    }
  });
test("Standing alone or in the air cannot start a transfer", async () => {
  const { position, P, r, step } = await setup();
  position();
  P[1].floor = null;
  for (let i = 0; i < 100; i++) step(press, press);
  assert.equal(r.clock, 0);
  P[1].floor = "far";
  P[1].x = 0;
  step(press, press);
  assert.equal(r.clock, 0);
});
test("Holding the button and an early edge are not catches, misses widen the window", async () => {
  const { r, start, step } = await setup();
  for (let i = 0; i < 2; i++) {
    start();
    step({}, press);
    for (let j = 0; j < 86; j++) step({}, { use: true });
    assert.equal(r.round, 0);
  }
  assert.equal(r.misses, 2);
  start();
  for (let j = 0; j < 22; j++) step();
  step({}, press);
  assert.equal(r.caught[1], true);
});
test("Leaving the pad after catching preserves the previous leg", async () => {
  const { P, r, start, step, until } = await setup();
  start();
  until(45);
  step({}, press);
  until(87);
  step();
  start();
  until(45);
  step(press);
  P[0].x = 0;
  until(87);
  step();
  assert.equal(r.round, 1);
  assert.equal(r.misses, 1);
});
test("Both players must receive the final crossing", async () => {
  const { d, r, start, step, until, position } = await setup();
  r.round = 2;
  start();
  position();
  until(86);
  step(press);
  assert.deepEqual(r.caught, [true, false]);
  until(155);
  step();
  assert.equal(r.round, 2);
  assert.equal(d.lit, false);
});

test("The final throw leaves both triangles, and waiting there cannot catch either ray", async () => {
  const { r, start, until, step, P } = await setup();
  r.round = 2;
  const { tile, goal } = await ready;
  for (let trial = 0; trial < 2; trial++) {
    start();
    for (const p of P) {
      assert.deepEqual([p.x, p.z], tile(p.seat, 1));
      assert.deepEqual(goal(r, p), tile(p.seat, 2));
    }
    until(90);
    step(press, press);
    assert.deepEqual(r.caught, [false, false]);
    until(155);
    step();
    assert.equal(r.round, 2);
  }
  assert.equal(r.misses, 2);
});
test("With assistance both stars still require a fresh catch after moving", async () => {
  const { r, start, until, step, position, d } = await setup(true);
  r.round = 2;
  r.misses = 2;
  start();
  position();
  until(53);
  step({ use: true }, { use: true });
  assert.deepEqual(r.caught, [false, false]);
  until(180);
  step(press, press);
  until(197);
  step();
  assert.equal(d.lit, true);
});

for (const reverse of [false, true]) {
  test(
    "A player holding the first star can save a late partner, reversed " +
      reverse,
    async () => {
      const { d, r, start, step, until, position } = await setup(reverse);
      r.round = 2;
      start();
      position();
      until(100);
      step(press);
      for (let i = 0; i < 90; i++) step({ use: true }, { use: true });
      assert.equal(r.extra, 36);
      assert.equal(d.lit, false);
      assert.equal(r.caught[+reverse], true);
      step({ use: true }, press);
      assert.equal(d.lit, true);
      assert.equal(d.duet, "save");
      assert.equal(r.extra, 0);
    },
  );
}
for (const loss of ["leave", "release", "timeout"]) {
  test("Final star reserve is bounded and lost on " + loss, async () => {
    const { P, r, start, step, until, position, d } = await setup();
    r.round = 2;
    start();
    position();
    until(154);
    step({}, press);
    const hold = () => step({ use: true }, { use: true });
    hold();
    assert.equal(r.extra, 1);
    if (loss === "leave") P[1].floor = null;
    if (loss === "timeout") for (let i = 0; i < 89; i++) hold();
    if (loss === "release") step();
    else hold();
    assert.equal(r.clock, 0);
    assert.equal(r.extra, 0);
    assert.equal(r.misses, 1);
    assert.equal(d.lit, false);
    assert.equal(r.linked, false);
    assert.equal(r.round, 2);
  });
}
test("Synchronized catch uses actual first edges", async () => {
  for (const delta of [12, 13]) {
    const { r, start, step, until, position, d } = await setup();
    r.round = 2;
    start();
    position();
    until(90);
    step(press);
    until(90 + delta);
    step(press, press);
    until(155);
    step();
    assert.equal(d.duet, delta === 12 ? "sync" : "pair");
  }
});
