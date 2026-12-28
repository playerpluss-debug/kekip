const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let world, story, tick;
before(async () => {
  ({ world, tick } = await import("../public/element/v5/world.mjs"));
  ({ story } = await import("../public/element/v5/story.mjs"));
});
function both(s, input) {
  tick(s, [input, input]);
}
function jump(s) {
  both(s, { jump: true });
  for (let i = 0; i < 20; i++) tick(s);
}
for (const seat of [0, 1])
  test("flame holds direction, glide turns, fire seat " + seat, () => {
    const s = story(world(), seat),
      f = s.players[seat],
      w = s.players[1 - seat];
    jump(s);
    both(s, { dash: true, x: 1 });
    assert.ok(f.vx > 13 && w.power < 0);
    for (let i = 0; i < 6; i++) both(s, { x: -1 });
    assert.ok(f.vx > 8 && w.vx < -3 && w.vy >= -1.06);
    for (let i = 0; i < 8; i++) both(s, { dash: true });
    assert.equal(f.power, 0);
    assert.ok(w.power < 0);
    for (let i = 0; i < 90; i++) tick(s);
    assert.ok(s.players.every((p) => p.floor && !p.power));
  });
test("jump and power share a single charge", () => {
  const s = story(world());
  jump(s);
  both(s, { jump: true });
  both(s, { dash: true });
  assert.ok(s.players.every((p) => p.pulse && !p.power));
});
test("swap cancels boosts and does not recharge in flight", () => {
  const s = story(world());
  jump(s);
  both(s, { dash: true });
  tick(s, [{ swap: true }]);
  assert.equal(s.tale.fire, 1);
  both(s, { jump: true, dash: true });
  assert.ok(
    s.players.every(
      (p) => !p.power && !p.aerial && !p.pulse && Math.hypot(p.vx, p.vz) < 5.61,
    ),
  );
  for (let i = 0; i < 65; i++) tick(s);
  jump(s);
  both(s, { dash: true });
  assert.ok(s.players[1].power > 0 && s.players[0].power < 0);
});
test("flame stops against a wall", () => {
  const s = world(),
    p = s.players[0];
  p.z = 9;
  jump(s);
  both(s, { dash: true });
  for (let i = 0; i < 15; i++) tick(s);
  assert.ok(p.z > 8.78 && p.z < 8.81 && Math.abs(p.x + 1) < 0.001);
});
test("garden and boat respect their own movement rules", () => {
  const s = story(world(), 3);
  jump(s);
  both(s, { dash: true });
  assert.ok(s.players[1].power > 0);
  const boat = story(world(), 0, { chapter: 4 });
  jump(boat);
  both(boat, { dash: true });
  assert.ok(boat.players.every((p) => !p.power));
});
