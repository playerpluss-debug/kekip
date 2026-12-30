import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three";
import meshes from "./roots-mesh.mjs";
import { attack, bend, cabin, clamp, storm } from "./roots.mjs";
const { sin, cos, PI } = Math,
  V = T.Vector3;
function imported(key) {
  const [points, index] = meshes[key],
    g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  const uv = [];
  for (let i = 0; i < points.length; i += 3)
    uv.push(points[i] * 0.5 + 0.5, points[i + 2] * 0.5 + 0.5);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
function grain(rand, wood) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#bbb";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 42000; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      r = rand() ** 5;
    ctx.fillStyle = rand() < 0.5 ? "#40240845" : "#fff6cd77";
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      0.35 + r * (wood ? 1 : 5),
      0.4 + r * (wood ? 55 : 3),
      wood ? 0.035 * sin(x) : rand() * PI,
      0,
      PI * 2,
    );
    ctx.fill();
  }
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(4, 2);
  return map;
}
export function grove(scene, s, low, signal, local) {
  let seed = 548;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  scene.background = new T.Color(0xfff2cb);
  scene.fog = new T.FogExp2(0xfff0cd, 0.022);
  scene.add(new T.HemisphereLight(0xe7f3ff, 0xbba793, 1.45));
  const sun = new T.DirectionalLight(0xffedbe, 3.25);
  scene.add(sun, sun.target);
  sun.castShadow = !low;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -25,
    right: 25,
    top: 30,
    bottom: -30,
    near: 1,
    far: 95,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.035;
  const grit = grain(rand, false),
    fiber = grain(rand, true);
  const mat = (color, params = {}) =>
    new T.MeshStandardMaterial({ color, side: T.DoubleSide, ...params });
  const wood = (color) =>
    mat(color, { map: fiber, bumpMap: fiber, bumpScale: 0.075 });
  const earth = (color) =>
    mat(color, { map: grit, bumpMap: grit, bumpScale: 0.16 });
  const bark = wood(0x735034),
    timber = wood(0xc99048),
    soil = earth(0xa5754d),
    moss = earth(0x779026),
    rock = earth(0x756e61),
    brass = mat(0xd69943, { metalness: 0.48, roughness: 0.29 }),
    cord = wood(0xe1bf78),
    green = mat(0x56812b),
    lime = mat(0x96bf27),
    red = mat(0xf33e19),
    pink = mat(0xc64ca3),
    pollen = mat(0xffb627),
    dark = mat(0x261810),
    glass = mat(0xb0edec, {
      transparent: true,
      opacity: 0.38,
      roughness: 0.09,
      depthWrite: false,
    }),
    dew = mat(0xcafaff, { roughness: 0.08, metalness: 0.22 }),
    water = mat(0x399c96, { roughness: 0.17 }),
    flow = mat(0x94e6d6, { roughness: 0.22 });
  const sphere = new T.SphereGeometry(1, low ? 8 : 12, low ? 5 : 8),
    box = new T.BoxGeometry(),
    tube = new T.CylinderGeometry(1, 1, 1, 16),
    blade = imported("leaf");
  function group(parent = scene) {
    const o = new T.Group();
    parent.add(o);
    return o;
  }
  const fixed = group();
  function put(g, m, x, y, z, w = 1, h = 1, d = 1, parent = fixed) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.receiveShadow = true;
    o.castShadow = !m.transparent && m !== water;
    parent.add(o);
    return o;
  }
  const ball = (...v) => put(sphere, ...v),
    block = (...v) => put(box, ...v),
    post = (m, x, y, z, r, h, p) => put(tube, m, x, y, z, r, h, r, p);
  function line(m, r, points, parent = fixed, end = 1) {
    const c = new T.CatmullRomCurve3(points.map((v) => new V(...v))),
      g = new T.TubeGeometry(c, points.length * 4, r, low ? 6 : 9);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t =
        Math.floor(i / (g.parameters.radialSegments + 1)) /
        g.parameters.tubularSegments;
      const center = c.getPointAt(t),
        v = new V()
          .fromBufferAttribute(pos, i)
          .sub(center)
          .multiplyScalar((1 + (end - 1) * t) * (1 + 0.052 * sin(i * 2.7)))
          .add(center);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return put(g, m, 0, 0, 0, 1, 1, 1, parent);
  }
  const ring = (m, x, y, z, r, w, p) =>
    put(new T.TorusGeometry(r, w, 8, 32), m, x, y, z, 1, 1, 1, p);
  // Older wood has exposed ridges and buttresses that grow across both paths.
  line(
    bark,
    4.6,
    [
      [-7, -3, -15],
      [-6, 4, -15],
      [-8, 13, -16],
      [-5, 23, -18],
      [-7, 32, -18],
    ],
    fixed,
    0.47,
  );
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      x = cos(a),
      z = sin(a);
    line(
      i % 5 ? bark : moss,
      0.48,
      [
        [-7 + 5 * x, -1, -15 + 5 * z],
        [-6 + 4 * x, 3, -15 + 4 * z],
        [-8 + 3 * cos(a + 0.3), 12, -16 + 3 * sin(a + 0.3)],
        [-5 + 2.8 * x, 21, -18 + 2.8 * z],
      ],
      fixed,
      0.35,
    );
    const y = 10 + (i % 8);
    line(
      bark,
      1.15,
      [
        [-7, y, -15],
        [-7 + 6 * x, y + 4, -15 + 5 * z],
        [-7 + 15 * x, y + 5, -15 + 16 * z],
      ],
      fixed,
      0.13,
    );
    for (let j = 0; j < 5; j++)
      ball(
        j % 2 ? green : moss,
        -7 + 15 * x + rand() * 6,
        y + 5 + rand() * 3,
        -15 + 16 * z + rand() * 5,
        4,
        2,
        5,
      );
  }
  for (const z of [-12, -18]) {
    for (let j = 0; j < 5; j++)
      line(
        j === 4 ? moss : bark,
        0.72,
        [
          [-5, 0.2, z + j * 0.29],
          [-3, 3.9, z + j * 0.3],
          [1, 4.3, z + j * 0.3],
          [6, 5.35, z + j * 0.3],
          [10, -1, z + j * 0.3],
        ],
        fixed,
        0.45,
      );
    for (let i = 0; i < 13; i++) {
      const x = -4 + rand() * 0.85,
        h = 0.4 + rand();
      post(cord, x, h / 2, z + 2, h * 0.14, h);
      ball(i % 3 ? timber : red, x, h, z + 2, h * 0.45, h * 0.22, h * 0.45);
    }
  }
  for (const b of s.solids) {
    if (["soil", "rain", "bank", "glass"].includes(b.id))
      block(soil, b.x, b.y - b.h / 2, b.z, b.w, b.h, b.d);
    if (b.id.startsWith("shelf")) {
      ball(moss, b.x, b.y - 0.22, b.z, b.w * 0.61, 0.22, 1.11);
      put(blade, lime, b.x, b.y - 0.1, b.z, b.w * 0.59, 0.5, 1.1);
    }
    if (b.id.startsWith("slope"))
      block(bark, b.x, b.y - 0.34, b.z, 6.46, 0.62, 3).rotation.z =
        Math.atan(0.4);
  }
  post(bark, 0, -0.65, -55, 10.6, 9.2);
  post(timber, 0, 3.9, -55, 10.55, 0.2);
  for (let i = 1; i <= 19; i++)
    ring(bark, 0, 4, -55, i * 0.49, 0.023).rotation.x = PI / 2;
  for (let i = 0; i < 45; i++) {
    const a = (i * 2 * PI) / 45;
    post(
      bark,
      10.45 * cos(a),
      -0.6,
      -55 + 10.45 * sin(a),
      0.64,
      8.9 + rand() * 0.4,
    );
  }
  // Greenhouse ribs and glazing
  for (const z of [-70, -74, -78, -82]) {
    for (let i = -4; i <= 4; i++)
      if (i || z !== -70) post(green, i * 2, 7, z, 0.095, 6);
    for (const side of [-1, 1]) {
      line(green, 0.13, [
        [side * 8, 10, z],
        [side * 6, 13, z],
        [0, 15, z],
      ]);
      block(glass, side * 4, 12.5, z - 2, 9.5, 0.07, 4).rotation.z =
        -side * 0.56;
      block(glass, side * 5, 7, z, 6, 6, 0.1);
    }
    block(green, 0, 10, z, 16, 0.18, 0.2);
  }
  const doors = [-1, 1].map((i) =>
    block(timber, i, 6, -69.8, 2, 4, 0.24, scene),
  );
  // Border planting and seed trail
  const pot = put(
    imported("pot"),
    earth(0xdb6b3c),
    -9.45,
    2.22,
    10,
    2.38,
    2.38,
    2.38,
  );
  pot.rotation.z = -1.17;
  pot.rotation.y = 0.45;
  for (let j = 0; j < 55; j++)
    ball(
      j % 4 ? timber : dark,
      -3 + rand() * 4,
      0.042,
      7 + rand() * 5,
      0.07,
      0.055,
      0.15,
    ).rotation.y = rand() * 3;
  for (const x of [-0.5, 0.5])
    line(bark, 0.045, [
      [x - 1, 0, 12],
      [x, 0, 9],
      [x - 0.6, 0, 5],
    ]);
  const wind = { value: 0 };
  const foliage = mat(0xffffff, { roughness: 0.66 });
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.gust = wind;
    shader.vertexShader =
      "uniform float gust;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.x += .08*pow(uv.y,2.)*sin(gust+position.z+instanceMatrix[3].x);",
      );
  };
  function plant(x, y, z, r) {
    for (let i = 0; i < (low ? 4 : 6); i++) {
      const a = i * 2.4;
      const l = put(
        blade,
        foliage,
        x + r * 0.65 * sin(a),
        y + 0.38 * r,
        z + 0.65 * r * cos(a),
        0.45 * r,
        r,
        r,
      );
      l.rotation.order = "YXZ";
      l.rotation.set(-0.3 - rand() * 0.6, a, rand() * 0.5);
      l.userData.tint = new T.Color().setHSL(
        0.19 + rand() * 0.09,
        0.55 + rand() * 0.29,
        0.22 + rand() * 0.24,
      );
    }
  }
  function flower(x, y, z, h, purple) {
    post(green, x, y + h / 2, z, 0.045 * h, h);
    if (purple)
      for (let i = 0; i < (low ? 6 : 9); i++) {
        const a = i * 2.4,
          dy = h * (0.48 + 0.056 * i),
          r = h * (0.11 - 0.005 * i);
        const bell = ball(
          pink,
          x + sin(a) * r,
          y + dy,
          z + cos(a) * r,
          r,
          r * 1.42,
          r,
        );
        ball(
          dark,
          bell.position.x + sin(a) * r * 0.42,
          y + dy - r,
          bell.position.z + cos(a) * r * 0.42,
          r * 0.75,
          r * 0.32,
          r * 0.75,
        );
      }
    else {
      for (let j = 0; j < 6; j++) {
        const a = (j * PI) / 3;
        const petal = ball(
          red,
          x + 0.19 * h * sin(a),
          y + h,
          z + 0.19 * h * cos(a),
          h * 0.21,
          0.04 * h,
          0.23 * h,
        );
        petal.rotation.order = "YXZ";
        petal.rotation.set(-0.52, a, rand() * 0.4);
      }
      ball(dark, x, y + h, z, 0.13 * h, 0.1 * h, 0.13 * h);
      ball(pollen, x, y + h * 1.08, z, 0.09 * h, 0.06 * h, 0.09 * h);
    }
  }
  for (const d of [-1, 1])
    for (let i = 0; i < 110; i++) {
      const z = 17 - i * 0.83,
        y = z < -35 ? 4 : 0,
        x = d * (7 + rand() * 4);
      ball(
        i % 3 ? moss : rock,
        x,
        y - 0.5,
        z,
        1 + rand(),
        0.6 + rand(),
        1 + rand() * 2,
      );
      if (i % (low ? 4 : 2) === 0) plant(x, y, z, 1 + rand() * 2);
      if (i % 3 === 0) flower(x, y, z, 1 + rand() * 6, i % 2 === 0);
      if (i % 5 === 0) {
        const h = 9 + rand() * 18;
        post(bark, d * 16, h / 2, z, 1 + rand() * 2, h);
        ball(green, d * 16, h, z, 9, 6, 8);
      }
    }
  for (let j = 0; j < 55; j++) {
    const x = (j % 2 ? 1 : -1) * (5.94 + rand() * 1.6),
      z = rand() * 16;
    ball(rock, x, 0, z, 0.42, 0.19, 0.3);
    if (Math.abs(z - 3) > 1.6 && Math.abs(z - 11) > 1.6) {
      plant(x, 0, z, 0.6 + rand());
      flower(x, 0, z, 0.45 + rand() * 1.4, false);
    }
  }
  const current = { value: 0 };
  water.transparent = true;
  water.opacity = 0.76;
  water.onBeforeCompile = (shader) => {
    shader.uniforms.current = current;
    shader.vertexShader =
      "varying vec3 pool;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
 #include <project_vertex>
 vec4 spot=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 spot=instanceMatrix*spot;
 #endif
 pool=(modelMatrix*spot).xyz;`,
      );
    shader.fragmentShader =
      "varying vec3 pool;uniform float current;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 vec2 p=pool.xz;
 float ripple=sin(6.*p.y+sin(3.*p.x-current*3.)+current);
 float glint=cos(10.*p.y+ripple+sin(4.*p.x-current*2.));
 float bank=abs(p.y+4.)<5.?abs(p.y+4.)/4.:abs(p.x)/4.;
 float edge=smoothstep(.65,1.,bank+.05*ripple);
 outgoingLight=mix(vec3(.013,.16,.19),vec3(.12,.52,.42),edge+.17*ripple+.07*glint);
 outgoingLight+=vec3(.52,.68,.64)*(smoothstep(.94,1.,glint)*smoothstep(.46,.9,ripple)+edge*edge*.55);
 #include <opaque_fragment>`,
      );
  };
  const stream = block(water, 0, -1, -4, 42, 0.26, 9, scene);
  const ripples = [];
  for (let i = 0; i < 42; i++) {
    const x = rand() * 28 - 14,
      z = -0.55 - rand() * 7;
    if (Math.abs(x) > 2 && i % 2) ball(rock, x, -1, z, 1, 0.3 + rand(), 0.6);
    ripples.push(ball(flow, x, -0.835, z, rand() + 0.18, 0.023, 0.05, scene));
  }
  const leaves = [];
  for (let i = 0; i < 7; i++) {
    const root = group();
    root.position.set(bend(i), 0, -0.6 - 1.14 * i);
    put(blade, lime, 0, -0.15, 0, 1.7, 0.8, 1.26, root);
    line(
      green,
      0.22,
      [
        [0, -0.38, 1.28],
        [-0.5, -0.29, 0],
        [0, -0.36, -1.28],
      ],
      root,
    );
    line(
      cord,
      0.026,
      [
        [0, -0.12, 1.18],
        [0, 0.01, 0],
        [0, -0.14, -1.18],
      ],
      root,
    );
    for (let j = -1; j <= 1; j++)
      for (const d of [-1, 1])
        line(
          green,
          0.019,
          [
            [0, 0.005, j * 0.5],
            [d * 0.66, 0.029, j * 0.51 - 0.19],
            [d * 1.1, 0.03, j * 0.45 - 0.4],
          ],
          root,
          0.3,
        );
    ball(dew, 1, 0.105, 0, 0.12, 0.09, 0.12, root);
    leaves.push(root);
  }
  function mechanism(y, z) {
    z -= 1.45;
    const lens = group();
    lens.position.set(4.35, y + 2, z);
    ring(brass, 0, 0, 0, 1.24, 0.17, lens);
    ring(timber, 0, 0, 0.13, 1.08, 0.04, lens);
    ball(glass, 0, 0, 0, 1.12, 1.12, 0.21, lens);
    post(brass, 4.35, y + 0.45, z, 0.27, 0.9);
    post(bark, 4.35, y + 0.14, z, 0.85, 0.28);
    const wax = ball(pollen, 4.35, y + 0.8, z, 0.42, 0.41, 0.4, scene);
    const chute = group();
    chute.position.set(-5.1, y + 2.65, z);
    post(timber, 0, 0, 0, 0.45, 3.35, chute).rotation.z = 1.86;
    for (const x of [-1.44, 0, 1.44])
      post(green, x, -x * 0.3, 0, 0.49, 0.12, chute).rotation.z = 1.86;
    post(bark, -5.3, y + 1.33, z, 0.21, 2.66);
    const bucket = group();
    bucket.position.set(-3.5, y + 1, z);
    post(timber, 0, 0, 0, 0.7, 0.84, bucket);
    for (const dy of [-0.32, 0.33]) post(brass, 0, dy, 0, 0.73, 0.094, bucket);
    const pour = post(flow, -3.52, y + 1.65, z, 0.14, 1, scene);
    const fill = post(water, 0, 0.44, 0, 0.62, 0.025, bucket);
    const hanger = line(
      brass,
      0.042,
      [
        [-0.6, 0.4, 0],
        [-0.45, 1, 0],
        [0.3, 1.08, 0],
        [0.6, 0.4, 0],
      ],
      bucket,
    );
    hanger.rotation.y = 0.28;
    const reel = group();
    reel.position.set(-2.47, y + 3, z);
    ring(brass, 0, 0, 0, 0.4, 0.1, reel);
    for (const angle of [0, PI / 3, (2 * PI) / 3])
      block(timber, 0, 0, 0, 0.08, 0.8, 0.08, reel).rotation.z = angle;
    line(cord, 0.045, [
      [-3, y + 0.4, z],
      [-2.85, y + 3, z],
      [-2.4, y + 3.42, z],
      [-1.8, y + 3, z],
      [0, y + 0.5, z - 3],
    ]);
    const beam = line(
      pollen,
      0.058,
      [
        [4, y + 2, z],
        [2, y + 1.28, z - 1.5],
        [0, y + 0.5, z - 3],
      ],
      scene,
      0.24,
    );
    return (a, done) => {
      reel.rotation.z = done ? 2.1 : 2.1 * a.flow;
      lens.rotation.y = -0.93 * (done ? 1 : a.latch);
      wax.scale.y = 0.41 * (1 - (done ? 0.96 : a.heat * 0.96));
      chute.rotation.y = done ? 0 : (a.angle - 1) * 0.68;
      bucket.position.y = y + 1 - (done ? 1 : a.flow) * 0.55;
      pour.visible = done || a.angle === 1;
      pour.scale.y = 0.85 + (done ? 1 : a.flow) * 0.55;
      pour.position.y = y + 2.17 - pour.scale.y / 2;
      fill.visible = done || a.flow > 0.2;
      beam.visible = !done && a.latch > 0.6;
    };
  }
  // A braided line leads from the pulleys to the sprung runner.
  const runner = group();
  runner.position.set(0, -0.32, 0);
  line(
    green,
    0.31,
    [
      [0, 0, 0],
      [1.1, 0, -2.35],
      [0.25, 0.03, -4.6],
      [-1, 0.03, -7.8],
    ],
    runner,
    0.43,
  );
  for (let i = 0; i < 3; i++) {
    const strand = [];
    for (let j = 0; j < 32; j++)
      strand.push([
        -3 + 0.054 * cos(j + i * 2.094),
        0.6 + j * 0.085,
        1.55 + 0.054 * sin(j + i * 2.094),
      ]);
    line(cord, 0.031, strand);
  }
  post(brass, 0, 0.04, 0, 0.29, 0.6).rotation.z = PI / 2;
  const creek = mechanism(0, 3),
    lock = mechanism(4, -54);
  post(timber, -2, 0.4, 11, 0.48, 0.8);
  post(water, -2, 0.83, 11, 0.44, 0.06);
  post(bark, 2, 0.4, 11, 0.45, 0.8);
  const honey = ball(pollen, 2, 0.94, 11, 0.39, 0.44, 0.36, scene);
  const gates = [-12, -18].map((z) => {
    post(timber, 6, 2.1, z, 0.14, 1);
    ring(brass, 6, 2.65, z, 0.54, 0.11);
    post(brass, -2, 0.4, z, 0.13, 0.8);
    ball(timber, -2, 0.84, z, 0.27, 0.24, 0.27);
    return block(flow, -2, 1.7, z - 0.5, 2.8, 3.4, 0.13, scene);
  });
  const dam = group();
  for (let i = -8; i <= 8; i++)
    post(bark, i, 0.74, -21, 0.57, 1.8 + rand() * 0.45, dam);
  for (const y of [0.4, 1.4])
    line(
      cord,
      0.06,
      [
        [-8, y, -20.4],
        [0, y - 0.13, -20.4],
        [8, y, -20.4],
      ],
      dam,
    );

  const cart = group();
  ball(bark, 0, -0.54, 0, 2.74, 0.72, 1.6, cart);
  for (let i = -5; i <= 5; i++)
    block(timber, 0.46 * i, 0, 0, 0.43, 0.12, 2.36, cart);
  for (const d of [-1, 1]) {
    line(
      cord,
      0.075,
      [
        [d * 2.35, 0, 0],
        [d * 1.5, 2.1, 0],
        [0, 4, 0],
      ],
      cart,
    );
    for (let i = 0; i < 2; i++)
      line(cord, 0.06, [
        [i * 0.08, 3.2, -23],
        [i * 0.08, 6, -30],
        [i * 0.08, 9.2, -38],
      ]);
    block(timber, d * 0.14, 4, 0, 0.2, 0.99, 0.28, cart).rotation.z = d * 0.21;
  }
  line(bark, 1, [
    [-8, -1.4, -30],
    [0, -2, -29],
    [9, -2, -28],
  ]);
  // The gully continues beneath the carrier, with an eroded ledge at its far end.
  block(moss, 0, -4.25, -32, 52, 1, 90);
  for (let j = 0; j < 46; j++) {
    const x = rand() * 16 - 8,
      z = -36 + rand() * 1.6,
      y = rand() * 6 - 3;
    ball(j % 3 ? rock : moss, x, y, z, 1 + rand(), 0.7 + rand(), 1);
    if (j % 5 === 0) plant(x, y + 0.6, z + 1, 0.9);
  }
  for (let j = 0; j < 50; j++) {
    const x = rand() * 16 - 8,
      z = j % 2 ? -0.05 : -7.98;
    ball(
      j % 3 ? rock : moss,
      x,
      -0.5,
      z,
      0.36 + rand() * 0.86,
      0.33 + rand() * 0.28,
      0.54,
    );
    if (j % 4 === 0 && Math.abs(x) > 2) plant(x, 0, z, 0.58);
  }
  for (const z of [-12, -18]) {
    for (let j = 0; j < 8; j++)
      line(bark, 0.18, [
        [2 + j * 0.7, 0.16 + j * 0.28, z + 1.42],
        [2 + j * 0.7, 0.19 + j * 0.28, z],
        [2 + j * 0.7, 0.13 + j * 0.28, z - 1.42],
      ]);
    for (let j = 0; j < 15; j++)
      ball(moss, 1 + rand() * 6, -0.1, z + 2, 0.44, 0.19, 0.4);
  }
  for (let j = 0; j < 32; j++) {
    const x = (j % 2 ? 1 : -1) * (2.8 + rand() * 4),
      z = -51 - rand() * 9;
    ball(j % 2 ? rock : moss, x, 4.02, z, 0.18, 0.09, 0.16);
  }
  const spout = line(green, 0.25, [
    [-9, 5, -44],
    [-7, 10, -44],
    [-2, 10, -44],
    [0, 9, -44],
  ]);
  post(brass, 0, 8.87, -44, 0.72, 0.38);
  const flood = ball(water, 0, 3.8, -42, 4.9, 0.18, 5.78, scene);
  const spray = group();
  for (let i = 0; i < 7; i++) {
    const r = ring(flow, Math.sin(3 * i) * 1.34, 0, i - 3, 0.32, 0.017, spray);
    r.rotation.x = PI / 2;
  }
  const stains = [-1, 1].map((side) =>
    ball(
      mat(0x432c21, { transparent: true, opacity: 0.57 }),
      side * 2,
      0.008,
      11,
      1.48,
      0.021,
      1.26,
      scene,
    ),
  );
  const drips = group();
  for (let i = 0; i < 28; i++)
    ball(
      dew,
      rand() * 3.3 - 1.65,
      rand() * 3,
      rand() * 8 - 4,
      0.032,
      0.24,
      0.032,
      drips,
    );
  const mist = group(),
    vapor = mat(0xf1fff5, {
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
  for (let i = 0; i < 12; i++)
    ball(vapor, rand() * 2 - 1, rand(), rand(), 0.25, 0.42, 0.31, mist);
  const shower = group();
  for (let i = 0; i < 18; i++)
    ball(
      dew,
      rand() * 3 - 1.5,
      rand() * 2,
      rand() * 8 - 4,
      0.12,
      0.52,
      0.12,
      shower,
    );
  const danger = block(
    mat(0x3b1912, { transparent: true, opacity: 0.4 }),
    0,
    4.055,
    -55,
    2.45,
    0.015,
    12,
    scene,
  );
  const warning = block(
    mat(0x13332a, { transparent: true, opacity: 0.5 }),
    0,
    4.33,
    -42,
    4,
    0.03,
    9,
    scene,
  );
  const shelter = [];
  for (const d of [-1, 1])
    for (let i = 0; i < 4; i++)
      shelter.push(
        put(blade, lime, d * 6, 5.8, -39 - i * 2, 1.9, 1, 2.2, scene),
      );
  const span = group();
  span.position.set(0, 4, -62);
  for (let i = 0; i < 12; i++)
    block(timber, 0, -0.18, -0.25 - i * 0.5, 5, 0.36, 0.47, span);
  const planks = [-1, 1].map((d) => {
    const g = group();
    for (let j = 0; j < 5; j++)
      post(
        j % 2 ? bark : timber,
        j * 0.33 - 0.66,
        0,
        0,
        0.23,
        1.3 + rand() * 0.65,
        g,
      ).rotation.z = d * 0.14;
    return g;
  });
  const beetle = group(),
    shell = mat(0x632810, { roughness: 0.26, metalness: 0.21, map: fiber });
  shell.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight+=vec3(.015,.16,.086)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);\n#include <opaque_fragment>",
    );
  };
  ball(dark, 0, 1.04, 0.42, 1.16, 0.84, 0.99, beetle);
  ball(dark, 0, 0.94, 1.24, 0.97, 0.65, 0.72, beetle);
  const legs = [],
    horns = [],
    feelers = [];
  for (const d of [-1, 1]) {
    put(imported("wing"), shell, d * 0.04, 1, -0.96, d * 1.17, 1, 1.15, beetle);
    ball(dark, d * 0.86, 1.1, 1.56, 0.16, 0.16, 0.16, beetle);
    const jaw = group(beetle);
    horns.push(jaw);
    jaw.position.set(d * 0.54, 0.91, 1.65);
    line(
      shell,
      0.22,
      [
        [0, 0, 0],
        [d * 0.37, 0, 0.55],
        [d * 0.28, 0.16, 1.25],
        [-d * 0.26, 0.42, 1.8],
      ],
      jaw,
      0.08,
    );
    line(
      shell,
      0.14,
      [
        [d * 0.32, 0.11, 1],
        [0, 0.3, 1.15],
      ],
      jaw,
      0.1,
    );
    const antenna = group(beetle);
    antenna.position.set(d * 0.67, 1.27, 1.46);
    feelers.push(antenna);
    line(
      dark,
      0.052,
      [
        [0, 0, 0],
        [d * 0.67, 0.53, 0.38],
        [d * 0.94, 0.66, 0.06],
      ],
      antenna,
      0.76,
    );
    for (let j = 0; j < 3; j++)
      ball(
        dark,
        d * (0.9 + j * 0.06),
        0.67 + j * 0.045,
        0.1,
        0.042,
        0.12,
        0.045,
        antenna,
      );
    for (let j = -1; j <= 1; j++) {
      const leg = group(beetle);
      leg.position.set(d * 0.7, 0.97, j * 0.83);
      line(
        dark,
        0.115,
        [
          [0, 0, 0],
          [d * 0.96, 0.28, j * 0.47],
          [d * 1.4, -0.83, j],
          [d * 1.7, -0.96, j * 1.1],
        ],
        leg,
        0.38,
      );
      ball(shell, d * 0.96, 0.28, j * 0.47, 0.165, 0.16, 0.16, leg);
      legs.push(leg);
    }
  }
  const stick = line(
    bark,
    0.19,
    [
      [-2, 0, 0],
      [0, 0.16, 0],
      [2, 0.35, 0],
    ],
    scene,
    0.5,
  );
  // Instance identical static meshes. Cell bounds allow culling on either viewport.
  fixed.updateMatrixWorld(true);
  const buckets = new Map();
  for (const o of fixed.children) {
    const id = [
      o.material.id,
      o.geometry.id,
      Math.floor(o.position.z / 18),
    ].join("/");
    if (!buckets.has(id)) buckets.set(id, []);
    buckets.get(id).push(o);
  }
  for (const list of buckets.values()) {
    const o = list[0];
    if (list.length < 2 && o.material !== foliage) continue;
    const batch = new T.InstancedMesh(o.geometry, o.material, list.length);
    batch.castShadow = o.castShadow;
    batch.receiveShadow = true;
    list.forEach((v, i) => {
      batch.setMatrixAt(i, v.matrixWorld);
      if (v.userData.tint) batch.setColorAt(i, v.userData.tint);
      fixed.remove(v);
    });
    scene.add(batch);
  }
  // Bake repeated tubes into local groups. Keep articulated objects separate.
  function combine(parent) {
    const sets = new Map();
    for (const o of parent.children) {
      if (
        !o.isMesh ||
        o.isInstancedMesh ||
        !o.geometry.index ||
        o.material.transparent
      )
        continue;
      o.updateMatrix();
      o.geometry.computeBoundingSphere();
      const key =
        o.material.id +
        ":" +
        Math.floor((o.position.z + o.geometry.boundingSphere.center.z) / 16);
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(o);
    }
    for (const items of sets.values()) {
      if (items.length < 2) continue;
      const result = mergeGeometries(
        items.map((o) => o.geometry.clone().applyMatrix4(o.matrix)),
      );
      if (!result) continue;
      put(result, items[0].material, 0, 0, 0, 1, 1, 1, parent);
      parent.remove(...items);
    }
  }
  for (const g of [fixed, ...leaves, cart, dam, span, shower, ...planks])
    combine(g);
  const cells = [
    ...fixed.children,
    ...scene.children.filter((o) => o.isInstancedMesh),
  ].map((mesh) => {
    const { min, max } = new T.Box3().setFromObject(mesh);
    return { mesh, near: max.z, far: min.z, casts: mesh.castShadow };
  });
  const brakes = [-1, 1].map((side) => {
    const lever = group();
    lever.position.set(side * 4, 4.25, -54.55);
    post(brass, 0, 0.5, 0, 0.075, 1, lever);
    ball(red, 0, 1, 0, 0.24, 0.19, 0.19, lever);
    return lever;
  });
  // Depth is local to the active camera. Screen-door fading avoids
  // sorting all the instanced leaves or leaking a visibility flag between views.
  const canopy = new Set([
    foliage,
    green,
    moss,
    bark,
    timber,
    red,
    pink,
    rock,
    soil,
    lime,
    pot.material,
  ]);
  for (const m of canopy) {
    const previous = m.onBeforeCompile,
      key = m === lime ? "leaf" : m === foliage ? "wind" : "solid";
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = (shader, renderer) => {
      previous.call(m, shader, renderer);
      if (m === lime || m === foliage) {
        shader.vertexShader =
          "varying vec2 leafUv;\n" +
          shader.vertexShader.replace(
            "#include <uv_vertex>",
            "#include <uv_vertex>\nleafUv=uv;",
          );
        shader.fragmentShader =
          "varying vec2 leafUv;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
 #include <color_fragment>
 float rib=abs(leafUv.x-.5);
 float vein=fract((leafUv.y+.42*rib)*9.);
 diffuseColor.rgb*=.86+.12*sin(leafUv.y*3.)+.16*smoothstep(.9,1.,vein)+.41*(1.-smoothstep(.003,.014,rib));
 if(!gl_FrontFacing) diffuseColor.rgb*=1.24;`,
          );
      }
      shader.vertexShader =
        "varying vec3 gardenWorld;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
 #include <project_vertex>
 vec4 gardenPoint=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 gardenPoint=instanceMatrix*gardenPoint;
 #endif
 gardenWorld=(modelMatrix*gardenPoint).xyz;`,
        );
      shader.fragmentShader =
        "varying vec3 gardenWorld;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
 vec2 q=gardenWorld.xz+gardenWorld.y*vec2(-.55,.39);
 float sunfleck=sin(q.x*1.7+sin(q.y*2.4))+cos(q.y*1.55+sin(q.x*2.));
 float edge=sin(q.x*6.2+q.y*3.3)*cos(q.y*4.55-q.x*2.);
 float light=smoothstep(-.83,.55,sunfleck+.73*edge);
 outgoingLight*=mix(vec3(.32,.44,.55),vec3(1.09,1.04,.93),light);
 float alpha=smoothstep(2.7,5.1,1./gl_FragCoord.w);
 if(gardenWorld.y>0.23 && alpha<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>alpha)discard;
 #include <opaque_fragment>`,
        );
    };
  }
  const hints = document.querySelectorAll(".hint");
  const note = document.createElement("div");
  note.style.cssText =
    "position:fixed;pointer-events:none;bottom:10%;left:50%;transform:translateX(-50%);background:#172d22dc;color:#fff6dc;padding:.52em 1em;border-radius:12px;font:600 clamp(11px,1.3vw,17px) system-ui;text-align:center;max-width:85vw;width:max-content";
  document.body.append(note);
  signal.addEventListener("abort", () => note.remove(), { once: true });
  function paint() {
    const a = s.tale,
      n = a.step,
      t = s.t / 60;
    wind.value = t * 1.8;
    current.value = t;
    for (const { mesh, near, far, casts } of cells) {
      const distance = Math.min(
        ...s.players.map((p) => Math.max(0, p.z - near, far - p.z)),
      );
      mesh.visible = distance < (mesh.material === glass ? 96 : low ? 23 : 34);
      mesh.castShadow = casts && distance < 17;
    }
    brakes.forEach((lever, i) => {
      lever.visible = n === 9;
      lever.rotation.z = (i ? 1 : -1) * (a.brake ? 1.2 : 0.28);
    });
    const mid = (s.players[0].z + s.players[1].z) / 2;
    sun.position.set(17, 31, mid - 12);
    sun.target.position.z = mid;
    honey.scale.y = 0.44 * (n ? 0.02 : 1 - a.heat * 0.95);
    creek(a, n >= 2);
    lock(n === 8 ? a : { angle: 0, flow: 0, heat: 0, latch: 0 }, n >= 9);
    stream.position.y = -1 + (n >= 2 ? 1 : n === 1 ? a.flow : 0) * 0.26;
    ripples.forEach((r, i) => {
      r.position.x = ((t * 1.8 + i * 5.44) % 29) - 14.5;
      r.position.y = stream.position.y + 0.14 + 0.014 * sin(t * 3 + i);
    });
    runner.scale.z =
      n === 2 ? Math.max(0.01, clamp(a.age / 40)) : n > 2 ? 1 : 0.01;
    leaves.forEach((l, i) => {
      const open = n === 2 ? clamp((a.age - 4 * i) / 18) : +(n > 2);
      l.position.y = -a.leaf[i] - (1 - open) * 1.6;
      l.rotation.x = (1 - open) * 1.2;
      l.visible = open > 0;
    });
    gates.forEach(
      (g, i) => (g.visible = n < i + 2 || (n === i + 2 && !a.clock)),
    );
    dam.visible = n < 4;
    cart.position.set(...cabin(a));
    cart.rotation.z = -a.sway * 0.4;
    flood.visible = n === 6;
    flood.position.y = 3.86 + 0.32 * clamp(a.age / 150);
    mist.visible = !!a.steam;
    mist.position.set(
      0,
      (n === 9 ? 4 : 0) + 2 - a.steam / 42,
      n === 9 ? -57 : 0,
    );
    vapor.opacity = a.steam / 180;
    stains[0].scale.x = n ? 1.48 : 0.38 + 1.1 * a.flow;
    stains[1].scale.x = n ? 0.01 : 1.48 * (1 - a.heat);
    const drop = storm(a.age);
    drips.visible = n === 6 && drop.age > 45;
    drips.position.set(drop.x, 5 + ((150 - drop.age) % 32) * 0.08, -42);
    spray.visible = n === 6 && drop.age >= 116;
    spray.position.set(drop.x, 4.31, -42);
    spray.children.forEach((r, i) =>
      r.scale.setScalar(0.22 + (drop.age - 116) * 0.044 + i * 0.02),
    );
    warning.visible = n === 6 && drop.age > 25 && drop.age < 129;
    warning.position.x = drop.x;
    shower.visible = n === 6 && drop.age >= 90;
    shower.position.set(drop.x, 4 + (120 - drop.age) * 0.32, -42);
    shelter.forEach((v, i) => (v.rotation.z = 0.38 * sin(t * 2 + i)));
    span.rotation.x = -1.43 * (1 - (n === 10 ? clamp(a.age / 27) : +(n > 10)));
    doors.forEach((o, i) => (o.position.x = (i ? 1 : -1) * (n >= 10 ? 3 : 1)));
    const { x, z, rush, t: beat } = attack(a);
    danger.visible = n >= 7 && n <= 9 && beat < 135;
    danger.position.x = x;
    danger.material.opacity = beat < 55 ? 0.17 : 0.45;
    beetle.position.set(
      n < 7 ? 0 : n >= 10 ? 6 : x,
      4 + 0.06 * sin(t * 5) - (beat > 55 && beat < 90 ? 0.22 : 0),
      n < 7 ? -60 : n >= 10 ? -61 : z,
    );
    beetle.rotation.y = n >= 10 ? 1.34 : 0;
    feelers.forEach(
      (o) =>
        (o.rotation.x =
          -1.1 * clamp((beat - 48) / 24) * (1 - clamp((beat - 100) / 22))),
    );
    legs.forEach(
      (leg, i) => (leg.rotation.y = 0.27 * sin(t * (rush ? 23 : 5) + i * PI)),
    );
    horns.forEach(
      (h, i) =>
        (h.rotation.x =
          n === 8 ? -0.5 - 0.4 * sin(t * 3) : beat < 90 ? 0.15 : -0.1),
    );
    stick.visible = n === 8;
    stick.position.set(x, 5.3 - 1.5 * horns[0].rotation.x, z + 2.65);
    planks.forEach((o, i) => {
      o.position.set(
        (i ? 1 : -1) * (n >= 8 ? 6 : 0.85),
        4.7,
        n >= 8 ? -56 : -49,
      );
    });
    const zone = [
      "Devrik saksı",
      "Çiy deresi",
      "Köklerin altı",
      "Dönüş suyu",
      "Fındık teleferiği",
      "Fındık teleferiği",
      "Yağmur baskını",
      "Bekçi I",
      "Bekçi II",
      "Bekçi III",
      "Sera yolu",
      "Köklerin Kalbi",
    ][n];
    hints.forEach((o, i) => {
      const hot = i === a.fire,
        key = local != null || !i ? "F" : "L";
      let action = hot
        ? "Sağ · " + key + " basılı tut"
        : "Sol · " + key + " ile çevir";
      if (n === 5 || n === 9) action = key + " · " + zone;
      if (n === 1 || n === 8)
        action = hot
          ? a.heat === 1
            ? key + " + sola yönelt"
            : "Sağ · " + key + " ile ısıt " + Math.round(a.heat * 100) + "%"
          : a.angle === 1
            ? "Dolum " + Math.round(a.flow * 100) + "%"
            : action;
      if (n === 2 || n === 3)
        action =
          hot === (n === 2)
            ? "Sağ yokuş · " + key + " basılı"
            : "Sol oyuk · " + key + " çek";
      if (n === 7 || (n === 9 && !a.brake))
        action =
          beat < 55
            ? i === Math.floor(a.age / 270) % 2
              ? "Seni izliyor"
              : "Siper al"
            : beat < 90
              ? "Yana kaç!"
              : n === 9 && beat < 180
                ? "Karşı fren · " + key
                : beat < 135
                  ? "Yoldan çık!"
                  : "Toparlanıyor";
      if (n === 0 && (hot ? a.heat === 1 : a.flow === 1))
        action = "Hazır · Dereye ilerle";
      if (n === 2 || n === 3) {
        if (a.clock && hot !== (n === 2)) action = "Şimdi çek · " + key;
        if (a.clock && hot === (n === 2)) action = "Akış kesildi · Tut";
      }
      o.textContent =
        (hot ? "Ateş" : "Su") +
        " · " +
        (n < 4 || [5, 7, 8, 9].includes(n) ? action : zone);
    });
    note.style.bottom = n === 11 ? "auto" : "10%";
    note.style.top = n === 11 ? "17%" : "auto";
    note.textContent =
      zone +
      "  /  " +
      [
        "Sulama hattı kopmuş. Solda su, sağda balmumu.",
        "Kovayı doldurun ve merceği sola çevirin.",
        "Yaprakları geçin. İlk kökün iki ucuna gidin.",
        "İkinci kökte yer değiştirin.",
        "İkiniz de kabuğa binin.",
        a.fallen >= 0
          ? "Yolcuyu çekmek için etkileş"
          : "Karşılıklı durun · Etkileşimle frenleyin.",
        "Koyu şeritten çıkın · Kenarlar güvenli.",
        "Ortada bekle, antenler inince yana kaç!",
        "Reçineyi çözün · " + Math.ceil((360 - (a.age % 360)) / 60) + " sn",
        a.brake
          ? "Kütüğün ucunda birlikte etkileşin"
          : "Biriniz kenara çekin, diğeri karşı frene bassın.",
        "Köprüden birlikte seraya geçin.",
        "Gece · Arkana baksana sevgilim.   Gölge · O küçücük saksıdan buraya kadar…",
      ][n];
  }
  paint.direct = (camera, i) => {
    const p = s.players[i],
      a = s.tale;
    if (a.step === 11) {
      camera.position.set(p.x, 8.6, -74);
      camera.lookAt(p.x * 0.5, 4.7, -65.5);
    } else if (
      (a.step >= 7 && a.step <= 9) ||
      a.step === 6 ||
      a.step === 2 ||
      a.step === 3
    ) {
      camera.position.y += a.step < 4 ? 1.28 : 2.85;
      camera.lookAt(
        p.x + (p.x - camera.position.x) * 0.45,
        p.y + 0.7,
        p.z + (p.z - camera.position.z) * 0.45,
      );
    }
  };
  return paint;
}
