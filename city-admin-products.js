'use strict';
const furniture = require('./home-furniture');
const fashion = require('./city-fashion-shop');
async function gifts() {
  const offers = await fashion.saleCatalog();
  return [
    ...offers
      .filter((p) => fashion.canSell(p, fashion.enabled()) && !p.id.includes('.face.'))
      .map((p) => ({ id: p.id, name: p.label, group: p.character === 'gece' ? 'Gece · City' : 'Gölge · City' })),
    ...(furniture.enabled()
      ? furniture.CATALOG.map((p) => ({ id: 'homegift.' + p.id, name: p.name, group: 'City · Ev' }))
      : []),
  ];
}
module.exports = { gifts };
