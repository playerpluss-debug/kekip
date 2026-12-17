import test from 'node:test';
import assert from 'node:assert/strict';
import { artifact } from '../public/party-lab/crown-workshop.mjs';
import { castMotion } from '../public/party-lab/crown-stunts.mjs';
import { createHash } from 'node:crypto';
test('all eighteen cards have distinct, finite, coloured silhouettes', async (t) => {
  let T;
  try {
    T = await import('three');
  } catch {
    return t.skip('Optional Three.js QA dependency');
  }
  const shapes = new Set();
  for (let i = 0; i < 18; i++) {
    const g = artifact(T, i),
      { position, color, normal } = g.attributes;
    assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite));
    assert.equal(color.count, position.count);
    g.computeBoundingSphere();
    assert.ok(g.boundingSphere.radius > 0.24 && g.boundingSphere.radius < 1.2);
    shapes.add(createHash('sha256').update(position.array).digest('hex'));
    g.dispose();
  }
  assert.equal(shapes.size, 18);
});
test('blocked spring kick is a guard, roll clears at the end of the cue', () => {
  assert.equal(castMotion(16, 0.7, true, true, 0).clip, 'guard');
  assert.equal(castMotion(16, 0.61, true, false, 16), null);
  assert.equal(castMotion(16, 0.81, true, false, 16).clip, 'roll');
  assert.equal(castMotion(16, 1, true, false, 16), null);
  assert.equal(castMotion(12, 0.5, false, false, 0).clip, 'drink');
});

test('hazard launchers follow the landing cue and stay idle on an ordinary snapshot', async (t) => {
  let T;
  try {
    T = await import('three');
  } catch {
    return t.skip('Optional Three.js QA dependency');
  }
  const { sentries } = await import('../public/party-lab/crown-marvels.mjs');
  const { crownNodes } = await import('../public/party-lab/crown-routes.mjs');
  const { createRace } = await import('../arena-world-crown.js');
  const economy = createRace(
    [
      { slot: 0, node: 1 },
      { slot: 1, node: 1 },
    ],
    5,
    (lo) => lo,
    60,
    { branching: true },
  ).snapshot();
  const scene = new T.Scene(),
    fx = sentries(T, scene, crownNodes, false);
  const state = { connected: true, phase: 'property-action', economy };
  const ids = Object.keys(economy.hazards).map(Number);
  fx.frame(10, state, null);
  const count = () => scene.children.filter((m) => m.visible).length;
  assert.equal(count(), ids.length);
  for (const node of ids) {
    economy.arrival = { node };
    state.landingCue = { slot: 0, start: 100 };
    const network = { getPawn: () => ({ position: new T.Vector3().copy(crownNodes[node - 1]) }) };
    fx.frame(250, state, network);
    assert.equal(count(), ids.length + 1);
    fx.frame(490, state, network);
    assert.equal(count(), ids.length);
  }
  fx.dispose();
});
