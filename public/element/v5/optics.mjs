import { controls, targets } from "./dock.mjs";
import {
  tile,
  destination,
  sender,
  receiver,
  windowStart,
  duration,
  sideOf,
  onTile,
} from "./relay.mjs";
const brass = 0xf6b850,
  ink = 0x273044,
  white = 0xfff6cd,
  hues = [0xff883e, 0x50eeff];
const ease = (v) => v * v * (3 - 2 * v);
export function optics({ put, box, rod, paintRing, low }) {
  function bead(p, r, c) {
    put("ball", c, ...p, r, r, r);
  }
  function dial(x, y, z, r, c) {
    put("ring", c, x, y, z, r, r, r);
  }
  function rune(x, z, k, c) {
    if (k === 0) {
      paintRing(x, 0.16, z, 0.43, c);
      return;
    }
    const n = k === 1 ? 3 : 10;
    function vertex(i) {
      const theta = (i * Math.PI * 2) / n,
        r = k === 2 && i % 2 ? 0.25 : 0.56;
      return [x + r * Math.sin(theta), 0.16, z - r * Math.cos(theta)];
    }
    for (let i = 0; i < n; i++) rod(vertex(i), vertex(i + 1), 0.095, c);
  }
  function trace(from, to, h, u) {
    return [
      from[0] + (to[0] - from[0]) * u,
      1 + 4 * h * u * (1 - u),
      from[1] + (to[1] - from[1]) * u,
    ];
  }
  function pulse(r, j) {
    const u = r.clock / duration,
      from = destination(r, j),
      to = destination(r, 1 - j);
    const height = r.round === 2 && j ? 1 : 2.65,
      c = hues[j];
    let prev = trace(from, to, height, 0);
    for (let i = 1; i <= 24; i++) {
      const next = trace(from, to, height, i / 24);
      if (i % 2) rod(prev, next, 0.041, c);
      prev = next;
    }
    for (let i = 0; i < (low ? 7 : 14); i++) {
      const v = u - i * 0.013;
      if (v < 0) break;
      bead(
        trace(from, to, height, v),
        i === 0 ? 0.7 : 0.38 * (1 - i / 15),
        i ? c : white,
      );
    }
  }
  return function draw(a, P, t) {
    const d = a.dock,
      r = d.relay;
    if (!a.gate) return;
    const collapse = r
      ? ease(Math.min(1, Math.max(0, (a.age - d.alignedAt - 17) / 23)))
      : 0;
    const fade = d.lit
      ? 1 - ease(Math.min(1, Math.max(0, (a.age - d.litAt - 28) / 39)))
      : 1;
    if (!fade) return;
    const progress = d.previous ? ease(Math.min(1, (a.age - d.moved) / 18)) : 1;
    for (let j = 0; j < 2; j++) {
      const [x, z] = controls[j],
        c = hues[j],
        y = 3.38 - 6.3 * (1 - fade);
      const angle = (k) => (Math.PI * 2 * k) / 5 - Math.PI / 2;
      const point = (k, radius) => [
        x + Math.cos(angle(k)) * radius,
        y + Math.sin(angle(k)) * radius,
        -15.8,
      ];
      const delta = d.previous
        ? ((d.angles[j] - d.previous[j] + 7) % 5) - 2
        : 0;
      const k = d.angles[j] - (1 - progress) * delta;
      const end = point(k, 1.81);
      const hit = progress === 1 && d.angles[j] === targets[j];
      put("pole", ink, x, y, -16.1, 5.08, 0.27, 5.08, Math.PI / 2);
      for (const size of [1.07, 2.39, 2.54]) dial(x, y, -15.85, size, brass);
      for (let q = 0; q < 30; q++) {
        const theta = (q * Math.PI) / 15;
        box(
          q % 3 === 0 ? white : brass,
          x + 2.48 * Math.cos(theta),
          y + 2.48 * Math.sin(theta),
          -15.67,
          0.22,
          0.057,
          0.09,
          0,
          0,
          theta,
        );
      }
      for (let q = 0; q < 5; q++) {
        const [px, py, pz] = point(q, 1.81);
        dial(px, py, pz, 0.44, q === targets[j] ? white : 0x646877);
        if (q === targets[j])
          for (let n = 0; n < 4; n++)
            box(
              white,
              px,
              py,
              pz + 0.13,
              0.069,
              1.21,
              0.06,
              0,
              0,
              (n * Math.PI) / 4,
            );
        else bead([px, py, pz + 0.03], 0.19, brass);
      }
      const hub = [x, y, -15.34];
      dial(x, y, -15.47, 0.53, c);
      put("gem", hit ? white : c, ...hub, 0.66, 1.15, 0.66, 0, t);
      rod(hub, end, 0.14, c);
      bead(end, 0.54, c);
      if (hit) dial(x, y, -15.66, 2.24, c);
      if (!r || collapse < 1) {
        const h = 1 - collapse;
        paintRing(x, 0.1, z, 1.45 * h, c);
        put("pole", ink, x, 0.67 * h, z - 1.3, 0.55, 1.34 * h, 0.55);
        const turn = (1 - d.turn[j] / 24) * Math.PI * 2;
        dial(x, 1.4 * h, z - 1.3, 0.54 * h, brass);
        for (let l = 0; l < 3; l++) {
          const theta = turn + (l * Math.PI * 2) / 3;
          rod(
            [x, 1.4 * h, z - 1.3],
            [
              x + 0.5 * h * Math.cos(theta),
              (1.4 + 0.5 * Math.sin(theta)) * h,
              z - 1.3,
            ],
            0.09 * h,
            brass,
          );
        }
        rod([x, 1.4 * h, z - 1.3], hub, 0.07 * h, c);
      }
      if (d.lit) rod(hub, [-6, 13, -21], 0.13 * fade, c);
    }
    if (!r || d.lit) return;
    for (let i = 0; i < 3; i++) {
      const lit = i < r.round;
      put(
        "gem",
        lit ? white : ink,
        (i - 1) * 0.8,
        3.5,
        -15.2,
        0.57,
        0.94,
        0.5,
        0,
        t,
      );
      dial((i - 1) * 0.8, 3.5, -15.27, 0.37, lit ? brass : 0x72523a);
    }
    for (let j = 0; j < 2; j++) {
      const p = P.find((p) => sideOf(r, p) === j),
        goal = destination(r, j);
      const catching = receiver(r, j) && r.clock >= windowStart(r);
      for (let k = 0; k < 3; k++) {
        const [x, z] = tile(j, k),
          active = x === goal[0];
        const c = active ? (catching ? white : hues[j]) : 0x948578;
        put("pole", ink, x, 0.032, z, 1.77, 0.12, 1.77);
        paintRing(x, 0.14, z, 0.87, c);
        rune(x, z, k, c);
        if (active) {
          paintRing(x, 0.155, z, 0.97 + 0.045 * Math.sin(t * 6), c);
          if (onTile(r, p) && (r.caught[j] || r.armed[j]))
            paintRing(x, 0.29, z, 0.73, white);
          if (catching && r.caught[j]) {
            for (let q = 0; q < (low ? 6 : 12); q++) {
              const theta = t * 4 + q * 2.4;
              const h = (t * 2 + q * 0.38) % 1;
              put(
                "gem",
                q % 2 ? white : hues[j],
                x + 0.68 * Math.sin(theta),
                0.3 + h * 1.6,
                z + 0.68 * Math.cos(theta),
                0.12,
                0.34,
                0.12,
                0,
                theta,
              );
            }
          }
          if (catching && !r.caught[j])
            paintRing(
              x,
              0.25,
              z,
              0.94 +
                (1.24 * (duration - r.clock)) / (duration - windowStart(r)),
              white,
            );
        }
      }
      if (r.clock && sender(r, j)) pulse(r, j);
    }
  };
}
