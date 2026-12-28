const test = require("node:test");
const assert = require("node:assert/strict");
async function setup() {
  const { world, camera, follow } =
    await import("../public/element/v5/world.mjs");
  const s = world(),
    p = s.players[0],
    c = camera(p);
  return { s, p, c, follow };
}
test("drag, wheel and recenter stay local and respect limits", async () => {
  const { p, c, follow } = await setup();
  for (let i = 0; i < 45; i++)
    follow(c, p, [], 0, false, i ? {} : { pitch: 8, yaw: 1, zoom: -10 });
  assert.ok(Math.abs(c.yaw - 1) < 0.001);
  assert.equal(c.pitch, 0.95);
  assert.equal(c.zoom, 2.6);
  assert.ok(c.d >= 2.6 && c.d < 2.65);
  follow(c, p, [], 0, true);
  assert.equal(c.pitch, 0.245);
  assert.equal(c.yaw, 0);
  assert.equal(c.zoom, 5.3);
});
test("close wall lifts camera but never through a roof", async () => {
  const { p, c, s, follow } = await setup();
  Object.assign(p, { x: -3, z: 8.8 });
  Object.assign(c, { x: p.x, z: p.z, yaw: Math.PI });
  follow(c, p, s.solids);
  assert.ok(c.eye[1] > 3 && c.eye[2] > 8.5);
  const roof = { x: -3, z: 8.8, y: 2.7, h: 0.4, d: 4, w: 4, slope: 0 };
  follow(c, p, [...s.solids, roof]);
  assert.ok(c.eye[1] < 2.3 && c.eye[1] > 1.8);
  const before = c.d;
  follow(c, p, []);
  assert.ok(c.d > before && c.d - before <= 0.106);
});
test("a thin obstacle and slanted surface stop the camera", async () => {
  const { p, c, follow } = await setup();
  for (const slope of [0, 0.45]) {
    c.d = 5.3;
    follow(c, p, [{ x: p.x, z: p.z + 2, y: 2, w: 4, d: 0.01, h: 0.25, slope }]);
    assert.ok(c.d > 1.7 && c.d < 2);
  }
});
test("respawn clears momentum and keyboard release eases to rest", async () => {
  const { p, c, follow } = await setup();
  follow(c, p, [], 1);
  const v = c.angular;
  follow(c, p, []);
  assert.ok(c.angular > 0 && c.angular < v);
  follow(c, p, [], 0, false, { pitch: 0.4, yaw: 2 });
  p.deaths++;
  follow(c, p, []);
  assert.equal(c.pendingYaw, 0);
  assert.equal(c.yaw, 0);
  assert.equal(c.pitch, 0.245);
});

test("online right seat uses full canvas, loses drag on blur and detaches on abort", async () => {
  const { look } = await import("../public/element/v5/look.mjs");
  global.window = new EventTarget();
  global.document = new EventTarget();
  try {
    const el = new EventTarget(),
      stop = new AbortController();
    el.getBoundingClientRect = () => ({left:0,width:840});
    el.setPointerCapture = () => {};
    const input = look(el, 1, stop.signal);
    const emit = (type, clientX) =>
      el.dispatchEvent(
        Object.assign(new Event(type), {
          pointerId: 1,
          button: 0,
          clientX,
          clientY: 40,
        }),
      );
    emit("pointerdown", 4);
    emit("pointermove", 90);
    assert.ok(input.read(1).yaw > 0);
    assert.deepEqual(input.read(0), {});
    window.dispatchEvent(new Event("blur"));
    emit("pointermove", 110);
    assert.deepEqual(input.read(1), {});
    stop.abort();
    emit("pointerdown", 30);
    emit("pointermove", 90);
    assert.deepEqual(input.read(1), {});
  } finally {
    delete global.window;
    delete global.document;
  }
});
