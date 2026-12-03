const assert = require('node:assert/strict');
const test = require('node:test');
const world = require('../public/party-lab/city-world-1301.js');
const art = require('../public/party-lab/city-art-1501.js');

test('world projection has a 2:1 tile ratio and round-trips coordinates', () => {
  const west = world.project(0, 1);
  const east = world.project(1, 0);
  const south = world.project(1, 1);
  assert.equal(east.x - west.x, 2 * south.y);
  for (const [x, y] of [[0, 0], [17.25, 16.75], [world.WIDTH, world.HEIGHT]]) {
    const projected = world.project(x, y);
    assert.deepEqual(world.inverse(projected.x, projected.y), { x, y });
  }
});

test('spatial rebuild updates both collision and visibility after an in-place move', () => {
  const spots = [];
  for (let y = 2; y < world.HEIGHT - 2; y++) {
    for (let x = 2; x < world.WIDTH - 2; x++) {
      if (world.free(x, y)) spots.push({ x, y });
    }
  }
  const start = spots[0];
  const end = spots.find(p => {
    const a = world.project(start.x, start.y);
    const b = world.project(p.x, p.y);
    return Math.abs(a.x - b.x) > 500 || Math.abs(a.y - b.y) > 500;
  });
  assert.ok(end);
  const prop = { id: 'test-spatial-prop', kind: 'building', w: 1, h: 1, ...start };
  const contains = (index, point) => {
    const camera = world.project(point.x, point.y);
    return art.queryView(index.objects, camera, 96, 96, 1).items.includes(prop);
  };

  world.objects.push(prop);
  try {
    world.rebuildSpatial();
    const before = art.sceneView(world);
    assert.strictEqual(art.sceneView(world), before);
    assert.equal(world.free(start.x, start.y), false);
    assert.equal(contains(before, start), true);
    assert.equal(contains(before, end), false);

    Object.assign(prop, end);
    world.rebuildSpatial();
    const after = art.sceneView(world);
    assert.notStrictEqual(after, before);
    assert.equal(world.free(start.x, start.y), true);
    assert.equal(world.free(end.x, end.y), false);
    assert.equal(contains(after, start), false);
    assert.equal(contains(after, end), true);
  } finally {
    world.objects.pop();
    world.rebuildSpatial();
  }
});

test('cached layer order follows a footprint that crosses the actor', () => {
  const actor = { id: '@actor', x: 7, y: 7, w: .3, h: .3 };
  const prop = { id: 'bench-test', x: 5, y: 5, w: 1, h: 1 };
  assert.deepEqual(art.cachedOrder([actor, prop]), [prop, actor]);
  Object.assign(prop, { x: 9, y: 9 });
  assert.deepEqual(art.cachedOrder([actor, prop]), [actor, prop]);
});
