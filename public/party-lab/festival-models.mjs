// Original lathed, swept and illustrated props. One shared instance batch per contour.
const { PI, sin, cos, min, max, abs } = Math;
const navy = 0x202139,
  ivory = 0xfff2ce,
  brass = 0xffba39,
  coral = 0xfb3653,
  cyan = 0x45dbff,
  green = 0x38ffd2,
  oak = 0x995038,
  steel = 0x8195bb,
  sides = [-1, 1];
export function workshop(T, k, { shape, box, light, rod, orb, cone, ring, halo, spark, gem, put }) {
  const resources = [],
    cache = {},
    exhaust = new Map();
  function lathe(key, points) {
    return (cache[key] ??= shape(
      key,
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r, y)),
        20,
      ),
      160,
    ));
  }
  function bend(key, points, radius) {
    return (cache[key] ??= shape(
      key,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        14,
        radius,
        7,
        false,
      ),
      120,
    ));
  }
  function paint(key, size, fn, transparent = false) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    fn(canvas.getContext('2d'), size);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mat = transparent
      ? new T.MeshBasicMaterial({ map, transparent, depthWrite: false })
      : new T.MeshStandardMaterial({ map, roughness: 0.78 });
    resources.push(map, mat);
    return shape(key, new T.PlaneGeometry(), 260, mat);
  }
  const shade = paint(
    'contact',
    64,
    (c) => {
      let g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, '#160b28ae');
      g.addColorStop(0.62, '#160b285a');
      g.addColorStop(1, '#160b2800');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    },
    true,
  );
  function shadow(x, z, w, y = 0) {
    shade(0xffffff, x, y + 0.067, z, w * 1.55, w * 1.26, 1, -PI / 2);
  }
  function deck(R) {
    const wood = k === 'fuse',
      grass = k === 'coop',
      stone = k === 'den',
      shop = k === 'market',
      bank = k === 'vault',
      pool = k === 'stalls';
    if (!(wood || grass || stone || shop || bank || pool)) return;
    const floor = (cache.deck ??= paint('deck', 1024, (c, S) => {
      let seed = 6347;
      const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      c.fillStyle = wood
        ? '#472236'
        : grass
          ? '#90b94d'
          : stone
            ? '#29203f'
            : shop
              ? '#71a3a1'
              : bank
                ? '#14243b'
                : '#368b99';
      c.fillRect(0, 0, S, S);
      const w = wood ? 256 : 64,
        h = wood ? 40 : 64;
      for (let y = 0; y < S; y += h)
        for (let x = -w + ((y / h) % 2) * (stone || wood ? w / 2 : 0); x < S; x += w) {
          const col = wood
            ? ['#a05843', '#bb704c', '#99513b']
            : grass
              ? ['#97c251', '#8abc46', '#90bf55']
              : stone
                ? ['#4d4160', '#453958', '#423654']
                : shop
                  ? ['#afd8d1', '#c1e2db']
                  : pool
                    ? ['#69c8d5', '#51baca']
                    : ['#44597a', '#36496a'];
          c.fillStyle =
            col[shop || bank ? ((x / w + y / h) % 2 === 0 ? 0 : 1) : Math.floor(rand() * col.length)];
          c.beginPath();
          c.roundRect(x, y, w - (grass ? 0 : 2), h - (grass ? 0 : 2), stone ? 10 : wood ? 4 : 0);
          c.fill();
          if (wood) {
            c.fillStyle = '#4d3244';
            for (let j of [8, 30]) c.fillRect(x + 7, y + j, 4, 4);
          }
          for (let j = 0; j < (grass ? 42 : 14); j++) {
            const a = x + rand() * w,
              b = y + rand() * h;
            c.strokeStyle = rand() < 0.5 ? '#ffffff21' : '#27122821';
            c.lineWidth = grass ? 3 : 1.4;
            c.beginPath();
            c.moveTo(a, b);
            c.quadraticCurveTo(
              a + (grass ? 2 : 12),
              b - 3,
              a + (wood ? 45 : grass ? 4 : 19),
              b + (grass ? -9 : bank ? 9 : 0),
            );
            c.stroke();
          }
        }
      if (bank || pool || shop) {
        c.lineWidth = 6;
        c.strokeStyle = bank ? '#ffca6e' : '#fffae3';
        for (let i of [26, 39]) c.strokeRect(i, i, S - 2 * i, S - 2 * i);
      }
      const vignette = c.createRadialGradient(512, 512, 276, 512, 512, 690);
      vignette.addColorStop(0, '#27144500');
      vignette.addColorStop(1, '#2714457c');
      c.fillStyle = vignette;
      c.fillRect(0, 0, S, S);
    }));
    floor(0xffffff, 0, 0.009, 0, 2 * R, 2 * R, 1, -PI / 2);
  }
  function food(i, x, y, z, f = 1) {
    if (
      i !== 3 &&
      put(
        ['apple', 'banana', 'strawberry', null, 'bread', 'cheese_cut'][i],
        x,
        y - 0.34 * f,
        z,
        (i > 3 ? 0.42 : 0.82) * f,
        i === 1 ? 1.2 : 0.38,
        (i === 1 ? 0.47 : 0.85) * f,
        (i === 1 ? 1.13 : 0.71) * f,
      )
    )
      return;

    const leaf = (a, b) => orb(0x54b335, x + a * f, y + b * f, z, 0.36 * f, 0.15 * f, 0.23 * f, 0, 0, 0.51);
    if (i === 0) {
      for (let a of sides) orb(0xe82c44, x + a * 0.13 * f, y, z, 0.6 * f, 0.76 * f, 0.77 * f);
      rod(oak, x, y + 0.4 * f, z, 0.08 * f, 0.34 * f);
      leaf(0.15, 0.51);
    }
    if (i === 1) {
      const banana = bend(
        'plantain',
        [
          [-0.47, 0.24, 0],
          [-0.32, -0.08, 0],
          [0.21, -0.18, 0],
          [0.5, 0.15, 0],
        ],
        0.125,
      );
      for (let j = -1; j < 2; j++)
        banana(0xffd029, x, y + 0.09 * j * f, z + 0.19 * j * f, f, f, f, 0.35 * j, 0, 0.38);
    }
    if (i === 2) {
      lathe('berry', [
        [0, -0.5],
        [0.25, -0.25],
        [0.39, 0.09],
        [0.34, 0.26],
        [0, 0.35],
      ])(0xff2344, x, y, z, f);
      for (let a of sides) {
        leaf(0.13 * a, 0.34);
        for (let j = 0; j < 3; j++)
          orb(
            ivory,
            x + a * (0.09 + 0.05 * j) * f,
            y + (0.17 * j - 0.2) * f,
            z + (0.22 + 0.043 * j) * f,
            0.075 * f,
          );
      }
    }
    if (i === 3) {
      lathe('dairy', [
        [0, -0.52],
        [0.29, -0.52],
        [0.29, 0.13],
        [0.17, 0.32],
        [0.17, 0.48],
        [0, 0.48],
      ])(ivory, x, y, z, f);
      rod(0x2692ed, x, y - 0.12 * f, z, 0.6 * f, 0.35 * f);
      rod(coral, x, y + 0.51 * f, z, 0.4 * f, 0.14 * f);
    }
    if (i === 4) {
      orb(0xec9231, x, y, z, 1.22 * f, 0.55 * f, 0.54 * f, 0, -0.25, 0.25);
      for (let j = -1; j < 2; j++)
        orb(
          ivory,
          x + 0.24 * j * f,
          y + (0.2 + 0.06 * j) * f,
          z + (0.094 + 0.06 * j) * f,
          0.085 * f,
          0.13 * f,
          0.34 * f,
          0.4,
          -0.45,
        );
    }
    if (i === 5) {
      const wedge = (cache.wedge ??= shape(
        'wedge',
        new T.CylinderGeometry(0.86, 0.86, 0.59, 14, 1, false, -0.6, 1.2),
        48,
      ));
      wedge(brass, x, y, z - 0.42 * f, f);
      for (let j = -1; j < 2; j++) orb(0xb76521, x + 0.27 * j * f, y + j * 0.08 * f, z + 0.36 * f, 0.16 * f);
    }
  }
  function surroundings(r, t, focus) {
    const { R, L } = r.meta;
    deck(R);
    if (k === 'convoy')
      for (let i = 0; i < 10; i++) {
        const z = ((t * 12 + i * 7) % 70) - 35,
          x = (i % 2 ? 1 : -1) * 14;
        rod(oak, x, 0.6, z, 0.32, 7);
        box(oak, x, 3.7, z, 3, 0.28, 0.33);
        for (let s of sides) {
          rod(steel, x + s, 4, z, 0.21, 0.55);
          rod(0x499874, x + s, -1.7, z + 3, 0.67, 2.8);
          orb(0x499874, x + s, -0.35, z + 3, 0.67);
        }
      }
    if (k === 'fuse') {
      box(0x216a88, 0, -1.45, 0, 66, 0.5, 62);
      const rope = bend(
        'rope',
        [
          [0, 0, 0],
          [0, -0.54, 1.5],
          [0, 0, 3],
        ],
        0.07,
      );
      for (const s of sides)
        for (let i = 0; i < 10; i++) {
          const x = s * (R + 0.37),
            z = i * 3 - R;
          rod(oak, x, 0.01, z, 0.58, 2.9);
          rod(brass, x, 1.35, z, 0.6, 0.16);
          rope(ivory, x, 1.15, z, 1);
          if (i % 2 === 0) barrel(x + s * 0.85, 0, z);
          for (let j = 0; j < 6; j++)
            orb(0x4ab3cc, x + s * (2 + j), -1 + 0.18 * sin(t * 3 + i + j), z + sin(j + t), 0.28, 0.16, 2);
        }
      for (let s of sides) {
        const x = s * 5,
          z = -R - 1;
        rod(oak, x, 2, z, 0.37, 10);
        rod(oak, x, 4.7, z, 0.24, 7, 0.24, 0, 0, PI / 2);
        for (let i = -3; i <= 3; i++) orb(i % 2 ? ivory : coral, x + i * 0.88, 3, z, 1.18, 3.16, 0.94, 0.2);
        for (let j = -2; j <= 2; j++) barrel(x + j * 1.4, 0, z + 1);
      }
    }
    if (k === 'rubble' || k === 'jets')
      for (const s of sides) {
        const x = s * (R + 2),
          z = -R + 2;
        for (let a of sides) {
          box(brass, x + a * 0.81, 0, z, 0.25, 18, 0.33);
          for (let j = -4; j < 4; j++) box(brass, x, j * 2, z, 0.14, 2.64, 0.17, 0, 0, 0.72 * a);
        }
        box(brass, x - s * 2, 8.8, z, 10, 0.67, 0.78);
        box(navy, x, 7.38, z, 2, 2, 1.7);
        box(cyan, x, 7.7, z + 0.87, 1.78, 0.84, 0.08);
        if (k === 'rubble') {
          const X = x - s * 5;
          rod(navy, X, 6, z, 0.07, 5);
          bend(
            'hook',
            [
              [0, 0, 0],
              [-0.45, -0.65, 0],
              [0.22, -0.93, 0],
              [0.4, -0.5, 0],
            ],
            0.12,
          )(brass, X, 3.6, z, 1);
        } else {
          rod(ivory, x - s * 2, 1, z, 2.2, 10);
          cone(coral, x - s * 2, 7.5, z, 2.25, 3);
          rod(coral, x - s * 2, 4, z, 2.24, 0.65);
        }
      }
    if (k === 'polarity') {
      for (let s of sides)
        for (let i = -2; i <= 2; i++) {
          const x = s * (R + 3),
            z = i * 4;
          rod(navy, x, 0, z, 2.6, 7);
          for (let j = 0; j < 6; j++) rod(j === 4 ? cyan : steel, x, j * 0.6, z, 2.86, 0.25);
        }
    }
    if (k === 'coop')
      for (let s of sides) {
        const x = s * 5,
          z = -R - 0.6;
        for (let j = -1; j < 2; j++) {
          rod(0xf6b44d, x + j * 1.3, 0.65, z, 1.4, 1.21, 1.4, PI / 2);
          rod(oak, x + j * 1.3, 0.65, z, 0.62, 1.26, 0.62, PI / 2);
        }
        for (let j = 0; j < 100; j++) {
          const a = j * 2.4,
            l = R * (0.3 + 0.69 * abs(sin(j * 7)));
          cone(0x629c38, s * l * sin(a), 0.1, l * cos(a), 0.076, 0.33, 0.1, 0, j, 0.29);
        }
      }
    if (k === 'coop' && !put('tractor', -R + 0.88, 0, -R + 0.96, 2.38, 1.43)) {
      const x = -R + 0.68,
        z = -R + 1.1;
      box(0x197649, x, 0.96, z, 3.42, 1.17, 1.46);
      box(0x114764, x - 0.77, 1.86, z, 1.48, 1.54, 1.38);
      box(0xef4835, x - 0.77, 2.69, z, 1.84, 0.22, 1.76);
      rod(navy, x + 1, 1.92, z, 0.17, 1.54);
      for (const a of sides)
        for (const b of sides) {
          const w = a > 0 ? 1.05 : 1.92;
          rod(navy, x + a * 1.05, w * 0.48, z + b * 0.92, w, 0.5, w, PI / 2);
          rod(brass, x + a * 1.05, w * 0.48, z + b * 1.17, w * 0.58, 0.11, w * 0.58, PI / 2);
        }
      for (const a of sides) {
        box(oak, a * (R - 0.7), 0.44, 0, 0.86, 0.72, 3.14);
        for (let j = 0; j < 11; j++) orb(brass, a * (R - 0.7) + sin(j) * 0.24, 0.79, j * 0.25 - 1.23, 0.23);
      }
    }
    if (k === 'swap') {
      for (let j = 6; j < L; j += 6) {
        if (abs(focus + j) > 28 || j % 18 === 0) continue;
        for (let a of sides) {
          const x = a * R;
          box(navy, x, 0.94, -j, 0.92, 2.12, 1.72);
          rod(steel, x, 2, -j, 1.35, 0.21);
          for (let i = 0; i < 8; i++) {
            const v = t * 2 + (i * PI) / 4;
            box(brass, x + 0.63 * sin(v), 2.12, -j + 0.63 * cos(v), 0.24, 0.26, 0.36, 0, v);
          }
          rod(navy, x, 2.19, -j, 0.83, 0.24);
          for (let i = 0; i < 12; i++) box(steel, x - a * i * 0.81, 0.15, -j, 0.47, 0.16, 1.12);
        }
      }
    }
    if (k === 'den')
      for (let a of sides)
        for (let i = 0; i < 4; i++) {
          const x = a * (R - 0.57),
            z = -R + 2 + i * 5;
          rod(oak, x, 1.25, z, 0.52, 2.54);
          for (let j = 0; j < 3; j++) rod(brass, x, 2.32 + j * 0.14, z, 0.71 + 0.18 * j, 0.14);
          for (let j = 0; j < 4; j++)
            spark(
              j % 2 ? brass : coral,
              x + 0.23 * sin(j + t),
              2.89 + 0.3 * cos(t * 9 + j),
              z,
              0.39,
              0.88 + 0.22 * sin(t * 8 + j),
              0.36,
            );
        }
    if (k === 'highway')
      for (let j = 0; j < L; j += 9) {
        if (abs(j + focus) > 29) continue;
        for (let s of sides) {
          const x = s * (R + 0.34);
          if (put('light_curved', x, 0, -j, 4, (-s * PI) / 2)) continue;
          rod(navy, x, 2, -j, 0.19, 4);
          box(steel, x - s * 0.57, 4, -j, 1.3, 0.19, 0.36);
          light(ivory, x - s * 1.12, 3.88, -j, 0.54, 0.15, 0.36);
        }
        for (let i = -3; i <= 3; i++) box(ivory, i * 0.65, 0.061, -j - 4.5, 0.44, 0.024, 5.68);
      }
    if (k === 'stalls') {
      for (let s of sides) {
        put('tree_snow_a', s * 8.85, 0, -7, 4.52);
        put('snowman_hat', s * 7.58, 0, 6, 2.37);
      }

      for (let a of sides)
        for (let i = -3; i <= 3; i++) {
          const z = i * 3,
            x = a * (R + 0.26);
          rod(navy, x, 1.89, z, 0.21, 3.84);
          ring(i % 2 ? ivory : coral, x, 2, z, 1.52, 1.52, 1.52, 0, PI / 2);
          for (let j = 0; j < 8; j++) {
            const b = (j * PI) / 4;
            orb(j % 2 ? coral : ivory, x, 2 + 0.6 * cos(b), z + 0.6 * sin(b), 0.38, 0.59, 0.57, b);
          }
          light(ivory, x, 3.76, z, 0.62, 0.22, 0.55);
        }
      for (let a of sides)
        for (let i = 0; i < 5; i++)
          box(i % 2 ? coral : ivory, a * (R - 0.44), 0.22, 2 * i - 4, 0.6, 0.42, 1.86);

      const a = (r.t - r.meta.wave) / 1000;
      if (a > -0.58 && a < 1.4)
        for (let j = 0; j < 42; j++)
          orb(
            j % 3 ? cyan : ivory,
            (j / 21 - 1) * R,
            0.38 + sin(t * 12 + j) * 0.26,
            a * R * 1.8 + sin(j),
            1.85,
            1.16,
            2.1,
          );
    }
    if (k === 'vault' && r.meta.route) halo(green, r.meta.route.x, 0.1, r.meta.route.z, 4 + sin(t * 6));
  }
  function barrel(x, y, z) {
    if (put('barrel', x, y, z, 1.42, 0, 1.13, 1.11)) return;
    lathe('keg', [
      [0, 0],
      [0.52, 0],
      [0.63, 0.72],
      [0.52, 1.43],
      [0, 1.43],
    ])(oak, x, y, z, 1);
    for (let h of [0.2, 1.2]) rod(navy, x, y + h, z, 1.17, 0.14);
    rod(brass, x + 0.22, y + 1.45, z, 0.22, 0.08);
  }
  function held(p, r, t, poses) {
    const { x, y, z } = p.hand || { x: p.x, y: p.alt + 1, z: p.z },
      h = p.h;
    if (k === 'jets' && p.speed > 0.2) {
      let trail = exhaust.get(p.slot) || [];
      if (trail.length && Math.hypot(trail[0].x - p.x, trail[0].z - p.z) > 5) trail = [];
      if (!trail.length || t - trail[0].time > 0.06)
        trail.unshift({ x: p.x - 1.6 * sin(h), z: p.z - 1.6 * cos(h), time: t });
      trail.length = min(11, trail.length);
      exhaust.set(p.slot, trail);
      for (const u of trail) {
        const dt = t - u.time;
        if (dt >= 0.66) continue;
        orb(
          dt < 0.16 ? brass : ivory,
          u.x,
          0.32 + dt * 0.45,
          u.z,
          (p.boost > r.t ? 0.74 : 0.41) * (1 - dt / 0.66),
        );
      }
    }
    if (p.bomb) {
      const e = r.events.find((e) => e.type === 'pass' && e.to === p.slot && r.t - e.t < 340),
        a = e ? (r.t - e.t) / 340 : 1,
        from = e && poses.find((q) => q.slot === e.slot)?.hand;
      const X = x + 0.24 * sin(h) + (1 - a) * ((from?.x ?? e?.x ?? x) - x),
        Z = z + 0.24 * cos(h) + (1 - a) * ((from?.z ?? e?.z ?? z) - z),
        Y = y + 0.1 + sin(a * PI) * 0.87;
      const hot = p.bomb < 0 || p.bomb <= 6;
      orb(hot && sin(24 * t) > 0 ? coral : navy, X, Y, Z, hot ? 1.07 : 0.97);
      rod(brass, X, Y + 0.42, Z, 0.29, 0.22);
      halo(coral, X, Y, Z, 0.89);
      bend(
        'wick',
        [
          [0, 0, 0],
          [0, 0.22, 0],
          [0.19, 0.36, 0],
          [0.31, 0.29, 0],
        ],
        0.042,
      )(ivory, X, Y + 0.43, Z, 1);
      for (let i = 0; i < 6; i++)
        spark(
          i % 2 ? brass : coral,
          X + 0.31 + 0.15 * sin(t * 23 + i),
          Y + 0.76 + 0.16 * cos(t * 29 + i),
          Z + 0.1 * sin(i),
          0.14,
        );
      halo(coral, p.x, 0.09, p.z, 2.25 + (hot ? 0.51 : 0.12) * sin(t * 15));
    }

    if (p.bag) {
      const f = 0.63 + p.bag * 0.028;
      lathe('purse', [
        [0, -1],
        [0.46, -0.86],
        [0.5, -0.49],
        [0.11, -0.05],
        [0.21, 0.14],
        [0, 0.14],
      ])(k === 'den' ? brass : 0x41bf91, x, y, z, f);
      rod(oak, x, y - 0.06, z, 0.26, 0.1);
      spark(ivory, x, y - 0.54 * f, z + 0.44 * f, 0.29);
    }
    if (k === 'rubble') {
      const a = p.arc ?? 0.4,
        b = p.swing && r.t - p.swing < 1150 ? p.aim : p.h,
        dx = sin(a) * sin(b),
        dz = sin(a) * cos(b),
        dy = cos(a);
      rod(oak, x + 0.45 * dx, y + 0.45 * dy, z + 0.45 * dz, 0.14, 1.75, 0.14, a, b);
      for (const s of [-1, 0, 1])
        box(
          s ? navy : brass,
          x + 1.23 * dx + s * 0.42 * cos(b),
          y + 1.23 * dy,
          z + 1.23 * dz - s * 0.42 * sin(b),
          s ? 0.39 : 0.54,
          s ? 0.64 : 0.56,
          0.59,
          a,
          b,
        );
    }
  }
  function battery(x, y, z, f) {
    rod(navy, x, y, z, 0.62 * f, 1.18 * f);
    rod(green, x, y, z, 0.64 * f, 0.64 * f);
    rod(brass, x, y + 0.64 * f, z, 0.28 * f, 0.18 * f);
  }
  return {
    surroundings,
    held,
    battery,
    shadow,
    barrel,
    food,
    bend,
    lathe,
    dispose() {
      for (const resource of resources) resource.dispose();
    },
  };
}
