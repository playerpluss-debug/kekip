import test from 'node:test';
import assert from 'node:assert/strict';
import { clipTime, reactionTime } from '../public/party-lab/crown-stunts.mjs';
import { buildHallSet } from '../public/party-lab/crown-hall-sets.mjs';
import { headlands } from '../public/party-lab/crown-headlands.mjs';
import ice from '../arena-world-ice.js';

test('pose easing preserves contact beats and never rewinds', () => {
  for (const t of [0, 0.26, 0.47, 0.74, 1]) assert.equal(clipTime(t), t);
  for (let i = 0; i < 100; i++) assert.ok(clipTime(i / 100) < clipTime((i + 1) / 100));
  assert.equal(clipTime(-1), 0);
  assert.equal(clipTime(2), 1);
});

test('eight distinct static sets with finite transforms use no game data', () => {
  const layouts = new Set();
  for (const kind of ['color', 'length', 'timing', 'luck', 'glass', 'balance', 'ice', 'reflex']) {
    const pieces = [],
      add = (...args) => pieces.push(args);
    buildHallSet(kind, { box: add, gem: add, rings: pieces, c: '#ccffff', gold: '#ffeaaa' });
    assert.ok(pieces.length > 0 && pieces.length < 100);
    for (const [color, ...values] of pieces) {
      assert.ok(color);
      assert.ok(values.every(Number.isFinite));
      assert.ok(values.slice(3, 6).every((n) => n > 0));
    }
    layouts.add(JSON.stringify(pieces));
  }
  assert.equal(layouts.size, 8);
});

test('coast joins the outer rim, closes at sea level and shares one draw', async (t) => {
  let T;
  try {
    T = await import('three');
  } catch {
    return t.skip('Optional Three.js QA dependency');
  }
  const root = new T.Group(),
    animated = [];
  const edge = Array.from({ length: 121 }, (_, i) => ({
    x: 38 * Math.cos((i * Math.PI) / 60),
    z: 30 * Math.sin((i * Math.PI) / 60),
    color: new T.Color(),
    k: Math.floor(i / 20),
  }));
  headlands(
    T,
    root,
    (g) => g,
    (color, options) => new T.MeshStandardMaterial({ color, ...options }),
    edge,
    animated,
  );
  assert.equal(root.children.length, 1);
  const { geometry: g, material: m } = root.children[0];
  const pos = g.attributes.position,
    n = pos.count / edge.length;
  assert.ok(pos.array.every(Number.isFinite));
  for (const [i, p] of edge.entries()) {
    assert.ok(Math.abs(pos.getX(i * n) - p.x) < 0.00001);
    assert.ok(Math.abs(pos.getZ(i * n) - p.z) < 0.00001);
    assert.ok(pos.getY(i * n + n - 1) < -5.55);
  }
  assert.deepEqual(pos.array.slice(0, 3 * n), pos.array.slice(-3 * n));
  assert.equal(g.index.count, 120 * (n - 1) * 6);
  g.dispose();
  m.dispose();
});

test('ice countersteering slows a grounded skater faster than coasting without instant reversal', () => {
  function run(x) {
    let time = 0;
    const game = ice.createIceGame({ slots: [0, 1], id: 'rim', random: () => 0, now: () => time });
    time = ice.COUNTDOWN;
    game.tick();
    for (let seq = 0; seq < 23; seq++) {
      game.input(0, { id: 'rim', seq, x: seq < 22 ? 1 : x, z: 0, run: true, jump: false, push: false });
      time += ice.STEP;
      game.tick();
    }
    return game.snapshot().players[0].vx;
  }
  const brake = run(-1);
  assert.ok(brake > 0 && brake < run(0));
});

test('eyelids use the authored contact frame, then return to the idle clock', () => {
  for (const name of ['gece', 'golge']) {
    const sample = (progress) => reactionTime(name, 6, { clip: 'flinch', progress });
    assert.ok(Math.abs(sample(0.24) - (name === 'gece' ? 3.84 : 1.36)) < 1e-6);
    assert.equal(reactionTime(name, 6, null), 6);
    assert.equal(sample(1), 6);
    assert.equal(reactionTime(name, 6, null, { kind: 'cheer' }), 0);
  }
});
