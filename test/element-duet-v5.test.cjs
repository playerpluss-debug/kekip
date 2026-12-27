const { test, before } = require("node:test");
const a = require("node:assert/strict");
let course, tick, world, camera, follow;
before(async () => {
  ({ course } = await import("../public/element/v5/duet.mjs"));
  ({ tick, world, camera, follow } =
    await import("../public/element/v5/world.mjs"));
});
function game(f = 0) {
  const s = course(world(), f),
    d = s.duet;
  function run(keys = "", n = 1, stop = 10) {
    for (let t = 0; t < n + stop; t++)
      tick(
        s,
        s.players.map((p, i) => {
          const k = t < n ? keys : "",
            use = k.includes(i === d.fire ? "F" : "W");
          return {
            x: +k.includes("d") - k.includes("a"),
            z: -k.includes("w"),
            use,
            press: use && !t,
          };
        }),
      );
  }
  function steam() {
    run("W", 30, 0);
    run("FW", 65);
  }
  function cast() {
    run("F", 40, 0);
    run("FW");
  }
  function lever() {
    steam();
    cast();
    cast();
    cast();
    run("a", 12);
    run("w", 58);
    run("a", 17);
    run("w", 62);
    run("a", 17);
  }
  function launch() {
    run("F", 38, 0);
    run("FW", 85);
  }
  function cross() {
    run("W");
    for (const [x, z, n] of [
      [1, 0, 23],
      [0, 0, 10],
      [0, -1, 98],
      [0, 0, 10],
    ])
      for (let t = 0; t < n; t++)
        tick(
          s,
          s.players.map((_, i) => (i === f ? { x, z } : {})),
        );
  }
  return { s, d, run, steam, cast, lever, launch, cross };
}
for (const f of [0, 1]) {
  test(
    "both powers complete the whole course without teleporting, fire seat " + f,
    () => {
      const { s, d, lever, launch, cross, cast, steam } = game(f);
      lever();
      a.equal(d.stage, 2);
      launch();
      a.equal(s.players[1 - f].floor, "catch");
      a.equal(s.players[f].floor, "lever");
      a.ok(!d.rope);
      cross();
      a.equal(d.stage, 3);
      a.equal(s.solids.filter((b) => b.id === "rope").length, 1);
      cast();
      steam();
      a.equal(d.stage, 4);
      for (const p of s.players) {
        a.equal(p.deaths, 0);
        a.equal(p.floor, "island");
        const c = camera(p);
        follow(c, p, s.solids);
        a.ok(c.d > 4);
      }
    },
  );
  test("no unattended partner " + f, () => {
    const { s, d } = game(f);
    for (let i = 0; i < 900; i++)
      tick(
        s,
        s.players.map((_, j) =>
          j === f
            ? {
                use: true,
                press: i % 40 === 0,
                swap: i % 120 === 0,
                jump: i % 60 === 0,
              }
            : {},
        ),
      );
    a.equal(d.stage, 0);
    a.ok(!d.lifted);
  });
}
test("swapping resets charge but preserves seats and cameras", () => {
  const { s, d, run } = game();
  run("W", 26, 0);
  const views = s.players.map(camera);
  tick(s, [{ swap: true }, { swap: true }]);
  a.equal(d.fire, 1);
  a.equal(d.charge, 0);
  s.players.forEach((p, i) => a.deepEqual(camera(p), views[i]));
  tick(s, [{ swap: true }]);
  a.equal(d.fire, 1);
});
test("holding both buttons does not automatically launch", () => {
  const { s, d, run } = game();
  run("FW", 240);
  a.equal(d.stage, 0);
  a.ok(!s.players[0].flight);
});
test("early cooling discards molten metal, next cycle works", () => {
  const { s, d, steam, cast, run } = game();
  steam();
  run("FW");
  a.equal(d.count, 0);
  a.ok(d.miss);
  cast();
  a.equal(d.count, 1);
  a.equal(s.solids.filter((b) => b.id === "cast1").length, 1);
});
test("missed pour times out", () => {
  const { d, steam, run } = game();
  steam();
  run("F", 69, 0);
  a.ok(d.miss);
  a.equal(d.count, 0);
});
test("no passive casts with continuous holds", () => {
  const { d, steam, run } = game();
  steam();
  run("FW", 500);
  a.equal(d.count, 0);
});
test("leaving a pad interrupts metal flow", () => {
  const { d, steam, run } = game();
  steam();
  run("Fd", 25, 0);
  a.equal(d.clock, 0);
});
test("no launch without tension", () => {
  const { d, lever, run } = game();
  lever();
  run("W");
  a.ok(!d.launched && !d.rope);
});
test("midflight swap cannot orphan a passenger", () => {
  const { s, d, lever, run } = game();
  lever();
  run("F", 40, 0);
  run("FW", 1, 0);
  tick(s, [{ swap: true }]);
  a.equal(d.fire, 0);
});
test("falling before rope recovers the lever", () => {
  const { s, lever, launch, d } = game();
  lever();
  launch();
  s.players[1].y = -4;
  tick(s);
  a.equal(s.players[1].floor, "lever");
  a.ok(!d.launched);
  launch();
  a.equal(s.players[1].floor, "catch");
});
test("return path survives a fall", () => {
  const { s, d, lever, launch, run } = game();
  lever();
  launch();
  run("W");
  s.players[0].y = -5;
  tick(s);
  a.ok(d.rope);
  a.equal(s.players[0].floor, "lever");
  a.equal(s.players[1].floor, "catch");
});
test("final steam requires fresh metal", () => {
  const { d, lever, launch, cross, cast, steam, run } = game();
  lever();
  launch();
  cross();
  steam();
  a.equal(d.stage, 3);
  cast();
  run("", 320);
  a.equal(d.count, 0);
  steam();
  a.equal(d.stage, 3);
});
test("free play has no duet mutation", () => {
  const s = world();
  tick(s, [{ use: true, swap: true }]);
  a.ok(!s.duet);
  a.ok(s.solids.some((b) => b.id === "store"));
});
