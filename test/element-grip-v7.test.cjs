const { test } = require("node:test");
const assert = require("node:assert/strict");
const T = require("three");
function rig() {
  const root = new T.Group();
  root.position.set(2.4, 0, -14);
  root.rotation.y = Math.PI;
  const bones = [];
  for (const sign of [-1, 1]) {
    let parent = root;
    for (const name of ["shoulder", "elbow", "wrist"]) {
      const joint = new T.Bone();
      joint.name = name + (sign < 0 ? "_L" : "_R");
      if (name === "shoulder") joint.position.set(sign * 0.18, 1.23, 0);
      else joint.position.set(0, -0.32, 0);
      parent.add(joint);
      bones.push(joint);
      parent = joint;
    }
  }
  return { root, bones };
}
test("Hauling moves both wrists to the grip without moving the root", async () => {
  const { grip } = await import("../public/element/v5/grip.mjs");
  const { root, bones } = rig();
  const solver = grip(root),
    start = bones.map((b) => b.quaternion.clone()),
    anchor = root.position.clone();
  for (let k = 0; k < 90; k++) {
    const point = new T.Vector3(2.4, 0.97, -14.38 + 0.09 * Math.sin(k * 0.16));
    const hands = solver.reach(point);
    assert.ok(hands[0].clone().lerp(hands[1], 0.5).distanceTo(point) < 0.035);
    assert.ok(Math.abs(hands[0].distanceTo(hands[1]) - 0.33) < 0.03);
    solver.restore();
    assert.deepEqual(root.position, anchor);
    bones.forEach((b, i) => assert.ok(b.quaternion.equals(start[i])));
  }
});
test("An incomplete armature uses the fallback", async () => {
  const { grip } = await import("../public/element/v5/grip.mjs");
  assert.equal(grip(new T.Group()), null);
});
test("A long reach preserves bone length and remains finite", async () => {
  const { grip } = await import("../public/element/v5/grip.mjs");
  const { root, bones } = rig(),
    g = grip(root);
  const positions = bones.map((b) => b.position.clone());
  const hands = g.reach(new T.Vector3(100, 100, -100));
  assert.ok(hands.every((v) => v.toArray().every(Number.isFinite)));
  bones.forEach((b, i) => assert.deepEqual(b.position, positions[i]));
});
