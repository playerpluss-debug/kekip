const test = require("node:test"),
  assert = require("node:assert/strict"),
  E = require("../public/element/engine");
function run(s, n, k = [0, 0]) {
  while (n--) E.tick(s, k);
}
function hit(s, i, x, y, extra = {}) {
  s.shots.push({ x, y, i, v: 0, vy: 0, life: 5, ...extra });
  run(s, 1);
}
test("Charge releases once for each seat, short taps do not", () => {
  for (const n of [49, 50, 130]) {
    const s = E.start(0);
    run(s, n, [16528, 16528]);
    run(s, 1);
    assert.equal(
      s.shots.filter((q) => q.blast || q.surge).length,
      n >= 50 ? 2 : 0,
    );
    run(s, 10);
    assert.equal(
      s.events.filter((e) => ["flare", "surge"].includes(e.k)).length,
      n >= 50 ? 2 : 0,
    );
  }
});
test("Thermal fracture needs heat first and a fresh water response", () => {
  for (const delay of [0, 80]) {
    const s = E.start(4);
    hit(s, 1, -9, 6);
    assert.ok(!s.n[0].done);
    hit(s, 0, -9, 6);
    assert.equal(s.n[0].fill, 0.5);
    run(s, delay);
    hit(s, 1, -9, 6);
    assert.equal(s.n[0].done, !delay);
  }
});
test("A gated forge requires sustained heat and cools only the adjacent shore", () => {
  const s = E.start(2);
  hit(s, 0, 7, 1);
  assert.ok(!s.n[1].fill);
  run(s, 6);
  s.n[0].done = true;
  hit(s, 0, 7, 1);
  assert.ok(!s.n[1].done);
  hit(s, 0, 7, 1);
  hit(s, 1, 7, 1);
  assert.ok(s.n[1].forged);
  assert.equal(s.cells[0].filter(Boolean).length, 2);
  const until = s.ice[0];
  hit(s, 1, 7, 1);
  assert.ok(s.ice[0] < until);
});
test("Wave and normal ice stay on the water plane, thaw and expire", () => {
  const s = E.start(4);
  hit(s, 1, -4, 0.15);
  assert.equal(s.cells[0].filter(Boolean).length, 1);
  hit(s, 1, -4, 0.15, { surge: true });
  assert.equal(s.cells[0].filter(Boolean).length, 3);
  for (let j = 0; j < 30; j++) hit(s, 1, -4, 0.15, { surge: true });
  assert.equal(
    E.terrain(s).filter((v) => v[3] === "frozen" && !v[4] && v[2] === 0.08)
      .length,
    3,
  );
  hit(s, 0, -4, 0.15);
  run(s, 31);
  assert.equal(s.cells[0].filter(Boolean).length, 2);
  run(s, 730);
  assert.ok(!s.ice[0]);
});
test("Sand stores local moisture or becomes temporary glass in hot-cold order", () => {
  const s = E.start(6);
  hit(s, 1, -3, 0.12);
  assert.ok(!s.ice[0]);
  hit(s, 0, -3, 0.12);
  hit(s, 1, -3, 0.12);
  assert.equal(s.cells[0].filter(Boolean).length, 1);
  run(s, 450);
  assert.ok(!s.ice[0]);
});
test("Dash stays grounded and rate limited over a minute of alternating grip and jump", () => {
  const s = E.start(0, 0, 3);
  run(s, 14);
  let last = -120,
    count = 0;
  for (let j = 0; j < 3600; j++) {
    const d = s.p[0].x > 0 ? 1 : 2;
    E.tick(s, [d | (j % 2 ? 8 : 0) | (j % 113 === 87 ? 4 : 0), 0]);
    if (s.dashUntil === s.t + 120) {
      assert.ok(s.t - last >= 120);
      last = s.t;
      count++;
      assert.ok(s.p[0].on >= 0);
    }
    assert.ok(s.p[0].y < 3 && Math.abs(s.p[0].v) <= 5.61);
  }
  assert.ok(count > 2);
  assert.equal(E.resume(0, 0, E.checkpoint(s)).dashUntil, s.dashUntil);
});
test("Wind mist reveals without granting a second impulse", () => {
  const s = E.start(8);
  s.p[0].x = -1.9;
  s.p[1].x = -0.5;
  run(s, 20);
  run(s, 6, [144, 32912]);
  assert.equal(s.mistUntil, s.vapor.at + 300);
  const t = s.steamUntil;
  run(s, 290);
  assert.equal(s.steamUntil, t);
  assert.ok(!s.n[0].done);
});
test("Pressure wave moves only a loose light crate, never a player", () => {
  for (const id of [2, 6]) {
    const s = E.start(id, 1);
    run(s, 12);
    const x = s.box.x,
      before = s.p.map((p) => p.x);
    hit(s, 1, x - 0.61, 0.52, { v: 13, surge: true });
    run(s, 15);
    assert.deepEqual(
      s.p.map((p) => p.x),
      before,
    );
    if (id === 2) assert.ok(s.box.x > x + 0.3);
    else assert.equal(s.box.x, x);
  }
});
