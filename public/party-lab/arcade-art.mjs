// Locally baked CC0 meshes. See docs/KEKIPOLY-ARCADE-ASSETS.md.
// Decode only the collections used in this arena. Keep immutable source modules in the browser cache.
const sets = {
  color: 'salon grocer',
  luck: 'altar keep',
  glass: 'keep altar',
  balance: 'forge keep',
  ice: 'alpine',
  fishing: 'lake farm',
  monster: 'city roads',
  convoy: 'dune',
  fuse: 'sea',
  market: 'grocer salon',
  rubble: 'dune city',
  coop: 'farm hens',
  highway: 'roads city',
  polarity: 'forge',
  stalls: 'forge alpine',
  jets: 'forge',
  vault: 'city roads salon',
  swap: 'forge',
  den: 'dragon altar',
};
const { sin, cos, PI } = Math;
async function decode(T, [n, w, h, d, str]) {
  const raw = Uint8Array.from(atob(str), (s) => s.charCodeAt(0));
  const buf = await new Response(
    new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer();
  const view = new DataView(buf),
    p = new Float32Array(n * 3),
    colors = new Float32Array(n * 3),
    color = new T.Color();
  for (let i = 0; i < n; i++) {
    const j = i * 6,
      k = n * 6 + i * 3;
    p[i * 3] = ((view.getUint16(j, true) / 65535 - 0.5) * w) / h;
    p[i * 3 + 1] = view.getUint16(j + 2, true) / 65535;
    p[i * 3 + 2] = ((view.getUint16(j + 4, true) / 65535 - 0.5) * d) / h;
    color
      .setRGB(...[0, 1, 2].map((a) => view.getUint8(k + a) / 255), T.SRGBColorSpace)
      .toArray(colors, i * 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(p, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(buf.slice(n * 9)), 1));
  geo.computeVertexNormals();
  return { geo, w: w / h, d: d / h };
}
export function gallery(T, scene, kind) {
  const batches = new Map(),
    mat = new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.72,
      side: T.DoubleSide,
    });
  const dummy = new T.Object3D(),
    tint = new T.Color();
  let closed = false;
  async function load(pack) {
    const { default: data } = await import('./arcade/' + pack + '.mjs?v=arc3');
    for (const [name, spec] of Object.entries(data)) {
      if (closed) return;
      const row = await decode(T, spec);
      if (closed) {
        row.geo.dispose();
        return;
      }
      const cap = name === 'dragon_evolved' ? 1 : name === 'chicken' ? 68 : 48;
      const m = (row.mesh = new T.InstancedMesh(row.geo, mat, cap));
      m.name = 'Arcade / ' + name;
      m.count = 0;
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(m);
      batches.set(name, row);
    }
  }
  if (typeof DecompressionStream !== 'undefined')
    for (const pack of sets[kind]?.split(' ') || []) load(pack).catch((e) => console.warn('Arcade', pack, e));
  function begin() {
    for (const { mesh } of batches.values()) mesh.count = 0;
  }
  function place(
    name,
    x,
    y,
    z,
    height,
    yaw = 0,
    width = 0,
    depth = 0,
    color = 0xffffff,
    roll = 0,
    pitch = 0,
  ) {
    const row = batches.get(name);
    if (!row || row.mesh.count >= row.mesh.instanceMatrix.count) return false;
    const { mesh, w, d } = row;
    dummy.position.set(x, y, z);
    dummy.scale.set(width ? width / w : height, height, depth ? depth / d : height);
    dummy.rotation.set(pitch, yaw, roll, 'YXZ');
    dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count, dummy.matrix);
    mesh.setColorAt(mesh.count++, tint.set(color).multiplyScalar(name.startsWith('building_') ? 1.55 : 1));
    return true;
  }
  function commit() {
    for (const { mesh } of batches.values())
      if (mesh.count) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
  }
  // Deform the wings about the shoulders and curl the tail independently of breathing.
  function dragon(o, t, bell) {
    const row = batches.get('dragon_evolved');
    if (!row) return false;
    const p = row.geo.attributes.position;
    row.original ??= p.array.slice();
    const awake = o.awake ? Math.min(1, (bell - o.awake) / 1400) : 0,
      alert = o.mode === 'search' || o.mode === 'alert';
    const spread = 0.28 + 0.72 * awake,
      beat = sin(t * (awake ? 6 : 2));
    for (let j = 0; j < p.count; j++) {
      const i = 3 * j,
        x = row.original[i],
        y = row.original[i + 1],
        z = row.original[i + 2],
        wing = Math.max(0, Math.abs(x) - 0.285),
        tail = Math.max(0, -z - 0.2);
      const eye =
        z > 0.06 && y > 0.65 && y < 0.8 && Math.abs(x) < 0.2 && row.geo.attributes.color.getX(j) < 0.04;
      const lid = eye ? (y - 0.72) * (1 - awake) * (alert ? 0.55 : 0.93) : 0;
      p.setXYZ(
        j,
        x + tail * 0.55 * sin(t * 2 + z * 5),
        y - lid + wing * (beat * spread - 0.33) + Math.max(0, y - 0.55) * (0.06 * beat - (1 - awake) * 0.24),
        z,
      );
    }
    p.needsUpdate = true;
    return place(
      'dragon_evolved',
      o.x,
      0.04,
      o.z,
      2.56 + awake * 1.81 + (alert ? 0.33 : 0) + beat * 0.12,
      o.h,
      5.28 + awake * 0.88,
      3.9,
      awake ? 0xffb0a0 : 0xfffaff,
      o.mode === 'rage' ? beat * 0.07 : 0,
      o.mode === 'wind' ? -0.36 : 0,
    );
  }
  function dispose() {
    closed = true;
    for (const { mesh, geo } of batches.values()) {
      mesh.removeFromParent();
      mesh.dispose();
      geo.dispose();
    }
    mat.dispose();
    batches.clear();
  }
  return { place, begin, commit, dispose, dragon, has: (n) => batches.has(n) };
}

// Individually drawn textile, mosaic and mechanical inlays. Kept away from interactive surfaces.
export function inlay(T, parent, kind, width, depth, x, y, z) {
  const c = document.createElement('canvas');
  c.width = c.height = 768;
  const ctx = c.getContext('2d');
  ctx.translate(384, 384);
  const colors = {
    balance: ['#281d41', '#683c49', '#fac36a'],
    ice: ['#c5f2ff', '#558ab9', '#ecffff'],
    color: ['#182e38', '#416067', '#b3a28b'],
    luck: ['#451535', '#942d52', '#ffa968'],
    jets: ['#1c284a', '#394971', '#5efaff'],
    polarity: ['#16283d', '#394b5d', '#92cbdf'],
    stalls: ['#104263', '#2f8296', '#ffda95'],
    swap: ['#2b1e51', '#443680', '#9b95ff'],
  }[kind];
  const [a, b, g] = colors,
    rect = ['color', 'luck', 'swap'].includes(kind);
  const grad = ctx.createRadialGradient(0, 0, 30, 0, 0, 488);
  grad.addColorStop(0, b);
  grad.addColorStop(1, a);
  ctx.fillStyle = grad;
  ctx.fillRect(-384, -384, 768, 768);
  ctx.strokeStyle = g;
  ctx.lineWidth = 2;
  if (rect) {
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        ctx.save();
        ctx.translate(i * 88 + (j % 2) * 44, j * 44);
        ctx.rotate(PI / 4);
        ctx.globalAlpha = 0.18;
        ctx.strokeRect(-31, -31, 62, 62);
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = g;
        ctx.fillRect(-13, -13, 26, 26);
        ctx.restore();
      }
    for (let i of [340, 352, 368]) ctx.strokeRect(-i, -i, i * 2, i * 2);
  } else {
    for (let i = 0; i < 24; i++) {
      ctx.rotate(PI / 12);
      ctx.globalAlpha = 0.29;
      ctx.beginPath();
      ctx.moveTo(0, 78);
      ctx.lineTo(0, 363);
      ctx.stroke();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = g;
      ctx.fillRect(-5, 325, 10, 24);
      ctx.beginPath();
      ctx.moveTo(-28, 267);
      ctx.lineTo(0, 306);
      ctx.lineTo(28, 267);
      ctx.stroke();
      if (kind === 'ice')
        for (let j = 0; j < 4; j++) {
          ctx.beginPath();
          ctx.moveTo(0, 140 + 26 * j);
          ctx.lineTo(18, 157 + j * 26);
          ctx.stroke();
        }
    }
    for (const r of [55, 68, 169, 173, 312, 318, 360, 370]) {
      ctx.globalAlpha = 0.57;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 2 * PI);
      ctx.stroke();
    }
  }
  for (let j = 0; j < 13000; j++) {
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = j % 2 ? g : a;
    ctx.fillRect(384 * sin(j * 931), 384 * cos(j * 59), 2, 1);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const obj = new T.Mesh(
    rect ? new T.PlaneGeometry(width, depth) : new T.CircleGeometry(width / 2, 96),
    new T.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0.12 }),
  );
  obj.position.set(x, y, z);
  obj.rotation.x = -PI / 2;
  parent.add(obj);
  return {
    obj,
    dispose() {
      obj.removeFromParent();
      tex.dispose();
      obj.geometry.dispose();
      obj.material.dispose();
    },
  };
}

export function auditorium(T, scene, kind) {
  const hall = gallery(T, scene, kind),
    put = hall.place;
  const carpet =
    kind === 'color'
      ? inlay(T, scene, kind, 16, 14, 0, 0.088, 1.4)
      : kind === 'luck'
        ? inlay(T, scene, kind, 14.8, 6.2, 0, 0.055, 2.1)
        : null;
  function update(t) {
    hall.begin();
    for (const s of [-1, 1]) {
      if (kind === 'color') {
        put('bookcase_open', s * 6, 0.12, -4.8, 4.63, 0, 3, 1.05, 0x806a57);
        for (let i = 0; i < 3; i++) {
          put('potted_plant', s * (5.3 + i * 0.7), 0.12, -3.84, 1.75 + 0.68 * sin(i * 2));
          for (let j = 0; j < 3; j++)
            put(
              ['apple', 'banana', 'strawberry'][j],
              s * (5.12 + i * 0.81),
              1.38 + j * 1.13,
              -4.36,
              0.55,
              0,
              0.48,
              0.44,
            );
        }
        put('desk', s * 6, 0.1, 1, 1.44, -s * 0.38, 3.12, 1.39, 0xae8263);
        put('potted_plant', s * 6.8, 1.54, 0.8, 1.04);
      } else if (kind === 'luck') {
        put('column_large', s * 7.32, 0.12, -4, 4.84);
        put('fire_basket', s * 6.94, 0.12, -1.1, 1.48);
        put('chest', s * 6.65, 0.12, 2.85, 1.28, -s * 0.78);
        put('flag_banner_long', s * 6.92, 2.6, -5.47, 2.8, 0, 1.32, 0.31);
        for (let j = 0; j < 3; j++)
          put('candle_multiple', s * (6.34 + j * 0.37), 0.15, 1.86, 0.56 + 0.16 * sin(j + t));
      } else if (kind === 'glass') {
        for (let j = 0; j < 5; j++) {
          const x = s * (6.2 + (j % 2) * 0.54),
            z = 1 - j * 5.3;
          put('tower_hexagon_mid', x, -5.8, z, 5.4, 0, 2.72, 2.72);
          put('tower_hexagon_top', x, -0.4, z, 0.95, 0, 3.24, 3.24);
          put('tower_hexagon_roof', x, 0.55, z, 2.9, 0, 3.14, 3.14, 0x8fcbff);
          put(
            'rock_crystals',
            s * 4.74,
            -0.6,
            z - 1.67,
            1.48 + 0.19 * sin(t + j),
            t * 0.13,
            1.2,
            1.32,
            0x76eeff,
          );
        }
      } else if (kind === 'balance') {
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 8 + t * 0.08,
            x = s * 9.7 * sin(a),
            z = s * 9.7 * cos(a);
          put('machine_generator_large', x, -3.7, z, 2.59, a, 2.87, 2.6, 0xffbe88);
          put('flag_banner_long', x, -6, z, 2.55, a, 1.42, 0.3);
        }
      } else if (kind === 'ice') {
        for (let j = 0; j < 11; j++) {
          const a = (j * PI) / 11,
            r = 12.25 + sin(j * 2);
          put(
            j % 4 ? 'tree_snow_a' : 'snowman_hat',
            s * r * cos(a),
            -0.55,
            s * r * sin(a),
            j % 4 ? 4.5 : 2.6,
            -s * 0.54,
          );
        }
        put('sled', s * 9.75, -0.48, 1.2, 1.1, s * 0.65, 1.37, 2.52);
      }
    }
    hall.commit();
  }
  return {
    update,
    dispose() {
      hall.dispose();
      carpet?.dispose();
    },
  };
}
