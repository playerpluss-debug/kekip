// The same support, wind and seed rules run locally and on the room host.
export const bends = [-2, 2, 0, 2, -2, 0];
export const winds = [-1, 1, 0, -1, 0, 1, -1, 1];
export const seeds = [
  [-4, 3],
  [4, -2],
  [-3, -5],
  [4, 4],
  [0, 0],
];
export const leader = (a) => (a.step + a.fire) % 2;
export const baseZ = (a) => 21 - a.step * 7;
export const anchor = (a) => [bends[a.step], 3, baseZ(a)];
export const far = (a) => [-bends[a.step], 3, baseZ(a) - 7];
export const pad = (p, [x, y, z]) =>
  !!p.floor && Math.abs(y - p.y) < 0.3 && Math.hypot(p.x - x, p.z - z) < 1.15;
export function gardenDeck(a) {
  const out = [];
  function add(id, x, y, z, w, d) {
    out.push({ id, x, y, z, w, d, h: 0.52, slope: 0 });
  }
  if (a.chapter === 8) {
    const z = baseZ(a);
    add("root", 0, 3, z, 9, 4);
    add("bud", 0, 3, z - 7, 9, 4);
    if (a.phase || a.charge >= 24)
      add("leaf", -bends[a.step], 3, z - 3.5, 2.6, 3.12);
  } else if (a.chapter === 9) add("sail", a.boat, 5, 0, 7, 5);
  else add("crown", 0, 6, 0, 13, 14);
  return out;
}
export function spawn(a, i) {
  const side = i ? 1 : -1;
  if (a.chapter === 8)
    return [side * 1.4, 3, baseZ(a) - (a.phase && i === leader(a) ? 7 : 0)];
  if (a.chapter === 9) return [a.boat + side * 1.25, 5, 0];
  return [side * 1.4, 6, 2];
}
export function gardenTick(s, keys, begin) {
  const a = s.tale,
    P = s.players,
    n = a.chapter;
  a.age++;
  if (a.miss) a.miss--;
  if (n === 11) return [{}, {}];
  if (n === 8) {
    const i = leader(a),
      z = baseZ(a);
    const supporting = pad(P[1 - i], anchor(a));
    a.charge =
      supporting || a.phase
        ? Math.min(36, a.charge + 1)
        : Math.max(0, a.charge - 1);
    if (!a.phase && a.charge >= 24 && pad(P[i], far(a))) a.phase = 1;
    if (
      a.phase &&
      P.every((p) => p.floor === "bud" && Math.abs(p.z - z + 7) < 1.8)
    ) {
      if (++a.step === bends.length) {
        begin(s, 9);
        return [{}, {}];
      }
      a.phase = a.charge = 0;
      for (const p of P) p.floor = "root";
    }
    s.solids = gardenDeck(a);
  } else if (n === 9) {
    // Carry both feet (including jumps) in the moving deck frame.
    const next = P.every((p) => p.floor)
      ? Math.max(
          -5,
          Math.min(5, a.boat + P.reduce((v, p) => v + p.x - a.boat, 0) * 0.009),
        )
      : a.boat;
    for (const p of P) p.x += next - a.boat;
    a.boat = next;
    s.solids = gardenDeck(a);
    if (++a.clock >= 420) {
      a.clock = 0;
      if (
        Math.abs(next - 4 * winds[a.step]) < 1.65 &&
        P.every((p) => p.floor)
      ) {
        if (++a.step === winds.length) {
          begin(s, 10);
          return [{}, {}];
        }
      } else a.miss = 100;
    }
  } else {
    const i = leader(a),
      [x, z] = seeds[a.step];
    if (!a.phase && pad(P[i], [x, 6, z])) a.phase = 1;
    if (
      a.phase &&
      P.every((p) => p.floor) &&
      Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z) < 1.9 &&
      keys[i].press
    ) {
      a.phase = 0;
      if (++a.step === seeds.length) {
        begin(s, 11);
        a.total = s.t - a.gardenStart;
        return [{}, {}];
      }
    }
  }
  return keys;
}
