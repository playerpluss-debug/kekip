'use strict';

const world = require('../public/party-lab/city-world-1301.js');
const art = require('../public/party-lab/city-art-1501.js');
const manifest = require('../public/party-lab/city-art/buildings/facades/manifest.json');

const views = [
  { name: 'narrow-dpr1', zoom: .72, dpr: 1 },
  { name: 'narrow-dpr2', zoom: .72, dpr: 2 },
  { name: 'desktop-dpr1', zoom: 1.02, dpr: 1 },
  { name: 'desktop-dpr2', zoom: 1.02, dpr: 2 },
  { name: 'desktop-max-dpr2', zoom: 1.02 * 1.6, dpr: 2 }
];
const round = value => Number(value.toFixed(3));

// Largest singular value of the renderer's affine linear part [sx, 0; shear, sy].
function maxMagnification({ sx, sy, shear }) {
  return (Math.hypot(sx + sy, shear) + Math.hypot(sx - sy, shear)) / 2;
}

function inspect(facade, id, fallback = false) {
  const { src, expectedWidth: width, expectedHeight: height, rectified } = facade;
  const uniform = facade.width / width;
  const max = rectified?.parts?.length
    ? Math.max(...rectified.parts.map(maxMagnification))
    : uniform;
  if (!Number.isFinite(max) || max <= 0) throw new Error('Invalid facade scale: ' + id);
  const scales = Object.fromEntries(views.map(view => [view.name, round(max * view.zoom * view.dpr)]));
  const desktop = views.find(view => view.name === 'desktop-dpr2');
  const reference = max * desktop.zoom * desktop.dpr;
  return {
    id, fallback, source: src.split('?')[0], width, height,
    maxBackingScale: scales,
    equivalentSourceAtDesktopDpr2: {
      width: Math.ceil(width * reference),
      height: Math.ceil(height * reference)
    }
  };
}

if (!art.setFacadeManifest(manifest)) throw new Error('Invalid city facade manifest');
art.setArcadeV2Available(true);
const buildings = world.objects.filter(object => object.kind === 'building');
const facades = buildings.flatMap(building => {
  const { facade } = art.specFor(building, world);
  if (!facade) throw new Error('Missing placed facade: ' + building.id);
  const rows = [inspect(facade, building.id)];
  if (facade.classic) rows.push(inspect(facade.classic, building.id, true));
  return rows;
});

process.stdout.write(JSON.stringify({ views, facades }, null, 2) + '\n');

