'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createRequire } = require('node:module');
const { runInNewContext } = require('node:vm');
const world = require('../public/party-lab/city-world-1301.js');
const art = require('../public/party-lab/city-art-1501.js');

const facadeDir = path.join(__dirname, '../public/party-lab/city-art/buildings/facades');
const manifest = require(path.join(facadeDir, 'manifest.json'));

test('the image queue loads visible preferred facades before their provisional artwork', () => {
  const filename = require.resolve('../public/party-lab/city-art-1501.js');
  const dispatched = [], pending = [];
  class ImageStub {
    set src(value) {
      dispatched.push(value);
      pending.push(this);
    }
  }
  const harness = { module: { exports: {} }, require: createRequire(filename), Image: ImageStub,
    setTimeout: () => 0, clearTimeout() {} };
  runInNewContext(readFileSync(filename, 'utf8'), harness, { filename });
  const renderer = harness.module.exports;
  for (let i = 0; i < 4; i++) {
    renderer.register('block-' + i, { src: 'block-' + i, width: 30 });
    renderer.load('block-' + i);
  }
  for (const id of ['far', 'near']) {
    renderer.register(id, { src: id + '-base', width: 300, facade: {
      src: id + '-preferred', width: 300,
      classic: { src: id + '-classic', width: 300 }
    } });
  }
  const context = { canvas: { width: 1000, height: 800 } };
  renderer.draw(context, 'far', 1200, 650, 1);
  renderer.draw(context, 'near', 500, 424, 1);
  assert.equal(dispatched.length, 4);
  while (pending.length) pending.shift().onerror();
  assert.deepEqual(dispatched.slice(4), [
    'near-preferred', 'near-classic', 'far-preferred', 'near-base', 'far-classic', 'far-base'
  ]);
});

test('each of the 32 directional facade files matches the manifest digest', () => {
  assert.ok(art.validateFacadeManifest(manifest));
  assert.equal(Object.keys(manifest.assets).length, 32);
  for (const [name, asset] of Object.entries(manifest.assets)) {
    const bytes = readFileSync(path.join(facadeDir, name + '.webp'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, name);
  }
});

test('each placed building uses its parcel facing and a footprint-scaled facade', () => {
  assert.equal(art.setFacadeManifest(manifest), true);
  for (const building of world.objects.filter(object => object.kind === 'building')) {
    const parcel = world.parcelForBuilding(building.id);
    assert.ok(parcel?.front?.facing, building.id);
    const facade = art.specFor(building, world).facade;
    assert.ok(facade, building.id);
    assert.equal(facade.facing, parcel.front.facing, building.id);
    const source = new URL(facade.src, 'https://city.test');
    const filename = source.pathname.split('/').at(-1).replace(/\.webp$/, '');
    assert.ok(filename.endsWith('-' + facade.facing), building.id);
    const asset = manifest.assets[filename];
    assert.ok(asset, filename);
    assert.equal(facade.expectedWidth, asset.width, filename);
    assert.equal(facade.expectedHeight, asset.height, filename);

    const left = world.project(building.x - building.w / 2, building.y + building.h / 2);
    const right = world.project(building.x + building.w / 2, building.y - building.h / 2);
    const footprint = right.x - left.x;
    assert.ok(facade.groundWidth > 0 && facade.groundWidth <= footprint, building.id);
    assert.ok(facade.anchorY >= 0.5 && facade.anchorY <= 1, building.id);
    const geometry = art.geometry(facade, {
      naturalWidth: asset.width, naturalHeight: asset.height
    }, 0, 0, 1);
    assert.ok(Math.abs(geometry.h / geometry.w - asset.height / asset.width) < 1e-12, building.id);
  }
});

test('southern game center keeps its larger facade and the directional fallback', () => {
  const building = world.objects.find(object => object.id === 'games');
  assert.equal(art.setFacadeManifest(manifest), true);
  art.setArcadeV2Available(true);
  try {
    const { facade } = art.specFor(building, world);
    assert.equal(facade.facing, 'south');
    assert.match(facade.src, /games-south-v2\.webp$/);
    assert.deepEqual([facade.expectedWidth, facade.expectedHeight], [880, 814]);
    assert.equal(facade.classic.expectedWidth, manifest.assets['games-south'].width);
    assert.equal(facade.classic.facing, 'south');
  } finally {
    art.setArcadeV2Available(false);
  }
});

test('game center keeps directional WebPs and only uses the V2 override on the south', () => {
  const building = world.objects.find(object => object.id === 'games');
  assert.equal(art.setFacadeManifest(manifest), true);
  art.setArcadeV2Available(true);
  try {
    for (const facing of ['north', 'east', 'south', 'west']) {
      const testWorld = { parcelForBuilding: () => ({ front: { facing } }) };
      const { facade, premium } = art.specFor(building, testWorld);
      const classic = facade.classic || facade;
      assert.equal(facade.facing, facing);
      assert.equal(premium.facing, facing);
      assert.equal(new URL(classic.src, 'https://city.test').pathname.split('/').at(-1),
        'games-' + facing + '.webp');
      assert.match(premium.src, new RegExp('games-' + facing + '\\.svg$'));
      assert.equal(Boolean(facade.classic), facing === 'south');
    }
  } finally {
    art.setArcadeV2Available(false);
  }
});

test('architecture status reports the perspective model base separately from the sprite fit', () => {
  assert.equal(art.setFacadeManifest(manifest, world), true);
  const report = art.architectureStatus();
  const shop = report.find(building => building.id === 'shop');
  const townhall = report.find(building => building.id === 'townhall');
  assert.ok(Math.abs(shop.projectedGroundWidth - 599.04) < 1e-8);
  assert.ok(Math.abs(townhall.projectedGroundWidth - 586.56) < 1e-8);
  assert.ok(townhall.projectedGroundWidth < townhall.groundWidth);
  art.register('qa-unrectified', { src: 'fallback.webp', width: 90,
    facade: { category: 'residential', groundWidth: 80 } });
  const unrectified = art.architectureStatus().find(building => building.id === 'qa-unrectified');
  assert.equal(unrectified.projectedGroundWidth, unrectified.groundWidth);
});

test('preferred calibrated facade vertices stay within the building collision footprint', () => {
  assert.equal(art.setFacadeManifest(manifest), true);
  art.setArcadeV2Available(true);
  try {
    for (const building of world.objects.filter(object => object.kind === 'building')) {
      const center = world.project(building.x, building.y);
      const { facade } = art.specFor(building, world);
      assert.equal(facade.rectified?.targets?.length, 3, building.id);
      for (const [x, y] of facade.rectified.targets) {
        const point = world.inverse(center.x + x, center.y + y);
        assert.ok(Math.abs(point.x - building.x) <= building.w / 2 + 1e-8, building.id);
        assert.ok(Math.abs(point.y - building.y) <= building.h / 2 + 1e-8, building.id);
      }
    }
  } finally {
    art.setArcadeV2Available(false);
  }
});

test('placed facade bases follow the 2:1 terrain and share a continuous plane join', () => {
  assert.equal(art.setFacadeManifest(manifest), true);
  art.setArcadeV2Available(true);
  try {
    for (const building of world.objects.filter(object => object.kind === 'building')) {
      const { rectified } = art.specFor(building, world).facade;
      const [[lx, ly], [cx, cy], [rx, ry]] = rectified.targets;
      assert.ok(Math.abs((cy - ly) / (cx - lx) - .5) < 1e-10, building.id);
      assert.ok(Math.abs((ry - cy) / (rx - cx) + .5) < 1e-10, building.id);
      const [left, right] = rectified.parts;
      assert.equal(left.to, right.from, building.id);
      assert.equal(left.sy, right.sy, building.id);
      const x = left.to;
      assert.ok(Math.abs(left.sx * x + left.tx - (right.sx * x + right.tx)) < 1e-10, building.id);
      assert.ok(Math.abs(left.shear * x + left.ty - (right.shear * x + right.ty)) < 1e-10, building.id);
    }
  } finally {
    art.setArcadeV2Available(false);
  }
});

test('town hall balances opposing stretch ratios without moving base landmarks', () => {
  const building = world.objects.find(object => object.id === 'townhall');
  const model = art.townhallSouthPerspective(building, manifest.assets['townhall-south']);
  const [left, right] = model.parts;
  assert.ok(Math.abs(left.sy / left.sx - right.sx / right.sy) < 1e-10);
  const priorVertical = (model.targets[2][0] - model.targets[0][0]) / (539 - 1);
  assert.ok(Math.max(left.sy / left.sx, right.sx / right.sy) <
    Math.max(priorVertical / left.sx, right.sx / priorVertical));
  for (const [index, x, y] of [[0, 1, 473], [1, 340, 563], [2, 539, 480]]) {
    const p = index < 2 ? left : right;
    assert.ok(Math.hypot(p.sx * x + p.tx - model.targets[index][0],
      p.shear * x + p.sy * y + p.ty - model.targets[index][1]) < 1e-10);
  }
});

test('library ridge smoothing covers the lower roof tiles and stops at the cornice', () => {
  const building = world.objects.find(object => object.id === 'library');
  const model = art.libraryPerspective(building, manifest.assets['library-south']);
  const join = model.parts[0].to;
  const upper = Math.abs(art.arcadeRoofOffset(model, join, 200));
  const lower = Math.abs(art.arcadeRoofOffset(model, join, 250));
  assert.ok(lower > 0 && lower < upper);
  assert.equal(art.arcadeRoofOffset(model, join, 284), 0);
  assert.equal(art.arcadeRoofOffset(model, join, 453), 0);
  assert.equal(art.arcadeRoofOffset(model, join + 44, 200), 0);
});

test('classic arcade fallback fits the collision footprint with one affine plane', () => {
  const building = world.objects.find(object => object.id === 'games');
  const center = world.project(building.x, building.y);
  const model = art.gamesPerspective(building, manifest.assets['games-south']);
  assert.equal(model.parts.length, 1);
  for (const [x, y] of model.targets) {
    const point = world.inverse(center.x + x, center.y + y);
    assert.ok(Math.abs(point.x - building.x) <= building.w / 2);
    assert.ok(Math.abs(point.y - building.y) <= building.h / 2);
  }
});

test('each building frontage connects to pedestrian ground with the real movement rules', () => {
  for (const building of world.objects.filter(object => object.kind === 'building')) {
    const { door, road, approach } = world.parcelForBuilding(building.id).front;
    assert.deepEqual(approach[0], door, building.id);
    assert.deepEqual(approach.at(-1), road, building.id);
    assert.ok(world.pedestrianAt(road.x, road.y), building.id);
    assert.equal(world.free(building.x, building.y), false, building.id);
    if (building.entry) assert.deepEqual(building.entry, door, building.id);

    const player = { ...door };
    assert.ok(world.free(player.x, player.y), building.id);
    for (const step of approach.slice(1)) {
      world.move(player, step.x - player.x, step.y - player.y);
      assert.ok(Math.hypot(player.x - step.x, player.y - step.y) < 1e-8, building.id);
    }
  }
});

test('reoriented homes use the painted door facade on the adjacent pedestrian route', () => {
  assert.equal(art.setFacadeManifest(manifest), true);
  const entrances = {
    house2: ['east', 'blue'], house3: ['east', 'red'], house5: ['east', 'red'],
    house6: ['south', 'blue'], house8: ['south', 'blue']
  };
  for (const [id, [facing, color]] of Object.entries(entrances)) {
    const house = world.objects.find(object => object.id === id);
    const { front } = world.parcelForBuilding(id);
    assert.equal(front.facing, facing, id);
    assert.ok(world.free(front.door.x, front.door.y), id);
    assert.deepEqual(front.door, front.road, id);
    assert.ok(world.pedestrianAt(front.road.x, front.road.y), id);
    assert.equal(new URL(art.specFor(house, world).facade.src, 'https://city.test').pathname.split('/').at(-1),
      'house-' + color + '-' + facing + '.webp', id);
  }
});

test('house3 east footpath connects the front door to the existing north sidewalk', () => {
  const { door } = world.parcelForBuilding('house3').front;
  const player = { ...door };
  assert.equal(world.walkClass(door.x, door.y), 'path');
  while (player.y > 38.75) {
    const next = Math.max(38.75, player.y - .25);
    assert.ok(world.pedestrianAt(door.x, next));
    world.move(player, 0, next - player.y);
    assert.ok(Math.abs(player.y - next) < 1e-8);
  }
  assert.equal(world.walkClass(player.x, player.y), 'sidewalk');
});

test('residential doorstep inlays keep every threshold on its walkable entrance', () => {
  const thresholds = world.homePavers.filter(paver => paver.kind === 'threshold');
  assert.equal(thresholds.length, 8);
  assert.deepEqual(new Set(thresholds.map(paver => paver.inlay)),
    new Set(['diamond', 'cross', 'inset', 'double']));
  for (const paver of thresholds) {
    const { door } = world.parcelForBuilding(paver.id).front;
    assert.deepEqual({ x: paver.x, y: paver.y }, door, paver.id);
    assert.ok(world.free(door.x, door.y), paver.id);
    assert.equal(paver.inlay, world.homeStyles[paver.id].inlay || 'diamond', paver.id);
  }
});

test('window masks on placed facades fit their source image and projection plane', () => {
  assert.equal(art.setFacadeManifest(manifest), true);
  art.setArcadeV2Available(true);
  try {
    for (const building of world.objects.filter(object => object.kind === 'building')) {
      const { facade } = art.specFor(building, world);
      const { expectedWidth, expectedHeight, rectified } = facade;
      const windows = art.paintedLightProfile(facade, {
        naturalWidth: expectedWidth, naturalHeight: expectedHeight
      }).filter(([kind]) => kind === 'window');
      assert.ok(windows.length > 0, building.id);
      for (const [, mask] of windows) {
        const plane = rectified.parts.find(({ from, to }) =>
          mask.every(([x, y]) => x >= from && x <= to && y >= 0 && y <= expectedHeight));
        assert.ok(plane, building.id);
        const extent = mask.map(([x, y]) => plane.shear * x + plane.sy * y);
        assert.ok(Math.max(...extent) > Math.min(...extent), building.id);
      }
    }
  } finally {
    art.setArcadeV2Available(false);
  }
});

test('house8 south facade has its own source-matched window and lamp masks', () => {
  assert.equal(art.setFacadeManifest(manifest), true);
  const house = world.objects.find(object => object.id === 'house8');
  const { facade } = art.specFor(house, world);
  const masks = art.paintedLightProfile(facade, {
    naturalWidth: facade.expectedWidth, naturalHeight: facade.expectedHeight
  });
  assert.equal(masks.filter(([kind]) => kind === 'window').length, 4);
  const lamps = masks.filter(([kind]) => kind === 'lamp').map(([, mask]) => mask);
  assert.equal(lamps.length, 2);
  for (const mask of lamps) {
    assert.ok(facade.rectified.parts.some(({ from, to }) =>
      mask.every(([x, y]) => x >= from && x <= to && y >= 0 && y <= facade.expectedHeight)));
  }
});

test('residential SVG references match their source sizes and parcel directions', () => {
  assert.equal(art.setFacadeManifest(manifest), true);
  for (const id of ['house1', 'house4', 'house7']) {
    const building = world.objects.find(object => object.id === id);
    const { facade, premium } = art.specFor(building, world);
    const vector = readFileSync(path.join(facadeDir, '..', 'premium', path.basename(premium.src)), 'utf8');
    const [, width, height] = vector.match(/^<svg\b[^>]*\bwidth="(\d+)"[^>]*\bheight="(\d+)"/);
    assert.equal(Number(width), premium.expectedWidth, id);
    assert.equal(Number(height), premium.expectedHeight, id);
    assert.equal(premium.facing, facade.facing, id);
    assert.equal(premium.groundWidth, world.TILE * (building.w + building.h), id);
    assert.match(facade.src, /\.webp\?v=/, id);
  }
});

test('classic and botanical lamps preserve the approved heights at every zoom', () => {
  const furnitureDir = path.join(facadeDir, '../../furniture');
  for (const [id, height] of [['lamp2', 164.0663], ['lamp3', 164.0663], ['lamp10', 162.2178]]) {
    const lamp = world.objects.find(object => object.id === id);
    const classic = art.specFor(lamp, world);
    for (const design of [classic, art.botanicalLampSpec(classic)]) {
      const filename = design.src.split('/').at(-1);
      const bytes = readFileSync(path.join(furnitureDir, filename));
      assert.equal(bytes.toString('ascii', 12, 16), 'VP8X', filename);
      const image = { naturalWidth: bytes.readUIntLE(24, 3) + 1, naturalHeight: bytes.readUIntLE(27, 3) + 1 };
      for (const zoom of [.65, 1, 1.4]) {
        const rect = art.geometry(design, image, 200, 300, zoom);
        assert.ok(Math.abs(rect.h / zoom - height) < .001, filename);
        assert.ok(Math.abs(rect.x + rect.w * design.anchorX - 200) < .001, filename);
        const contactRow = image.naturalHeight - (filename.includes('-botanical') ? 2 : 0);
        assert.ok(Math.abs(rect.y + rect.h * contactRow / image.naturalHeight - 300) < .001, filename);
      }
    }
  }
});
