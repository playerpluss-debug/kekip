import { pads, fillTime } from "./wish.mjs";
import { heave } from "./passage.mjs";
const amber = 0xffbb42,
  ice = 0x56ecff,
  light = 0xfff4af,
  frame = 0x633646;
export function wishArt({ put, rod, paintRing, low }) {
  function lantern(x, y, z, s, t, lit) {
    put("pole", lit ? light : amber, x, y, z, 0.8 * s, 0.94 * s, 0.8 * s, 0, t);
    for (const side of [-1, 1])
      put(
        "pole",
        frame,
        x,
        y + side * 0.49 * s,
        z,
        0.92 * s,
        0.11 * s,
        0.92 * s,
      );
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3 + t;
      put(
        "pole",
        i % 2 ? ice : amber,
        x + 0.41 * s * Math.cos(angle),
        y,
        z + 0.41 * s * Math.sin(angle),
        0.055 * s,
        0.96 * s,
        0.055 * s,
      );
    }
    put("gem", amber, x, y - 0.72 * s, z, 0.21 * s, 0.41 * s, 0.21 * s, 0, t);
  }
  return function (a, t) {
    const w = a.dock.wish;
    if (a.skiff) {
      if (w?.lit) {
        const b = a.skiff,
          y = heave(b, a.age),
          x = b.x + 1.49;
        rod([x, y + 1.32, 1.58], [x, y + 0.94, 1.58], 0.044, frame);
        rod([x, y + 1.32, 1.58], [x, y + 0.19, 1.84], 0.052, frame);
        lantern(x, y + 0.71, 1.58, 0.48, t, true);
      }
      return;
    }
    const u = (w?.fill || 0) / fillTime,
      age = w?.lit ? a.age - w.lit : -1;
    if (age > 212 || a.gate) return;
    const lift = Math.max(0, age / 120),
      x = -10.1 + lift * Math.sin(t),
      z = 10.15 - 3 * lift,
      y = 1.03 + u * 0.76 + 0.09 * Math.sin(t * 2) + 4.9 * lift;
    lantern(x, y, z, 0.83, t * 0.7, age >= 0 || u === 1);
    for (const [j, [px, pz]] of pads.entries()) {
      const color = j ? ice : amber;
      if (age < 0) {
        paintRing(px, 0.11, pz, 0.91, u === 1 ? light : color);
        for (let k = 0; k < 18; k++) {
          const angle = (k * Math.PI) / 9;
          put(
            "gem",
            k < 18 * u ? light : frame,
            px + 0.79 * Math.cos(angle),
            0.16,
            pz + 0.79 * Math.sin(angle),
            0.15,
            0.2,
            0.15,
          );
        }
      }
      if (u > 0 && age < 20)
        for (let i = 0; i < 16; i++) {
          const v = (t * 1.35 + i / 16) % 1;
          put(
            "ball",
            color,
            px + (x - px) * v,
            0.48 + (y - 0.48) * v + Math.sin(Math.PI * v) * 0.42,
            pz + (z - pz) * v,
            0.095,
            0.095,
            0.095,
          );
        }
      if (age >= 0 && age < 148) {
        // Two schools leap from opposite sides of the breakwater.
        for (let i = 0; i < (low ? 2 : 4); i++) {
          const v = (age - 14 * i) / 87;
          if (v < 0 || v > 1) continue;
          const bx = -10.1 + (j ? 1 : -1) * (3.6 - 7.2 * v),
            bz = 6.15 - i * 0.65 - j * 0.42;
          const by = -0.55 + Math.sin(Math.PI * v) * (2.65 - i * 0.29);
          const angle = Math.atan2(
            Math.PI * (2.65 - i * 0.29) * Math.cos(Math.PI * v),
            j ? -7.2 : 7.2,
          );
          put("ball", color, bx, by, bz, 0.83, 0.34, 0.33, 0, 0, angle);
          put(
            "gem",
            light,
            bx - 0.45 * Math.cos(angle),
            by - 0.45 * Math.sin(angle),
            bz,
            0.29,
            0.49,
            0.14,
            0,
            0,
            angle,
          );
          for (let k = 0; k < 6; k++) {
            const q = v - 0.018 * k;
            put(
              "ball",
              light,
              -10.1 + (j ? 1 : -1) * (3.6 - 7.2 * q),
              -0.55 + Math.sin(Math.PI * q) * (2.65 - i * 0.29),
              bz,
              0.07,
              0.07,
              0.07,
            );
          }
        }
      }
    }
  };
}
