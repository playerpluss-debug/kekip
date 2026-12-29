const { test } = require("node:test");
const assert = require("node:assert/strict");
const T = require("three");
const craft = import("../public/element/v5/craft.mjs");
const cinema = import("../public/element/v5/cinema.mjs");
test("Bounded rendering, portrait and two views", async () => {
  const { frameSize } = await cinema;
  assert.deepEqual(frameSize(480, 500, 1), [480, 500]);
  for (const [w, h] of [
    [2160, 3840],
    [3840, 2160],
    [4096, 900],
    [1, 1],
  ]) {
    const [x, y] = frameSize(w, h, 1.35);
    assert.ok(x >= 1 && y >= 1 && Math.max(x, y) <= 2048 && x * y < 1452000);
  }
});
test("Devices lacking floating point support keep direct rendering", async () => {
  const api = await cinema;
  assert.equal(
    api.cinema({ getContext: () => ({ getExtension: () => null }) }),
    null,
  );
});
test("Cedar fans have finite normals, lower geometry budget on mobile", async () => {
  const { cedar } = await craft;
  const a = cedar(false),
    b = cedar(true);
  assert.ok(a.attributes.position.count > b.attributes.position.count);
  for (const g of [a, b]) {
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
    assert.equal(g.attributes.color.count, g.attributes.position.count);
  }
});
test("Flock animation stays in sync across camera passes", async () => {
  const { gulls } = await craft;
  const scene = new T.Scene(),
    update = gulls(scene, false);
  update(true, 3);
  const mesh = scene.children[0],
    p = mesh.geometry.attributes.position;
  const a = p.array.slice();
  update(true, 3);
  assert.deepEqual(a, p.array);
  update(true, 4);
  assert.notDeepEqual(a, p.array);
  update(false, 4);
  assert.equal(mesh.visible, false);
});
