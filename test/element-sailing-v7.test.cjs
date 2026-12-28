const test = require("node:test");
const assert = require("node:assert/strict");
const api = import("../public/element/v5/passage.mjs");
async function voyage(index = 3) {
  const { board, cuts } = await api;
  const s = {
    players: [{ seat: 0 }, { seat: 1 }],
    tale: { age: 100, falls: 0, beat: 0 },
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
