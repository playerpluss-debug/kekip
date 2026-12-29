const { test } = require("node:test");
const assert = require("node:assert/strict");
const T = require("three");
const fx = import("../public/element/v5/elements.mjs");
function setup() {
  const scene = new T.Scene();
  const actors = [0, 1].map((i) => {
    const root = new T.Group();
    root.position.x = i * 3;
    for (const side of ["L", "R"]) {
      const wrist = new T.Bone();
      wrist.name = "wrist_" + side;
      wrist.position.set(side === "L" ? -0.31 : 0.31, 0.67, 0);
      root.add(wrist);
    }
    scene.add(root);
    return { root };
  });
  const s = {
    t: 100,
    tale: { chapter: 12, age: 100, fire: 0, dock: {} },
    players: [{}, {}],
  };
  return { scene, actors, s };
}
for (const low of [false, true])
  test(
    "Wrist FX follow both roles, swaps and recovery, low=" + low,
    async () => {
      const { scene, actors, s } = setup();
      const draw = (await fx).elements(scene, actors, low);
      const sample = () => {
        draw(s, 0);
        draw(s, 1);
      };
      const hands = scene.children.filter((o) => o.material?.uniforms?.heat);
      sample();
      assert.equal(hands.length, 4);
      const heat = () => hands.map((m) => m.material.uniforms.heat.value);
      assert.deepEqual(heat(), [1, 1, 0, 0]);
      assert.equal(
        scene.children.filter((m) => m.isPointLight).length,
        low ? 0 : 2,
      );
      s.tale.fire = 1;
      s.t++;
      actors[0].root.position.x = 35;
      sample();
      assert.deepEqual(heat(), [0, 0, 1, 1]);
      assert.ok(hands[0].position.x > 34);
      s.players[1].swim = true;
      s.t = 2;
      sample();
      assert.equal(hands[3].visible, false);
      s.players[1].swim = false;
      sample();
      assert.equal(hands[3].visible, true);
      for (const m of scene.children) {
        if (m.isInstancedMesh)
          assert.ok(m.instanceMatrix.array.every(Number.isFinite));
        if (m.geometry)
          assert.ok(
            m.geometry.attributes.position.array.every(Number.isFinite),
          );
      }
    },
  );
test("Winch charge is seat specific, dashing peaks", async () => {
  const { s } = setup(),
    { stateFor } = await fx;
  s.tale.dock.winch = { active: 1, heat: 24, water: 34 };
  assert.equal(stateFor(s, 0).strength, 0.5);
  assert.equal(stateFor(s, 1).strength, 0);
  s.players[1].dash = 1;
  assert.equal(stateFor(s, 1).strength, 1);
});
test("Landing and relay guidance use inlays without torus geometry", async () => {
  const { inlay } = await import("../public/element/v5/inlay.mjs");
  const out = [];
  inlay((...args) => out.push(args), 0, 0.1, 0, 1.5, 0xffcc88);
  assert.ok(out.length && out.every(([id]) => id === "box"));
});
