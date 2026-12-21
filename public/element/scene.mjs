import { atmosphere } from "./tides.mjs";
import { readCityHair } from "../party-lab/city-hair-selection.mjs";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { loadBoardActor } from "../party-lab/arena-world-actor.mjs";
const { levels, terrain, type, hazard, boost } = Temple;
const V = T.Vector3,
  pi = Math.PI,
  colors = [0xff7736, 0x49efff],
  gold = 0xfeba59;
const themes = [
  [0x132439, 0x58b6ad, 0x484269, 0x448668, 0x96fbcf],
  [0x220f34, 0xe96646, 0x44324c, 0x873239, 0xff9d38],
  [0x132856, 0x95c8f2, 0x46609c, 0x70c0ec, 0xcbffff],
  [0x422043, 0xffac66, 0x965655, 0xeb9855, 0xffde80],
  [0x42265f, 0xffb3b0, 0x64528a, 0xe2bdd6, 0xffecad],
  [0x170e37, 0x9755d8, 0x49316b, 0xbb64d1, 0x77fcff],
];
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(39, 1, 0.05, 115);
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector("canvas"),
  antialias: true,
  alpha: false,
});
const weather = atmosphere(scene),
  back = new T.Group();
scene.add(back);
const sun = new T.DirectionalLight(0xffebcf, 2.45);
sun.position.set(-6, 10, 6);
scene.add(new T.HemisphereLight(0xfffaff, 0xb78cd8, 1.65), sun);
let quality = innerWidth < 800 ? 1 : 1.5;
export function resize(q = quality) {
  quality = q;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(q, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight, false);
}
resize();
addEventListener("resize", () => resize());
let seed = 5;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function group(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
const materials = new Map();
function mat(c, lit = false) {
  const id = c + "-" + lit;
  if (!materials.has(id))
    materials.set(
      id,
      lit
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({
            color: c,
            flatShading: true,
            roughness: 0.72,
            metalness: c === gold ? 0.48 : 0,
          }),
    );
  return materials.get(id);
}
function mesh(g, geo, c, x = 0, y = 0, z = 0, lit = false) {
  const o = new T.Mesh(geo, mat(c, lit));
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
// Bake static ornaments per material, retaining independent moving assemblies.
function bake(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    batches = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    geo.deleteAttribute("uv");
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!batches.has(o.material)) batches.set(o.material, []);
    batches.get(o.material).push(geo);
  });
  g.clear();
  for (const [material, list] of batches) {
    g.add(new T.Mesh(mergeGeometries(list), material));
    list.forEach((x) => x.dispose());
  }
  return g;
}
function clear(g) {
  g.traverse((o) => o.geometry?.dispose());
  g.clear();
}
function line(g, points, r, c, lit = false) {
  const curve = new T.CatmullRomCurve3(points.map((v) => new V(...v)));
  return mesh(
    g,
    new T.TubeGeometry(curve, Math.max(5, points.length * 2), r, 6),
    c,
    0,
    0,
    0,
    lit,
  );
}
// Uneven, tapered rings for carved stone, foliage and faceted crystals.
function stone(g, x, y, z, rx, h, rz, c, shape = 0, lit = false) {
  const vertices = [],
    n = shape === 2 ? 6 : 9;
  const profile = [
    [
      [0, 0.73],
      [0.18, 0.94],
      [0.84, 1],
      [1, 0.87],
    ],
    [
      [0, 0.02],
      [0.33, 1],
      [0.69, 0.68],
      [1, 0.02],
    ],
    [
      [0, 0.2],
      [0.18, 0.95],
      [0.76, 0.78],
      [1, 0.01],
    ],
    [
      [0, 0.04],
      [0.62, 0.81],
      [0.94, 1],
      [1, 0.97],
    ],
  ][shape];
  const rings = profile.map(([dy, r], j) =>
    Array.from({ length: n }, (_, i) => {
      const a = (2 * pi * i) / n + 0.09 * j,
        b = r * (0.89 + rand() * 0.15);
      return [
        rx * b * Math.cos(a) + (shape === 1 ? dy * rx * 0.33 : 0),
        h * dy,
        rz * b * Math.sin(a),
      ];
    }),
  );
  for (let i = 0; i < n; i++) {
    const m = (i + 1) % n;
    for (let j = 1; j < rings.length; j++) {
      const a = rings[j - 1],
        b = rings[j];
      vertices.push(...a[i], ...b[i], ...b[m], ...a[i], ...b[m], ...a[m]);
    }
    vertices.push(...rings[3][m], ...rings[3][i], 0, h, 0);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return mesh(g, geo, c, x, y, z, lit);
}
function arch(g, x, y, z, r, c, trim) {
  const points = Array.from({ length: 19 }, (_, i) => {
    const a = (pi * i) / 18;
    return [
      x + r * Math.cos(a),
      y + r * (Math.sin(a) + 0.29 * Math.sin(a) ** 6),
      z,
    ];
  });
  line(g, points, r * 0.14, c);
  line(
    g,
    points.map(([x, y, z]) => [x, y, z + r * 0.13]),
    r * 0.033,
    trim,
  );
  for (const d of [-1, 1]) {
    const a = x + r * d;
    line(
      g,
      [
        [a, y, z],
        [a, y - r, z],
        [a, y - 2.4 * r, z],
      ],
      r * 0.19,
      c,
    );
    for (let j of [0, 0.17, 1.42, 1.55, 2.15])
      stone(g, a, y - r * j, z, 0.29 * r, 0.1 * r, 0.29 * r, trim);
    for (let j = 0; j < 4; j++)
      stone(
        g,
        a + d * j * r * 0.12,
        y,
        z,
        0.12 * r,
        (1.1 - j * 0.2) * r,
        0.14 * r,
        c,
        2,
      );
  }
  stone(g, x, y + r, z + 0.2 * r, 0.16 * r, 0.51 * r, 0.12 * r, trim, 1, true);
}
function plant(g, x, y, z, size, c) {
  for (let i = -2; i <= 2; i++)
    stone(
      g,
      x,
      y,
      z,
      0.11 * size,
      (0.65 + rand() * 0.52) * size,
      0.14 * size,
      c,
      1,
    ).rotation.z = i * 0.52;
}
// Each crossing has a distinct silhouette above and below the playable ledge.
function terrace(g, width, w, variant) {
  const [, , base, leaf, glow] = themes[w],
    r = width * 0.5;
  if (w === 0) {
    for (let j = 0; j < 5; j++) {
      line(
        g,
        [
          [-r, -0.12, j * 0.4 - 0.82],
          [0, -0.145, j * 0.4 - 0.8],
          [r, -0.12, j * 0.4 - 0.78],
        ],
        0.145,
        j % 2 ? 0x724733 : 0x573746,
      );
    }
    for (const d of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        line(
          g,
          [
            [d * r, -0.08, -0.78 + j * 0.57],
            [d * 0.72, -0.78 - j * 0.28, 0],
            [d * 0.42, -1.7 - j * 0.32, 0.2],
          ],
          0.104,
          0x553842,
        );
      plant(g, d, -0.02, -0.74, 0.67, leaf);
    }
    line(
      g,
      [
        [-r, -0.22, 0.91],
        [-0.88, -0.83, 0.94],
        [0.33, -0.47, 0.95],
        [r, -0.3, 0.91],
      ],
      0.047,
      0x81b463,
    );
  } else if (w === 1) {
    for (let j = -3; j <= 3; j++)
      stone(g, (j * width) / 7, -0.3, 0, 0.34, 0.3, 1.24, base);
    for (const d of [-1, 1]) {
      line(
        g,
        [
          [-r, -0.37, d * 0.83],
          [0, -0.34, d * 0.83],
          [r, -0.37, d * 0.83],
        ],
        0.085,
        gold,
      );
      line(
        g,
        [
          [d * 1.21, -0.42, 0.2],
          [d * 0.96, -0.82, 0.17],
          [d * 0.43, -1.34, 0.24],
        ],
        0.15,
        base,
      );
      for (let j = 0; j < 4; j++)
        stone(
          g,
          d * (0.22 + 0.31 * j),
          -0.39,
          0.9,
          0.075,
          0.11,
          0.05,
          glow,
          1,
          true,
        );
    }
    stone(g, 0, -1.51, 0, 0.86, 0.83, 0.7, base);
    stone(g, 0, -1.24, 0.7, 0.34, 0.57, 0.1, glow, 1, true);
  } else if (w === 2) {
    stone(g, 0, -0.44, 0, r * 1.09, 0.44, 1.31, 0xa2efff);
    for (let i = -5; i <= 5; i++)
      stone(
        g,
        (i * r) / 6,
        -0.18,
        0,
        0.28,
        0.68 + rand() * 1.85,
        0.77,
        i % 3 === 0 ? glow : leaf,
        2,
      ).rotation.z = pi + i * 0.057;
  } else if (w === 3) {
    for (let j = 0; j < 5; j++)
      stone(
        g,
        0,
        -(j + 1) * 0.34,
        0,
        r * (1.14 - j * 0.083),
        0.35,
        1.21,
        j % 2 ? base : leaf,
      );
    for (const d of [-1, 1]) {
      line(
        g,
        [
          [d * r, -0.19, 0.85],
          [d * 0.94, -0.8, 1],
          [0, -1.23, 1],
        ],
        0.046,
        gold,
      );
      stone(g, d * 0.63, -1.05, 1.06, 0.11, 0.56, 0.12, glow, 1, true);
    }
  } else if (w === 4) {
    stone(g, 0, -0.37, 0, r * 1.15, 0.37, 1.1, leaf);
    for (const d of [-1, 1])
      for (let j = 0; j < 6; j++)
        stone(
          g,
          d * (0.1 + j * 0.2),
          -0.6 - j * 0.157,
          0,
          0.22,
          1.21,
          0.66,
          j % 2 ? 0xffecd6 : 0xa499e4,
          1,
        ).rotation.z = -d * 0.89;
    for (const d of [-1, 1])
      line(
        g,
        [
          [0, -1.3, 0.15],
          [d * 0.6, -0.6, 0.51],
          [d * r, -0.3, 0.7],
        ],
        0.058,
        gold,
      );
  } else {
    stone(g, 0, -0.32, 0, r * 1.15, 0.32, 1.3, base);
    for (let j = -4; j <= 4; j++)
      stone(
        g,
        j * 0.32,
        -0.2,
        0,
        0.31,
        0.7 + 1.3 * Math.cos(j * 0.33),
        0.56,
        j % 2 === 0 ? leaf : colors[variant % 2],
        2,
      ).rotation.z = pi + j * 0.081;
  }
  return bake(g);
}
function island(g, width, w, bridge = false) {
  const [, , base, leaf, glow] = themes[w],
    n = Math.ceil(width / 0.78);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * width) / n - width / 2,
      h = bridge ? 0.28 : 1 + rand() * 2;
    stone(
      g,
      x,
      -h - 0.18,
      0,
      (width / n) * 0.82,
      h,
      1.16,
      bridge ? 0x824839 : base,
      3,
    );
    stone(
      g,
      x,
      -0.27,
      0,
      (width / n) * 0.89,
      0.27,
      1.28,
      bridge ? 0xc58c5b : w === 0 ? 0x7da981 : leaf,
    );
    if (!bridge && i % 2 === 0) {
      const d = 0.45 + rand() * 0.7;
      line(
        g,
        [
          [x, -0.1, 1],
          [x - 0.23, -d * 0.4, 1.26],
          [x, -d, 1.06],
        ],
        0.029,
        leaf,
      );
      for (let j = 0; j < 4; j++)
        stone(
          g,
          x - 0.18,
          (-j * d) / 4,
          1.14,
          0.072,
          0.23,
          0.08,
          leaf,
          1,
        ).rotation.z = j % 2 ? -1 : 1;
      if (w === 0)
        for (let j = 0; j < 3; j++) {
          const a = x + rand() * 0.6,
            b = 0.18 + rand() * 0.26;
          line(
            g,
            [
              [a, 0, -0.7],
              [a, b / 2, -0.75],
              [a, b, -0.65],
            ],
            0.022,
            0x944f64,
          );
          stone(
            g,
            a,
            b,
            -0.65,
            0.14,
            0.16,
            0.16,
            j === 2 ? 0xffad59 : 0xfc7b9b,
            1,
            true,
          );
        }
    }
    if (!bridge) {
      plant(g, x, -0.14, -0.89, 0.32 + rand() * 0.7, leaf);
      if (rand() < 0.55)
        stone(g, x, -0.3, 0.91, 0.09, 0.25, 0.09, glow, 1, true);
    }
  }
  if (bridge)
    for (const z of [-0.88, 0.88])
      line(
        g,
        [
          [-width / 2, -0.21, z],
          [0, -0.4, z],
          [width / 2, -0.21, z],
        ],
        0.065,
        gold,
      );
  else
    line(
      g,
      [
        [-width / 2, -0.34, 0.91],
        [0, -0.31, 1],
        [width / 2, -0.34, 0.91],
      ],
      0.04,
      gold,
    );
  return bake(g);
}
const set = group(scene),
  ground = group(scene),
  actors = [],
  lights = colors.map((c) => {
    let l = new T.PointLight(c, 3, 3);
    scene.add(l);
    return l;
  });
const mist = new T.PointsMaterial({
  size: 0.083,
  color: 0xffedab,
  transparent: true,
  opacity: 0.83,
});
mist.depthWrite = false;
mist.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    "diffuseColor.a *= 1.0 - smoothstep(0.09,0.49,length(gl_PointCoord-0.5));\n#include <opaque_fragment>",
  );
};
const dust = new T.Points(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 1050 }, () => rand() * 32 - 16),
      3,
    ),
  ),
  mist,
);
scene.add(dust);
let runes, altar, beam, spray, links, stand, bridgeSigns, wings;
let key = "",
  boss,
  wheel,
  gate,
  gem,
  mark,
  secret,
  cart,
  barrier,
  ray,
  mini = [],
  center = 7,
  cy = 2,
  dist = 19,
  tiles = [],
  lastWorld;
function landscape(g, w) {
  const [sky, haze, base, leaf, glow] = themes[w];
  scene.background = new T.Color(haze);
  scene.fog = new T.FogExp2(haze, 0.023);
  const bg = group(g);
  for (let i = -8; i <= 8; i++) {
    let x = i * 4.7,
      y = rand() * 9 - 3,
      z = -13 - rand() * 12;
    stone(bg, x, -14, z, 5, y + 19, 4, base, 2);
    if (w === 0) {
      for (let j = 0; j < 7; j++) {
        const a = x + rand() * 4 - 2,
          b = rand() * 5 - 3;
        line(
          bg,
          [
            [a, b - 3, z + 9],
            [a + 0.4, b, z + 10],
            [a - 1, b + 0.4, z + 10],
          ],
          0.12,
          0x47314a,
        );
        for (let k = 0; k < 4; k++)
          stone(
            bg,
            a - 1 + rand(),
            b + 0.3,
            z + 10,
            0.95,
            0.6,
            0.9,
            k % 2 ? 0x407964 : 0x336864,
            1,
          );
      }

      line(
        bg,
        [
          [x, -10, z + 6],
          [x + 1, 1, z + 6],
          [x - 1, 8, z + 6],
          [x, 17, z + 5],
        ],
        1.15,
        0x38263a,
      );
      for (let j = 0; j < 6; j++)
        stone(
          bg,
          x + rand() * 6 - 3,
          6 + rand() * 5,
          z + 7,
          4,
          6,
          3,
          j % 2 ? leaf : 0x18474b,
          1,
        );
      for (let j = 0; j < 4; j++)
        line(
          bg,
          [
            [x + j * 0.25, 10, z + 8],
            [x - 2, 4 + j, z + 8],
            [x + 4, 12, z + 8],
          ],
          0.07,
          leaf,
        );
    } else if (w === 1) {
      for (let j = 0; j < 3; j++)
        line(
          bg,
          [
            [x, y + 3, z + 4],
            [x - 1 + j, 0.2, z + 5],
            [x + j, -9, z + 6],
          ],
          0.11,
          glow,
          true,
        );
    } else if (w === 2 || w === 5) {
      for (let j = -2; j <= 2; j++)
        stone(
          bg,
          x + j,
          -6,
          z + 5,
          1.3,
          8 + rand() * 12,
          1,
          leaf,
          2,
        ).rotation.z = j * 0.21;
    } else if (w === 3) {
      for (let j = 0; j < 6; j++)
        stone(bg, x, -6 + j * 1.4, z + 5, 6 - j, 1.55, 5 - j * 0.7, leaf);
    } else {
      stone(bg, x, y, z + 5, 3, 4, 2, base, 3);
      for (let j = 0; j < 5; j++)
        stone(bg, x + j, -3 + rand(), z + 9, 3, 2.3, 3, 0xffebdf, 1);
    }
    if (w === 2 && i % 2 === 0) arch(bg, x, y - 1, z + 3, 2.65, base, leaf);
  }
  for (const d of [-1, 1]) {
    const x = 7 + d * 10;
    if (w === 0 || w === 2) arch(bg, x, 3, -5, 2.65, base, gold);
    if (w === 1)
      for (let i = -2; i <= 2; i++) {
        const a = x + i * 3;
        line(
          bg,
          [
            [a, -9, -6],
            [a, 2, -6],
            [a + 1, 3, -6],
            [a + 2, 4, -6],
            [a + 2, 12, -6],
          ],
          0.39,
          base,
        );
        for (let j = -2; j <= 2; j++)
          stone(bg, a, j * 1.32 - 1, -6, 0.56, 0.22, 0.54, gold);
      }
    if (w === 3) {
      for (let j = 0; j < 4; j++)
        stone(bg, x, -5 + j * 2.4, -6, 2 - j * 0.24, 2.4, 1.56, base);
      for (let j = 0; j < 17; j++)
        stone(
          bg,
          x,
          2.5 - j * 0.38,
          -4.39,
          0.122,
          0.26,
          0.1,
          glow,
          1,
          true,
        ).rotation.z = Math.sin(j) * 0.72;
    }
    if (w === 4)
      for (let i = -3; i <= 3; i++) {
        line(
          bg,
          [
            [x + i, 5, -6],
            [x + i * 0.5, 7, -6],
            [x + i, 11, -6],
          ],
          0.035,
          gold,
        );
        stone(bg, x + i, 4.62, -6, 0.38, 0.68, 0.4, base, 1);
      }
    if (w === 5)
      for (let j = 0; j < 5; j++) {
        const r = 2.2 + j * 0.25;
        line(
          bg,
          Array.from({ length: 32 }, (_, i) => [
            x + r * Math.sin(0.21 * i),
            2 + r * Math.cos(0.21 * i),
            -5 + Math.sin(i * 0.21 + j) * 1.4,
          ]),
          0.06,
          j % 2 ? gold : glow,
          true,
        );
      }
    for (let j = 0; j < 8; j++)
      stone(
        bg,
        x + rand() * 3 - 1.5,
        -5,
        -3,
        0.8,
        5 + rand() * 4,
        0.85,
        leaf,
        2,
      ).rotation.z = d * rand() * 0.42;
  }
  bake(bg);
}
function serpent(g, w) {
  const [, , base, leaf, glow] = themes[w],
    o = group(g, 7, 5, -4);
  if (w === 2 || w === 5) {
    const spine = Array.from({ length: 41 }, (_, i) => [
      5 * Math.sin(i * 0.16),
      -i * 0.21,
      -i * 0.09,
    ]);
    line(o, spine, 0.62, base);
    for (let j = 1; j < 40; j++) {
      const [x, y, z] = spine[j];
      stone(
        o,
        x,
        y,
        z,
        0.27,
        1.55 - j * 0.022,
        0.41,
        j % 3 ? leaf : gold,
        2,
      ).rotation.z = -Math.cos(j * 0.16);
    }
  } else if (w !== 4) {
    stone(o, 0, -5, -1, 2.55, 5.1, 1.45, base, 3);
    for (const d of [-1, 1]) {
      line(
        o,
        [
          [d * 1.1, -1, -1],
          [d * 3, -1.75, -0.8],
          [d * 3.5, -3, 0.1],
        ],
        0.63,
        w === 0 ? 0x503539 : base,
      );
      for (let j = -1; j <= 1; j++)
        stone(o, d * 3.5 + j * 0.36, -4.2, 0.14, 0.32, 1.5, 0.43, leaf, 1);
      for (let j = 0; j < 4; j++)
        stone(
          o,
          d * (1.7 + j * 0.43),
          -1.85,
          -0.5,
          0.5,
          1.55,
          0.62,
          j % 2 ? base : leaf,
          2,
        ).rotation.z = -d * 0.82;
    }
    stone(o, 0, -3.1, 0.52, 0.35, 1.74, 0.3, glow, 1, true);
  } else {
    stone(o, 0, -3.2, -0.42, 1.6, 3.5, 1.3, leaf, 1);
    for (let j = -2; j <= 2; j++)
      stone(o, j * 0.34, -5, -1, 0.55, 3.15, 0.52, base, 1).rotation.z =
        j * 0.23;
    stone(o, 0, -1.5, 1.38, 0.6, 1.35, 0.58, gold, 1);
  }
  if (w === 0)
    for (const d of [-1, 1]) {
      for (let j = 0; j < 5; j++)
        plant(o, d * (1.2 + j * 0.36), 0.4 + j * 0.27, -0.3, 1.45, leaf);
    }
  else if (w === 1) {
    for (let j = -3; j <= 3; j++)
      stone(
        o,
        j * 0.54,
        0.14,
        0,
        0.41,
        3 - Math.abs(j) * 0.55,
        0.44,
        j % 2 ? glow : leaf,
        2,
      );
  } else if (w === 2 || w === 4) {
    for (let d of [-1, 1])
      for (let j = 0; j < 12; j++)
        stone(
          o,
          d * 1.1,
          -0.8 + j * 0.21,
          -0.6,
          0.32,
          6 - j * 0.22,
          0.6,
          j % 2 ? glow : leaf,
          1,
        ).rotation.z = -d * (0.79 + j * 0.108);
  } else if (w === 3) {
    for (let j = 0; j < 5; j++)
      stone(
        o,
        0,
        0.4 + j * 0.29,
        -0.5,
        2.4 - j * 0.37,
        0.37,
        1.2,
        j % 2 ? gold : leaf,
      );
  } else {
    for (let i = 0; i < 12; i++) {
      const part = group(o);
      part.rotation.z = (i * pi) / 6;
      stone(part, 0, 1.6, -1, 0.21, 1.8, 0.33, colors[i % 2], 1, true);
    }
  }
  stone(o, 0, -1, 0, 1.7, 2.2, 1.3, base);
  stone(o, 0, -1, 0.9, 1.1, 0.9, 1, leaf);
  for (let d of [-1, 1]) {
    stone(
      o,
      d * 0.61,
      -0.27,
      1.27,
      0.21,
      0.76,
      0.23,
      glow,
      1,
      true,
    ).rotation.z = -d * 0.9;
    line(
      o,
      [
        [d * 0.6, 0.36, 0],
        [d * 1.9, 1, 0],
        [d * 1.6, 2.3, 0],
      ],
      0.16,
      gold,
    );
    for (let j = 0; j < 5 + w; j++) {
      const a = d * (0.34 + j * 0.2);
      stone(
        o,
        d * 1.12,
        0,
        -0.6,
        0.39,
        2 + Math.sin(j * 0.48) * (w + 1) * 0.49,
        0.5,
        j % 2 ? leaf : base,
        1,
      ).rotation.z = -a;
    }
    for (let j = 0; j < 4; j++)
      stone(
        o,
        d * (0.3 + j * 0.17),
        -0.55,
        1.55,
        0.07,
        0.36,
        0.08,
        0xffeacc,
        2,
      ).rotation.z = pi;
  }
  return bake(o);
}
function build(s) {
  clear(set);
  clear(ground);
  tiles = [];
  mini = [];
  seed = 42 + (s?.id || 0) * 110 + (s?.segment || 0);
  const l = levels[s?.id || 0],
    w = l.world,
    [, , base, leaf, glow] = themes[w];
  if (lastWorld !== w) {
    clear(back);
    landscape(back, w);
    lastWorld = w;
    sun.color.setHex(
      [0xffefd5, 0xffbe93, 0xb6ecff, 0xffca8a, 0xffecd0, 0xffbcf6][w],
    );
  }
  if (!s) {
    const arc = group(set);
    links = arc;
    stand = group(set);
    island(stand, 3.2, 0);
    for (let i = 1; i < 6; i++) {
      const a = i === 3 ? 2 : i === 4 ? 0 : i === 5 ? 1 : i - 1,
        b = i === 3 ? 0 : i === 4 ? 1 : i === 5 ? 2 : i;
      const x = (a - 1) * 5.2,
        y = (b - 1) * 5.2,
        h = i <= 3 ? 3 : -1.5;
      line(
        arc,
        [
          [x, h, -2],
          [(x + y) / 2, h - 0.84, -1.2],
          [y, i < 3 ? 3 : -1.5, -2],
        ],
        0.044,
        gold,
        true,
      );
    }
    for (let i = 0; i < 6; i++) {
      const o = group(set, ((i % 3) - 1) * 5.2, i < 3 ? 3 : -1.5, -2);
      island(group(o), 3.8, i);
      const b = group(o);
      arch(b, 0, 1, 0, 0.82, themes[i][2], themes[i][4]);
      plant(b, -1.4, 0, 0, 1.2, themes[i][3]);
      bake(b);
      mini.push(o);
    }
    return;
  }
  const k = type(s),
    h = boost[k] || 0;
  const decor = group(set);
  bridgeSigns = group(set, 18.1, h, 0);
  if (Temple.fork(s) !== -1) {
    for (const sign of [0, 1]) {
      const y = sign ? 1.25 : -1.22,
        c = colors[sign === 1 ? Temple.fork(s) : 1 - Temple.fork(s)];
      for (let j = -1; j <= 1; j++)
        line(
          bridgeSigns,
          [
            [j * 0.44 - 0.24, y + 0.36, 0.78],
            [j * 0.44, y + 0.14, 0.78],
            [j * 0.44 + 0.24, y + 0.36, 0.78],
          ],
          0.044,
          c,
          true,
        );
    }
    bake(bridgeSigns);
    for (const d of [-1, 1]) {
      line(
        decor,
        [
          [18.1 + d * 1.83, h - 5, -0.95],
          [18.1 + d * 1.83, h + 1.25, -0.95],
          [18.1 + d * 1.75, h + 3.12, -0.95],
        ],
        0.095,
        gold,
      );
      stone(
        decor,
        18.1 + d * 1.75,
        h + 3.12,
        -0.95,
        0.18,
        0.51,
        0.15,
        glow,
        1,
        true,
      );
    }
  }
  if (s.segment === l.seq.length - 1) {
    arch(decor, 14, h + 1.94, -0.7, 1.12, base, gold);
    for (let i = 0; i < 9; i++)
      line(
        decor,
        [
          [13 + i * 0.25, h, -0.85],
          [13 + i * 0.25, h + 1, -0.85],
          [14, h + 3, -0.85],
        ],
        0.105,
        i % 2 ? leaf : base,
      );
    for (let d of [-1, 1]) {
      stone(decor, 14 + d * 1.4, h, -0.3, 0.3, 1.2, 0.3, base);
      stone(
        decor,
        14 + d * 1.4,
        h + 1.1,
        -0.3,
        0.17,
        0.62,
        0.17,
        glow,
        1,
        true,
      );
    }
  } else {
    for (const d of [-1, 1]) {
      const x = 13 + d * 0.85;
      line(
        decor,
        [
          [x, h, -1],
          [x, h + 1.4, -1],
          [x + d * 0.2, h + 2, -1],
        ],
        0.07,
        gold,
      );
      stone(decor, x + d * 0.2, h + 1.85, -1, 0.16, 0.51, 0.17, glow, 1, true);
    }
  }
  if (k === "river")
    for (let j = 0; j < 8; j++) {
      const pivot = group(decor, 7, -1.25, 0.25);
      pivot.rotation.z = (j * pi) / 4;
      line(
        pivot,
        [
          [0, 0, 0],
          [0, 0.43, 0],
          [0.32, 0.32, 0],
        ],
        0.053,
        gold,
        true,
      );
    }
  if (k === "buried")
    for (const d of [-1, 1])
      arch(
        decor,
        7 + d * 2,
        -0.05,
        -1,
        0.73,
        base,
        d === -1 ? colors[0] : colors[1],
      );
  if (
    [
      "plate",
      "river",
      "lava",
      "sail",
      "spring",
      "turbine",
      "portal",
      "prism",
    ].includes(k)
  ) {
    const x = k === "portal" ? 5 : k === "prism" ? 0 : 12;
    line(
      decor,
      [
        [x, k === "portal" ? 1 : 0, -0.55],
        [x, 1.2, -0.55],
        [x + 0.35, 1.65, -0.55],
      ],
      0.1,
      gold,
    );
    stone(decor, x + 0.35, 1.5, -0.55, 0.18, 0.45, 0.16, glow, 1, true);
  }
  bake(decor);
  boss = k === "hunt" ? serpent(set, w) : null;
  wings = [];
  if (boss) {
    for (const d of [-1, 1]) {
      const wing = group(boss, d * 1.15, -0.12, -0.38);
      if (w === 2 || w === 4) {
        for (let j = 0; j < 9; j++) {
          const span = 3.65 - j * 0.26;
          stone(
            wing,
            d * j * 0.24,
            j * 0.14,
            -0.5,
            0.31,
            span,
            0.31,
            j % 2 ? leaf : glow,
            1,
          ).rotation.z = -d * (1.8 - j * 0.13);
        }
      } else if (w === 0) {
        line(
          wing,
          [
            [0, 0, 0],
            [d * 1.9, 1, 0],
            [d * 3.1, 2.5, 0],
          ],
          0.19,
          0x634132,
        );
        for (let j = 0; j < 7; j++)
          plant(wing, d * (0.72 + j * 0.36), j * 0.29, 0, 0.99, leaf);
      } else if (w === 1) {
        for (let j = 0; j < 6; j++)
          stone(
            wing,
            d * j * 0.45,
            -j * 0.36,
            0,
            0.31,
            0.86,
            0.52,
            j % 2 ? glow : base,
            2,
          );
      } else {
        for (let j = 0; j < 9; j++)
          stone(
            wing,
            Math.cos(j * 0.7) * 1.54 + d * 2,
            Math.sin(j * 0.7) * 1.54,
            0,
            0.25,
            1,
            0.21,
            j % 2 ? leaf : gold,
            1,
          ).rotation.z = j * 0.7;
      }
      wings.push(bake(wing));
    }
  }
  wheel = group(set, 2, 1, -0.82);
  for (let i = 0; i < 10; i++) {
    const a = (i * pi) / 5,
      b = group(wheel);
    b.rotation.z = a;
    line(
      b,
      [
        [0, 0, 0],
        [0.65, 0, 0],
        [0.96, 0.12, 0],
      ],
      0.075,
      gold,
    );
    stone(b, 0.78, -0.12, 0, 0.23, 0.42, 0.18, base);
  }
  line(
    wheel,
    Array.from({ length: 25 }, (_, i) => [
      0.72 * Math.cos((i * pi) / 12),
      0.72 * Math.sin((i * pi) / 12),
      0.1,
    ]),
    0.072,
    leaf,
  );
  stone(wheel, 0, -0.29, 0.16, 0.29, 0.58, 0.25, glow, 1, true);
  bake(wheel);
  wheel.visible = ["wheel", "stream", "sail", "forge", "clock"].includes(k);
  if (k === "wheel" || k === "turbine") {
    wheel.position.x = 6;
    wheel.visible = true;
    wheel.scale.setScalar(1.32);
  }
  altar = group(set, 2, 0, -0.61);
  if (
    !wheel.visible &&
    [
      "torch",
      "smelt",
      "douse",
      "root",
      "thorn",
      "melt",
      "steam",
      "shock",
      "mist",
      "obsidian",
      "portal",
      "mirror",
      "prism",
      "ice",
      "frost",
    ].includes(k)
  ) {
    for (const [y, r, d] of [
      [0, 0.4, 0.18],
      [0.15, 0.21, 0.66],
      [0.79, 0.4, 0.17],
      [0.95, 0.29, 0.13],
    ])
      stone(altar, 0, y, 0, r, d, r, y === 0.15 ? base : gold);
    for (let i = -1; i <= 1; i++)
      stone(altar, i * 0.17, 1, 0.05, 0.11, 0.42, 0.11, leaf, 2).rotation.z =
        -i * 0.64;
  }
  bake(altar);
  if (["root", "douse", "torch", "smelt"].includes(k)) {
    altar.position.x = 6;
    line(
      altar,
      [
        [0, -3, 0],
        [-0.35, -1, 0],
        [0, 0, 0],
      ],
      0.26,
      base,
    );
    if (k === "root")
      for (let j = -1; j <= 1; j++)
        line(
          altar,
          [
            [0, 0, 0],
            [j, 0.94, 0.3],
            [j * 0.71, 2, 0.22],
          ],
          0.13,
          leaf,
        );
  }
  beam = group(set, 2, 1.47, -0.58);
  if (["mirror", "prism"].includes(k)) {
    stone(beam, 0, -0.51, 0, 0.46, 1, 0.2, 0xa7faff, 1, true);
    line(
      beam,
      [
        [0, 0, 0],
        [2, 0, 0],
        [12, 0, 0],
      ],
      0.032,
      0xffeb95,
      true,
    );
  }
  if (k === "portal") arch(beam, 3, 0.63, 0, 0.76, base, 0x56fff4);
  bake(beam);
  runes =
    k === "hunt"
      ? Temple.counter(s).map((x, i) => {
          const o = group(set, x, h + 0.06, i ? 0.65 : -0.5);
          for (let j = -1; j <= 1; j++)
            line(
              o,
              [
                [j * 0.16 - 0.32, 0.23, 0],
                [j * 0.16, 0, 0],
                [j * 0.16 + 0.32, 0.23, 0],
              ],
              0.052,
              colors[i],
              true,
            );
          return bake(o);
        })
      : [];
  spray = group(set, k === "mist" ? 7 : 2, 0, 0);
  for (let i = 0; i < 24; i++) {
    const x = rand() * 2 - 1;
    stone(
      spray,
      x,
      rand() * 5,
      rand() - 0.5,
      0.045,
      0.47,
      0.044,
      glow,
      1,
      true,
    ).rotation.z = x * 0.32;
  }
  bake(spray);
  gate = group(set, 14, h + 1.6, -0.48);
  stone(gate, 0, -1.5, 0, 0.88, 3, 0.17, glow, 1, true);
  mark = group(set, 2, 0, 0);
  for (let i = -1; i <= 1; i++)
    stone(mark, i * 0.39, 0, 0.7, 0.24, 0.11, 0.29, gold, 0, true);
  gem = stone(set, 12, h + 1, 0, 0.25, 0.61, 0.25, glow, 1, true);
  secret = stone(set, -1.28, 1.55, 0, 0.18, 0.48, 0.18, gold, 2, true);
  cart = group(set, 2, 0, 0.1);
  if (k === "cart" || k === "cargo") {
    stone(cart, 0, 0.12, 0, 0.69, 0.25, 0.65, 0x73442d);
    stone(cart, 0, 0.36, 0, 0.48, 0.6, 0.47, base);
    for (const d of [-1, 1]) {
      stone(cart, d * 0.48, 0.2, 0, 0.12, 0.54, 0.54, gold);
      const axle = group(cart, d * 0.41, 0.18, 0.56);
      for (let j = 0; j < 6; j++) {
        const spoke = group(axle);
        spoke.rotation.z = (j * pi) / 3;
        stone(spoke, 0, 0, 0, 0.056, 0.19, 0.06, gold);
      }
      line(
        axle,
        Array.from({ length: 13 }, (_, i) => [
          0.19 * Math.cos((i * pi) / 6),
          0.19 * Math.sin((i * pi) / 6),
          0,
        ]),
        0.048,
        base,
      );
    }
    stone(cart, 0, 0.43, 0.43, 0.16, 0.39, 0.09, glow, 1, true);
    bake(cart);
  }
  cart.visible = k === "cart" || k === "cargo";
  barrier = group(set, 7, 0, 0);
  if (k === "clock") {
    arch(barrier, 0, 2, -0.3, 1, base, gold);
    for (let j = -3; j <= 3; j++)
      stone(
        barrier,
        j * 0.265,
        0,
        0,
        0.12,
        3.1 - Math.abs(j) * 0.19,
        0.14,
        gold,
        2,
      );
  } else if (k === "mist") {
    stone(barrier, 0, 0.1, -0.21, 0.71, 2.2, 0.55, base, 3);
    stone(barrier, 0, 2, -0.21, 0.88, 0.84, 0.65, base);
    for (const d of [-1, 1]) {
      stone(
        barrier,
        d * 0.26,
        2.28,
        0.42,
        0.085,
        0.32,
        0.092,
        0xff8345,
        1,
        true,
      ).rotation.z = -d * 0.78;
      stone(
        barrier,
        d * 0.51,
        2.63,
        -0.3,
        0.24,
        0.81,
        0.25,
        gold,
        2,
      ).rotation.z = -d * 0.56;
    }
  } else if (["shock", "melt"].includes(k))
    for (let j = -2; j <= 2; j++)
      stone(
        barrier,
        j * 0.24,
        0,
        0,
        0.38,
        3.5 - Math.abs(j) * 0.7,
        0.9,
        k === "melt" ? 0xa5eaff : base,
        2,
      );
  bake(barrier);
  ray = Array.from({ length: 3 }, () => {
    const o = group(set);
    for (let i = -1; i <= 1; i++)
      line(
        o,
        [
          [i * 0.4, 10, 0],
          [i * 0.32 - 0.18, 5, 0],
          [i * 0.4, -1, 0],
        ],
        0.068,
        [0xff5078, 0xff7836, 0xb7eaff, 0xffd651, 0xcf83ff][hazard(s).attack],
        true,
      );
    return bake(o);
  });
}
let pending,
  portrait,
  choice = 0,
  rev = 0;
export async function preview(ch, side) {
  choice = side;
  if (portrait?.character === ch) return;
  pending?.abort();
  const token = ++rev,
    controller = new AbortController();
  pending = controller;
  try {
    const candidate = await loadBoardActor({
      THREE: T,
      loader: new GLTFLoader(),
      character: ch,
      signal: controller.signal,
      useAccount: true,
      previewOnly: true,
      appearance: {
        character: ch,
        preview: {
          hair: readCityHair(ch) || {
            style: ch === "gece" ? "bunsNatural" : "naturalLayers",
            color: "original",
            fit: [1, 1, 1, 0, 0],
          },
        },
      },
    });
    if (token !== rev) {
      candidate.dispose();
      return;
    }
    portrait?.dispose();
    portrait = candidate;
    scene.add(portrait.root);
  } catch (e) {
    if (!controller.signal.aborted) console.warn(e);
  }
}
export async function load(players, local) {
  rev++;
  pending?.abort();
  portrait?.dispose();
  portrait = null;
  const loader = new GLTFLoader();
  await Promise.all(
    players.map(async ({ seat, ch, look }) => {
      const actor = await loadBoardActor({
        THREE: T,
        loader,
        character: ch,
        useAccount: local,
        appearance: look?.saved
          ? look
          : {
              character: ch,
              preview: {
                hair: (local && readCityHair(ch)) || {
                  style: ch === "gece" ? "bunsNatural" : "naturalLayers",
                  color: "original",
                  fit: [1, 1, 1, 0, 0],
                },
              },
            },
      });
      actors[seat] = actor;
      scene.add(actor.root);
    }),
  );
}
export function unload() {
  lights.forEach((l) => (l.intensity = 0));
  actors.forEach((a) => a.dispose());
  actors.length = 0;
}
export function draw(s, t, dt, map = false, world = 0, seat = null) {
  const k = s ? type(s) : "",
    id = s ? s.id + "-" + s.segment : "map";
  if (key !== id) {
    if (s && key === s.id + "-" + (s.segment - 1)) {
      center -= s.lastEnd;
      cy -= boost[levels[s.id].seq[s.segment - 1]] || 0;
    } else if (s) {
      center = k === "hunt" ? 7 : 2;
      cy = k === "hunt" ? 2.8 : 1.65;
      dist = Math.max(
        16,
        k === "hunt" ? 28 / camera.aspect : 17 / camera.aspect,
      );
    }
    build(s);
    key = id;
  }
  const ease = 1 - Math.exp(-dt * 5);
  dust.position.set(6, Math.sin(t * 0.23) * 2, -6);
  dust.rotation.z = t * 0.03;
  if (portrait) portrait.root.visible = !map && !s;
  if (map) lights.forEach((l) => (l.intensity = 0));
  if (!s) {
    stand.visible = !map && !!portrait;
    links.visible = map;
    mini.forEach((o, i) => {
      o.visible = map || i === 1 || i === 4;
      o.rotation.y = Math.sin(t * 0.5 + i) * 0.27;
      o.position.y = (i < 3 ? 3 : -1.5) + Math.sin(t + i) * 0.22;
      o.scale.setScalar(i === world ? 1.1 : 0.84);
    });
    center = map ? 0 : 4;
    cy = 1.6;
    dist = Math.max(15, 24 / camera.aspect);
    if (!map && portrait) {
      const narrow = camera.aspect < 1.1;
      const x = narrow ? 1.15 : 2 + camera.aspect * 1.32;
      center = narrow ? 1.1 : 2;
      cy = narrow ? -0.23 : 1.27;
      dist = narrow ? 8.6 : 6.8;
      const o = portrait.root;
      o.position.set(x, narrow ? 1.16 : -0.33, 0);
      stand.position.copy(o.position);
      o.scale.setScalar(narrow ? 0.93 : 1.69);
      portrait.update({
        dt,
        mode: "idle",
        heading: Math.sin(t * 0.8) * 0.36 - 0.24,
      });
      lights[choice].position.set(
        x + (narrow ? 0.39 : 0.72),
        narrow ? 2 : 1.21,
        0.45,
      );
      lights[choice].intensity = 3;
      lights[1 - choice].intensity = 0;
      portrait.reach(lights[choice].position, 0.9);
      mini.forEach((a) => (a.visible = false));
    }
  } else {
    const l = levels[s.id],
      w = l.world,
      h = boost[k] || 0,
      a = terrain(s),
      b = hazard(s);
    a.forEach(([x, r, y], i) => {
      const identity = [(r - x).toFixed(3), x < -2, x > 15.59].join(":");
      if (tiles[i] && tiles[i].userData.shape !== identity) {
        clear(tiles[i]);
        tiles[i].removeFromParent();
        tiles[i] = null;
      }
      if (!tiles[i]) {
        const o = group(ground);
        if (Temple.fork(s) !== -1 && Math.abs((x + r) / 2 - 18.1) < 0.01)
          island(o, r - x, w, true);
        else if (x > 15.59 && r - x < 4) terrace(o, r - x, w, i);
        else if (i > 1 && ["ice", "brittle", "obsidian", "frost"].includes(k)) {
          for (let j = 0; j < Math.ceil((r - x) * 2); j++)
            stone(
              o,
              (j + 0.5) / 2 - (r - x) / 2,
              -0.71,
              0,
              0.46,
              0.71,
              1,
              k === "obsidian" ? 0x392848 : 0x91f1ff,
              3,
            );
          bake(o);
        } else island(o, r - x, w, i > 1 && y === 0 && r - x >= 6);
        tiles[i] = o;
        o.userData.shape = identity;
        if (["vine", "pendulum"].includes(k) && i >= 2 && i <= 3)
          for (let d of [-1, 1])
            line(
              o,
              [
                [d, 0, -0.6],
                [d, 3, -0.6],
                [0, 10, -0.6],
              ],
              0.055,
              gold,
            );
      }
      tiles[i].position.set((r + x) / 2, y, 0);
      tiles[i].visible = !(i === 2 && k === "lava");
    });
    tiles.forEach((o, i) => {
      if (i >= a.length) o.visible = false;
    });
    bridgeSigns.visible = !s.lift;
    bridgeSigns.scale.x = 1 + 0.07 * Math.sin(t * 6) + s.bond * 0.011;
    if (k === "brittle" && tiles[2] && s.crack < 80)
      tiles[2].rotation.z = Math.sin(t * 30) * s.crack * 0.00045;
    if (boss) {
      boss.scale.setScalar(
        s.hp ? 0.87 + (s.hurt / 64) * 0.12 : (0.87 * s.hurt) / 64,
      );
      boss.visible = !!(s.hp || s.hurt);
      boss.rotation.y = Math.sin(t * 0.83) * 0.27;
      boss.position.z = -3.6 + Math.sin(t * 1.75) * 0.35;
      boss.position.y =
        3.05 +
        (s.hurt / 64) * 1.12 +
        Math.sin(t * 1.5) * 0.29 -
        (b.hit ? 0.56 : 0);
      wings.forEach(
        (o, i) =>
          (o.rotation.z =
            (i ? 1 : -1) *
            (Math.sin(t * (b.warning ? 7 : 2)) * 0.27 +
              (b.hit ? 0.4 : 0) -
              s.hurt * 0.009)),
      );
      boss.rotation.z =
        Math.sin(t) * 0.13 + Math.sin(s.hurt * 0.36) * s.hurt * 0.004;
      boss.position.x += (7 - boss.position.x) * ease;
    }
    ray.forEach((o, i) => {
      o.visible =
        !!boss &&
        !!s.hp &&
        !s.hurt &&
        (b.warning || b.hit) &&
        i < b.zones.length;
      o.position.x = b.zones[i] ?? 0;
      o.scale.x = b.hit ? b.radius * 2.3 : 0.48 + 0.23 * Math.sin(t * 19);
      o.scale.y = b.hit && b.attack === 1 ? 0.125 : 1;
    });
    spray.visible =
      k === "wind" || (["mist", "steam"].includes(k) && !!s.active);
    spray.position.y = Math.sin(t * 4) * 0.5;
    if (k === "mirror")
      beam.rotation.z +=
        (0.32 * (3 + s.mode - s.turn) - beam.rotation.z) * ease;
    runes.forEach((o, i) => {
      const x = Temple.counter(s)[i];
      o.visible = !!s.hp;
      o.position.x = x;
      o.position.y =
        (x === 4 || x === 10 ? 1.4 : 0) + 0.13 + 0.072 * Math.sin(t * 4 + i);
      o.scale.setScalar(1.42);
    });
    if (s.active || s.latched) wheel.rotation.z -= dt * 2;
    else wheel.rotation.z = -s.turn * 1.1;
    gate.visible = s.segment === l.seq.length - 1 && (!boss || !s.hp);
    gate.scale.x = 0.75 + Math.sin(t * 4) * 0.14;
    gem.visible = !(s.gems & (1 << s.segment));
    gem.rotation.y = t * 2;
    gem.position.y = h + 1 + Math.sin(t * 3) * 0.12;
    secret.visible = !(s.secrets & (1 << s.segment));
    secret.position.x = s.trail ? -6.72 : -1.28;
    secret.position.y = s.trail ? 3.25 : k === "hunt" ? 1.55 : 0.35;
    secret.rotation.y = -t * 2;
    cart.position.x = s.cart;
    barrier.scale.y +=
      ((s.active || s.latched ? 0.001 : 1) - barrier.scale.y) *
      Math.min(1, dt * 12);
    barrier.visible = barrier.scale.y > 0.02;
    mark.visible = !(
      s.active ||
      s.latched ||
      [
        "hunt",
        "cargo",
        "buried",
        "vine",
        "tide",
        "pendulum",
        "river",
        "lava",
      ].includes(k)
    );
    const [a0, a1] = s.p;
    if (boss && s.hp && s.age < 110)
      boss.position.z -= 3 * Math.max(0, 1 - s.age / 110) ** 2;
    if (s.won && boss) {
      boss.scale.multiplyScalar(0.35);
      boss.rotation.z = 0.85;
    }
    const separation = Math.abs(a0.x - a1.x);
    const isolate = seat !== null && !boss && separation > 8;
    const focus = s.p[seat ?? 0];
    center +=
      ((isolate
        ? focus.x + focus.face * 1.65
        : boss
          ? 7
          : (a0.x + a1.x) / 2 +
            (s.trail && Math.min(a0.x, a1.x) < -1 ? -1 : 1.35)) -
        center) *
      ease;
    cy +=
      ((isolate
        ? focus.y + 1.45
        : boss
          ? 2.8 + h * 0.45
          : 1.6 + (a0.y + a1.y) * 0.5) -
        cy) *
      ease;
    dist +=
      (Math.max(
        boss ? Math.max(15, 28 / camera.aspect) : 10.6 + Math.abs(a0.y - a1.y),
        (((isolate ? 0 : separation) + 9) * 1.64) / camera.aspect,
      ) -
        dist) *
      ease;
    actors.forEach((actor, i) => {
      const v = s.p[i],
        o = actor.root;
      const target = new V(v.x, v.y, i ? 0.32 : -0.26);
      const tug = s.p[1 - i].haul;
      if (tug && v.grip) o.rotation.z += (v.face * 0.21 - o.rotation.z) * ease;
      o.position.lerp(
        target,
        o.position.distanceTo(target) > 3 ? 1 : 1 - Math.exp(-dt * 27),
      );
      const lean = v.down
        ? 1.17
        : v.swim
          ? -0.98 * v.face
          : v.haul
            ? -0.35 * v.face
            : v.cast
              ? -0.092 * v.face
              : 0;
      o.rotation.z += (lean - o.rotation.z) * Math.min(1, dt * 13);
      o.position.y += v.swim ? 0.25 + Math.sin(t * 7) * 0.04 : 0;
      actor.update({
        dt,
        mode:
          v.hang || v.haul || v.down || s.won
            ? "idle"
            : Math.abs(v.v) > 4
              ? "run"
              : Math.abs(v.v) > 0.4
                ? "walk"
                : "idle",
        choreography: {
          brace: v.hang ? 1 : v.haul ? 1 - v.haul / 26 : v.grip ? 0.85 : 0,
          pitch: v.cast ? 0.16 : 0,
          twist: v.cd ? Math.sin(v.cd * 0.15) * 0.25 : 0,
        },
        heading: s.won ? 0 : v.face * 1.38,
        speed: Math.abs(v.v),
        air: v.land
          ? { kind: "land", progress: 1 - v.land / 10 }
          : v.swim || v.hang || v.haul
            ? null
            : v.on < 0
              ? {
                  kind: v.vy < -7 ? "fall" : "jump",
                  progress: Math.min(1, Math.max(0, (9 - v.vy) / 18)),
                }
              : null,
        gesture:
          s.won || v.signal
            ? {
                kind: s.won ? "cheer" : "wave",
                age: s.won ? t % 2 : (110 - v.signal) / 60,
              }
            : null,
      });
      lights[i].position.copy(o.position).add(new V(v.face * 0.63, 0.92, 0.51));
      lights[i].intensity = v.cast ? 9 : 2;
      if (v.hang || v.haul || v.cast || v.swim || tug) {
        const dest = lights[i].position;
        dest.y += v.hang || v.haul ? 0.63 : v.cd ? 0.17 : -0.08;
        dest.x += v.face * 0.095;
        if (tug) {
          dest.x = o.position.x + (s.p[1 - i].x - o.position.x) * 0.34;
          dest.y = o.position.y + 0.82;
        }
        if (v.swim) {
          dest.x += Math.sin(t * 8) * 0.51;
          dest.y += Math.cos(t * 8) * 0.41;
        }
        actor.reach(
          dest,
          Math.min(1, v.cast / 6 + (v.hang || v.haul || v.swim ? 1 : 0)),
        );
      }
    });
  }
  weather(s, t, k, lights, !s && !map && portrait ? choice : null);
  if (s) {
    back.position.x =
      center - 6 - Math.sin(((s.distance || 0) + center) * 0.045) * 7;
    if (boss) dist += Math.max(0, 1 - s.age / 95) * dt * 4;
  } else back.position.x = 0;
  camera.position.set(
    center + Math.sin(t * 0.26) * 0.43,
    cy + dist * 0.18,
    dist,
  );
  camera.lookAt(center, cy, 0);
  split = !!(
    s &&
    seat === null &&
    Math.abs(s.p[0].x - s.p[1].x) > 12 &&
    camera.aspect > 1.15 &&
    !boss
  );
  if (split) {
    renderer.setScissorTest(true);
    for (let i = 0; i < 2; i++) {
      const c = views[i],
        v = s.p[i],
        width = innerWidth * 0.5;
      c.aspect = camera.aspect * 0.5;
      c.updateProjectionMatrix();
      const x = v.x + v.face * 0.74;
      c.position.set(x, v.y + 3.3, Math.max(10, 10 / c.aspect));
      c.lookAt(x, v.y + 1.4, 0);
      renderer.setViewport(width * i, 0, width, innerHeight);
      renderer.setScissor(width * i, 0, width, innerHeight);
      renderer.render(scene, c);
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
  } else renderer.render(scene, camera);
}
const views = [camera.clone(), camera.clone()];
let split = false;
export function screen(x, y, z = 0, i = 0) {
  if (split) {
    const p = new V(x, y, z).project(views[i]);
    return [
      (i + (p.x + 1) / 2) * innerWidth * 0.5,
      (1 - p.y) * innerHeight * 0.5,
    ];
  }
  const v = new V(x, y, z).project(camera);
  return [((1 + v.x) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
}
