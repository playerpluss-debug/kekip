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
  assert.deepEqual([...tones].sort((a, b) => a - b), [-2, -1, 0, 1, 2]);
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
  assert.deepEqual([...variants].sort(), [5, 6, 7]);
});

test('grass wind uses bounded phases and turns off at low quality or reduced motion', () => {
  const phases = new Set();
  for (let t = 0; t <= 360000; t += 100) phases.add(art.grassWindPhase(t, 5, 9, 1));
  assert.deepEqual([...phases].sort((a, b) => a - b), [-2, -1, 0, 1, 2]);
  assert.equal(art.grassWindPhase(1000, 5, 9, 0), 0);
  assert.equal(art.grassWindBudget(0, false, false), 0);
  assert.equal(art.grassWindBudget(2, false, true), 0);
  assert.ok(art.grassWindBudget(2, true, false) < art.grassWindBudget(2, false, false));
});

test('grass transitions shade only the turf next to a path or building', () => {
  const paved = {surface:(x,y)=>y===.5?'grass':'paving'};
  assert.equal(art.grassEdgeAt(paved,0,0),5);
  assert.equal(art.grassEdgeAt(paved,0,1),0);
  const facade = {
    surface: () => 'grass',
    parcelAt: (x, y) => x === 1.5 && y === .5 ? { status: 'occupied' } : null,
  };
  assert.equal(art.grassEdgeAt(facade, 0, 0), 2);
  assert.equal(art.grassEdgeAt(facade, 1, 0), 0);
});

test('roadside lamps mirror the sprite, bulb and ground light together', () => {
  const lamp = lampFixture;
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
    const lamp = lampFixture(id);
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
    const lamp = lampFixture(id);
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
  const lamp = lampFixture('lamp3');
  const spec = art.botanicalLampSpec(art.specFor(lamp, world));
  const image = { naturalWidth: 135, naturalHeight: 384 };
  const project = () => [200, 300];
  const sources = (lamps, weather) => {
    const state = art.streetLampState(0, 0, lamps, weather, true);
    return art.nightLightSources([], [{ o: lamp, a: spec, image, state }], project, 1, .44, weather);
  };
  assert.equal(art.streetLampState(0,0,0,{},true).power,.38);
  const clear = sources(1, {});
  const fog = sources(1, { fog: 1 });
  assert.deepEqual(clear.map(light => light.kind), ['streetGround', 'streetVolume', 'bulb']);
  assert.ok([...clear, ...fog].every(light => light.warm && light.power > 0));

  assert.equal(clear[0].rx, 192);
  assert.ok(Math.abs(fog[0].rx / clear[0].rx - 1.18) < 1e-9);
  assert.ok(fog[1].rx > clear[1].rx);
  assert.ok(clear[0].x < 200);
  assert.deepEqual(fog[2], clear[2]);
  assert.deepEqual(clear[2].core, art.streetBulbPoints(spec, image, 200, 300, 1)[0]);
});

test('pond ripples drift continuously within a calm range and freeze under reduced motion', () => {
  const initial = art.pondRipple(0, 4, .6);
  assert.notDeepEqual(art.pondRipple(1800, 4, .6), initial);
  assert.deepEqual(art.pondRipple(1800, 4, .6, true), initial);
  for (let t = 0; t < 12000; t += 250) {
    const ripple = art.pondRipple(t, 4, 1);
    assert.ok(Math.abs(ripple.dx) <= .30 && Math.abs(ripple.dy) <= .12);
    assert.ok(ripple.span >= .32 && ripple.span <= .87);
    assert.ok(ripple.alpha >= .018 && ripple.alpha <= .123);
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
  assert.ok(clear[1] < clear[0] && clear[0] < clear[2]);
  assert.ok(foggy[0] > clear[0] && cloudy[2] < clear[2]);
  assert.ok(art.nightAmbientTone(.22).every((channel, i) => channel > clear[i] && channel < 255));
});

// Retain both renderer variants independently of the current avenue layout.
function lampFixture(id) {
  return {id:'paired-lamp-'+id, kind:'lamp', x:10, y:10, lampStyle:id==='lamp10'?'double':'single',
    facing:['lamp1','lamp3'].includes(id)?'south':'east'};
}

const byKind = kind => world.objects.filter(o => o.kind === kind);
test('current map has no retired plaza, market or waterfall props', () => {
  for (const kind of ['market','marketDisplay','fountain','waterfall','gazebo'])
    assert.equal(byKind(kind).length,0,kind);
  assert.equal(byKind('building').length,24);
  assert.equal(byKind('clock').length,1);
});

test('both piers have accessible fishing positions and the pond blocks walking', () => {
  const [pond]=byKind('water');
  assert.ok(world.pondContains(pond,pond.x,pond.y));
  assert.equal(world.free(pond.x,pond.y),false);
  assert.equal(byKind('pier').length,2);
  for(const pier of byKind('pier')){
    assert.equal(pier.action,'fish');
    assert.ok(world.free(pier.entry.x,pier.entry.y));
    assert.ok(world.interactionApproach(pier.entry,pier));
  }
  const outline=world.pondOutline(pond);
  assert.ok(outline.length>=16);
  for(const [x,y] of outline)assert.ok(Number.isFinite(x)&&Number.isFinite(y));
});

test('cafe terrace has four accessible seats around each table',()=>{
  const tables=byKind('cafeTable'), seats=byKind('cafeSeat');
  assert.equal(tables.length,4);
  assert.equal(seats.length,16);
  for(const table of tables){
    const group=seats.filter(s=>s.tableId===table.id);
    assert.equal(group.length,4);
    assert.equal(new Set(group.map(s=>Math.atan2(s.y-table.y,s.x-table.x))).size,4);
    for(const seat of group){
      assert.equal(seat.action,'sit');
      assert.ok(world.free(seat.entry.x,seat.entry.y));
      assert.ok(world.interactionApproach(seat.entry,seat));
    }
  }
});

test('coast seats face the sea and keep clear of the offshore lighthouse',()=>{
  const [tower]=byKind('lighthouse');
  assert.ok(tower.offshore);
  assert.equal(byKind('bench').length,4);
  for(const bench of byKind('bench')){
    assert.equal(bench.seatStyle,'coast');
    assert.equal(bench.facing,'east');
    assert.ok(bench.x<tower.x && world.free(bench.entry.x,bench.entry.y));
  }
});

test('commercial approaches can be traversed from road to door without clipping',()=>{
  for(const report of [world.butcherPlacementReport,world.groceryPlacementReport]){
    assert.ok(report.placed && report.bodyBlocked && report.doorFree && report.roadConnected);
    const {front}=world.parcelForBuilding(report.id);
    const actor={...front.road};
    for(const step of [...front.approach].reverse()){
      world.move(actor,step.x-actor.x,step.y-actor.y);
      assert.ok(Math.hypot(actor.x-step.x,actor.y-step.y)<1e-8,report.id);
    }
    assert.equal(world.nearby(actor)?.id,report.id);
  }
});

test('all lamp orientations project lights, trees leave interactive doors open',()=>{
  for(const lamp of byKind('lamp')){
    const spec=art.specFor(lamp,world);
    const bulbs=art.streetBulbPoints(spec,{naturalWidth:135,naturalHeight:384},0,0,1);
    assert.ok(bulbs.length>0 && bulbs.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)));
  }
  const trees=byKind('tree');
  assert.ok(trees.length>0);
  for(const building of byKind('building')){
    const door=building.entry||world.parcelForBuilding(building.id)?.front?.door;
    if(door)assert.ok(trees.every(t=>Math.hypot(t.x-door.x,t.y-door.y)>.5),building.id);
  }
});

test('projected tree crowns leave doorways visible',()=>{
  for(const tree of byKind('tree'))assert.ok(world.treeClearsDoorways(tree),tree.id);
});

// Use final roads after the southern layout trim, not the original blueprint.
for(const [i,road] of world.roads.entries()){
  test('road '+i+' keeps a continuous bidirectional walking lane',()=>{
    const horizontal=road.w>=road.h;
    const path=[];
    for(let t=.5;t<(horizontal?road.w:road.h);t+=.5){
      const x=road.x+(horizontal?t:road.w/2), y=road.y+(horizontal?road.h/2:t);
      assert.ok(world.pedestrianAt(x,y)&&world.free(x,y),x+','+y);
      path.push({x,y});
    }
    assert.ok(path.length>1);
    for(const direction of [path,path.slice().reverse()]){
      const actor={...direction[0]};
      for(const step of direction.slice(1)){
        world.move(actor,step.x-actor.x,step.y-actor.y);
        assert.ok(Math.hypot(actor.x-step.x,actor.y-step.y)<1e-8,JSON.stringify(step));
      }
    }
  });
}
