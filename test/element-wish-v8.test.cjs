const test = require("node:test"),
  assert = require("node:assert/strict");
async function setup(reverse = false) {
  const { pads, wishTick, fillTime, grace } =
    await import("../public/element/v5/wish.mjs");
  const a = { dock: {}, age: 100 };
  const P = pads.map(([x, z], i) => ({
    x,
    z,
    seat: reverse ? 1 - i : i,
    floor: "pierWest",
  }));
  const events = [];
  function step(left = true, right = true, n = 1) {
    while (n--) {
      a.age++;
      wishTick(a, P, [{ use: left }, { use: right }], (_, event) =>
        events.push(event),
      );
    }
    return a.dock.wish;
  }
  return { P, a, step, events, grace, fillTime };
}
for (const reverse of [true, false])
  test(
    "Two distinct pads light once with either seat order " + reverse,
    async () => {
      const { step, fillTime, events, grace, a } = await setup(reverse);
      step(true, true, fillTime);
      step(false, true, grace);
      assert.equal(step(false, false).lit, a.age);
      step(false, false, 120);
      assert.deepEqual(events, ["wish"]);
      assert.ok(!a.gate);
    },
  );
test("Single input, same pad or leaving cannot complete the wish", async () => {
  const { P, step, fillTime } = await setup();
  assert.equal(step(true, false, 120).fill, 0);
  step(true, true, fillTime);
  P[0].floor = null;
  assert.equal(step(false, false).lit, 0);
  P[0] = { ...P[1], seat: 0 };
  assert.equal(step(true, true, 120).fill, 0);
});
test("Late release allows a fresh attempt", async () => {
  const { step, fillTime, grace, events } = await setup();
  step(true, true, fillTime);
  step(true, false, grace + 2);
  assert.equal(step(false, false).lit, 0);
  step(true, true, fillTime);
  step(false, false);
  assert.deepEqual(events, ["wishRetry", "wish"]);
});
