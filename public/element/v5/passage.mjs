// The boat stays at z=0. Distance along the channel advances past it.
export const cuts = [-5, 4, -3, 6, -6, 0, 5, -5, 3, -6, 5, 0];
export function channel(b) {
  const i = b.index;
  return {
    x: cuts[i],
    low: [1, 3, 4, 6, 9, 11].includes(i),
    helm: i < 6 ? 0 : 1,
  };
}
export function board(s) {
  const a = s.tale;
  a.skiff = { index: 0, x: 0, v: 0, d: 27, sail: 0, stun: 0, reason: "" };
  s.solids = [];
  for (const p of s.players)
    Object.assign(p, {
      floor: "skiff",
      vx: 0,
      vy: 0,
      vz: 0,
      heading: Math.PI,
      dash: 0,
      power: 0,
      x: p.seat ? 1 : -1,
      y: 0,
      z: 0,
    });
}
export function sail(s, K) {
  const a = s.tale,
    b = a.skiff,
    { x, low, helm } = channel(b);
  if (b.stun) {
    if (!--b.stun) {
      b.x = cuts[b.index - 1] ?? 0;
      b.d = 27;
      b.v = 0;
      b.reason = "";
    }
  } else {
    b.v =
      0.89 * b.v + 0.015 * (K[helm].x || 0) + 0.0025 * Math.sin(a.age * 0.041);
    b.x = Math.max(-8, Math.min(8, b.x + b.v));
    b.sail = Math.min(
      1,
      Math.max(0, b.sail + (K[1 - helm].use ? 0.035 : -0.045)),
    );
    b.d -= 0.112 + 0.067 * b.sail;
    if (b.d <= 0) {
      b.reason =
        Math.abs(b.x - x) > 2.35
          ? "Kayalığa çarptınız"
          : low && b.sail > 0.22
            ? "Yelken kemere takıldı"
            : !low && b.sail < 0.78
              ? "Akıntı sizi geri itti"
              : "";
      if (b.reason) {
        b.stun = 54;
        a.falls++;
        a.flash = 12;
      } else {
        b.index++;
        a.beat++;
        b.d = 27;
        if (b.index === cuts.length) return true;
      }
    }
  }
  for (const p of s.players) {
    p.x = b.x + (p.seat ? 1 : -1);
    p.y = 0.09 * Math.sin(a.age * 0.065);
    p.heading = Math.PI - b.v * 2;
  }
  return false;
}
// The water and flame sockets are paired by element, not player number.
const cave = [
  [
    [-5, 6],
    [6, 5],
  ],
  [
    [-9, 1],
    [10, 0],
  ],
  [
    [6, -7],
    [-5, -7],
  ],
];
const shields = [
  [
    [9, 6],
    [-9, 6],
  ],
  [
    [-9, -8],
    [9, -8],
  ],
];
export function sockets(a) {
  if (a.chapter === 13) return cave[a.lock];
  if (a.chapter === 16 && a.shield) return shields[a.shield - 1];
}
export function pad(a, i) {
  return sockets(a)?.[a.fire === i ? 0 : 1];
}
export function charge(a, P, K) {
  if (!sockets(a)) return;
  a.contact = P.map((p, i) => {
    const [x, z] = pad(a, i);
    return !!p.floor && Math.hypot(x - p.x, z - p.z) < 1.8 && !!K[i].use;
  });
  a.fill = a.contact.every(Boolean) ? a.fill + 1 : Math.max(0, a.fill - 2);
  if (a.fill >= 42) {
    a.beat++;
    a.fill = 0;
    a.contact = [];
    if (a.shield) {
      a.shield = 0;
      a.clock = 0;
      a.hits = [0, 0];
    } else a.lock++;
  }
}
