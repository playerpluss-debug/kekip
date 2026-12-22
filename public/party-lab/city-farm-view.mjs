// Low-poly orchard kit. Plant parts share geometry and are batched by 6x6 patch.
import * as T from '/vendor/three/0.170.0/build/three.module.js';
const tau = Math.PI * 2;
function leafGeometry() {
  const v = [],
    idx = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6,
      w = 0.5 * Math.pow(Math.sin(Math.PI * t), 0.72),
      y = 0.32 * Math.sin(Math.PI * t);
    v.push(-w, y, t, 0, y + w * 0.24, t, w, y, t);
    if (i) {
      const a = 3 * i;
      for (let k = a; k < a + 2; k++) idx.push(k - 3, k, k + 1, k - 3, k + 1, k - 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const lathe = (rows) =>
  new T.LatheGeometry(
    rows.map((p) => new T.Vector2(...p)),
    10,
  );
export function createFields(parent, clock) {
  const shapes = {
    leaf: leafGeometry(),
    bud: new T.IcosahedronGeometry(0.5, 1),
    clod: new T.DodecahedronGeometry(0.5),
    stalk: new T.CylinderGeometry(0.38, 0.5, 1, 6),
    soil: new T.BoxGeometry(),
    root: lathe([
      [0, -0.6],
      [0.14, -0.34],
      [0.45, 0.18],
      [0.44, 0.34],
      [0.28, 0.46],
      [0, 0.44],
    ]),
    bulb: lathe([
      [0, -0.44],
      [0.35, -0.34],
      [0.51, -0.04],
      [0.45, 0.24],
      [0.21, 0.39],
      [0.08, 0.65],
      [0, 0.7],
    ]),
  };
  const plain = new T.MeshLambertMaterial(),
    breeze = new T.MeshLambertMaterial({ side: T.DoubleSide });
  breeze.onBeforeCompile = (s) => {
    s.uniforms.season = clock;
    s.vertexShader =
      'uniform float season;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
 vec4 worldPart=instanceMatrix*vec4(transformed,1.);
 worldPart.x+=sin(season*1.9+worldPart.x*1.3+worldPart.z)*.024*max(0.,worldPart.y);
 vec4 mvPosition=modelViewMatrix*worldPart;
 gl_Position=projectionMatrix*mvPosition;`,
      );
  };
  const batches = new Map(),
    dummy = new T.Object3D();
  function rebuild(key, cells) {
    const old = batches.get(key);
    if (old) {
      old.children.forEach((o) => o.dispose());
      parent.remove(old);
      batches.delete(key);
    }
    if (!cells.length) return;
    const group = new T.Group(),
      parts = new Map();
    let x, z, angle;
    function add(shape, color, dx, h, dz, w, b, d, rx = 0, ry = 0, rz = 0, moving = true) {
      const id = shape + Number(moving);
      if (!parts.has(id)) parts.set(id, { shape, moving, items: [] });
      dummy.position.set(x + dx, h, z + dz);
      dummy.scale.set(w, b, d);
      dummy.rotation.set(rx, ry, rz, 'YXZ');
      dummy.updateMatrix();
      parts.get(id).items.push([dummy.matrix.clone(), new T.Color(color)]);
    }
    function leaves(n, height, width, length, lift, shade = 0x48944d, ox = 0, oz = 0) {
      for (let i = 0; i < n; i++)
        add(
          'leaf',
          i % 2 ? shade : 0x89bf45,
          ox,
          height + i * 0.003,
          oz,
          width,
          length,
          length,
          -lift - 0.11 * Math.sin(i),
          angle + (i * tau) / n,
        );
    }
    for (const item of cells) {
      const { cell, stage, wet, neighbors } = item;
      x = item.x;
      z = item.y;
      angle = Math.sin(x * 712 + z * 101) * 3;
      const base = wet ? 0x55354a : 0x94533a,
        ridge = wet ? 0x71434a : 0xba7044;
      const [l, r, u, v] = neighbors;
      add(
        'soil',
        base,
        (r - l) * 0.035,
        0.019,
        (v - u) * 0.035,
        0.86 + (r + l) * 0.07,
        0.045,
        0.86 + (u + v) * 0.07,
        0,
        0,
        0,
        false,
      );
      for (let j = -2; j <= 2; j++) {
        add('bud', j % 2 ? ridge : base, j * 0.18, 0.049, 0, 0.22, 0.094, 1.06, 0, 0, 0, false);
        for (const side of [-1, 1]) {
          const size = 0.12 + 0.046 * Math.sin(j * 48 + angle);
          if (!(side > 0 ? v : u))
            add('clod', ridge, j * 0.18, 0.042, side * 0.42, size * 1.6, 0.105, size, 0, j, 0, false);
          if (!(side > 0 ? r : l))
            add('clod', base, side * 0.42, 0.048, j * 0.18, size, 0.118, size * 1.8, 0, j, 0, false);
        }
      }
      if (!cell.crop) continue;
      const crop = FarmCatalog.crops[cell.crop],
        id = crop.id,
        ripe = stage === 4,
        color = ripe ? crop.color : 0x98c448;
      if (!stage) {
        for (let j = -1; j < 2; j++)
          add('bud', 0xffce84, 0.14 * j, 0.104, Math.sin(j) * 0.09, 0.075, 0.065, 0.105, 0, j);
        continue;
      }
      const tall = ['corn', 'sunflower', 'wheat', 'tomato', 'cucumber'].includes(id);
      const h = [0, 0.15, 0.3, tall ? 0.74 : 0.34, tall ? 0.98 : 0.42][stage] * (1 + angle * 0.022);
      const stem = (a, b, r = 0.035) => add('stalk', 0x478944, a, b / 2 + 0.075, 0, r, b, r);
      if (stage === 1) {
        stem(0, h);
        leaves(2, h + 0.05, 0.105, 0.19, 0.4);
        continue;
      }
      if (id === 'wheat') {
        for (let j = -2; j <= 2; j++) {
          const a = j * 0.124,
            b = h * (0.87 + 0.08 * Math.sin(angle + j));
          stem(a, b, 0.023);
          leaves(2, b * 0.48, 0.062, 0.26, 0.85, 0x9bb940, a);
          if (stage > 2)
            for (let n = 0; n < 5; n++)
              add(
                'bud',
                n % 2 && ripe ? 0xffda71 : color,
                a + (n % 2 ? 1 : -1) * 0.026,
                b + n * 0.054,
                0,
                0.082,
                0.145,
                0.075,
                0,
                0,
                n % 2 ? -0.36 : 0.36,
              );
        }
      } else if (id === 'corn') {
        stem(0, h, 0.095);
        for (let j = 0; j < stage + 2; j++)
          add(
            'leaf',
            j % 2 ? 0x539331 : 0x86bb34,
            0,
            0.16 + j * h * 0.12,
            0,
            0.17,
            0.42,
            0.47,
            -0.72,
            angle + j * 2.4,
          );
        if (stage > 2) {
          for (let j = 0; j < 5; j++)
            add('stalk', 0xeec463, 0, h + 0.15, 0, 0.024, 0.29, 0.024, 0, j * 1.26, 0.37);
          for (const s of [-1, 1]) {
            add('bud', color, 0.112 * s, h * 0.69, 0.02, 0.17, 0.45, 0.17, 0, 0, -s * 0.34);
            leaves(3, h * 0.52, 0.112, 0.29, 1.15, 0x679837, 0.09 * s);
            if (ripe)
              for (let k = 0; k < 4; k++)
                add(
                  'bud',
                  0xffec86,
                  s * (0.095 + 0.016 * k),
                  h * 0.64 + 0.045 * k,
                  0.095,
                  0.044,
                  0.042,
                  0.044,
                );
          }
        }
      } else if (id === 'sunflower') {
        stem(0, h, 0.068);
        leaves(4, h * 0.53, 0.21, 0.41, 0.31);
        if (stage >= 3) {
          for (let n = 0; n < 14; n++) {
            const a = (n * tau) / 14;
            add(
              'bud',
              n % 2 && ripe ? 0xffd143 : color,
              Math.cos(a) * 0.22,
              h + 0.15 + Math.sin(a) * 0.22,
              0.05,
              0.225,
              0.12,
              0.096,
              0,
              0,
              a,
            );
          }
          add('bud', 0x703722, 0, h + 0.15, 0.092, 0.365, 0.365, 0.16);
          for (let i = 0; i < 9; i++)
            add(
              'bud',
              0xc58037,
              0.11 * Math.sin(i * 0.698),
              h + 0.15 + 0.11 * Math.cos(i * 0.698),
              0.16,
              0.042,
              0.045,
              0.042,
            );
        }
      } else if (id === 'lettuce') {
        for (let i = 0; i < stage; i++)
          leaves(
            6,
            0.104 + i * 0.035,
            0.31 - i * 0.025,
            0.28 + stage * 0.044 - i * 0.046,
            0.06 + i * 0.37,
            i % 2 ? 0xb8db46 : 0x59a955,
          );
      } else if (['pumpkin', 'watermelon'].includes(id)) {
        leaves(stage + 2, 0.11, 0.28, 0.51, 0.12);
        if (stage >= 3) {
          const b = ripe ? 0.31 : 0.155;
          if (id === 'pumpkin') {
            for (let j = 0; j < 9; j++)
              add(
                'bud',
                j % 2 && ripe ? 0xffa322 : color,
                Math.cos((j * tau) / 9) * b * 0.59,
                b,
                0.59 * b * Math.sin((j * tau) / 9),
                b,
                b * 1.59,
                b,
              );
            add('stalk', 0x517532, 0.02, 1.91 * b, 0, 0.086, 0.156, 0.086, 0, 0, -0.34);
          } else {
            add('bud', color, 0, b, 0, b * 2.28, b * 1.7, b * 1.7);
            for (let j = -2; j <= 2; j++)
              add(
                'bud',
                0x285d43,
                j * b * 0.38,
                b,
                0,
                0.055,
                b * 1.78 * Math.sqrt(1 - 0.11 * j * j),
                b * 1.78 * Math.sqrt(1 - 0.11 * j * j),
              );
          }
        }
      } else if (['onion', 'potato', 'carrot'].includes(id)) {
        for (let j = -1; j <= 1; j++) {
          const a = 0.235 * j,
            oz = 0.089 * Math.cos(j * 3);
          if (stage > 2)
            add(
              id === 'onion' ? 'bulb' : id === 'carrot' ? 'root' : 'clod',
              color,
              a,
              ripe ? 0.162 : 0.089,
              oz,
              0.218,
              id === 'carrot' ? 0.36 : 0.24,
              0.21,
              0,
              angle,
              j * 0.17,
            );
          leaves(
            id === 'carrot' ? 6 : 4,
            stage > 2 ? 0.245 : 0.092,
            id === 'onion' ? 0.048 : id === 'carrot' ? 0.078 : 0.15,
            h,
            id === 'potato' ? 0.41 : 1.1,
            0x397c45,
            a,
            oz,
          );
        }
      } else {
        const berry = id === 'strawberry';
        stem(0, h, 0.049);
        for (let n = 0; n < stage; n++)
          leaves(3, 0.116 + n * h * 0.195, berry ? 0.174 : 0.146, 0.34 - n * 0.024, 0.28, 0x257749);
        if (id === 'cucumber') add('stalk', 0xb0804e, -0.08, 0.54, 0, 0.04, 1.02, 0.04);
        if (stage > 2)
          for (let j = 0; j < 4; j++) {
            const a = (j * tau) / 4 + angle,
              dx = Math.cos(a) * 0.23,
              dz = Math.sin(a) * 0.23,
              b = h * (0.53 + j * 0.112) + 0.052;
            if (!ripe) {
              for (let n = 0; n < 5; n++)
                add(
                  'bud',
                  berry ? 0xfff1d5 : 0xffd364,
                  dx + Math.sin(n * 1.26) * 0.052,
                  b,
                  dz + Math.cos(n * 1.26) * 0.052,
                  0.093,
                  0.066,
                  0.093,
                );
              continue;
            }
            if (berry) {
              add('root', color, dx, b, dz, 0.177, 0.212, 0.177);
              for (let n = 0; n < 3; n++)
                add(
                  'bud',
                  0xffdb82,
                  dx + 0.056 * Math.cos(n * 2),
                  b,
                  dz + 0.068 * Math.sin(n * 2),
                  0.022,
                  0.034,
                  0.022,
                );
            } else if (id === 'tomato') {
              for (let n = 0; n < 4; n++)
                add(
                  'bud',
                  color,
                  dx + 0.034 * Math.sin(n * 1.57),
                  b,
                  dz + 0.034 * Math.cos(n * 1.57),
                  0.194,
                  0.224,
                  0.194,
                );
            } else add('bud', 0x3b8b32, dx, b, dz, 0.124, 0.426, 0.124, 0, 0, 0.26 * Math.sin(j));
            leaves(4, b + 0.095, 0.047, 0.092, -0.18, 0x3b7927, dx, dz);
          }
      }
      if (ripe) add('bud', 0xffeb82, 0.3, h + 0.27, 0.1, 0.064, 0.147, 0.064);
    }
    for (const { shape, moving, items } of parts.values()) {
      const mesh = new T.InstancedMesh(shapes[shape], moving ? breeze : plain, items.length);
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    parent.add(group);
    batches.set(key, group);
  }
  const cursor = new T.Mesh(
    new T.RingGeometry(0.45, 0.49, 4, 1, Math.PI / 4),
    new T.MeshBasicMaterial({
      color: 0xffdb78,
      transparent: true,
      opacity: 0.91,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  cursor.renderOrder = -1;
  cursor.rotation.x = -Math.PI / 2;
  cursor.scale.setScalar(1.5);
  parent.add(cursor);
  const outlines = [cursor];
  for (let i = 1; i < 12; i++) {
    const item = cursor.clone();
    item.material = cursor.material.clone();
    parent.add(item);
    outlines.push(item);
  }
  const drops = new T.InstancedMesh(shapes.bud, new T.MeshBasicMaterial(), 768);
  drops.frustumCulled = false;
  parent.add(drops);
  let stamp = -1,
    last = 0,
    signature = new Map();
  return function update(view, time) {
    for (const item of outlines) item.visible = false;
    drops.count = 0;
    if (!view) {
      for (const k of signature.keys()) rebuild(k, []);
      signature.clear();
      stamp = -1;
      return;
    }
    if (view.stamp !== stamp || time - last > 1000) {
      last = time;
      stamp = view.stamp;
      const chunks = new Map(),
        next = new Map();
      for (const [key, cell] of Object.entries(view.cells)) {
        if (!cell.soil) continue;
        const [x, y] = key.split(',').map(Number),
          region = (x >> 0) - (x % 6) + ':' + Math.floor(y / 6);
        const neighbors = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ].map(([a, b]) => Number(!!view.cells[x + a + ',' + (y + b)]?.soil));
        const { stage = 0, wet = false } = FarmCatalog.status(cell, view.now) || {};
        if (!chunks.has(region)) chunks.set(region, []);
        chunks.get(region).push({ cell, x, y, neighbors, stage, wet });
        next.set(
          region,
          (next.get(region) || '') +
            key +
            '/' +
            cell.rev +
            '/' +
            cell.crop +
            '/' +
            stage +
            wet +
            neighbors.join('') +
            ';',
        );
      }
      for (const key of new Set([...signature.keys(), ...next.keys()]))
        if (signature.get(key) !== next.get(key)) rebuild(key, chunks.get(key) || []);
      signature = next;
    }
    if (view.cursor) {
      (view.cursor.targets || [view.cursor]).forEach((target, i) => {
        const item = outlines[i];
        item.visible = true;
        item.position.set(target.x, 0.128, target.y);
        item.material.color.set(target.valid ? (i ? 0x8fffd8 : 0xffda68) : 0xff6063);
        item.material.opacity = (target.valid ? 0.87 : 0.57) + 0.1 * Math.sin(time * 0.007);
      });
    }
    for (const effect of view.fx)
      for (const q of effect.targets || [effect]) {
        const a = effect.targets ? { ...effect, x: q.x, y: q.y } : effect;
        const f = (time - a.at) / 530;
        if (f < 0 || f > 1) continue;
        const water = a.kind === 'water' || a.kind === 'fill',
          harvest = a.kind === 'harvest';
        for (let i = 0; i < (water ? 24 : 16) && drops.count < 768; i++) {
          if (water && i >= 16) {
            const spread = Math.max(0, (f - 0.4) * 1.7),
              angle = i * 2.4;
            if (!spread) continue;
            dummy.position.set(
              a.x + 0.31 * spread * Math.cos(angle),
              0.12 + 0.22 * Math.sin(spread * Math.PI),
              a.y + 0.31 * spread * Math.sin(angle),
            );
            dummy.scale.setScalar(0.05 * (1 - spread));
            dummy.updateMatrix();
            const index = drops.count++;
            drops.setMatrixAt(index, dummy.matrix);
            drops.setColorAt(index, new T.Color(0xc6fcff));
            continue;
          }
          const t = water ? f * 1.6 - i / 20 : f;
          if (t < 0 || t > 1) continue;
          const theta = i * 2.4,
            r = (water ? 0.12 : 0.37) * t;
          const mix = water ? (a.kind === 'fill' ? 1 - t : t) : 1;
          const ox = a.ax + (a.nozzle?.x || 0),
            oz = a.ay + (a.nozzle?.y || 0);
          const height = water
            ? ((a.nozzle?.h || 0.85) - 0.13) * (1 - mix * mix)
            : Math.sin(t * Math.PI) * (0.28 + (i % 4) * 0.085);
          dummy.position.set(
            ox + (a.x - ox) * mix + Math.cos(theta) * r,
            0.13 + height,
            oz + (a.y - oz) * mix + Math.sin(theta) * r,
          );
          dummy.scale
            .set(harvest ? 0.076 : 0.043, water ? 0.115 : harvest ? 0.12 : 0.057, harvest ? 0.02 : 0.043)
            .multiplyScalar(1 - t * 0.55);
          dummy.rotation.set(0, theta, t * 3);
          dummy.updateMatrix();
          const n = drops.count++;
          drops.setMatrixAt(n, dummy.matrix);
          drops.setColorAt(
            n,
            new T.Color(water ? 0x91ecff : harvest ? (i % 2 ? 0xffd453 : 0x8ec742) : 0xc48954),
          );
        }
      }
    if (drops.count) {
      drops.instanceMatrix.needsUpdate = true;
      drops.instanceColor.needsUpdate = true;
    }
  };
}
