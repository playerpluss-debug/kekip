const test = require("node:test");
const assert = require("node:assert/strict");
for (const fire of [0, 1])
  test("Gallery actions and progress follow fire seat " + fire, async () => {
    const { beaconState } = await import("../public/element/v5/beacon.mjs");
    const { newGallery, level } =
      await import("../public/element/v5/gallery.mjs");
    const g = newGallery(fire),
      a = { chapter: 12, dock: { gallery: g }, gate: true, fire };
    const players = [0, 1].map((seat) => ({
      seat,
      x: seat === fire ? -9 : 9,
      y: level,
      z: -7,
      floor: "tower",
    }));
    const hot = () => beaconState(a, players, fire, null),
      cold = () => beaconState(a, players, 1 - fire, null);
    g.rotation = 50;
    assert.equal(hot().charge, 0.5);
    assert.equal(hot().action, (fire ? "L" : "F") + " tut · Çevir");
    Object.assign(g, { phase: "wash", rotation: 100, wash: 45 });
    assert.equal(cold().charge, 0.5);
    assert.match(cold().action, /Yıka/);
    Object.assign(g, { phase: "match", target: 2, symbol: 1 });
    assert.match(cold().action, /onay/);
    assert.match(hot().action, /Şekli/);
    Object.assign(g, { phase: "dry", dry: 65 });
    assert.equal(hot().charge, 1);
    assert.match(cold().action, /bırak/);
  });
