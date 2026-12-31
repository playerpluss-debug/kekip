import { prime } from "./undertow.mjs";
import { keeper, begin, rescue } from "./keeper.mjs";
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
// The second channel at the two mills requires the opposite sail setting.
export const clearance = (bonus) => (bonus ? 1.25 : 2.35);
export function mill(index) {
  return index === 2 ? 6 : index === 6 ? -4 : null;
}
export function route(b) {
  const main = channel(b),
    other = mill(b.index);
  if (other === null || Math.abs(b.x - main.x) <= Math.abs(b.x - other))
    return main;
  return { ...main, x: other, low: !main.low, lantern: true };
}
// Three cross-waves pass the hull before the next gate. A fresh jump edge
// braces each seat independently. Missing a wave slows the boat, not the inputs.
export const breakers = [3, 7, 10];
export const crest = 10;
// Distance, not wall time, drives the gust on every client and on retries.
export function windSide(b) {
  if (!b || b.stun || b.prism || b.d <= 10) return 0;
  return b.index === 5 ? -1 : b.index === 8 ? 1 : 0;
}
export function crosswind(b) {
  const side = windSide(b);
  if (!side) return 0;
  return side * Math.max(0, Math.min(1, (22 - b.d) / 3, (b.d - 10) / 3));
}
export function reef(b) {
  return !!windSide(b) && b.d > 12;
}

export function waveAhead(b) {
  if (b.prism?.keeper) return b.prism.keeper.phase === "wave";
  return breakers.includes(b.index) && b.d > crest && b.d <= 25;
}
export function heave(b, age) {
  const u = 1 - b.surge / 48;
  return (
    0.09 * Math.sin(age * 0.065) +
    (b.surge ? Math.sin(Math.PI * u) * (b.surf ? 1.2 : 0.44) : 0)
  );
}
export function safeSail(b) {
  return route(b).low ? b.sail <= 0.22 : b.sail >= 0.78;
}
export function board(s) {
  const a = s.tale;
  a.skiff = {
    braced: [false, false],
    surge: 0,
    surf: false,
    medals: 0,
    lights: 0,
    litGates: 0,
    guard: false,
    retries: 0,
    wheel: 0,
    lastSpeed: 0,
    index: 0,
    x: 0,
    v: 0,
    d: 27,
    sail: 0,
    stun: 0,
    reason: "",
  };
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
// Horizontal refraction follows the helm, vertical refraction follows the sail.
// Progress bleeds slowly when either axis slips. Completed lenses stay lit.
export const lenses = [
  [-4, 1],
  [4, 0],
  [0, 0.5],
];
export function aim(b) {
  const r = b.prism,
    target = lenses[r.step];
  if (r.keeper && r.keeper.phase !== "align") return null;
  if (!target) return null;
  const dx = target[0] - r.x,
    dy = target[1] - b.sail;
  return {
    dx,
    dy,
    horizontal: Math.abs(dx) <= 0.85,
    vertical: Math.abs(dy) <= 0.18,
  };
}
function refract(a, b, K, helm) {
  const r = b.prism;
  b.x *= 0.93;
  if (r.step === lenses.length) {
    b.sail *= 0.93;
    b.wheel *= 0.92;
    r.x *= 0.92;
    r.open++;
    if (r.keeper?.phase === "free") r.keeper.time = r.open;
    b.lastSpeed = Math.min(0.24, Math.max(0, (r.open - 50) * 0.01));
    return r.open >= 114;
  }
  b.wheel += ((K[helm].x || 0) - b.wheel) * 0.27;
  r.x = Math.max(-5.6, Math.min(5.6, r.x + b.wheel * 0.087));
  b.sail = Math.max(
    0,
    Math.min(1, b.sail + (K[1 - helm].use ? 0.012 : -0.012)),
  );
  const { horizontal, vertical } = aim(b);
  r.fill = horizontal && vertical ? r.fill + 1 : Math.max(0, r.fill - 1);
  if (r.fill >= 54) {
    r.fill = 0;
    if (r.keeper) begin(b, "pull");
    else r.step++;
    a.beat++;
  }
  return false;
}
export function sail(s, K) {
  const a = s.tale,
    b = a.skiff,
    { helm } = channel(b);
  if (b.surge) b.surge--;
  if (b.prism) {
    if (b.prism.keeper && !["align", "free"].includes(b.prism.keeper.phase))
      rescue(a, b, K);
    else if (refract(a, b, K, helm)) return true;
  } else if (b.stun) {
    if (!--b.stun) {
      b.x =
        b.litGates & (1 << (b.index - 1))
          ? mill(b.index - 1)
          : (cuts[b.index - 1] ?? 0);
      b.guard = false;
      b.d = 27;
      b.v = 0;
      b.reason = "";
      b.braced = [false, false];
      b.wheel = 0;
      b.surge = 0;
      b.surf = false;
    }
  } else {
    b.wheel +=
      ((K[helm].x || 0) - b.wheel) * (0.19 - 0.07 * Math.abs(crosswind(b)));
    b.v =
      0.89 * b.v +
      0.015 * (K[helm].x || 0) +
      crosswind(b) * (0.001 + 0.012 * b.sail * b.sail) +
      0.0025 * Math.sin(a.age * 0.041);
    b.x = Math.max(-8, Math.min(8, b.x + b.v));
    b.sail = Math.min(
      1,
      Math.max(0, b.sail + (K[1 - helm].use ? 0.035 : -0.045)),
    );
    if (waveAhead(b)) prime(b, a.fire, K);
    if (waveAhead(b))
      for (let i = 0; i < 2; i++) if (K[i].jump) b.braced[i] = true;
    const before = b.d;
    b.lastSpeed =
      (0.112 + 0.067 * b.sail) *
      (b.surge ? (b.surf ? 1.18 : b.guard ? 1 : 0.52) : 1);
    if (b.retries >= 2) b.lastSpeed *= 0.76;
    b.d -= b.lastSpeed;
    if (breakers.includes(b.index) && before > crest && b.d <= crest) {
      b.surf = b.braced.every(Boolean);
      b.guard = !!((b.reserve || b.lights) && !b.surf && b.braced.some(Boolean));
      b.steamGuard = b.guard && !!b.reserve;
      if (b.steamGuard) b.reserve = false;
      else if (b.guard) b.lights--;
      b.primeTicks = 0;
      b.surge = 48;
      if (b.surf) {
        b.medals |= 1 << breakers.indexOf(b.index);
        a.beat++;
      } else if (!b.guard) a.flash = 10;
    }
    if (b.d <= 0) {
      const { x, low, lantern } = route(b);
      b.reason =
        Math.abs(b.x - x) > clearance(lantern)
          ? lantern
            ? "Fener kapısı dar · Ortayı hedefle"
            : "Kayalığa çarptınız"
          : low && !safeSail(b)
            ? "Yelken kemere takıldı"
            : !low && !safeSail(b)
              ? "Akıntı sizi geri itti"
              : "";
      if (b.reason) {
        b.retries = (b.retries || 0) + 1;
        b.stun = 54;
        a.falls++;
        a.flash = 12;
      } else {
        if (b.index === cuts.length - 1) {
          b.prism = {
            keeper: keeper(a.fire, b.x),
            step: 0,
            x: 0,
            fill: 0,
            open: 0,
          };
          b.d = 0;
          b.v = 0;
          b.lastSpeed = 0;
          b.wheel = 0;
          a.beat++;
        } else {
          if (lantern && !(b.litGates & (1 << b.index))) {
            b.litGates |= 1 << b.index;
            b.lights = (b.lights || 0) + 1;
          }
          b.guard = false;
          b.retries = 0;
          b.index++;
          b.braced = [false, false];
          b.surge = 0;
          b.surf = false;
          a.beat++;
          b.d = 27;
        }
      }
    }
  }
  for (const p of s.players) {
    p.x = b.x + (p.seat ? 1 : -1);
    p.y = heave(b, a.age);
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
