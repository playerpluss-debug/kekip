import { games } from './festival-index.mjs';
const { sin, cos, PI, abs, max, min } = Math;
const ink = 0x211d39,
  cream = 0xfff3dc,
  gold = 0xffc044,
  red = 0xff405d,
  blue = 0x34afff,
  mint = 0x50ffbe,
  iron = 0x8894b6,
  wood = 0xad5939;
export const food = [red, 0x91df48, 0xffce39, 0xa368fb];
const palettes = {
  convoy: [0xff9977, 0x403749, 0x695467],
  fuse: [0x2b1445, 0x403063, 0x473975],
  market: [0x71b8cc, 0x789ca6, 0x90b5bc],
  rubble: [0x982937, 0x983347, 0xfa6234],
  coop: [0x99dcec, 0x71a849, 0x7eb64e],
  highway: [0x596697, 0x383858, 0x413f60],
  polarity: [0x0a204a, 0x1c3559, 0x284363],
  stalls: [0xe590cd, 0xa065a0, 0xb474a8],
  jets: [0x83c9ff, 0x626495, 0x855880],
  vault: [0x181e3b, 0x344059, 0x3c4d68],
  swap: [0x523091, 0x434687, 0x4d5291],
  den: [0x100f27, 0x30304b, 0x393558],
};
export function studio(T, k) {
  const scene = new T.Scene(),
    [sky, floor, tile] = palettes[k],
    accent = games[k].at(-2);
  scene.background = new T.Color(sky);
  scene.fog = new T.Fog(sky, 38, 82);
  scene.add(new T.HemisphereLight(0xfff6ee, 0xbba4ff, k === 'den' ? 1.16 : 1.82));
  const sun = new T.DirectionalLight(0xffecd3, 2.05);
  sun.position.set(-8, 16, 6);
  scene.add(sun);
  const lamp = new T.PointLight(accent, 90, 20);
  lamp.position.set(0, 6, 0);
  scene.add(lamp);
  const mat = new T.MeshStandardMaterial({ roughness: 0.68, flatShading: true }),
    bright = new T.MeshBasicMaterial();
  const parts = {},
    dummy = new T.Object3D(),
    color = new T.Color();
  function shape(name, geo, count, material = mat) {
    const batch = new T.InstancedMesh(geo, material, count);
    scene.add(batch);
    parts[name] = batch;
    batch.frustumCulled = false;
    batch.count = 0;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return (c, x, y, z, w, h = w, b = w, rx = 0, ry = 0, rz = 0) => {
      if (batch.count >= count) return;
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz, 'YXZ');
      dummy.scale.set(w, h, b);
      dummy.updateMatrix();
      batch.setMatrixAt(batch.count, dummy.matrix);
      batch.setColorAt(batch.count++, color.set(c));
    };
  }
  const box = shape('panel', new T.BoxGeometry(), 2300),
    light = shape('strip', new T.BoxGeometry(), 950, bright),
    orb = shape('orb', new T.SphereGeometry(0.5, 12, 8), 750),
    rod = shape('rim', new T.CylinderGeometry(0.5, 0.5, 1, 16), 560),
    cone = shape('cone', new T.CylinderGeometry(0.04, 0.5, 1, 7), 300),
    ring = shape('ring', new T.TorusGeometry(0.5, 0.038, 5, 32), 240, bright),
    gem = shape('stone', new T.IcosahedronGeometry(0.56), 500),
    spark = shape('spark', new T.OctahedronGeometry(0.57), 380, bright);
  const halo = (c, x, y, z, r) => ring(c, x, y, z, r, r, r, PI / 2);
  const shadow = (x, z, r, y = 0) => rod(0x322940, x, y + 0.024, z, r, 0.026, r * 0.82);
  function tree(x, z, i) {
    rod(wood, x, 1, z, 0.42, 2);
    for (let j = 0; j < 3; j++)
      cone(
        [0x237866, 0x30a972, 0x8acf58][j],
        x,
        1.6 + j * 0.76,
        z,
        2.7 - j * 0.41,
        2.4,
        2.7 - j * 0.41,
        0,
        i,
      );
  }
  function building(x, z, h, i) {
    const c = [0x514977, 0x756ba2, 0x3d5576][i % 3];
    box(c, x, h / 2 - 10, z, 3.8, h, 3.8);
    box(ink, x, h - 10, z, 4, 0.25, 4);
    box(iron, x + 0.6, h - 9.6, z, 1, 0.65, 1);
    for (let j = 1; j < h; j += 1.55)
      for (let a of [-1, 0, 1])
        light((i + a + j) % 3 < 1 ? gold : 0x94d8ff, x + a, h - 10 - j, z + 1.92, 0.62, 0.56, 0.04);
  }
  function road(x, z, y, len, w, t) {
    box(0x393749, x, y - 0.15, z, w, 0.26, len);
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < len; j += 4)
        light(cream, x + i * 5.3 + 2.6, y, z - len / 2 + ((j + t) % len), 0.13, 0.045, 2);
  }
  function scenery(r, t, focus) {
    const { R, L } = r.meta,
      race = k === 'highway' || k === 'swap',
      z0 = race ? -L / 2 : 0;
    if (k === 'convoy') {
      road(0, 0, -3, 64, 27, t * 12);
      if (r.meta.tunnel) {
        for (let i = 0; i < 10; i++) {
          const z = ((i * 6 + t * 12) % 60) - 30;
          for (const a of [-1, 1]) {
            box(ink, 11 * a, 1, z, 1, 9, 6);
            light(0x70f4ff, 10.45 * a, 2, z, 0.14, 0.38, 5.65);
            box(iron, 10 * a, 4.6, z, 1, 4, 0.4, 0, 0, a * 0.68);
          }
          if (z < -12) box(ink, 0, 6, z, 21, 0.55, 6);
        }
      }

      for (let i = 0; i < 18; i++) {
        const z = ((i * 4 + t * 12) % 72) - 36;
        for (const s of [-1, 1]) {
          box(i % 2 ? red : cream, s * 12, -2.6, z, 0.6, 0.95, 4);
          gem(i % 2 ? 0xcc7052 : 0xa44658, s * 17, -2, z, 7, 6 + 4 * sin(i), 6);
        }
      }
      return;
    }
    if (k === 'jets' || k === 'rubble')
      for (let i = 0; i < 28; i++)
        building(1.5 * (R + 3) * sin((i * PI) / 14), 1.5 * (R + 3) * cos((i * PI) / 14), 6 + (i % 8), i);
    if (k === 'jets') {
      for (let i = 0; i < 12; i++) {
        const x = 18 * sin(i + t * 0.05),
          z = 17 * cos(i + t * 0.05);
        orb(cream, x, -5, z, 6, 2, 4);
        orb(cream, x + 1, -4, z, 3, 2.4, 3);
      }
      for (const a of [-1, 1]) {
        light(accent, a * R, 0, 0, 0.12, 0.14, R * 2);
        light(accent, 0, 0, a * R, R * 2, 0.14, 0.12);
      }
      return;
    }
    if (k === 'rubble') {
      box(0xfe4221, 0, -11, 0, 48, 0.5, 48);
      for (let i = 0; i < 80; i++)
        orb(gold, 12 * sin(i * 23), -10.76 + 0.2 * sin(i + t * 3), 12 * cos(i), 1, 0.42, 1);
      return;
    }
    if (k === 'polarity') {
      const rad = r.meta.radius || R;
      rod(ink, 0, -0.64, 0, rad * 2, 1.2);
      rod(floor, 0, -0.1, 0, rad * 2, 0.18);
      for (let i = 0; i < 4; i++) halo(i === 3 ? accent : 0x415e87, 0, 0.03, 0, rad * (i + 1) * 0.5);
      for (let i = 0; i < 32; i++) {
        const a = (i * PI) / 16;
        light(i % 2 ? blue : red, (rad - 0.6) * sin(a), 0.03, (rad - 0.6) * cos(a), 0.22, 0.06, 0.6, 0, a);
      }
      return;
    }
    const length = race ? L + 8 : R * 2 + 1;
    box(ink, 0, -0.58, z0, R * 2 + 1, 1, length);
    const cols = 10,
      rows = Math.ceil(length / 2.6),
      w = (2 * R) / cols,
      b = length / rows;
    for (let j = 0; j < rows; j++) {
      const z = z0 + (j - (rows - 1) * 0.5) * b;
      if (abs(z - focus) > 26) continue;
      for (let i = 0; i < cols; i++)
        box((i + j) % 2 ? tile : floor, (i - 4.5) * w, -0.077, z, w - 0.024, 0.15, b - 0.024);
    }
    if (race) {
      for (let j = 0; j <= L; j += k === 'swap' ? 18 : 9) {
        if (abs(-j - focus) > 28) continue;
        box(
          k === 'swap' ? 0x6e429e : 0x638479,
          0,
          0.02,
          -j - (k === 'swap' && j ? 2 : 0),
          R * 2,
          0.045,
          2.15,
        );
        for (let i = -3; i <= 3; i++)
          for (const a of [-1, 1]) light(mint, i * 2 + a * 0.21, 0.06, -j, 0.16, 0.035, 0.72, 0, a * 0.74);
      }
      for (let i = 0; i < 20; i++)
        for (let j = 0; j < 2; j++)
          box((i + j) % 2 ? cream : ink, ((i - 9.5) * R) / 10, 0.1, -L + j * 0.7, R / 10, 0.12, 0.7);
      if (k === 'highway')
        for (let j = 1; j < 18; j += 3)
          for (let x = -R; x < R; x += 3) light(cream, x, 0.035, -3 * j - 1.5, 1.4, 0.04, 0.09);
    }
    for (let s of [-1, 1]) {
      light(accent, s * R, 0.04, z0, 0.14, 0.12, length);
      if (!race) light(accent, 0, 0.05, s * R, 2 * R, 0.11, 0.14);
      for (let i = 0; i < length; i += 3) {
        const z = z0 - length / 2 + i;
        if (abs(z - focus) > 30) continue;
        const x = s * (R + 1);
        if (k === 'coop') {
          tree(x + s, z, i);
          for (const y of [0.4, 0.93]) box(wood, x, y, z, 0.2, 0.18, 3);
          box(cream, x, 0.65, z, 0.28, 1.4, 0.3);
        } else if (k === 'den') {
          gem(i % 2 ? 0x543765 : 0x473858, x, 1, z, 3, 4 + sin(i) * 2, 4);
          cone(i % 2 ? mint : 0x9670ff, x - s, 1, z, 1, 3, 1, 0.2, 0, s * 0.37);
        } else if (race) {
          if (k === 'highway') building(x + s * 3, z, 10 + (i % 10), i);
          else {
            orb(0xff96df, x, 1 + sin(i + t), z, 1.45);
            cone(cream, x, 0.18 + sin(i + t), z, 0.3, 0.6);
          }
        } else {
          box(ink, x, 1.3, z, 1, 3, 3);
          light(accent, x - s * 0.54, 2.32, z, 0.1, 0.18, 2.8);
          box(tile, x - s * 0.55, 1, z, 0.23, 1.8, 2.64);
        }
      }
    }
    if (k === 'vault') {
      // Recessed vault door, wheel and stacks of bars.
      box(ink, 0, 2.7, -R - 1, 13, 6, 0.84);
      rod(iron, 0, 2.7, -R - 0.46, 5.72, 0.51, 5.72, PI / 2);
      rod(floor, 0, 2.7, -R - 0.12, 4.77, 0.33, 4.77, PI / 2);
      ring(gold, 0, 2.7, -R + 0.17, 2.8, 2.8, 2.8);
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        rod(ink, 2.54 * sin(a), 2.7 + 2.54 * cos(a), -R - 0.08, 0.23, 0.41, 0.23, PI / 2);
        if (i % 2) box(gold, 0, 2.7, -R + 0.23, 0.16, 2.6, 0.13, 0, 0, a + t * 0.1);
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 15; i++)
          box(gold, s * (4.3 + (i % 3)), 0.21 + 0.4 * Math.floor(i / 3), -R - 0.32, 0.9, 0.36, 0.62);
      rod(iron, 0, 0.1, 0, 6, 0.18);
      halo(gold, 0, 0.22, 0, 5.4);
      for (let i = 0; i < 8; i++)
        box(ink, 2 * sin(i * 0.785), 0.21, 2 * cos(i * 0.785), 0.34, 0.11, 1, 0, i * 0.785);
    }
    if (k === 'stalls' || k === 'market') {
      box(ink, 0, 2, -R - 1, R * 2, 4, 0.8);
      for (let i = -8; i <= 8; i++) box(i % 2 ? accent : cream, i, 3, -R - 0.32, 1, 0.6, 1.6, 0.27);
    }
    if (k === 'market') {
      for (const s of [-1, 1]) {
        for (let j = -3; j <= 3; j++) {
          const z = 2.65 * j;
          box(cream, s * (R + 0.74), 1.06, z, 1.3, 2.1, 2.53);
          for (let i = -2; i <= 2; i++)
            for (const y of [0.72, 1.6])
              rod(food[(i + j + 8) % 4], s * (R - 0.03), y, z + i * 0.45, 0.35, 0.55);
          light(0xf2ffef, s * (R - 0.03), 2.14, z, 0.2, 0.12, 2.49);
        }
        for (let j = 0; j < 3; j++) {
          const x = s * (3.4 + 2 * j);
          box(0x35555c, x, 0.4, R + 0.62, 1.83, 0.91, 1.5);
          box(cream, x, 0.98, R + 0.62, 1.88, 0.12, 1.54);
          box(ink, x, 1.44, R + 0.62, 1.06, 0.87, 0.26);
          light(mint, x, 1.44, R + 0.76, 0.86, 0.62, 0.04);
        }
      }
    }
    if (k === 'coop') {
      for (let i = 0; i < 24; i++) {
        const x = R * sin((i * PI) / 12),
          z = R * cos((i * PI) / 12);
        for (let j = 0; j < 3; j++)
          cone(0x478939, x + 0.12 * j, 0.27, z, 0.24, 0.63, 0.22, 0, i, j * 0.4 - 0.5);
      }
      for (let i = -3; i <= 3; i++) {
        tree(i * 3, -R - 4, i);
        for (const s of [-1, 1]) box(wood, i * 3, 0.45, -R - s * 0.23, 3, 0.25, 0.18);
      }
      box(0xb74036, 0, 1.82, -R - 3, 6.1, 4, 3);
      for (let i = -4; i <= 4; i++) box(0xffac70, i * 0.68, 1.82, -R - 1.48, 0.08, 3.9, 0.08);
      for (const s of [-1, 1]) box(0x4e4056, s * 1.62, 4.63, -R - 3, 4, 0.46, 4, 0, 0, -s * 0.57);
      box(ink, 0, 1.2, -R - 1.36, 2.5, 2.4, 0.17);
      for (const s of [-1, 1]) box(cream, 0, 1.2, -R - 1.24, 0.21, 3.4, 0.15, 0, 0, s * 0.77);
    }
    if (k === 'den') {
      for (let i = 0; i < 23; i++) {
        const x = (R + 1) * sin((i * PI) / 11.5),
          z = (R + 1) * cos((i * PI) / 11.5);
        if (z > R - 1 && abs(x) < 4) continue;
        gem(0x443563, x, 1, z, 4, 3.1 + sin(i), 4.4);
        for (let j = -1; j <= 1; j++)
          cone(
            j ? 0x9249d3 : 0x4cd3ce,
            x + j * 0.48,
            1.56,
            z,
            0.75,
            3.4 + cos(j + i),
            0.81,
            0.33,
            0,
            0.46 * j,
          );
      }
    }
    if (k === 'fuse' || k === 'polarity')
      for (let j = 0; j < 60; j++) {
        const a = (j * PI) / 30;
        spark(
          j % 2 ? accent : cream,
          (R + 2 + (j % 5)) * sin(a),
          sin(j + t) * 2 - 1,
          (R + 2 + (j % 5)) * cos(a),
          0.15,
        );
      }
    if (k === 'coop' || k === 'den')
      for (let i = 0; i < 55; i++) {
        const x = R * sin(i * 13),
          z = R * cos(i * 7);
        if (k === 'coop') gem(i % 2 ? cream : gold, x, 0.09, z, 0.23);
        else spark(accent, x, 1.2 + sin(i + t), z, 0.087);
      }
  }
  function vehicle(x, y, z, c, len, model, dir) {
    const truck = model === 1,
      bus = model === 2;
    box(c, x, y + 0.52, z, len, 0.71, 1.56);
    box(
      truck ? iron : c,
      x + (truck ? dir * (len / 2 - 0.73) : 0),
      y + 1,
      z,
      truck ? 1.38 : len * 0.75,
      0.72,
      1.48,
    );
    box(ink, x + (truck ? dir * (len / 2 - 0.73) : 0), y + 1.08, z, truck ? 1.43 : len * 0.76, 0.38, 1.52);
    if (bus) for (let i = -2; i <= 2; i++) box(c, x + i * 0.85, y + 1, z, 0.12, 0.63, 1.57);
    for (const a of [-1, 1]) {
      light(cream, x + dir * len * 0.5, y + 0.56, z + a * 0.5, 0.11, 0.28, 0.31);
      for (const b of [-1, 1]) {
        rod(ink, x + a * len * 0.31, y + 0.32, z + b * 0.76, 0.69, 0.23, 0.69, PI / 2);
        rod(iron, x + a * len * 0.31, y + 0.32, z + b * 0.89, 0.37, 0.06, 0.37, PI / 2);
      }
    }
  }
  function hen(x, y, z, v, t, f = 1) {
    const c = v === 3 ? gold : v < 0 ? red : cream;
    orb(c, x, y + 0.48 * f, z, 0.91 * f, 0.94 * f, 1.13 * f);
    orb(c, x, y + 0.91 * f, z + 0.32 * f, 0.72 * f, 0.82 * f, 0.74 * f);
    for (const a of [-1, 1]) {
      orb(ink, x + a * 0.19 * f, y + f, z + 0.6 * f, 0.114 * f);
      orb(
        v === 1 ? 0xffd3a4 : c,
        x + a * 0.45 * f,
        y + 0.57 * f,
        z,
        0.22 * f,
        0.6 * f,
        0.72 * f,
        0.2,
        0,
        a * sin(t * 18) * 0.8,
      );
      rod(gold, x + a * 0.17 * f, y + 0.17 * f, z + 0.13 * f * a * sin(t * 14), 0.08 * f, 0.34 * f);
    }
    cone(gold, x, y + 0.86 * f, z + 0.78 * f, 0.35 * f, 0.38 * f, 0.36 * f, PI / 2);
    for (let i = -1; i <= 1; i++)
      orb(red, x, y + 1.32 * f, z + (0.3 + i * 0.14) * f, 0.18 * f, 0.4 * f, 0.19 * f);
  }
  function rocket(x, y, z, a, c, t) {
    rod(cream, x, y, z, 0.81, 2.25, 0.81, PI / 2, a);
    cone(c, x + 1.4 * sin(a), y, z + 1.4 * cos(a), 0.88, 0.85, 0.88, PI / 2, a);
    for (let s of [-1, 1])
      box(
        c,
        x - 0.71 * sin(a) + s * 0.52 * cos(a),
        y,
        z - 0.71 * cos(a) - s * 0.52 * sin(a),
        0.6,
        0.14,
        0.83,
        0,
        a,
      );
    for (let i = 0; i < 5; i++) {
      const m = 1.25 + i * 0.28;
      spark(i % 2 ? gold : red, x - m * sin(a), y + 0.07 * sin(t * 31 + i), z - m * cos(a), 0.56 - 0.09 * i);
    }
  }
  function object(o, r, t, me) {
    const { x, z, type } = o,
      y = o.y || 0,
      u = t * 4 + o.id,
      c = o.sign > 0 ? red : blue;
    if (o.at > r.t || o.open === true || o.level < me.level) return;
    switch (type) {
      case 'truck':
        box(ink, x, -1, z, 4.6, 1.8, o.b * 2);
        box(0x526989, x, -0.16, z, 4.5, 0.32, o.b * 2);
        if (o.warning)
          for (const a of [-1, 1])
            light(sin(t * 18) > 0 ? red : gold, x, 0.07, z + a * (o.b - 0.5), 4.4, 0.06, 1);
        for (let i = -o.b; i < o.b; i++) box(iron, x, 0.004, z + i, 4.3, 0.014, 0.052);
        for (let s of [-1, 1]) {
          light(gold, x + s * 2.18, 0.05, z, 0.14, 0.09, o.b * 2);
          for (let j of [-1, 1])
            rod(ink, x + s * 2, -1.87, z + j * (o.b - 1), 1.86, 0.78, 1.86, 0, 0, PI / 2);
        }
        box([red, blue, gold][o.lane], x, -0.65, z - o.b - 1.6, 4.5, 3, 3);
        box(ink, x, 0.28, z - o.b - 1.6, 4.6, 0.59, 3.06);
        break;
      case 'arch':
        for (let s of [-1, 1]) box(ink, x + s * 2.35, 0.48, z, 0.28, 2, 0.66);
        box(red, x, 0.56, z, 4.8, 0.85, 0.58);
        for (let i = -2; i <= 2; i++) box(cream, x + i, 0.55, z + 0.31, 0.4, 0.93, 0.05, 0, 0, 0.42);
        break;
      case 'crate':
        box(wood, x, 0.6, z, 1.42, 1.28, 1.35, u * 0.55);
        box(gold, x, 0.6, z, 0.25, 1.31, 1.38, u * 0.55);
        break;
      case 'wall':
      case 'shutter':
        if (k === 'den') {
          for (let i = -1; i <= 1; i++) gem(0x69567c, x + i * 1.22, 0.56, z, 1.8, 1.7 + sin(i), 1.6);
        } else {
          box(ink, x, 0.7, z, o.w * 2, 1.4, o.b * 2);
          box(type === 'wall' ? accent : red, x, 1.45, z, o.w * 2, 0.11, o.b * 2);
        }
        break;
      case 'trap':
      case 'soap':
      case 'pit':
        box(type === 'soap' ? 0x9ceaff : ink, x, 0.04, z, o.w ? 2 * o.w : 2.7, 0.06, o.b ? 2 * o.b : 2.6);
        if (type === 'soap')
          for (let i = 0; i < 5; i++)
            orb(cream, x + sin(i), 0.16, z + 0.8 * cos(i), 0.21 + 0.14 * sin(i + u));
        else if (type === 'trap') halo(red, x, 0.14, z, 2.2 + sin(u) * 0.26);
        else for (let i = -9; i <= 9; i++) cone(red, x + i, 0.15, z, 0.49, 0.48);
        break;
      case 'gate':
        ring(0xeb74ff, x, 1.4, z, 3, 3, 3, 0, t);
        halo(blue, x, 0.04, z, 2.7);
        break;
      case 'boost':
      case 'repair':
        halo(mint, x, 0.12, z, 1.8);
        for (let s of [-1, 1])
          light(
            mint,
            x + (type === 'repair' ? 0 : s * 0.23),
            0.8 + 0.13 * sin(u),
            z,
            0.26,
            1,
            0.25,
            0,
            0,
            type === 'repair' ? (s === 1 ? 0 : PI / 2) : s * 0.61,
          );
        break;
      case 'shelf':
        box(0x44678c, x, 0.74, z, 1.25, 1.54, 4.4);
        for (let j = 0; j < 3; j++) {
          box(cream, x, 0.23 + 0.6 * j, z, 1.78, 0.13, 4.44);
          for (let i = -3; i <= 3; i++)
            for (let s of [-1, 1])
              rod(food[(i + j + 3) % 4], x + s * 0.7, 0.52 + 0.6 * j, z + i * 0.61, 0.35, 0.48);
        }
        break;
      case 'food': {
        shadow(x, z, 0.8);
        const h = 0.64 + 0.18 * sin(u),
          col = food[o.item];
        if (o.item === 2) {
          rod(col, x, h, z, 0.68, 0.84);
          rod(cream, x, h + 0.45, z, 0.71, 0.095);
          rod(ink, x, h, z, 0.69, 0.21);
        } else if (o.item === 3) {
          for (let j = 0; j < 5; j++)
            orb(col, x + 0.23 * sin(j * 2), h + 0.12 * j, z + 0.23 * cos(j * 2), 0.47);
        } else {
          orb(col, x, h, z, 0.86);
          box(0x366340, x + 0.1, h + 0.48, z, 0.34, 0.2, 0.22, 0, 0, 0.49);
        }
        break;
      }
      case 'till':
        box(gold, x, 0.5, z, 3, 1, 1);
        box(ink, x, 1.27, z, 1.18, 0.7, 0.36);
        light(mint, x, 1.3, z + 0.2, 0.82, 0.32, 0.04);
        halo(gold, x, 0.07, z, 4);
        break;
      case 'debris': {
        const u = 1 - (o.expiry - r.t) / 650;
        for (let i = 0; i < 5; i++)
          gem(iron, x + sin(i * 4), 4 - o.level * 4 - 4 * u * u, z + cos(i * 4), 1.12, 0.55, 0.96, u * 6, i);
        halo(red, x, 0.09 - 4 * o.level, z, 3.22);
        break;
      }
      case 'tile':
        box(
          o.breakAt ? red : o.level === 0 ? 0xa69797 : o.level === 1 ? 0x8c7898 : 0x664f76,
          x,
          y - 0.24,
          z,
          2.94,
          0.47,
          2.94,
        );
        for (const s of [-1, 1])
          box(
            o.breakAt ? ink : iron,
            x + s * 0.76,
            y,
            z + s * 0.74,
            o.breakAt ? 1.87 : 0.17,
            0.045,
            0.17,
            0,
            -0.73,
          );
        break;
      case 'pillar':
        box(iron, x, y + 0.86, z, o.w * 2, 1.72, 1);
        for (let i = 0; i < 3; i++)
          box(i % 2 ? ink : gold, x, y + 0.33 + i * 0.51, z, 2 * o.w + 0.13, 0.25, 1.12);
        break;
      case 'hen':
        if (o.carrier == null && o.owner == null) {
          shadow(x, z, 0.74);
          hen(x, 0.14 * abs(sin(u * 2)), z, o.value, u);
        }
        break;
      case 'rooster':
        hen(x, 0.14 * abs(sin(u)), z, -1, t, 2.45);
        halo(red, x, 0.05, z, 3);
        break;
      case 'egg':
        orb(cream, x, 1, z, 0.35, 0.51, 0.38, u);
        break;
      case 'nest': {
        const mine = o.slot === me.slot;
        box(wood, x, 0.53, z, 2.45, 1.12, 1.7);
        cone(mine ? gold : red, x, 1.48, z, 3.3, 1.2, 3.1);
        box(o.open > r.t ? red : ink, x, 0.44, z + 0.87, 0.82, 0.95, 0.04);
        halo(mine ? gold : cream, x, 0.08, z, 3.85);
        for (let i = 0; i < min(4, r.players.find((p) => p.slot === o.slot).score); i++)
          hen(x - 1 + i * 0.62, 0, z + 1.12, 1, u, 0.58);
        break;
      }
      case 'car':
        vehicle(
          x,
          0,
          z,
          [0xce4261, 0x578cc6, 0xffa836, cream, ink][o.model],
          o.w * 2,
          o.model,
          Math.sign(o.v),
        );
        if (o.model >= 3) light(sin(t * 15) > 0 ? red : blue, x, 1.53, z, 0.54, 0.27, 1);
        break;
      case 'light':
        rod(ink, x, 1, z, 0.22, 2);
        orb(r.meta.until > r.t ? red : mint, x, 2, z, 0.89);
        halo(gold, x, 0.12, z, 2);
        break;
      case 'magnet':
      case 'iron':
        rod(c, x, 0.62, z, 1.36, 1.14);
        rod(iron, x, 1.24, z, 1.41, 0.12);
        light(ink, x, 1.32, z, 0.94, 0.06, 0.18);
        if (o.sign > 0) light(ink, x, 1.32, z, 0.19, 0.07, 0.89);
        if (o.active) for (let i = 0; i < 3; i++) halo(c, x, 0.25, z, 2 + ((t * 5 + i * 2) % 7));
        break;
      case 'door': {
        const col = o.closed ? gold : r.t < r.meta.alarm ? iron : mint;
        box(ink, x, 1, z - 0.87, 2.55, 2.35, 0.2);
        for (let s of [-1, 1]) box(0xc7a8ed, x + s * 1.22, 1, z, 0.14, 2.37, 1.9);
        box(col, x, 2.3, z, 2.56, 0.15, 2);
        orb(cream, x, 0.44, z, 1.12, 0.9, 1.43);
        const f = o.closed ? 1 : o.slot != null ? 1 - (o.close - r.t) / 1350 : 0.07;
        box(col, x - 1.15 + 1.15 * f, 1, z + 0.93, 2.3 * f, 2, 0.12);
        if (o.fake)
          for (let s of [-1, 1]) box(ink, x + s * 0.12, 2.4, z + s * 0.34, 0.1, 0.07, 0.92, 0, s * 0.5);
        halo(col, x, 0.06, z, 3.2);
        break;
      }
      case 'tower':
        building(x, z, 11.35, o.id);
        light(red, x, 1.91, z, 0.33, 0.41, 0.32);
        halo(red, x, 1.43, z, 3.42);
        break;
      case 'jet':
        rocket(x, 0.25, z, 0, blue, t);
        break;
      case 'van':
        vehicle(x, 0, z, gold, 4.5, 2, 1);
        halo(mint, x, 0.16, z, 4.6);
        spark(gold, x, 2.4 + sin(u) * 0.31, z, 0.94);
        break;
      case 'laser':
        light(red, x, 0.61, z, 8, 0.16, 0.22);
        for (let s of [-1, 1]) orb(red, x + s * 4, 0.62, z, 0.51);
        break;
      case 'cop':
        orb(ink, x, 0.95, z, 1.22, 1.74, 1.22);
        rod(blue, x, 1.74, z, 1.25, 0.38);
        light(red, x, 1.22, z + 0.6, 0.75, 0.17, 0.1);
        halo(red, x, 0.1, z, 2.55);
        break;
      case 'bar':
        box(0xf83975, x, 0.51, z, o.w * 2, 1.02, 0.88);
        for (let i = -4; i <= 4; i++) box(cream, x + i, 0.5, z, 0.35, 1.06, 0.92, 0, 0, 0.32);
        break;
      case 'loot':
        if (k === 'den') {
          box(wood, x, 0.41, z, 1.14, 0.71, 0.75);
          rod(gold, x, 0.75, z, 0.71, 1.16, 0.71, 0, 0, PI / 2);
          box(ink, x, 0.63, z, 0.3, 0.4, 0.81);
        } else {
          box(mint, x, 0.46, z, 0.98, 0.46, 0.62);
          box(cream, x, 0.46, z, 0.28, 0.51, 0.66);
        }
        spark(gold, x, 1.42 + sin(u) * 0.16, z, 0.31);
        break;
      case 'exit':
        ring(r.t >= 80000 ? gold : iron, x, 1.86, z, 4.4, 4.4, 4.4);
        halo(gold, x, 0.08, z, 4);
        break;
      case 'beast': {
        const sleep = o.mode === 'sleep',
          h = (sleep ? 1 : 2.6) + sin(t * (sleep ? 2 : 7)) * 0.17;
        orb(0x563479, x, h, z, 4.33, 3.66, 3.77);
        orb(0x371f56, x, h - 0.21, z + 1.43, 2.94, 2.1, 1.32);
        for (const s of [-1, 1]) {
          cone(cream, x + s * 1.46, h + 1.57, z, 0.88, 2, 1, 0.35, 0, -s * 0.56);
          light(
            o.mode === 'rage' ? red : gold,
            x + s * 0.58,
            h + 0.25,
            z + 2.05,
            0.68,
            sleep ? 0.07 : 0.35,
            0.12,
            0,
            0,
            s * 0.24,
          );
          orb(0x774598, x + s * 1.86, h * 0.48, z + sin(u * 2) * s, 1.65, h + 1, 2);
          for (let j = 0; j < 3; j++)
            cone(cream, x + s * (1.5 + j * 0.33), 0.42, z + 1 + sin(u * 2) * s, 0.27, 0.79, 0.32, 1.9);
          cone(cream, x + s * 0.56, h - 0.66, z + 2, 0.4, 0.75, 0.4, PI);
        }
        if (!sleep) halo(red, x, 0.11, z, 3.64);
        if (o.target && o.until > r.t) halo(gold, o.target.x, 0.1, o.target.z, 1.8 + sin(u));
        break;
      }
    }
  }
  function actor(p, r, t, me, own) {
    const { x, z, h } = p,
      y = p.alt,
      base = -(p.level || 0) * 4,
      c = p.sign > 0 ? red : blue,
      dx = sin(h),
      dz = cos(h);
    shadow(x, z, 1.1, base);
    if (me || own || p.safe > r.t) halo(me ? mint : own ? gold : cream, x, base + 0.08, z, 1.85);
    if (own) spark(gold, x, y + 2.85 + 0.14 * sin(t * 4), z, 0.42);
    if (p.bomb) {
      orb(ink, x, y + 2.54, z, 0.98);
      rod(red, x, y + 3, z, 0.28, 0.3);
      halo(red, x, 0.1, z, 2.58 + 0.22 * sin(t * 14));
      spark(gold, x, y + 3.22, z, 0.4);
    }
    if (k === 'polarity') {
      halo(c, x, 0.13, z, 2.52);
      orb(c, x, y + 2.42, z, 0.51);
      if (me)
        for (const q of r.players)
          if (!q.out && p.slot !== q.slot) {
            const l = Math.hypot(x - q.x, z - q.z),
              a = Math.atan2(q.x - x, q.z - z);
            if (l < 8)
              for (let i = 0; i < 3; i++) {
                const m = l * ((t * (p.sign === q.sign ? 1 : -1) + i / 3 + 200) % 1);
                spark(c, x + m * sin(a), 0.38, z + m * cos(a), 0.19);
              }
          }
    }
    if (p.hold != null) {
      const q = r.players.find((o) => o.slot === p.hold);
      if (q)
        for (let i = 0; i < 7; i++) orb(gold, x + ((q.x - x) * i) / 7, y + 1, z + ((q.z - z) * i) / 7, 0.15);
    }
    if (p.carry) hen(x + dx * 0.84, y + 0.93, z + dz * 0.84, p.carry, t, 0.87);
    if (p.bag) {
      orb(k === 'den' ? gold : mint, x - 0.5 * dx, y + 1, z - 0.5 * dz, 0.67 + p.bag * 0.03, 1, 0.82);
    }
    if (k === 'rubble') {
      const a = p.action > r.t ? (r.t - p.action + 330) / 330 : 0;
      rod(wood, x + dx * (0.6 + a * 0.66), y + 1.2, z + dz * (0.6 + a * 0.66), 0.16, 1.8, 0.16, a * 1.81, h);
      box(
        iron,
        x + dx * (0.63 + a * 1.35),
        y + 1.92 - a * 1.37,
        z + dz * (0.63 + a * 1.35),
        1.14,
        0.75,
        0.72,
        a * 1.81,
        h,
      );
    }
    if (k === 'market') {
      const X = x + dx * 0.97,
        Z = z + dz * 0.97;
      box(iron, X, 0.51, Z, 1.17, 0.13, 1.39, 0, h);
      for (const a of [-1, 1]) {
        box(red, X + a * 0.55 * dz, 1.14, Z - a * 0.55 * dx, 0.08, 0.12, 1.4, 0, h);
        for (let i = -2; i <= 2; i++)
          box(
            cream,
            X + a * 0.55 * dz + i * 0.29 * dx,
            0.82,
            Z - a * 0.55 * dx + i * 0.29 * dz,
            0.08,
            0.62,
            0.07,
            0,
            h,
          );
        for (const b of [-1, 1])
          orb(ink, X + a * 0.49 * dz + b * 0.51 * dx, 0.29, Z - a * 0.49 * dx + b * 0.51 * dz, 0.39);
      }
      p.cart.forEach((v, i) =>
        orb(food[v], X + 0.29 * sin(i * 3), 0.83 + i * 0.1, Z + 0.32 * cos(i * 3), 0.48),
      );
    }
    if (k === 'jets') {
      if (!p.chute) rocket(x, y - 0.22, z, h, me ? gold : red, t);
      else {
        orb(accent, x, y + 3, z, 3.25, 1.23, 3);
        for (const s of [-1, 1]) box(cream, x + s * 0.68, y + 2.16, z, 0.05, 1.99, 0.05, 0, 0, -s * 0.54);
      }
    }
  }
  function draw(r, me, own, t, poses) {
    if (k === 'den') {
      const beast = r.objects.find((o) => o.type === 'beast');
      lamp.position.set(beast.x, 3, beast.z);
      lamp.color.set(beast.mode === 'sleep' ? 0x9677ff : red);
      lamp.intensity = 128 + 24 * sin(t * 3);
    }
    if (k === 'convoy') {
      sun.intensity = r.meta.tunnel ? 0.6 : 2.05;
      scene.background.set(r.meta.tunnel ? ink : sky);
    }

    for (const o of Object.values(parts)) o.count = 0;
    scenery(r, t, me.z);
    for (const o of r.objects) if (abs(o.z - me.z) < 32) object(o, r, t, me);
    for (const p of poses) if (!(p.level < me.level)) actor(p, r, t, p.slot === me.slot, p.slot === own.slot);
    for (const e of r.events) {
      const u = (r.t - e.t) / 650,
        c = ['blast', 'hit', 'roar'].includes(e.type) ? red : gold;
      halo(c, e.x, e.y + 0.13, e.z, 0.45 + u * 3);
      for (let j = 0; j < 9; j++)
        spark(
          j % 2 ? c : cream,
          e.x + 2 * u * sin(j * 2.4),
          e.y + sin(u * PI) * (1 + (j % 3)),
          e.z + 2 * u * cos(j * 2.4),
          0.32 * (1 - u),
        );
    }
    for (const o of Object.values(parts)) {
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
  }
  function dispose() {
    for (const o of Object.values(parts)) {
      o.dispose();
      o.geometry.dispose();
    }
    mat.dispose();
    bright.dispose();
  }
  return { draw, scene, dispose };
}
