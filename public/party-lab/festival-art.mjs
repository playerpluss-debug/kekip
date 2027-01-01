import { gallery, inlay } from './arcade-art.mjs?v=arc3';
import { workshop } from './festival-models.mjs?v=arc3';
import { games } from './festival-index.mjs?v=arc3';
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
  let entrance;
  function shape(name, geo, count, material = mat) {
    const batch = new T.InstancedMesh(geo, material, count);
    scene.add(batch);
    parts[name] = batch;
    batch.frustumCulled = false;
    batch.count = 0;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return (c, x, y, z, w, h = w, b = w, rx = 0, ry = 0, rz = 0) => {
      if (batch.count >= count) return;
      if (entrance) {
        const {x:cx,z:cz,face}=entrance, dx=x-cx,dz=z-cz;
        x=cx+dx*cos(face)+dz*sin(face);
        z=cz+dz*cos(face)-dx*sin(face);
        ry+=face;
      }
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
  const stock = gallery(T, scene, k),
    put = stock.place;
  let floorArt = null;
  const kit = workshop(T, k, { shape, box, light, orb, rod, cone, halo, ring, gem, spark, put }),
    { shadow } = kit;
  function tree(x, z, i) {
    if (put('tree_oak', x, 0, z, 3.6 + sin(i), i)) return;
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
    if (
      put(
        'building_' + ['a', 'b', 'c'][i % 3],
        x,
        k === 'highway' ? -0.25 : -9.5,
        z,
        k === 'highway' ? 3.5 + (i % 6) : h,
        0,
        3.95,
        3.09,
      )
    )
      return;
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
    if (['polarity', 'jets', 'stalls', 'swap'].includes(k) && !floorArt) {
      const w = k === 'stalls' ? 15.1 : k === 'swap' ? 2 * R : 2 * R - 0.45;
      floorArt = inlay(T, scene, k, w, k === 'swap' ? L + 6 : w, 0, k === 'swap' ? 0.012 : 0.035, z0);
    }
    if (k === 'swap') {
      floorArt.obj.material.map.wrapT = T.RepeatWrapping;
      floorArt.obj.material.map.repeat.y = 9;
      for (let j = 0; j < L; j += 12)
        if (abs(-j - focus) < 22)
          for (let s of [-1, 1]) {
            put('machine_generator_large', s * (R + 1.15), -0.1, -j, 2, j);
            put('monorail_train_cargo', s * (R + 3.38), 0.35, -j + sin(0.55 * t + j) * 3, 1.8, 0, 2, 4);
          }
    }
    if (k === 'jets') {
      rod(ink, 0, -0.52, 0, R * 2, 0.98);
      halo(gold, 0, 0.09, 0, 2 * R - 1.3);
      for (let i = 0; i < 16; i++) {
        const a = (i * PI) / 8,
          b = R + 0.89;
        put(
          i % 4 ? 'machine_generator_large' : 'satellite_dish_detailed',
          sin(a) * b,
          -1.46,
          cos(a) * b,
          2.18,
          a + (i % 4 ? 0 : t * 0.44),
          2.8,
          2.44,
        );
      }
      put('hangar_round_a', 0, -1, -R - 3, 4.9, 0, 11, 5);
    }
    if (k === 'rubble')
      for (let a of [-1, 1]) {
        put('truck_flat', a * (R + 0.55), -1.61, -4, 2.5, 0, 3.4, 6.9);
        for (let i = -2; i <= 2; i++) put('construction_barrier', i * 3.1, -0.56, -R, 0.96, PI / 2, 1, 2.92);
      }
    if (k === 'convoy') {
      for (let j = 0; j < 9; j++)
        for (let a of [-1, 1]) {
          const z = ((j * 8 + t * 12) % 72) - 36;
          put('construction_cone', a * 10.85, -3, z, 1.27);
          put('cactus_tall', a * 13.43, -3, z + 1, 4.14, j);
          put('construction_barrier', a * 12.28, -2.8, z + 2, 1.86, 0, 1.24, 4);
        }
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
        if (k === 'jets') continue;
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
      const { zone, pad } = r.meta;
      for (let i = 0; i < 8; i++) {
        let a = (i * PI) / 4,
          x = sin(a) * (R + 1.66),
          z = cos(a) * (R + 1.66);
        put('machine_generator_large', x, -1.2, z, 3.03, a, 3.6, 3.26);
        if (i % 2) put('satellite_dish_detailed', x, 1.82, z, 2.08, a + t * 0.65);
      }
      rod(0x197e79, zone.x, 0.05, zone.z, pad * 2, 0.055);
      halo(mint, zone.x, 0.113, zone.z, pad * 2);
      for (let j = 0; j < 5; j++) {
        const a = j * PI * 0.4;
        light(gold, zone.x + sin(a) * 0.65, 0.104, zone.z + cos(a) * 0.65, 0.53, 0.06, 1.69, 0, a);
      }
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
        for (let j = 1; j < L / 3; j += 3)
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
        } else if (k === 'fuse') continue;
        else if (k === 'den') {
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
    if (k === 'den') {
      for (let i = -3; i <= 3; i++) {
        put('column_large', i * 3.23, 0, -R - 0.14, 4 + sin(i), i);
        put('fire_basket', i * 3.23, 4 + sin(i), -R, 1.2);
      }
      for (let a of [-1, 1]) {
        put('altar_stone', a * 4, 0, R - 0.36, 1.2);
        put('candle_multiple', a * 4, 1.19, R - 0.36, 0.91);
        for (let i = -3; i <= 3; i++)
          put('rock_crystals', a * (R - 0.21), 0.1, 3 * i, 1.41 + sin(i), i, 2, 2, 0x79baff);
      }
    }
    if (k === 'fuse')
      for (let a of [-1, 1]) {
        put(
          'ship_pirate_medium',
          a * (R + 5.15),
          -1.55 + 0.23 * sin(t),
          -4,
          8.45,
          -a * 0.51,
          6.2,
          12.2,
          0xffffff,
          0.05 * sin(t),
        );
        put('palm_detailed_bend', a * (R + 0.7), -0.9, -R, 6.34, a);
        put('cannon_mobile', a * (R - 0.45), 0, -R + 0.6, 1.45, -a * 0.82);
      }
    if (k === 'vault') {
      for (let a of [-1, 1]) {
        for (let j = -2; j <= 2; j++) {
          put('building_b', a * (R + 3.84), -0.55, 5 * j, 5.1 + j * 0.62, (-a * PI) / 2, 4.86, 4.85);
          put('potted_plant', a * (R - 0.27), 0, 4 * j, 1.52);
        }
        put('desk', a * 7.35, 0.06, -R + 0.66, 1.34, 0, 2.85, 1.7);
      }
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
          if (j % 2 && put('kitchen_fridge_large', s * (R + 0.56), 0, z, 2.56, (-s * PI) / 2, 2.54, 1.38))
            continue;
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
      for (let a of [-1, 1]) {
        put('silo', a * 7.6, 0, -R - 2, 6.4);
        put('fence_gate', a * 4, 0.05, -R, 1.21);
        put('hay_bale_bundled', a * (R - 0.55), 0.05, -4, 1.25, a);
      }
      if (put('barn', 0, 0, -R - 3.4, 5, 0, 7, 6)) return;
      box(0xb74036, 0, 1.82, -R - 3, 6.1, 4, 3);
      for (let i = -4; i <= 4; i++) box(0xffac70, i * 0.68, 1.82, -R - 1.48, 0.08, 3.9, 0.08);
      for (const s of [-1, 1]) box(0x4e4056, s * 1.62, 4.63, -R - 3, 4, 0.46, 4, 0, 0, -s * 0.57);
      box(ink, 0, 1.2, -R - 1.36, 2.5, 2.4, 0.17);
      for (const s of [-1, 1]) box(cream, 0, 1.2, -R - 1.24, 0.21, 3.4, 0.15, 0, 0, s * 0.77);
    }
    if (k === 'den') {
      for (let i = 0; i < 23; i++) {
        const x = (R + 2) * sin((i * PI) / 11.5),
          z = (R + 2) * cos((i * PI) / 11.5);
        // Keep foreground crystals outside the square playfield, especially by the cart.
        if (z > 0 && abs(x) < R * 0.88) continue;
        if (abs(x) < R - 0.25 && abs(z) < R - 0.25) continue;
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
    if (
      put(
        'chicken',
        x,
        y,
        z,
        f * (1 + 0.069 * sin(9 * t)),
        0.34 * sin(t),
        f * 0.99,
        f,
        v === 3 ? gold : v < 0 ? red : cream,
        0.16 * sin(8 * t),
        max(0, sin(t * 2)) ** 8 * 0.46,
      )
    )
      return;
    const peck = max(0, sin(t * 2)) ** 6;
    for (let i = -1; i <= 1; i++)
      orb(
        i ? 0x297687 : 0x1b415a,
        x + i * 0.12 * f,
        y + 0.8 * f,
        z - 0.52 * f,
        0.22 * f,
        0.76 * f,
        0.34 * f,
        -0.62,
        0,
        i * 0.4,
      );
    for (let a of [-1, 1])
      orb(
        gold,
        x + a * 0.17 * f,
        y + 0.04 * f,
        z + f * (0.16 + a * 0.16 * sin(14 * t)),
        0.18 * f,
        0.11 * f,
        0.36 * f,
      );
    const c = v === 3 ? gold : v < 0 ? red : cream;
    orb(c, x, y + 0.48 * f, z, 0.91 * f, 0.94 * f, 1.13 * f);
    y -= peck * 0.34 * f;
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
    kit.lathe('shell', [
      [0, -1.2],
      [0.49, -1.22],
      [0.32, -0.88],
      [0.46, -0.55],
      [0.44, 0.72],
      [0.33, 1.1],
      [0, 1.29],
    ])(cream, x, y, z, 1, 1, 1, PI / 2, a);
    for (const d of [-0.8, 0.84]) rod(c, x + d * sin(a), y, z + d * cos(a), 0.88, 0.18, 0.88, PI / 2, a);
    for (const side of [-1, 1])
      orb(
        ink,
        x + 0.56 * sin(a) + side * 0.39 * cos(a),
        y + 0.13,
        z + 0.56 * cos(a) - side * 0.39 * sin(a),
        0.14,
        0.39,
        0.41,
        0,
        a,
      );
    cone(gold, x - 1.89 * sin(a), y, z - 1.89 * cos(a), 0.68, 1.57 + 0.25 * sin(32 * t), 0.7, -PI / 2, a);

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
    if (o.warn && type === 'shutter')
      for (let j = -2; j <= 2; j++)
        light(sin(t * 18) > 0 ? red : gold, x, 0.083, z + j * 0.8, 0.75, 0.08, 0.48);
    if (o.at > r.t || o.open === true || o.level < me.level) return;
    switch (type) {
      case 'truck':
        for (let a of [-1, 1]) {
          const X = x + a * 1.74,
            Z = z + o.b;
          box(iron, X, -1.48, Z, 0.5, 0.25, 0.19);
          for (let i = 0; i < 6; i++)
            box(i % 2 ? gold : ink, x + a * (0.18 + i * 0.34), -0.49, Z, 0.34, 0.35, 0.11, 0, 0, 0.26);
          for (let j = -1; j <= 1; j++) box(ink, X, 0.02, z + j * o.b * 0.62, 0.16, 0.04, o.b * 0.57);
          for (let j = 0; j < 3; j++)
            light(cream, x + a * 0.36, 0.036, z + o.b - 1.42 - j * 0.46, 0.13, 0.04, 0.94, 0, a * 0.86);
        }

        box(ink, x, -1, z, 4.6, 1.8, o.b * 2);
        box(0x526989, x, -0.16, z, 4.5, 0.32, o.b * 2);
        for (let a of [-1, 1]) {
          const Z = z - o.b;
          rod(iron, x + a * 2, 0, Z - 0.1, 0.22, 3.3);
          rod(ink, x + a * 2, 1.69, Z - 0.1, 0.27, 0.18);
          box(ink, x + a * 2.37, 0.5, Z - 1.96, 0.37, 0.72, 0.31);
          box(blue, x + a * 2.37, 0.5, Z - 1.78, 0.29, 0.53, 0.05);
          light(o.alert > r.t ? red : gold, x + a * 1.42, 0.95, Z - 2, 0.53, 0.22, 0.29);
          light(o.alert > r.t ? red : cream, x + a * 1.56, -1.08, z + o.b, 0.85, 0.35, 0.13);
          for (let j = 0; j < 6; j++)
            box(j % 2 ? gold : ink, x + a * 2.21, -0.39, z + o.b - j * 2 - 1, 0.13, 0.41, 1.82);
          for (let b of [-1, 1])
            rod(iron, x + 2.4 * a, -1.87, z + b * (o.b - 1), 0.94, 0.08, 0.94, 0, 0, PI / 2);
        }
        for (let j = -2; j <= 2; j++) box(iron, x, 0.89, z - o.b - 1.56 + j * 0.42, 3.6, 0.12, 0.17);
        if (o.alert > r.t)
          for (let j = -1; j < 2; j++)
            for (let a of [-1, 1]) light(red, x + a * 0.5, 0.07, z + 2 * j, 0.22, 0.05, 1.48, 0, -a * 0.85);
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
        shadow(x, z, 1.64);
        for (let a of [-1, 1]) box(cream, x + a * 0.47, 0.6, z, 0.12, 1.33, 1.4, u * 0.55);
        box(wood, x, 0.6, z, 1.42, 1.28, 1.35, u * 0.55);
        box(gold, x, 0.6, z, 0.25, 1.31, 1.38, u * 0.55);
        break;
      case 'wall':
      case 'shutter':
        if (k === 'fuse') {
          for (let i = -o.w + 0.57; i <= o.w + 0.35; i += 1.18)
            for (let j = -o.b + 0.56; j <= o.b + 0.35; j += 1.18) kit.barrel(x + i, 0, z + j);
          break;
        }

        if (k === 'vault' && type === 'wall') {
          shadow(x, z, 3.45);
          box(0x643847, x, 0.72, z, 4, 1.44, 1.3);
          for (let j = -2; j <= 2; j++) {
            box(0x9c6050, x + j * 0.77, 0.76, z + 0.65, 0.69, 1.16, 0.07);
            box(gold, x + j * 0.77, 0.91, z + 0.71, 0.32, 0.08, 0.08);
          }
          box(0xffcc84, x, 1.44, z, 4.19, 0.17, 1.41);
          box(ink, x + 0.99, 1.91, z, 0.96, 0.84, 0.24);
          light(mint, x + 0.99, 1.95, z + 0.13, 0.78, 0.52, 0.05);
          for (let j = 0; j < 4; j++)
            box(cream, x - 0.87, 1.58 + j * 0.046, z, 0.85, 0.04, 0.52, 0, j * 0.13);
          break;
        }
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
        if (!put('bookcase_open', x, 0.02, z, 1.88, PI / 2, 4.38, 1.24))
          box(0x44678c, x, 0.74, z, 1.25, 1.54, 4.4);
        for (let j = 0; j < 3; j++) {
          box(cream, x, 0.23 + 0.6 * j, z, 1.78, 0.13, 4.44);
          for (let i = -3; i <= 3; i++)
            for (let s of [-1, 1])
              if (
                !put(
                  ['apple', 'banana', 'strawberry', 'bread', 'cheese_cut'][(i + j + 3) % 5],
                  x + s * 0.7,
                  0.3 + 0.6 * j,
                  z + i * 0.61,
                  0.36,
                  (s * PI) / 2,
                  0.42,
                  0.4,
                )
              )
                rod(food[(i + j + 3) % 4], x + s * 0.7, 0.52 + 0.6 * j, z + i * 0.61, 0.35, 0.48);
        }
        break;
      case 'food': {
        const need = me.list?.includes(o.item) && !me.cart?.includes(o.item);
        shadow(x, z, 1);
        kit.food(o.item, x, 0.72 + 0.09 * sin(u), z, need ? 1.2 : 0.85);
        if (need) {
          halo(mint, x, 0.1, z, 1.32);
          spark(gold, x, 1.65 + 0.12 * sin(u), z, 0.24);
        }
        break;
      }
      case 'till':
        box(0x20888c, x + 0.94, 0.95, z + 0.63, 0.67, 1.45, 0.61);
        orb(0xefaa7f, x + 0.94, 1.97, z + 0.63, 0.71);
        rod(red, x + 0.94, 2.26, z + 0.63, 0.78, 0.19);
        for (let a of [-1, 1]) orb(ink, x + 0.94 + a * 0.12, 2, z + 0.34, 0.11);

        box(gold, x, 0.5, z, 3, 1, 1);
        box(ink, x - 0.98, 1.02, z, 0.86, 0.06, 0.88);
        light(red, x - 0.98, 1.06, z + 0.33 * sin(4 * t), 0.77, 0.018, 0.045);
        for (let i = 0; i < 5; i++) box(cream, x - 0.37 + i * 0.18, 1.04, z + 0.32, 0.115, 0.05, 0.115);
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
      case 'tile': {
        const timber = ((x + z) / 3 + o.level) % 2 === 0;
        box(timber ? wood : 0x807989, x, y - 0.25, z, 2.94, 0.47, 2.94);
        if (timber)
          for (let i = -2; i <= 2; i++) box(i % 2 ? 0xca824f : 0xb47141, x + i * 0.58, y, z, 0.54, 0.06, 2.9);
        else for (let i of [-1, 1]) rod(ink, x + i * 1.14, y, z + i * 1.14, 0.21, 0.05);
        if (o.damage || o.breakAt)
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++) {
              const a = i * 2.1 + o.id,
                m = 0.18 + 0.45 * j;
              light(
                o.breakAt ? red : ink,
                x + m * sin(a),
                y + 0.055,
                z + m * cos(a),
                0.115,
                0.04,
                0.68,
                0,
                a + (j % 2 ? 0.56 : -0.46),
              );
            }
        break;
      }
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
        const mine = o.slot === me.side,
          col = r.meta.teams ? (o.slot ? red : blue) : mine ? gold : red;
        shadow(x, z, 3);
        if (!put('chicken_coop', x, 0, z, 2.14, 0, 3, 2.54)) {
          for (let j = -4; j <= 4; j++) box(j % 2 ? wood : 0xcd7544, x + j * 0.28, 0.67, z, 0.27, 1.36, 1.72);
          for (let a of [-1, 1]) {
            box(col, x + a * 0.71, 1.66, z, 1.82, 0.25, 2.38, 0, 0, -a * 0.47);
            box(cream, x + a * 1.17, 0.64, z + 0.85, 0.12, 1.44, 0.15);
          }
          box(ink, x, 0.54, z + 0.87, 0.88, 1.08, 0.11);
        }
        if (mine) spark(gold, x, 2.66 + 0.17 * sin(t * 4), z, 0.84);
        halo(mine ? gold : col, x, 0.085, z, 3.85);
        for (let i = 0; i < min(4, r.players.find((p) => p.side === o.slot)?.score || 0); i++)
          hen(x - 1 + i * 0.62, 0, z + 1.22, 1, u, 0.58);
        break;
      }
      case 'car':
        shadow(x, z, 2.4);
        for (let a of [-1, 1])
          light(abs(o.speed) < 1 ? red : gold, x - Math.sign(o.v) * o.w, 0.61, z + a * 0.5, 0.12, 0.22, 0.32);

        if (
          !put(
            ['sedan', 'truck', 'van', 'police', 'taxi'][o.model],
            x,
            0.1,
            z,
            o.model === 1 ? 1.17 : 1.4,
            (Math.sign(o.v) * PI) / 2,
            1.69,
            2 * o.w,
          )
        )
          vehicle(
            x,
            0,
            z,
            [0xce4261, 0x578cc6, 0xffa836, cream, ink][o.model],
            o.w * 2,
            o.model,
            Math.sign(o.v),
          );
        if (o.model === 3) light(sin(t * 15) > 0 ? red : blue, x, 1.53, z, 0.54, 0.27, 1);
        break;
      case 'light': {
        const active = r.meta.until > r.t && r.meta.stop === -z / 3 + 1;
        rod(ink, x, 1, z, 0.19, 2);
        box(ink, x, 2.16, z, 0.74, 1.58, 0.54);
        for (let i = -1; i <= 1; i++)
          orb(i === (active ? 1 : -1) ? (active ? red : mint) : iron, x, 2.16 + i * 0.46, z + 0.27, 0.4);
        box(gold, x, 0.85, z, 0.52, 0.51, 0.5);
        const ready =
          !active && !(r.meta.until > r.t) && me.cd[2] <= r.t && Math.hypot(me.x - x, me.z - z) < 2.4;
        halo(active ? red : ready ? mint : iron, x, 0.1, z, ready ? 3.28 : 2);
        if (ready) spark(gold, x, 3.5 + sin(t * 7) * 0.12, z, 0.62);
        if (active) for (let i = 1; i <= 2; i++) light(red, x, 0.13, z - 3 * i, 1.6, 0.065, 0.21);

        break;
      }
      case 'magnet': {
        const a = Math.atan2(-x, -z);
        kit.bend(
          'horseshoe',
          [
            [-0.72, 0, 1],
            [-0.72, 0, 0],
            [0, 0, -0.74],
            [0.72, 0, 0],
            [0.72, 0, 1],
          ],
          0.32,
        )(c, x, 1, z, 1.42, 1.42, 1.42, 0, a);
        for (let s of [-1, 1])
          box(
            cream,
            x + sin(a) * 1.46 + cos(a) * s,
            1,
            z + cos(a) * 1.46 - sin(a) * s,
            0.93,
            0.96,
            0.62,
            0,
            a,
          );
        if (o.warn)
          for (let i = 0; i < 27; i++) {
            const l = 2 + ((i * 1.94 + 100 - (t % 2) * 6) % 12),
              b = ((i % 3) - 1) * 1.32;
            const X = x + sin(a) * l + cos(a) * b,
              Z = z + cos(a) * l - sin(a) * b;
            if (o.active) gem(iron, X, 0.4 + abs(sin(t + i)), Z, 0.29, 0.18, 0.41, t * 4, i);
            else spark(gold, X, 0.25, Z, 0.25);
            if (i % 4 === 0)
              for (let s of [-1, 1])
                light(
                  o.active ? blue : gold,
                  X + s * 0.23 * cos(a),
                  0.15,
                  Z - s * 0.23 * sin(a),
                  0.11,
                  0.05,
                  0.64,
                  0,
                  a + s * 0.76,
                );
          }
        break;
      }
      case 'chime':
        for (let j = -2; j <= 2; j++) {
          box(j % 2 ? 0xa25e36 : 0xe4a652, x + j * 0.72, 0.052, z, 0.67, 0.078, 3.64);
          for (let a of [-1, 1]) rod(ink, x + j * 0.72, 0.11, z + 1.4 * a, 0.14, 0.08);
        }
        if (me.risk && Math.abs(me.x - x) < 2 && Math.abs(me.z - z) < 2)
          halo(me.quiet ? mint : red, x, 0.13, z, 3.4);
        break;
      case 'door': {
        const slide = o.green ? max(0, min(1, (r.t - r.meta.alarm) / 420, (o.close + 390 - r.t) / 390)) : 0;
        const col = o.fake ? red : o.closed ? gold : o.green ? mint : iron;
        shadow(x, z, 3.38);
        entrance=o;
        put('hangar_round_a', x-0.86*sin(o.face), 0, z - 0.86*cos(o.face), 2.32, o.face, 3.02, 1.28, 0x9aaad1);
        box(ink, x, 0.11, z, 2.84, 0.16, 2.33);
        box(0x285070, x, 1.13, z - 0.84, 2.63, 2.16, 0.18);
        box(0xf7ae61, x, 0.58, z - 0.5, 1.82, 0.27, 0.69);
        for (let a of [-1, 1]) {
          rod(iron, x + a * 1.26, 1.27, z + 0.61, 0.24, 2.53);
          rod(col, x + a * 1.26, 2.53, z + 0.61, 0.31, 0.31);
          box(0x365672, x + a * 1.32, 1.24, z, 0.17, 2.38, 1.98);
          const X = x + a * (0.6 + 0.94 * slide);
          box(cream, X, 1.24, z + 1, 1.17, 2.26, 0.13);
          rod(ink, X, 1.58, z + 1.09, 0.83, 0.12, 0.83, PI / 2);
          rod(blue, X, 1.58, z + 1.16, 0.66, 0.04, 0.66, PI / 2);
          for (let j = 0; j < 3; j++) box(iron, X, 0.34 + j * 0.14, z + 1.09, 0.68, 0.07, 0.07);
          light(col, x + a * 1.13, 1.21, z + 1.24, 0.08, 2.31, 0.09);
        }
        for (let j = -4; j <= 4; j++)
          box(
            j % 2 ? 0x257084 : cream,
            x + j * 0.32,
            2.49 - 0.023 * j * j,
            z - 0.12,
            0.34,
            0.16,
            2.13,
            0,
            0,
            -j * 0.145,
          );
        light(col, x, 2.68, z, 2.26, 0.15, 0.54);
        if(o.green && !o.closed) {
          for(const side of [-1,1])light(mint,x+side*.39,.16,z+2.21+.14*sin(t*5),.23,.1,1.21,0,side*.79);
          spark(col, x, 3.19 + 0.13 * sin(t * 6), z, 0.79);
          for (let j = 0; j < 4; j++)
            spark(
              col,
              x + 1.66 * sin(t * 3 + (j * PI) / 2),
              0.38,
              z + 1.66 * cos(t * 3 + (j * PI) / 2),
              0.22,
            );
        } else if (o.fake)
          for (let a of [-1, 1]) light(red, x, 1.38, z + 1.26, 0.17, 2.13, 0.14, 0, 0, 0.78 * a);
        entrance=null;
        halo(col, x, 0.1, z, 3.31);
        break;
      }
      case 'van':
        box(ink, x - 0.62, 1.33, z, 3, 1.32, 1.67);
        for (let a of [-1, 1]) {
          box(gold, x - 0.62, 1.45, z + a * 0.84, 2.83, 0.29, 0.06);
          box(iron, x - 2.17, 1.31, z + a * 0.45, 0.14, 1.46, 0.73);
        }
        light(sin(t * 18) > 0 ? red : blue, x + 0.84, 2.06, z, 0.34, 0.24, 0.82);

        if (!put('van', x, 0.09, z, 1.81, PI / 2, 1.88, 4.51, 0xffd195)) vehicle(x, 0, z, gold, 4.5, 2, 1);
        halo(mint, x, 0.16, z, 4.6);
        spark(gold, x, 2.4 + sin(u) * 0.31, z, 0.94);
        break;
      case 'laser':
        light(red, x, 0.61, z, 8, 0.16, 0.22);
        for (let s of [-1, 1]) orb(red, x + s * 4, 0.62, z, 0.51);
        break;
      case 'cop':
        rod(ink, x, 0.94, z, 1, 0.94);
        orb(0xcd866a, x, 1.69, z, 0.82);
        rod(ink, x, 2.03, z, 1, 0.34);
        box(blue, x, 1.92, z + 0.37, 0.86, 0.09, 0.48);
        spark(gold, x, 1.18, z + 0.5, 0.25);
        for (let a of [-1, 1]) {
          orb(ink, x + a * 0.16, 1.67, z + 0.36, 0.12);
          rod(ink, x + a * 0.23, 0.32, z + 0.21 * a * sin(t * 11), 0.38, 0.62);
          orb(blue, x + 0.54 * a, 0.99, z, 0.38, 0.84, 0.44);
        }
        halo(red, x, 0.1, z, 2.55);
        break;
      case 'bar': {
        const a = x > 0 ? -1 : 1;
        box(ink, 0, 0.08, z, r.meta.R * 2, 0.11, 1.35);
        box(ink, x, 1.67, z, 2 * o.w, 3.34, 0.87);
        for (let j of [-1, 1]) {
          light(red, x + j * (o.w - 0.14), 1.72, z, 0.26, 3.3, 0.96);
          for (let i = -2; i <= 2; i++)
            light(mint, x + i * 0.94, 1.77 + j * 0.43, z + 0.48, 0.27, 1.21, 0.12, 0, 0, j * a * 0.7);
          for (let y of [0.32, 3.12]) box(iron, x, y, z, 2 * o.w, 0.26, 1.02);
        }
        break;
      }
      case 'loot':
        if (k === 'den') {
          gem(mint, x, 1.09, z, 0.59, 0.77, 0.61, 0, t);
          if (put('chest', x, 0.04, z, 0.81, 0, 1.07, 0.82)) break;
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
        box(wood, x, 0.67, z, 2.7, 1, 1.48);
        for (let a of [-1, 1]) {
          rod(ink, x + a * 1.38, 0.49, z, 1.15, 0.23, 1.15, 0, 0, PI / 2);
          rod(gold, x + a * 1.51, 0.49, z, 0.47, 0.13, 0.47, 0, 0, PI / 2);
        }
        for (let i = -2; i <= 2; i++) gem(i % 2 ? mint : gold, x + i * 0.47, 1.19, z, 0.69, 0.72, 0.83);
        spark(gold, x, 2.27 + 0.23 * sin(t * 3), z, 0.87);
        halo(gold, x, 0.1, z, 4);
        break;
      case 'beast': {
        if (stock.dragon(o, t, r.t)) {
          shadow(x, z, 4.85);
          if (o.impact > r.t) {
            halo(red, o.mark.x, 0.15, o.mark.z, 6.8);
            halo(gold, o.mark.x, 0.17, o.mark.z, (6.8 * (o.impact - r.t)) / 1500);
          }
          if (!o.awake && o.target && o.priority > r.t) halo(gold, o.target.x, 0.14, o.target.z, 2);
          if (o.awake || o.mode === 'search')
            for (let i = 0; i < 7; i++)
              spark(
                o.awake ? red : gold,
                x + 0.7 * sin(i) + sin(o.h),
                1.84 + sin(t * 8 + i) * 0.2,
                z + 0.22 * cos(i) + cos(o.h),
                0.19,
              );
          break;
        }
        const a = o.h || 0,
          sleep = o.mode === 'sleep',
          rage = !!o.awake,
          h =
            0.98 +
            (rage ? min(1, (r.t - o.awake) / 1400) * 1.23 : sleep ? 0 : 0.54) +
            sin(t * (rage ? 6 : 2)) * 0.14;
        const part = (fn, c, l, v, d, w, b = w, f = w, rx = 0, rz = 0) =>
          fn(c, x + l * cos(a) + d * sin(a), v, z + d * cos(a) - l * sin(a), w, b, f, rx, a, rz);
        shadow(x, z, 5);
        part(orb, 0x4a2966, 0, h, -0.33, 4.1, 3.2, 4.27);
        part(orb, 0x76448b, 0, h + 0.29, 1, 3.41, 2.58, 2.28);
        part(orb, 0x352040, 0, h - 0.16, 2, 2.71, 1.28, 1.07);
        for (let i = 0; i < 8; i++)
          part(orb, 0x563778, 1.65 * sin(i * 0.46 + t * 0.52), 0.61, -1.72 - i * 0.32, 1.21 - i * 0.12);
        for (let b of [-1, 1]) {
          part(cone, cream, b * 1.14, h + 1.62, 0.64, 0.79, 2, 0.83, -0.41, -b * 0.48);
          part(orb, ink, b * 0.44, h, 2.46, 0.31, 0.17, 0.18);
          part(
            light,
            rage ? red : gold,
            b * 0.64,
            h + 0.62,
            2.02,
            0.72,
            sleep ? 0.055 : 0.44,
            0.14,
            0,
            b * 0.3,
          );
          part(cone, cream, b * 0.76, h - 0.66, 2.19, 0.29, 0.86, 0.32, PI);
          for (let i = 0; i < 3; i++)
            part(
              cone,
              0x955799,
              b * (1.73 + i * 0.27),
              h + 0.36,
              -i * 0.59,
              1.23,
              2.42 - i * 0.4,
              0.93,
              -0.47,
              -b * 0.76,
            );
          const step = rage ? sin(t * 8) * b * 0.46 : 0;
          part(
            orb,
            0x754584,
            b * 1.87,
            h * 0.52 + (o.mode === 'wind' ? 1 : 0),
            0.56 + step,
            1.47,
            h + 0.62,
            1.72,
          );
          for (let i = -1; i <= 1; i++)
            part(
              cone,
              cream,
              b * 1.87 + i * 0.35,
              0.36 + (o.mode === 'wind' ? 1 : 0),
              1.35 + step,
              0.27,
              0.8,
              0.33,
              1.99,
            );
        }
        if (o.impact > r.t) {
          halo(red, o.mark.x, 0.11, o.mark.z, 6.8);
          halo(gold, o.mark.x, 0.12, o.mark.z, (6.8 * (o.impact - r.t)) / 1500);
        }
        if (!rage && o.target && o.priority > r.t) halo(gold, o.target.x, 0.11, o.target.z, 2);
        break;
      }
    }
  }
  function actor(p, r, t, me, own, poses) {
    const { x, z, h } = p,
      y = p.alt,
      base = -(p.level || 0) * 4,
      c = p.sign > 0 ? red : blue,
      dx = sin(h),
      dz = cos(h);
    shadow(x, z, 1.1, base);
    if(k==='swap' && r.players.find(q=>q.slot===p.driver)?.signalLock>r.t){
      for(let j=0;j<3;j++){
        const phase=t*5+j*2*PI/3;
        gem(mint,x+sin(phase),y+1.05+.24*cos(phase),z+cos(phase),.26,.43,.26,0,phase);
      }
    }
    if (me || own || p.safe > r.t) halo(me ? mint : own ? gold : cream, x, base + 0.08, z, 1.85);
    if (own) {
      const threatened =
        k === 'den' && r.objects.some((o) => o.type === 'beast' && Math.hypot(x - o.x, z - o.z) < 3.6);
      spark(gold, x, y + (threatened ? 4.5 : 2.85) + 0.14 * sin(t * 4), z, threatened ? 0.67 : 0.42);
    }
    kit.held(p, r, t, poses);
    if (p.dropAt) {
      const a = (r.t - p.dropAt) / 1000;
      if (a > 1.24)
        for (let j = 0; j < 8; j++)
          gem(iron, x + sin(j) * 0.72, -2.85 + abs(cos(j + a * 7)) * 0.53, z - j * 0.34, 0.36);
    }
    if (k === 'coop' && r.meta.teams) halo(p.side ? red : blue, x, 0.13, z, 1.58);
    if (k === 'polarity' && Math.hypot(x - r.meta.zone.x, z - r.meta.zone.z) <= r.meta.pad)
      spark(mint, x, y + 2.38, z, 0.42);
    if (k === 'den' && p.risk)
      halo(p.quiet ? mint : red, x, 0.17, z, p.quiet ? 1.31 : 2.34 + 0.49 * sin(t * 9));
    if (p.hold != null) {
      const q = r.players.find((o) => o.slot === p.hold);
      if (q)
        for (let i = 0; i < 7; i++) orb(gold, x + ((q.x - x) * i) / 7, y + 1, z + ((q.z - z) * i) / 7, 0.15);
    }
    if (p.carry)
      hen(
        (p.hand?.x ?? x) + dx * 0.24,
        (p.hand?.y ?? y + 1) - 0.39,
        (p.hand?.z ?? z) + dz * 0.24,
        p.carry,
        t,
        0.76,
      );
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
      for (const end of [-1, 1]) {
        box(end < 0 ? red : iron, X + end * 0.65 * dx, 1.14, Z + end * 0.65 * dz, 1.18, 0.12, 0.095, 0, h);
        for (let i = -2; i <= 2; i++)
          box(
            cream,
            X + end * 0.65 * dx + i * 0.19 * dz,
            0.82,
            Z + end * 0.65 * dz - i * 0.19 * dx,
            0.06,
            0.62,
            0.06,
            0,
            h,
          );
      }
      p.cart.forEach((v, i) => {
        const event = r.events.find((e) => e.type === 'pickup' && e.to === p.slot && e.item === v);
        const a = event ? min(1, (r.t - event.t) / 340) : 1;
        kit.food(
          v,
          X + 0.29 * sin(i * 3) + (1 - a) * ((event?.x ?? X) - X),
          0.83 + i * 0.1 + sin(a * PI) * 0.92,
          Z + 0.32 * cos(i * 3) + (1 - a) * ((event?.z ?? Z) - Z),
          0.62,
        );
      });
    }
    if (k === 'jets') {
      const boost = p.boost > r.t;
      if(p.parry>r.t)halo(mint,x,y+.65,z,3.6);
      rocket(x, y - 0.25, z, h, me ? gold : red, t);
      if (boost) {
        cone(blue, x - 2.06 * dx, y - 0.26, z - 2.06 * dz, 0.82, 2.5, 0.82, -PI / 2, h);
        for (let i = 0; i < 4; i++)
          spark(
            cream,
            x - (2.6 + i * 0.39) * dx,
            y - 0.29 + 0.13 * sin(i + t * 27),
            z - (2.6 + i * 0.39) * dz,
            0.34,
          );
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
    stock.begin();
    scenery(r, t, me.z);
    kit.surroundings(r, t, me.z);
    for (const o of r.objects) if (abs(o.z - me.z) < 32) object(o, r, t, me);
    for (const p of poses)
      if (!(p.level < me.level)) actor(p, r, t, p.slot === me.slot, p.slot === own.slot, poses);
    for (const e of r.events) {
      const u = (r.t - e.t) / 650,
        c = ['blast', 'hit', 'roar'].includes(e.type) ? red : gold;
      if (u < 0 || u >= 1) continue;
      if (k === 'den' && e.type === 'crack' && e.fromX != null) {
        const f = min(1, u * 2);
        if (f < 1)
          orb(
            iron,
            e.fromX + (e.x - e.fromX) * f,
            1.25 * (1 - f) + 2.5 * sin(PI * f),
            e.fromZ + (e.z - e.fromZ) * f,
            0.36,
          );
        else halo(gold, e.x, 0.12, e.z, (f + u) * 1.4);
        continue;
      }
      if(e.type==='attract'||e.type==='repel'){
        const push=e.type==='repel';
        halo(push?red:mint,e.x,.36,e.z,10*(push?u:1-u));
      }
      if (e.type === 'bank' && (k === 'market' || k === 'den' || k === 'vault'))
        for (let i = 0; i < 4; i++)
          rod(
            gold,
            e.x + 0.64 * sin(i * 2),
            1 + 2.61 * u + i * 0.16,
            e.z + 0.61 * cos(i * 2),
            0.37,
            0.08,
            0.37,
            PI * u * 3 + i,
          );

      if (['hammer', 'crack', 'splinter', 'blast', 'clang'].includes(e.type)) {
        for (let j = 0; j < 12; j++) {
          const X = e.x + u * 2.35 * sin(j * 2.4),
            Z = e.z + u * 2.35 * cos(j * 2.4);
          gem(
            e.type === 'splinter' ? wood : iron,
            X,
            e.y + u * (1 - u) * (3 + (j % 6)),
            Z,
            0.44 * (1 - u),
            0.19,
            0.24,
            u * 6,
            j,
          );
          orb(e.type === 'blast' ? 0x86494c : 0xb0a29d, X, e.y + u * 0.75, Z, 0.68 * sin(PI * u));
        }
        continue;
      }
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
    stock.commit();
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
    stock.dispose();
    floorArt?.dispose();
    kit.dispose();
    mat.dispose();
    bright.dispose();
  }
  return { draw, scene, dispose };
}
