const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let world, tick, story;
before(async () => {
  ({ world, tick } = await import("../public/element/v5/world.mjs"));
  ({ story } = await import("../public/element/v5/story.mjs"));
});
test("redirect once at apex, recharge on landing", () => {
  const s = world(),
    p = s.players[0];
  tick(s, [{ jump: true }]);
  for (let i = 0; i < 21; i++) tick(s);
  tick(s, [{ jump: true, x: 1 }]);
  assert.ok(p.vy > 6 && p.vx > 5 && p.pulse);
  const v = p.vy;
  tick(s, [{ jump: true }]);
  assert.ok(p.vy < v);
  for (let i = 0; i < 60; i++) tick(s);
  assert.ok(p.floor);
  tick(s, [{ jump: true }]);
  assert.ok(p.aerial);
});
test("burst is bounded, independent and cannot pass a wall", () => {
  const s = world(),
    p = s.players[0];
  for (let i = 0; i < 10; i++) tick(s, [{ dash: true, z: -1 }]);
  assert.ok(14 - p.z > 1.7 && 14 - p.z < 1.8);
  assert.equal(s.players[1].z, 14);
  tick(s, [{ dash: true }]);
  assert.equal(p.dash, 0);
  Object.assign(p, { z: 9, cooldown: 0 });
  for (let i = 0; i < 10; i++) tick(s, [{ dash: true, z: -1 }]);
  assert.ok(p.z > 8.78 && p.z < 8.8);
  assert.ok(Math.abs(p.x + 1) < 0.001);
});
test("takeoff caps burst speed, air cannot initiate a burst", () => {
  const s = world(),
    p = s.players[0];
  tick(s, [{ dash: true, x: 1 }]);
  tick(s, [{ jump: true, x: 1 }]);
  assert.ok(p.vx <= 5.61 && !p.dash);
  p.cooldown = 0;
  tick(s, [{ dash: true }]);
  assert.equal(p.dash, 0);
});
test("boat ignores burst and jump", () => {
  const s = story(world(), 0, { chapter: 4 });
  tick(s, [{ dash: true }, { jump: true }]);
  assert.ok(s.players.every((p) => p.floor === "boat" && !p.dash));
});
test("both keys are independent edge actions", async () => {
  const { keyboard } = await import("../public/element/v5/keys.mjs");
  const el = new EventTarget(),
    k = keyboard(el);
  for (const code of ["KeyC", "KeyK"])
    el.dispatchEvent(Object.assign(new Event("keydown"), { code }));
  for (const seat of [0, 1]) {
    assert.ok(k.read({ seat, yaw: 0 }).dash);
    assert.ok(!k.read({ seat, yaw: 0 }).dash);
  }
  k.dispose();
});
