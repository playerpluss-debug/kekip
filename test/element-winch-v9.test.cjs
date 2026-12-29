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
  run(60, [{}, {}]);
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
