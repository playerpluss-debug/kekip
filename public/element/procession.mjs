// Hand-shaped cross sections. All rigid islands are batched once, independently of their joints.
import * as T from "three";
const { sin, cos, PI } = Math,
  sides = [-1, 1],
  ink = 0x1b1832,
  bronze = 0xb86642,
  gold = 0xf7bc61,
  ice = 0x93eeff,
  fire = 0xff7127,
  pearl = 0xfff8c7,
  violet = 0xb586ff;
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export function procession(
  set,
  l,
  { mesh, group, line, stone, bake, ring, patch },
) {
  const w = l.world,
    accent = [0, fire, ice, gold, pearl, violet][w],
    rig = group(set, 0, 4, -2.8),
    base = group(rig),
    parts = [],
    land = group(set);
  const part = (parent, x, y, z, animate) => {
    const o = group(parent, x, y, z);
    parts.push([o, animate]);
    return o;
  };
  // xy centre line, radius normal to the path, depth. Closed hulls also form curved quills and armour.
  function loft(parent, path, c, lit = false, n = 10) {
    const v = [],
      idx = [];
    path.forEach(([x, y, z, a, b], j) => {
      const p = path[Math.max(j - 1, 0)],
        q = path[Math.min(j + 1, path.length - 1)],
        angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
      for (let i = 0; i < n; i++) {
        const theta = (2 * PI * i) / n,
          h = a * cos(theta);
        v.push(x - sin(angle) * h, y + cos(angle) * h, z + b * sin(theta));
        const k = j * n + i,
          r = j * n + ((i + 1) % n);
        if (j) idx.push(k - n, r - n, k, k, r - n, r);
        if (!j && i > 0 && i < n - 1) idx.push(0, i + 1, i);
        if (j === path.length - 1 && i > 0 && i < n - 1) idx.push(j * n, k, r);
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return mesh(parent, geo, c, 0, 0, 0, lit);
  }
  function plume(parent, x, y, z, dx, dy, bend, r, c, lit = false) {
    const shape = [0, 0.23, 0.52, 0.81, 1].map((f, j) => [
      x + f * dx + bend * sin(f * PI),
      y + f * dy,
      z + 0.13 * sin(f * PI),
      r * [0.24, 0.94, 1, 0.53, 0.015][j],
      r * [0.16, 0.52, 0.67, 0.37, 0.02][j],
    ]);
    loft(parent, shape, c, lit, 7);
  }
  const arc = (p, pts, c, r = 0.04, lit = false) => line(p, pts, r, c, lit);
  const seam = (p, pts, c = gold, r = 0.035) => arc(p, pts, c, r, true);
  function eye(p, x, y, z, d, c = pearl) {
    plume(p, x, y, z, d * 0.55, 0.14, 0, 0.16, ink);
    seam(
      p,
      [
        [x, y, z + 0.12],
        [x + d * 0.26, y + 0.01, z + 0.15],
        [x + d * 0.43, y + 0.11, z + 0.08],
      ],
      c,
      0.054,
    );
    plume(
      p,
      x - 0.04 * d,
      y + 0.13,
      z + 0.02,
      d * 0.79,
      0.29,
      -0.1 * d,
      0.13,
      gold,
    );
  }
  if (w === 1) {
    // Foundry diver. The ribs unfold to release the mould. The hammer can travel along the gantry.
    loft(
      base,
      [
        [0, -3.6, 0, 2.5, 1],
        [0, -2, 0.1, 1.44, 0.89],
        [0, -0.38, 0, 2.32, 1.3],
        [0, 0.22, 0, 1.6, 0.83],
        [0, 1, 0, 0.57, 0.7],
      ],
      ink,
    );
    loft(
      base,
      [
        [0, -0.5, 0.88, 0.43, 0.35],
        [0, 0.13, 0.95, 0.92, 0.63],
        [0, 0.94, 0.68, 0.8, 0.56],
        [0, 1.46, 0.27, 0.37, 0.24],
      ],
      bronze,
    );
    for (const d of sides) {
      eye(base, d * 0.09, 0.18, 1.57, d, fire);
      plume(
        base,
        d * 0.51,
        0.59,
        0.85,
        d * 0.89,
        1.34,
        -d * 0.23,
        0.33,
        bronze,
      );
      for (let j = 0; j < 4; j++) {
        const x = d * (1.17 + j * 0.3),
          h = 1.78 - 0.24 * j;
        stone(base, x, -0.67, -0.46, 0.22, h + 0.6, 0.21, 0x743941);
        stone(base, x, h - 0.24, -0.46, 0.29, 0.2, 0.26, gold);
        plume(
          base,
          x,
          h,
          -0.46,
          d * 0.33,
          0.38 + 0.3 * cos(j),
          -0.16,
          0.15,
          fire,
          true,
        );
      }
      const plate = part(rig, d * 0.39, -0.85, 1.36, (o, { b, kick, fall }) => {
        o.rotation.z = d * (b.phase * 0.17 + kick * 0.45 + fall * 0.5);
        o.position.x = d * (0.39 + b.phase * 0.25);
      });
      for (let j = 0; j < 4; j++) {
        const y = -j * 0.46;
        loft(
          plate,
          [
            [0, y, 0, 0.15, 0.13],
            [d * 0.83, y + 0.19, 0, 0.3, 0.21],
            [d * 1.5, y + 0.52, -0.32, 0.22, 0.22],
            [d * 1.77, y + 1, -0.54, 0.03, 0.04],
          ],
          j % 2 ? bronze : 0x85434a,
        );
        seam(
          plate,
          [
            [0, y - 0.11, 0.14],
            [d * 0.74, y + 0.02, 0.21],
            [d * 1.53, y + 0.46, -0.11],
          ],
          fire,
          0.044,
        );
      }
      for (let j = 0; j < 3; j++)
        seam(
          base,
          [
            [d * (0.12 + j * 0.15), -0.12, 1.61],
            [d * (0.1 + j * 0.12), -0.54, 1.54],
            [d * 0.08, -0.8, 1.31],
          ],
          gold,
          0.037,
        );
    }
    const lung = part(rig, -2.3, -0.1, 0, (o, { wind, t }) => {
      o.scale.x = 0.87 + 0.24 * wind + 0.1 * sin(4 * t);
      o.rotation.z = 0.16 + 0.1 * sin(2 * t);
    });
    for (let j = 0; j < 9; j++)
      stone(
        lung,
        -0.22 * j,
        -0.9 - 0.08 * j,
        0,
        0.26,
        1.78,
        0.76,
        j % 2 ? 0x8e4841 : bronze,
      );
    plume(lung, -1.7, -0.58, 0, -0.8, -1.56, -0.31, 0.43, gold);
    const press = part(set, 3, 3, -1, (o, { b, wind, hit, t, fall }) => {
      const locked =
          b.action === "hammer" && (b.warn || b.attack || b.mode === "recover"),
        a = locked
          ? b.warn
            ? ease(b.time / 32)
            : b.attack
              ? 1
              : 1 - ease(b.time / 48)
          : 0;
      o.position.set(
        3.8 + a * (b.tx - 3.8),
        3 + wind * 2.2 - 3 * hit + 0.13 * sin(t * 3) - fall * 5,
        -0.7,
      );
    });
    loft(
      press,
      [
        [0, 0, 0, 1.43, 0.74],
        [0, 0.39, 0, 1.47, 0.75],
        [0, 0.7, 0, 0.87, 0.5],
        [0, 1.52, 0, 1.11, 0.64],
        [0, 1.9, 0, 0.56, 0.45],
        [0, 2, 0, 0.2, 0.3],
      ],
      bronze,
    );
    for (const d of sides) {
      arc(
        press,
        [
          [0.58 * d, 1.5, 0],
          [0.93 * d, 4, 0.1],
          [0.8 * d, 11, 0],
        ],
        ink,
        0.09,
      );
      for (let j = 0; j < 4; j++)
        seam(
          press,
          [
            [d * (0.08 + j * 0.24), 0.49, 0.7],
            [d * (0.1 + j * 0.2), 0.93, 0.61],
            [d * (0.14 + j * 0.23), 1.37, 0.62],
          ],
          gold,
        );
    }
    for (const d of sides)
      for (let j = 0; j < 3; j++) {
        const x = d * (9 + j * 0.45);
        arc(
          land,
          [
            [x, -1, -2],
            [x, 2 + j, -2],
            [d * 12, 4 + j, -2],
            [d * 14, 10, -3],
          ],
          bronze,
          0.17,
        );
        seam(
          land,
          [
            [x, -1, -1.83],
            [x, 2 + j, -1.83],
            [d * 12, 4 + j, -1.83],
          ],
          fire,
          0.034,
        );
      }
  }
  if (w === 2) {
    // The ferry whale, throat pleats, translucent ice sails and a bifurcated fluke.
    loft(
      base,
      [
        [-4, 0.25, 0, 0.11, 0.22],
        [-3.61, 0.41, 0, 1.06, 0.87],
        [-2.72, 0.47, 0, 1.55, 1.48],
        [-1.4, 0.5, 0, 1.69, 1.56],
        [0.38, 0.47, 0, 1.2, 1.23],
        [2, 0.17, 0, 0.65, 0.69],
        [3.4, -0.11, 0, 0.36, 0.43],
        [4, 0.27, 0, 0.19, 0.24],
      ],
      0x4261a0,
      false,
      16,
    );
    loft(
      base,
      [
        [-4.12, 0.22, 0.03, 0.12, 0.17],
        [-3.38, -0.53, 0.21, 0.61, 0.99],
        [-1.91, -0.85, 0.21, 0.53, 1.28],
        [-0.33, -0.71, 0.22, 0.38, 0.94],
        [1.88, -0.22, 0.21, 0.06, 0.17],
      ],
      0x87cfe8,
    );
    for (let j = 0; j < 5; j++)
      arc(
        base,
        [
          [-3.98 + j * 0.14, 0.12 - j * 0.17, 0.44],
          [-2.9, -0.28 - j * 0.22, 1.37 - j * 0.085],
          [-1.23, -0.52 - j * 0.18, 1.47 - j * 0.1],
          [0.82, -0.17, 0.97],
        ],
        j ? 0x5281ba : ice,
        j ? 0.024 : 0.05,
        !j,
      );
    eye(base, -2.96, 0.62, 1.54, 1, ice);
    for (let j = 0; j < 11; j++) {
      const x = -2.5 + j * 0.51,
        y = 1.74 - 0.15 * j;
      plume(
        base,
        x,
        y,
        -0.18,
        0.65,
        1.38 * sin((PI * (j + 1)) / 12) + 0.49,
        -0.34,
        0.36,
        j % 2 ? 0x66badd : 0xb1f6ff,
      );
      seam(
        base,
        [
          [x, y, 0.11],
          [x + 0.02, y + 0.74, 0.1],
          [x + 0.57, y + 1.21 * sin((PI * (j + 1)) / 12) + 0.45, 0],
        ],
        ice,
        0.022,
      );
    }
    for (const d of sides) {
      const fin = part(
        rig,
        -1,
        0.4,
        d * 1.24,
        (o, { t, wind, fall }) =>
          (o.rotation.z = 0.23 * sin(t * 2 + d) + 0.64 * wind + fall),
      );
      for (let j = 0; j < 6; j++)
        plume(
          fin,
          j * 0.11,
          0,
          0.01 * j,
          1.05 + j * 0.33,
          -2.7 + j * 0.41,
          -0.32,
          0.29,
          j % 2 ? 0x5697c5 : 0x98d8ff,
        );
    }
    const fluke = part(
      rig,
      3.15,
      -0.08,
      0,
      (o, { t, hit, fall }) =>
        (o.rotation.z = 0.38 * sin(2.2 * t) + 0.64 * hit - fall),
    );
    for (const d of sides)
      for (let j = 0; j < 4; j++)
        plume(
          fluke,
          0.2,
          0,
          0.12 * j,
          2.2 - 0.17 * j,
          d * (1.33 - 0.26 * j),
          0.33,
          0.34,
          j % 2 ? ice : 0x5397e0,
        );
    for (let j = 0; j < 13; j++)
      seam(
        base,
        [
          [-1.88 + j * 0.31, 0.91 - 0.061 * j, 1.59 - 0.074 * j],
          [-1.81 + j * 0.31, 0.98 - 0.06 * j, 1.59 - 0.074 * j],
        ],
        ice,
        0.036,
      );
    patch(rig, "veil", 9, 4, 0, 0, 1.79);
    for (const d of sides) {
      loft(
        land,
        [
          [2 * d, -0.6, -4, 0.15, 0.5],
          [6 * d, -0.33, -4, 0.66, 0.86],
          [10 * d, 0.3, -4, 0.8, 1],
          [12 * d, 2, -4, 0.03, 0.1],
        ],
        0x294168,
      );
      arc(
        land,
        [
          [6 * d, 0, -4],
          [7 * d, 4, -4],
          [7 * d, 8, -4],
        ],
        bronze,
        0.11,
      );
      for (let j = 0; j < 4; j++)
        plume(
          land,
          d * (6.94 + j * 0.56),
          1,
          -4,
          0.86 * d,
          6 - j * 1.11,
          -0.72 * d,
          0.51,
          0x779ddd,
        );
    }
  }
  if (w === 3) {
    // Twin clepsydras share a chitinous carrier. Legs and hooked pincers follow separate beats.
    for (let j = 0; j < 6; j++) {
      const y = -1.36 + j * 0.4,
        a = 1.95 - 0.23 * j;
      loft(
        base,
        [
          [-a, y, 0, 0.16, 0.24],
          [-a * 0.54, y + 0.24, 0, 0.46, 0.87],
          [0, y + 0.05, 0, 0.57, 1.13],
          [a * 0.54, y + 0.24, 0, 0.46, 0.87],
          [a, y, 0, 0.13, 0.24],
        ],
        j % 2 ? 0x853948 : 0xb65738,
      );
    }
    for (const d of sides) {
      eye(base, 0.12 * d, -0.76, 1.18, d);
      for (let j = 0; j < 4; j++) {
        const leg = part(
          rig,
          d * 0.94,
          -0.7 + 0.34 * j,
          -0.2 * j,
          (o, { t, hit }) =>
            (o.rotation.z = d * (0.09 * sin(t * 5 + j * 2) - hit * 0.23)),
        );
        const x = d * (2.1 + j * 0.41);
        loft(
          leg,
          [
            [0, 0, 0, 0.22, 0.2],
            [0.86 * d, 0.41, 0.04, 0.37, 0.3],
            [x, 1 - 0.24 * j, 0, 0.32, 0.26],
            [x + d * 0.35, -0.32, 0, 0.16, 0.16],
            [x + d * 0.18, -2 - j * 0.33, 0, 0.025, 0.04],
          ],
          j % 2 ? bronze : ink,
        );
        seam(
          leg,
          [
            [0, 0, 0.27],
            [d * 0.8, 0.42, 0.36],
            [x, 1 - j * 0.24, 0.25],
          ],
          gold,
        );
      }
      const claw = part(
        rig,
        d * 1.26,
        -1,
        0.91,
        (o, { t, wind, hit }) =>
          (o.rotation.z = d * (0.1 * sin(t * 3) + wind * 0.45 - hit * 0.48)),
      );
      loft(
        claw,
        [
          [0, 0, 0, 0.27, 0.25],
          [d * 1.36, -0.36, 0, 0.74, 0.6],
          [d * 2, 0.1, 0, 0.54, 0.51],
          [d * 2.39, 0.74, 0, 0.26, 0.2],
          [d * 2.31, 1.37, 0, 0.02, 0.01],
        ],
        bronze,
      );
      plume(claw, d * 1.17, -0.11, 0.22, d * 0.58, 1.26, -0.21 * d, 0.37, gold);
      const bulb = part(
        rig,
        d * 1.26,
        1.02,
        0.48,
        (o, { b, t }) =>
          (o.rotation.z = d * (0.19 + PI * ease(b.tide / 160) + 0.05 * sin(t))),
      );
      for (const f of sides) {
        loft(
          bulb,
          [
            [0, 0, 0, 0.09, 0.1],
            [0, 0.58 * f, 0, 0.52, 0.39],
            [0, 0.96 * f, 0, 0.63, 0.48],
            [0, 1.06 * f, 0, 0.64, 0.5],
          ],
          0x2b3759,
        );
        plume(bulb, 0, 0.12 * f, 0.52, 0, 0.86 * f, 0, 0.29, gold, true);
        for (const a of sides)
          arc(
            bulb,
            [
              [0, 0, 0.18],
              [0.62 * a, 0.72 * f, 0.2],
              [0.69 * a, 1.07 * f, 0.18],
            ],
            gold,
            0.058,
          );
      }
    }
    const tail = part(
      rig,
      0,
      0.2,
      -1.12,
      (o, { wind, hit, t }) =>
        (o.rotation.z = 0.16 * sin(2 * t) - wind * 0.48 + hit * 0.9),
    );
    for (let j = 0; j < 12; j++) {
      const a = j * 0.302;
      stone(
        tail,
        -1.83 + 1.9 * cos(a),
        1.16 + 2.26 * sin(a),
        0.11 * j,
        0.47 - 0.016 * j,
        0.86,
        0.45,
        j % 2 ? bronze : 0x703341,
      );
    }
    plume(tail, -3.78, 1.27, 1.33, 1.08, -1.54, -0.44, 0.47, gold);
    for (const d of sides) {
      patch(set, "sand", 2.6, 10, d * 10.9, 4, -4.4);
      const disc = part(
        set,
        0,
        6.9,
        -5,
        (o, { b, fall }) =>
          (o.position.x = d * (4 + (3 * b.tide) / 160) * (1 - fall)),
      );
      for (let j = 0; j < 16; j++) {
        const ray = group(disc);
        ray.rotation.z = (PI * j) / 8;
        plume(
          ray,
          0,
          0.34,
          0,
          0,
          j % 2 ? 0.62 : 0.99,
          0.11,
          0.14,
          d > 0 ? gold : pearl,
          true,
        );
      }
      ring(disc, 0.41, 0.08, pearl);
    }
  }
  if (w === 4) {
    loft(
      base,
      [
        [0, -1.99, 0, 0.11, 0.13],
        [0, -0.24, 0, 1, 0.85],
        [0, 0.51, 0, 0.7, 0.6],
        [0, 0.82, 0.47, 0.74, 0.7],
        [0, 1.44, 0.44, 0.22, 0.38],
      ],
      0x273665,
    );
    plume(base, 0, 0.69, 1.14, 0, -1.17, 0.08, 0.33, gold);
    for (const d of sides) {
      eye(base, 0.13 * d, 0.81, 1.09, d);
      for (let j = 0; j < 5; j++) {
        plume(
          base,
          d * 0.34,
          0.91,
          0.61 - 0.1 * j,
          d * (0.6 + 0.23 * j),
          1.62 - 0.25 * j,
          -d * 0.28,
          0.21,
          j % 2 ? gold : 0x923c55,
        );
        plume(
          base,
          d * 0.54,
          -0.22 * j,
          0.82,
          -d * 0.38,
          -0.81,
          0.15 * d,
          0.26,
          j % 2 ? 0xd24f38 : gold,
        );
      }
      const wing = part(
        rig,
        d * 0.66,
        0.15,
        0,
        (o, { t, hit, wind, fall }) =>
          (o.rotation.z =
            d * (0.35 * sin(4 * t) + 0.59 * wind - 0.66 * hit - fall * 0.96)),
      );
      for (let j = 0; j < 13; j++) {
        const a = j / 12,
          x = d * (0.08 + j * 0.18),
          y = sin(a * PI) * 0.52;
        const dx = d * (1.08 + a * 2.54),
          dy = -2.55 + 4.64 * a;
        plume(
          wing,
          x,
          y,
          0,
          dx,
          dy,
          0.65 * d,
          0.46,
          [0x633a79, 0x285281, 0x3c84a8][j % 3],
        );
        seam(
          wing,
          [
            [x, y, 0.32],
            [x + dx * 0.53 + 0.62 * d, y + dy * 0.54, 0.41],
            [x + dx, y + dy, 0.07],
          ],
          j % 3 ? gold : ice,
          0.032,
        );
        plume(
          wing,
          x,
          y,
          0.27,
          dx * 0.74,
          dy * 0.62,
          0.31 * d,
          0.33,
          j % 2 ? bronze : gold,
        );
      }
      arc(
        wing,
        [
          [0, 0, 0.44],
          [d * 1.5, 0.7, 0.55],
          [d * 3.3, 1.11, 0.39],
          [d * 5.78, 2.09, 0.05],
        ],
        0x804256,
        0.14,
      );
      for (let j = 0; j < 3; j++) {
        const strand = part(rig, d * 0.19, -1, -0.3, (o, { t, b, fall }) => {
          o.rotation.z =
            d * (j * 0.35 + 0.17 + 0.26 * sin(t * 3 + j) + 0.5 * fall);
          o.scale.y = b.trial.lit & (1 << (j + (d > 0 ? 3 : 0))) ? 0.64 : 1;
        });
        plume(
          strand,
          0,
          0,
          0,
          d * 0.4,
          -3.72,
          0.35 * d,
          0.21,
          j % 2 ? 0x6cecfb : 0xf78759,
        );
        seam(
          strand,
          [
            [0, 0, 0.12],
            [0.33 * d, -1.82, 0.3],
            [0.41 * d, -3.6, 0.06],
          ],
          pearl,
        );
      }
    }
    for (const d of sides) patch(set, "cloud", 12, 4, d * 7, 1, -5);
  }
  if (w === 5) {
    // A split bronze bell, each of the six lips opens into a window onto a different shore.
    // Doors on the inside of the last landing. The two leaves follow the shared film clock.
    for (const d of sides) {
      const door = part(set, d * 1.74, 0, -1.22, (o, { dir }) => {
        o.visible = dir?.cut === "return5" && dir.index >= 2;
        const u = o.visible ? ease((dir.index - 2 + dir.u) * 3) : 0;
        o.scale.y = u;
        o.rotation.y =
          d * 1.45 * (dir?.index >= 4 ? ease(dir.elapsed / 68) : 0);
        o.position.x = (dir?.x || 0) + d * 1.74;
      });
      for (let j = 0; j < 7; j++) {
        const x = -d * (j + 0.5) * 0.25,
          h = 2.48 + Math.sqrt(3.02 - (x + d * 1.73) ** 2);
        loft(
          door,
          [
            [x, -0.12, 0, 0.13, 0.1],
            [x, h * 0.4, 0, 0.14, 0.13],
            [x, h, 0, 0.13, 0.1],
          ],
          j % 2 ? 0x442642 : 0x643044,
        );
        if (j % 2)
          seam(
            door,
            [
              [x, 0.1, 0.13],
              [x, 0.72, 0.15],
              [x, h - 0.1, 0.14],
            ],
            bronze,
            0.017,
          );
      }
      for (const y of [0.4, 2.4]) {
        arc(
          door,
          [
            [0, y, 0.22],
            [-d * 0.92, y, 0.19],
            [-d * 1.45, y + 0.24, 0.16],
          ],
          gold,
          0.061,
        );
        plume(
          door,
          -d * 1.41,
          y + 0.18,
          0.31,
          -d * 0.24,
          0.33,
          d * 0.11,
          0.11,
          ice,
          true,
        );
      }
      ring(door, 0.18, 0.042, gold, -1.38 * d, 1.25, 0.29);
    }
    const glazes = [0x83fbab, fire, ice, gold, pearl, violet];
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3;
      const leaf = part(rig, 0, 0, 0, (o, { t, b, wind, fall, kick }) => {
        const open = b.trial.prints.includes(j),
          r = 0.36 + (open ? 0.66 : 0) + 0.21 * wind + 4.6 * fall + kick;
        const angle = a + 0.14 * sin(t * 0.72) + fall * PI;
        o.rotation.z = angle + (open ? 0.37 : 0) + fall;
        o.position.set(-sin(angle) * r, cos(angle) * r, 0);
      });
      loft(
        leaf,
        [
          [0, 0.24, 0, 0.12, 0.17],
          [0, 0.82, 0, 0.64, 0.4],
          [0, 1.35, 0, 0.71, 0.51],
          [0, 1.91, 0, 0.59, 0.45],
          [0, 2.34, 0, 1, 0.55],
          [0, 2.47, 0, 1.14, 0.56],
        ],
        j % 2 ? 0x67355d : 0x433668,
      );
      for (const d of sides) {
        arc(
          leaf,
          [
            [0, 0.3, 0.2],
            [0.49 * d, 1, 0.45],
            [0.41 * d, 1.94, 0.48],
            [d * 1.07, 2.49, 0.52],
          ],
          bronze,
          0.092,
        );
        seam(
          leaf,
          [
            [0, 0.47, 0.24],
            [0.34 * d, 1.04, 0.53],
            [0.26 * d, 1.93, 0.53],
            [d * 0.94, 2.38, 0.59],
          ],
          gold,
          0.032,
        );
        plume(leaf, d * 0.52, 2.1, 0.11, d * 0.54, 1.08, -d * 0.19, 0.21, gold);
      }
      plume(leaf, 0, 0.84, 0.59, 0, 1.18, 0.09, 0.29, glazes[j], true);
      ring(leaf, 0.14, 0.036, pearl, 0, 2.28, 0.65);
      const ferry = part(set, 0, 0, -3.2, (o, { fall, t }) => {
        o.visible = fall > 0;
        o.scale.setScalar(fall);
        o.position.x = (j - 2.5) * 3.9 * fall;
        o.position.y = 1 + Math.abs(j - 2.5) * 0.89 + 0.24 * sin(t * 2 + j);
      });
      loft(
        ferry,
        [
          [-1.6, 0.24, 0, 0.03, 0.04],
          [-1, 0, 0, 0.34, 0.34],
          [0, -0.09, 0, 0.4, 0.44],
          [1, 0, 0, 0.34, 0.34],
          [1.63, 0.43, 0, 0.03, 0.04],
        ],
        0x542649,
      );
      seam(
        ferry,
        [
          [-1.56, 0.21, 0.1],
          [0, 0.13, 0.41],
          [1.61, 0.42, 0.12],
        ],
        glazes[j],
      );
      for (const d of sides) {
        const x = d * 0.38;
        loft(
          ferry,
          [
            [x, 0.04, 0, 0.29, 0.14],
            [x, 0.55, 0, 0.16, 0.19],
            [x, 0.74, 0, 0.22, 0.21],
            [x, 0.9, 0, 0.09, 0.12],
          ],
          glazes[j],
        );
        stone(ferry, x, 0.83, 0, 0.15, 0.31, 0.13, 0xce8359);
        plume(ferry, x - d * 0.21, 0.97, 0, d * 0.45, 0.16, -0.12, 0.21, ink);
        arc(
          ferry,
          [
            [x, 0.74, 0.09],
            [x + d * 0.24, 0.52, 0.13],
            [x + d * 0.36, 0.9, 0.11],
          ],
          glazes[j],
          0.062,
        );
        seam(
          ferry,
          [
            [x - 0.17, 0.74, 0.17],
            [x, 0.66, 0.2],
            [x + 0.17, 0.74, 0.17],
          ],
          pearl,
          0.023,
        );
      }
    }
    for (let j = 0; j < 12; j++) {
      const ray = group(base, 0, 0, 0.72);
      ray.rotation.z = (j * PI) / 6;
      plume(
        ray,
        0,
        0.04,
        0,
        0,
        j % 2 ? 0.72 : 1.21,
        0.19,
        0.21,
        j % 2 ? ice : fire,
        true,
      );
    }
    patch(rig, "halo", 5, 5, 0, 0, 1.35);
  }
  // Only the rigid pieces enter the geometry batch. Shader cards stay independent.
  bake(base);
  bake(land);
  for (const [o] of parts) bake(o);
  const walls = sides.map((d) => {
    const wall = group(set);
    if (w === 2 || w === 3) {
      for (let j = 0; j < 6; j++) {
        const x = d * (0.25 + 0.21 * j);
        if (w === 2)
          plume(
            wall,
            x,
            -0.6,
            0,
            d * 0.31,
            3.5 + sin(j * 2),
            -0.18,
            0.45,
            j % 2 ? 0x669aca : ice,
          );
        else {
          stone(
            wall,
            x,
            -0.42,
            -0.9,
            0.38,
            4 + sin(j * 2),
            0.58,
            j % 2 ? 0x824149 : bronze,
          );
          seam(
            wall,
            [
              [x, 0, -0.26],
              [x, 2, -0.26],
              [x + 0.04 * d, 3.2, -0.26],
            ],
            gold,
          );
        }
      }
      bake(wall);
    }
    return wall;
  });
  const wind = sides.map((d) =>
    patch(set, "wind", 3, 9, d * (w === 5 ? 5.5 : 4.3), 3.2, -0.48),
  );
  const cold = sides.map(() => patch(set, "frost", 1.92, 2.49, 0, 0, 0.63));
  const mirror = w === 2 ? group(set) : null;
  if (mirror) {
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 6;
      for (const d of sides)
        plume(
          mirror,
          x + d * 0.71,
          0,
          -0.7,
          -d * 0.41,
          2.45,
          0.27 * d,
          0.23,
          j % 2 ? ice : 0x718fdd,
        );
      seam(
        mirror,
        [
          [x - 0.74, 0, -0.6],
          [x, 2.48, -0.61],
          [x + 0.74, 0, -0.6],
        ],
        ice,
        0.027,
      );
    }
    bake(mirror);
  }
  const shield = patch(set, "prism", 10, 2.36, 0, 1, -0.53);
  const symbols = Array.from({ length: 4 }, () => {
    const root = group(set);
    const skins = [fire, 0x25eeff, 0x776389].map((c) => {
      const g = group(root);
      const circle = ring(g, 0.57, 0.066, c),
        kite = group(g),
        extra = ring(g, 0.74, 0.034, c);
      for (const z of [0, 0.108])
        seam(
          kite,
          [
            [0, 0.71, z],
            [0.6, 0, z],
            [0, -0.71, z],
            [-0.6, 0, z],
            [0, 0.71, z],
          ],
          z ? c : ink,
          z ? 0.063 : 0.097,
        );
      const outline = ring(g, 0.57, 0.102, ink, 0, 0, -0.11);
      const spark = stone(g, 0, -0.21, 0, 0.14, 0.42, 0.13, c, 1, true);
      return { g, circle, kite, spark, extra, outline };
    });
    return { root, skins };
  });
  const dangers = Array.from({ length: 3 }, () => {
    const zone = group(set),
      rim = ring(zone, 1, 0.058, 0xff3653, 0, 0.05, 0);
    rim.rotation.x = PI / 2;
    const indicator = group(zone);
    for (const d of sides)
      seam(
        indicator,
        [
          [d, 0, 0.31],
          [d * 0.88, 0.46, 0.3],
          [d * 0.71, 0.64, 0.3],
        ],
        0xff734b,
        0.047,
      );
    // Baked once per slot. Branches, teeth and vanes distinguish the tells
    // even when sound, particles and idle animation are disabled.
    for (const d of sides) {
      const profile = [
        null,
        [
          [0, 0],
          [0.65, 0.08],
          [0.65, 0.32],
          [1, 0.32],
        ],
        [
          [0, 0],
          [0.27, 0.24],
          [0.45, 0.09],
          [1, 0.38],
        ],
        [
          [0, 0.47],
          [0.85, 0],
          [0.85, 0.88],
          [0, 0.47],
        ],
        [
          [0, 0],
          [0.52, 0.52],
          [0.38, 0.45],
          [1, 0.92],
        ],
        [
          [0, 0.1],
          [0.36, 0.46],
          [0.73, 0.1],
          [1, 0.46],
        ],
      ][w];
      seam(
        indicator,
        profile.map(([x, y]) => [x * d, y, 0.44]),
        pearl,
        0.035,
      );
    }
    bake(indicator);
    const surge = patch(
      zone,
      ["", "jet", "frost", "sand", "flash", "surge"][w],
      2,
      1,
      0,
      0.5,
      0.15,
    );
    const blade = group(zone);
    if (w === 4 || w === 5)
      for (let j = 0; j < 3; j++)
        seam(
          blade,
          [
            [0, 0, 0],
            [0.4 - j * 0.26, 1.04, 0],
            [-0.25, 1.41, 0],
            [0.46 - j * 0.2, 2.5, 0],
            [0, 5, 0],
          ],
          j ? ice : pearl,
          0.046,
        );
    else
      for (let j = -2; j < 3; j++)
        plume(
          blade,
          j * 0.29,
          0,
          0,
          j * 0.14,
          1.25 + 0.32 * cos(j * 3),
          0.11,
          0.22,
          accent,
          true,
        );
    bake(blade);
    return { zone, indicator, blade, surge };
  });
  // Harness glow connects the activated socket to the exposed shell.
  const cord = group(set);
  const fiber = seam(
    cord,
    [
      [0, 0, 0],
      [0.34, -0.18, 0.02],
      [0.5, -0.21, 0.03],
      [0.66, -0.18, 0.02],
      [1, 0, 0],
    ],
    pearl,
    0.029,
  );
  const ember = group(cord);
  for (let j = 0; j < 6; j++) {
    const ray = group(ember);
    ray.rotation.z = (PI * j) / 3;
    plume(ray, 0, 0, 0, 0, 0.57, 0.1, 0.1, j % 2 ? fire : ice, true);
  }
  bake(ember);
  const links = sides.map((d, i) => {
    const g = group(set);
    seam(
      g,
      [
        [0, 0, 0],
        [0.33, 0.11 * d, 0],
        [0.65, 0.08 * d, 0],
        [1, 0, 0],
      ],
      i ? ice : fire,
      0.027,
    );
    return g;
  });
  const marks = Array.from({ length: 6 }, (_, j) => {
    const m = group(
      set,
      (j - 2.5) * 1.05,
      7.45 - 0.075 * (j - 2.5) ** 2,
      -1.94,
    );
    plume(m, 0, -0.34, 0, 0, 0.74, 0.08, 0.21, j % 2 ? ice : gold, true);
    ring(m, 0.41, 0.03, pearl);
    for (let n = 0; n <= j; n++) {
      const a = (2 * PI * n) / (j + 1);
      seam(
        m,
        [
          [0.36 * cos(a), 0.36 * sin(a), 0],
          [0.53 * cos(a), 0.53 * sin(a), 0],
        ],
        pearl,
        0.035,
      );
    }
    return bake(m);
  });
  const wake = group(set);
  for (const d of sides)
    for (let j = 0; j < 3; j++) {
      const x = d * (0.68 + j * 0.68);
      seam(
        wake,
        [
          [x, 0.09, 0.43],
          [x + d * 0.27, 0.33, 0.43],
          [x, 0.62, 0.43],
        ],
        0xff5347,
        0.054,
      );
    }
  bake(wake);
  const heart = patch(rig, "flash", 3.7, 3.7, 0, 0, 1.94);
  const dawn = patch(set, "shaft", 19, 15, 0, 4, -4.1);
  const sparks = Array.from({ length: 12 }, (_, j) =>
    patch(set, j % 2 ? "drop" : "fire", 0.54, 0.78, 0, 0, -0.6),
  );
  return (s, time, dir) => {
    const b = s.b,
      film = !!dir?.cut,
      motion = document.body.dataset.motion !== "0",
      t = motion ? time : 0;
    const fall = b.dead ? ease((b.age + (film ? s.story.age : 0)) / 126) : 0;
    const windUp = b.warn ? ease(b.time / b.delay) : 0,
      hit = b.attack ? 1 : b.mode === "recover" ? 1 - ease(b.time / 32) : 0;
    const kick = b.dead ? 1 - fall : b.stun / 42;
    rig.position.set(
      [0, 0, 1.26 * sin(t * 0.73), 0.6 * sin(t), 2.2 * sin(t * 1.28), 0][w],
      (w === 4 ? 4.38 : 3.86) +
        0.24 * sin(t * 1.82) +
        0.37 * kick +
        (w === 4 ? -1.86 * hit : 0) +
        [0, -6, 6, -6, 7, 0.6][w] * fall,
      -2.8 - 1.35 * kick,
    );
    rig.rotation.z =
      (w === 2
        ? 0.12 * sin(t)
        : w === 4
          ? 0.17 * cos(t * 1.28)
          : w === 5
            ? 0.1 * sin(t)
            : 0) +
      0.13 * kick +
      fall * (w === 2 ? 0.32 : w === 3 ? -0.7 : 0.04);
    rig.rotation.y = 0.16 * sin(t * 0.86) + 0.35 * kick;
    rig.scale.setScalar(
      film && !b.dead ? 0.65 + 0.35 * ease(s.story.age / 75) : 1,
    );
    for (const [o, fn] of parts)
      fn(o, {
        b,
        t,
        dir,
        wind: windUp,
        hit: b.action === "wave" ? 0 : hit,
        kick,
        fall,
      });
    wake.visible = !!b.warn && b.action === "wave";
    wake.scale.x = 1 + windUp * 1.4;
    const exposed =
      b.step || b.trial.stamp || b.bonded || b.timers.some(Boolean);
    heart.visible = !b.dead && (!!kick || !!b.warn || !!exposed);
    heart.scale.setScalar(0.53 + kick + windUp * 0.36 + (exposed ? 0.35 : 0));
    dawn.visible = !!fall;
    dawn.scale.setScalar(fall);
    sparks.forEach((o, j) => {
      o.visible = !!fall || !!kick;
      if (o.visible) {
        const a = (j * PI) / 6 + t * 0.56;
        o.position.set(
          (4 * kick + 8 * fall) * cos(a),
          3.5 + sin(a) * (kick * 3 + fall * 4),
          -0.6,
        );
      }
    });
    for (let i = 0; i < 2; i++) {
      const d = sides[i],
        p = s.p[i];
      walls[i].visible =
        !b.dead &&
        (w === 3 || (w === 2 && !b.phase && !b.relay && !b.timers[0]));
      walls[i].position.x = d * (w === 2 ? 5.25 : 10 - (5 * b.tide) / 160);
      wind[i].visible = Crossings.wind(s, wind[i].position.x) && !film;
      cold[i].visible = !!b.chill[i] && !film;
      cold[i].position.set(p.x, p.y + 0.78, 0.63);
    }
    if (mirror) mirror.visible = b.phase === 2;
    shield.visible = w === 2 && !!b.shield && !b.relay && !b.dead;
    const goals = Crossings.targets(s);
    symbols.forEach(({ root, skins }, i) => {
      const o = goals[i];
      root.visible = !!o && !film && b.mode !== "shift";
      if (!root.visible) return;
      root.position.set(o.x, o.y, 0.83);
      root.scale.setScalar(1 + 0.067 * sin(t * 5 + i));
      skins.forEach(({ g, kite, circle, spark, extra, outline }, j) => {
        g.visible = j === o.i;
        outline.visible = circle.visible = o.kind !== "shot";
        kite.visible = !circle.visible;
        const memory = w === 2 && b.phase === 2 && !b.timers[0] && s.mode > 0;
        spark.visible = o.lit && (!memory || (s.mode === 1 && b.age > 420));
        extra.visible = o.kind === "carry" || o.kind === "bait";
      });
    });
    cord.visible = !!b.thread && !film;
    if (cord.visible) {
      const [left, right] = goals;
      cord.position.set(left.x, left.y, 0.44);
      fiber.scale.x = right.x - left.x;
      fiber.scale.y = b.bonded ? 1 : 2.6;
      ember.position.set(fiber.scale.x * 0.5, -0.21 * fiber.scale.y, 0);
      ember.rotation.z = t * (b.bonded ? 3 : 0.54);
    }
    links.forEach((o, i) => {
      const node = goals.find((n) => n.i === i && n.lit);
      o.visible = !!node && !film && !!b.timers[i];
      if (o.visible) {
        const x = rig.position.x - node.x,
          y = rig.position.y - node.y;
        o.position.set(node.x, node.y, -0.72);
        o.rotation.z = Math.atan2(y, x);
        o.scale.x = Math.hypot(x, y);
      }
    });
    marks.forEach((m, j) => {
      m.visible =
        !film &&
        !b.dead &&
        (w === 4
          ? !!(b.trial.lit & (1 << j))
          : w === 5
            ? j < b.trial.prints.length
            : false);
      m.rotation.y = 0.46 * sin(t * 2 + j);
    });
    const zones = [
      ...TempleGuardians.zones(b, Crossings.book),
      ...Crossings.flanks(b),
    ];
    dangers.forEach(({ zone, indicator, blade, surge }, i) => {
      const z = zones[i];
      zone.visible = !!z && !film;
      if (!zone.visible) return;
      zone.position.set(z.x, z.y - 0.15, 0.18);
      zone.scale.set(z.r, z.h + 0.15, 1);
      blade.visible = !!b.attack || (b.warn && w === 2 && b.action === "shard");
      surge.visible = !!b.attack;
      blade.position.y = b.warn ? 4.35 - 3.12 * windUp : 0;
      indicator.visible = !!b.warn;
      indicator.scale.y = 0.52 + windUp * 0.72;
      indicator.scale.x = 1;
      blade.scale.y = b.action === "wave" ? 0.61 : 1;
    });
  };
}
