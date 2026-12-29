const test = require("node:test"),
  assert = require("node:assert/strict");
const api = import("../public/element/v5/duo.mjs");
function scene(fire = 0) {
  const a = {
    age: 150,
    chapter: 12,
    fire,
    dock: { winch: { open: true } },
    carry: -1,
  };
  const P = [0, 1].map((seat) => ({
    seat,
    x: seat * 2.2,
    y: 0,
    z: 13,
    heading: 0,
    floor: "jetty",
  }));
  return { a, P };
}
for (const fire of [0, 1])
  test(
    "Carry prompt follows distance, role and control scheme " + fire,
    async () => {
      const { rendezvous } = await api,
        { a, P } = scene(fire);
      assert.equal(rendezvous(a, P, 0).ready, false);
      P[1].x = 2.19;
      assert.equal(
        rendezvous(a, P, fire).action,
        (fire ? "L" : "F") + " tut · Omzuna al",
      );
      assert.equal(
        rendezvous(a, P, 1 - fire, 1 - fire).action,
        "F tut · Omzuna çık",
      );
      assert.match(rendezvous(a, P, 1, null, true).action, /Etkileşim/);
      a.dock.rescueAt = 140;
      assert.equal(rendezvous(a, P, 0), null);
      a.age = 201;
      assert.ok(rendezvous(a, P, 0));
      P[1].floor = "far";
      assert.equal(rendezvous(a, P, 0), null);
      P[1].floor = "jetty";
      a.carry = 1 - fire;
      assert.equal(rendezvous(a, P, fire), null);
    },
  );
test("Glances follow the partner, ignoring the back and scripted actions", async () => {
  const { attention } = await api,
    { a, P } = scene();
  assert.ok(attention(a, P, 0) > 0);
  assert.ok(attention(a, P, 1) < 0);
  P[0].heading = -Math.PI / 2;
  assert.equal(Math.abs(attention(a, P, 0)), 0);
  P[0].heading = 0;
  P[0].vx = 4;
  assert.equal(attention(a, P, 0), 0);
  P[0].vx = 0;
  a.age = 35;
  assert.equal(attention(a, P, 0), 0);
});
