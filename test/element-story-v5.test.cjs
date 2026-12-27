const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let world, tick, story, deck, pilot, reconcile;
const starts = [];
function play(s) {
  tick(s, [pilot(s, 0), pilot(s, 1)]);
}
function until(s, fn) {
  for (let j = 0; j < 42000; j++) {
    if (fn(s.tale)) return;
    play(s);
  }
  assert.fail("Story stalled at " + JSON.stringify(s.tale));
}
before(async () => {
  ({ world, tick } = await import("../public/element/v5/world.mjs"));
  ({ story, deck } = await import("../public/element/v5/story.mjs"));
  ({ pilot } = await import("./iskele-pilot.mjs"));
  ({ reconcile } = await import("../public/element/v5/online.mjs"));
  const s = story(world());
  for (let n = 0; n <= 7; n++) {
    until(s, (a) => a.chapter === n);
    starts.push(structuredClone(s));
  }
});
for (let fire = 0; fire < 2; fire++) {
  test("complete by input alone, starting fire " + fire, () => {
    const s = story(world(), fire);
    until(s, (a) => a.chapter === 7);
    assert.ok(s.players.every((p) => p.deaths === 0));
    assert.equal(s.tale.elapsed, s.t - 1);
    const end = s.tale.elapsed;
    tick(s, [{ swap: true, x: 1 }]);
    assert.equal(s.tale.elapsed, end);
  });
}
test("both players must recover camera", () => {
  const s = structuredClone(starts[0]);
  for (let t = 0; t < 600; t++) tick(s, [pilot(s, 0)]);
  assert.equal(s.tale.chapter, 0);
});
test("optional proposal never gates the camera", () => {
  const s = structuredClone(starts[0]);
  Object.assign(s.players[1], { x: 4, z: 12 });
  tick(s, [{}, { press: true }]);
  assert.ok(s.tale.joke);
  until(s, (a) => a.chapter === 1);
  assert.ok(s.tale.joke);
});
test("first partner releases the bridge, then waits at other end", () => {
  const s = structuredClone(starts[1]);
  until(s, (a) => a.charge === 90);
  assert.ok(s.solids.some((b) => b.id === "plank"));
  tick(s);
  assert.ok(!s.solids.some((b) => b.id === "plank"));
  until(s, (a) => a.phase === 1);
  assert.equal(s.tale.step, 0);
  until(s, (a) => a.step === 1);
  assert.ok(!s.solids.some((b) => b.id === "pier0"));
});
test("moving lift only carries the passenger", () => {
  const s = structuredClone(starts[2]);
  until(s, (a) => a.charge === 50);
  const [first, second] = s.players.map((p) => p.z);
  for (let j = 0; j < 60; j++) play(s);
  assert.equal(s.players[0].z, first);
  assert.ok(s.players[1].z < second);
  assert.equal(s.players[0].y - s.players[1].y, 3.8);
});
test("fall uses the correct side of a completed crossing", () => {
  const s = structuredClone(starts[2]);
  until(s, (a) => a.phase === 1);
  s.players[1].y = -4;
  tick(s);
  assert.equal(s.players[1].floor, "dock1-1");
  assert.equal(s.players[0].deaths, 0);
});
test("network snapshot rebuilds moving solids without trusting previous local geometry", () => {
  for (let n = 0; n < 8; n++) {
    const s = structuredClone(starts[n]);
    for (let i = 0; i < 200; i++) play(s);
    const client = story(world());
    reconcile(
      client,
      JSON.parse(
        JSON.stringify({
          t: s.t,
          players: s.players,
          tale: s.tale,
          extra: [],
          z: s.raft.z,
        }),
      ),
      1,
      0.05,
    );
    assert.deepEqual(client.solids, deck(s.tale));
    assert.equal(client.tale.chapter, s.tale.chapter);
  }
});
test("mill needs a timed release by the correct seat", () => {
  const s = structuredClone(starts[3]);
  until(s, (a) => a.clock === 180);
  for (let j = 0; j < 240; j++) tick(s, [{ use: true }, { use: true }]);
  assert.equal(s.tale.clock, 180);
  tick(s, [{}, { use: true }]);
  assert.equal(s.tale.marks[0], 1);
});
test("boat cannot pass with steering alone", () => {
  const s = structuredClone(starts[4]);
  for (let j = 0; j < 540; j++) tick(s, [pilot(s, 0), {}]);
  assert.equal(s.tale.step, 0);
  assert.ok(s.tale.miss);
  until(s, (a) => a.step === 1);
});
test("boat will not clear a gate with inaccurate aim", () => {
  const s = structuredClone(starts[4]);
  s.tale.clock = 260;
  tick(s, [{}, { press: true }]);
  assert.ok(!s.tale.cleared);
});
test("late joiner gets current lighthouse elevation", () => {
  const s = structuredClone(starts[5]);
  until(s, (a) => a.step === 3);
  assert.equal(s.solids[0].y, 3 * 1.2);
  for (const p of s.players) assert.equal(p.y, s.solids[0].y);
});
test("photo needs a continuous shared pose", () => {
  const s = structuredClone(starts[6]);
  until(s, (a) => a.charge === 150);
  tick(s, [{ use: true }]);
  assert.equal(s.tale.charge, 0);
  until(s, (a) => a.chapter === 7);
});
test("interaction hints use confirmed positions during visual correction", () => {
  const s = structuredClone(starts[0]),
    frame = structuredClone(s);
  frame.players[0].z -= 1.5;
  reconcile(s, { ...frame, z: s.raft.z, extra: [] }, 1, 0.01);
  assert.equal(s.confirmed[0].z, frame.players[0].z);
  assert.notEqual(s.players[0].z, s.confirmed[0].z);
});
test("a disconnected session can serialize and resume mid-lift", () => {
  const s = structuredClone(starts[2]);
  until(s, (a) => a.charge === 95);
  const recovered = JSON.parse(JSON.stringify(s));
  for (let i = 0; i < 360; i++) {
    play(s);
    play(recovered);
  }
  assert.deepEqual(recovered.tale, s.tale);
  assert.deepEqual(recovered.players, s.players);
});
