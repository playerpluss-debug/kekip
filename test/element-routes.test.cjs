const test = require("node:test"),
  assert = require("node:assert/strict"),
  E = require("../public/element/engine");
function run(s, n, k = [0, 0]) {
  while (n--) E.tick(s, k);
}
test("Seals alone cannot bypass local physical work", () => {
  for (const id of [2, 4, 6, 8, 10]) {
    const s = E.start(id),
      [x, y] = E.layout(s).exit;
    s.n.forEach((n) => (n.done = true));
    s.p.forEach((p) => Object.assign(p, { x, y }));
    run(s, 1);
    assert.ok(!s.won && !s.imprint);
  }
});
test("Tension is two-sided, decays on release and survives a serialized handoff", () => {
  for (let mode = 0; mode < 3; mode++) {
    const s = E.start(10, mode);
    s.n[0].done = s.n[1].done = true;
    s.p[0].x = -2;
    s.p[1].x = 2;
    run(s, 100, [8, 0]);
    assert.equal(s.tension, 0);
    run(s, 16, [8, 8]);
    assert.equal(s.tension, 16);
    run(s, 9);
    assert.equal(s.tension, 0);
    run(s, 15, [8, 8]);
    const copy = JSON.parse(JSON.stringify(s));
    run(s, 45, [8, 8]);
    run(copy, 45, [8, 8]);
    assert.ok(s.imprint);
    assert.equal(s.imprint, copy.imprint);
  }
});
test("Glass is a weight sensor, not a remote switch", () => {
  const s = E.start(6);
  for (const i of [0, 1]) {
    s.shots.push({ i, x: 0, y: 0.11, v: 0, vy: 0, life: 3 });
    run(s, 1);
  }
  assert.ok(s.ice[0] && !s.imprint);
  Object.assign(s.p[1], { x: 0, y: 0.1, on: -1, vy: -2 });
  run(s, 2);
  assert.ok(s.imprint);
  run(s, 450);
  assert.ok(!s.ice[0] && s.imprint);
});
test("The ice ferry responds to a diver and a brake on shore", () => {
  const s = E.start(5);
  s.n[1].done = true;
  Object.assign(s.p[1], { x: -2, y: -1.3 });
  run(s, 25, [0, 8]);
  assert.ok(s.motion[7] > 0.2);
  run(s, 2, [8, 8]);
  const pos = s.motion[7];
  run(s, 12, [8, 8]);
  assert.equal(s.motion[7], pos);
  run(s, 15);
  assert.ok(s.motion[7] < pos);
});
test("Either bank can reverse a rail without a jump in position", () => {
  const s = E.start(11);
  s.n[0].done = true;
  run(s, 20, [0, 8]);
  const p = s.motion[1];
  assert.ok(p > 0.2);
  run(s, 10, [8, 0]);
  assert.ok(s.motion[1] < p && p - s.motion[1] < 0.17);
});
test("Return lift brings both seats back to a missed thermal lock", () => {
  const s = E.start(4);
  s.p.forEach((p, i) => Object.assign(p, { x: 11 + i, y: 0, on: 6 }));
  run(s, 100, [8, 8]);
  assert.ok(s.p.every((p) => p.y === 5));
  assert.ok(!s.imprint);
});
test("Upper deck grip steers a crossing without giving vertical velocity", () => {
  const s = E.start(9);
  Object.assign(s.p[0], { x: -11, y: 4, on: 1 });
  Object.assign(s.p[1], { x: 8, y: 6, on: -1 });
  run(s, 1, [8, 0]);
  assert.equal(s.vane, -1);
  assert.ok(s.p[1].v < 0 && s.p[1].vy < 0);
});
