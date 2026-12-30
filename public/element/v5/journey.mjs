import { chapters } from "./tide.mjs";
import { titles, limit } from "./story.mjs";
import { bends, winds, seeds } from "./garden.mjs";
export const names = [
  ...titles,
  "Çiçek geçidi",
  "Rüzgâr yelkeni",
  "El değiştiren ışık",
  "Bahçe finali",
  ...chapters,
  "Köklerin Kalbi",
];
const sizes = [
  ...limit,
  bends.length,
  winds.length,
  seeds.length,
  1,
  ...chapters.map(() => 1),
  12,
];
function valid(v) {
  return (
    v &&
    Number.isInteger(v.chapter) &&
    Number.isInteger(v.step) &&
    v.step >= 0 &&
    v.step < sizes[v.chapter] &&
    [0, 1].includes(v.fire)
  );
}
// Local checkpoints are convenience bookmarks only, never rewards or room state.
export function journal(user, online, storage = () => window.localStorage) {
  const key = (n) =>
    "kekip.element.v5.1." +
    encodeURIComponent(user) +
    "." +
    (online ? "room" : "local") +
    "." +
    (n === 18 ? "roots" : n >= 12 ? "tide" : n >= 8 ? "garden" : "pier");
  function read(n) {
    if (!user) return null;
    try {
      const v = JSON.parse(storage().getItem(key(n)));
      if (valid(v) && key(v.chapter) === key(n))
        return { chapter: v.chapter, step: online ? 0 : v.step, fire: v.fire };
    } catch {}
    return null;
  }
  let last = "";
  function save(a) {
    if (!user || !valid(a)) return false;
    const { chapter, fire } = a,
      step = online ? 0 : a.step;
    const id = chapter + "-" + step + "-" + fire;
    if (last === id) return true;
    last = id;
    try {
      const prev = read(chapter);
      if (
        prev &&
        (prev.chapter > chapter ||
          (prev.chapter === chapter && prev.step > step))
      )
        return true;
      storage().setItem(key(chapter), JSON.stringify({ chapter, step, fire }));
      return true;
    } catch {
      return false;
    }
  }
  return { read, save };
}
