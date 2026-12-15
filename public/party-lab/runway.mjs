import './runway.js';
export const runway = globalThis.KekipRunway;
export const hairstyles = Object.fromEntries(Object.values(runway).map((item) => [item.style, item]));
export const priceList = {};
for (const p of Object.values(runway)) {
  const prefix = 'avatar.' + p.character + '.';
  priceList[prefix + 'hair.' + p.style] = 165;
  if (p.pin) priceList[prefix + p.collection + '.clip'] = 95;
}
