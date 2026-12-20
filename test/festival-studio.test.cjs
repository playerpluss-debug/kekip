const test = require('node:test');
const assert = require('node:assert/strict');
const { create, pack, unpack } = require('../public/party-lab/festival.js');
function round(k, n = 2) {
  let clock = 0,
    seq = 0,
    seed = 7631;
  const slots = Array.from({ length: n }, (_, i) => 7 - i);
  const game = create(k, {
    slots,
    id: k,
    random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    now: () => clock,
  });
  function at(t) {
    clock = t + 3000;
    game.tick();
    return game.snapshot();
  }
  at(0);
  function steer(x, z, keys = 0, slot = 7) {
    const d = Math.max(1, Math.hypot(x, z));
    assert(game.input(slot, { id: k, seq: ++seq, x: x / d, z: z / d, keys }).ok);
  }
  return { game, at, steer };
}
for (let n = 2; n <= 8; n++) {
  test('Distinct baskets with identical aisle coverage and stock, ' + n, () => {
    const r = round('market', n).at(50);
    assert.equal(new Set(r.players.map((p) => p.list.join())).size, n);
    for (const p of r.players) {
      assert.deepEqual(
        p.list.map((i) => i >> 1),
        [0, 1, 2],
      );
      for (const i of p.list) assert.equal(r.objects.filter((o) => o.item === i).length, 4);
    }
  });
  test('Safe launch and no boundary eliminations under sustained input, ' + n, () => {
    const { at, steer } = round('polarity', n);
    const start = at(0),
      safe = at(4500);
    for (const [i, p] of safe.players.entries()) {
      assert.equal(p.x, start.players[i].x);
      assert.equal(p.z, start.players[i].z);
    }
    for (let t = 4600; t <= 85000; t += 200) {
      steer(1, 0, t % 5000 === 0 ? 2 : 0);
      const r = at(t);
      assert(r.players.every((p) => !p.out && Math.hypot(p.x, p.z) < r.meta.R + 0.02));
    }
  });
  test('Team rosters and reachable nests, ' + n, () => {
    const r = round('coop', n).at(100),
      teams = n >= 4 && n % 2 === 0;
    assert.equal(r.meta.teams, teams);
    for (const o of r.objects.filter((o) => o.type === 'nest'))
      assert.equal(r.players.filter((p) => p.side === o.slot).length, teams ? n / 2 : 1);
  });
  test('Server permutes connected controllers and restores owners, ' + n, () => {
    const { at, game } = round('swap', n);
    function verify(t) {
      const live = at(t).players.filter((p) => p.online);
      assert.deepEqual(live.map((p) => p.driver).sort(), live.map((p) => p.slot).sort());
      if (live.length > 1) assert(live.every((p) => p.slot !== p.driver));
    }
    verify(6200);
    game.setOnline(7, false);
    verify(6800);
    game.setOnline(7, true);
    verify(7200);
    verify(16700);
    assert(at(80000).players.every((p) => p.slot === p.driver));
  });
}
test('Attracting cores with movement and polarity changes can earn points', () => {
  const { at, steer } = round('polarity');
  let r = at(0);
  for (let t = 100; t < 85000; t += 100) {
    const p = r.players[0],
      d = (o) => Math.hypot(p.x - o.x, p.z - o.z);
    const o = r.objects.filter((o) => o.type === 'iron' && !(o.at > t)).sort((a, b) => d(a) - d(b))[0];
    if (o) steer(o.x * 0.58 - p.x, o.z * 0.58 - p.z, p.sign === o.sign && t % 200 ? 1 : 0);
    r = at(t);
    if (r.players[0].score > 0) break;
  }
  assert(r.players[0].score >= 3);
});
test('A jump colliding with a sliding wall stays on the approach side', () => {
  const { at, steer } = round('swap');
  let impact = false;
  for (let t = 50; t <= 2200; t += 50) {
    const r = at(t),
      p = r.players[0],
      wall = r.objects.find((o) => o.type === 'bar');
    if (p.bump > t && p.y > 0.8) {
      assert(p.z > wall.z);
      impact = true;
      break;
    }
    steer(Math.sign(wall.x - p.x) * 0.45, -1, p.z < -3.4 ? 1 : 0);
  }
  assert(impact);
});
test('Six shelter waves close without eliminating players', () => {
  const { at } = round('stalls', 8);
  for (let i = 0; i < 6; i++) {
    const r = at(i * 14000 + 12500);
    assert.equal(r.meta.round, i + 1);
    assert.equal(r.objects.filter((o) => o.type === 'door' && !o.fake).length, 7);
    assert(r.players.every((p) => !p.out));
  }
});
test('Traffic lane velocities and collision sizes survive compact transfer', () => {
  const { at, steer } = round('highway');
  for (let t = 100; t <= 20000; t += 100) {
    steer(0, -1);
    at(t);
  }
  const r = at(20100),
    wire = pack(r),
    decoded = unpack(wire);
  assert.equal(r.phase, 'play');
  assert(r.meta.L / 4.15 >= 60);
  assert(JSON.stringify(wire).length < JSON.stringify(r).length * 0.6);
  for (const o of r.objects) {
    const v = decoded.objects.find((q) => q.id === o.id);
    for (const key of ['x', 'z', 'w', 'b', 'lane', 'speed', 'model', 'type']) assert.equal(v[key], o[key]);
  }
});
test('Quiet walking delays waking, a loud player triggers a chase and a warned strike', () => {
  const calm = round('den'),
    loud = round('den');
  for (let t = 100; t <= 20000; t += 100) {
    calm.steer(0.4, 0, 1);
    loud.steer(0.4, 0, t % 1000 === 100 ? 4 : 0);
    calm.at(t);
    loud.at(t);
  }
  assert(calm.at(20100).meta.wake < 25);
  const r = loud.at(20100);
  assert.equal(r.meta.wake, 100);
  assert.equal(r.phase, 'play');
  const o = r.objects.find((o) => o.type === 'beast');
  assert(o.awake && o.impact && o.mark);
});
test('Synthesized warnings share mute, rate gate and scene stop', async () => {
  const { createAssetMixer } = await import('../public/party-lab/kekipoly-audio-engine.mjs');
  let voices = 0,
    stops = 0;
  const noop = () => {},
    param = () => ({
      setTargetAtTime: noop,
      setValueAtTime: noop,
      linearRampToValueAtTime: noop,
      exponentialRampToValueAtTime: noop,
    });
  class Context {
    state = 'running';
    currentTime = 1;
    createGain() {
      return { connect: noop, gain: param() };
    }
    createOscillator() {
      return {
        connect: noop,
        frequency: param(),
        start() {
          voices++;
        },
        stop(at) {
          if (at === undefined) stops++;
        },
      };
    }
    async close() {}
  }
  const mixer = createAssetMixer({ Context });
  assert.equal(mixer.cue('highway', 'horn'), false);
  mixer.unlock();
  assert(mixer.cue('highway', 'horn'));
  assert(!mixer.cue('highway', 'horn'));
  assert.equal(voices, 2);
  mixer.stop('highway');
  assert.equal(stops, 2);
  mixer.setMuted(true);
  assert(!mixer.cue('den', 'growl'));
  mixer.dispose();
});
test('A convoy ledge jump saves the passenger before impact', () => {
  const { at, steer } = round('convoy');
  for (let t = 50; t <= 4000; t += 50) {
    steer(-1, 0);
    const p = at(t).players[0];
    if (p.dropAt) {
      steer(0, 0, 1);
      const saved = at(t + 50).players[0];
      assert(!saved.dropAt && !saved.out && saved.safe > t);
      return;
    }
  }
  assert.fail('did not reach the edge');
});
test('Cores remain safe at spawn and an anchor resists movement until release', () => {
  const { at, steer } = round('polarity');
  steer(0, 0, 2);
  const p = at(50).players[0];
  assert(p.anchor > 1000);
  for (let t = 100; t < 1500; t += 100) {
    steer(1, 0);
    const q = at(t).players[0];
    assert.equal(p.x, q.x);
    assert.equal(p.z, q.z);
  }
});
