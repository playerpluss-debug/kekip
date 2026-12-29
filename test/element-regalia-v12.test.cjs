const test = require("node:test"),
  assert = require("node:assert/strict");
const T = require("three");
const art = import("../public/element/v5/regalia.mjs");
for (const seat of [0, 1])
  test("Pinned coat with moving hem " + seat, async () => {
    const { coat } = await art;
    const group = new T.Group(),
      update = coat(group, seat, !!seat);
    const attr = group.children[0].geometry.attributes.position;
    update({ age: 3 }, { heading: 0 });
    const base = attr.array.slice();
    update({ age: 24 }, { heading: 0, vx: 5, vz: 1 });
    assert.deepEqual(attr.array.slice(0, 3), base.slice(0, 3));
    assert.notEqual(attr.array.at(-1), base.at(-1));
    assert.ok(attr.array.every(Number.isFinite));
    const next = attr.array.slice();
    update({ age: 24 }, { heading: 0, vx: 5, vz: 1 });
    assert.deepEqual(attr.array, next);
  });
test("Bracer follows elbow and swaps emission without replacing the mesh", async () => {
  const { bracer } = await art;
  const scene = new T.Scene(),
    root = new T.Group();
  for (const name of ["elbow_L", "wrist_L"]) {
    const joint = new T.Bone();
    joint.name = name;
    root.add(joint);
  }
  root.children[0].position.x = 1;
  const update = bracer(scene, root, "L");
  update(true, true, 1);
  const m = scene.children[0],
    hot = m.material.emissive.clone();
  assert.ok(m.position.x > 0);
  root.position.z = 3;
  update(true, false, 0);
  assert.equal(m.position.z, 3);
  assert.equal(scene.children.length, 1);
  assert.ok(!hot.equals(m.material.emissive));
  update(false, true, 1);
  assert.equal(m.visible, false);
});
