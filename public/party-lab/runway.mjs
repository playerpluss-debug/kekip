import './runway.js';
export const runway = globalThis.KekipRunway;
export const hairstyles = Object.fromEntries(Object.values(runway).map((item) => [item.style, item]));
export const priceList = {};
for (const p of Object.values(runway)) {
  const prefix = 'avatar.' + p.character + '.';
  priceList[prefix + 'hair.' + p.style] = 165;
  if (p.design != null) {
    const extra = p.design % 5 * 15;
    if(p.coat)priceList[prefix+p.collection+'Mantle.top']=p.design<15?245:270;
    for (const [slot, price] of Object.entries({top:180,bottom:135,shoes:105}))
      priceList[prefix+p.collection+'.'+slot]=price+extra;
    if(p.glasses) priceList[prefix+p.collection+'.glasses']=110+extra;
  }
  if (p.pin) priceList[prefix + p.collection + '.clip'] = 95;
}
