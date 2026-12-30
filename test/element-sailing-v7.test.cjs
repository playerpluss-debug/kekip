const test = require("node:test");
const assert = require("node:assert/strict");
const api = import("../public/element/v5/passage.mjs");
async function voyage(index = 3) {
  const { board, cuts } = await api;
  const s = {
    players: [{ seat: 0 }, { seat: 1 }],
    tale: { fire: 0, age: 100, falls: 0, beat: 0 },
  };
  board(s);
  Object.assign(s.tale.skiff, { index, x: cuts[index], d: 20 });
  return s;
}
test("Only fresh braces inside the wave window count", async () => {
  const { sail, crest } = await api,
    s = await voyage(),
    b = s.tale.skiff;
  b.d = 26;
  sail(s, [{ jump: true }, { jump: true }]);
  assert.deepEqual(b.braced, [false, false]);
  b.d = 12;
  sail(s, [{ jump: true }, {}]);
  sail(s, [{}, { jump: true }]);
  b.d = crest + 0.01;
  sail(s, [{}, {}]);
  assert.equal(b.surf, true);
  assert.equal(b.medals, 1);
});
test("A missed brace slows both seats, keeps the helm and does not reset the gate", async () => {
  const { sail } = await api;
  const speeds = [];
  for (const both of [false, true]) {
    const s = await voyage(),
      b = s.tale.skiff;
    b.d = 10.01;
    sail(s, [{ jump: true }, { jump: both }]);
    sail(s, [{ x: 1 }, {}]);
    speeds.push(b.lastSpeed);
    assert.equal(b.surf, both);
    assert.ok(b.v > 0);
    assert.equal(b.index, 3);
    assert.equal(s.tale.falls, 0);
  }
  assert.ok(speeds[1] > speeds[0]);
});
test("No wave on ordinary cuts and braces do not carry to the next gate", async () => {
  const { sail } = await api;
  const s = await voyage(2),
    b = s.tale.skiff;
  b.sail = 1;
  b.d = 10.01;
  sail(s, [{ jump: true }, { jump: true, use: true }]);
  assert.equal(b.surge, 0);
  b.d = 0.01;
  sail(s, [{}, { use: true }]);
  assert.equal(b.index, 3);
  assert.deepEqual(b.braced, [false, false]);
});
test("A collision clears remaining surge, steering and latch on retry", async () => {
  const { sail } = await api,
    s = await voyage(),
    b = s.tale.skiff;
  Object.assign(b, {
    d: 0.01,
    sail: 1,
    surge: 18,
    wheel: 1,
    braced: [true, true],
  });
  for (let j = 0; j < 55; j++) sail(s, [{}, {}]);
  assert.equal(b.index, 3);
  assert.equal(b.surge, 0);
  assert.equal(b.wheel, 0);
  assert.deepEqual(b.braced, [false, false]);
});
test("Both players stay on the bobbing deck, all three awards persist and do not duplicate", async () => {
  const { sail, heave, breakers, cuts } = await api;
  const s = await voyage(),
    b = s.tale.skiff;
  for (const index of [...breakers, 10]) {
    Object.assign(b, {
      index,
      x: cuts[index],
      d: 10.01,
      surge: 0,
      braced: [false, false],
    });
    sail(s, [{ jump: true }, { jump: true }]);
    for (let i = 0; i < 18; i++) {
      s.tale.age++;
      sail(s, [{}, {}]);
    }
    for (const p of s.players) assert.equal(p.y, heave(b, s.tale.age));
    assert.ok(s.players[0].y > 0.85);
  }
  assert.equal(b.medals, 7);
});
async function moor() {
  const { sail } = await api,
    s = await voyage(11),
    b = s.tale.skiff;
  b.d = 0.01;
  assert.equal(sail(s, [{}, {}]), false);
  assert.equal(b.prism.step, 0);
  return s;
}
test("Neither helm nor halyard alone can light the first lens", async () => {
  const { sail } = await api;
  for (const inputs of [
    [{ use: true, x: -1 }, {}],
    [{}, { x: -1, use: true }],
  ]) {
    const s = await moor(),
      b = s.tale.skiff;
    for (let i = 0; i < 300; i++) sail(s, inputs);
    assert.equal(b.prism.fill, 0);
    assert.equal(b.prism.step, 0);
    assert.equal(b.prism.keeper.phase,"hook");
  }
});
test("Losing alignment drains one tick and preserves locked lenses", async () => {
  const { sail } = await api,
    s = await moor(),
    b = s.tale.skiff;
  // Isolate lens alignment from the subsequent two-person rope rescue.
  delete b.prism.keeper;
  b.prism.x = -4;
  b.sail = 1;
  for (let i = 0; i < 54; i++) sail(s, [{ use: true }, {}]);
  assert.equal(b.prism.step, 1);
  b.prism.x = 4;
  b.sail = 0;
  for (let i = 0; i < 20; i++) sail(s, [{}, {}]);
  b.prism.x = 1;
  sail(s, [{}, {}]);
  assert.equal(b.prism.fill, 19);
  for (let i = 0; i < 80; i++) sail(s, [{}, {}]);
  assert.equal(b.prism.step, 1);
  assert.equal(b.prism.fill, 0);
});
test("The waterfall opens only after all three lenses and the exit animation", async () => {
  const { sail } = await api,
    { pilot } = await import("./tide-pilot.mjs"),
    s = await moor(),
    b = s.tale.skiff;
  for (let i = 0; i < 2600 && b.prism.step < 3; i++)
    assert.equal(sail(s, [pilot(s, 0), pilot(s, 1)]), false);
  assert.equal(b.prism.step, 3);
  for (let i = 0; i < 113; i++) assert.equal(sail(s, [{}, {}]), false);
  assert.equal(sail(s, [{}, {}]), true);
});
test("Crosswind signals before the shove and fades before the current gate", async () => {
  const { windSide, crosswind, reef } = await api;
  for (const [index, side] of [
    [5, -1],
    [8, 1],
  ]) {
    const b = { index, d: 26 };
    assert.equal(windSide(b), side);
    assert.equal(Math.abs(crosswind(b)), 0);
    b.d = 16;
    assert.equal(crosswind(b), side);
    assert.ok(reef(b));
    b.d = 12;
    assert.ok(!reef(b));
    b.d = 10;
    assert.equal(crosswind(b), 0);
    b.d = 16;
    b.stun = 20;
    assert.equal(windSide(b), 0);
  }
  for (const index of [0, 3, 4, 6, 7, 9, 10, 11])
    assert.equal(windSide({ index, d: 18 }), 0);
});
test("Reefing limits sideways drift for either crew assignment", async () => {
  const { sail, windSide } = await api;
  for (const index of [5, 8]) {
    const samples = [];
    for (const sailHeight of [0, 1]) {
      const s = await voyage(index),
        b = s.tale.skiff;
      b.x = 0;
      b.sail = sailHeight;
      for (let i = 0; i < 26; i++)
        sail(s, [{ use: !!sailHeight }, { use: !!sailHeight }]);
      samples.push(b.x * windSide(b));
    }
    assert.ok(samples[1] > samples[0] + 1);
  }
});
test("Both gusts allow sail recovery before the exit", async () => {
  const { sail } = await api,
    { pilot } = await import("./tide-pilot.mjs");
  for (const index of [5, 8]) {
    const s = await voyage(index),
      b = s.tale.skiff;
    Object.assign(b, { d: 27, sail: 1, x: index === 5 ? -6 : -5 });
    for (let i = 0; i < 300 && b.index === index; i++)
      sail(s, [pilot(s, 0), pilot(s, 1)]);
    assert.equal(b.index, index + 1);
    assert.equal(s.tale.falls, 0);
  }
});
for (const index of [2, 6]) {
  test(
    "Mill " + index + " offers two lanes with opposite sail requirements",
    async () => {
      const { mill, channel, sail, route } = await api;
      for (const bonus of [true, false])
        for (const correct of [true, false]) {
          const s = await voyage(index),
            b = s.tale.skiff;
          b.d = 0.01;
          if (bonus) b.x = mill(index);
          const { helm, low } = route(b);
          assert.equal(low, bonus ? !channel(b).low : channel(b).low);
          b.sail = Number(correct !== low);
          const keys = [{}, {}];
          keys[1 - helm].use = !!b.sail;
          sail(s, keys);
          assert.equal(b.index, index + Number(correct));
          assert.equal(b.lights, Number(bonus && correct));
          assert.equal(!!b.stun, !correct);
        }
    },
  );
  test("The divider blocks passage at mill " + index, async () => {
    const { mill, sail } = await api,
      s = await voyage(index),
      b = s.tale.skiff;
    b.x = (b.x + mill(index)) / 2;
    b.d = 0.01;
    sail(s, [{}, {}]);
    assert.equal(b.stun, 54);
    assert.equal(b.lights, 0);
  });
}
test("A lantern absorbs only a single missed brace without granting a medal", async () => {
  const { sail } = await api;
  for (const count of [0, 1, 2]) {
    const s = await voyage(),
      b = s.tale.skiff;
    b.d = 10.01;
    b.lights = 2;
    sail(s, [{ jump: count > 0 }, { jump: count > 1 }]);
    assert.equal(b.guard, count === 1);
    assert.equal(b.lights, count === 1 ? 1 : 2);
    assert.equal(b.medals, Number(count === 2));
    sail(s, [{}, {}]);
    assert.equal(
      b.lastSpeed,
      0.112 * (count === 2 ? 1.18 : count === 1 ? 1 : 0.52),
    );
  }
});
test("Retry preserves the mill exit and does not replace a spent lantern", async () => {
  const { mill, sail } = await api,
    s = await voyage(2),
    b = s.tale.skiff;
  b.x = mill(2);
  b.d = 0.01;
  sail(s, [{}, {}]);
  b.d = 10.01;
  sail(s, [{ jump: true }, {}]);
  b.x = -7;
  b.d = 0.01;
  for (let i = 0; i < 55; i++) sail(s, [{}, {}]);
  assert.equal(b.x, mill(2));
  assert.equal(b.lights, 0);
  assert.equal(b.guard, false);
});
test("The mill reward needs precise steering, even with correct trim", async () => {
  const { mill, sail } = await api;
  for (const offset of [1.2, 1.3]) {
    const s = await voyage(2),
      b = s.tale.skiff;
    b.x = mill(2) + offset;
    b.d = 0.01;
    sail(s, [{}, {}]);
    assert.equal(b.lights, Number(offset < 1.25));
    assert.equal(!!b.stun, offset > 1.25);
  }
});
