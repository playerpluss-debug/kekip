const test = require("node:test"),
  assert = require("node:assert/strict");
const art = import("../public/element/v5/foundry.mjs");
for (const low of [true, false])
  test("Casting geometry and crank travel, low=" + low, async () => {
    const { casting, flywheel } = await art;
    const g = casting(low);
    g.computeBoundingSphere();
    assert.ok(g.boundingSphere.radius > 0.99 && g.boundingSphere.radius < 1.1);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.equal(g.parameters.shapes.holes.length, 6);
    for (let i = 0; i < 32; i++) {
      const rods = [],
        pieces = [];
      flywheel(
        {
          low,
          rod: (a, b) => rods.push([a, b]),
          put: (...piece) => pieces.push(piece),
        },
        0,
        1,
        0,
        i * 0.2,
        i % 2 === 0,
        60,
      );
      assert.equal(pieces.filter((p) => p[0] === "brassCog").length, 1);
      assert.ok(pieces.every((p) => p.slice(1).every(Number.isFinite)));
      if (!low) {
        const [a, b] = rods[3];
        assert.ok(
          Math.abs(Math.hypot(...a.map((v, j) => v - b[j])) - 1.2) < 1e-6,
        );
      }
    }
    g.dispose();
  });
for (const fire of [0, 1])
  test(
    "Water prompts follow fuse conditions and bank, fire " + fire,
    async () => {
      const { beaconState } = await import("../public/element/v5/beacon.mjs");
      const { stations } = await import("../public/element/v5/dock.mjs");
      const { newGate } = await import("../public/element/v5/sluice.mjs");
      const g = newGate(fire),
        a = {
          chapter: 12,
          fire,
          carry: -1,
          dock: { sluice: g, winch: { open: true }, pins: 0 },
        };
      const P = stations.map(([x, z], seat) => ({
        x,
        z,
        y: 0,
        seat,
        floor: seat ? "far" : "jetty",
      }));
      const water = () => beaconState(a, P, 1 - fire, null);
      g.heat = 54;
      assert.equal(water().action, "Pimi bekle");
      g.heat = 55;
      assert.equal(water().action, fire ? "F bas" : "L bas");
      g.wide = true;
      g.heat = 35;
      assert.equal(water().charge, 1);
      P[fire].x += 1.3;
      assert.equal(water().action, "Ateşi bekle");
    },
  );
