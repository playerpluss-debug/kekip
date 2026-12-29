import { inlay } from "./inlay.mjs";
import {
  releaseVelocity,
  escaping,
  level,
  anchorY,
  pivot,
  canRelease,
} from "./gallery.mjs";
const iron = 0x273044,
  brass = 0xf6b850,
  wood = 0x85452b,
  rope = 0xdfa564,
  foam = 0xadffff;
export function galleries(g, P, t, { put, rod, paintRing, low }) {
  const board = (x, y, z, w, d, c = wood, rx = 0, rz = 0) =>
    put("board", c, x, y, z, w, 0.14, d, rx, 0, rz);
  const stud = (x, y, z, r, c) => put("ball", c, x, y, z, r, r, r);
  const ring = (x, y, z, r, c) => put("ring", c, x, y, z, r, r, r);
  const brace = (x, y, z, h) => put("pole", iron, x, y, z, 0.21, h, 0.21);
  if (!escaping(g)) {
    for (const k of [-1, 1]) {
      const x = k * 9,
        h = k < 0 ? level : (level * g.rotation) / 100,
        color = k < 0 ? 0xff9754 : foam;
      for (let j = 0; j < 14; j++) {
        const u = (j + 0.5) / 14;
        board(
          k * (2 + 6 * u),
          h * u - 0.048,
          -7,
          0.43,
          2.65,
          j % 3 === 0 ? 0xbd7741 : wood,
        );
        if (j % 3 === 1)
          stud(k * (2 + 6 * u), h * u + 0.04, -7.95, 0.11, brass);
      }
      for (const dz of [-1.13, 1.13])
        rod([k * 2, -0.13, -7 + dz], [k * 8, h - 0.13, -7 + dz], 0.16, iron);
      for (let j = 0; j < 12; j++)
        board(x, h - 0.06, -5.9 - j * 0.47, 2.1, 0.465);
      for (const z of [-5.95, -11.05]) {
        // Bolted struts tie the raised landings into the outer pier.
        rod([x - k * 0.97, h - 0.19, z], [k * 6.85, 0.12, z], 0.15, wood);
        stud(x - k * 0.91, h - 0.18, z, 0.24, brass);
        for (const dx of [-0.83, 0.83]) {
          brace(x + dx, h * 0.5 - 0.55, z, h + 1.1);
          paintRing(x + dx, h - 0.23, z, 0.155, brass);
        }
        rod([x - 0.83, -0.55, z], [x + 0.83, h - 0.12, z], 0.15, wood);
      }
      const cy = h + 1.49,
        cz = -8.32;
      inlay(put, x, h + 0.05, -7, 0.91, color);
      // Copper bearings, handwheel and a visible shaft couple the two galleries.
      for (const offset of [-1, 1]) {
        rod(
          [x + offset * 0.94, h + 0.05, cz],
          [x + offset * 0.81, cy + 0.3, cz - 0.16],
          0.16,
          wood,
        );
        rod(
          [x + offset * 0.91, h + 0.07, cz + 0.29],
          [x + offset * 0.32, cy - 0.36, cz + 0.29],
          0.084,
          brass,
        );
        stud(x + offset * 0.94, h + 0.28, cz + 0.29, 0.2, iron);
      }
      // Counter-rotating toothed collars and a ratchet linked to actual crank travel.
      const travel = (g.rotation + g.wash + g.dry) * 0.069;
      if (!low) {
        for (let j = 0; j < 24; j++) {
          const a = (j * Math.PI) / 12 - travel * 0.36;
          put(
            "box",
            j % 3 ? iron : brass,
            x + 1.08 * Math.sin(a),
            cy + 1.08 * Math.cos(a),
            cz - 0.09,
            0.135,
            0.21,
            0.18,
            0,
            0,
            -a,
          );
        }
        const u =
          g.phase === "wash" ? g.wash / 90 : g.phase === "dry" ? g.dry / 65 : 0;
        if (u > 0 && g.held && (g.phase === "wash" ? k > 0 : k < 0)) {
          for (let j = 0; j < 18; j++) {
            const v = (t * 1.6 + j * 0.618) % 1,
              dx = Math.sin(j * 7.2) * 0.67;
            if (k > 0)
              put(
                "ball",
                j % 3 ? 0x68caff : foam,
                x + dx,
                cy + 0.77 - 1.56 * v * v,
                cz + 0.26,
                0.045,
                0.07 + v * 0.16,
                0.048,
              );
            else
              stud(
                x + dx + 0.08 * Math.sin(7 * v + j),
                cy - 0.75 + 1.58 * v,
                cz + 0.24,
                0.065 * (1 - v),
                j % 3 ? 0xff7221 : 0xffed99,
              );
          }
        }
      }
      const wheelY = h + 0.79;
      ring(x, wheelY, cz + 0.58, 0.36, brass);
      for (let j = 0; j < 3; j++) {
        const angle = (g.rotation + g.wash + g.dry) * 0.069 + (j * Math.PI) / 3;
        const dx = 0.35 * Math.cos(angle),
          dy = 0.35 * Math.sin(angle);
        rod(
          [x - dx, wheelY - dy, cz + 0.58],
          [x + dx, wheelY + dy, cz + 0.58],
          0.048,
          iron,
        );
      }
      if (k === -1) {
        for (let j = 0; j < 11; j++) {
          const ang = (j * Math.PI) / 10;
          rod(
            [x + 1.6 * Math.cos(ang), cy + 1.55 * Math.sin(ang), cz - 0.36],
            [
              x + 1.6 * Math.cos(ang + 0.314),
              cy + 1.55 * Math.sin(ang + 0.314),
              cz - 0.36,
            ],
            0.16,
            j % 2 ? brass : wood,
          );
        }
      } else {
        for (let j = 0; j < 5; j++)
          rod(
            [x + 1, h + j * 0.18, -10.97],
            [x + 1, h + j * 0.18, -6],
            0.045,
            j === 4 ? brass : iron,
          );
      }
      for (const dx of [-1, 1]) {
        brace(x + dx, cy - 0.23, cz, 2.55);
        stud(x + dx, cy + 1.04, cz, 0.26, brass);
      }
      for (let j = 0; j < 3; j++)
        ring(x, cy, cz + j * 0.08, 1.01 - j * 0.085, j === 1 ? iron : brass);
      put("glass", color, x, cy, cz, 1.34, 1.34, 0.08, 0, 0, 0.785);
      // Salt crystals wash off progressively, exposing the reflected mark.
      const mark = k < 0 ? g.symbol || 0 : g.target;
      if (mark === 0) ring(x, cy, cz + 0.19, 0.55, color);
      if (mark) {
        const count = mark === 1 ? 3 : 10;
        function pt(j) {
          const a = (j * 2 * Math.PI) / count,
            r = count === 10 && j % 2 ? 0.27 : 0.64;
          return [x + r * Math.sin(a), cy + r * Math.cos(a), cz + 0.2];
        }
        for (let j = 0; j < count; j++) rod(pt(j), pt(j + 1), 0.075, color);
      }
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6 + g.rotation * 0.031;
        stud(
          x + 0.96 * Math.sin(a),
          cy + 0.96 * Math.cos(a),
          cz + 0.14,
          0.095,
          brass,
        );
      }
      if (k === 1)
        for (let j = 0; j < 24 - (g.wash * 24) / 90; j++) {
          const r = 0.17 + (j % 6) * 0.105;
          put(
            "stone",
            j % 2 ? 0xe0ccb5 : 0xb7bccd,
            x + r * Math.sin(j * 2.4),
            cy + r * Math.cos(j * 2.4),
            cz + 0.16,
            0.29,
            0.32,
            0.12,
            j,
          );
        }
      if (
        g.held &&
        (k < 0 ? g.held & (1 << g.fire) : g.held & (1 << (1 - g.fire)))
      ) {
        for (let j = 0; j < (low ? 9 : 21); j++) {
          const v = (t * 1.55 + j * 0.38) % 1;
          stud(
            x + 0.62 * Math.sin(j * 24) * v,
            cy - 0.65 + v * (1.15 + Math.cos(j) * 0.5),
            cz + 1.05 - v * 0.78,
            0.126 * (1 - v * 0.65),
            color,
          );
        }
      }
      if (g.phase === "cross") inlay(put, x, level + 0.08, -10, 0.86, foam);
    }
    if (g.phase === "cross") {
      for (let j = 0; j < 32; j++)
        board(
          -7.75 + j * 0.5,
          level - 0.066,
          -10,
          0.485,
          2.24,
          j % 4 === 0 ? 0xc68143 : wood,
        );
      for (const dz of [-1, 1]) {
        rod(
          [-8, level - 0.23, -10 + dz],
          [8, level - 0.23, -10 + dz],
          0.17,
          iron,
        );
        for (let j = 0; j < 8; j++) {
          const x = -8 + j * 2;
          rod(
            [x, level - 0.2, -10 + dz],
            [x + 1, level - 0.82, -10 + dz],
            0.1,
            brass,
          );
          rod(
            [x + 1, level - 0.82, -10 + dz],
            [x + 2, level - 0.2, -10 + dz],
            0.1,
            brass,
          );
        }
      }
    } else if (g.rotation === 100) {
      rod(
        [-9, level + 1.53, -8.3],
        [9, level + 1.53, -8.3],
        0.035,
        g.dry ? brass : foam,
      );
    }
    return;
  }
  const F = P[g.fire],
    W = P[1 - g.fire],
    swing = g.phase === "swing";
  const raised = g.phase === "raise" ? F.y : 4.1;
  // Wind-braced crane truss and paired hoist wheels.
  for (let j = 0; j < 12; j++) {
    const x = -5.8 + j * 1.02;
    rod([x, 6.99, -14.4], [x + 0.51, 6.53, -14.4], 0.085, brass);
    rod([x + 0.51, 6.53, -14.4], [x + 1.02, 6.99, -14.4], 0.085, brass);
  }
  rod([-5.95, 6.53, -14.4], [6.75, 6.53, -14.4], 0.13, iron);
  for (const x of [-2, 5.3]) {
    ring(x, 6.57, -14.22, 0.46, iron);
    ring(x, 6.57, -14.18, 0.36, brass);
    for (let j = 0; j < 3; j++) {
      const theta = (j * Math.PI) / 3 + raised * 2;
      rod(
        [x + 0.36 * Math.cos(theta), 6.57 + 0.36 * Math.sin(theta), -14.17],
        [x - 0.36 * Math.cos(theta), 6.57 - 0.36 * Math.sin(theta), -14.17],
        0.054,
        wood,
      );
    }
  }
  for (const x of [-5.95, 6.75]) {
    brace(x, 3.56, -14.4, 7.12);
    rod([x, 4.8, -14.4], [x * 0.6, 7, -14.4], 0.21, wood);
    for (let j = 0; j < 5; j++) paintRing(x, 5.08 + j * 0.1, -14.4, 0.17, rope);
  }
  rod([-6, 7, -14.4], [6.85, 7, -14.4], 0.29, wood);
  rod([pivot, 7, -14.4], [pivot, anchorY, -13], 0.18, brass);
  ring(pivot, anchorY, -13, 0.33, brass);
  for (const x of [-2, 5.3]) {
    const broken =
      x < 0 &&
      ["drop", "catchNet", "tension", "swing", "air", "net"].includes(g.phase);
    const fall = broken ? Math.min(1, g.age / 45) : 0;
    for (let j = -3; j <= 3; j++) {
      const split =
        x < 0 && g.phase === "crack"
          ? Math.min(0.14, g.age * 0.001) * Math.sign(j)
          : 0;
      if (broken && (!["drop", "catchNet"].includes(g.phase) || fall >= 1))
        continue;
      board(
        x + j * 0.39 + split,
        raised - 0.08 - fall * fall * 5.7,
        -13,
        0.38,
        2.1,
        wood,
        fall * (j + 1),
        split + fall * j * 0.2,
      );
    }
    if (!broken)
      for (const dx of [-1.28, 1.28])
        rod([x + dx, raised, -13.84], [x + dx, 7, -14.4], 0.057, rope);
  }
  if (g.phase === "crack" || g.phase === "drop" || g.phase === "catchNet") {
    for (let j = 0; j < (low ? 12 : 30); j++) {
      const u = (t * 1.4 + j * 0.074) % 1;
      put(
        "stone",
        j % 3 ? 0xd39756 : 0xffdb90,
        -2 + Math.sin(j * 31) * 1.2,
        4 - u * u * 4.3,
        -13 + Math.cos(j) * 0.9,
        0.086,
        0.14,
        0.08,
        u * 12,
      );
    }
  }
  if (g.phase === "net" || g.phase === "catchNet") {
    const p = g.phase === "net" ? F : W;
    const sag = Math.max(0.08, 1 - p.y * 0.3);
    for (let j = -5; j <= 5; j++) {
      const z = -13 + j * 0.19;
      for (const sign of [-1, 1]) {
        rod(
          [p.x + sign * 1.41, p.y + sag * 0.55, z],
          [p.x, p.y - 0.1, z],
          0.045,
          rope,
        );
        rod(
          [p.x + j * 0.23, p.y + sag * 0.51, -13 + sign * 1.08],
          [p.x + j * 0.23, p.y - 0.08, -13],
          0.038,
          brass,
        );
      }
    }
  }
  if (g.canvas > 0) {
    const width = (3.2 * g.canvas) / 45;
    for (const z of [-14.05, -11.95]) {
      rod([-5, 0.88, z], [-5 + width, 0.88, z], 0.056, brass);
      rod([-5, 0.88, z], [-5.95, 2.24, -14.4], 0.058, rope);
    }
    for (let j = 0; j < 14; j++) {
      const v = (j + 0.5) / 14;
      board(
        -5 + v * width,
        0.85 - 0.5 * Math.sin(v * Math.PI),
        -13,
        width / 14 + 0.01,
        2.1,
        j % 4 ? 0x228b91 : 0xf2c580,
        0,
        -0.45 * Math.cos(Math.PI * v),
      );
    }
  }
  const stop = swing ? [F.x, F.y + 1.33, F.z] : [5.3, raised + 1.33, -13];
  const tension = g.tension / 48;
  for (let j = 0; j < 12; j++) {
    const point = (u) => [
      pivot + (stop[0] - pivot) * u,
      anchorY +
        (stop[1] - anchorY) * u -
        (swing ? 0 : 1 - tension) * 1.3 * Math.sin(Math.PI * u),
      -13,
    ];
    if (!["air", "net", "swing"].includes(g.phase))
      rod(point(j / 12), point((j + 1) / 12), 0.078, j % 3 ? rope : brass);
  }
  if (["tension", "swing", "air", "net"].includes(g.phase)) {
    inlay(put, -3.6, 0.09, -13, 1.28, foam);
    rod([-3.6, 0.63, -13.6], [pivot, anchorY, -13], 0.048, rope);
    ring(-3.6, 0.68, -13.6, 0.49, brass);
    if (swing) {
      if (g.assist)
        for (let j = 0; j < 6; j++)
          ring(-3.6, 0.68, -13.6, 0.51 + j * 0.028, foam);
      const good = canRelease(F.ride);
      const [vx, vy] = releaseVelocity(F.ride);
      // Predict the fixed-step ballistic arc from the current angular velocity.
      if (F.ride.omega < 0) {
        for (let j = 3; j <= 58; j += low ? 6 : 3) {
          const y = F.y + (vy * j) / 60 - (11 * j * (j + 1)) / 3600;
          if (y < 0) break;
          stud(F.x + (vx * j) / 60, y + 0.34, -13, 0.104, good ? foam : brass);
        }
      }
      inlay(put, -3.27, 0.2, -13, 1.62, good ? foam : brass);
      if (good)
        for (let j = 0; j < 5; j++)
          put("gem", foam, -4 + j * 0.42, 0.52, -13, 0.2, 0.38, 0.2);
    }
  }
}
