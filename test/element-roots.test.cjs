const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { world, tick } = require("../public/element/v5/world.mjs");
const { story, selectable } = require("../public/element/v5/story.mjs");
const { journal } = require("../public/element/v5/journey.mjs");
const start = (step = 0, f = 0) => story(world(), 6 + f, { chapter: 18, step });
function pilot(s, i) {
  const a = s.tale,
    n = a.step,
    p = s.players[i],
    hot = i === a.fire;
  function go(x, z) {
    const axis = (d, v) =>
      Math.abs(d - v * 0.065) < 0.14 ? 0 : Math.sign(d - v * 0.065);
    return { x: axis(x - p.x, p.vx), z: axis(z - p.z, p.vz) };
  }
  if (n === 0)
    return {
      ...go(hot ? 2 : -2, 11),
      use: hot,
      press: !hot && Math.hypot(p.x + 2, p.z - 11) < 1 && !a.flow,
    };
  if (n === 1 || n === 8) {
    const z = n === 1 ? 3 : -54,
      x = hot ? 4 : -4;
    if (Math.hypot(p.x - x, p.z - z) > 0.55) return go(x, z);
    return hot
      ? { use: true, x: a.heat === 1 ? -1 : 0 }
      : { press: a.angle === 0, use: a.angle === 0 };
  }
  if (n === 2 || n === 3) {
    if (p.z > -9) return go(0, -10);
    const z = n === 2 ? -12 : -18;
    if (hot === (n === 2)) return { ...go(6, z), use: true };
    return {
      ...go(-2, z),
      press: a.clock > 0 && p.x < -0.8 && Math.abs(p.z - z) < 1.1,
      use: false,
    };
  }
  if (n === 4) return go(i ? 1 : -1, -25);
  if (n === 5 && !a.travel && p.floor !== "nut") return go(i ? 1 : -1, -25);
  if (n === 5)
    return a.fallen >= 0 ? { press: true } : { use: a.age % 38 < 12 };
  if (n === 6)
    return p.z > -37
      ? go(i ? 1 : -1, -38)
      : p.z > -46
        ? go(i ? 2.5 : -2.5, -47)
        : go(i ? 1 : -1, -51);
  if (n === 7) return go(a.age < 65 ? 0 : i ? 3 : -3, -52);
  if (n === 9) {
    if (a.brake)
      return {
        ...go(i ? 1 : -1, -60),
        use: p.z < -59,
        press: p.z < -59 && a.clock === 0,
      };
    return {
      ...go(hot ? 4 : -4, -54),
      press: i === 1 && a.age === 100,
      use: i === 1 && a.age === 100,
    };
  }
  return go(i ? 1 : -1, -69);
}
for (const f of [0, 1])
  test("Both roles walk soil to glass " + f, () => {
    const s = start(0, f),
      steps = new Set();
    for (let j = 0; j < 4500; j++) {
      steps.add(s.tale.step);
      if (s.tale.step === 11) break;
      tick(s, [pilot(s, 0), pilot(s, 1)]);
    }
    assert.equal(steps.size, 12, JSON.stringify([s.tale, s.players]));
  });
test("Journal namespaces, role change and resume", () => {
  const store = new Map(),
    book = journal("a", false, () => ({
      getItem: (k) => store.get(k),
      setItem: (k, v) => store.set(k, v),
    }));
  for (const chapter of [12, 18])
    assert.ok(book.save({ chapter, step: 0, fire: 0 }));
  const s = start(8);
  tick(s, [{ swap: true }]);
  book.save(s.tale);
  assert.equal(book.read(12).chapter, 12);
  assert.equal(story(world(), 6, book.read(18)).tale.fire, 1);
  assert.equal(selectable(7, 18), false);
  assert.equal(selectable(9, 12), false);
});
test("One station cannot release the vine. Charge resets on swap", () => {
  const s = start(1);
  Object.assign(s.players[0], { x: 4, z: 3 });
  for (let j = 0; j < 160; j++) tick(s, [{ use: true, x: -1 }]);
  assert.equal(s.tale.latch, 1);
  assert.equal(s.tale.step, 1);
  tick(s, [{ swap: true }]);
  assert.equal(s.tale.latch, 0);
});
test("Failed resin window and dual fall preserve phase", () => {
  const s = start(8);
  Object.assign(s.tale, { age: 358, flow: 1, angle: 1 });
  s.players.forEach((p) => (p.y = -4));
  tick(s);
  assert.equal(s.tale.flow, 0);
  assert.equal(s.tale.step, 8);
  assert.ok(s.players.every((p) => p.deaths === 1 && p.floor === "stump"));
});
test("Unbalanced shell catches rider, partner hauls both back", () => {
  const s = start(5);
  s.players.forEach((p) => Object.assign(p, { floor: "nut", x: 1.8, z: -25 }));
  for (let t = 0; t < 50 && s.tale.fallen === -1; t++) tick(s);
  assert.notEqual(s.tale.fallen, -1);
  const other = 1 - s.tale.fallen;
  tick(s, [{ press: other === 0 }, { press: other === 1 }]);
  assert.equal(s.tale.fallen, -1);
  assert.equal(s.tale.travel, 0);
  assert.ok(s.players.every((p) => p.floor === "bank"));
});
test("Idle pair cannot unlock boss and one brake cannot lower the bridge", () => {
  const s = start(7);
  for (let t = 0; t < 270; t++) tick(s);
  assert.equal(s.tale.step, 7);
  const b = start(9);
  b.tale.brake = true;
  b.players.forEach((p) => (p.z = -60));
  for (let j = 0; j < 100; j++) tick(b, [{ use: true, press: j === 0 }]);
  assert.equal(b.tale.step, 9);
  tick(b, [{ use: true }, { use: true, press: true }]);
  assert.equal(b.tale.step, 10);
});
test("A dry switch must be released again after the flow window", () => {
  const s = start(2);
  Object.assign(s.players[0], { x: 6, z: -12, floor: "slope0", y: 1.6 });
  Object.assign(s.players[1], { x: -2, z: -12 });
  tick(s, [{ use: true }]);
  for (let j = 0; j < 101; j++) tick(s);
  tick(s, [{}, { press: true }]);
  assert.equal(s.tale.step, 2);
  tick(s, [{ use: true }, { press: true }]);
  assert.equal(s.tale.step, 3);
});
