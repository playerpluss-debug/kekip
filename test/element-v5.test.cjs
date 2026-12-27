const { test, beforeEach } = require("node:test"),
  a = require("node:assert/strict");
let s, p, q, tick, follow, camera, keyboard, views;
beforeEach(async () => {
  const m = await import("../public/element/v5/world.mjs");
  ({ tick, follow, camera } = m);
  ({ keyboard, views } = await import("../public/element/v5/keys.mjs"));
  s = m.world();
  [p, q] = s.players;
});
function run(n, x = 0, z = 0) {
  while (n--) tick(s, [{ x, z }]);
}
test("east", () => {
  run(32, 1);
  a.ok(p.x > 1);
});
test("north", () => {
  run(32, 0, -1);
  a.ok(p.z < 12);
});
test("diagonal", () => {
  run(15, 1, -1);
  a.ok(Math.abs(Math.hypot(p.vx, p.vz) - 5.6) < 1e-7);
});
test("braking", () => {
  run(15, 1);
  run(8);
  a.equal(p.vx, 0);
});
test("jump arc", () => {
  tick(s, [{ jump: true }]);
  run(20);
  a.ok(p.y > 1.3);
  run(25);
  a.equal(p.y, 0);
  a.ok(p.land);
});
test("coyote", () => {
  p.floor = null;
  p.y = 0.1;
  run(2);
  tick(s, [{ jump: true }]);
  a.ok(p.vy > 7);
});
test("buffer", () => {
  Object.assign(p, { y: 0.06, vy: -4, grace: 0, floor: null });
  tick(s, [{ jump: true }]);
  run(1);
  a.ok(p.vy > 7);
});
test("store wall", () => {
  run(100, 0, -1);
  a.ok(p.z > 8.78 && p.z < 8.8);
});
test("slide past corner", () => {
  run(80, 0, -1);
  run(42, 1, -1);
  a.ok(p.z < 8 && p.x > 0);
});
test("ceiling", () => {
  p.z = -4;
  tick(s, [{ jump: true }]);
  run(18);
  a.ok(p.y <= 1.25 && p.vy < 0);
});
test("stacked routes", () => {
  p.z = q.z = -4;
  q.y = 3.6;
  run(60);
  a.equal(p.floor, "pass");
  a.equal(q.floor, "bridge");
});
test("west approach", () => {
  Object.assign(p, { x: -11.65, z: 1 });
  run(53, 0, -1);
  a.equal(p.floor, "ramp");
  run(95, 1);
  a.equal(p.floor, "bridge");
});
test("steps up", () => {
  Object.assign(p, { x: 12, z: -4 });
  run(100, -1);
  a.equal(p.y, 3.6);
});
test("steps down", () => {
  Object.assign(p, { x: 3, z: -4, y: 3.6 });
  run(103, 1);
  a.equal(p.floor, "east");
});
test("two riders", () => {
  for (const v of s.players) Object.assign(v, { z: s.raft.z, floor: "raft" });
  run(180);
  for (const v of s.players) a.ok(v.z < -12.5 && v.floor === "raft");
});
test("respawn only fallen player", () => {
  p.y = -3;
  q.z = 12;
  run(1);
  a.equal(p.deaths, 1);
  a.equal(q.z, 12);
});
test("fast landing", () => {
  Object.assign(p, { y: 0.11, vy: -32, floor: null });
  run(1);
  a.equal(p.y, 0);
});
test("opposed keys", () => {
  tick(s, [{ x: 1 }, { x: -1 }]);
  a.ok(p.vx > 0 && q.vx < 0);
});
test("persistent split after crossing", () => {
  run(35, 1);
  a.ok(p.x > q.x);
  a.deepEqual(views(800, 600), [
    [0, 0, 400, 600],
    [1, 400, 400, 600],
  ]);
});
test("odd resize", () => {
  a.deepEqual(views(961, 600)[1], [1, 480, 481, 600]);
});
test("local device view", () =>
  a.deepEqual(views(900, 600, 1), [[1, 0, 900, 600]]));
test("turn independent", () => {
  const c = camera(p),
    d = camera(q);
  follow(c, p, [], 1);
  a.equal(d.yaw, 0);
  a.ok(c.yaw > 0);
});
test("center east", () => {
  const c = camera(p);
  p.heading = Math.PI / 2;
  follow(c, p, [], 0, true);
  a.ok(c.eye[0] < p.x - 4);
});
test("boom shortens then eases out", () => {
  p.z = 2.3;
  const c = camera(p);
  follow(c, p, s.solids);
  a.ok(c.d < 1.2);
  const d = c.d;
  follow(c, p, []);
  a.ok(c.d > d && c.d < 2);
});
test("render state independent", () => {
  const snapshot = JSON.stringify(s);
  follow(camera(p), p, s.solids, 1);
  a.equal(JSON.stringify(s), snapshot);
});
function device() {
  const el = new EventTarget(),
    k = keyboard(el);
  return [
    k,
    (code, type = "keydown") =>
      el.dispatchEvent(Object.assign(new Event(type), { code })),
  ];
}
test("jump edge and separate seats", () => {
  const [k, send] = device();
  send("Space");
  send("ArrowUp");
  a.ok(k.read(camera(p)).jump);
  a.ok(!k.read(camera(p)).jump);
  a.equal(k.read(camera(q)).z, -1);
});
test("blur clears pending and held", () => {
  const [k, send] = device();
  send("KeyW");
  send("Space");
  send("", "blur");
  const v = k.read(camera(p));
  a.ok(!v.jump && !v.z);
});
test("dispose detaches", () => {
  const [k, send] = device();
  k.dispose();
  send("KeyW");
  a.equal(k.read(camera(p)).z, 0);
});
test("camera relative forward", () => {
  const [k, send] = device();
  send("KeyW");
  a.equal(k.read({ seat: 0, yaw: Math.PI / 2 }).x, 1);
});
test("20 minute deterministic stability", () => {
  for (let i = 0; i < 72000; i++)
    tick(s, [{ x: Math.sin(i / 90), z: Math.cos(i / 70), jump: i % 91 === 0 }]);
  a.ok(Number.isFinite(p.y + p.x + p.z));
  a.equal(q.z, 14);
});
test("Turkish punctuation releases even with shift held", () => {
  const el = new EventTarget(),
    k = keyboard(el);
  function press(type, key) {
    el.dispatchEvent(
      Object.assign(new Event(type), { code: "Backslash", key }),
    );
  }
  press("keydown", ",");
  a.equal(k.read(camera(q)).turn, -1);
  press("keyup", ";");
  a.equal(k.read(camera(q)).turn, 0);
});
test("raft to lighthouse and around both sides", () => {
  Object.assign(p, { x: 1, z: s.raft.z, floor: "raft" });
  run(170);
  tick(s, [{ jump: true, z: -1 }]);
  run(119, 0, -1);
  run(10);
  a.equal(p.floor, "island");
  a.equal(p.deaths, 0);
  run(90, 1);
  run(10);
  a.ok(p.x > 7.3);
  run(82, 0, 1);
  run(10);
  run(95, -1);
  a.equal(p.deaths, 0);
  a.ok(p.x < 2.7);
});
