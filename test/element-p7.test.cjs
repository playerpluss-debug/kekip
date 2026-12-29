const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = (name) => import("../public/element/v5/" + name + ".mjs");

test("Wind is continuous and travels across the two views", async () => {
  const { breeze } = await load("wind");
  for (let i = 0; i < 600; i++) {
    const t = i / 60;
    assert.ok(Math.abs(breeze(t, 0, 0)) <= 1);
    assert.ok(Math.abs(breeze(t + 0.51, 10, 0) - breeze(t, 0, 0)) < 1e-12);
    assert.ok(Math.abs(breeze(t, 0, 0) - breeze(t + 0.016, 0, 0)) < 0.08);
  }
});
test("Lens alignment gives staggered nods and the beacon blink ends", async () => {
  const { acting } = await load("performance");
  const pose = (age, i) =>
    acting({ age, chapter: 12, dock: { alignedAt: 300, litAt: 420 } }, i);
  assert.ok(pose(323, 0).nod > pose(323, 1).nod);
  assert.ok(pose(334, 1).nod > pose(334, 0).nod);
  assert.ok(pose(432, 0).blink > 0.9);
  assert.equal(pose(452, 0).blink, 0);
  assert.equal(pose(452, 1).nod, 0);
});
test("Loading counts completed steps in either actor order and stops on failure", async () => {
  const { departure } = await load("departure");
  for (const order of [
    ["Gece", "Gölge"],
    ["Gölge", "Gece"],
  ]) {
    const progress = { max: 5 },
      label = {},
      status = {};
    const panel = {
      hidden: true,
      querySelector: (s) => (s === "progress" ? progress : label),
    };
    const step = departure(panel, status);
    ["context", "engine", ...order, "frame"].forEach((name, i) => {
      step(name, name);
      assert.equal(progress.value, i + 1);
      assert.equal(status.textContent, name);
    });
    panel.hidden = true;
    step("late", "late");
    assert.equal(status.textContent, "frame");
  }
});
