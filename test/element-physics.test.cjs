const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../public/element/engine");
const fire = [144, 144 | (128 << 8)];
function run(s, count, keys = [0, 0]) {
  for (let n = 0; n < count; n++) E.tick(s, keys);
}
test("60 seconds of opposing held shots: one impulse per cloud and six seconds between launches", () => {
  for (const id of [0, 2, 7]) {
    const s = E.start(id),
      base = s.p[0].y;
    let peak = 0,
      last = -360,
      count = 0;
    for (let n = 0; n < 3600; n++) {
      const prior = s.p[0].vy;
      E.tick(s, id ? fire : [...fire].reverse());
      if (s.vapor?.at === s.t) {
        assert.ok(s.t - last >= 360);
        last = s.t;
        count++;
      } else assert.ok(s.p[0].vy <= Math.max(prior, 0));
      if (last > 0) assert.equal(Boolean(s.vapor), s.t - last < 75);
      peak = Math.max(peak, ...s.p.map((p) => p.y - base));
    }
    assert.ok(count >= 8 && count <= 10);
    assert.ok(peak > 3.2 && peak < 3.5);
  }
});
test("Both seats need a real shoulder. Alternating grip and jump in flight cannot relaunch", () => {
  for (let i = 0; i < 2; i++) {
    const s = E.start(0);
    s.p[i].x = 0;
    run(s, 15);
    E.tick(s, i ? [8, 4] : [4, 8]);
    assert.ok(s.p[i].vy > 13);
    for (let j = 0; j < 50; j++) {
      const old = s.p[i].vy;
      E.tick(s, j % 2 ? [12, 12] : [8, 8]);
      assert.ok(s.p[i].vy < old);
    }
  }
});
test("A short landing, a crate and an airborne partner cannot renew lift", () => {
  const s = E.start(2);
  run(s, 15);
  E.tick(s, [4, 4]);
  while (s.p[0].on < 0) E.tick(s, [0, 0]);
  run(s, 6, fire);
  assert.ok(s.events.some((e) => e.k === "splash"));
  assert.equal(s.steamUntil, 0);
  run(s, 40, fire);
  assert.ok(s.steamUntil);
  const a = E.start(2);
  Object.assign(a.p[0], { x: -8, y: 1 });
  Object.assign(a.p[1], { x: -7, y: 0 });
  run(a, 20);
  assert.equal(E.terrain(a).length, a.p[0].on);
  E.tick(a, [8, 4]);
  assert.ok(a.p[1].vy < 11);
});
test("Wind plus grip, alternating jumps and jets stays inside the active shaft", () => {
  const s = E.start(8);
  s.p[0].x = -1.9;
  s.p[1].x = -0.5;
  run(s, 20);
  run(s, 6, fire);
  assert.ok(s.vapor);
  s.n[0].done = true;
  const deadline = s.steamUntil;
  let peak = 0;
  for (let j = 0; j < 600; j++) {
    E.tick(
      s,
      fire.map((k) => k | 8 | (j % 2 ? 4 : 0)),
    );
    peak = Math.max(peak, ...s.p.map((p) => p.y));
    assert.equal(s.steamUntil, deadline);
  }
  assert.ok(peak > 5 && peak < 6.6);
  assert.ok(s.n[1].done); // Heat is in range at the top of this shaft.
  assert.ok(!s.n[2].done && !s.n[3].done && !s.won);
});
test("Every route and arena rejects invalid coordinates, closed portals above and below, and solo exits", () => {
  let count = 0;
  for (let id = 0; id < 12; id++)
    for (let room = 0; room < (id < 2 ? 5 : 1 + (id % 2)); room++) {
      count++;
      const s = E.start(id, 1, room),
        l = E.layout(s),
        { left, right, top } = E.bounds(l);
      run(s, 14);
      const safe = s.p.map((p) => p.safe || l.spawn);
      Object.assign(s.p[0], { x: right + 100, y: top + 20 });
      Object.assign(s.p[1], { x: NaN, vy: Infinity });
      E.tick(s, [0, 0]);
      s.p.forEach((p, i) => {
        assert.ok(p.x >= left && p.x <= right && p.y <= top);
        assert.ok(Math.abs(p.x - safe[i][0]) < 0.1);
      });
      for (const offset of [1.4, -1.4, 0]) {
        for (const p of s.p)
          Object.assign(p, { x: l.exit[0], y: l.exit[1] + offset, on: -1 });
        E.tick(s, [0, 0]);
        assert.equal(s.room, room);
        assert.ok(!s.won && !s.stars);
        if (s.b) assert.equal(s.b.phase, 0);
      }
      if (!s.b) {
        s.open = true;
        s.n.forEach((n) => (n.done = true));
        s.p[1].down = 10;
        E.tick(s, [0, 0]);
        assert.ok(!s.won && s.room === room);
      }
    }
  assert.equal(count, 25);
});
test("A swept bolt and blast cannot trigger a receiver through a solid lintel", () => {
  const s = E.start(2);
  // The charge at (-9,7) is immediately above the upper gallery at y=6.
  s.n[3].done = true;
  s.shots.push({ x: -9, y: 5, i: 0, v: 0, vy: 360, life: 4 });
  E.tick(s, [0, 0]);
  assert.equal(s.shots.length, 0);
  assert.equal(s.n[4].done, false);
  s.shots.push({ x: -9, y: 6.5, i: 0, v: 0, vy: 4, life: 4 });
  E.tick(s, [0, 0]);
  assert.ok(s.n[4].done);
  const f = E.start(0);
  f.shots.push({ x: 9, y: -0.6, i: 0, v: 0, vy: 12, blast: true, life: 1 });
  E.tick(f, [0, 0]);
  assert.equal(f.n[1].value, 0);
});
test("A grounded rescue cannot track a jumping anchor or pass through a deck", () => {
  const s = E.start(7);
  run(s, 15);
  Object.assign(s.p[1], { down: 90, y: 4, on: -1 });
  E.tick(s, [8, 0]);
  assert.equal(s.rescues, 0);
  Object.assign(s.p[1], { down: 90, y: 6, on: -1 });
  E.tick(s, [8, 0]);
  assert.equal(s.rescues, 1);
  E.tick(s, [12, 0]);
  assert.ok(s.p[0].vy > 0);
  for (let j = 0; j < 40; j++) {
    E.tick(s, [8, 8]);
    assert.ok(s.p[1].y <= 6.5);
  }
  s.p[1].down = 80;
  E.tick(s, [8, 0]);
  assert.equal(s.rescues, 1);
});
test("Moving lift carries both feet, then an impulse separates them without repeated acceleration", () => {
  const s = E.start(0);
  s.open = true;
  s.cleared = 0;
  for (let n = 0; n < 85; n++) {
    E.tick(s, [0, 0]);
    assert.ok(s.p.every((p) => Math.abs(p.y - E.terrain(s)[5][2]) < 0.001));
  }
  run(s, 8, [...fire].reverse());
  assert.ok(s.vapor);
  const from = s.vapor.y - 1;
  for (let j = 0; j < 55; j++) {
    E.tick(s, [...fire].reverse());
    assert.ok(s.p.every((p) => p.y - from < 3.55));
  }
});
test("Pair wipe clears transient physics. A room bookmark preserves server cooldowns only", () => {
  for (const [id, room] of [
    [0, 2],
    [1, 4],
    [3, 1],
    [5, 1],
    [7, 1],
    [9, 1],
    [11, 1],
  ]) {
    const s = E.start(id, 1, room);
    s.t = 30;
    s.steamUntil = 320;
    s.rescueUntil = 154;
    s.gust = { x: 0, y: 0, life: 44 };
    s.vapor = { x: 0, y: 0, at: 20 };
    s.shots.push({ x: 0, y: 1, v: 0, vy: 0, life: 100, i: 0 });
    s.p.forEach((p) =>
      Object.assign(p, { down: 21, haul: 4, hang: 1, v: 14, vy: 15, hold: 60 }),
    );
    E.tick(s, [0, 0]);
    assert.equal(s.shots.length, 0);
    assert.ok(!s.vapor && !s.gust);
    assert.ok(
      s.p.every((p) => !p.down && !p.haul && !p.hang && !p.v && p.vy <= 0),
    );
    const copy = E.resume(id, 1, JSON.parse(JSON.stringify(E.checkpoint(s))));
    assert.equal(copy.steamUntil, 320);
    assert.equal(copy.rescueUntil, 154);
    assert.equal(copy.vapor, null);
  }
});
test("A rising lift under a low solid roof releases its rider without tunnelling", () => {
  const s = E.start(2);
  const l = E.layout(s);
  // Extend the actual upper ledge over the path of the lift for this stress case.
  const old = l.slabs[5][1];
  try {
    l.slabs[5][1] = 11;
    s.n[1].done = s.n[2].done = true;
    s.imprint = 1; // The forge must have released the lift.
    Object.assign(s.p[0], { x: 9, y: 0, on: 3 });
    let peak = 0;
    for (let n = 0; n < 190; n++) {
      E.tick(s, [0, 0]);
      peak = Math.max(peak, s.p[0].y);
      assert.ok(s.p[0].y + 1.43 <= 5.541);
    }
    assert.ok(peak > 3.9);
    assert.equal(s.p[0].y, 0);
    run(s, 15, [2, 0]);
    assert.ok(s.p[0].x > 10);
  } finally {
    l.slabs[5][1] = old;
  }
});
test("Charge stays inert before its prerequisite even with repeated direct hits", () => {
  const s = E.start(2, 2);
  Object.assign(s.p[0], { x: -10, y: 6 });
  run(s, 180, [144, 0]);
  assert.ok(!s.n[4].done && !s.n[4].bits);
  s.n[3].done = true;
  run(s, 35, [144, 0]);
  assert.ok(s.n[4].done);
});
