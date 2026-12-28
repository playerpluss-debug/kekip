import { arc, hoop, plate, canBrace, onPlate } from "./launch.mjs";
import * as T from "three";
const fire = 0xff923b,
  water = 0x60edff,
  gold = 0xffde80,
  white = 0xe2ffff;
export function flightArt({ put, rod, paintRing, low }) {
  function dot(point, size, c) {
    put("ball", c, ...point, size, size, size);
  }
  function draw(a, P, t) {
    const d = a.dock,
      w = P[1 - a.fire],
      f = P[a.fire],
      r = w.ride,
      air = r?.kind === "throw";
    if (a.carry < 0 && !air) {
      const u = (a.age - d.touchdown) / 48;
      if (!d.touchdown || u < 0 || u >= 1) return;
      const size = d.caught ? 2.4 : d.combo ? 1.65 : 1;
      for (const side of [-1, 1]) {
        const tint = side === 1 ? water : fire;
        paintRing(
          d.landing,
          0.12,
          plate[1],
          0.15 + size * u * (side === 1 ? 1 : 0.73),
          tint,
        );
        for (let j = 0; j < (low ? 10 : 22); j++) {
          const angle = j * 2.4 + side * u * 2,
            rad = 0.26 + size * u * (0.65 + 0.35 * Math.cos(j));
          const lift = 4 * u * (1 - u) * size * (0.3 + 0.14 * (j % 4));
          put(
            "gem",
            j % 4 ? tint : gold,
            d.landing + Math.sin(angle) * rad,
            0.14 + lift,
            plate[1] + Math.cos(angle) * rad,
            0.14 * (1 - u),
            0.38 * (1 - u),
            0.14 * (1 - u),
            angle,
            t,
          );
        }
      }
      return;
    }
    const [hx, hy, hz] = hoop;
    if (!d.pennant) {
      put("ring", gold, hx, hy, hz, 1.18, 1.18, 1.18);
      for (let k = 0; k < 12; k++) {
        const angle = t + (k * Math.PI) / 6;
        put(
          "gem",
          k % 2 ? water : gold,
          hx + 1.19 * Math.cos(angle),
          hy + 1.19 * Math.sin(angle),
          hz,
          0.19,
          0.19,
          0.19,
        );
      }
    }
    const [x, z] = plate;
    const ready = air && onPlate(r.x),
      good = ready && r.braced && r.linked;
    const tint = good ? white : ready ? water : gold;
    paintRing(x, 0.105, z, 1.15, tint);
    for (let j = 0; j < 12; j++) {
      const theta = (j * Math.PI) / 6;
      const radius = 1.32 + 0.06 * Math.sin(t * 7);
      put(
        "gem",
        tint,
        x + Math.cos(theta) * radius,
        0.16,
        z + Math.sin(theta) * radius,
        0.15,
        0.27,
        0.15,
      );
    }
    if (!air) {
      const aim = d.aim || 0,
        hue = onPlate(aim) ? water : gold;
      paintRing(aim, 0.19, z, 0.53, hue);
      for (const sign of [-1, 1])
        rod([aim, 0.25, z], [aim + sign * 0.34, 0.66, z], 0.075, hue);
      for (let i = 1; i <= 24; i++) {
        const u = i / 24;
        dot(
          arc([w.x, w.y, w.z], aim, u),
          0.12 + 0.05 * Math.sin(t * 6 - i),
          hue,
        );
      }
      return;
    }
    const u = r.age / r.len;
    // Predicted touchdown if the player lets go now, including remaining lateral drift.
    const predicted = Math.max(
      -5,
      Math.min(
        5,
        r.x + ((r.drift || 0) * 0.83 * (1 - 0.83 ** (r.len - r.age))) / 0.17,
      ),
    );
    paintRing(predicted, 0.14, z, 0.37, white);
    for (let j = 0; j < 8; j++) {
      const v = u + ((1 - u) * j) / 8;
      dot(arc(r.from, r.x + ((predicted - r.x) * j) / 8, v), 0.11, water);
    }
    const start = [f.x, f.y + 1, f.z],
      end = [w.x, w.y + 0.68, w.z];
    const fraction = r.linked ? 1 : r.charge / 36;
    const pulse = r.pulse ? Math.min(1, (r.age - r.pulse) / 13) : -1;
    if (fraction > 0) {
      let prev = start;
      for (let k = 1; k <= 20; k++) {
        const v = (k / 20) * fraction,
          sway = Math.sin(v * Math.PI);
        const point = [
          start[0] +
            (end[0] - start[0]) * v +
            0.22 * sway * Math.sin(t * 9 + v * 8),
          start[1] + (end[1] - start[1]) * v - (r.caught ? 0.12 : 0.94) * sway,
          start[2] + (end[2] - start[2]) * v,
        ];
        rod(prev, point, r.linked ? 0.053 : 0.032, v > 0.66 ? water : fire);
        if (pulse >= 0 && Math.abs(v - pulse) < 0.09) dot(point, 0.35, gold);
        if (k % 3 === 0) dot(point, 0.12, white);
        prev = point;
      }
    }
    if (!r.linked)
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        dot(
          [f.x + 0.81 * Math.sin(angle), 0.32, f.z + 0.81 * Math.cos(angle)],
          0.135,
          i < 12 * fraction ? fire : 0x514455,
        );
      }
    if (canBrace(r)) {
      const radius = 0.58 + (1 - u) * 2;
      paintRing(w.x, w.y + 0.22, w.z, radius, r.braced ? white : water);
    }
    if (r.linked)
      for (let j = 0; j < (low ? 10 : 20); j++) {
        const phase = (j * 0.373 + t * 1.45) % 1;
        dot(
          [
            x + Math.cos(j * 7 + t) * 0.94,
            0.18 + phase * (r.braced ? 1.8 : 0.9),
            z + Math.sin(j * 7 + t) * 0.94,
          ],
          0.16 * (1 - phase),
          j % 2 ? water : fire,
        );
      }
  }
  function direct(a, P, lens, i, rig) {
    const w = P[1 - a.fire],
      r = w.ride;
    if (r?.kind !== "throw") return;
    const u = r.age / r.len,
      v =
        T.MathUtils.smoothstep(u, 0, 0.24) *
        (1 - T.MathUtils.smoothstep(u, 0.73, 1));
    const pilot = i === w.seat;
    const eye = pilot
      ? new T.Vector3(w.x * 0.8 - 2, w.y + 4, w.z + 6)
      : new T.Vector3(-6, 5.3, 10.8);
    const aim = pilot
      ? new T.Vector3(w.x * 0.76 + 1, w.y * 0.68 + 0.15, w.z - 1.75)
      : new T.Vector3(w.x * 0.6, 2.85, 1);
    lens.position.lerp(eye, v);
    lens.lookAt(new T.Vector3(...rig.target).lerp(aim, v));
  }
  return { draw, direct };
}
