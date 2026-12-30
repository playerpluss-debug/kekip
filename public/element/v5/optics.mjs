import { inlay } from "./inlay.mjs";
import { controls, targets } from "./dock.mjs";
import {
  anchor,
  reserve,
  tile,
  source,
  crossing,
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
export function optics({ put, box, rod, low }) {
  function bead(p, r, c) {
    put("ball", c, ...p, r, r, r);
  }
  function dial(x, y, z, r, c) {
    put("ring", c, x, y, z, r, r, r);
  }
  function rune(x, z, k, c) {
    if (k === 0) {
      for (const sign of [-1, 1]) {
        rod([x, 0.16, z - 0.52], [x + sign * 0.43, 0.16, z], 0.09, c);
        rod([x + sign * 0.43, 0.16, z], [x, 0.16, z + 0.52], 0.09, c);
      }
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
      1 + 0.77 * u + 4 * h * u * (1 - u),
      from[1] + (to[1] - from[1]) * u,
    ];
  }
  function pulse(r, j) {
    const u = Math.min(1, r.clock / windowStart(r)),
      from = source(r, j),
      to = destination(r, 1 - j);
    const height = r.round === 2 && j ? 1 : 2.65,
      c = hues[j];
    if (r.caught[1 - j]) return;
    if (u === 1) {
      const y = 1.77 + 0.11 * Math.sin(r.clock * 0.18);
      bead([to[0], y, to[1]], 0.48, white);
      dial(to[0], y, to[1], 0.45, c);
      return;
    }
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
      // A counter-rotating escapement behind the pointer. Five arch braces
      // frame the sockets without changing the puzzle's actual target.
      for (let q = 0; q < 5; q++) {
        const a0 = point(q - 0.47, 2.28),
          a1 = point(q, 1.27),
          a2 = point(q + 0.47, 2.28);
        rod(a0, a1, 0.052, 0x996046);
        rod(a1, a2, 0.052, 0x996046);
        put(
          "gem",
          brass,
          ...a0,
          0.14,
          0.25,
          0.14,
          0,
          0,
          angle(q - 0.47) - Math.PI / 2,
        );
      }
      const spin = -angle(k) * 0.5;
      // The iris exposes the crystal as the pointer seats in its detent.
      const aperture=d.angles[j]===targets[j]?progress:0;
      for(let leaf=0;leaf<6;leaf++){
        const a=leaf*Math.PI/3+spin;
        const r=.48+.18*aperture;
        box(leaf%2?0x2e666a:0x7e482f,x+Math.cos(a)*r,y+Math.sin(a)*r,
          -15.69,.38,.19,.052,0,0,a+.84);
      }
      dial(x, y, -15.76, 0.82, 0xb8733b);
      for (let tooth = 0; tooth < 16; tooth++) {
        const theta = spin + (tooth * Math.PI) / 8;
        box(
          tooth % 4 === 0 ? white : brass,
          x + 0.9 * Math.cos(theta),
          y + 0.9 * Math.sin(theta),
          -15.74,
          0.18,
          0.105,
          0.092,
          0,
          0,
          theta,
        );
      }
      for (const side of [-1, 1]) {
        const foot = [x + side * 1.96, y - 3.54, -16.23],
          hinge = [x + side * 2.46, y, -16.23];
        rod(foot, hinge, 0.32, 0x4b3040);
        rod(foot, [x + side * 0.66, y - 2.44, -16.23], 0.19, brass);
        bead(hinge, 0.46, brass);
      }
      const hub = [x, y, -15.34];
      dial(x, y, -15.47, 0.53, c);
      put("gem", hit ? white : c, ...hub, 0.66, 1.15, 0.66, 0, t);
      const tail = point(k + 2.5, 0.86);
      tail[2] = -15.5;
      rod(tail, hub, 0.09, brass);
      bead(tail, 0.22, white);
      for (const sign of [-1, 1]) {
        const shoulder = point(k + sign * 0.16, 0.76);
        shoulder[2] = -15.51;
        rod(hub, shoulder, 0.052, brass);
        rod(shoulder, end, 0.045, brass);
      }
      rod(hub, end, 0.14, c);
      bead(end, 0.54, c);
      if (hit) dial(x, y, -15.66, 2.24, c);
      if (!r || collapse < 1) {
        const h = 1 - collapse;
        inlay(put, x, 0.1, z, 1.45 * h, c);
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
    if (d.lit && d.duet) {
      const u = (a.age - d.litAt) / 67;
      for (let k = 0; k < (low ? 12 : 28); k++) {
        const angle = k * 2.4 + u * 1.4,
          rad = 4 * Math.sqrt(u),
          size = 0.21 * (1 - u);
        bead(
          [
            rad * Math.cos(angle),
            3.5 + rad * Math.sin(angle) + 2 * u,
            -15.2 + Math.sin(k) * u * 2,
          ],
          size,
          d.duet === "sync" ? brass : hues[k % 2],
        );
      }
    }
    if (!r || d.lit) return;
    if (r.round === 2 && r.clock && (r.linked || r.caught.every(Boolean))) {
      const keeper = anchor(r),
        both = keeper < 0,
        steps = low ? 10 : 22;
      const points = [0, 1].map((j) => {
        const p = P.find((p) => sideOf(r, p) === j);
        return r.caught[j]
          ? [p.x + (j ? -0.48 : 0.48), 1.26, p.z]
          : [tile(j, 2)[0], 1.77, tile(j, 2)[1]];
      });
      const arc = (v, sign) => {
        const curve = Math.sin(v * Math.PI),
          angle = v * 10 + t * 5;
        return [
          points[0][0] * (1 - v) + points[1][0] * v,
          points[0][1] * (1 - v) +
            points[1][1] * v +
            curve * ((both ? 1.65 : 0.66) + sign * 0.14 * Math.sin(angle)),
          points[0][2] * (1 - v) +
            points[1][2] * v +
            curve * (sign * 0.14 * Math.cos(angle) - (both ? 1.5 : 0)),
        ];
      };
      for (const sign of [-1, 1]) {
        let prev = arc(0, sign);
        for (let k = 1; k <= steps; k++) {
          const pos = arc(k / steps, sign);
          rod(prev, pos, both ? 0.068 : 0.048, hues[sign === 1 ? 1 : 0]);
          prev = pos;
        }
        for (let k = 0; k < 4; k++) {
          const u = (t * 1.3 + k / 4) % 1;
          bead(arc(keeper === 1 ? 1 - u : u, sign), 0.14, white);
        }
      }
      if (r.extra) {
        const [x, z] = tile(1 - keeper, 2);
        inlay(put, x, 0.38, z, 0.94 + 1.4 * (1 - r.extra / reserve), brass);
      }
    }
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
        put(
          "board",
          active ? 0x68442e : 0x453437,
          x,
          0.032,
          z,
          1.59,
          0.12,
          1.59,
        );
        put("box", c, x, 0.103, z - 0.73, 1.46, 0.021, 0.046);
        rune(x, z, k, c);
        if (active) {
          put(
            "box",
            c,
            x,
            0.109,
            z + 0.73,
            1.37 + 0.08 * Math.sin(t * 6),
            0.026,
            0.063,
          );
          if (onTile(r, p) && (r.caught[j] || r.armed[j]))
            put("box", white, x, 0.134, z + 0.73, 1.43, 0.022, 0.067);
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
            put(
              "box",
              white,
              x,
              0.138,
              z + 0.73,
              Math.max(
                0.01,
                (1.46 * (duration(r) - r.clock)) /
                  (duration(r) - windowStart(r)),
              ),
              0.025,
              0.08,
            );
        }
      }
      if (r.round === 2) {
        const start = source(r, j),
          end = tile(j, 2),
          sign = j ? -1 : 1;
        const u = (t * 1.7) % 1;
        if (!r.caught[j]) {
          for (let k = 0; k < 3; k++) {
            const v = (u + k) / 3,
              x = start[0] + sign * (0.52 + 1.02 * v),
              z = start[1] - 0.45 - 0.87 * v;
            for (const s of [-1, 1])
              rod(
                [x, 0.23, z],
                [x - sign * 0.18 + s * 0.15, 0.23, z + 0.18 + sign * s * 0.15],
                0.063,
                crossing(r) ? white : brass,
              );
          }
          if (!crossing(r))
            inlay(put, end[0], 0.21, end[1], 0.55 + u * 0.36, brass);
        }
        if (crossing(r)) {
          const arrival = r.clock / duration(r),
            clr = r.caught[j] ? white : hues[1 - j];
          for (let k = 0; k < 16; k++) {
            const angle = (k * Math.PI) / 8;
            const rad = 1.12 + 0.42 * (1 - arrival);
            bead(
              [
                end[0] + rad * Math.sin(angle),
                0.27,
                end[1] + rad * Math.cos(angle),
              ],
              0.135,
              k < 16 * arrival ? clr : ink,
            );
          }
          if (r.caught[j]) {
            const origin = [end[0], 1.4, end[1]],
              focus = [0, 3.5, -15.2];
            rod(origin, focus, 0.06, clr);
            for (let k = 0; k < 6; k++) {
              const v = (t * 1.35 + k / 6) % 1;
              bead(
                origin.map((x, i) => x + (focus[i] - x) * v),
                0.19,
                hues[1 - j],
              );
            }
          }
        }
      }
      if (r.clock && sender(r, j)) pulse(r, j);
    }
  };
}
