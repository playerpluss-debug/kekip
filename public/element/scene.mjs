import { procession } from "./procession.mjs?v=duel44";
import { warden } from "./warden.mjs?v=duel44";
import { canopy } from "./canopy.mjs?v=duet42";
import {
  direct,
  frame as compose,
  history as stageHistory,
} from "./direction.mjs?v=echo5";
import { patch, clock, motes } from "./tides.mjs?v=duet42";
import { readCityHair } from "../party-lab/city-hair-selection.mjs";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { loadBoardActor } from "../party-lab/arena-world-actor.mjs";
const { levels, terrain } = Temple;
const V = T.Vector3,
  pi = Math.PI,
  colors = [0xff7736, 0x49efff],
  gold = 0xfeba59;
const themes = [
  [0x132439, 0x27656b, 0x484269, 0x448668, 0x96fbcf],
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

const back = new T.Group();
scene.add(back);
const sun = new T.DirectionalLight(0xffebcf, 2.45);
sun.position.set(-6, 10, 6);
scene.add(new T.HemisphereLight(0xfffaff, 0x9572b5, 1.22), sun);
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
const cutaways = new WeakMap();
// Fade only the deck intersecting a rising pawn, never cables, distant scenery or terrain state.
function revealCrossing(deck, active) {
  if (Boolean(deck.userData.crossing) === active) return;
  deck.userData.crossing = active;
  for (const part of deck.children) {
    const solid = (part.userData.solid ??= part.material);
    if (active && !cutaways.has(solid)) {
      const faded = solid.clone();
      faded.onBeforeCompile = solid.onBeforeCompile;
      faded.transparent = true;
      faded.opacity = 0.21;
      faded.depthWrite = false;
      cutaways.set(solid, faded);
    }
    part.material = active ? cutaways.get(solid) : solid;
  }
}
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
  const material = materials.get(id);
  if (!lit && !material.userData.weathered) {
    material.userData.weathered = true;
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 cutStone;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ncutStone=(modelMatrix*vec4(position,1.)).xyz;",
        );
      shader.fragmentShader =
        `varying vec3 cutStone;
     float stipple(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
     float vein(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       return mix(mix(stipple(a),stipple(a+vec2(1,0)),f.x),mix(stipple(a+vec2(0,1)),stipple(a+1.),f.x),f.y);}
     ` +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
     vec2 uvRock=cutStone.xy+vec2(.27,.57)*cutStone.z;
     float fleck=vein(uvRock*6.)*.5+vein(uvRock*22.)*.35+vein(uvRock*50.)*.15;
     float sediment=vein(uvRock*vec2(1.5,15.)+fleck*.55);
     float cavity=vein(uvRock*1.68+fleck*.31);
     float canopyShade=vein(uvRock*.61+sediment*.14);
     diffuseColor.rgb*=.44+.54*fleck+.36*sediment;
     diffuseColor.rgb*=.59+.57*smoothstep(.24,.71,canopyShade);
     diffuseColor.rgb*=.76+.29*smoothstep(.14,.54,cavity);
     diffuseColor.rgb+=vec3(.025,.045,.014)*smoothstep(.72,.9,cavity+fleck*.13);
     diffuseColor.rgb+=vec3(.042,.032,.018)*smoothstep(.68,.82,fleck);`,
        );
    };
  }
  return material;
}
function mesh(g, geo, c, x = 0, y = 0, z = 0, lit = false) {
  const o = new T.Mesh(geo, mat(c, lit));
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
// Batch colour variation into three shared finishes per moving assembly.
const finishes = new Map();
function finish(source, geo) {
  if (source.vertexColors || !source.color) return source;
  const key = source.isMeshBasicMaterial
    ? "inlay"
    : source.metalness
      ? "bronze"
      : "stone";
  if (!finishes.has(key)) {
    const material = source.clone();
    material.onBeforeCompile = source.onBeforeCompile;
    material.vertexColors = true;
    material.color.setHex(0xffffff);
    finishes.set(key, material);
  }
  const rgb = new Uint8Array(geo.attributes.position.count * 3);
  const { r, g, b } = source.color;
  for (let j = 0; j < rgb.length; j += 3) {
    rgb[j] = Math.round(255 * r);
    rgb[j + 1] = Math.round(255 * g);
    rgb[j + 2] = Math.round(255 * b);
  }
  geo.setAttribute("color", new T.BufferAttribute(rgb, 3, true));
  return finishes.get(key);
}
function bake(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    batches = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    geo.deleteAttribute("uv");
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const surface = finish(o.material, geo);
    if (!batches.has(surface)) batches.set(surface, []);
    batches.get(surface).push(geo);
  });
  g.clear();
  for (const [material, list] of batches) {
    g.add(new T.Mesh(mergeGeometries(list), material));
    list.forEach((x) => x.dispose());
  }
  return g;
}
function clear(g) {
  g.traverse((o) => {
    o.geometry?.dispose();
    if (o.isPoints && !o.userData.shared) o.material.dispose();
  });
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
    n = shape === 2 || (shape === 1 && rx < 0.18) ? 6 : 9;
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
// Single point field in world space. Drifting pollen, convection, crosswind
// and the two counter-rotating currents share geometry and one draw call.
const climate = { value: 0 };
mist.onBeforeCompile = (shader) => {
  shader.uniforms.climate = climate;
  shader.uniforms.elapsed = clock;
  shader.vertexShader =
    "uniform float climate,elapsed;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
    vec3 transformed = position;
    float d = position.z * .2;
    float t = elapsed*(.78+.29*sin(position.z));
    vec2 air = vec2(.44*sin(t+d), .24*t);
    if(climate==1.) air=vec2(.67*sin(t*1.6+d),t*2.);
    if(climate==2.) air=vec2(.91*sin(.7*t+d),-t*1.14);
    if(climate==3.) air=vec2(2.6*t,.34*sin(t*2.+d));
    if(climate==4.) air=vec2(-t*2.1,.93*cos(t*.8+d)+.53*t);
    if(climate==5.) {
      float a = .19*t*sign(d);
      air = mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy-position.xy;
    }
    transformed.xy=mod(position.xy+air+16.,32.)-16.;
    transformed.z=-abs(position.z)*.65;
    `,
    );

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
let key = "",
  boss,
  links,
  stand,
  mini = [],
  center = 7,
  cy = 2,
  dist = 19,
  lastWorld;
function landscape(g, w) {
  const [sky, haze, base, leaf, glow] = themes[w];
  scene.background = new T.Color(haze);
  scene.fog = new T.FogExp2(haze, 0.031);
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
  // Pools of grazing light distinguish each horizon from the playable plane.
  for (const side of [-1, 1]) {
    const x = side * (w === 4 ? 11 : 8);
    const shaft = patch(
      g,
      ["shaft", "smoke", "light", "wind", "cloud", "veil"][w],
      [7, 6, 9, 14, 16, 10][w],
      [19, 12, 21, 6, 8, 18][w],
      x,
      [6, 1, 7, 2, 3, 6][w] + side * 1.2,
      -8,
    );
    shaft.rotation.z = [0.28, -0.12, 0.4, 0.11, -0.18, 0.39][w] * side;
  }
}
// Each guardian wears the material it was forged from. The jaw and appendages
// remain separate from the baked body for their wind-up and recovery.
function effigy(g, w) {
  const root = group(g),
    mask = group(root),
    arms = [],
    jaw = group(root, 0, -0.21, 0.72);
  const [, , base, leaf, glow] = themes[w],
    dark = 0x271a36;
  const accent = [0xa1ff91, 0xff7a25, 0xb7ffff, 0xffeb78, 0xffecaa, 0xfc94ff][
    w
  ];
  for (const d of [-1, 1]) {
    const arm = group(root, d * 0.78, 0.24, -0.22);
    arms.push(arm);
    if (w === 0) {
      for (let j = 0; j < 5; j++) {
        const tip = d * (1.1 + j * 0.4);
        line(
          arm,
          [
            [0, -0.6, 0],
            [tip * 0.47, 1, j * 0.08],
            [tip, 1.65 - j * 0.31, 0],
            [tip * 1.23, 2.1 - j * 0.52, 0.32],
          ],
          0.12 - j * 0.014,
          0x543344,
        );
        for (let u = 0; u < 5; u++)
          plant(
            arm,
            tip * (0.73 + u * 0.1),
            1.54 - j * 0.32 + u * 0.05,
            0.13,
            0.55,
            u % 2 ? 0x4a9e57 : 0x258573,
          );
      }
      for (let j = 0; j < 7; j++)
        line(
          mask,
          [
            [d * 0.13, -0.2, -0.5],
            [d * (0.8 + j * 0.12), -1.1, 0.12],
            [d * (1.1 + j * 0.33), -2.6, 0.32],
            [d * (0.84 + j * 0.41), -4, 0.41],
          ],
          0.17,
          0x503246,
        );
    } else if (w === 1) {
      for (let j = 0; j < 5; j++) {
        stone(
          arm,
          d * (0.32 + j * 0.4),
          -0.54 - j * 0.17,
          0,
          0.64,
          1.6,
          0.83,
          j % 2 ? dark : 0x85392e,
        );
        ring(
          arm,
          0.36,
          0.055,
          accent,
          d * (0.32 + j * 0.4),
          0.33 - j * 0.17,
          0.76,
        );
      }
      for (let j = 0; j < 3; j++)
        stone(
          arm,
          d * (1.72 + j * 0.37),
          -2.22,
          0.3,
          0.3,
          1.47,
          0.44,
          0xaf6348,
          3,
        );
      for (let j = 0; j < 4; j++)
        stone(
          mask,
          d * (0.33 + j * 0.31),
          0.31,
          0,
          0.22,
          1.82 - j * 0.34,
          0.34,
          0x5f3534,
          3,
        );
    } else if (w === 2) {
      for (let j = 0; j < 11; j++) {
        const fin = group(arm, d * 0.23, j * 0.06, -0.2);
        fin.rotation.z = -d * (0.24 + j * 0.19);
        stone(
          fin,
          0,
          0,
          0,
          0.27,
          2.65 - 0.68 * Math.sin(j * 0.83),
          0.4,
          j % 2 ? 0x488ad9 : 0xb9feff,
          2,
        );
      }
      for (let j = 0; j < 5; j++)
        stone(
          mask,
          d * j * 0.22,
          -2.3 + j * 0.28,
          0,
          0.22,
          1.95,
          0.46,
          0x66badd,
          1,
        );
    } else if (w === 3) {
      for (let j = 0; j < 4; j++) {
        ring(arm, 1.26 - j * 0.22, 0.055, j % 2 ? gold : 0xb37839, d * 1.26, 0);
        stone(arm, d * 1.26, -0.71, 0, 0.34, 1.42, 0.32, accent, 1, true);
      }
      for (let j = 0; j < 8; j++)
        stone(
          mask,
          d * (0.55 + j * 0.09),
          0.7 - j * 0.29,
          0,
          0.67,
          0.31,
          0.6,
          j % 2 ? 0x283a62 : gold,
        );
    } else if (w === 4) {
      line(
        arm,
        [
          [0, 0, 0],
          [d * 1.1, 0.77, 0],
          [d * 2.5, 1.08, 0],
        ],
        0.22,
        0x643376,
      );
      for (let j = 0; j < 17; j++) {
        stone(
          arm,
          d * (0.08 + j * 0.1),
          j * 0.044,
          0,
          0.23,
          1.66 + j * 0.101,
          0.24,
          j % 4 === 0 ? gold : j % 2 ? 0x8757a4 : 0xffccb3,
          1,
        ).rotation.z = -d * (2.28 - j * 0.085);
      }
      stone(jaw, 0, -1.12, 0.36, 0.36, 1.39, 0.72, gold, 3);
    } else {
      for (let j = 0; j < 14; j++) {
        const ray = group(arm);
        ray.rotation.z = (-d * j * pi) / 13;
        stone(
          ray,
          0,
          1,
          0,
          0.16,
          1.37 + Math.sin(j * 2) * 0.49,
          0.28,
          colors[j % 2],
          1,
          true,
        );
      }
      ring(mask, 1.47, 0.07, gold);
      ring(mask, 1.66, 0.027, accent);
    }
    bake(arm);
  }
  if (w === 3)
    for (let j = 0; j < 6; j++)
      stone(
        mask,
        0,
        0.45 + j * 0.21,
        0,
        1.42 - j * 0.18,
        0.3,
        0.82,
        j % 2 ? gold : dark,
      );
  stone(
    mask,
    0,
    -0.83,
    0,
    1.22,
    1.88,
    1.07,
    w === 0 ? 0x674234 : base,
    w === 2 ? 2 : w === 4 ? 1 : 0,
  );
  for (const d of [-1, 1]) {
    const x = d * 0.49;
    stone(mask, x, -0.2, 0.86, 0.46, 0.67, 0.29, dark, 1).rotation.z =
      -d * 0.32;
    stone(mask, x, -0.04, 1.13, 0.13, 0.41, 0.12, accent, 1, true).rotation.z =
      -d * 0.62;
    line(
      mask,
      [
        [d * 0.09, 0.23, 1.03],
        [d * 0.58, 0.56, 1.08],
        [d * 1.24, 0.7, 0.62],
      ],
      0.105,
      w === 0 ? 0x62b267 : gold,
    );
    if (w === 0) plant(mask, x, 0.47, 0.2, 1.43, 0x6aab48);
    if (w !== 4)
      for (let j = 0; j < 4; j++)
        stone(
          jaw,
          d * (0.15 + j * 0.16),
          -0.63 + j * 0.05,
          0.18,
          0.099,
          0.46,
          0.11,
          accent,
          2,
        );
  }
  if (w === 1)
    for (let j = -3; j <= 3; j++)
      stone(jaw, j * 0.18, -0.62, 0.31, 0.07, 0.43, 0.11, accent, 1, true);
  stone(mask, 0, 0.36, 1.08, 0.15, 0.43, 0.12, accent, 1, true);
  bake(mask);
  bake(jaw);
  root.userData.pose = (t, b) => {
    arms.forEach(
      (o, i) =>
        (o.rotation.z =
          (i ? 1 : -1) *
          ((w === 4 ? 0.49 : 0.13) * Math.sin(t * (w === 4 ? 5 : 2)) +
            (b.warn ? 0.55 : 0) -
            (b.attack ? 0.42 : 0))),
    );
    jaw.position.y = -0.21 - (b.warn ? 0.2 : 0.04) * Math.abs(Math.sin(t * 6));
  };
  return root;
}
// Water lines run behind the walkable deck. Gauge needles and reflected rays
// use the exact values sampled by the fixed-step simulation.
function grove(l, s) {
  const scenery = group(set),
    flowers = group(set),
    branches = [],
    controls = [],
    swells = [];
  const cave = s.room === 1 || s.room === 3;
  for (const side of [-1, 1]) {
    const x = side * 10;
    for (let j = 0; j < 6; j++) {
      const z = -4 - j * 0.32;
      line(
        scenery,
        [
          [x + side * j, -4, z],
          [x - side * j * 0.48, 2, z],
          [x + side * 0.7, 6, z],
          [x - side * (j + 1), 10 + j * 0.65, z],
        ],
        0.16 + j * 0.073,
        cave ? 0x433346 : 0x553743,
      );
      if (cave)
        stone(
          scenery,
          x - side * j,
          10 + j * 0.38,
          z,
          1.6,
          1 + rand(),
          1.5,
          0x292639,
          2,
        );
      else
        for (let k = 0; k < 3; k++)
          stone(
            scenery,
            x - side * j + rand() * 2,
            10 + j * 0.5 + rand() * 2,
            z,
            2,
            1,
            1,
            0x29605b,
            2,
          );
    }
    const wave = group(set);
    swells.push(wave);
    for (let j = -2; j <= 2; j++)
      line(
        wave,
        [
          [j * 0.25, -0.25, 0],
          [j * 0.14, 0.22, 0.22],
          [j * 0.17 + 0.28, 0.7, 0],
        ],
        0.085,
        0xbd5743,
      );
    bake(wave);
  }
  for (const [x, r, h, k] of l.slabs) {
    if (k === "lift" || k === "roof" || k === "garden") continue;
    for (let u = x + 0.4; u < r; u += 1.4 + rand()) {
      plant(flowers, u, h, -0.76, 0.48 + rand() * 0.54, 0x65cf81);
      for (let j = 0; j < 5; j++)
        stone(
          flowers,
          u + 0.1 * Math.sin(j * 1.257),
          h + 0.49 + 0.1 * Math.cos(j * 1.257),
          -0.57,
          0.083,
          0.11,
          0.073,
          j % 2 ? 0xffbd77 : 0xff8096,
          1,
          true,
        );
    }
  }
  if (s.id === 1 && !s.room) {
    for (const x of [-5, 5]) {
      const b = group(set, x, 0, -0.4);
      branches.push(b);
      for (let k = 0; k < 4; k++)
        line(
          b,
          [
            [k * 0.23, 0, 0],
            [-0.44 + k * 0.24, 0.36, 0.23],
            [0.36 - k * 0.27, 0.7, 0],
            [(k - 1.5) * 0.86, 1, 0],
          ],
          0.13,
          0x669647,
        );
      bake(b);
    }
  }
  const ducts = [],
    waterways = [];
  const valve = l.nodes.find((n) => n[0] === "valve");
  if (valve) {
    const [, x, y] = valve;
    for (const [u, h] of [
      [s.room === 1 ? 9 : 0, s.room === 1 ? 1 : 3],
      [-11, -1],
    ]) {
      const path = [
        [x, y, -1.2],
        [x, y + 1, -1.4],
        [(x + u) / 2, h + 1.8, -1.4],
        [u, h + 1.5, -1.4],
      ];
      line(scenery, path, 0.125, 0x87584b);
      ducts.push(
        line(
          set,
          path.map(([v, w, z]) => [v, w, z + 0.13]),
          0.058,
          0x66ffff,
          true,
        ),
      );
      waterways.push(patch(set, "fall", 0.65, 2.2, u, h + 0.53, -1.15));
    }
  }
  // Boiler and wheel feeds follow the same live values used by the puzzle.
  const junction = l.nodes.find((n) => n[0] === "steam" || n[0] === "wheel");
  if (junction && !l.boss) {
    const [, tx, ty] = junction;
    l.nodes.forEach(([kind, x, y], index) => {
      if (kind !== "heat" && kind !== "feed") return;
      const path = [
        [x, y, -1.61],
        [x, y + 0.74, -1.61],
        [x * 0.61, ty + 0.38, -1.61],
        [tx, ty, -1.61],
      ];
      line(scenery, path, 0.096, 0x725045);
      const current = line(
        set,
        path.map(([u, v, w]) => [u, v, w + 0.1]),
        0.036,
        kind === "heat" ? 0xff9b44 : 0x7bf4ff,
        true,
      );
      controls.push((state) => {
        const n = state.n[index];
        current.visible = !state.story?.cut && n.value > 0.01;
        const flow = n.done ? 1 : Math.min(0.98, n.value / 0.57);
        current.geometry.setDrawRange(
          0,
          Math.floor((flow * current.geometry.index.count) / 3) * 3,
        );
      });
    });
  }
  const mirror = l.nodes.find((n) => n[0] === "mirror");
  const beams = [];
  if (mirror) {
    const side = s.id ? 1 : -1;
    beams.push(
      line(
        set,
        [
          [side * 8, mirror[2], -0.25],
          [0, mirror[2], -0.25],
        ],
        0.04,
        0xffdf86,
        true,
      ),
    );
    const out = line(
      set,
      [
        [0, 0, 0],
        [1, 0, 0],
      ],
      0.055,
      0xffeb96,
      true,
    );
    out.position.y = mirror[2];
    beams.push(out);
  }
  l.nodes.forEach(([kind, x, y], j) => {
    if (kind === "plate") return;
    const g = group(set, x, y, 0.29);
    const needle = group(g);
    if (kind === "lens") {
      for (let j = 0; j < 8; j++) {
        const petal = group(needle);
        petal.rotation.z = (j * pi) / 4;
        stone(petal, 0, 0.67, 0.05, 0.18, 0.39, 0.07, 0xf5bc62, 1, true);
      }
      bake(needle);
    } else if (kind === "wheel") {
      for (let z = 0; z < 10; z++) {
        const o = group(needle);
        o.rotation.z = (z * pi) / 5;
        line(
          o,
          [
            [0, 0.14, 0],
            [0, 1.11, 0],
          ],
          0.037,
          0x875134,
        );
        stone(o, 0, 1.08, 0, 0.27, 0.1, 0.13, 0xb47a49);
      }
      ring(needle, 1, 0.06, 0xdf974b);
      bake(needle);
    } else if (kind === "mirror" || kind === "valve") {
      line(
        needle,
        [
          [-0.68, 0, 0],
          [0.68, 0, 0],
        ],
        0.085,
        kind === "mirror" ? 0xe1ffff : gold,
        true,
      );
      stone(needle, 0.57, 0, 0, 0.18, 0.18, 0.14, 0xfef2aa, 1, true);
    } else {
      ring(g, 0.83, 0.034, 0x573244);
      stone(needle, 0, 0.83, 0, 0.09, 0.16, 0.09, 0xffe284, 1, true);
    }
    controls.push((state) => {
      const n = state.n[j];
      g.visible =
        !state.b ||
        (state.b.phase === 0 && j < 2) ||
        (state.b.phase === 2 && j >= 4 && !state.n[6].done);
      if (kind === "lens" && mirror)
        g.visible =
          n.done || j > l.nodes.indexOf(mirror) + 2 === !!state.rainmark;
      needle.rotation.z =
        kind === "wheel"
          ? n.angle
          : kind === "mirror"
            ? ((s.id ? -1 : 1) * n.angle * pi) / 8
            : kind === "valve"
              ? (n.angle * 2 * pi) / 3
              : 2.4 - 4.8 * n.value;
      if (state.story?.cut) g.visible = false;
    });
  });
  // The same six-point inlay appears in the cracked basalt and later in the guardian's crown.
  const inlay = group(set, 0, s.room === 2 ? 2.9 : 4, -3.5);
  if (s.room === 2 || s.room === 3 || l.boss) {
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3,
        x = Math.sin(a),
        y = Math.cos(a);
      line(
        inlay,
        [
          [x * 0.44, y * 0.44, 0],
          [x * 1.21, y * 1.21, 0],
          [x * 1.73, y * 1.73, 0],
        ],
        0.036,
        0xcfa36c,
        true,
      );
      stone(
        inlay,
        x * 1.73,
        y * 1.73,
        0,
        0.14,
        0.32,
        0.12,
        j ? 0x927865 : 0xffbf65,
        1,
        true,
      ).rotation.z = -a;
    }
    ring(inlay, 1.24, 0.042, 0xaa875d);
    ring(inlay, 1.39, 0.017, 0xf7c076);
    bake(inlay);
  }
  const shield = [-1, 1].map((sign) =>
    ring(set, 1.25, 0.066, 0xffbd62, sign * 9.4, 1, 0.17),
  );
  const rain = group(set);
  for (let j = 0; j < 65; j++) {
    const x = rand() * 25 - 12.5,
      y = rand() * 15 - 3;
    line(
      rain,
      [
        [x, y, -1],
        [x - 0.07, y - 0.34, -1],
      ],
      0.012,
      0xaeefff,
      true,
    );
  }
  bake(rain);
  const steam = patch(set, "wind", 3, 6, 0, 0, 0.4);
  const vents = patch(set, "smoke", 5, 4, 0, 4, 0);
  const falls = patch(set, "fall", 1.1, 4, 0, 5, -1.8);
  const glows = colors.map(() => patch(set, "halo", 2.5, 2.5, 0, 0, 0.25));
  const rays = patch(set, "light", 12, 16, 0, 6, -3);
  const jets = colors.map((_, i) =>
    patch(set, i ? "jet" : "torch", 1, 1, 0, 0, 0.39),
  );
  bake(scenery);
  bake(flowers);

  return (state, t) => {
    const life = Math.min(1, (state.id * 5 + state.room + state.bloom) / 10);

    flowers.visible = state.open || life > 0.56;
    if (flowers.visible)
      flowers.position.y = life > 0.56 ? 0 : -0.64 * (1 - state.bloom);
    rays.scale.x = 0.32 + 0.68 * life;
    falls.visible = !!valve && state.flow > 0.05 && state.room !== 1;
    falls.scale.x = 0.15 + state.flow;
    branches.forEach((b, j) => (b.scale.y = 4 * state.motion[j + 1]));
    swells.forEach((b, j) => {
      b.visible = !!state.b?.wave;
      if (b.visible) b.position.x = (j ? 1 : -1) * state.b.wave;
    });
    ducts.forEach((o, j) => {
      const n = state.n[l.nodes.indexOf(valve)];
      o.visible = waterways[j].visible = n.angle === j + 1;
      const fill = j ? state.bypass : state.flow;
      o.geometry.setDrawRange(
        0,
        Math.floor(((0.09 + 0.91 * fill) * o.geometry.index.count) / 3) * 3,
      );
      waterways[j].scale.x = 0.14 + 0.86 * fill;
    });
    controls.forEach((fn) => fn(state));
    beams.forEach((o) => (o.visible = !!state.beam));
    if (state.beam) {
      const [x, y, len] = state.beam;
      beams[1].rotation.z = Math.atan2(y, x);
      beams[1].scale.x = len;
    }
    inlay.visible = !state.story?.cut && !state.b;
    inlay.rotation.z = (state.bloom * pi) / 3;
    shield.forEach((o, i) => {
      o.visible = !!(state.b?.armor & (1 << i)) && !state.story?.cut;
      o.scale.setScalar(1 + 0.055 * Math.sin(6 * t + i));
    });
    rain.visible =
      state.story?.cut === "rain" ||
      (state.open && (state.room === 4 || state.room === 3));
    rain.position.y =
      state.story?.cut === "rain"
        ? ((state.story.age * 0.045) % 4) - 2
        : -((t * 7) % 4);
    steam.visible = !!state.gust;
    vents.visible = !!state.vent;
    if (state.gust) steam.position.set(state.gust.x, state.gust.y + 1.2, 0.3);
    state.p.forEach((p, i) => {
      const halo = glows[i],
        jet = jets[i];
      halo.visible = !i && p.hold >= 25;
      halo.position.set(p.x + p.face * 0.42, p.y + 1, -0.6);
      halo.scale.setScalar(Math.min(1.35, 0.38 + (p.hold || 0) / 92));
      jet.visible =
        p.hold > 14 && !p.down && Number.isFinite(p.ax) && !state.story?.cut;
      if (jet.visible) {
        const dist = Math.min(
          i ? 5 : 4,
          Math.max(
            0.68,
            ...state.shots
              .filter(
                (q) =>
                  q.stream &&
                  q.i === i &&
                  q.v * p.ax + q.vy * p.ay > 0 &&
                  Math.abs((q.x - p.x) * p.ay - (q.y - p.y - 1) * p.ax) < 0.74,
              )
              .map((q) => Math.hypot(q.x - p.x, q.y - p.y - 1) + 0.12),
          ),
        );
        jet.position.set(
          p.x + p.ax * (dist / 2 + 0.45),
          p.y + 1 + p.ay * (dist / 2 + 0.45),
          0.36,
        );
        jet.rotation.z = Math.atan2(p.ay, p.ax);
        jet.scale.set(dist, i ? 0.58 : 1.03, 1);
      }
    });
  };
}

// Restore offsets before the actor mixer samples its next pose.
function articulate(actor, p, i, t, dt, tug, box) {
  if (!actor.offsets) {
    actor.offsets = [];
    actor.root.traverse((b) => {
      if (b.isBone && /^(shoulder|elbow|hip|knee|ankle)_[LR]$/.test(b.name))
        actor.offsets.push({ b, base: b.quaternion.clone(), angle: 0 });
    });
  }
  for (const j of actor.offsets) {
    const { b, base } = j,
      [part, side] = b.name.split("_"),
      d = side === "L" ? 1 : -1;
    const wave = Math.sin(t * 6.5 + (d * pi) / 2);
    const bend = p.down ? 1 : p.carry || tug ? 0.52 : p.hold > 12 ? 0.22 : 0;
    let pose = { knee: bend, hip: -bend * 0.72, elbow: -bend * 0.55 };
    if (p.swim)
      pose = {
        hip: wave * 0.48,
        knee: 0.43 - 0.35 * wave,
        ankle: 0.28,
        shoulder: -1.6 + wave * 1.24,
        elbow: -0.54 - 0.44 * Math.cos(t * 6.5 + (d * pi) / 2),
      };
    else if (p.hang || p.haul || p.climb)
      pose = {
        shoulder: -2.76,
        elbow: p.hang ? -0.28 : -1.04,
        hip: d > 0 ? -1.06 : -0.42,
        knee: d > 0 ? 1.18 : 0.8,
      };
    else if (p.carry || tug)
      pose.shoulder = tug ? -1.2 : p.face * (box.x - p.x) > 0 ? -0.88 : -0.45;
    else if (p.dash) {
      pose.shoulder = 0.55 + d * 0.24;
      pose.hip = -0.5 + d * 0.44;
      pose.knee = 0.68 - d * 0.42;
    } else if (p.recoil) {
      const release = Math.sin((pi * p.recoil) / 19);
      pose.shoulder = i
        ? -1.1 - release * (0.62 + 0.2 * d)
        : -1.45 + release * 0.75;
      pose.elbow = i ? -0.28 : -0.9 * release;
      pose.knee = 0.36 * release;
    } else if (p.hold > 12) {
      const charge = Math.min(1, p.hold / 50);
      pose.shoulder = i ? -1.3 + 0.22 * wave : -0.74 - 0.45 * charge + d * 0.22;
      pose.elbow = i ? -0.36 + 0.22 * wave : -0.7 * charge;
      pose.knee = charge * (i ? 0.16 : 0.38);
    } else if (p.freeze) {
      pose.shoulder = -0.69 - 0.24 * d;
      pose.elbow = -0.46;
    } else if (p.down) pose.shoulder = -0.7 + d * 0.36;
    base.copy(b.quaternion);
    j.angle += ((pose[part] || 0) - j.angle) * (1 - Math.exp(-dt * 16));
    b.rotateX(j.angle);
  }
}

// Layer accents on top of the city mixer, then undo them before its next sample.
function prepareRig(actor) {
  const names = [
    "head",
    "neck",
    "chest",
    "spine",
    "shoulder_L",
    "elbow_L",
    "wrist_L",
    "shoulder_R",
    "elbow_R",
    "wrist_R",
    "ankle_L",
    "ankle_R",
  ];
  const joints = names
    .map((n) => actor.root.getObjectByName(n))
    .filter((b) => b?.isBone);
  const frames = joints.map((b) => [b, new T.Quaternion()]);
  const vec = new V();
  const feet = joints.filter((b) => b.name.startsWith("ankle"));
  const sole = () =>
    Math.min(...feet.map((b) => b.getWorldPosition(vec).y)) -
    actor.root.position.y;
  const rest = sole();
  let saved = false,
    turn = 0,
    velocity = 0,
    rise = 0;
  actor.resetAccents = () => {
    if (saved) for (const [b, q] of frames) b.quaternion.copy(q);
    actor.root.position.y -= rise;
    rise = 0;
    saved = false;
  };
  actor.accents = (p, i, t, dt, d, mate) => {
    const a = d?.actors[i],
      film = !!d?.cut;
    const talk = a && d.who === i ? d.weight : 0;
    const settled =
      film || (!p.down && !p.swim && !p.hang && !p.haul && p.on >= 0);
    const idle = settled && (a ? a.mode === "idle" : Math.abs(p.v) < 0.25);
    const breath = Math.sin(t * (i ? 2.2 : 2.68) + i * 2.4);
    const beat = !talk
      ? 0
      : talk *
        (0.65 * Math.sin(d.elapsed * 0.23) + 0.35 * Math.sin(d.elapsed * 0.47));
    const glance =
      idle && !film && Math.abs(mate.x - p.x) < 4
        ? Math.sin(t * 0.94 + i) * 0.09
        : 0;
    const spell = a || p.down ? 0 : Math.sin(pi * Math.min(1, p.cast / 15));
    const landing = settled && !film ? Math.sin((pi * p.land) / 10) : 0;
    const recover =
      !film && p.inv > 76 && !p.haul ? Math.sin((pi * (100 - p.inv)) / 24) : 0;
    const drop =
      !settled && !p.swim && !p.hang && !p.haul && !p.down
        ? T.MathUtils.clamp(-p.vy / 9, -1, 1)
        : 0;
    const change = T.MathUtils.clamp(
      (velocity - p.v) * p.face * 0.065,
      -0.27,
      0.27,
    );
    turn += ((film ? 0 : change) - turn) * (1 - Math.exp(-dt * 14));
    velocity = p.v;
    const concern = a && ["stoop", "brace"].includes(d.action) ? d.weight : 0;
    const startled = a && d.action === "startle" ? d.weight : 0;
    const attention = film && d.action === "point" ? -0.17 * d.weight : 0;
    const sway = idle ? 0.027 * Math.sin(t * 1.14 + i) : 0;
    const hand =
      talk && !a.reach && !a.gesture
        ? talk * (0.22 + 0.13 * Math.sin(d.elapsed * 0.082))
        : 0;
    for (const [b, q] of frames) {
      q.copy(b.quaternion);
      const [part, side] = b.name.split("_"),
        sign = side === "L" ? 1 : -1;
      if (part === "chest") {
        b.rotateX(
          0.018 * breath +
            0.15 * landing +
            0.13 * recover +
            0.09 * drop +
            turn +
            0.15 * concern,
        );
        b.rotateY(spell * (i ? -0.21 : 0.26) + sway + beat * 0.045);
        b.rotateZ(sway + spell * (i ? 0.14 : -0.08));
      } else if (part === "head") {
        b.rotateX(
          attention +
            beat * 0.062 +
            concern * 0.16 -
            0.13 * startled -
            0.05 * drop +
            0.016 * breath,
        );
        b.rotateY(glance + 0.06 * Math.sin(t * 1.51 + i) * Number(idle));
        b.rotateZ(-sway * 1.7 + 0.096 * concern * (i ? 1 : -1));
      } else if (part === "neck") b.rotateX(-0.45 * turn + 0.054 * landing);
      else if (part === "spine") b.rotateZ(sway * 0.68);
      else if (part === "shoulder") {
        b.rotateZ(
          sign *
            (0.018 * breath +
              0.15 * startled +
              0.16 * landing +
              0.18 * Math.max(0, drop)),
        );
        if (side === "L")
          b.rotateX(-hand - spell * (i ? 1.08 : 0.32) + 0.08 * recover);
      } else if (part === "elbow" && side === "L")
        b.rotateX(-hand * 1.36 - spell * (i ? 0.38 : 0.74) - 0.16 * concern);
      else if (part === "wrist")
        b.rotateZ(sign * (0.044 * breath + 0.22 * spell + 0.18 * hand));
    }
    saved = true;
    if (settled && feet.length === 2) {
      rise = T.MathUtils.clamp(
        rest - sole(),
        idle ? -0.09 : -0.046,
        idle ? 0.09 : 0.046,
      );
      actor.root.position.y += rise;
    }
  };
}

function build(s) {
  clear(set);
  clear(ground);

  mini = [];
  seed = 42 + (s?.room || 0) * 17 + (s?.id || 0) * 110;
  const l = s ? Temple.layout(s) : levels[0],
    w = l.world,
    [, , base, leaf, glow] = themes[w];
  if (lastWorld !== w) {
    clear(back);
    landscape(back, w);
    climate.value = w;
    mist.color.setHex(
      [0xffedab, 0xffaa62, 0xc6fcff, 0xffda84, 0xfff6fd, 0xfdb6ff][w],
    );
    lastWorld = w;
    sun.color.setHex(
      [0xffefd5, 0xffbe93, 0xb6ecff, 0xffca8a, 0xffecd0, 0xffbcf6][w],
    );
  }
  if (w > 0) {
    const night = [0, 0x5d263a, 0x24447e, 0x774044, 0x655684, 0x341858];
    scene.background.setHex(s?.arena ? night[w] : themes[w][1]);
    scene.fog.color.copy(scene.background);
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
  const forest = w === 0 ? grove(l, s) : null;
  const environment = forest
    ? canopy(
        l,
        s,
        set,
        { group, stone, line, ring, mesh, bake, patch, rand },
        quality,
      )
    : null;
  const storySet = forest
    ? stageHistory(s, set, { group, line, ring, stone, mesh, patch, bake })
    : null;
  const fixed = group(ground);
  const [gx, gy] = l.exit;
  const archway = (forest || s.arena) && l.boss ? group(set) : fixed;
  arch(archway, gx, gy + 1, -1.4, 1.45, base, gold);
  if (archway !== fixed) bake(archway);
  const portal = patch(set, "portal", 2.8, 3.5, gx, gy + 1.38, -1);
  const shrine = group(fixed, ...(l.relic || [0, 0]), -0.72);
  if (l.relic)
    for (const d of [-1, 1]) {
      line(
        shrine,
        [
          [d * 0.71, 0, 0],
          [d * 0.8, 0.7, 0],
          [d * 0.46, 1.42, 0],
          [0, 1.72, 0],
        ],
        0.085,
        leaf,
      );
      stone(shrine, d * 0.71, 0, 0, 0.22, 0.5, 0.2, base);
    }
  const jewel = group(set, ...(l.relic || [0, 0]));
  stone(jewel, 0, 0.44, 0, 0.26, 0.76, 0.26, gold, 1, true);
  ring(jewel, 0.45, 0.022, glow, 0, 0.84);
  const rigging = [],
    facets = new Map();
  const slabs = terrain(s)
    .filter((v, j) => j < l.slabs.length || v[3] === "frozen")
    .map(([x, r, h, k, , poolIndex], j) => {
      const g = group(set),
        width = r - x,
        deck = group(g);
      const obsidian = k === "frozen" && l.pools[poolIndex][3] === "lava";
      const crystal =
        !obsidian && ["ice", "brittle", "floe", "frozen"].includes(k);
      const metal = k === "lift" || w === 1,
        top = obsidian
          ? 0x241d39
          : crystal
            ? 0xb7faff
            : metal
              ? 0xbb7658
              : k === "swing"
                ? 0xaf7250
                : leaf;
      const count = Math.ceil(width / 0.83);
      for (let i = 0; i < count; i++) {
        const a = width * ((i + 0.5) / count - 0.5),
          span = width / count;
        stone(
          deck,
          a,
          -0.46,
          0,
          span * 0.69,
          0.39,
          1.02,
          metal ? 0x442f40 : base,
          3,
        );
        stone(deck, a, -0.17, 0, span * 0.68, 0.17, 1.07, top);
        if (crystal) stone(deck, a, -0.42, 0.86, 0.25, 0.32, 0.21, 0x69ceff, 1);
        else if (metal || w === 3)
          stone(deck, a, -0.34, 0.94, 0.08, 0.16, 0.1, gold, 1, true);
        else if (w === 0 && rand() < 0.72) {
          plant(
            deck,
            a,
            0,
            -0.7,
            0.35 + rand() * 0.5,
            rand() < 0.6 ? 0x79b852 : 0x31997a,
          );
          const len = 0.5 + rand() * 0.66;
          line(
            deck,
            [
              [a, -0.1, 1],
              [a + 0.1, -0.46, 1],
              [a - 0.1, -len, 1],
            ],
            0.026,
            0x497e43,
          );
          for (let n = 0; n < 5; n++)
            stone(
              deck,
              a + 0.1 * Math.sin(n),
              (-len * n) / 5 - 0.18,
              1,
              0.08,
              0.21,
              0.06,
              0x86b348,
              1,
            ).rotation.z = n % 2 ? 0.8 : -0.8;
        }
        if (!k && h <= 0 && l.spawn[1] >= 0) {
          const height = w === 4 ? 1.5 + rand() * 2.5 : 4.8 + rand();
          for (let row = 0; row < 4; row++)
            stone(
              fixed,
              a + (x + r) / 2,
              h - ((row + 1) * height) / 4 - 0.28,
              0,
              span * (0.8 + rand() * 0.22),
              height / 4 + 0.16,
              1.04,
              row % 2 === 0 ? base : themes[w][0],
              w === 4 ? 3 : 0,
            );
        }
      }
      line(
        deck,
        [
          [-width / 2, -0.18, 1],
          [0, -0.21, 1],
          [width / 2, -0.18, 1],
        ],
        0.027,
        crystal ? 0x64ffff : metal ? gold : glow,
        true,
      );
      if (forest && !crystal && !obsidian) {
        const radius = width * 0.46;
        if (k === "garden" || metal || k === "roof") {
          for (const d of [-1, 1]) {
            line(
              deck,
              [
                [0, -1.14, 0.37],
                [d * radius * 0.46, -0.67, 0.8],
                [d * radius, -0.19, 0.88],
              ],
              metal ? 0.092 : 0.14,
              metal ? 0x90503a : 0x37554a,
            );
            line(
              deck,
              [
                [0, -0.85, 0.81],
                [d * radius * 0.52, -0.44, 0.96],
                [d * radius, -0.18, 1],
              ],
              0.027,
              0xd2a660,
            );
          }
          stone(deck, 0, -1.24, 0.6, 0.43, 0.94, 0.44, base, 3);
          stone(
            deck,
            0,
            -1.06,
            1,
            0.14,
            0.65,
            0.12,
            metal ? gold : glow,
            1,
            true,
          );
        } else if (!k && h === 0) {
          for (let i = 0; i < width - 1; i += 2.36) {
            const u = i - width / 2 + 1;
            line(
              deck,
              [
                [u - 1, -0.23, 0.98],
                [u - 0.36, -0.88, 1.06],
                [u + 1, -0.27, 1],
              ],
              0.105,
              0x37554a,
            );
            stone(deck, u, -1.24, 1, 0.24, 0.71, 0.23, 0x795f4e, 3);
            stone(deck, u, -1.1, 1.2, 0.064, 0.39, 0.06, 0xe1ba69, 1);
          }
        }
      }
      if (forest && crystal) {
        const pane = patch(g, "prism", width, 0.62, 0, -0.31, 1.08);
        const drip = patch(g, "spray", 0.15, 0.38, 0, 0, 1.14);
        facets.set(j, { pane, drip });
      }
      bake(deck);
      g.userData.deck = deck;
      if (!s.arena && (k === "lift" || k === "swing")) {
        for (const d of [-1, 1]) {
          const ax = d * (width / 2 - 0.09);
          const cable = line(
            g,
            [
              [ax, 0, -0.48],
              [ax, 1, -0.48],
            ],
            0.035,
            0xc39755,
          );
          rigging.push({ cable, j, length: Math.abs(l.slabs[j][5]) + 2 });

          const drum = group(
            set,
            ax + (x + r) / 2 + l.slabs[j][4] * 0.5,
            h + Math.abs(l.slabs[j][5]) + 2,
            -0.6,
          );
          if (forest) {
            const { x: cx, y: cy } = drum.position;
            line(
              fixed,
              [
                [cx, cy, -0.78],
                [cx, cy, -2.7],
                [cx + d * 0.52, cy + 0.38, -3.1],
              ],
              0.18,
              0x523a41,
            );
            line(
              fixed,
              [
                [cx, cy, -0.86],
                [cx - d * 0.6, cy + 0.47, -1.2],
                [cx - ax, cy + 0.62, -1.22],
              ],
              0.089,
              0x976445,
            );
          }
          ring(drum, 0.37, 0.063, 0xb6753c);
          if (forest) {
            stone(drum, 0, -0.14, 0, 0.14, 0.28, 0.16, gold, 1);
            for (let m = 0; m < 8; m++) {
              const spoke = group(drum);
              spoke.rotation.z = (m * pi) / 4;
              stone(
                spoke,
                0,
                0.07,
                0,
                0.046,
                0.36,
                0.08,
                m % 2 ? 0x694435 : gold,
              );
            }
            bake(drum);
            rigging[rigging.length - 1].drum = drum;
          }
        }
      }
      return g;
    });
  const ambient = [];
  for (let j = -16; j < 17; j += 6) {
    if (s.arena && Math.abs(j) < 8) continue;
    if (w === 1) {
      const cog = group(set, j, 3 + rand() * 5, -4.7);
      ring(cog, 2.15, 0.23, 0x502f40);
      ring(cog, 0.56, 0.18, 0xd57132);
      for (let a = 0; a < 18; a++) {
        const tooth = group(cog);
        tooth.rotation.z = (a * pi) / 9;
        stone(tooth, 0, 2, 0, 0.26, 0.53, 0.29, 0x713642);
        if (a % 3 === 0)
          line(
            tooth,
            [
              [0, 0.52, 0],
              [0, 2.07, 0],
            ],
            0.17,
            0x532939,
          );
      }
      bake(cog);
      ambient.push((t) => (cog.rotation.z = Math.sin(j) * t * 0.26));
      patch(set, "ember", 6, 12, j, 1, -2);
    } else if (w === 2) {
      for (let n = 0; n < 8; n++) {
        const h = rand() * 3 + 1;
        stone(
          fixed,
          j + rand() * 5,
          8,
          -3,
          0.42,
          h,
          0.48,
          n % 2 ? 0x92cfff : 0x558dc6,
          2,
        ).rotation.z = pi;
      }
      patch(set, "frost", 3, 14, j, 2, -4);
    } else if (w === 3) {
      for (const d of [-1, 1]) {
        const ob = group(fixed, j + d * 1.8, 0, -5);
        stone(ob, 0, -4, 0, 0.55, 9, 0.8, 0x8c5051);
        stone(ob, 0, 5, 0, 0.6, 1.65, 0.68, gold, 2);
        for (let z = 0; z < 9; z++)
          line(
            ob,
            [
              [-0.18, z * 0.6, 0.75],
              [0, z * 0.6 + 0.19, 0.75],
              [0.18, z * 0.6, 0.75],
            ],
            0.034,
            gold,
            true,
          );
      }
    } else if (w === 4) {
      const cloud = patch(set, "cloud", 12, 6, j, rand() * 9, -4);
      ambient.push(
        (t) => (cloud.position.x = j + Math.sin(t * 0.21 + j) * 2.5),
      );
    } else if (w === 5) {
      const astrolabe = group(set, j, 6, -5);
      for (let n = 0; n < 3; n++)
        ring(astrolabe, 2 + n * 0.62, 0.038, n === 2 ? gold : glow).rotation.y =
          n * 0.82;
      ambient.push((t) => {
        astrolabe.rotation.y = t * 0.46;
        astrolabe.rotation.z = t * 0.32;
      });
    }
  }
  const heat = [];
  const lavaTips = [];
  const hearth = new T.PointLight(0xff702d, 0, 5);
  set.add(hearth);
  const hotSpots = l.pools
    .filter((p) => p[3] === "lava")
    .map(([x, r, h]) => [(x + r) / 2, h]);
  l.nodes.forEach(([kind, x, y], j) => {
    if (kind === "fire" || kind === "heat") hotSpots.push([x, y, j]);
  });

  const waterBodies = [];
  for (const [x, r, y, k, d] of l.pools) {
    const body = group(set, 0, y - d, 0);
    waterBodies.push(body);
    const width = r - x,
      c = (x + r) / 2,
      hot = k === "lava";
    const flameBed = group(set);
    heat.push(flameBed);
    patch(
      body,
      hot ? "lava" : k === "sand" ? "sand" : "sea",
      width,
      d + 0.08,
      c,
      d * 0.5,
      0.77,
      true,
    );
    patch(
      body,
      hot ? "lava" : k === "sand" ? "sand" : "sea",
      width,
      d,
      c,
      d * 0.5,
      -0.72,
      true,
    );
    if (hot) {
      for (let j = x + 0.4; j < r; j += 1.2) {
        const flame = patch(
          flameBed,
          "fire",
          1.56 + rand(),
          1.2 + rand() * 1.4,
          j,
          y + 0.64,
          -0.56,
        );
        lavaTips.push([
          flame,
          heat.length - 1,
          Math.floor(((j - x) * Math.ceil(width / 1.65)) / width),
        ]);
        ambient.push((t) => {
          flame.scale.y = 0.95 + 0.27 * Math.sin(j * 7 + t * 3);
          flame.rotation.z = 0.18 * Math.sin(j + t * 4);
        });
        patch(flameBed, "halo", 2.5, 2.1, j, y + 0.15, -0.7);
      }
      patch(set, "smoke", width, 3, c, y + 1.35, 0);
      ambient.push(motesAt(flameBed, c, y, width, false));
    }
  }
  if (l.fall) {
    const [x, y] = l.fall;
    patch(set, w === 2 ? "frost" : "fall", 2.4, 12, x, y + 5, -1.55);
    patch(set, "smoke", 4, 1.7, x, y + 0.2, -0.9);
    ambient.push(motesAt(set, x, y, 3, true));
  }
  if (!w) {
    for (const d of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const a = d * (7 + rand() * 4),
          z = -3 - rand() * 2;
        line(
          fixed,
          [
            [a * 1.32, 14, z],
            [a, 6, z],
            [a * 1.14, 2, z],
            [a * 0.53, -1, z],
          ],
          0.16 + rand() * 0.52,
          j % 2 ? 0x523a41 : 0x68434b,
        );
        for (let b = 0; b < 10; b++)
          plant(
            fixed,
            a + rand() * 3 - 1,
            5 + rand() * 3,
            z,
            1.45,
            b % 2 ? 0x30634c : 0x52874d,
          );
      }
      if (s.room === 0 || s.room === 4)
        arch(fixed, d * (s.id ? 6 : 3.8), 2.15, -5, 2.85, 0x355157, 0x85d298);
      if (s.room === 1) {
        for (let u = 0; u < 9; u++) {
          const x = d * (u * 1.45 + 0.7),
            h = 8 + Math.cos(u * 0.8) * 1.1;
          stone(fixed, x, h, -3.8, 1.63, 2.5, 1.8, 0x302d43, 2);
          line(
            fixed,
            [
              [x, h - 1, -2.4],
              [x + 0.3, h - 2, -2.6],
              [x, h - 3 - rand(), -2.8],
            ],
            0.06,
            0x35846b,
          );
        }
      }
      if (s.room === 3) {
        for (const x of [d * 2.45, d * 5.4]) {
          line(
            fixed,
            [
              [x, -2, -3],
              [x, 4, -3],
              [x * 0.8, 6, -3],
              [x * 0.8, 12, -3],
            ],
            0.28,
            0x71453a,
          );
          for (let h = 1; h < 10; h += 2)
            ring(
              fixed,
              0.37,
              0.058,
              0xb37f4c,
              h > 5 ? x * 0.8 : x,
              h,
              -3,
            ).rotation.x = pi / 2;
        }
      }
    }
  }
  if (!w)
    for (let j = -14; j <= 14; j += 2) {
      const fern = group(
        set,
        j,
        (s.room === 1 ? -5.5 : -2.85) - rand() * 1.5,
        3,
      );
      plant(fern, 0, 0, 0, 1 + rand() * 1.5, 0x103443);
      ambient.push((t) => (fern.rotation.z = Math.sin(t + j) * 0.13));
    }
  for (let j = -16; j <= 16; j += 5) {
    const ray = patch(set, "light", 4 + rand() * 2, 20, j, 5, -2);
    ray.rotation.z = -0.32;
    patch(set, "smoke", 10, 4, j, 0, -3);
  }
  bake(fixed);
  const mirrorIndex = l.nodes.findIndex((n) => n[0] === "mirror");
  const machines = l.nodes.map(([k, x, y, link], j) => {
    const g = group(set, x, y, -0.12),
      gear = group(g);
    const bits = Temple.traits[k] || 0;
    const c = bits === 1 ? colors[0] : bits === 2 ? colors[1] : gold;
    if (k === "plate") {
      stone(g, 0, 0, 0, 0.85, 0.12, 1, gold);
      for (const d of [-1, 1])
        line(
          gear,
          [
            [d * 0.35, 0.59, 0],
            [0, 0.32, 0],
          ],
          0.04,
          gold,
          true,
        );
      return { g, gear };
    }
    ring(gear, 0.59, 0.062, 0x644043);
    ring(gear, 0.48, 0.024, c);
    for (let a = 0; a < 12; a++) {
      const tooth = group(gear);
      tooth.rotation.z = (a * pi) / 6;
      stone(
        tooth,
        0,
        0.49,
        0,
        0.086,
        a % 3 ? 0.18 : 0.32,
        0.088,
        a % 3 ? gold : c,
        1,
        true,
      );
      if (k === "wheel" || k === "turbine")
        plant(tooth, 0, 0.12, 0, 0.26, base);
    }
    bake(gear);
    const heart = group(g);
    if (k === "vine")
      for (let m = 0; m < 4; m++)
        line(
          heart,
          [
            [-0.79, -0.71 + m * 0.18, 0.08],
            [-0.4, -0.36, 0.1],
            [0.43, 0.33 - m * 0.2, 0.1],
            [0.74, 0.92 - m * 0.3, 0.15],
          ],
          0.055,
          0x975038,
        );
    if (k === "seed" || k === "vine")
      plant(heart, 0, -0.43, 0.04, 0.84, 0x82c758);
    if (k === "mirror") {
      const mirror = group(heart);
      for (let a = 0; a < 4; a++)
        ring(mirror, 0.71 + a * 0.05, 0.019, gold).scale.x = 0.43;
      mirror.rotation.z = 0.75;
      ambient.push((t) => (mirror.rotation.y = Math.cos(t) * 0.47));
    }
    if (k === "steam" || k === "heat") {
      for (const d of [-1, 1])
        line(
          g,
          [
            [d * 0.32, -0.87, -0.31],
            [d * 0.85, -0.22, -0.32],
            [d * 0.85, 0.31, -0.31],
          ],
          0.088,
          0x8c543a,
        );
    }
    if (k === "ice") plant(heart, 0, -0.88, 0.04, 1.4, 0x93eaff);
    if (k === "fire") {
      patch(heart, "fire", 2, 2.64, 0, 0.06, 0.08);
      patch(heart, "smoke", 1.7, 2, 0, 1.35, 0);
      ambient.push(motesAt(heart, 0, 0, 1, false));
    } else
      for (const i of [0, 1])
        if (bits & (1 << i))
          patch(
            heart,
            i ? "drop" : "fire",
            0.88,
            1,
            bits === 3 ? (i ? 0.19 : -0.19) : 0,
            0,
            0.21,
          ).userData.bit = 1 << i;
    if (forest) {
      const status = group(g, 0, 0, 0.24);
      for (let m = 0; m < 6; m++) {
        const petal = group(status);
        petal.rotation.z = (m * pi) / 3;
        stone(petal, 0, 0.21, 0, 0.08, 0.32, 0.055, glow, 1, true);
      }
      bake(status);
      g.userData.seal = status;
      if (k === "heat" || k === "vine" || k === "fire" || k === "feed") {
        const fx = patch(
          g,
          k === "feed" ? "surge" : k === "fire" ? "veil" : "fire",
          1.27,
          1.62,
          0,
          0.34,
          0.26,
        );
        g.userData.fx = fx;
      }
    }
    const sprout = group(g);
    plant(sprout, 0, -1, -0.44, 2.1, 0x76ac48);
    return { g, gear, heart, sprout };
  });
  const crate = group(set);
  if (s.box) {
    stone(crate, 0, 0, 0, 0.6, 1, 0.63, 0x78463e);
    for (const d of [-1, 1])
      line(
        crate,
        [
          [d * 0.43, 0.08, 0.51],
          [-d * 0.43, 0.92, 0.51],
        ],
        0.06,
        gold,
      );
    ring(crate, 0.23, 0.05, gold, 0, 0.5, 0.62);
  }
  if (s.box && forest) {
    for (const d of [-1, 1]) {
      for (const y of [0.1, 0.89])
        stone(crate, d * 0.41, y - 0.08, 0.5, 0.16, 0.2, 0.16, 0x96633a);
      ring(crate, 0.16, 0.033, 0xb48850, d * 0.53, 0.55, 0.18).rotation.y =
        pi * 0.38;
    }
    stone(crate, 0, 0.31, 0.63, 0.12, 0.41, 0.08, glow, 1, true);
    bake(crate);
  }
  const coils = colors.map((_, i) =>
    patch(set, i ? "pressure" : "kindle", 1.6, 1.6, 0, 0, 0.67),
  );
  const streams = forest
    ? null
    : colors.map((_, i) => patch(set, i ? "jet" : "torch", 1, 1, 0, 0, 0.36));
  const breaker = patch(set, "breaker", 1.72, 2.16, 0, 0, 0.61);
  const wake = patch(set, "torch", 2.5, 0.91, 0, 0, 0.53);
  const quench = patch(set, "temper", 3.1, 3.1, 0, 0, 0.73);
  const metal = l.nodes.map(([kind, x, y]) =>
    ["heat", "ice", "vine", "seed", "wheel"].includes(kind)
      ? patch(
          set,
          kind === "heat" || kind === "vine" ? "ember" : "frost",
          1.72,
          1.82,
          x,
          y,
          0.45,
        )
      : null,
  );
  const dunes = [];
  l.pools.forEach(([left, right, h, type], j) => {
    if (type !== "sand") return;
    const width = (right - left) / s.cells[j].length;
    s.cells[j].forEach((_, k) =>
      dunes.push([
        j + "-" + k,
        patch(set, "ember", width, 0.74, left + width * (k + 0.5), h + 0.1, 1),
        patch(set, "sea", width, 0.34, left + width * (k + 0.5), h, 1),
      ]),
    );
  });
  const traces = (l.wind || []).map(([x, r, h]) =>
    patch(set, "veil", r - x, h + 1, (x + r) / 2, h / 2, 0.46),
  );
  // Animated roots share the lift transform. All leaves are baked once.
  const roots = [];
  if (s.id === 1 && s.room === 0)
    for (const side of [-1, 1]) {
      const root = group(set, side * 5, 0, -0.54);
      for (const sign of [-1, 1]) {
        line(
          root,
          [
            [0, 0, 0],
            [sign * 0.36, 1, 0.12],
            [-sign * 0.24, 2.6, 0],
            [sign * 1.24, 4, 0],
          ],
          0.12,
          0x538456,
        );
        for (let i = 1; i < 6; i++) {
          const leaf = stone(
            root,
            sign * (0.25 + i * 0.11),
            i * 0.63,
            0.21,
            0.17,
            0.65,
            0.09,
            i % 2 ? 0x95d759 : 0x36ab88,
          );
          leaf.rotation.z = -sign * 0.92;
        }
      }
      bake(root);
      roots.push(root);
    }
  const rope = s.id === 10 ? group(set, 0, 0.9, 0.53) : null;
  if (rope) {
    for (const sign of [-1, 1]) {
      line(
        rope,
        [
          [0, 0, 0],
          [sign * 0.67, -0.15, 0],
          [sign * 1.36, -0.15, 0],
          [sign * 2, 0, 0],
        ],
        0.045,
        gold,
        true,
      );
      for (let i = 0; i < 4; i++)
        stone(
          rope,
          sign * (1.72 + i * 0.11),
          0,
          0,
          0.07,
          0.28,
          0.09,
          sign === 1 ? colors[1] : colors[0],
          1,
          true,
        );
    }
    bake(rope);
  }
  const memory = l.relic
    ? patch(set, "shaft", 1.4, 3.6, l.relic[0], l.relic[1] + 1.4, -0.5)
    : null;
  const vapourPath = (l.wind || []).map(([x, r, h]) =>
    patch(set, "cloud", r - x, 0.9, (x + r) / 2, 0.25, 0.21),
  );
  const vapor = patch(set, "vapor", 4.3, 5.7, 0, 0, 0.29);
  const gusts = (l.wind || []).map(([x, r, h]) =>
    patch(set, "wind", r - x, h + 2, (x + r) / 2, h / 2, 0),
  );
  const shadows = colors.map(() => {
    const o = patch(set, "shadow", 1.42, 0.84, 0, 0, 0);
    o.rotation.x = -pi / 2;
    return o;
  });
  const hands = colors.map((_, i) =>
    patch(set, i ? "drop" : "fire", 0.67, 0.82, 0, 0, 0),
  );
  const ripples = colors.map(() => patch(set, "ripple", 2, 0.41, 0, 0, 0.91));
  const returns = colors.map((_, i) =>
    patch(set, i ? "ripple" : "flash", 1.58, 1.6, 0, 0, 0.43),
  );
  const trails = [],
    bursts = [];
  boss = l.boss
    ? forest
      ? warden(set, { group, line, stone, ring, plant, patch, bake, effigy })
      : s.arena
        ? procession(set, l, { mesh, group, line, stone, bake, ring, patch })
        : null
    : null;
  animate = (state, t, direction) => {
    const a = terrain(state);
    portal.visible =
      Temple.cleared(state) &&
      state.n.every((n) => n.done) &&
      (!state.arena || !!state.b?.dead);
    jewel.visible =
      !!l.relic && !state.secrets && !(state.id === 0 && state.crack[9]);
    if (forest) {
      forest(state, t);
      environment(
        state,
        t,
        direction,
        sun,
        scene,
        document.body.dataset.motion !== "0",
      );
      portal.visible = state.open;
      if (archway !== fixed) {
        archway.visible = state.open && !direction?.cut;
        archway.position.y = -3.8 * (1 - state.bloom);
      }
    }
    jewel.rotation.y = t * 2;
    if (state.box) crate.position.set(state.box.x, state.box.y, 0);
    const source = hotSpots.find(
      ([x, , j]) =>
        Math.abs(center - x) < 9 && (j === undefined || !state.n[j].done),
    );
    hearth.intensity = source && quality >= 1 ? 8 + Math.sin(18 * t) * 1.4 : 0;
    if (source) hearth.position.set(source[0], source[1] + 0.8, 0.8);
    heat.forEach((g, j) => (g.visible = !state.arena || !state.ice[j]));
    if (!state.arena)
      for (const [flame, j, k] of lavaTips) {
        flame.visible = !state.cells[j][k];
        const close = state.p.some(
          (p) => Math.abs(p.x - flame.position.x) < 1 && p.y < 1,
        );
        flame.position.y = l.pools[j][2] + (close ? 0.14 : 0.64);
      }
    waterBodies.forEach(
      (o, j) => (o.scale.y = Temple.pool(state, j)[4] / l.pools[j][4]),
    );
    rigging.forEach(({ cable, j, length, drum }) => {
      if (drum) drum.rotation.z = (state.motion[j] * length) / 0.37;
      const [, , , k, dx, dy] = l.slabs[j];
      cable.scale.y = length - dy * state.motion[j];
      if (k === "swing") {
        const offset = dx * (0.5 - state.motion[j]);
        cable.rotation.z = -Math.atan2(offset, length);
        cable.scale.y = Math.hypot(length, offset);
      }
    });
    ripples.forEach((g, i) => {
      const p = state.p[i],
        pool = l.pools.find(
          ([x, r, y, k]) => k === "water" && x < p.x && r > p.x,
        );
      g.visible = !!(p.swim && pool);
      if (g.visible) {
        g.position.set(p.x, pool[2] + (state.level || 0) + 0.04, 0.92);
        g.scale.x = 1 + Math.abs(p.v) * 0.18 + 0.19 * Math.sin(t * 9);
      }
    });
    ambient.forEach((fn) => fn(t));
    slabs.forEach((g, j) => {
      const [x, r, y, k, off] = a[j];
      g.visible = !off && !(direction?.cut === "mural" && j === 3);
      g.position.set((x + r) / 2, y, 0);
      if ((forest || state.arena) && k && g.visible)
        revealCrossing(
          g.userData.deck,
          !direction?.cut &&
            state.p.some(
              (p) =>
                p.x > x - 0.22 &&
                p.x < r + 0.22 &&
                p.y < y - 0.03 &&
                p.y > y - 2.13 &&
                p.on !== j,
            ),
        );
      if (!state.arena && k === "frozen") {
        const index = a[j][5],
          [start, end] = l.pools[index],
          cells = state.cells[index];
        const value =
          cells[Math.round(((x - start) * cells.length) / (end - start))];
        const fresh = Math.max(
          0,
          (forest ? [550, 340, 210] : [720, 540, 420])[state.mode] - value,
        );
        g.scale.y = Math.min(1, 0.28 + fresh / 10, 0.28 + value / 60);
        const facet = facets.get(j);
        if (facet) {
          facet.pane.scale.y = 1 + Math.max(0, 1 - value / 85) * 0.56;
          facet.drip.visible = value < 85;
          facet.drip.position.set(
            0.43 * Math.sin(j * 4 + Math.floor(t * 3)),
            -0.42 - ((t * 3) % 1) * 0.86,
            1.14,
          );
        }
      }
      if (k === "brittle" || k === "floe")
        g.rotation.z = state.crack[j] < 0 ? 0.02 * Math.sin(45 * t) : 0;
    });
    machines.forEach(({ g, gear, heart, sprout }, j) => {
      const n = state.n[j],
        [k, , , link] = l.nodes[j];
      const open =
        Temple.live(state, link) &&
        !(forest && state.b && state.b.phase === 0 && state.b.armor & (1 << j));
      if (forest && mirrorIndex >= 0 && j > mirrorIndex)
        g.visible =
          state.open || n.done || j > mirrorIndex + 2 === !!state.rainmark;
      if (forest && state.b)
        g.visible =
          !state.b.dead &&
          (state.b.phase === 0
            ? j < 2
            : state.b.phase === 1
              ? j === 2 || j === 3
              : j >= 4 && !state.n[6].done);
      g.scale.setScalar(
        !open ? 0.47 : n.done ? 0.74 : 1 + 0.045 * Math.sin(t * 4),
      );
      if (k === "plate") {
        // A permanent seal turns its chevron up. Dead-man plates sink under load.
        gear.visible = open && (!forest || !n.done);
        gear.rotation.z = n.done ? pi : 0;
        gear.position.y = n.done ? 0.83 : 0;
        g.position.y =
          (forest && state.b ? state.motion[j - 1] * 2 : l.nodes[j][2]) +
          yPlate(n);
        return;
      }
      gear.rotation.z =
        forest && k === "wheel" ? n.angle : t * (n.done ? 2.4 : 0.15);
      if (g.userData.seal) g.userData.seal.visible = n.done;
      if (g.userData.fx) {
        const fx = g.userData.fx;
        fx.visible = open && n.value > 0.02 && (!n.done || state.t - n.at < 24);
        fx.scale.setScalar(
          n.done ? Math.max(0, 1 - (state.t - n.at) / 24) : n.value,
        );
        if (k === "fire")
          heart.scale.setScalar(Math.max(0.12, 1 - n.value * 0.87));
      }
      if (heart) {
        heart.children.forEach((o) => {
          if (o.userData.bit) o.visible = !(n.bits & o.userData.bit);
        });
        heart.visible = !n.done && open;
        sprout.visible = n.done && k === "seed";
        sprout.scale.y = Math.min(1, (state.t - (n.at || 0)) / 60);
      }
    });
    const active = !direction?.cut;
    traces.forEach((g, j) => {
      g.visible = active && state.mistUntil > state.t;
      g.scale.x = 0.7 + 0.18 * Math.sin(t * 3 + j);
    });
    dunes.forEach(([id, hot, wet]) => {
      hot.visible = state.sand[id]?.heat > state.t;
      wet.visible = state.sand[id]?.wet > state.t;
    });
    metal.forEach((g, j) => {
      if (!g) return;
      const n = state.n[j];
      g.visible =
        active &&
        !forest &&
        ((n.hot > state.t && !n.forged) || (!n.done && n.fill > 0));
      g.scale.setScalar((n.fill || 0) * (0.92 + 0.1 * Math.sin(t * 5)));
    });
    const conversion = state.events.findLast((e) =>
      ["glass", "temper", "fracture"].includes(e.k),
    );
    quench.visible = active && !!conversion;
    if (quench.visible) {
      quench.position.set(conversion.x, conversion.y, 0.73);
      quench.material.uniforms.progress.value = (state.t - conversion.t) / 36;
    }
    const front = state.shots.find((q) => q.surge);
    breaker.visible = active && !!front;
    if (breaker.visible) {
      breaker.position.set(front.x, front.y, 0.62);
      breaker.rotation.z = Math.atan2(front.vy, front.v);
    }
    const runner = state.p[0];
    wake.visible = active && !!runner.dash;
    wake.position.set(
      runner.x - (runner.tapDir || 1) * 1.04,
      runner.y + 0.58,
      0.45,
    );
    wake.scale.x = -(runner.tapDir || 1);
    state.p.forEach((p, i) => {
      const coil = coils[i];
      coil.visible = active && !p.down && p.hold >= 12;
      if (coil.visible) {
        coil.position.set(
          p.x + 0.55 * (p.ax ?? p.face),
          p.y + 1 + 0.55 * (p.ay || 0),
          0.68,
        );
        coil.scale.setScalar(
          0.34 +
            0.65 * Math.min(1, p.hold / 50) +
            (p.hold >= 50 ? 0.09 * Math.sin(t * 13) : 0),
        );
      }
      if (!streams) return;
      const flow = streams[i];
      flow.visible = coil.visible && !!p.cast && Number.isFinite(p.ax);
      if (flow.visible) {
        let len = 0.4;
        for (const q of state.shots)
          if (
            q.i === i &&
            q.stream &&
            q.v * p.ax + q.vy * p.ay > 0 &&
            Math.abs((q.x - p.x) * p.ay - (q.y - p.y - 1) * p.ax) < 0.68
          )
            len = Math.max(len, Math.hypot(q.x - p.x, q.y - p.y - 1));
        flow.scale.set(len, i ? 0.61 : 0.99, 1);
        flow.position.set(
          p.x + p.ax * (0.35 + len / 2),
          p.y + 1 + p.ay * (0.35 + len / 2),
          0.36,
        );
        flow.rotation.z = Math.atan2(p.ay, p.ax);
      }
    });
    vapor.visible = !!state.vapor && !direction?.cut;
    if (vapor.visible) {
      const { x, y, at } = state.vapor;
      vapor.position.set(x, y + 1.82, 0.29);
      vapor.material.uniforms.progress.value = (state.t - at) / 75;
    }
    roots.forEach(
      (root, i) => (root.scale.y = Math.max(0.03, state.motion[i + 1])),
    );
    if (rope) {
      const pull = state.tension / [24, 40, 56][state.mode];
      rope.visible = !state.arena && !state.imprint;
      rope.scale.set(1 + 0.3 * pull, 1 - 0.72 * pull, 1);
      rope.position.y = 0.84 + 0.14 * pull;
    }
    if (memory) {
      memory.visible = jewel.visible && !direction?.cut;
      memory.scale.x = state.clue ? 1.3 : 0.52 + 0.17 * Math.sin(t * 3);
    }
    gusts.forEach((g, j) => {
      const enabled = Temple.cleared(state) && Temple.live(state, l.wind[j][3]);
      vapourPath[j].visible = enabled;
      vapourPath[j].position.y = 0.3 + 0.14 * Math.sin(t * 4 + j);
      g.visible = enabled && (state.id !== 8 || state.mistUntil > state.t);
      if (state.id === 9)
        g.rotation.z =
          state.vane && state.vane * g.position.x < 0 ? -state.vane * 0.29 : 0;
      g.position.y = l.wind[j][2] * 0.5 + Math.sin(t * 4);
    });
    shadows.forEach((g, i) => {
      const v = state.p[i];
      const foot = direction?.actors[i]?.pos || v;
      const floor = a.reduce(
        (h, [x, r, y, , off]) =>
          !off && x <= foot.x && foot.x <= r && y <= foot.y + 0.1
            ? Math.max(y, h)
            : h,
        -Infinity,
      );
      const gap = foot.y - floor;
      g.visible = gap < 3 && !v.swim;
      if (g.visible) {
        g.position.set(foot.x, floor + 0.032, foot.z ?? (i ? 0.32 : -0.26));
        g.scale.setScalar(1 / (1 + gap * 0.38));
      }
    });
    hands.forEach((g, i) => {
      const v = state.p[i];
      g.position.copy(lights[i].position);
      if (!v.cast && !v.grip && !v.swim)
        g.position.set(
          v.x + v.face * 0.24,
          v.y + 0.73 + 0.07 * Math.sin(t * 5),
          i ? 0.56 : 0.06,
        );
      const ready = Math.min(
        1,
        Math.max(0, 1 - (state.steamUntil - state.t) / 360),
      );
      g.scale.setScalar(v.cast ? 1 : 0.32 + 0.22 * ready);
    });
    returns.forEach((g, i) => {
      const p = state.p[i];
      g.visible = p.inv > 76 && !p.down && !direction?.cut;
      if (g.visible) {
        const u = (100 - p.inv) / 24;
        g.position.set(p.x, p.y + 0.25 + u * 1.32, 0.43);
        g.scale.setScalar(Math.sin(pi * u));
      }
    });
    trails.forEach((g) => (g.visible = false));
    state.shots.forEach(({ i, x, y, v, vy }, j) => {
      if (state.shots[j].surge) return;
      const n = state.shots[j].stream ? 2 : quality < 1 ? 3 : 5;
      for (let m = 0; m < n; m++) {
        const id = j * 21 + i * 7 + m;
        const g = (trails[id] ??= patch(
          set,
          i === 1 ? (m ? "spray" : "surge") : m > 1 ? "cinder" : "fire",
          0.8,
          0.88,
          0,
          0,
          0.42,
        ));
        g.visible = true;
        g.scale.setScalar(
          (1 - m / n) *
            (i === 2
              ? 1.6
              : state.shots[j].blast
                ? 2
                : state.shots[j].stream
                  ? 0.46
                  : 1),
        );
        g.position.set(
          x - v * m * 0.014,
          y -
            vy * m * 0.014 +
            (i === 1 ? Math.sin(t * 21 + m * 0.73) * m * 0.03 : 0),
          0.42,
        );
        g.rotation.z = Math.atan2(vy, v) + (i === 1 && !m ? 0 : pi / 2);
        if (i === 1 && !m) g.scale.x *= 1.65;
      }
    });
    bursts.forEach((g) => (g.visible = false));
    state.events.slice(-8).forEach(({ x, y, k, t: born }, j) => {
      const water = [
          "splash",
          "wheel",
          "frost",
          "seed",
          "feed",
          "fire",
          "thaw",
        ].includes(k),
        steam = [
          "duet",
          "steam",
          "obsidian",
          "rescue",
          "fire",
          "thaw",
        ].includes(k),
        stoneDust = [
          "land",
          "carry",
          "plate",
          "slam",
          "warning",
          "retry",
        ].includes(k),
        age = T.MathUtils.clamp((state.t - born) / 36, 0, 1);
      const kinds = [
        "veil",
        "spray",
        "cinder",
        "flash",
        "fire",
        "smoke",
        "prism",
      ];
      for (
        let m = 0;
        m < (document.body.dataset.subtle === "true" ? 2 : quality < 1 ? 5 : 9);
        m++
      ) {
        const kind =
          steam && m < 3
            ? 0
            : stoneDust
              ? 5
              : k === "frost" && m < 2
                ? 6
                : water
                  ? 1
                  : k === "relic" ||
                      k === "phase" ||
                      k === "restore" ||
                      k === "seal"
                    ? 3
                    : m === 0
                      ? 4
                      : 2;
        if (kind === 3 && m) break;
        if (kind === 5 && m > 2) break;
        const id = j * 70 + kind * 10 + m;
        const g = (bursts[id] ??= patch(set, kinds[kind], 1, 1, 0, 0, 0));
        g.visible = true;
        const plume = kind === 0 || kind === 5,
          fan = Math.sin(m * 13.72 + born);
        const size =
          kind === 3
            ? 1 + age * 3
            : plume
              ? (0.9 + age * 1.8) * (1 - age ** 4)
              : kind === 4
                ? 1.07 * (1 - age)
                : (0.26 + 0.12 * Math.cos(m)) * (1 - age);
        g.scale.setScalar(
          stoneDust || (kind === 3 && document.body.dataset.subtle === "true")
            ? size * 0.57
            : size,
        );
        g.position.set(
          x + fan * age * (plume ? 0.82 : 1.96),
          y +
            age *
              (stoneDust
                ? 0.45
                : plume
                  ? 1.14 + 0.37 * m
                  : 3.6 + 1.13 * Math.cos(m) - 4.7 * age),
          0.65 - 0.09 * m,
        );
        g.rotation.z = plume ? m + age : -fan * (age + 0.2);
      }
    });
    if (state.arena) {
      portal.visible = archway.visible = portal.visible && !direction?.cut;
      if (state.b.dead)
        sun.intensity =
          2.45 +
          1.25 * Math.min(1, (state.b.age + (state.story?.age || 0)) / 130);
    }
    if (boss) boss(state, t, direction);
    if (storySet) {
      storySet(state, direction);
      const film = !!direction?.cut;
      if (film) portal.visible = false;
      hands.forEach((g) => (g.visible = !film));
      machines.forEach(({ g }, j) => {
        if (film) g.visible = false;
        else if (!state.b && (mirrorIndex < 0 || j <= mirrorIndex))
          g.visible = true;
      });
    }
  };
}
let animate;
function motesAt(parent, x, y, width, water) {
  const emit = motes(parent, 42, water);
  return (t) => emit(x, y, 0.33, t, width, 1.32);
}
function ring(g, r, d, c, x = 0, y = 0, z = 0) {
  return mesh(g, new T.TorusGeometry(r, d, 7, 42), c, x, y, z, true);
}
function yPlate(n) {
  return n.done ? -0.08 : 0;
}
const portraits = new Map(),
  cards = [...document.querySelectorAll("[data-char]")];
const studio = new T.Scene(),
  lens = new T.PerspectiveCamera(34, 1, 0.05, 30);
studio.add(new T.HemisphereLight(0xfff7ef, 0xc3b2df, 1.9));
const keyLight = new T.DirectionalLight(0xffeddd, 2.35);
keyLight.position.set(-3, 6, 5);
studio.add(keyLight);
const rim = new T.PointLight(0x74ecff, 7, 6);
rim.position.set(1, 2, -1);
studio.add(rim);
let rev = 0,
  choice = 0;
export async function preview(ch, side) {
  choice = side;
  if (portraits.size) return;
  const token = ++rev;
  await Promise.all(
    cards.map(async (card) => {
      const ch = card.dataset.char;
      try {
        const candidate = await loadBoardActor({
          THREE: T,
          loader: new GLTFLoader(),
          character: ch,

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
        card.dataset.preview = "ready";
        portraits.set(ch, candidate);
        studio.add(candidate.root);
      } catch (error) {
        if (token === rev) card.dataset.preview = "missing";
        console.warn(error);
      }
    }),
  );
}
function cast(t, dt) {
  renderer.setScissorTest(true);
  for (const card of cards) {
    const a = portraits.get(card.dataset.char);
    if (!a) continue;
    portraits.forEach((o) => (o.root.visible = o === a));
    const r = card.getBoundingClientRect(),
      active = card.getAttribute("aria-pressed") === "true";
    lens.aspect = r.width / r.height;
    lens.position.set(0, 1.03, Math.max(3.9, 1.92 / lens.aspect));
    lens.lookAt(0, 0.8, 0);
    lens.updateProjectionMatrix();
    studio.background = new T.Color(
      active ? (choice ? 0x103e54 : 0x522234) : 0x19182c,
    );
    rim.color.setHex(active ? colors[choice] : 0x9674e6);
    a.update({ dt, mode: "idle", heading: Math.sin(t * 0.84) * 0.34 });
    renderer.setViewport(r.x, innerHeight - r.bottom, r.width, r.height);
    renderer.setScissor(r.x, innerHeight - r.bottom, r.width, r.height);
    renderer.render(studio, lens);
  }
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, innerWidth, innerHeight);
}
export async function load(players, local) {
  const ticket = ++rev;
  portraits.forEach((o) => o.dispose());
  portraits.clear();
  const loader = new GLTFLoader();
  const loaded = await Promise.allSettled(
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
      return { actor, seat };
    }),
  );
  const failed = loaded.find((result) => result.status === "rejected");
  if (failed || ticket !== rev) {
    for (const result of loaded)
      if (result.status === "fulfilled") result.value.actor.dispose();
    if (failed) throw failed.reason;
    return;
  }
  for (const {
    value: { actor, seat },
  } of loaded) {
    prepareRig(actor);
    actors[seat] = actor;
    scene.add(actor.root);
  }
}
export function unload() {
  rev++;
  lights.forEach((l) => (l.intensity = 0));
  actors.forEach((a) => a.dispose());
  actors.length = 0;
}
export function draw(s, t, dt, map = false, world = 0, seat = null) {
  renderer.toneMapping =
    s?.id < 2 || s?.arena ? T.ACESFilmicToneMapping : T.NoToneMapping;
  renderer.toneMappingExposure = 1.24;
  const motion = document.body.dataset.motion !== "0";
  const quiet = document.body.dataset.subtle === "true";
  mist.opacity = quiet ? 0.26 : 0.83;
  const direction = s?.story ? direct(s) : null;
  clock.value = t;
  const id = s ? s.id + "-" + s.room : "map";
  if (!s || s.id >= 2) sun.intensity = 2.45;
  if (!s && scene.fog && lastWorld === 0) {
    scene.background.setHex(themes[0][1]);
    scene.fog.color.copy(scene.background);
  }
  if (key !== id) {
    build(s);
    key = id;
    split = false;
    follow.forEach((v) => (v.active = false));
    if (s) {
      center = s.p[0].x;
      cy = s.p[0].y + 1;
      dist = s.id < 2 && motion ? 15 : 13;
    }
  }
  scene.fog.density = map ? 0.009 : s?.arena ? 0.025 : 0.031;
  dust.geometry.setDrawRange(
    0,
    quiet ? 40 : quality < 1 ? 80 : quality === 1 ? 180 : 350,
  );
  const ease = 1 - Math.exp(-dt * 5);
  dust.position.set(6, Math.sin(t * 0.23) * 2, -6);
  dust.rotation.z = t * 0.03;

  if (map) lights.forEach((l) => (l.intensity = 0));
  if (!s) {
    stand.visible = false;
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
    if (map && camera.aspect < 0.92) {
      const scale = dist / 18;
      links.scale.y = scale;
      mini.forEach((o, i) => {
        o.position.y = (i < 3 ? 4.1 : -0.45) * scale + Math.sin(t + i) * 0.16;
        o.scale.multiplyScalar(1.15);
      });
    } else links.scale.y = 1;
    if (!map) mini.forEach((o) => (o.visible = false));
  } else {
    const p = s.p[seat ?? 0],
      q = s.p[seat === 1 ? 0 : 1],
      dx = Math.abs(p.x - q.x),
      dy = Math.abs(p.y - q.y);
    const arena = (s.id === 1 || s.arena) && s.b;
    // In network play retain a slight bias toward the local actor without
    // losing the other actor, even on vertical routes.
    const bias =
      seat === null || arena
        ? 0
        : T.MathUtils.clamp((p.x - q.x) * 0.09, -0.72, 0.72);
    const opening = s.events.find(
      (e) => Temple.traits[e.k] || e.k === "plate" || e.k === "relic",
    );
    const focus =
      opening && motion ? Math.sin((pi * (s.t - opening.t)) / 36) : 0;
    center +=
      ((p.x + q.x) *
        (s.arena
          ? 0.075
          : arena && seat !== null && camera.aspect > 1.35
            ? 0.39
            : 0.5) +
        bias +
        (opening ? T.MathUtils.clamp(opening.x - center, -2, 2) * focus : 0) -
        center) *
      ease;
    cy +=
      ((p.y + q.y) * (s.arena ? 0.14 : arena ? 0.31 : 0.5) +
        (s.arena ? (s.id === 9 ? 3.34 : 2.95) : arena ? 2.66 : 1.6) -
        cy) *
      ease;
    dist +=
      (Math.max(
        arena
          ? (s.arena ? Math.max(18.5, 34 / camera.aspect) : 16.5) +
              (motion && arena.mode === "shift" ? 1.6 : 0)
          : 0,
        12 + dy * 1.3,
        ((dx + 9) * 1.55) / camera.aspect,
      ) +
        (s.id < 2 && motion
          ? 2.6 * Math.max(0, 1 - (s.t - s.since) / 104) ** 2 + 0.65 * focus
          : 0) -
        dist) *
      ease;
    actors.forEach((actor, i) => {
      const v = s.p[i],
        o = actor.root;
      actor.restoreReach();
      actor.resetAccents();
      const acting = direction?.actors[i];
      const target =
        acting?.pos ||
        new V(
          v.x,
          v.y + (v.swim ? 0.25 + Math.sin(t * 7) * 0.04 : 0),
          i ? 0.32 : -0.26,
        );
      const tug = s.p[1 - i].haul;
      if (s.id === 10 && s.tension && !s.imprint && v.grip)
        o.rotation.z += (-Math.sign(v.x) * 0.22 - o.rotation.z) * ease;
      if (tug && v.grip) o.rotation.z += (v.face * 0.21 - o.rotation.z) * ease;
      o.position.lerp(
        target,
        o.position.distanceTo(target) > 3 ? 1 : 1 - Math.exp(-dt * 27),
      );
      if (!acting && v.on >= 0 && !v.swim) o.position.y = v.y;
      if (!acting && v.inv === 100 && !v.haul) o.position.copy(target);
      const settling =
        v.land && v.on >= 0 ? Math.sin(pi * Math.min(1, v.land / 10)) : 0;
      const lean = acting
        ? 0
        : v.carry
          ? -0.18 * Math.sign(s.box.x - v.x)
          : v.down
            ? 1.17
            : v.swim
              ? -0.98 * v.face
              : v.haul
                ? -0.35 * v.face
                : v.cast
                  ? -0.092 * v.face
                  : -0.012 * v.v - settling * 0.08 * v.face;
      o.rotation.z += (lean - o.rotation.z) * Math.min(1, dt * 13);

      actor.offsets?.forEach(({ b, base }) => b.quaternion.copy(base));
      if (direction?.cut) actor.offsets = null;
      actor.update({
        dt,
        mode: acting
          ? acting.mode
          : v.hang || v.haul || v.down || v.swim || v.on < 0 || s.won
            ? "idle"
            : Math.abs(v.v) > 4
              ? "run"
              : Math.abs(v.v) > 0.4
                ? "walk"
                : "idle",
        choreography: acting?.choreo || {
          brace: v.hang ? 1 : v.haul ? 1 - v.haul / 26 : v.grip ? 0.85 : 0,
          pitch: v.dash
            ? 0.47
            : v.recoil
              ? (i ? 0.32 : -0.27) * Math.sin((pi * v.recoil) / 19)
              : v.cast
                ? (i ? 0.07 : 0.24) * Math.sin((v.cast * pi) / 15)
                : settling * 0.18 + (v.down ? 0.32 : 0),
          twist: v.recoil
            ? (i ? 0.52 : -0.34) * Math.sin((pi * v.recoil) / 19)
            : v.cd
              ? Math.sin(v.cd * 0.24) * (i ? 0.31 : 0.47)
              : 0,
        },
        heading: acting ? acting.heading : s.won ? 0 : v.face * 1.38,
        speed: acting ? acting.speed : Math.abs(v.v),
        air: acting
          ? null
          : v.down
            ? null
            : v.land && v.on >= 0
              ? { kind: "land", progress: 1 - v.land / 10 }
              : v.swim || v.hang || v.haul
                ? null
                : v.on < 0
                  ? {
                      kind: v.vy < -7 ? "fall" : "jump",
                      progress: Math.min(1, Math.max(0, (9 - v.vy) / 18)),
                    }
                  : null,
        gesture: acting
          ? acting.gesture
          : s.won || v.signal
            ? {
                kind: s.won ? "cheer" : "wave",
                age: s.won ? t % 2 : (110 - v.signal) / 60,
              }
            : null,
      });

      if (!direction?.cut) articulate(actor, v, i, t, dt, tug, s.box);
      if (s.id < 2 || s.arena)
        actor.accents(
          v,
          i,
          direction?.cut ? direction.time : t,
          dt,
          direction,
          s.p[1 - i],
        );
      if (acting?.reach) actor.reach(acting.reach, acting.weight);
      lights[i].position.copy(o.position).add(new V(v.face * 0.63, 0.92, 0.51));
      lights[i].intensity = direction?.cut
        ? 0.68
        : v.cast
          ? 4 + 4 * Math.sin((pi * v.cast) / 15)
          : v.inv > 76
            ? 3.6
            : 1.65;
      if (v.hold >= 12 && !acting)
        lights[i].intensity += Math.min(3, v.hold * 0.06);
      if (quiet) lights[i].intensity = Math.min(1.45, lights[i].intensity);
      if (
        !acting &&
        (v.hang || v.haul || v.cast || v.swim || tug || v.carry || v.grip)
      ) {
        if (v.haul)
          lights[i].position.set(
            v.x + (s.p[1 - i].x - v.x) * 0.44,
            v.y + 1.1,
            0.26,
          );
        if (v.carry && s.box)
          lights[i].position.set(
            s.box.x + Math.sign(v.x - s.box.x) * 0.48,
            s.box.y + 0.68,
            0.31,
          );
        if (v.cast && Number.isFinite(v.ax))
          lights[i].position.set(
            v.x + 0.64 * v.ax,
            v.y + 0.88 + 0.65 * v.ay,
            0.23,
          );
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
        if (v.haul || tug) {
          const other = s.p[1 - i];
          dest.set((v.x + other.x) / 2, (v.y + other.y) / 2 + 1.12, 0);
        }
        actor.reach(
          dest,
          Math.min(
            1,
            v.cast / 5 +
              (v.carry || v.hang || v.haul || v.swim || tug || v.grip ? 1 : 0),
          ),
        );
      }
    });
    animate(s, t, direction);
  }
  back.position.x = s ? center * 0.39 : 0;
  dust.position.x = center;
  const impact =
    motion &&
    s?.events.find(
      (e) => e.k === "charge" || e.k === "phase" || e.k === "slam",
    );
  const shake =
    !quiet && impact?.t
      ? Math.sin(t * 57) * 0.078 * (1 - (s.t - impact.t) / 36)
      : 0;
  camera.position.set(
    center + (motion ? Math.sin(t * 0.26) * 0.19 : 0) + shake,
    cy + dist * 0.18 + shake,
    dist,
  );
  camera.lookAt(center + shake, cy + shake, 0);
  compose(camera, direction, center, cy, motion);
  split = !!(
    !direction?.cut &&
    s &&
    seat === null &&
    (!s.arena || camera.aspect < 1.47) &&
    (Math.abs(s.p[0].x - s.p[1].x) > (split ? 8 : 10) ||
      Math.abs(s.p[0].y - s.p[1].y) > (split ? 5 : 7)) &&
    camera.aspect > 1.05
  );
  document.getElementById("game").classList.toggle("split", split);
  if (split) {
    renderer.setScissorTest(true);
    for (let i = 0; i < 2; i++) {
      const c = views[i],
        v = s.p[i],
        width = innerWidth * 0.5;
      c.aspect = camera.aspect * 0.5;
      c.updateProjectionMatrix();
      const tracked = follow[i];
      const tx =
        (s.id === 1 || s.arena) && s.b ? v.x * 0.68 : v.x + v.face * 0.37;
      const blend = tracked.active ? 1 - Math.exp(-dt * 12) : 1;
      tracked.active = true;
      tracked.x += (tx - tracked.x) * blend;
      tracked.y += (v.y - tracked.y) * blend;
      const { x, y } = tracked;
      if ((s.id === 1 || s.arena) && s.b) {
        c.position.set(x, y * 0.64 + 5.1, Math.max(16.5, 14.5 / c.aspect));
        c.lookAt(x, y * 0.64 + 2.66, 0);
      } else {
        c.position.set(x, y + 3.3, Math.max(10, 10 / c.aspect));
        c.lookAt(x, y + 1.4, 0);
      }
      renderer.setViewport(width * i, 0, width, innerHeight);
      renderer.setScissor(width * i, 0, width, innerHeight);
      renderer.render(scene, c);
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
  } else {
    follow.forEach((v) => (v.active = false));
    renderer.render(scene, camera);
  }
  if (!s && !map) cast(t, dt);
}
const views = [camera.clone(), camera.clone()];
const follow = views.map(() => ({ x: 0, y: 0, active: false }));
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
