import { emptyLook } from './avatar-premium-wardrobe.mjs?v=atelier2';
import { defaultFace } from './avatar-face-catalog.mjs?v=1';
import { canPreviewHeadwear } from './avatar-headwear-compatibility.mjs?v=9';
export const neutral = () => ({
  items: emptyLook(),
  colors: { top: 'original', bottom: 'original', shoes: 'original' },
});
export function trial(base, products) {
  const look = structuredClone(base);
  for (const p of products) {
    if (p.face) {
      look.face ??= defaultFace();
      look.face[p.slot] = p.style;
    } else if (p.slot === 'hair') look.hair = { style: p.style, color: 'original' };
    else {
      if (p.slot === 'clip') look.items.hat = 'none';
      if (p.slot === 'hat') look.items.clip = 'none';
      if (p.slot === 'skirt') look.items.bottom = 'none';
      if (p.slot === 'bottom') look.items.skirt = 'none';
      look.items[p.slot] = p.collection;
    }
  }
  if (!canPreviewHeadwear(look.items.hat, look.hair?.style)) look.items.hat = 'none';
  return look;
}
