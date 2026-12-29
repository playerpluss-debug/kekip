import { activeGallery } from "./gallery.mjs";
import { galleries } from "./gallery-art.mjs";
import { drawSluice } from "./sluice-art.mjs";
import { working } from "./sluice.mjs";
import { gantry } from "./gantry.mjs";
import { optics } from "./optics.mjs";
import { band, stations, dwell } from "./dock.mjs";
const brass = 0xf6b850,
  copper = 0xae582d,
  iron = 0x273044,
  foam = 0xc0ffff,
  glow = 0xffec9a,
  teal = 0x4af4ed;
export function pierArt({ put, box, rod, rock, paintRing, low }) {
  const crane = gantry({ put, rod, paintRing, low });
  const lenses = optics({ put, box, rod, paintRing, low });
  const wheel = (x, y, z, r, c, angle = 0) =>
    put("ring", c, x, y, z, r, r, r, 0, 0, angle);
  const bead = (x, y, z, r, c) => put("ball", c, x, y, z, r, r, r);
  function rig(x, z, side) {
    for (const k of [-1, 1]) {
      box(iron, x + k * 0.42, 2.45, z, 0.19, 5, 0.22);
      rod([x + k * 0.42, 0.5, z], [x, 4.8, z], 0.16, copper);
    }
    rod([x, 4.8, z], [x + side * 3, 5.3, z], 0.23, brass);
    rod([x, 3, z], [x + side * 2.85, 5.3, z], 0.14, iron);
    wheel(x + side * 3, 5.3, z, 0.42, brass);
    rod([x + side * 3, 5.3, z], [x + side * 3, 3.6, z], 0.054, iron);
    put("pole", glow, x + side * 3, 3.4, z, 0.5, 0.65, 0.5);
    put("cone", iron, x + side * 3, 3.84, z, 0.7, 0.35, 0.7);
  }
  function scenery() {
    for (const side of [-1, 1]) {
      rig(side * 6.3, 4.5, -side);
      for (let i = 0; i < 6; i++) {
        const x = side * (9.4 + i * 0.84),
          z = -13 + 2 * i;
        put("pole", iron, x, 0.4, z, 0.36, 3 + i * 0.3, 0.36);
        for (let j = 0; j < 3; j++)
          paintRing(x, 1.3 + 0.12 * j, z, 0.22, brass);
      }
      for (let i = 0; i < 4; i++) {
        const x = side * (5.85 - 0.34 * (i % 2)),
          z = 15 - i * 1.1;
        put("pole", 0x492737, x, 0.57, z, 0.94, 1.14, 0.94);
        put("pole", 0x996043, x, 1.15, z, 0.87, 0.038, 0.87);
        for (let j = 0; j < 14; j++) {
          const v = (j * Math.PI) / 7,
            dx = Math.cos(v),
            dz = Math.sin(v);
          const middle = [x + dx * 0.52, 0.58, z + dz * 0.52];
          const stain = [0x884227, 0xa25c32, 0x77402a, 0x99542d][(j + i) % 4];
          for (const sign of [-1, 1]) {
            box(
              stain,
              x + dx * 0.49,
              0.58 + sign * 0.27,
              z + dz * 0.49,
              0.209,
              0.55,
              0.065,
              0,
              Math.PI / 2 - v,
              sign * 0.105,
            );
          }
          if (j % 2 === 0)
            put("ball", brass, middle[0], 0.88, middle[2], 0.065, 0.065, 0.065);
        }
        for (const y of [0.15, 0.9, 1.15])
          paintRing(x, y, z, y === 1.15 ? 0.48 : 0.525, iron);
      }
    }
  }
  function machines(drop) {
    const layer =
      (fn) =>
      (c, x, y, z, ...rest) =>
        fn(c, x, y - drop, z, ...rest);
    const post = layer((c, ...args) => put("pole", c, ...args));
    for (let j = 0; j < 2; j++) {
      const [x, z] = stations[j],
        q = z - 1.45;
      post(iron, x, 0.21, q, 1.9, 0.42, 1.9);
      post(copper, x, 1, q, 1.32, 1.64, 1.32);
      for (const y of [0.4, 1.5, 1.82]) paintRing(x, y - drop, q, 0.67, brass);
      for (const k of [-1, 1]) {
        rod(
          [x + k * 0.66, 0.6 - drop, q],
          [x + k * 1.12, 0.6 - drop, q],
          0.24,
          brass,
        );
        post(iron, x + k * 1.12, 1.32, q, 0.28, 1.65, 0.28);
        paintRing(x + k * 1.12, 2.13 - drop, q, 0.17, copper);
      }
    }
  }
  function animate(a, P, t) {
    if (working(a.dock)) {
      drawSluice(a.dock.sluice, t, { put, rod, paintRing, low });
      return;
    }
    const d = a.dock;
    for (const side of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        const x = side * (6.3 - 0.41 * j),
          y = 4.4 - 0.62 * Math.sin(j * 0.42);
        rod(
          [x, y, 4.5],
          [x - side * 0.41, 4.4 - 0.62 * Math.sin((j + 1) * 0.42), 4.5],
          0.033,
          iron,
        );
        if (j % 2 === 0) bead(x, y - 0.08, 4.5, 0.17, d.lit ? glow : brass);
      }
      for (let j = 0; j < 5; j++) {
        const x = side * (8 + j * 0.8),
          z = 1.9 + Math.sin(t * 0.55 + j) * 2;
        put(
          "ball",
          foam,
          x,
          -0.39 + 0.05 * Math.sin(3 * t + j),
          z,
          0.7,
          0.12,
          0.25,
        );
      }
    }
    if (!d.pins && !d.pressure && !a.gate) paintRing(0, 0.1, 5.6, 1.55, brass);
    if (!a.gate && d.pins < 2) {
      for (const p of P) {
        const j = p.floor === "far" ? 1 : 0;
        const [x, z] = stations[j];
        if (!p.floor || Math.hypot(p.x - x, p.z - z) > 1.65) continue;
        const hot = p.seat === a.fire;
        const [lo, hi] = band(d);
        const ready = d.pressure >= lo && d.pressure <= hi;
        const tint = hot ? 0xff7129 : 0x74f5ff;
        const power =
          d.pins === 1
            ? hot
              ? d.stable === dwell
              : d.cooling
            : hot
              ? d.heat
              : ready;
        for (let k = 0; k < (low ? 9 : 18); k++) {
          const u = (k / (low ? 9 : 18) + t * (hot ? 0.41 : -0.41) + 1e3) % 1;
          const r = power ? 0.66 : 0.56;
          bead(
            x + r * Math.cos(u * 6.283),
            1.06 + r * Math.sin(u * 6.283),
            z - 0.63,
            power ? 0.115 : 0.056,
            tint,
          );
        }
        if (power) {
          for (let k = 0; k < 8; k++) {
            const u = (t * 1.8 + k / 8) % 1;
            bead(
              x + Math.sin(k * 5 + t) * (0.52 - u * 0.26),
              0.4 + 1.3 * u,
              z - 0.58 + 0.16 * Math.cos(k),
              0.11 * (1 - u),
              tint,
            );
          }
        }
      }
    }
    const drop = Math.min(1, d.bridge / 72) * 3.6;
    if (!a.gate) machines(drop);
    const [lo, hi] = band(d);
    if (!a.gate)
      for (const [j, [x, z]] of stations.entries()) {
        const q = z - 1.45;
        const spin = d.pins * 1.57 + d.pressure * 0.035;
        wheel(x, 1.06 - drop, q + 0.75, 0.49, brass);
        for (let k = 0; k < 6; k++) {
          const angle = spin + (k * Math.PI) / 3;
          rod(
            [x, 1.06 - drop, q + 0.76],
            [
              x + 0.54 * Math.cos(angle),
              1.06 - drop + 0.54 * Math.sin(angle),
              q + 0.76,
            ],
            0.07,
            iron,
          );
        }
        if (!a.gate) {
          paintRing(x, 0.09, z, 1.54, j ? teal : brass);
          wheel(x, 2.35 - drop, q, 0.84, iron);
          for (let k = 0; k <= 20; k++) {
            const theta = Math.PI * (1 - k / 20);
            bead(
              x + 0.79 * Math.cos(theta),
              2.35 - drop + 0.79 * Math.sin(theta),
              q,
              0.148,
              k * 5 >= lo && k * 5 <= hi ? 0x66ff91 : 0xe17d44,
            );
          }
          if (d.pins === 1) {
            for (let k = 0; k < 24; k++) {
              const angle = (Math.PI * 2 * k) / 24;
              const lit = k * dwell < 24 * d.stable;
              put(
                "gem",
                lit ? (d.stable === dwell ? 0x66ff91 : teal) : iron,
                x + 1.08 * Math.sin(angle),
                2.35 + 1.08 * Math.cos(angle),
                q + 0.13,
                0.14,
                0.23,
                0.16,
                0,
                0,
                -angle,
              );
            }
            if (d.cooling) {
              for (let side of [-1, 1])
                for (let k = 0; k < (low ? 8 : 16); k++) {
                  const u = (k / (low ? 8 : 16) + t * 1.25) % 1;
                  bead(
                    x + side * (1.1 - 0.8 * u),
                    2.05 + u * (1 - u) * 3.8 - u,
                    q + 0.34,
                    0.15,
                    k % 3 ? teal : foam,
                  );
                }
            }
          }
          if (d.buffer) {
            for (let segment = 0; segment < 9; segment++) {
              const angle = Math.PI * (1 - (segment + 0.5) / 9);
              const lit = segment * 10 < d.buffer;
              put(
                "gem",
                lit ? teal : iron,
                x + 1.06 * Math.cos(angle),
                2.35 + 1.06 * Math.sin(angle),
                q,
                0.14,
                0.24,
                0.14,
                0,
                0,
                angle - 1.57,
              );
            }
          }
          const theta = Math.PI * (1 - d.pressure / 100);
          rod(
            [x, 2.35 - drop, q + 0.1],
            [
              x + 0.72 * Math.cos(theta),
              2.35 - drop + 0.72 * Math.sin(theta),
              q + 0.1,
            ],
            0.083,
            glow,
          );
          for (const k of [0, 1])
            put(
              "gem",
              k < d.pins ? teal : iron,
              x + (k - 0.5) * 0.48,
              1.98 - drop,
              q + 0.44,
              0.27,
              0.46,
              0.27,
            );
        }
        if (d.heat || d.vent || (d.pins === 2 && drop < 2)) {
          for (let i = 0; i < (low ? 9 : 18); i++) {
            const u = (t * 1.4 + i * 0.137) % 1;
            const r = (d.heat ? 0.11 : 0.44) * (1 - u * 0.7);
            rock(
              d.heat ? (i % 2 ? glow : 0xff6921) : foam,
              x + (i % 2 ? 1 : -1) * 1.12 + 0.29 * Math.sin(i + u * 3),
              2.12 - drop + u * 2,
              q + 0.23 * Math.cos(i),
              r,
              r * 1.6,
              r,
            );
          }
        }
      }
    if (d.touchdown && a.age - d.touchdown < 32) {
      const age = a.age - d.touchdown;
      if (d.combo) {
        for (let j = 0; j < 24; j++) {
          const angle = (j * Math.PI) / 12,
            progress = age / 32;
          const radius = 0.42 + progress * 1.3;
          put(
            "gem",
            j % 2 ? teal : brass,
            d.landing + Math.sin(angle) * radius,
            0.12 + Math.sin(progress * Math.PI) * ((j % 3) * 0.52 + 0.96),
            -5 + radius * Math.cos(angle),
            0.115,
            0.5 * (1 - progress),
            0.11,
          );
        }
      }

      const u = age / 32;
      paintRing(d.landing, 0.12, -5, 0.5 + u * 1.55, teal);
      for (let i = 0; i < 16; i++)
        bead(
          d.landing + u * 1.7 * Math.sin(i * 2),
          0.09 + 4 * u * (1 - u),
          -5 + u * 1.7 * Math.cos(i * 2),
          0.2 * (1 - u),
          foam,
        );
    }
    for (let i = 0; i < 12; i++) {
      const step = Math.min(i, 11 - i);
      const u = Math.min(1, Math.max(0, (d.bridge - step * 10) / 26)),
        z = 3.75 - i * 0.5;
      if (!u) continue;
      put(
        "board",
        i % 2 ? 0xc1844b : 0xac633f,
        0,
        -1.25 * (1 - u),
        z,
        4,
        0.18,
        0.48,
        (i < 6 ? 1 : -1) * (1 - u) * 1.2,
      );
      for (const side of [-1, 1]) {
        box(brass, side * 1.88, 0.1 - 1.25 * (1 - u), z, 0.1, 0.05, 0.44);
        const hue = i < 6 ? brass : teal;
        put(
          "gem",
          hue,
          side * 1.64,
          0.13 - 1.25 * (1 - u),
          z,
          0.15,
          0.12,
          0.28,
        );
        if (step % 2 === 0 || step === 5) {
          const y = 0.95 * u - 1.25 * (1 - u);
          box(iron, side * 1.94, y - 0.52, z, 0.1, 1.1, 0.1);
          bead(side * 1.94, y + 0.03, z, 0.2, hue);
          if (step > 0) {
            const dz = (i < 6 ? 1 : -1) * (step === 5 ? 0.5 : 1);
            rod([side * 1.94, y, z], [side * 1.94, y, z + dz], 0.055, copper);
          }
        }
        if (u < 1)
          rock(
            foam,
            side * 1.96,
            Math.sin(u * Math.PI) * 0.5,
            z,
            0.38,
            0.3,
            0.44,
          );
      }
    }
    if (d.bridge >= 72 && (!a.gate || a.age - d.openedAt < 36)) {
      const u = (d.bridge - 72 + (a.gate ? a.age - d.openedAt : 0)) / 48;
      for (let k = 0; k < 32; k++) {
        const side = k % 2 ? 1 : -1;
        bead(
          side * (1.9 - u * (k % 6) * 0.48),
          0.2 + u * (1 - u) * (3 + (k % 8)),
          1 + u * Math.sin(k) * 2,
          0.18 * (1 - u),
          side === 1 ? brass : teal,
        );
      }
    }
    if (!a.gate) return;
    if (activeGallery(d)) {
      galleries(d.gallery, P, t, { put, rod, paintRing, low });
      return;
    }
    lenses(a, P, t);
    if (d.lit && a.age - d.litAt < 65) {
      for (let i = 0; i < 24; i++) {
        const u = (t * 0.65 + i / 24) % 1;
        put(
          "gem",
          i % 2 ? teal : brass,
          (i % 2 ? 1 : -1) * (2 + u),
          u * 6,
          -14 + Math.sin(i),
          0.2,
          0.42,
          0.2,
        );
      }
    }
  }
  return { scenery, animate, crane };
}
