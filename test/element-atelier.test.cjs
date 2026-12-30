const { test } = require("node:test"),
  assert = require("node:assert/strict");
const base = "../public/element/v5/";
for (const low of [false, true])
  for (const seat of [0, 1])
    test(
      "Costume pose, replay, skin weights and release " + [seat, low],
      async () => {
        const T = await import("three"),
          { atelier } = await import(base + "atelier.mjs"),
          { locks } = await import(base + "locks.mjs");
        const root = new T.Group();
        function joint(name, parent = root) {
          const b = new T.Bone();
          b.name = name;
          b.position.y = -0.15;
          parent.add(b);
          return b;
        }
        joint("head");
        for (const side of ["_L", "_R"]) {
          joint("elbow" + side, joint("shoulder" + side));
          joint(
            (seat ? "toe" : "foot") + side,
            joint("ankle" + side, joint("knee" + side)),
          );
        }
        assert.equal(locks(root, seat, low), null);
        const suit = atelier(root, seat, low),
          mesh = root.children.find((o) => o.isSkinnedMesh);
        assert.equal(mesh.skeleton.bones.length, 6);
        const attr = mesh.geometry.attributes;
        for (let i = 0; i < attr.position.count; i++) {
          assert.equal(attr.skinWeight.getX(i), 1);
          assert.ok(attr.skinIndex.getX(i) < 6);
        }
        const p = { vx: 4, vz: 2, vy: 0 };
        for (let age = 0; age < 120; age++) {
          p.vy = age < 20 ? 7 : age < 42 ? -8 : 0;
          const lift = suit.update({ age, fire: age < 60 ? 0 : 1 }, p);
          assert.ok(lift >= -0.6 && lift <= 1);
          assert.equal(suit.update({ age, fire: 1 }, p), lift);
        }
        assert.equal(suit.update({ age: 0, fire: seat }, p), 0);
        suit.hide();
        assert.equal(mesh.visible, false);
        suit.dispose();
        assert.equal(mesh.parent, null);
      },
    );
for (const low of [false, true])
  test(
    "Harbour batches stay finite across pressure and visibility changes " + low,
    async () => {
      const T = await import("three"),
        { inlet } = await import(base + "inlet.mjs");
      const scene = new T.Scene(),
        paint = inlet(scene, low);
      for (let n = 0; n <= 48; n++) {
        paint(true, n / 60, { heat: n, water: n, open: false });
        scene.traverse((o) => {
          if (o.isInstancedMesh)
            assert.ok(o.instanceMatrix.array.every(Number.isFinite));
          if (o.isPoints)
            assert.ok(
              o.geometry.attributes.position.array.every(Number.isFinite),
            );
        });
      }
      paint(false, 0);
      assert.equal(scene.children[0].visible, false);
    },
  );
test("A lone operator cannot lift the net, both roles can", async () => {
  const { winchTick } = await import(base + "winch.mjs");
  for (const fire of [0, 1]) {
    const a = { dock: {}, carry: -1, fire };
    const P = [0, 1].map((seat) => ({
      seat,
      floor: "jetty",
      x: seat === fire ? 3 : -3,
      z: 10,
    }));
    const K = [{ use: true }, { use: false }];
    const run = () => {
      for (let t = 0; t < 75; t++) winchTick(a, P, K, () => {});
    };
    run();
    assert.equal(a.dock.winch.open, false);
    K[1].use = true;
    run();
    assert.equal(a.dock.winch.open, true);
  }
});
