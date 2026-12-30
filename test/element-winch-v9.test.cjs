const test = require("node:test"),
  assert = require("node:assert/strict");
const base = "../public/element/v5/";
async function setup() {
  const { story } = await import(base + "story.mjs"),
    { world } = await import(base + "world.mjs");
  const s = story(world(), 4);
  s.tale.age = 100;
  return s;
}
test("Winch drains, requires overlap and latches across snapshot restore", async () => {
  const { winchTick } = await import(base + "winch.mjs");
  const { tale: a, players: P } = await setup();
  P.forEach((p, i) => Object.assign(p, { x: i ? -3 : 3, z: 10 }));
  const hold = { use: true };
  function run(n, K) {
    while (n--) winchTick(a, P, K, () => {});
  }
  run(90, [hold, {}]);
  assert.equal(a.dock.winch.turn, 0);
  assert.equal(a.dock.winch.jammed,true);
  run(60, [{}, {}]);
  assert.equal(a.dock.winch.jammed,true);
  run(24, [{}, hold]);
  assert.equal(a.dock.winch.jammed,false);
  assert.equal(a.dock.winch.heat, 0);
  run(64, [hold, hold]);
  assert.equal(a.dock.winch.open, false);
  a.dock = JSON.parse(JSON.stringify(a.dock));
  run(1, [hold, hold]);
  run(90, [{}, {}]);
  assert.equal(a.dock.winch.open, true);
});
test("Bell switches leader and grants one photo", async () => {
  const { winchTick } = await import(base + "winch.mjs");
  const { tale: a, players: P } = await setup();
  P.forEach((p) => Object.assign(p, { x: 5, z: 15 }));
  let photos = 0;
  for (const i of [0, 1, 1, 0, 0])
    for (let j = 0; j < 3; j++) {
      a.age += 20;
      winchTick(a, P, [{ press: i === 0 }, { press: i === 1 }], (_, event) => {
        if (event === "portrait") photos++;
      });
    }
  assert.equal(photos, 1);
  assert.ok(a.dock.photo);
});
for (const gap of [4.99, 5, 5.01, 7.99, 8, 8.01])
  test("Rescue edge " + gap, async () => {
    const s = await setup(),
      { tideTick } = await import(base + "tide.mjs");
    const [p, q] = s.players;
    Object.assign(p, { x: 0, z: 5 });
    Object.assign(q, { x: 0, z: 5 - gap, y: -0.6, vy: -1, floor: null });
    tideTick(s, [{ use: true }, {}]);
    assert.equal(
      q.ride?.kind,
      gap <= 5 ? "save" : gap <= 8 ? "float" : undefined,
    );
    assert.equal(!!q.ride?.buoy, gap > 5 && gap <= 8);
  });
test("Gantry transforms remain finite throughout lift", async () => {
  const { gantry } = await import(base + "gantry.mjs");
  function check(...args) {
    assert.ok(args.flat().every(Number.isFinite));
  }
  const draw = gantry({
    put: (id, ...v) => check(...v),
    paintRing: check,
    rod: check,
  });
  for (let turn = 0; turn <= 30; turn++)
    draw({ winch: { heat: 48, water: 48, turn } }, turn / 60);
});
test("Opening releases immediately on movement and stays released", async () => {
  const s = await setup(),
    { tideTick } = await import(base + "tide.mjs");
  s.tale.age = 0;
  assert.equal(tideTick(s, [{ z: -1 }, {}])[0].z, -1);
  assert.equal(tideTick(s, [{ x: 0.1 }, {}])[0].x, 0.1);
});
test("Leaving both bells clears the recording and never grants a photo", async () => {
  const { winchTick } = await import(base + "winch.mjs");
  const { tale: a, players: P } = await setup();
  P[0].x = 5;
  P[0].z = 15;
  winchTick(a, P, [{ press: true }, {}], () => {});
  assert.equal(a.dock.echo.notes.length, 1);
  P[0].x = 0;
  winchTick(a, P, [{}, {}], () => {});
  assert.ok(!a.dock.echo && !a.dock.photo);
});
test("Locked net rejects shoulder pickup even if both hold use", async () => {
  const s = await setup(),
    { tideTick } = await import(base + "tide.mjs");
  for (const p of s.players) p.x = 0;
  tideTick(s, [{ use: true }, { use: true }]);
  assert.equal(s.tale.carry, -1);
});
test("Loaded ankle compensation is visual, bounded and one-shot", async () => {
  const T = require("three"),
    { supportFoot } = await import(base + "footing.mjs");
  const root = new T.Group();
  for (const side of ["L", "R"]) {
    const b = new T.Bone();
    b.name = "ankle_" + side;
    root.add(b);
  }
  const solver = supportFoot(root),
    p = { y: 0, floor: "jetty" };
  solver.sample(p, { action: "winch" });
  root.children.forEach((b) => (b.position.y = 0.05));
  solver.plant();
  solver.plant();
  assert.equal(root.position.y, -0.05);
  assert.equal(p.y, 0);
});
test("Canvas is pinned, animates, and leaves the next chapter", async () => {
  const T = require("three"),
    { rigging } = await import(base + "rigging.mjs");
  for (const low of [true, false]) {
    const scene = new T.Scene(),
      update = rigging(scene, low);
    const group = scene.children[0],
      pos = group.children[0].geometry.attributes.position;
    update({ chapter: 12 }, 0);
    const top = pos.getZ(0),
      bottom = pos.getZ(pos.count - 1);
    update({ chapter: 12 }, 1);
    assert.equal(pos.getZ(0), top);
    assert.notEqual(pos.getZ(pos.count - 1), bottom);
    update({ chapter: 13 }, 2);
    assert.equal(group.visible, false);
  }
});
