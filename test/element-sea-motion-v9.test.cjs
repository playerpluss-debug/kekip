const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const T = require("three");
let api;
before(async () => {
  api = Object.assign(
    {},
    ...(await Promise.all(
      ["sea-motion", "keeper", "current-art", "keeper-art", "motion"].map(
        (name) => import("../public/element/v5/" + name + ".mjs"),
      ),
    )),
  );
});
const distance = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
function boat(x = 1) {
  return {
    wheel: 0.6,
    sail: 0.4,
    surge: 0,
    x,
    prism: { keeper: api.keeper(0, x), open: 0, step: 0 },
  };
}
for (const x of [-1, 1])
  test(
    "Keeper linkage maintains segment lengths and does not teleport across phases " +
      x,
    () => {
      const b = boat(x),
        r = b.prism,
        k = r.keeper;
      let previous;
      for (const [phase, step, duration] of [
        ["hook", 0, 174],
        ["brake", 1, 120],
        ["steam", 2, 48],
        ["wave", 2, 128],
        ["align", 2, 95],
        ["pull", 2, 52],
        ["free", 3, 62],
      ]) {
        k.phase = phase;
        r.step = step;
        for (let j = 0; j <= duration; j++) {
          k.time = j;
          if (phase === "free") r.open = j;
          const frame = api.machine(b, 0, -12);
          for (const [i, { joint, elbow, end }] of frame.arms.entries()) {
            for (const segment of [
              [joint, elbow],
              [elbow, end],
            ])
              assert.ok(Math.abs(distance(...segment) - 2.72) < 1e-6);
            if (previous)
              assert.ok(
                distance(previous.arms[i].end, end) < 0.42,
                phase + " " + j,
              );
            if (phase === "wave" && j === 27) assert.ok(end[1] - 1.13 < -0.5);
          }
          previous = frame;
        }
      }
    },
  );
test("Recoil returns the raised arm to rest on either side", () => {
  const b = boat(),
    k = b.prism.keeper;
  k.time = api.deadline(k);
  const a = api.machine(b, 0, -12);
  k.phase = "recoil";
  k.time = 0;
  assert.deepEqual(api.machine(b, 0, -12).arms, a.arms);
  k.time = 48;
  const end = api.machine(b, 0, -12);
  k.phase = "hook";
  k.time = 0;
  assert.deepEqual(api.machine(b, 0, -12).arms, end.arms);
});
test("Element ribbons follow two endpoints and disappear when released", () => {
  for (const low of [false, true]) {
    const scene = new T.Scene(),
      flow = api.currents(scene, low);
    for (const i of [0, 1]) {
      const p = new T.Vector3(i, 1, 0),
        q = [i, 4, i * 2];
      flow.connect(i, p, q, !!i, 3);
      const mesh = scene.children[i],
        pos = mesh.geometry.attributes.position;
      assert.ok(mesh.visible);
      assert.ok(pos.array.every(Number.isFinite));
      assert.ok(
        distance(Array.from(pos.array.slice(0, 3)), p.toArray()) < 1e-6,
      );
      assert.ok(distance(Array.from(pos.array.slice(-3)), q) < 1e-6);
    }
    flow.reset();
    assert.ok(scene.children.every((m) => !m.visible));
  }
});
test("Crew faces partner after final pull and restores all bones", () => {
  const root = new T.Group(),
    b = boat(),
    k = b.prism.keeper;
  for (const name of [
    "neck",
    "spine",
    "chest",
    "hip_L",
    "knee_R",
    "shoulder_R",
    "elbow_L",
  ]) {
    const bone = new T.Bone();
    bone.name = name;
    root.add(bone);
  }
  const layer = api.overlay({ root });
  k.phase = "free";
  k.pulls = 2;
  for (let i = 0; i < 114; i++) {
    k.time = i;
    const left = api.crew(b, 0, i),
      right = api.crew(b, 1, i);
    assert.equal(left.glance, -right.glance);
    if (i === 59) assert.ok(right.glance > 0.99 && right.release === 1);
    layer.apply({
      action: "sail",
      crew: left,
      balance: b.wheel,
      crouch: 0.23,
      helm: false,
    });
    for (const j of root.children)
      assert.ok(j.quaternion.toArray().every(Number.isFinite));
    layer.restore();
    for (const j of root.children)
      assert.ok(j.quaternion.equals(new T.Quaternion()));
  }
});
test("Drawing rescue phases never changes simulation snapshots", () => {
  const b = boat(),
    r = b.prism,
    k = r.keeper;
  let count = 0;
  function validate(...args) {
    count++;
    for (const value of args.flat())
      if (typeof value === "number") assert.ok(Number.isFinite(value));
  }
  const draw = api.automaton({
    box: validate,
    rod: validate,
    put: validate,
    low: false,
  });
  for (const phase of [
    "hook",
    "recoil",
    "brake",
    "vent",
    "steam",
    "wave",
    "wash",
    "align",
    "pull",
    "free",
  ]) {
    k.phase = phase;
    k.time = 22;
    const baseline = structuredClone(b);
    draw(b, 2, -12);
    assert.deepEqual(b, baseline);
  }
  assert.ok(count > 500);
});
