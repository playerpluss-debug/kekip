import { emptyLook, mountWardrobeLook } from './avatar-premium-wardrobe.mjs?v=atelier2';
// Slots sharing a source mesh must be restored together. Clips depend on the
// fitted hair surface. Independent regions keep their geometry and GPU programs.
const regions = [
  ['top', 'gloves'],
  ['bottom', 'skirt'],
  ['shoes'],
  ['hat', 'clip'],
  ['earrings'],
  ['glasses'],
  ['neck'],
];
export function fittingLayers(T, actor, mount = mountWardrobeLook) {
  const mounted = new Map();
  function dispose() {
    for (const entry of mounted.values()) entry.control.dispose();
    mounted.clear();
  }
  function update(look) {
    for (const slots of regions) {
      const key = slots[0],
        parts = emptyLook();
      for (const slot of slots) if (look.items[slot]) parts[slot] = look.items[slot];
      const signature = JSON.stringify([parts, key === 'hat' ? look.hair?.style : null]);
      const old = mounted.get(key);
      if (old?.signature === signature) continue;
      old?.control.dispose();
      mounted.delete(key);
      if (slots.every((slot) => !parts[slot] || parts[slot] === 'none')) continue;
      const control = mount(T, actor.model, actor.character, parts);
      mounted.set(key, { signature, control });
    }
  }
  return { dispose, update };
}
