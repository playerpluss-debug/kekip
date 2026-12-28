const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const T = require("three");
let motion, overlay;
before(
  async () =>
    ({ motion, overlay } = await import("../public/element/v5/motion.mjs")),
);
const player = () => ({
  floor: "dock",
  vx: 0,
  vz: 0,
  vy: 0,
  heading: 0,
  scene: 0,
  deaths: 0,
});
test("stride thresholds do not chatter during small corrections", () => {
  const sample = motion(),
    p = player();
  assert.deepEqual(
    [0, 0.3, 3.2, 3, 2.8, 2.4, 0.1].map(
      (v) => sample({ ...p, vx: v }, 1 / 60).mode,
    ),
    ["idle", "walk", "run", "run", "run", "walk", "idle"],
  );
});
test("accelerate, brake, turn across angle wrap and settle", () => {
  const sample = motion(),
    p = player();
  sample({ ...p, heading: Math.PI - 0.01 }, 1 / 60);
  const run = sample({ ...p, vx: 4, heading: -Math.PI + 0.01 }, 1 / 60);
  assert.ok(run.lean > 0 && Math.abs(run.bank) < 0.02);
  assert.ok(sample(p, 1 / 60).lean < 0);
  let idle;
  for (let i = 0; i < 60; i++) idle = sample(p, 1 / 60);
  assert.ok(Math.abs(idle.lean) < 0.001);
});
test("burst caps stride rate and cannot leak across respawns", () => {
  const sample = motion(),
    p = player();
  const dash = sample({ ...p, dash: 8, vx: 15 }, 0.05);
  assert.ok(dash.burst > 0.6 && dash.speed < 7);
  assert.equal(sample({ ...p, deaths: 1 }, 0.05).burst, 0);
});
test("second jump bends airborne legs, impact scales with velocity", () => {
  function land(vy) {
    const sample = motion(),
      p = player();
    const leap = sample({ ...p, floor: null, pulse: 9, vy }, 0.06);
    assert.ok(leap.tuck > 0.5 && leap.air);
    const contact = sample({ ...p, land: 9 }, 0.016);
    assert.equal(contact.tuck, 0);
    assert.equal(contact.air.kind, "land");
    assert.ok(sample(p, 0.016).land < contact.land);
    return contact.land;
  }
  assert.ok(land(-10) > land(-4));
});
test("isolated skeletons restore exact pose without accumulating rotations", () => {
  const root = new T.Group(),
    spine = new T.Bone();
  spine.name = "spine";
  root.add(spine);
  const other = root.clone(),
    base = spine.quaternion.clone(),
    layer = overlay({ root });
  const frame = motion()({ ...player(), vx: 10, dash: 9 }, 0.04);
  for (let i = 0; i < 500; i++) {
    layer.apply(frame);
    assert.ok(!spine.quaternion.equals(base));
    layer.restore();
    assert.ok(spine.quaternion.equals(base));
  }
  assert.ok(other.children[0].quaternion.equals(base));
  assert.equal(root.position.length(), 0);
});
test("same elapsed time yields the same burst at 30 and 60 Hz", () => {
  const run = (fps) => {
    const sample = motion(),
      p = { ...player(), vx: 12, dash: 7 };
    let v;
    for (let i = 0; i < fps / 10; i++) v = sample(p, 1 / fps);
    return v.burst;
  };
  assert.ok(Math.abs(run(30) - run(60)) < 1e-8);
});
