const assert = require('node:assert/strict');
const test = require('node:test');
const world = require('../public/party-lab/city-world-1301.js');
const art = require('../public/party-lab/city-art-1501.js');
const atmosphere = require('../public/party-lab/city-atmosphere-1608.js');

test('automatic quality lowers after consecutive slow frames and recovers gradually', () => {
  const governor = art.qualityGovernor();
  for (let i = 0; i < 30; i++) governor.sample(5, 16);
  assert.equal(governor.sample(5, 100), 2);
  assert.equal(governor.sample(5, 16), 2);
  for (let i = 0; i < 7; i++) assert.equal(governor.sample(5, 41), 2);
  assert.equal(governor.sample(5, 41), 1);

  for (let i = 0; i < 238; i++) assert.equal(governor.sample(5, 16), 1);
  for (let i = 0; i < 100; i++) governor.sample(5, 16);
  assert.equal(governor.level, 2);
});

test('automatic quality respects a device ceiling during startup and recovery', () => {
  const balanced = art.qualityGovernor(2, 1);
  assert.equal(balanced.level, 1);
  for (let i = 0; i < 38; i++) balanced.sample(26, 40);
  assert.equal(balanced.level, 0);
  for (let i = 0; i < 650; i++) balanced.sample(5, 16);
  assert.equal(balanced.level, 1);

  const low = art.qualityGovernor(2, 0);
  for (let i = 0; i < 350; i++) assert.equal(low.sample(5, 16), 0);
});

test('automatic quality ignores interrupted spikes and gives each level time to settle', () => {
  const governor = art.qualityGovernor();
  for (let i = 0; i < 30; i++) assert.equal(governor.sample(26, 16), 2);
  for (let i = 0; i < 7; i++) assert.equal(governor.sample(26, 16), 2);
  assert.equal(governor.sample(5, 1000), 2);
  for (let i = 0; i < 7; i++) assert.equal(governor.sample(26, 16), 2);
  assert.equal(governor.sample(26, 16), 1);
  for (let i = 0; i < 37; i++) assert.equal(governor.sample(26, 16), 1);
  assert.equal(governor.sample(26, 16), 0);
});

test('view queries reuse frame results without retaining stale objects or changing world order', () => {
  const objects = [{ x: 425, y: 0 }, { x: -425, y: 0 }, { x: 60, y: 0 }];
  const index = art.buildViewIndex({ project: (x, y) => ({ x, y }) }, objects, () => 10);
  const result = { items: [], visits: 0 };
  const matches = [];
  const camera = { x: 0, y: 0 };
  assert.strictEqual(art.queryView(index, camera, 1000, 200, 1, result, matches), result);
  assert.deepEqual(result, { items: objects, visits: 3 });
  assert.equal(matches.length, 0);

  const independent = art.queryView(index, camera, 1000, 200, 1);
  art.queryView(index, { x: -425, y: 0 }, 50, 100, 1, result, matches);
  assert.deepEqual(result, { items: [objects[1]], visits: 1 });
  assert.deepEqual(independent.items, objects);
  art.queryView(index, camera, 1000, 200, 0, result, matches);
  assert.deepEqual(result, { items: [], visits: 0 });
});

test('parcel approach queries preserve the previous camera envelope and parcel draw order', () => {
  const index = art.sceneView(world).approaches;
  assert.ok(index.total > 0);
  for (const location of [[0, 0], [17, 19], [34, 42], [65, 80]]) {
    const camera = world.project(...location);
    for (const [width, height, zoom] of [[390, 760, .72], [1280, 800, 1.02], [390, 760, 1.6]]) {
      const previous = world.parcels.filter(parcel => {
        const building = world.objects.find(object => object.id === parcel.buildingId);
        if (!building || !parcel.front) return false;
        const point = world.project(building.x, building.y), margin = 420 * zoom;
        const x = (point.x - camera.x) * zoom + width / 2;
        const y = (point.y - camera.y) * zoom + height * .53;
        return x >= -margin && x <= width + margin && y >= -margin && y <= height + margin;
      });
      const visible = art.queryView(index, camera, width, height, zoom);
      assert.deepEqual(visible.items.map(item => item.parcel), previous);
    }
  }
  assert.equal(art.queryView(index, world.project(120, 120), 390, 760, .72).visits, 0);
});

test('static approach geometry is reused and refreshed with the spatial revision', () => {
  const cafe = { id: 'cafe', x: 10, y: 10, w: 4, h: 4 };
  const parcel = { buildingId: cafe.id, front: { door: { x: 12, y: 10 }, road: { x: 14, y: 10 }, facing: 'east' } };
  const fixture = { objects: [cafe], parcels: [parcel], project: (x, y) => ({ x, y }), spatialRevision: 1 };
  const inspect = view => art.queryView(view.approaches, { x: 10, y: 10 }, 390, 760, 1).items[0].paving;
  const before = art.sceneView(fixture);
  const paving = inspect(before);
  assert.deepEqual(paving, art.buildingFrontagePaving(cafe, parcel.front));
  assert.strictEqual(inspect(art.sceneView(fixture)), paving);
  assert.strictEqual(art.sceneView(fixture).cafeLanding, before.cafeLanding);

  cafe.x += 1;
  fixture.spatialRevision++;
  const after = art.sceneView(fixture);
  assert.deepEqual(inspect(after), art.buildingFrontagePaving(cafe, parcel.front));
  assert.notDeepEqual(inspect(after), paving);
  assert.equal(after.cafeLanding.x, before.cafeLanding.x + 1);
});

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

test('the actor crosses the projected corner of buildings, trees and benches', () => {
  for (const kind of ['building', 'tree', 'bench']) {
    const object = { id: kind, kind, x: 5, y: 5, w: 4, h: 6 };
    const actor = { id: '@actor', x: 7.1, y: 1.5 };
    assert.deepEqual(art.cachedOrder([actor, object]), [actor, object]);
    const replacement = { ...object, label: 'current frame' };
    assert.strictEqual(art.cachedOrder([replacement, actor])[1], replacement);
    actor.x = 7.55;
    actor.y = 1.65;
    assert.deepEqual(art.cachedOrder([replacement, actor]), [replacement, actor]);
    actor.x = 2.65;
    actor.y = 8.55;
    assert.deepEqual(art.cachedOrder([actor, replacement]), [replacement, actor]);
  }
});

test('the park terrace walkway joins the east-west path on continuous paving', () => {
  for (const x of [5.5, 6.5]) {
    const player = { x, y: 24.5 };
    for (let y = 24.5; y <= 26.5; y += .125) {
      assert.equal(world.walkClass(x, y), 'path');
      assert.equal(world.surface(x, y), 'park-path');
      world.move(player, 0, y - player.y);
      assert.ok(Math.abs(player.y - y) < 1e-8);
    }
  }
});

test('the west park approach has two parallel passable rows', () => {
  for (const y of [25.5, 26.5]) {
    const player = { x: 5.5, y };
    for (let x = 5.5; x <= 10.5; x += .25) {
      assert.equal(world.roadRoleAt(x, y), 'footpath');
      assert.equal(world.surface(x, y), 'park-path');
      world.move(player, x - player.x, 0);
      assert.ok(Math.abs(player.x - x) < 1e-8);
    }
  }
  const bench = world.objects.find(object => object.id === 'plaza-bench-west');
  assert.ok(world.free(bench.entry.x, bench.entry.y));
  assert.equal(world.nearby(bench.entry)?.id, bench.id);
});

test('the house3 walk connects both block sidewalks outside development parcels', () => {
  const player = { x: 26.5, y: 38.75 };
  assert.equal(world.walkClass(player.x, player.y), 'sidewalk');
  for (let y = 39; y < 48; y += .25) {
    assert.equal(world.roadRoleAt(player.x, y), 'footpath');
    assert.equal(world.parcelAt(player.x, y), null);
    world.move(player, 0, y - player.y);
    assert.ok(Math.abs(player.y - y) < 1e-8);
  }
  world.move(player, 0, .5);
  assert.equal(world.walkClass(player.x, player.y), 'sidewalk');
  assert.ok(Math.abs(player.y - 48.25) < 1e-8);
});

test('curbs open for head-on paths and remain next to parallel paths', () => {
  const parkCrossing = art.streetProfile(world, 23, 30, []);
  const homesCrossing = art.streetProfile(world, 26, 38, []);
  const parallel = art.streetProfile(world, 19, 23, []);
  assert.equal(parkCrossing.inner & (1 << 2), 0);
  assert.equal(homesCrossing.inner & 1, 0);
  assert.equal(parallel.inner & (1 << 3), 1 << 3);
  for (const [x, y, dx, dy] of [[23, 30, 0, 1], [26, 38, 0, -1]]) {
    const sidewalk = { x: x + .5, y: y + .5 };
    const player = { x: sidewalk.x - dx, y: sidewalk.y - dy };
    assert.equal(world.walkClass(player.x, player.y), 'path');
    world.move(player, 2 * dx, 2 * dy);
    assert.ok(Math.hypot(player.x - sidewalk.x - dx, player.y - sidewalk.y - dy) < 1e-8);
    assert.equal(world.walkClass(player.x, player.y), 'road');
  }
});

test('map road roles preserve the underlying walk class and surface', () => {
  const cases = [
    [16.5, 31.5, 'main', 'road', 'paving'],
    [5.5, 49.5, 'local', 'road', 'paving'],
    [12.5, 16.5, 'plaza-edge', 'road', 'plaza'],
    [5.5, 25.5, 'footpath', 'path', 'park-path'],
    [26.5, 38.5, 'sidewalk', 'sidewalk', 'cobble'],
    [56.5, 36.5, 'promenade', 'road', 'paving']
  ];
  for (const [x, y, role, walk, surface] of cases) {
    assert.equal(world.roadRoleAt(x, y), role);
    assert.equal(world.walkClass(x, y), walk);
    assert.equal(world.surface(x, y), surface);
  }
  assert.equal(world.roadRoleAt(32.5, 25.5), null);
  assert.equal(world.roadRoleAt(64.5, 22.5), null);
});

test('perpendicular road ends form junctions only where the paving connects', () => {
  const junctions = art.streetJunctions(world);
  for (const [x, y] of [[23, 32], [23, 33], [23, 35], [23, 36]]) {
    const profile = art.streetProfile(world, x, y, junctions);
    assert.equal(profile.junction, true, [x, y].join(','));
  }
  assert.equal(art.streetProfile(world, 22, 34, junctions).junction, false);
  const gap = {
    roads: [{ x: 0, y: 0, w: 5, h: 2 }, { x: 2, y: 2, w: 1, h: 3 }],
    walkClass: () => 'road',
    surface: (_, y) => y < 2 ? 'paving' : 'grass'
  };
  assert.deepEqual(art.streetJunctions(gap), []);
});

test('park paths identify wood and grass transitions separately from shared paving', () => {
  const terrace = art.streetProfile(world, 4, 24, []);
  assert.equal(terrace.wood, (1 << 2) | (1 << 3));
  assert.equal(terrace.grass, 0);
  assert.equal(terrace.linked & terrace.wood, terrace.wood);
  const lawn = art.streetProfile(world, 10, 25, []);
  assert.equal(lawn.wood, 0);
  assert.equal(lawn.grass, 3);
  assert.equal(lawn.linked & lawn.grass, 0);
  const pavement = art.streetProfile(world, 16, 32, []);
  assert.equal(pavement.wood | pavement.grass, 0);
});

test('local paving reflects district character while main roads retain central stone', () => {
  for (const [x, y, palette] of [[8, 12, 'trade'], [44, 12, 'civic'], [5, 38, 'residential'],
    [5, 49, 'residential'], [53, 21, 'civic'], [9, 28, 'park'], [56, 36, 'waterfront']]) {
    assert.equal(art.streetProfile(world, x, y, []).palette, palette, [x, y].join(','));
  }
  for (const [x, y] of [[8, 13], [44, 13], [18, 43]]) {
    assert.equal(world.roadRoleAt(x + .5, y + .5), 'main');
    assert.equal(art.streetProfile(world, x, y, []).palette, 'central');
  }
});

test('final scenery footprints leave the marked walking network open', () => {
  const blockers = world.objects.filter(object => object.kind !== 'pier' && world.blocksWalk(object));
  assert.deepEqual(blockers.map(object => object.id), []);
  for (const object of world.objects.filter(object => object.entry)) {
    assert.ok(world.free(object.entry.x, object.entry.y), object.id);
  }
});

test('the placement report includes final bench coordinates after orientation', () => {
  const byId = new Map(world.objects.map(object => [object.id, object]));
  assert.ok(world.placementReport.moved.some(({ id }) => id === 'coast-bench-west'));
  for (const { id, from, to } of world.placementReport.moved) {
    const object = byId.get(id);
    assert.deepEqual(to, { x: object.x, y: object.y }, id);
    assert.notDeepEqual(from, to, id);
  }
});

test('water motion loops and freezes under reduced motion', () => {
  const phase = art.waterPhase(275, 3);
  assert.ok(phase >= 0 && phase < 1);
  assert.notEqual(art.waterPhase(575, 3), phase);
  assert.ok(Math.abs(art.waterPhase(2075, 3) - phase) < 1e-12);
  assert.equal(art.waterPhase(575, 3, true), 0);
});

test('wind changes fabric and foliage motion while reduced motion freezes both', () => {
  const fabric = wind => art.fabricMotion(750, 2, wind, 'awning');
  const still = fabric(0);
  const windy = fabric(1);
  assert.ok(Math.hypot(windy.dx, windy.dy) > Math.hypot(still.dx, still.dy));
  assert.deepEqual(art.fabricMotion(750, 2, 1, 'awning', true), { dx: 0, dy: 0 });

  const dry = art.vegetationMotion('tree-cherry', 750, 19, { wind: .8 });
  const rainy = art.vegetationMotion('tree-cherry', 750, 19, { wind: .8, rain: 1 });
  assert.notEqual(dry.shear, 0);
  assert.ok(rainy.density < dry.density);
  const reduced = art.vegetationMotion('tree-cherry', 750, 19, { wind: .8 }, true);
  assert.equal(reduced.shear, 0);
  assert.equal(reduced.density, 0);
});

test('day-to-night lighting and lamps transition continuously', () => {
  const clock = atmosphere.create();
  assert.equal(clock.setMode(1, 0, true), true);
  const day = clock.read(0);
  assert.equal(clock.setMode(2, 100), true);
  const start = clock.read(100);
  const middle = clock.read(100 + atmosphere.TRANSITION_MS / 2);
  const night = clock.read(100 + atmosphere.TRANSITION_MS);
  assert.equal(start.night, day.night);
  assert.equal(start.lamps, day.lamps);
  assert.equal(middle.transitioning, true);
  assert.ok(middle.night > day.night && middle.night < night.night);
  assert.ok(middle.lamps > day.lamps && middle.lamps < night.lamps);
  assert.equal(night.transitioning, false);
  assert.equal(night.hour, 0);
});

test('street sections retain their role widths and end on usable pavement', () => {
  const shoreTaper = [];
  for (const { x, y, w, h, role } of world.roads) {
    const horizontal = w > h;
    const width = horizontal ? h : w;
    const length = horizontal ? w : h;
    if (role === 'local') assert.equal(width, 2);
    if (role === 'main') assert.ok(width >= 2 && width <= 4);
    for (let along = 0; along < length; along++) {
      let usable = 0;
      for (let across = 0; across < width; across++) {
        const cx = x + (horizontal ? along : across) + .5;
        const cy = y + (horizontal ? across : along) + .5;
        if (world.roadAt(cx, cy) && world.free(cx, cy)) usable++;
      }
      assert.ok(usable > 0, `${role} section at ${x},${y}, offset ${along}`);
      if (usable < width) shoreTaper.push([x, y, along, usable]);
    }
  }
  assert.deepEqual(shoreTaper, [[38, 31, 19, 1], [38, 31, 20, 1], [38, 31, 21, 1], [38, 31, 22, 1]]);
});

test('the pond pier supports movement on its planks while water blocks its sides and tip', () => {
  const pier = world.objects.find(object => object.id === 'pier');
  const deck = art.pierLayout(pier);
  const player = { ...pier.entry };
  world.move(player, 1.2, 0);
  assert.ok(Math.abs(player.x - 25.7) < 1e-8);
  assert.ok(player.x < deck.l + deck.w);
  assert.equal(world.nearby(player)?.id, pier.id);

  const atTip = { ...player };
  world.move(atTip, 1, 0);
  assert.ok(atTip.x >= 25.7 && atTip.x < deck.l + deck.w);
  for (const dy of [-1, 1]) {
    const atRail = { ...player };
    world.move(atRail, 0, dy * 2);
    assert.ok(Math.abs(atRail.y - pier.y) > .5);
    assert.ok(atRail.y > deck.u && atRail.y < deck.u + deck.h);
  }
  assert.equal(world.free(26.01, 28), false);
  assert.equal(world.free(25.7, 29.01), false);
  assert.equal(world.free(17, 20), false);
  assert.equal(world.free(62.5, 44), true);
  assert.equal(world.free(63.3, 44), false);
});

test('the full pedestrian network and all building frontages connect to the main road', () => {
  const reaches = (from, to) => {
    const player = { ...from };
    world.move(player, to.x - from.x, to.y - from.y);
    return Math.hypot(player.x - to.x, player.y - to.y) < 1e-8;
  };
  const key = ({ x, y }) => Math.floor(y) * world.WIDTH + Math.floor(x);
  const start = { x: 8.5, y: 13.5 };
  assert.equal(world.roadRoleAt(start.x, start.y), 'main');
  assert.ok(world.free(start.x, start.y));

  const connected = new Set([key(start)]);
  const queue = [start];
  const offsets = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const [dx, dy] of offsets) {
      const next = { x: current.x + dx, y: current.y + dy };
      if (!world.pedestrianAt(next.x, next.y) || connected.has(key(next))) continue;
      if (!reaches(current, next) || !reaches(next, current)) continue;
      connected.add(key(next));
      queue.push(next);
    }
  }

  const surfaceByRole = {
    main: 'paving',
    local: 'paving',
    'plaza-edge': 'plaza',
    promenade: 'paving',
    sidewalk: 'cobble',
    footpath: 'park-path',
  };
  for (let y = .5; y < world.HEIGHT; y++) {
    for (let x = .5; x < world.WIDTH; x++) {
      if (!world.pedestrianAt(x, y)) continue;
      const tile = x + ',' + y;
      assert.ok(connected.has(key({ x, y })), 'disconnected paving at ' + tile);
      assert.notEqual(world.parcelAt(x, y)?.status, 'reserved', tile);
      assert.equal(world.isSea(x, y), false, tile);
      assert.equal(world.surface(x, y), surfaceByRole[world.roadRoleAt(x, y)], tile);
    }
  }
  assert.ok(world.plannedExits.every(exit => exit.active === false));

  for (const building of world.objects.filter(object => object.kind === 'building')) {
    const front = world.parcelForBuilding(building.id)?.front;
    assert.ok(front, building.id);
    const center = { x: Math.floor(front.road.x) + .5, y: Math.floor(front.road.y) + .5 };
    assert.ok(connected.has(key(center)), building.id + ' road connection');
    const route = [...front.approach, center];
    assert.ok(world.free(front.door.x, front.door.y), building.id + ' door');
    for (let index = 1; index < route.length; index++) {
      assert.ok(reaches(route[index - 1], route[index]), building.id + ' outbound');
      assert.ok(reaches(route[index], route[index - 1]), building.id + ' inbound');
    }
    if (building.entry) {
      assert.ok(reaches(front.door, building.entry), building.id + ' active entry');
      assert.equal(world.nearby(building.entry)?.id, building.id);
    }
  }
});

test('road edits preserve approved positions of landmarks and interaction objects', () => {
  const approvedPositions = {
    shop: [8, 8.5],
    games: [26, 8.5],
    'city-fountain': [17, 20],
    pond: [31, 28],
    'pond-waterfall': [31, 24.4],
    pier: [24.5, 28],
    'plaza-bench-west': [9.5, 24],
    'plaza-bench-east': [26, 20.5],
    bench1: [12.5, 25],
    bench2: [22.5, 25],
    'park-bench-3': [6.5, 28.5],
    'park-bench-4': [12.5, 29],
    'home-bench': [22, 46.5],
    'civic-bench': [58, 25],
    'coast-pier': [60.4, 44],
    'coast-bench-west': [58.5, 40],
    'coast-bench-south': [58.5, 53],
    'plaza-royal-bench': [14.65, 18.2],
    'plaza-east-apron-bench': [19.35, 18.2],
    'plaza-clock': [15.05, 21.35],
    'garden-bench-north': [81.5, 84],
    'garden-bench-south': [81.5, 89],
    'garden-bench-civic': [60.5, 18.5],
    'coast-view-bench': [58.5, 49.5],
    'coast-sunset-bench': [58.5, 59.5],
  };
  const byId = new Map(world.objects.map(object => [object.id, object]));
  for (const [id, position] of Object.entries(approvedPositions)) {
    const object = byId.get(id);
    assert.ok(object, id);
    assert.deepEqual([object.x, object.y], position, id);
    if (object.entry) {
      assert.ok(world.free(object.entry.x, object.entry.y), id + ' entry');
      assert.equal(world.nearby(object.entry)?.id, id, id + ' interaction');
    }
  }
});

test('the plaza seating frames an open north approach to the fountain', () => {
  const { center } = world.plazaPlan;
  const west = world.objects.find(object => object.id === 'plaza-royal-bench');
  const east = world.objects.find(object => object.id === 'plaza-east-apron-bench');
  assert.equal(west.x + east.x, center.x * 2);
  assert.equal(west.y, east.y);
  assert.deepEqual(world.plazaReport.rejected, []);
  assert.deepEqual([west.facing, east.facing], ['east', 'west']);
  for (const seat of [west, east]) {
    assert.deepEqual(seat.viewTarget, { x: center.x, y: west.y });
    const approach = { x: seat.entry.x, y: 16.5 };
    assert.ok(world.pedestrianAt(approach.x, approach.y));
    world.move(approach, 0, seat.entry.y - approach.y);
    assert.ok(Math.abs(approach.y - seat.entry.y) < 1e-8);
    assert.equal(world.nearby(seat.entry)?.id, seat.id);
  }

  const player = { x: center.x, y: 15.5 };
  world.move(player, 0, 2.8);
  assert.ok(Math.abs(player.y - 18.3) < 1e-8);
  assert.equal(world.free(center.x, center.y), false);
});

test('fountain cascades are staggered and freeze with reduced motion', () => {
  const first = art.socialWaterSample(100, 1, { wind: .4 }, 0);
  const east = art.socialWaterSample(100, 2, { wind: .4 }, 0);
  assert.notEqual(first.phase, east.phase);
  assert.notEqual(first.phase, art.socialWaterSample(550, 1, { wind: .4 }, 0).phase);
  const still = art.socialWaterSample(100, 1, { wind: .4 }, 0, true);
  assert.equal(still.drift, 0);
  assert.deepEqual(still, art.socialWaterSample(550, 2, { wind: .4 }, 0, true));
});

test('the plaza clock tracks fractional city hours and wraps at midnight', () => {
  const check = (time, hourDegrees, minuteDegrees) => {
    const angles = art.civicClockAngles(time);
    const degrees = angle => ((angle * 180 / Math.PI) % 360 + 360) % 360;
    assert.ok(Math.abs(degrees(angles.hour) - hourDegrees) < 1e-8);
    assert.ok(Math.abs(degrees(angles.minute) - minuteDegrees) < 1e-8);
  };
  check(6.5, 105, 90);
  check(12, 270, 270);
  check(24, 270, 270);
  check(23.5, 255, 90);
  const clock = atmosphere.create();
  clock.setMode(2, 0, true);
  const night = clock.read(0);
  assert.equal(atmosphere.format(night.hour), '00:00');
  check(night.hour, 270, 270);
});

test('slimmer plaza lamps leave the clock and seating clear of their bases', () => {
  const clock = world.objects.find(object => object.id === 'plaza-clock');
  const neighbors = world.objects.filter(object => ['plaza-royal-bench', 'plaza-east-apron-bench'].includes(object.id));
  for (const id of ['lamp2', 'lamp3']) {
    const lamp = world.objects.find(object => object.id === id);
    assert.equal(art.streetLampProfile(lamp, world).id, 'lamp-single');
    assert.equal(world.blocksWalk(lamp), false);
    for (const object of [clock, ...neighbors]) {
      const gapX = Math.abs(object.x - lamp.x) - (object.w + lamp.w) / 2;
      const gapY = Math.abs(object.y - lamp.y) - (object.h + lamp.h) / 2;
      assert.ok(Math.max(gapX, gapY) >= .5, id + ' clearance to ' + object.id);
    }
  }
});

test('the plaza fountain leaves a continuous perimeter and a clear north entrance', () => {
  const fountain = world.objects.find(object => object.id === 'city-fountain');
  const { center, original } = world.plazaPlan;
  assert.deepEqual({ x: fountain.x, y: fountain.y }, center);
  assert.ok(fountain.w < original.w / 4);
  assert.ok(fountain.h < original.h / 2);

  const lanes = [
    [{ x: 12.5, y: 16.3 }, { x: 22.5, y: 16.3 }],
    [{ x: 12.5, y: 22.5 }, { x: 22.5, y: 22.5 }],
    [{ x: 12.5, y: 16.3 }, { x: 12.5, y: 22.5 }],
    [{ x: 22.5, y: 16.3 }, { x: 22.5, y: 22.5 }],
    [{ x: center.x, y: 16.3 }, { x: center.x, y: 18.3 }],
  ];
  for (const [start, end] of lanes) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    for (const offset of [-.35, 0, .35]) {
      const origin = { x: start.x + (dy ? offset : 0), y: start.y + (dx ? offset : 0) };
      const player = { ...origin };
      assert.ok(world.free(player.x, player.y));
      world.move(player, dx, dy);
      assert.ok(Math.hypot(player.x - origin.x - dx, player.y - origin.y - dy) < 1e-8);
      world.move(player, -dx, -dy);
      assert.ok(Math.hypot(player.x - origin.x, player.y - origin.y) < 1e-8);
    }
  }
});

test('the plaza border openings align with four walkable approaches', () => {
  const { northSouth, eastWest } = world.plazaPlan.entrances;
  const x = (northSouth[0] + northSouth[1]) / 2;
  const y = (eastWest[0] + eastWest[1]) / 2;
  const approaches = [
    [{ x, y: 11.5 }, { x, y: 16.4 }, 'main'],
    [{ x, y: 25.5 }, { x, y: 22.5 }, 'main'],
    [{ x: 9.5, y }, { x: 14.5, y }, 'sidewalk'],
    [{ x: 26.5, y }, { x: 22.5, y }, 'local'],
  ];
  const reaches = (from, to) => {
    const player = { ...from };
    world.move(player, to.x - from.x, to.y - from.y);
    return Math.hypot(player.x - to.x, player.y - to.y) < 1e-8;
  };
  for (const [outside, inside, role] of approaches) {
    assert.equal(world.roadRoleAt(outside.x, outside.y), role);
    assert.equal(world.roadRoleAt(inside.x, inside.y), 'plaza-edge');
    assert.ok(reaches(outside, inside), role + ' inbound');
    assert.ok(reaches(inside, outside), role + ' outbound');
  }
});

test('market facade projection preserves source proportions and registers the east doorstep', () => {
  const market = world.objects.find(object => object.id === 'market-stall');
  const views = [
    ['east', 'front', 680, 460],
    ['north', 'right', 615, 480],
    ['west', 'back', 680, 476],
    ['south', 'left', 596, 480],
  ];
  for (const [facing, asset, naturalWidth, naturalHeight] of views) {
    const view = { ...market, facing };
    const result = art.marketProjection(view, { naturalWidth, naturalHeight });
    assert.ok(result.sy >= result.sx && result.sy <= result.sx * 1.10, facing);
    if (facing === 'east') {
      const [u, v] = [382, 441];
      const door = world.inverse(result.tx + result.sx * u, result.ty + result.shear * u + result.sy * v);
      assert.ok(Math.abs(door.x - market.w / 2) < 1e-8);
      assert.ok(Math.abs(door.y) < 1e-8);
    } else if (facing !== 'north') {
      const ground = result.ty + result.height + Math.max(0, result.shear * naturalWidth);
      assert.ok(Math.abs(ground - result.width / 4) < 1e-8, facing);
    }
    assert.ok(art.marketBuildingSpec(view).src.endsWith('/market-' + asset + '.webp'), facing);
  }
});

test('the east market entrance joins the main road and stops at the facade footprint', () => {
  const market = world.objects.find(object => object.id === 'market-stall');
  const doorstep = market.x + market.w / 2;
  const road = { x: doorstep + 1.9, y: market.y };
  assert.equal(world.roadRoleAt(road.x, road.y), 'main');
  assert.equal(world.roadRoleAt(doorstep + .65, road.y), 'sidewalk');
  const player = { ...road };
  world.move(player, -1.6, 0);
  assert.ok(Math.abs(player.x - doorstep - .3) < 1e-8);
  world.move(player, -.6, 0);
  assert.ok(player.x >= doorstep + .24);
  world.move(player, road.x - player.x, 0);
  assert.ok(Math.abs(player.x - road.x) < 1e-8);
});

test('the market forecourt reaches the road without narrowing the pond approach', () => {
  const market = world.objects.find(object => object.id === 'market-stall');
  const pond = world.objects.find(object => object.id === 'pond');
  const court = art.marketForecourt(world, market);
  assert.deepEqual(court, { x: 36.5, y: 17.5, w: 1.5, h: 3 });
  assert.ok(pond.y - pond.h / 2 - court.y - court.h >= 2.5);
  for (const offset of [-1.15, 0, 1.15]) {
    const player = { x: 38.4, y: market.y + offset };
    world.move(player, -1.6, 0);
    assert.ok(Math.abs(player.x - (court.x + .3)) < 1e-8);
    world.move(player, 1.6, 0);
    assert.ok(Math.abs(player.x - 38.4) < 1e-8);
  }
  const sidewalk = { x: 37.5, y: 16.5 };
  world.move(sidewalk, 0, 5);
  assert.ok(Math.abs(sidewalk.y - 21.5) < 1e-8);
});

test('market produce displays keep the entrance, sidewalk and pond approach clear', () => {
  const displays = world.objects.filter(object => object.kind === 'marketDisplay');
  assert.deepEqual(displays.map(object => object.type), ['table', 'crate', 'basket']);
  const pond = world.objects.find(object => object.id === 'pond');
  for (const display of displays) {
    assert.equal(world.blocksWalk(display), false);
    assert.equal(world.free(display.x, display.y), false);
    assert.ok(display.y + display.h / 2 < pond.y - pond.h / 2);
  }
  const walker = { x: 37.5, y: 17.5 };
  world.move(walker, 0, 6);
  assert.ok(Math.abs(walker.y - 23.5) < 1e-8);
  world.move(walker, 0, -6);
  assert.ok(Math.abs(walker.y - 17.5) < 1e-8);
});

test('the approved east market image carries source-sized fabric and foliage masks', () => {
  const spec = { facadeBuilding: 'market', facing: 'east' };
  const image = { naturalWidth: 680, naturalHeight: 460 };
  const fabric = art.paintedFabricPatches(spec, image);
  const foliage = art.paintedFoliagePatches(spec, image);
  assert.deepEqual(fabric.map(patch => patch.kind), ['awning', 'awning', 'banner']);
  assert.equal(foliage.length, 2);
  for (const patch of foliage) {
    assert.ok(patch.x - patch.rx > 0 && patch.x + patch.rx < image.naturalWidth);
    assert.ok(patch.y - patch.ry > 0 && patch.y + patch.ry < image.naturalHeight);
  }
  assert.deepEqual(art.paintedFabricPatches(spec, { ...image, naturalWidth: 679 }), []);
});

test('market windows and lanterns are mapped to the approved east image', () => {
  const spec = { facadeBuilding: 'market', facing: 'east' };
  const image = { naturalWidth: 680, naturalHeight: 460 };
  assert.deepEqual(art.paintedLightProfile(spec, image).map(([kind]) => kind),
    ['window', 'window', 'window', 'lamp', 'lamp']);
  assert.equal(art.paintedLightState('market', 12, 0, {}, 0, 0, 'lamp').bright, 0);
  assert.ok(art.paintedLightState('market', 0, 1, {}, 0, 0, 'lamp').bright > 0);
});

test('market windows follow opening hours while exterior lanterns remain on at night', () => {
  for (const hour of [8.5, 12, 19.5]) assert.equal(art.paintedBusinessActivity('market', hour), 1);
  for (const hour of [0, 7, 21, 23]) assert.equal(art.paintedBusinessActivity('market', hour), 0);
  for (const hour of [8, 20]) {
    const transition = art.paintedBusinessActivity('market', hour);
    assert.ok(transition > 0 && transition < 1);
  }
  const window = art.paintedLightState('market', 0, 1, {}, 0, 0, 'window');
  const lamp = art.paintedLightState('market', 0, 1, {}, 0, 0, 'lamp');
  assert.equal(window.bright, 0);
  assert.ok(window.dark > .9);
  assert.ok(lamp.bright > .5);
});

test('the market plinth clears the pond rim at its calibrated south end', () => {
  const market = world.objects.find(object => object.id === 'market-stall');
  const pond = world.objects.find(object => object.id === 'pond');
  const image = { naturalWidth: 680, naturalHeight: 460 };
  const m = art.marketProjection(market, image);
  const [u, v] = [2, 422];
  const base = world.inverse(m.tx + m.sx * u, m.ty + m.shear * u + m.sy * v);
  const pondRim = pond.y - pond.h / 2 - .32;
  assert.ok(pondRim - (market.y + base.y) > .25);
  assert.equal(art.marketBuildingSpec(market).width, m.width);
});

test('both cafe tables sit on the timber terrace clear of the park path', () => {
  const tables = world.objects.filter(object => object.kind === 'cafeTable');
  assert.equal(tables.length, 2);
  for (const table of tables) {
    assert.equal(world.surface(table.x, table.y), 'wood-terrace');
    assert.equal(world.blocksWalk(table), false);
  }
  const walker = { x: 5.5, y: 23.5 };
  world.move(walker, 0, 3);
  assert.ok(Math.abs(walker.y - 26.5) < 1e-8);
  world.move(walker, 0, -3);
  assert.ok(Math.abs(walker.y - 23.5) < 1e-8);
  const cafe = world.parcelForBuilding('cafe');
  assert.ok(world.free(cafe.front.door.x, cafe.front.door.y));
});

test('the rear cafe threshold reaches the timber deck from the park path', () => {
  const cafe = world.objects.find(object => object.id === 'cafe');
  const deckLink = art.cafeTerraceLanding(cafe);
  const x = deckLink.x + deckLink.w / 2;
  const player = { x, y: 24.5 };
  assert.equal(world.walkClass(x, player.y), 'path');
  assert.equal(world.surface(x, deckLink.y + deckLink.h - .01), 'wood-terrace');
  world.move(player, 0, -2.7);
  assert.ok(Math.abs(player.y - 21.8) < 1e-8);
  world.move(player, 0, -.5);
  assert.ok(player.y >= cafe.y + cafe.h / 2 + .24);
  world.move(player, 0, 24.5 - player.y);
  assert.ok(Math.abs(player.y - 24.5) < 1e-8);
});

test('cafe parasol panels ripple separately and stop with reduced motion', () => {
  const first = art.cafeCanopyOffsets(500, 35, .9);
  const later = art.cafeCanopyOffsets(1100, 35, .9);
  assert.equal(first.length, 8);
  assert.notDeepEqual(first, later);
  assert.ok(new Set(first.map(panel => panel.hem)).size > 1);
  assert.ok(first.every(({ dx, dy, hem }) => Math.abs(dx) <= 1.4 && Math.abs(dy) <= 3.05 && hem >= 2.5 && hem <= 4.3));
  assert.ok(art.cafeCanopyOffsets(500, 35, .9, true).every(
    ({ dx, dy, hem }) => dx === 0 && dy === 0 && hem === 3.4));
});

test('each cafe table has one accessible seat aligned with its rendered chair', () => {
  assert.notEqual(world.nearby({ x: 4.6, y: 21.8 })?.kind, 'cafeSeat');
  const seats = world.objects.filter(object => object.kind === 'cafeSeat');
  assert.equal(seats.length, 2);
  for (const seat of seats) {
    const table = world.objects.find(object => object.id === seat.tableId);
    const chair = world.cafeChairLayout(table).find(({ dx }) => dx > 0);
    assert.deepEqual([seat.x, seat.y], [chair.x, chair.y]);
    assert.equal(seat.action, 'sit');
    assert.equal(world.free(seat.entry.x, seat.entry.y), true);
    assert.equal(world.nearby(seat.entry)?.id, seat.id);
    const walker = { x: 5.5, y: seat.entry.y };
    world.move(walker, seat.entry.x - walker.x, 0);
    assert.ok(Math.abs(walker.x - seat.entry.x) < 1e-8);
  }
});

test('the north market plinth leaves a visible buffer at the pond rim', () => {
  const stall = world.objects.find(object => object.id === 'market-stall');
  const pond = world.objects.find(object => object.id === 'pond');
  const north = art.marketProjection({ ...stall, facing: 'north' }, { naturalWidth: 615, naturalHeight: 480 });
  const rim = pond.y - pond.h / 2 - .32;
  for (const [u, v] of [[3, 451], [8, 463], [30, 472], [60, 475]]) {
    const ground = world.inverse(north.tx + north.sx * u, north.ty + north.shear * u + north.sy * v);
    assert.ok(rim - (stall.y + ground.y) > .25, 'north plinth clearance');
  }
});

test('the north trade trees alternate two approved species off the walking network', () => {
  const row = world.objects.filter(object => object.group === 'trade-north');
  assert.deepEqual(row.map(tree => tree.species),
    ['tree-green', 'tree-gold', 'tree-green', 'tree-gold', 'tree-green', 'tree-gold']);
  for (const tree of row) {
    assert.equal(tree.sizeClass, 'medium');
    assert.equal(world.blocksWalk(tree), false);
  }
});

test('the north residential row mixes young and mature sizes clear of paths', () => {
  const row = world.objects.filter(object => object.group === 'homes-north');
  assert.deepEqual(row.map(tree => tree.sizeClass), ['small', 'large', 'medium']);
  assert.deepEqual(row.map(tree => tree.visualScale), [.70, 1.32, 1]);
  for (const tree of row) assert.equal(world.blocksWalk(tree), false);
});

test('south residential groves leave future exits and development reserves clear', () => {
  const trees = world.objects.filter(object => object.group?.startsWith('south-homes-'));
  const groups = ['south-homes-west', 'south-homes-central', 'south-homes-east'];
  assert.deepEqual(groups.map(group => trees.filter(tree => tree.group === group).length), [2, 3, 3]);
  for (const tree of trees) {
    assert.equal(world.blocksWalk(tree), false);
    assert.notEqual(world.parcelAt(tree.x, tree.y)?.status, 'reserved');
  }
  for (const exit of world.plannedExits) {
    const walker = { x: exit.x, y: 122.5 };
    world.move(walker, 0, 4.5);
    assert.ok(Math.abs(walker.y - exit.y) < 1e-8);
    assert.equal(exit.active, false);
  }
});

test('wind shears the tree crown while the lower trunk keeps its original placement', () => {
  const calls = [];
  const ctx = Object.fromEntries(['save', 'translate', 'transform', 'drawImage', 'restore']
    .map(name => [name, (...args) => calls.push([name, ...args])]));
  const image = { naturalWidth: 200, naturalHeight: 300 };
  const bounds = { x: 12, y: 20, w: 100, h: 150 };
  art.paintTreeWind(ctx, image, bounds, 'tree-green', .025);
  assert.deepEqual(calls[2], ['transform', 1, 0, .025, 1, 0, 0]);
  assert.deepEqual(calls.at(-1), ['drawImage', image, 0, 168, 200, 132, 12, 104, 100, 66]);
  calls.length = 0;
  art.paintTreeWind(ctx, image, bounds, 'tree-green', 0);
  assert.deepEqual(calls, [['drawImage', image, 12, 20, 100, 150]]);
});

test('falling leaves and petals descend within the tree and honor motion budgets', () => {
  for (const kind of ['leaf', 'petal']) {
    const samples = [0, 500, 1000, 1500].map(t => art.treeFallSample(t, 'tree', 0, kind));
    assert.ok(samples.every(({ x, y, alpha }) => Math.abs(x) <= .3 && y >= .18 && y <= .96 && alpha >= 0 && alpha <= 1));
    assert.ok(new Set(samples.map(point => point.y)).size > 1);
    const still = art.treeFallSample(1500, 'tree', 0, kind, true);
    assert.equal(still.alpha, 0);
    assert.equal(still.travel, 0);
  }
  assert.equal(art.landscapeLifeBudget(2, false, true).foliage, 0);
  assert.ok(art.landscapeLifeBudget(2, true).foliage < art.landscapeLifeBudget(2, false).foliage);
});

test('park drifts form two flowering clusters in the grass between the paths', () => {
  const drifts = world.landscapeBeds.filter(bed => bed.id.includes('-drift-'));
  assert.equal(drifts.length, 6);
  for (const bed of drifts) {
    assert.equal(world.surface(bed.x, bed.y), 'grass');
    assert.equal(world.blocksWalk(bed), false);
  }
  for (const y of [33.5, 35.5]) {
    const walker = { x: 3.5, y };
    world.move(walker, 9, 0);
    assert.ok(Math.abs(walker.x - 12.5) < 1e-8);
  }
});

test('grass tones vary across terrain without abrupt shifts between adjacent tiles', () => {
  const tones = new Set();
  for (let y = 0; y < world.HEIGHT; y++) {
    for (let x = 0; x < world.WIDTH; x++) {
      const tone = art.grassTone(x, y);
      tones.add(tone);
      assert.ok(Math.abs(tone - art.grassTone(x + 1, y)) <= 1);
      assert.ok(Math.abs(tone - art.grassTone(x, y + 1)) <= 1);
    }
  }
  assert.deepEqual([...tones].sort((a, b) => a - b), [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
});

test('grass accents are stable and break the base texture three-tile repeat', () => {
  const types = new Set();
  let accents = 0;
  let different = 0;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const accent = art.grassAccentAt(x, y);
      assert.equal(art.grassAccentAt(x, y), accent);
      types.add(accent);
      if (accent) accents++;
      if (accent !== art.grassAccentAt(x + 3, y)) different++;
    }
  }
  assert.deepEqual([...types].sort(), [0, 1, 2, 3]);
  assert.ok(accents > 150 && accents < 270);
  assert.ok(different > 200);
});

test('long grass, bare soil and small plants only occur away from paved edges', () => {
  const variants = new Set();
  for (let y = 1; y < world.HEIGHT - 1; y++) {
    for (let x = 1; x < world.WIDTH - 1; x++) {
      const cover = art.grassCoverAt(world, x, y, art.grassAccentAt(x, y));
      if (!cover) continue;
      variants.add(cover);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        assert.equal(world.surface(x + dx, y + dy), 'grass');
      }
    }
  }
  assert.deepEqual([...variants].sort(), [5, 6, 7, 8, 9]);
});

test('grass wind uses bounded phases and turns off at low quality or reduced motion', () => {
  const phases = new Set();
  for (let t = 0; t <= 5000; t += 100) phases.add(art.grassWindPhase(t, 5, 9, 1));
  assert.deepEqual([...phases].sort((a, b) => a - b), [-2, -1, 0, 1, 2]);
  assert.equal(art.grassWindPhase(1000, 5, 9, 0), 0);
  assert.equal(art.grassWindBudget(0, false, false), 0);
  assert.equal(art.grassWindBudget(2, false, true), 0);
  assert.ok(art.grassWindBudget(2, true, false) < art.grassWindBudget(2, false, false));
});

test('grass transitions shade only the turf next to a path or building', () => {
  assert.equal(art.grassEdgeAt(world, 3, 34), 5);
  assert.equal(art.grassEdgeAt(world, 3, 33), 0);
  const facade = {
    surface: () => 'grass',
    parcelAt: (x, y) => x === 1.5 && y === .5 ? { status: 'occupied' } : null,
  };
  assert.equal(art.grassEdgeAt(facade, 0, 0), 2);
  assert.equal(art.grassEdgeAt(facade, 1, 0), 0);
});

test('tree canopies leave building doors visible from the isometric camera', () => {
  const maple = { x: 28, y: 46, species: 'tree-maple', visualScale: 0.7 };
  assert.equal(world.treeClearsDoorways(maple), false);
  assert.equal(world.treeClearsDoorways({ ...maple, x: 33 }), true);
  for (const tree of world.objects.filter(object => object.kind === 'tree')) {
    assert.ok(world.treeClearsDoorways(tree), tree.id);
  }
});

test('roadside lamps mirror the sprite, bulb and ground light together', () => {
  const lamp = id => world.objects.find(object => object.id === id);
  const near = art.specFor(lamp('lamp0'), world);
  const far = art.specFor(lamp('lamp1'), world);
  assert.equal(near.mirrorX, false);
  assert.equal(far.mirrorX, true);
  assert.equal(art.specFor(lamp('lamp2'), world).mirrorX, false);
  assert.equal(art.specFor(lamp('lamp3'), world).mirrorX, true);
  assert.equal(art.specFor(lamp('lamp11'), world).mirrorX, false);

  for (const [left, right] of [[near, far], [art.botanicalLampSpec(near), art.botanicalLampSpec(far)]]) {
    const image = { naturalWidth: 135, naturalHeight: 384 };
    const [a] = art.streetBulbPoints(left, image, 0, 0, 1);
    const [b] = art.streetBulbPoints(right, image, 0, 0, 1);
    assert.ok(Math.abs(a.x + b.x) < 1e-9);
    assert.equal(a.y, b.y);
    const foot = art.streetGroundFootprint(lamp('lamp1'), world, () => [0, 0], 1, { spread: 1 }, right);
    assert.equal(foot.x, -12);
  }
});

test('all four road directions keep lamp height and base alignment', () => {
  const lamp = { id: 'orientation-fixture', kind: 'lamp', x: 10, y: 10 };
  const image = { naturalWidth: 135, naturalHeight: 384 };
  const profiles = [
    ['east', 1, 0, false, 1],
    ['north', 0, -1, false, .82],
    ['west', -1, 0, true, .82],
    ['south', 0, 1, true, 1],
  ];
  for (const [facing, dx, dy, mirrorX, projectionWidth] of profiles) {
    const road = { roadAt: (x, y) => x === 10 + dx && y === 10 + dy };
    const spec = art.botanicalLampSpec(art.specFor(lamp, road));
    assert.equal(spec.facing, facing);
    assert.equal(spec.mirrorX, mirrorX);
    assert.equal(spec.projectionWidth, projectionWidth);
    const rect = art.geometry(spec, image, 200, 300, 1);
    assert.ok(Math.abs(rect.x + rect.w * spec.anchorX - 200) < 1e-9);
    assert.ok(Math.abs(rect.h - 164.0663) < 1e-9);
    assert.equal(rect.w, spec.width * projectionWidth);
    const [bulb] = art.streetBulbPoints(spec, image, 200, 300, 1);
    assert.equal(bulb.x < 200, mirrorX);
  }
});

test('authored single and double civic lamps keep their distinct artwork and emitters', () => {
  for (const [id, style, emitters] of [['lamp2', 'single', 1], ['lamp10', 'double', 2]]) {
    const lamp = world.objects.find(object => object.id === id);
    assert.equal(lamp.lampStyle, style);
    const otherDistrict = { districtAt: () => style === 'single' ? 'civic' : 'trade' };
    const classic = art.specFor(lamp, otherDistrict);
    const botanical = art.botanicalLampSpec(classic);
    assert.ok(classic.src.endsWith('/lamp-' + style + '.webp'));
    assert.ok(botanical.src.endsWith('/lamp-' + style + '-botanical.webp'));
    for (const design of [classic, botanical]) {
      const image = { naturalWidth: 197, naturalHeight: 384 };
      const bulbs = art.streetBulbPoints(design, image, 0, 0, 1);
      assert.equal(bulbs.length, emitters);
      if (emitters === 2) {
        assert.equal(design.mirrorX, false);
        assert.ok(bulbs[0].x < 0 && bulbs[1].x > 0);
      }
    }
  }
});

test('the east park street lamp sits beside the sidewalk without blocking the pedestrian grid', () => {
  const lamp = world.objects.find(object => object.id === 'lamp5');
  assert.equal(world.walkClass(lamp.x, lamp.y), 'none');
  assert.equal(world.walkClass(lamp.x, lamp.y + 1), 'sidewalk');
  assert.equal(world.blocksWalk(lamp), false);
  assert.equal(world.free(lamp.x, lamp.y + 1), true);
});

test('coastal promenade lamps stay equally spaced along the outer edge', () => {
  const lamps = world.objects.filter(object => object.id.startsWith('coast-lamp-'));
  assert.equal(lamps.length, 3);
  for (const [index, lamp] of lamps.entries()) {
    assert.equal(lamp.x, lamps[0].x);
    assert.equal(lamp.y, lamps[0].y + index * 8);
    assert.equal(world.roadRoleAt(lamp.x - 1, lamp.y), 'promenade');
    assert.equal(world.blocksWalk(lamp), false);
  }
});

test('lamp bases leave the placement buffer and interaction points clear', () => {
  const lamps = world.objects.filter(object => object.kind === 'lamp');
  assert.ok(lamps.length > 0);
  for (const lamp of lamps) {
    for (const object of world.objects) {
      if (object === lamp) continue;
      const gapX = Math.abs(object.x - lamp.x) - (object.w + lamp.w) / 2;
      const gapY = Math.abs(object.y - lamp.y) - (object.h + lamp.h) / 2;
      assert.ok(Math.max(gapX, gapY) >= .2, lamp.id + ' placement buffer to ' + object.id);
      if (object.entry) {
        assert.ok(Math.hypot(object.entry.x - lamp.x, object.entry.y - lamp.y) >= 1.5,
          lamp.id + ' clearance to ' + object.id + ' entry');
      }
    }
  }
});

test('lamp emitters follow the measured glass centers after projection', () => {
  const image = { naturalWidth: 135, naturalHeight: 384 };
  for (const [id, classicCenters, botanicalCenters] of [
    ['lamp2', [[.760, .212]], [[.757, .289]]],
    ['lamp3', [[.760, .212]], [[.757, .289]]],
    ['lamp10', [[.131, .269], [.870, .269]], [[.164, .329], [.834, .329]]],
  ]) {
    const lamp = world.objects.find(object => object.id === id);
    const classic = art.specFor(lamp, world);
    for (const [design, centers] of [[classic, classicCenters], [art.botanicalLampSpec(classic), botanicalCenters]]) {
      const rect = art.geometry(design, image, 200, 300, 1.3);
      const bulbs = art.streetBulbPoints(design, image, 200, 300, 1.3);
      assert.equal(bulbs.length, centers.length);
      for (const [index, [u, v]] of centers.entries()) {
        const x = rect.x + rect.w * (design.mirrorX ? 1 - u : u);
        const y = rect.y + rect.h * v;
        assert.ok(Math.hypot(bulbs[index].x - x, bulbs[index].y - y) < 1e-9, id);
      }
    }
  }
});

test('street lamps retain warm bulb, volume and ground light through fog', () => {
  const lamp = world.objects.find(object => object.id === 'lamp3');
  const spec = art.botanicalLampSpec(art.specFor(lamp, world));
  const image = { naturalWidth: 135, naturalHeight: 384 };
  const project = () => [200, 300];
  const sources = (lamps, weather) => {
    const state = art.streetLampState(0, 0, lamps, weather, true);
    return art.nightLightSources([], [{ o: lamp, a: spec, image, state }], project, 1, .44, weather);
  };
  assert.deepEqual(sources(0, {}), []);
  const clear = sources(1, {});
  const fog = sources(1, { fog: 1 });
  assert.deepEqual(clear.map(light => light.kind), ['streetGround', 'streetVolume', 'bulb']);
  assert.ok([...clear, ...fog].every(light => light.warm && light.power > 0));

  assert.equal(clear[0].rx, 160);
  assert.ok(Math.abs(fog[0].rx / clear[0].rx - 1.18) < 1e-9);
  assert.ok(fog[1].rx > clear[1].rx);
  assert.ok(clear[0].x < 200);
  assert.deepEqual(fog[2], clear[2]);
  assert.deepEqual(clear[2].core, art.streetBulbPoints(spec, image, 200, 300, 1)[0]);
});

test('gazebo artwork scales to each placed footprint and shares its ground anchor', () => {
  const gazebo = id => world.objects.find(object => object.id === id);
  const large = art.specFor(gazebo('park-gazebo'), world);
  const small = art.specFor(gazebo('garden-gazebo'), world);
  assert.ok(large.width > small.width);
  for (const [object, spec] of [[gazebo('park-gazebo'), large], [gazebo('garden-gazebo'), small]]) {
    assert.match(spec.src, /social\/gazebo\.webp$/);
    assert.ok(spec.width < world.TILE * (object.w + object.h));
    assert.equal(world.blocksWalk(object), false);
    const image = { naturalWidth: 697, naturalHeight: 768 };
    const [x, y] = [200, 300];
    const rect = art.geometry({ anchorX: .5, ...spec }, image, x, y, 1);
    assert.ok(Math.abs(rect.y + rect.h - y - spec.groundDepth) < 1e-9);
  }
});

test('the opposing botanical garden benches share an open paved approach', () => {
  const north = world.objects.find(object => object.id === 'garden-bench-north');
  const south = world.objects.find(object => object.id === 'garden-bench-south');
  assert.equal(north.facing, 'south');
  assert.equal(south.facing, 'north');
  assert.equal(north.entry.x, south.entry.x);
  for (let y = north.entry.y; y < south.entry.y; y += .25) {
    assert.equal(world.gardenPathAt(north.entry.x, y), true);
    assert.equal(world.free(north.entry.x, y), true);
  }
  const visitor = { ...north.entry };
  world.move(visitor, 0, south.entry.y - north.entry.y);
  assert.equal(world.nearby(visitor)?.id, south.id);
});

test('the rounded pond shoreline agrees with movement and water effects', () => {
  const pond = world.objects.find(object => object.id === 'pond');
  const outline = world.pondOutline(pond);
  for (const [i, [x, y]] of outline.entries()) {
    const [ax, ay] = outline[(i + outline.length - 1) % outline.length];
    const [bx, by] = outline[(i + 1) % outline.length];
    const cross = (x - ax) * (by - y) - (y - ay) * (bx - x);
    const dot = (x - ax) * (bx - x) + (y - ay) * (by - y);
    assert.ok(Math.abs(Math.atan2(cross, dot)) < Math.PI / 6);
  }
  const corners = [[25.4, 23.4], [36.6, 23.4], [36.6, 32.6], [25.4, 32.6]];
  for (const [x, y] of corners) {
    assert.equal(world.pondContains(pond, x, y), false);
    assert.equal(world.free(x, y), true);
    assert.equal(art.waterOnly(world, x, y, .1, .1), false);
  }
  assert.equal(world.pondContains(pond, pond.x, pond.y), true);
  assert.equal(world.free(pond.x, pond.y), false);
  assert.equal(art.waterOnly(world, pond.x, pond.y, .1, .1), true);
  assert.equal(world.free(25.7, 28), true);
  assert.equal(art.waterOnly(world, 25.7, 28, .1, .1), false);
});

test('pond shore clusters vary in type and leave the pier and paths clear', () => {
  const pond = world.objects.find(object => object.id === 'pond');
  const pier = world.objects.find(object => object.id === 'pier');
  const plants = art.pondShoreLayout(world, pond);
  assert.equal(plants.length, 9);
  assert.equal(new Set(plants.map(plant => plant.id)).size, 4);
  assert.equal(art.pondShoreLayout(world, pond), plants);
  for (const { x, y } of plants) {
    assert.equal(world.pondContains(pond, x, y), false);
    assert.equal(world.free(x, y), true);
    assert.equal(world.pedestrianAt(x, y), false);
    assert.ok(Math.hypot(x - pier.entry.x, y - pier.entry.y) > 2);
  }
});

test('pond ripples drift continuously within a calm range and freeze under reduced motion', () => {
  const initial = art.pondRipple(0, 4, .6);
  assert.notDeepEqual(art.pondRipple(1800, 4, .6), initial);
  assert.deepEqual(art.pondRipple(1800, 4, .6, true), initial);
  for (let t = 0; t < 12000; t += 250) {
    const ripple = art.pondRipple(t, 4, 1);
    assert.ok(Math.abs(ripple.dx) <= .24 && Math.abs(ripple.dy) <= .085);
    assert.ok(ripple.span >= .34 && ripple.span <= .6);
    assert.ok(ripple.alpha >= .045 && ripple.alpha <= .151);
  }
});

test('pond lilies have distinct sizes and keep their full drift clear of the shore and pier', () => {
  const pond = world.objects.find(object => object.id === 'pond');
  const still = art.pondLilyPoses(pond, 0, 0, true);
  assert.equal(still.length, 8);
  assert.ok(new Set(still.map(lily => lily.scale)).size >= 4);
  assert.deepEqual(art.pondLilyPoses(pond, 4500, 1, true), still);
  assert.notDeepEqual(art.pondLilyPoses(pond, 4500, 1), still);
  for (let time = 0; time <= 12000; time += 500) {
    for (const { x, y } of art.pondLilyPoses(pond, time, 1)) {
      assert.ok(art.waterOnly(world, x - .32, y - .32, .64, .64));
    }
  }
});

test('pond reflections originate at the curved shore and stay on water', () => {
  const sources = art.reflectionSources(world).filter(source => source.id.endsWith('-pond'));
  assert.ok(sources.some(source => source.tree));
  assert.ok(sources.some(source => !source.tree));
  for (const source of sources) {
    const strips = art.reflectionStrips(world, source, 1700, .7, 6);
    assert.ok(strips.length > 0, source.id);
    for (const { x, y, w, h } of strips) assert.ok(art.waterOnly(world, x, y, w, h), source.id);
  }
});

test('the west pond approach links the park path to the fishing deck', () => {
  for (const x of [21, 22]) {
    assert.equal(world.gardenPathAt(x + .5, 27.5), true);
    assert.equal(art.groundProfile(world, x, 27).texture, 'park-path');
  }
  const visitor = { x: 20.5, y: 27.5 };
  world.move(visitor, 4, 0);
  assert.ok(Math.abs(visitor.x - 24.5) < 1e-9);
  assert.equal(world.onDeck(visitor.x, visitor.y, false), true);
  assert.equal(world.nearby(visitor)?.id, 'pier');
});

test('waterfall bank rocks stay in the pond and away from the pier', () => {
  const waterfall = world.objects.find(object => object.id === 'pond-waterfall');
  const rocks = art.waterfallBankRocks(waterfall);
  assert.equal(rocks.length, 5);
  assert.ok(new Set(rocks.map(rock => rock.height)).size >= 3);
  for (const { x, y, radius } of rocks) {
    assert.ok(art.waterOnly(world, x - radius, y - radius, radius * 2, radius * 2));
    assert.equal(world.pedestrianAt(x, y), false);
  }
});

test('waterfall streaks accelerate downward and fade across staggered cycles', () => {
  const sample = t => art.waterfallFlowSample(t, 0, 0);
  assert.equal(sample(0).alpha, 0);
  assert.ok(sample(550).alpha > sample(1050).alpha);
  assert.ok(sample(700).fall - sample(600).fall > sample(200).fall - sample(100).fall);
  assert.notDeepEqual(art.waterfallFlowSample(550, 1, 0), sample(550));
  assert.ok(sample(1100).fall < .05 && sample(1100).alpha < .02);
  assert.notEqual(sample(550).fall, sample(1650).fall);
  assert.notEqual(sample(550).alpha, sample(1650).alpha);
});

test('waterfall spray rises, falls and fades within a bounded fan', () => {
  const start = art.waterfallImpactSample(0, 0, 0);
  const peak = art.waterfallImpactSample(380, 0, 0);
  const landing = art.waterfallImpactSample(690, 0, 0);
  assert.equal(start.rise, 0);
  assert.equal(start.alpha, 0);
  assert.ok(peak.rise > landing.rise);
  assert.ok(peak.alpha > landing.alpha);
  assert.notEqual(art.waterfallImpactSample(1140, 0, 0).rise, peak.rise);
  for (let i = 0; i < 10; i++) {
    const sample = art.waterfallImpactSample(1500, i, 12);
    assert.ok(Math.abs(sample.dx) <= .14 && sample.rise <= .065);
  }
});

test('coastal foam crests vary along the shore and hold still under reduced motion', () => {
  const calm = art.coastalFoamBand(0, 41, 0, {});
  const next = art.coastalFoamBand(0, 42, 0, {});
  assert.notEqual(calm.span, next.span);
  assert.notEqual(calm.bow, next.bow);
  assert.notDeepEqual(art.coastalFoamBand(1800, 41, 0, {}), calm);
  assert.deepEqual(art.coastalFoamBand(1800, 41, 0, {}, true), calm);
  for (let y = 36; y <= 59; y++) {
    const band = art.coastalFoamBand(2300, y, 0, { wind: 1 });
    assert.ok(band.start + band.span < 1);
    assert.ok(band.offset > .06 && band.alpha > 0);
  }
});

test('coastal wind changes ease into faster waves while preserving phase continuity', () => {
  const initial = art.stepCoastalMotion(null, 1000, 0);
  const calm = art.stepCoastalMotion(initial, 1050, 0);
  const switchWind = art.stepCoastalMotion(calm, 1050, 1);
  assert.deepEqual(switchWind, calm);
  const firstWind = art.stepCoastalMotion(switchWind, 1100, 1);
  assert.ok(firstWind.wind > 0 && firstWind.wind < .2);
  assert.ok(firstWind.phase - calm.phase > calm.phase - initial.phase);
  let windy = firstWind;
  for (let t = 1150; t <= 2300; t += 50) windy = art.stepCoastalMotion(windy, t, 1);
  assert.ok(windy.wind > .9);
  assert.deepEqual(art.stepCoastalMotion(windy, 2350, 0, true), { ...windy, at: 2350 });
});

test('both pier railings sort around the angler without adding collision objects', () => {
  for (const pier of world.objects.filter(object => object.kind === 'pier')) {
    const actor = { id: '@actor', ...pier.entry };
    const rails = art.pierDepthLayers(pier);
    const nearby = rails.filter(rail => Math.abs(rail.x - actor.x) < .5);
    const sorted = art.orderScene([...nearby, actor]);
    assert.ok(sorted.slice(0, sorted.indexOf(actor)).some(rail => rail.y < actor.y));
    assert.ok(sorted.slice(sorted.indexOf(actor) + 1).some(rail => rail.y > actor.y));
    assert.ok(nearby.every(rail => rail.y < actor.y ? sorted.indexOf(rail) < sorted.indexOf(actor) :
      sorted.indexOf(rail) > sorted.indexOf(actor)));
    assert.ok(rails.every(rail => !world.objects.includes(rail)));
    assert.equal(world.free(actor.x, actor.y), true);
  }
});

test('coastal boat hulls follow their authored dimensions and fit offshore', () => {
  const [sail, row, blue] = world.coastBoats;
  assert.ok(art.coastBoatScale(row) < art.coastBoatScale(blue));
  assert.ok(art.coastBoatScale(blue) < art.coastBoatScale(sail));
  for (const boat of world.coastBoats) {
    const hullWidth = 82 * art.coastBoatScale(boat);
    assert.ok(hullWidth < world.TILE * (boat.w + boat.h));
    const { x, y } = art.coastBoatPose(boat, 1700, false, { wind: 1 });
    assert.ok(art.waterOnly(world, x - boat.w / 2, y - boat.h / 2, boat.w, boat.h));
  }
});

test('coastal boat projection distinguishes beam from length at the same overall span', () => {
  const slender = art.coastBoatProjection({ w: 2.2, h: .8 });
  const broad = art.coastBoatProjection({ w: 1.9, h: 1.1 });
  assert.ok(Math.abs(slender.x - broad.x) < 1e-9);
  assert.ok(slender.y < broad.y);
  assert.deepEqual(art.coastBoatProjection({}), { x: 1, y: 1 });
  for (const boat of world.coastBoats) {
    const scale = art.coastBoatProjection(boat);
    assert.ok(scale.x > 0 && scale.y > 0);
  }
});

test('boat motion follows the sea phase and wakes stay clear of land and decks', () => {
  for (const boat of world.coastBoats) {
    const pose = art.coastBoatPose(boat, 1000, false, { wind: .8 }, 2);
    assert.deepEqual(art.coastBoatPose(boat, 4000, false, { wind: .8 }, 2), pose);
    assert.notEqual(art.coastBoatPose(boat, 1000, false, { wind: .8 }, 3).bob, pose.bob);
    const strips = art.boatWake(world, boat, pose, 2, 3);
    assert.equal(strips.length, 3);
    for (const strip of strips) assert.ok(art.waterOnly(world, strip.x, strip.y, strip.w, strip.h));
    assert.deepEqual(art.coastBoatPose(boat, 4000, true, { wind: 1 }, 3),
      { x: boat.x, y: boat.y, bob: 0, roll: 0 });
  }
});

test('the lighthouse stands on shore without blocking the promenade', () => {
  const tower = world.objects.find(object => object.kind === 'lighthouse');
  assert.ok(tower);
  assert.equal(world.surface(tower.x, tower.y), 'pond-shore');
  assert.ok(Math.abs(world.shoreX(tower.y) - tower.x - 1.15) < 1e-9);
  assert.equal(world.blocksWalk(tower), false);
  const visitor = { x: 55.5, y: 34 };
  world.move(visitor, 0, 3);
  assert.ok(Math.abs(visitor.y - 37) < 1e-9);
});

test('lighthouse sweep completes one rotation and stays fixed with reduced motion', () => {
  assert.deepEqual(art.lighthouseSweep(12000), { dx: 1, dy: 0 });
  assert.ok(art.lighthouseSweep(3000).dy > .99);
  assert.ok(art.lighthouseSweep(6000).dx < -.99);
  assert.deepEqual(art.lighthouseSweep(6000, true), { dx: 1, dy: 0 });
});

test('night ambient tone retains detail and responds to fog and cloud cover', () => {
  assert.deepEqual(art.nightAmbientTone(0), [255, 255, 255]);
  const clear = art.nightAmbientTone(.44);
  const cloudy = art.nightAmbientTone(.44, { cloud: 1 });
  const foggy = art.nightAmbientTone(.44, { fog: 1 });
  assert.ok(clear[0] < clear[1] && clear[1] < clear[2]);
  assert.ok(foggy[0] > clear[0] && cloudy[2] < clear[2]);
  assert.ok(art.nightAmbientTone(.22).every((channel, i) => channel > clear[i] && channel < 255));
});
