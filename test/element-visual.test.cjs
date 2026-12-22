const test = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../public/element/engine.js");
const story = require("../public/element/story.js");
const { PerspectiveCamera, Group } = require("three");

test("All seven films keep the speaker in frame and leave simulation untouched", async () => {
  globalThis.TempleStory = story;
  const { direct, frame } = await import("../public/element/direction.mjs");
  for (const [cut, len] of Object.entries(story.lengths)) {
    const s = story.start(engine.start(0, 1));
    s.story.cut = cut;
    for (let age = 0; age < len; age += 7) {
      s.story.age = age;
      const before = JSON.stringify(s);
      const d = direct(s);
      for (const aspect of [0.55, 1.77, 2.16]) {
        const c = new PerspectiveCamera(39, aspect, 0.05, 115);
        c.position.set(0, 3, 14);
        frame(c, d, 0, 1, true);
        c.updateMatrixWorld();
        for (const [i, a] of d.actors.entries()) {
          const eye = a.pos.clone();
          eye.y += 1.46;
          eye.project(c);
          assert.ok(eye.toArray().every(Number.isFinite));
          if ((i === d.who || d.who === 2) && d.elapsed >= 50 && d.out > 0.97) {
            assert.ok(
              Math.abs(eye.x) < 0.96 && Math.abs(eye.y) < 0.96,
              cut + " " + age + " " + aspect + " " + eye.toArray(),
            );
          }
        }
      }
      assert.equal(JSON.stringify(s), before);
    }
  }
  delete globalThis.TempleStory;
});
test("Element layers share shader programs and have valid projection geometry", async () => {
  const { patch } = await import("../public/element/tides.mjs");
  const g = new Group();
  for (const kind of [
    "jet",
    "fire",
    "vapor",
    "surge",
    "torch",
    "prism",
    "spray",
    "veil",
    "flash",
    "cinder",
    "shaft",
    "sea",
    "fall",
  ]) {
    const a = patch(g, kind, 1, 2, 0, 0, 0),
      b = patch(g, kind, 2, 1, 0, 0, 0);
    assert.equal(a.material, b.material);
    assert.doesNotMatch(a.material.fragmentShader, /undefined/);
    assert.equal(a.material.depthWrite, false);
    a.geometry.computeBoundingSphere();
    assert.ok(a.geometry.boundingSphere.radius > 0);
  }
});
