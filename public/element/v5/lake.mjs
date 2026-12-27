import * as T from "three";
export function lake(scene, s, low) {
  scene.background = new T.Color(0xffe6c1);
  scene.fog = new T.FogExp2(0xffe7ce, 0.022);
  scene.add(new T.HemisphereLight(0xfff6e3, 0x91aabc, 1.8));
  const sun = new T.DirectionalLight(0xffe0ad, 2.15);
  sun.position.set(-18, 32, 13);
  scene.add(sun);
  if (!low) {
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -29,
      right: 29,
      top: 29,
      bottom: -29,
      far: 90,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.035;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
  }
  const shapes = {
    box: new T.BoxGeometry(),
    post: new T.CylinderGeometry(0.43, 0.5, 1, 9),
    rock: new T.DodecahedronGeometry(0.5),
    pine: new T.ConeGeometry(0.5, 1, 9),
  };
  const matte = new T.MeshLambertMaterial({ flatShading: true });
  const groups = new Map();
  let offset = 0;
  let seed = 113;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function put(shape, color, x, y, z, w, h, d, rz = 0, ry = 0, wind = false) {
    const key = shape + (wind ? "Wind" : "");
    if (!groups.has(key)) groups.set(key, []);
    const o = new T.Object3D();
    o.position.set(x, y + offset, z);
    o.rotation.set(0, ry, rz);
    o.scale.set(w, h, d);
    o.updateMatrix();
    groups
      .get(key)
      .push([
        o.matrix,
        new T.Color(color).multiplyScalar(0.84 + rand() * 0.29),
      ]);
  }
  const box = (...args) => put("box", ...args),
    post = (...args) => put("post", ...args);
  const timber = 0x76402b,
    board = 0xc28955,
    stone = 0x778381,
    red = 0xb33722;
  const raft = new T.Group();
  scene.add(raft);
  raft.visible = !s.duet && !s.tale;
  const logGeo = new T.CylinderGeometry(0.22, 0.22, 4, 10),
    logMat = new T.MeshStandardMaterial({ color: 0xe0ab61 });
  for (let i = -3; i <= 3; i++) {
    const log = new T.Mesh(logGeo, logMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(1, -0.22, i * 0.43);
    raft.add(log);
  }
  for (const b of s.tale ? [] : s.solids) {
    const { id, x, y, z, w, d, h, slope } = b;
    if (id === "raft") continue;
    if (s.duet && id === "island") {
      for (let j = 0; j < 28; j++) {
        const angle = (j * Math.PI) / 14;
        put(
          "rock",
          stone,
          x + 5.65 * Math.cos(angle),
          1.3 + rand(),
          z + 3.05 * Math.sin(angle),
          4,
          7.4,
          3.2,
        );
      }
      box(stone, x, 2.2, z, 12, 8, 7);
    }
    if (id === "tower") {
      offset = y - 10;
      post(0xffefd2, x, 5, z, 5, 10, 5);
      for (const t of [3, 7])
        post(red, x, t, z, 5.4 - t * 0.065, 1.5, 5.4 - t * 0.065);
      post(0x263740, x, 10, z, 6, 0.35, 6);
      post(0xffbc40, x, 11, z, 3, 2, 3);
      put("pine", red, x, 13, z, 5, 2.3, 5);
      for (let i = 0; i < 8; i++)
        post(
          0x293738,
          x + 1.55 * Math.cos((i * Math.PI) / 4),
          11,
          z + 1.55 * Math.sin((i * Math.PI) / 4),
          0.14,
          2,
          0.14,
        );
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        for (const y of [4.8, 8.5]) {
          box(
            0x193b43,
            x + 2.3 * Math.sin(a),
            y,
            z + 2.3 * Math.cos(a),
            0.74,
            1.15,
            0.32,
            0,
            a,
          );
          box(
            0xffc271,
            x + 2.47 * Math.sin(a),
            y,
            z + 2.47 * Math.cos(a),
            0.42,
            0.82,
            0.06,
            0,
            a,
          );
        }
      }
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        post(
          0x242f37,
          x + 2.68 * Math.sin(a),
          10.55,
          z + 2.68 * Math.cos(a),
          0.09,
          0.97,
          0.09,
        );
        box(
          0x242f37,
          x + 2.68 * Math.sin(a),
          11,
          z + 2.68 * Math.cos(a),
          1.12,
          0.09,
          0.09,
          0,
          a,
        );
      }
      box(timber, x, 1.25, z + 2.36, 1.45, 2.5, 0.34);
      offset = 0;
      continue;
    }
    if (id === "store") {
      for (let i = 0; i < 14; i++)
        box(i % 3 ? timber : 0x8e5231, x, i * 0.28 + 0.14, z, w, 0.276, d);
      for (const a of [-1, 1]) {
        box(0x25494b, x + a * 1.41, 4.7, z, 3.52, 0.22, 5.9, -a * 0.51);
        for (const k of [-1, 1])
          post(0x492e23, x + a * 2.42, 2, z + 2.42 * k, 0.36, 4.35, 0.36);
        box(0x3c2921, x, 1.43, z + a * 2.53, 2, 2.86, 0.15);
        for (let i = -1; i <= 1; i++)
          box(0xffc175, x + a * 2.51, 2.25, z + i * 0.6, 0.09, 1, 0.5);
      }
      for (const k of [-1, 1]) {
        for (let j = 0; j < 7; j++)
          box(
            0x955833,
            x - 0.84 + j * 0.28,
            1.36,
            z + 2.62 * k,
            0.26,
            2.66,
            0.08,
          );
        box(0x442d27, x, 1.32, z + 2.68 * k, 3.08, 0.17, 0.1, 0.9);
        for (const y of [0.24, 2.48])
          box(0x43291e, x, y, z + 2.68 * k, 2.05, 0.19, 0.1);
        for (const side of [-1, 1]) {
          const cx = x + side * 1.68;
          box(0x36272a, cx, 2.13, z + 2.55 * k, 0.94, 1.22, 0.14);
          for (const m of [-1, 1])
            for (const n of [-1, 1])
              box(
                0xffcc6c,
                cx + 0.19 * m,
                2.13 + 0.25 * n,
                z + 2.63 * k,
                0.33,
                0.45,
                0.05,
              );
        }
        box(0x442d27, x, 3.65, z + 2.54 * k, 5.2, 0.2, 0.23);
        box(0x214949, x, 4.35, z + 2.57 * k, 0.84, 0.74, 0.2);
      }
      for (let j = 0; j < 6; j++)
        box(timber, x, 4 + j * 0.23, z, 5 - j * 0.84, 0.24, 5);
      continue;
    }
    if (["bridge", "pillar", "step", "island"].includes(id)) {
      box(id === "island" ? 0x8b9956 : stone, x, y - h / 2, z, w, h, d);
      if (id === "step" && y > 0.6)
        box(0x595e57, x, y / 2 - 0.76, z, 0.49, y + 0.6, 3.8);
      if (id === "bridge") {
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 8; i++)
            box(
              0x9a9985,
              i - 3.5,
              y,
              z - 1.665 + j * 0.666,
              0.987,
              0.034,
              0.65,
            );
        for (const a of [-1, 1])
          for (const k of [-1, 1]) {
            box(0x525e5f, a * 3.41, 2.85, z + k * 1.52, 1.6, 0.45, 1.02);
            box(
              stone,
              a * 2.66,
              2.58,
              z + k * 1.52,
              1.52,
              0.42,
              0.98,
              -a * 0.69,
            );
          }
      }
      if (id === "bridge")
        for (let i = 0; i < 12; i++)
          for (const a of [-1, 1])
            box(
              0xa2a38e,
              -3.67 + i * 0.667,
              y - 0.25,
              z + a * 1.99,
              0.65,
              0.54,
              0.16,
            );
      continue;
    }
    if (s.duet) {
      for (const side of [-1, 1]) {
        const edge = x + side * (w / 2 - 0.4);
        for (const end of [-1, 1]) {
          const endZ = z + end * (d / 2 - 0.35);
          post(timber, edge, y + 0.57, endZ, 0.28, 1.24, 0.28);
          post(0x233d41, edge, y + 1.25, endZ, 0.42, 0.12, 0.42);
          post(0xffc06b, edge, y + 1.48, endZ, 0.32, 0.4, 0.32);
          put("pine", 0x254447, edge, y + 1.8, endZ, 0.55, 0.3, 0.55);
        }
        for (let i = 0; i < 12; i++)
          box(
            0xd8b582,
            edge,
            y + 0.92 - 0.3 * Math.sin((Math.PI * i) / 11),
            z + ((i - 5.5) * (d - 0.7)) / 12,
            0.09,
            0.09,
            (d - 0.7) / 12 + 0.01,
          );
        box(0x592c1e, x, y - 0.47, z + (side * d) / 2, w, 0.35, 0.18);
      }
    }
    const n = Math.ceil(d * 2.3);
    for (let j = 0; j < n; j++)
      box(
        board,
        x,
        y - h / 2,
        z - d / 2 + ((j + 0.5) * d) / n,
        w * Math.hypot(1, slope),
        h * 0.94,
        d / n - 0.023,
        Math.atan(slope),
      );
    if (!slope)
      for (const a of [-1, 1])
        for (const k of [-1, 1])
          post(
            timber,
            x + a * (w / 2 - 0.27),
            y / 2 - 1,
            z + k * (d / 2 - 0.27),
            0.33,
            y + 1.95,
            0.33,
          );
  }
  if (!s.tale)
    for (const a of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        post(timber, 5.28 * a, -0.33, 11 + i * 2, 0.33, 2.65, 0.33);
        if (i < 3)
          for (let j = 0; j < 8; j++)
            box(
              0xf3d59b,
              5.28 * a,
              0.85 - 0.26 * Math.sin((Math.PI * j) / 8),
              11 + i * 2 + j * 0.25,
              0.055,
              0.055,
              0.27,
            );
      }
      for (let j = -4; j <= 4; j++) {
        const w = 2.1 - 0.083 * j * j;
        box(timber, a * 7, 0.03 * j * j - 1.05, 14 + j * 0.54, w, 0.22, 0.55);
        for (const k of [-1, 1])
          box(
            board,
            a * 7 + (k * w) / 2,
            0.03 * j * j - 0.8,
            14 + j * 0.54,
            0.13,
            0.6,
            0.55,
          );
      }
    }
  for (let i = 0; i < (low ? 130 : 260); i++) {
    const a = rand() * 6.28,
      r = 23 + rand() * 15,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r * 1.25 - 3,
      h = 5 + rand() * 13;
    put("rock", stone, x, -1, z, 8, 4 + rand() * 5, 7);
    post(timber, x, h * 0.32, z, 1, h * 0.7, 1);
    for (let j = 0; j < 3; j++)
      put(
        "pine",
        [0x154844, 0x246453, 0x50845a][j],
        x,
        h * (0.58 + j * 0.18),
        z,
        5 - j,
        h * 0.53,
        5 - j,
        0,
        a,
        true,
      );
    for (let j = -1; j <= 1; j++)
      box(timber, x + j * 0.6, 1, z, 1, 4, 0.7, j * 0.67);
  }
  for (let i = 0; i < 50; i++) {
    const x = 17 + rand() * 4,
      z = -12 + rand() * 9;
    put("rock", stone, x, 2, z, 5, 7 + rand() * 5, 4);
    box(0x94e5e0, 15.7, 2.5, z, 0.46, 7 + rand(), 0.4);
    put("rock", 0xcdf5e9, 15 + rand(), -0.84, z, 2, 0.9, 1);
  }
  // Weathered boards, nail heads and streaks of reflected sky.
  for (const b of s.tale ? [] : s.solids) {
    if (
      low ||
      ![
        "yard",
        "pier",
        "pass",
        "west",
        "return",
        "east",
        "quay",
        "landing",
        "lookout",
      ].includes(b.id)
    )
      continue;
    const rows = Math.ceil(b.d * 2.3);
    for (let j = 0; j < rows; j++) {
      const z = b.z - b.d / 2 + ((j + 0.5) * b.d) / rows;
      for (
        let x = b.x - b.w / 2 + 1 + (j % 3) * 0.9;
        x < b.x + b.w / 2 - 0.4;
        x += 3.8
      ) {
        box(0x61351e, x, b.y - 0.009, z, 0.021, 0.024, b.d / rows - 0.02);
        for (const k of [-1, 1])
          post(0x563b2b, x + 0.088 * k, b.y - 0.01, z, 0.052, 0.032, 0.052);
      }
      for (let i = 0; i < 6; i++)
        box(
          0xa36a3d,
          b.x + (rand() - 0.5) * (b.w - 1.2),
          b.y - 0.013,
          z + 0.32 * (rand() - 0.5),
          rand() * 1.15,
          0.03,
          0.012,
        );
    }
  }
  for (let j = 0; j < (low ? 100 : 400); j++)
    box(
      0x73c5bb,
      rand() * 38 - 19,
      -0.91,
      rand() * 47 - 24,
      rand() * 1.4,
      0.012,
      0.042,
    );
  const wind = [];
  for (const [key, list] of groups) {
    const m = new T.InstancedMesh(
      shapes[key.replace("Wind", "")],
      matte,
      list.length,
    );
    list.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    m.castShadow = !key.endsWith("Wind");
    m.receiveShadow = true;
    scene.add(m);
    if (key.endsWith("Wind")) wind.push(m);
  }
  const water = new T.Mesh(
    new T.PlaneGeometry(180, 180),
    new T.MeshStandardMaterial({ color: 0x237b83, roughness: 0.28 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  scene.add(water);
  return (t) => {
    raft.position.z = s.raft.z;
    water.position.y = -0.98 + 0.05 * Math.sin(t);
    for (const m of wind) m.rotation.z = 0.005 * Math.sin(t * 0.8);
  };
}
