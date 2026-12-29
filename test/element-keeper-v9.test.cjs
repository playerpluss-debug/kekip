const test = require("node:test"),
  assert = require("node:assert/strict");
async function run(fire = 0) {
  const api = Object.assign(
    {},
    ...(await Promise.all(
      ["world", "story", "passage", "keeper"].map(
        (n) => import("../public/element/v5/" + n + ".mjs"),
      ),
    )),
  );
  const { pilot } = await import("./tide-pilot.mjs");
  const s = api.story(api.world(), 4 + fire);
  api.board(s);
  const b = s.tale.skiff;
  Object.assign(b, { index: 11, d: 0.01, x: 1, medals: 7, lights: 2 });
  const step = (inputs = [{}, {}]) => api.sail(s, inputs);
  step();
  const r = b.prism,
    k = r.keeper;
  function reach(target) {
    for (let j = 0; j < 800 && k.phase !== target; j++)
      step([pilot(s, 0), pilot(s, 1)]);
    assert.equal(k.phase, target);
  }
  return { s, b, r, k, step, reach, api };
}
for (const fire of [0, 1])
  test("Recover each rescue stage, fire " + fire, async () => {
    const { s, b, r, k, step, reach, api } = await run(fire);
    for (const input of [
      [{}, { x: -1 }],
      [{ use: true }, {}],
    ]) {
      while (k.phase === "hook") step(input);
      assert.equal(k.phase, "recoil");
      reach("hook");
    }
    assert.equal(api.deadline(k), 244);
    reach("brake");
    const heat = [{}, {}];
    heat[fire].use = true;
    while (k.phase === "brake") step(heat);
    assert.equal(k.phase, "vent");
    assert.equal(r.step, 1);
    reach("wave");
    while (k.phase === "wave") step([{ jump: true }, {}]);
    assert.equal(k.phase, "wash");
    assert.equal(r.step, 2);
    reach("align");
    for (let i = 0; i < 100; i++) step();
    assert.equal(k.phase, "align");
    reach("pull");
    for (let i = 0; i < 80; i++) step();
    step([{ press: true }, {}]);
    for (let i = 0; i < 56; i++) step();
    step([{}, { press: true }]);
    assert.equal(k.pulls, 0);
    for (let i = 0; i < 80; i++) step();
    for (let i = 0; i < 85; i++)
      step([
        { press: true, use: true },
        { press: true, use: true },
      ]);
    assert.equal(k.pulls, 1);
    reach("free");
    assert.equal(k.pulls, 2);
    assert.equal(r.step, 3);
    assert.equal(b.medals, 7);
    assert.equal(b.lights, 2);
    assert.equal(s.tale.falls, 4);
    const beat = s.tale.beat;
    for (let i = 0; i < 113; i++) assert.equal(step(), false);
    assert.equal(s.tale.beat, beat);
    api.tick(s, [{}, {}]);
    // Initial look delay is bypassed when a normal crossing has already started.
    s.tale.age = 120;
    api.tick(s, [{}, {}]);
    assert.equal(s.tale.chapter, 13);
    const cave = s.tale;
    for (let i = 0; i < 150; i++) api.tick(s, [{}, {}]);
    assert.equal(s.tale, cave);
  });
test("Compare original three alignments with rescue using the same pilot", async () => {
  for (const old of [true, false]) {
    const { s, b, r, step } = await run();
    if (old) delete r.keeper;
    const { pilot } = await import("./tide-pilot.mjs");
    let t = 0;
    for (; t < 1200; t++) if (step([pilot(s, 0), pilot(s, 1)])) break;
    assert.ok(t < 1200);
    assert.equal(r.step, 3);
    console.log(old ? "Lenses" : "Rescue", t + 1);
  }
});
