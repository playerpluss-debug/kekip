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
    for (let t = 4600; t <= 79900; t += 200) {
      steer(1, 0, t % 5000 === 0 ? 1 : 0);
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
test('Magnet bells reward reaching the star, not waiting at spawn', () => {
  const { steer, at } = round('polarity');
  let r = at(50);
  for (let t = 100; t <= 80000; t += 100) {
    const p = r.players[0],
      z = r.meta.zone;
    steer(z.x - p.x, z.z - p.z);
    r = at(t);
  }
  assert(r.players[0].score >= 5);
  assert.equal(r.players[1].score, 0);
});
for (let n = 2; n <= 8; n++)
  test('Cabins reveal only at the alarm and remove one runner per round, ' + n, () => {
    const { at } = round('stalls', n);
    for (let i = 0; i < n - 1; i++) {
      const doors = (t) => at(i * 13000 + t).objects.filter((o) => o.type === 'door');
      const hidden = doors(5350);
      assert.equal(hidden.length, n - i + 1);
      assert(hidden.every((o) => !('green' in o) && !('fake' in o)));
      assert.equal(doors(5400).filter((o) => o.green).length, n - i - 1);
      const locked = doors(11400).filter((o) => o.closed);
      assert.equal(locked.length, n - i - 1);
      assert(locked.every(o => o.slot == null), "idle players never enter through a wall");
      assert.equal(at(i * 13000 + 11450).players.filter((p) => !p.out).length, n - i - 1);
    }
    assert.equal(at((n - 1) * 13000).phase, 'results');
  });
test('Aimed jet boost hits once and enters cooldown', () => {
  const { steer, at } = round('jets');
  let r = at(50);
  for (let t = 100; t < 10000; t += 100) {
    const [a, b] = r.players;
    steer(b.x - a.x, b.z - a.z, Math.hypot(b.x - a.x, b.z - a.z) < 6 && t > 1300 ? 1 : 0);
    r = at(t);
    if (r.players[0].score) break;
  }
  assert.equal(r.players[0].score, 1);
  assert(r.players[0].cd[0] > r.t);
  assert.equal(at(r.t + 1000).players[0].score, 1);
});
test('Quiet footsteps allow full time, sustained group noise starts a telegraphed chase', () => {
  for (const quiet of [true, false]) {
    const { at, steer } = round('den');
    let r = at(50),
      warned = false;
    for (let t = 100; t <= 72000 && r.phase === 'play'; t += 100) {
      for (const p of r.players)
        steer(Math.sin(t * 0.003) - p.x, Math.cos(t * 0.003) - p.z, quiet ? 1 : 0, p.slot);
      r = at(t);
      const o = r.objects.find((o) => o.type === 'beast');
      if (o.awake && o.impact > r.t && o.mark) warned = true;
    }
    assert.equal(r.phase, 'results');
    assert.equal(warned, !quiet);
    assert.equal(r.meta.wake, quiet ? 0 : 100);
    assert(r.t >= 60000 && r.t <= 72000);
    if (quiet) assert.equal(r.t, 72000);
  }
});
test('Local arcade meshes decode into complete in-range triangles', async () => {
  const { gunzipSync } = require('node:zlib');
  const dir = '../public/party-lab/arcade/';
  for (const file of require('node:fs').readdirSync(require('node:path').resolve(__dirname, dir))) {
    if (!file.endsWith('.mjs')) continue;
    const pack = (await import(dir + file)).default;
    for (const [n, w, h, d, str] of Object.values(pack)) {
      assert(n > 0 && w > 0 && h > 0 && d > 0);
      const indices = gunzipSync(Buffer.from(str, 'base64')).subarray(n * 9);
      assert(indices.length > 0 && indices.length % 6 === 0);
      for (let i = 0; i < indices.length; i += 2) assert(indices.readUInt16LE(i) < n);
    }
  }
});
test('Traffic lights block new arrivals for 5.2 seconds with a separate cooldown', () => {
  const { at, steer } = round('highway');
  let r = at(50);
  for (let t = 100; t < 20000 && !r.meta.until; t += 100) {
    const p = r.players[0];
    steer(5 - p.x, -9 - p.z, (t % 200 ? 4 : 0) | (t % 900 === 100 ? 1 : 0));
    r = at(t);
    if (t <= 500) assert(!r.meta.until);
  }
  assert.equal(r.meta.stop, 4);
  const end = r.meta.until;
  assert.equal(r.players[0].cd[2], end + 1300);
  const lanes = (r) => r.objects.filter((o) => [4, 5].includes(o.lane));
  assert(lanes(at(end - 50)).some((o) => o.speed === 0));
  assert(lanes(at(end + 1000)).every((o) => Math.abs(o.speed) > 0));
});

for (let n = 2; n <= 8; n++) {
  test('A single runner wakes the dragon while all other seats stay still, ' + n, () => {
    const { at, steer } = round('den', n);
    let r = at(50);
    for (let t = 100; t <= 14000; t += 100) {
      const p = r.players[0];
      steer(1.6 * Math.sin(t * 0.003) - p.x, 1.6 * Math.cos(t * 0.003) - p.z);
      r = at(t);
      if (r.objects.some((o) => o.type === 'beast' && o.awake)) break;
    }
    const dragon = r.objects.find((o) => o.type === 'beast');
    assert(dragon.awake >= 6000 && dragon.awake <= 14000);
    assert.equal(r.meta.wake, 100);
    assert(r.events.some((e) => e.type === 'roar'));
    const after = at(dragon.awake + 16500);
    assert.equal(after.phase, 'play');
    assert.equal(after.objects.find((o) => o.type === 'beast').mode, 'sleep');
    assert.equal(after.meta.wake, 0);
    assert.equal(at(72000).phase, 'results');
  });
}
test('Jet parry accepts a 100ms delayed action once and rejects repeat attempts',()=>{
 const {at,steer}=round('jets');
 let r=at(1300);
 for(let t=1350;t<=5000;t+=50){
  const [a,b]=r.players,dx=b.x-a.x,dz=b.z-a.z;
  steer(dx,dz,Math.hypot(dx,dz)<5?1:0);
  const prev=a.boost;
  r=at(t);
  if(prev>t && !r.players[0].boost){
   at(t+50);steer(0,0,2,6);r=at(t+100);
   assert(r.events.some(e=>e.type==='clang'));
   const cd=r.players[1].cd[1];
   steer(0,0,0,6);at(t+150);steer(0,0,2,6);r=at(t+200);
   assert.equal(r.players[1].cd[1],cd);
   assert.equal(r.players[0].score,0);
   return;
  }
 }
 assert.fail('no jet contact');
});
test('Cabin entry locks immediately through its marked face',()=>{
 const {at,steer}=round('stalls');
 let r=at(5400);
 const o=r.objects.find(o=>o.green);
 for(let t=5450;t<10800;t+=50){
  const p=r.players[0];
  steer(o.x-p.x,o.z-p.z);r=at(t);
  if(r.players[0].lock)break;
 }
 assert(r.players[0].lock);
 assert.equal(r.objects.find(d=>d.id===o.id).slot,7);
 assert.equal(at(11400).players[0].score,1);
});
test('Swap lock counters reclaim and preserves one pilot per body',()=>{
 const {at,steer}=round('swap');
 at(6200);steer(0,0,4,6);steer(0,0,2,7);
 let r=at(6250);assert.equal(r.players[0].driver,6);
 steer(0,0,0,7);at(7300);steer(0,0,2,7);
 r=at(7350);assert.deepEqual(r.players.map(p=>p.driver),[7,6]);
});
test('Magnet polarity shares cooldown between opposite pulses',()=>{
 const {at,steer}=round('polarity');at(1200);
 steer(0,0,1);const r=at(1250);
 assert(r.events.some(e=>e.type==='attract'));
 steer(0,0,2);assert(!at(1300).events.some(e=>e.type==='repel'));
 at(3800);steer(0,0,0);at(3850);steer(0,0,2);
 assert(at(3900).events.some(e=>e.type==='repel'));
});
