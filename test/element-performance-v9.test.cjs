const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const T = require("three");
let api;
before(async () => {
  api = Object.assign(
    {},
    ...(await Promise.all(
      ["performance", "keepsake", "keeper", "passage", "sea-motion"].map(
        (n) => import("../public/element/v5/" + n + ".mjs"),
      ),
    )),
  );
});
const start = () => ({ chapter: 12, dock: {}, age: 20 });
test("Free look and different chapters never force an opening shot", () => {
  const a = start(),
    lens = new T.PerspectiveCamera(59, 0.94, 0.055, 120);
  const p = { x: -1.3, y: 0, z: 14 };
  assert.ok(api.portrait(lens, a, p, 0));
  assert.ok(lens.position.z < p.z);
  for (const b of [
    { ...a, chapter: 13 },
    { ...a, age: 53 },
    { ...a, dock: { freeLook: true } },
  ])
    assert.equal(api.portrait(lens, b, p, 0), false);
});
test("Real sail transition releases rope, reaches the knot, then reveals the cave", () => {
  const a = start(),
    s = { tale: a, players: [{ seat: 0 }, { seat: 1 }] };
  api.board(s);
  const b = a.skiff;
  b.index = 11;
  b.prism = { step: 2, keeper: api.keeper(0, 1), open: 0, x: 0, fill: 0 };
  const k = b.prism.keeper;
  k.phase = "pull";
  k.pulls = 1;
  k.ready = [true, true];
  k.time = 32;
  api.sail(s, [{ press: true }, { press: true }]);
  assert.equal(k.phase, "free");
  for (let j = 1; j <= 114; j++) {
    assert.equal(api.sail(s, [{}, {}]), j === 114);
    assert.equal(k.time, j);
    assert.equal(b.prism.open, j);
    for (const i of [0, 1]) {
      const camera = new T.PerspectiveCamera();
      assert.equal(api.portrait(camera, a, s.players[i], i), j >= 44 && j < 91);
      if (j === 74) {
        assert.equal(api.crew(b, i, j).release, 1);
        assert.equal(api.acting(a, i).promise, 1);
      }
      if (j === 114) assert.equal(api.acting(a, i).promise, 0);
    }
  }
});
test("Blink in-betweens, smiles and neck accents restore the underlying rig", () => {
  const root = new T.Group(),
    head = new T.Bone(),
    face = new T.Object3D();
  head.name = "head";
  root.add(head, face);
  face.morphTargetDictionary = {
    Smile: 0,
    close25: 1,
    close50: 2,
    close75: 3,
    close100: 4,
    Unknown: 5,
  };
  const base = [0.1, 0.4, 0, 0, 0, 0.7];
  face.morphTargetInfluences = [...base];
  const layer = api.performanceLayer(root);
  for (let i = 0; i < 120; i++) {
    layer.apply({ ...api.acting(start(), 0), blink: 0.625, smile: 0.65 });
    assert.deepEqual(face.morphTargetInfluences, [0.65, 0, 0.5, 0.5, 0, 0.7]);
    assert.notEqual(head.quaternion.y, 0);
    layer.restore();
    assert.deepEqual(face.morphTargetInfluences, base);
    assert.ok(head.quaternion.equals(new T.Quaternion()));
  }
  assert.doesNotThrow(() =>
    api.performanceLayer(new T.Group()).apply(api.acting(start(), 1)),
  );
});
test("Relief follows a rescue, surprise follows a warning, without mutating a shared snapshot", () => {
  const a = start();
  a.age = 500;
  a.dock.rescueAt = 410;
  a.dock.gallery = { phase: "crack", age: 31 };
  const initial = structuredClone(a);
  assert.ok(api.acting(a, 0).smile > 0.7);
  assert.ok(api.acting(a, 1).shock > 0.95);
  assert.deepEqual(a, initial);
});
for (const low of [true, false])
  test(
    "Pinned scarf, independent material cleanup, no drift on repeated frames " +
      low,
    () => {
      const root = new T.Group(),
        chest = new T.Bone(),
        hair = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
      chest.name = "chest";
      hair.name = "Gece_Cift_Topuz_Dogal";
      root.add(chest, hair);
      const hook = hair.material.onBeforeCompile;
      const tie = api.keepsake(root, 0, low);
      const group = chest.children[0],
        vertices = group.children[2].geometry.attributes.position.array;
      const a = start(),
        p = { vx: 0, vz: 0 };
      tie.update(a, p);
      const old = vertices.slice();
      a.age += 5;
      p.vx = 6;
      tie.update(a, p);
      assert.deepEqual(vertices.slice(0, 9), old.slice(0, 9));
      assert.notDeepEqual(vertices, old);
      const snapshot = vertices.slice();
      tie.update(a, p);
      assert.deepEqual(vertices, snapshot);
      tie.hide();
      assert.equal(group.visible, false);
      tie.dispose();
      assert.equal(chest.children.length, 0);
      assert.equal(hair.material.onBeforeCompile, hook);
    },
  );
test("The natural blink takes over as soon as an authored blink ends", () => {
  const a = start();
  a.age = 44;
  const c = api.acting(a, 0);
  assert.equal(c.blink, 0);
  const root = new T.Group(),
    mesh = new T.Object3D();
  mesh.morphTargetDictionary = {
    Blink25: 0,
    Blink50: 1,
    Blink75: 2,
    Blink100: 3,
  };
  mesh.morphTargetInfluences = [0, 0.8, 0.2, 0];
  root.add(mesh);
  api.performanceLayer(root).apply(c);
  assert.deepEqual(mesh.morphTargetInfluences, [0, 0.8, 0.2, 0]);
});
test("Camera and performance do not require optional face or wardrobe assets", () => {
  const root = new T.Group(),
    state = start();
  assert.equal(api.keepsake(root, 1, false), null);
  const camera = new T.PerspectiveCamera(59, 0.42, 0.055, 120);
  for (let tick = 0; tick < 53; tick++) {
    state.age = tick;
    assert.ok(api.portrait(camera, state, { x: 1.3, z: 14, y: 0 }, 1));
    assert.ok(camera.position.toArray().every(Number.isFinite));
    assert.ok(camera.quaternion.toArray().every(Number.isFinite));
  }
});
