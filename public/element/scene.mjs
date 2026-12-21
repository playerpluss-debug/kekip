import {patch,clock,motes} from "./tides.mjs";
import { readCityHair } from "../party-lab/city-hair-selection.mjs";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { loadBoardActor } from "../party-lab/arena-world-actor.mjs";
const {levels,terrain}=Temple;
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
const back=new T.Group();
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
let key="",boss,links,stand,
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
}
// Each guardian wears the material it was forged from. The jaw and appendages
// remain separate from the baked body for their wind-up and recovery.
function effigy(g,w){
 const root=group(g),mask=group(root),arms=[],jaw=group(root,0,-.21,.72)
 const [, ,base,leaf,glow]=themes[w],dark=0x271a36
 const accent=[0xa1ff91,0xff7a25,0xb7ffff,0xffeb78,0xffecaa,0xfc94ff][w]
 for(const d of [-1,1]){
 const arm=group(root,d*.78,.24,-.22);arms.push(arm)
 if(w===0){
 for(let j=0;j<5;j++){
 const tip=d*(1.1+j*.4)
 line(arm,[[0,-.6,0],[tip*.47,1,j*.08],[tip,1.65-j*.31,0],[tip*1.23,2.1-j*.52,.32]],.12-j*.014,0x543344)
 for(let u=0;u<5;u++)plant(arm,tip*(.73+u*.1),1.54-j*.32+u*.05,.13,.55,u%2?0x4a9e57:0x258573)
 }
 for(let j=0;j<7;j++)line(mask,[[d*.13,-.2,-.5],[d*(.8+j*.12),-1.1,.12],[d*(1.1+j*.33),-2.6,.32],[d*(.84+j*.41),-4,.41]],.17,0x503246)
 }else if(w===1){
 for(let j=0;j<5;j++){
 stone(arm,d*(.32+j*.4),-.54-j*.17,0,.64,1.6,.83,j%2?dark:0x85392e)
 ring(arm,.36,.055,accent,d*(.32+j*.4),.33-j*.17,.76)
 }
 for(let j=0;j<3;j++)stone(arm,d*(1.72+j*.37),-2.22,.3,.3,1.47,.44,0xaf6348,3)
 for(let j=0;j<4;j++)stone(mask,d*(.33+j*.31),.31,0,.22,1.82-j*.34,.34,0x5f3534,3)
 }else if(w===2){
 for(let j=0;j<11;j++){
 const fin=group(arm,d*.23,j*.06,-.2)
 fin.rotation.z=-d*(.24+j*.19)
 stone(fin,0,0,0,.27,2.65-.68*Math.sin(j*.83),.4,j%2?0x488ad9:0xb9feff,2)
 }
 for(let j=0;j<5;j++)stone(mask,d*j*.22,-2.3+j*.28,0,.22,1.95,.46,0x66badd,1)
 }else if(w===3){
 for(let j=0;j<4;j++){
 ring(arm,1.26-j*.22,.055,j%2?gold:0xb37839,d*1.26,0)
 stone(arm,d*1.26,-.71,0,.34,1.42,.32,accent,1,true)
 }
 for(let j=0;j<8;j++)stone(mask,d*(.55+j*.09),.7-j*.29,0,.67,.31,.6,j%2?0x283a62:gold)
 }else if(w===4){
 line(arm,[[0,0,0],[d*1.1,.77,0],[d*2.5,1.08,0]],.22,0x643376)
 for(let j=0;j<17;j++){
 stone(arm,d*(.08+j*.1),j*.044,0,.23,1.66+j*.101,.24,j%4===0?gold:j%2?0x8757a4:0xffccb3,1).rotation.z=-d*(2.28-j*.085)
 }
 stone(jaw,0,-1.12,.36,.36,1.39,.72,gold,3)
 }else{
 for(let j=0;j<14;j++){
 const ray=group(arm)
 ray.rotation.z=-d*j*pi/13
 stone(ray,0,1,0,.16,1.37+Math.sin(j*2)*.49,.28,colors[j%2],1,true)
 }
 ring(mask,1.47,.07,gold)
 ring(mask,1.66,.027,accent)
 }
 bake(arm)
 }
 if(w===3)for(let j=0;j<6;j++)stone(mask,0,.45+j*.21,0,1.42-j*.18,.3,.82,j%2?gold:dark)
 stone(mask,0,-.83,0,1.22,1.88,1.07,w===0?0x674234:base,w===2?2:w===4?1:0)
 for(const d of [-1,1]){
 const x=d*.49
 stone(mask,x,-.2,.86,.46,.67,.29,dark,1).rotation.z=-d*.32
 stone(mask,x,-.04,1.13,.13,.41,.12,accent,1,true).rotation.z=-d*.62
 line(mask,[[d*.09,.23,1.03],[d*.58,.56,1.08],[d*1.24,.7,.62]],.105,w===0?0x62b267:gold)
 if(w===0)plant(mask,x,.47,.2,1.43,0x6aab48)
 if(w!==4)for(let j=0;j<4;j++)stone(jaw,d*(.15+j*.16),-.63+j*.05,.18,.099,.46,.11,accent,2)
 }
 if(w===1)for(let j=-3;j<=3;j++)stone(jaw,j*.18,-.62,.31,.07,.43,.11,accent,1,true)
 stone(mask,0,.36,1.08,.15,.43,.12,accent,1,true)
 bake(mask);bake(jaw)
 root.userData.pose=(t,b)=>{
 arms.forEach((o,i)=>o.rotation.z=(i?1:-1)*((w===4?.49:.13)*Math.sin(t*(w===4?5:2))+(b.warn?.55:0)-(b.attack?.42:0)))
 jaw.position.y=-.21-(b.warn?.2:.04)*Math.abs(Math.sin(t*6))
 }
 return root
}
function build(s) {
  clear(set);
  clear(ground);

  mini = [];
  seed = 42 + (s?.id || 0) * 110;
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
 const fixed=group(ground)
 const [gx,gy]=l.exit
 arch(fixed,gx,gy+1,-1.4,1.45,base,gold)
 const portal=patch(set,'fall',2.8,3.5,gx,gy+1.38,-1)
 const jewel=group(set,...l.relic)
 stone(jewel,0,.44,0,.26,.76,.26,gold,1,true)
 ring(jewel,.45,.022,glow,0,.84)
 const slabs=terrain(s).map(([x,r,h,k],j)=>{
 const g=group(set),width=r-x,deck=group(g)
 const crystal=['ice','brittle','frozen'].includes(k)
 const metal=k==='lift'||w===1,top=crystal?0xb7faff:metal?0xbb7658:k==='swing'?0xaf7250:leaf
 const count=Math.ceil(width/.83)
 for(let i=0;i<count;i++){
 const a=width*((i+.5)/count-.5),span=width/count
 stone(deck,a,-.46,0,span*.69,.39,1.02,metal?0x442f40:base,3)
 stone(deck,a,-.17,0,span*.68,.17,1.07,top)
 if(crystal)stone(deck,a,-.42,.86,.25,.32,.21,0x69ceff,1)
 else if(metal||w===3)stone(deck,a,-.34,.94,.08,.16,.1,gold,1,true)
 else if(w===0&&rand()<.72){
 plant(deck,a,0,-.7,.35+rand()*.5,rand()<.6?0x79b852:0x31997a)
 const len=.5+rand()*.66
 line(deck,[[a,-.1,1],[a+.1,-.46,1],[a-.1,-len,1]],.026,0x497e43)
 for(let n=0;n<5;n++)stone(deck,a+.1*Math.sin(n),-len*n/5-.18,1,.08,.21,.06,0x86b348,1).rotation.z=n%2?.8:-.8
 }
 if(!k&&h<=0){
 stone(fixed,a+(x+r)/2,h-5,0,span*.83,4.73,.96,base,3)
 }
 }
 line(deck,[[-width/2,-.18,1],[0,-.21,1],[width/2,-.18,1]],.027,crystal?0x64ffff:metal?gold:glow,true)
 bake(deck)
 if(k==='lift'||k==='swing'){
 for(const d of [-1,1]){
 const ax=d*(width/2-.09)
 line(g,[[ax,0,-.48],[ax,12,-.48]],.035,0xc39755)
 const drum=group(fixed,ax+(x+r)/2,h+Math.abs(l.slabs[j][5])+2,-.6)
 ring(drum,.37,.08,gold)
 }
 }
 return g})
 const ambient=[]
 for(const [x,r,y,k,d] of l.pools){
 const width=r-x,c=(x+r)/2,hot=k==='lava'
 patch(set,hot?'lava':k==='sand'?'sand':'sea',width,d+.08,c,y-d*.5,.77,true)
 patch(set,hot?'lava':k==='sand'?'sand':'sea',width,d,c,y-d*.5,-.72,true)
 if(hot){
 for(let j=x+.4;j<r;j+=1.2){
 const flame=patch(set,'fire',1.56+rand(),1.2+rand()*1.4,j,y+.64,-.4)
 ambient.push(t=>{flame.scale.y=.95+.27*Math.sin(j*7+t*3);flame.rotation.z=.18*Math.sin(j+t*4)})
 patch(set,'halo',2.5,2.1,j,y+.15,.8)
 }
 patch(set,'smoke',width,3,c,y+1.35,0)
 ambient.push(motesAt(set,c,y,width,false))
 }
 }
 if(l.fall){const [x,y]=l.fall
 patch(set,'fall',2.4,12,x,y+5,-1.55)
 patch(set,'smoke',4,1.7,x,y+.2,-.9)
 ambient.push(motesAt(set,x,y,3,true))}
 if(!w){
 for(const d of [-1,1]){
 for(let j=0;j<6;j++){
 const a=d*(7+rand()*4),z=-3-rand()*2
 line(fixed,[[a*1.32,14,z],[a,6,z],[a*1.14,2,z],[a*.53,-1,z]],.16+rand()*.52,j%2?0x523a41:0x68434b)
 for(let b=0;b<10;b++)plant(fixed,a+rand()*3-1,5+rand()*3,z,1.45,b%2?0x30634c:0x52874d)
 }
 arch(fixed,d*3.8,2.15,-5,2.85,0x355157,0x85d298)
 }
 }
 if(!w)for(let j=-14;j<=14;j+=2){
 const fern=group(set,j,-2.35-rand()*1.5,3)
 plant(fern,0,0,0,1+rand()*1.5,0x103443)
 ambient.push(t=>fern.rotation.z=Math.sin(t+j)*.13)
 }
 for(let j=-16;j<=16;j+=5){
 const ray=patch(set,'light',4+rand()*2,20,j,5,-2)
 ray.rotation.z=-.32
 patch(set,'smoke',10,4,j,0,-3)
 }
 bake(fixed)
 const machines=l.nodes.map(([k,x,y,link],j)=>{
 const g=group(set,x,y,-.12),gear=group(g)
 const bits=Temple.traits[k]||0
 const c=bits===1?colors[0]:bits===2?colors[1]:gold
 if(k==='plate'){stone(g,0,0,0,.85,.12,1,gold);for(const d of [-1,1])line(gear,[[d*.35,.59,0],[0,.32,0]],.04,gold,true);return {g,gear}}
 ring(gear,.59,.062,0x644043);ring(gear,.48,.024,c)
 for(let a=0;a<12;a++){
 const tooth=group(gear);tooth.rotation.z=a*pi/6
 stone(tooth,0,.49,0,.086,a%3?.18:.32,.088,a%3?gold:c,1,true)
 if(k==='wheel'||k==='turbine')plant(tooth,0,.12,0,.26,base)
 }
 bake(gear)
 const heart=group(g)
 if(k==='seed'||k==='vine')plant(heart,0,-.43,.04,.84,0x82c758)
 if(k==='ice')plant(heart,0,-.88,.04,1.4,0x93eaff)
 if(k==='fire'){patch(heart,'fire',2,2.64,0,.06,.08);patch(heart,'smoke',1.7,2,0,1.35,0);ambient.push(motesAt(heart,0,0,1,false))}
 else for(const i of [0,1])if(bits&(1<<i))patch(heart,i?'drop':'fire',.88,1,bits===3?(i?.19:-.19):0,0,.21)
 const sprout=group(g);plant(sprout,0,-1,-.44,2.1,0x76ac48)
 return {g,gear,heart,sprout}
 })
 const crate=group(set)
 if(s.box){stone(crate,0,0,0,.6,1,.63,0x78463e);for(const d of [-1,1])line(crate,[[d*.43,.08,.51],[-d*.43,.92,.51]],.06,gold);ring(crate,.23,.05,gold,0,.5,.62)}
 const gusts=(l.wind||[]).map(([x,r,h])=>patch(set,'light',r-x,h+2,(x+r)/2,h/2,0))
 const shadows=colors.map(()=>{const o=patch(set,'shadow',1.42,.84,0,0,0);o.rotation.x=-pi/2;return o})
 const hands=colors.map((_,i)=>patch(set,i?'drop':'fire',.67,.82,0,0,0))
 const trails=[],bursts=[]
 boss=l.boss?guardian(l):null
 animate=(state,t)=>{
 const a=terrain(state)
 portal.visible=state.n.every(n=>n.done)&&(!l.boss||!!state.b?.dead)
 jewel.visible=!state.secrets;jewel.rotation.y=t*2
 if(state.box)crate.position.set(state.box.x,state.box.y,0)
 ambient.forEach(fn=>fn(t))
 slabs.forEach((g,j)=>{const [x,r,y,k,off]=a[j];g.visible=!off;g.position.set((x+r)/2,y+(k==="lift"?.034:0),0)
 if(k==='brittle')g.rotation.z=state.crack[j]<0?.02*Math.sin(45*t):0})
 machines.forEach(({g,gear,heart,sprout},j)=>{
 const n=state.n[j],[k,,,link]=l.nodes[j]
 const open=Temple.live(state,link)
 g.scale.setScalar(!open?.47:n.done?.74:1+.045*Math.sin(t*4))
 if(k==='plate'){gear.visible=open&&!n.done;g.position.y=l.nodes[j][2]+yPlate(n);return}gear.rotation.z=t*(n.done?2.4:.15)
 if(heart){heart.visible=!n.done&&open;sprout.visible=n.done&&k==='seed';sprout.scale.y=Math.min(1,(state.t-(n.at||0))/60)}
 })
 gusts.forEach((g,j)=>{g.visible=Temple.live(state,l.wind[j][3]);g.position.y=l.wind[j][2]*.5+Math.sin(t*4)})
 shadows.forEach((g,i)=>{const v=state.p[i];g.visible=v.on>=0;g.position.set(v.x,v.y+.048,i?.32:-.26)})
 hands.forEach((g,i)=>{const v=state.p[i];g.position.copy(lights[i].position);if(!v.cast&&!v.grip&&!v.swim)g.position.set(v.x+v.face*.24,v.y+.73+.07*Math.sin(t*5),i?.56:.06);g.scale.setScalar(state.p[i].cast?1:.54)})
 trails.forEach(g=>g.visible=false)
 state.shots.forEach(({i,x,y,v,vy},j)=>{
 const n=quality<1?3:7
 for(let m=0;m<n;m++){
 const id=j*21+i*7+m
 const g=trails[id]??=patch(set,i===1?'drop':'fire',.8,.88,0,0,.42)
 g.visible=true;g.scale.setScalar((1-m/n)*(i===2?1.6:1))
 g.position.set(x-v*m*.014,y-vy*m*.014+(i===1?Math.sin(t*21+m*.73)*m*.03:0),.42)
 g.rotation.z=Math.atan2(vy,v)+pi/2
 }})
 bursts.forEach(g=>g.visible=false)
 state.events.slice(-8).forEach(({x,y,k,t:born},j)=>{
 const water=['splash','wheel','frost','seed'].includes(k),steam=['steam','obsidian','rescue'].includes(k),age=(state.t-born)/36
 for(let m=0;m<(steam?3:9);m++){
 const id=j*27+(steam?18:water?9:0)+m
 const g=bursts[id]??=patch(set,steam?'smoke':water?'drop':'fire',1,1,0,0,0)
 g.visible=true;g.scale.setScalar(steam?1+age*2:(1-age)*.54)
 g.position.set(x+Math.cos(m*7)*age*2,y+age*(steam?2:4+1.7*Math.sin(m)-5*age),.64)
 }})
 if(boss)boss(state,t)
 }
}
let animate
function motesAt(parent,x,y,width,water){const emit=motes(parent,42,water);return t=>emit(x,y,.33,t,width,1.32)}
function ring(g,r,d,c,x=0,y=0,z=0){return mesh(g,new T.TorusGeometry(r,d,7,42),c,x,y,z,true)}
function yPlate(n){return n.done?-.08:0}
function guardian(l){
 const model=effigy(set,l.world),core=group(set),aim=group(set)
 const irises=colors.map((c,i)=>{const g=group(core);ring(g,.67,.042,c);patch(g,i?'drop':'fire',1.55,1.62,0,0,.13);return g})
 ring(aim,.95,.054,0xff6640).rotation.x=-pi/2
 const strikes=['vine','lava','ice','sand','bolt'].map((k,i)=>{
 const g=group(set)
 if(!i)for(let j=-2;j<=2;j++)line(g,[[j*.37,0,0],[j*.21,.85,.3],[j*.38,1.9,0]],.13,0x633e39)
 if(i===1)patch(g,'lava',4,.9,0,.4,0,true)
 if(i===2)plant(g,0,0,0,1.4,0xa4faff)
 if(i===3){patch(g,'sand',1.8,6,0,3,0);patch(g,'light',3,8,0,4,.1)}
 if(i===4)for(let j=0;j<4;j++)line(g,Array.from({length:14},(_,n)=>[rand()*.8-.4,n*.66,0]),.046,0xc7fcff,true)
 return g
 })
 return (s,t)=>{
 const b=s.b
 model.visible=!!b&&!b.dead;core.visible=!!b?.hp;aim.visible=!!b?.warn
 strikes.forEach((g,i)=>{g.visible=!!(b?.hp&&b.attack&&i===b.style);if(g.visible){g.position.set(b.tx,b.ty,0);g.scale.y=.87+.13*Math.sin(30*t)}})
 if(!b)return
 const k=b.hp?Math.min(1,b.age/52):Math.max(0,1-(s.t-b.fall)/80)
 const shake=Math.sin(b.stun*1.4)*b.stun*.012
 model.userData.pose(t,b);model.scale.setScalar(k*(.8+.065*b.phase))
 model.position.set(b.x+shake,b.y+1.14+(1-k)*4,-1.63)
 model.rotation.z=shake+.09*Math.sin(t*3)+(1-k)*1.7
 model.rotation.y=.19*Math.cos(t)
 core.position.set(b.x,b.y,0)
 core.scale.setScalar(1+shake)
 irises.forEach((o,i)=>o.visible=b.need===i)
 if(b.warn){aim.position.set(b.tx,b.ty+.06,0);aim.scale.setScalar(.94+.18*Math.sin(t*18))}
 }
}
const portraits=new Map(),cards=[...document.querySelectorAll('[data-char]')]
const studio=new T.Scene(),lens=new T.PerspectiveCamera(34,1,.05,30)
studio.add(new T.HemisphereLight(0xfff7ef,0xc3b2df,1.9))
const keyLight=new T.DirectionalLight(0xffeddd,2.35)
keyLight.position.set(-3,6,5);studio.add(keyLight)
const rim=new T.PointLight(0x74ecff,7,6);rim.position.set(1,2,-1);studio.add(rim)
let rev=0,choice=0
export async function preview(ch,side){
 choice=side
 if(portraits.size)return
 const token=++rev
 await Promise.all(cards.map(async card=>{
 const ch=card.dataset.char
 try{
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
    portraits.set(ch,candidate)
    studio.add(candidate.root)
 }catch(error){console.warn(error)}
 }))
}
function cast(t,dt){
 renderer.setScissorTest(true)
 for(const card of cards){
 const a=portraits.get(card.dataset.char)
 if(!a)continue
 portraits.forEach(o=>o.root.visible=o===a)
 const r=card.getBoundingClientRect(),active=card.getAttribute('aria-pressed')==='true'
 lens.aspect=r.width/r.height
 lens.position.set(0,1.03,Math.max(3.9,1.92/lens.aspect))
 lens.lookAt(0,.8,0);lens.updateProjectionMatrix()
 studio.background=new T.Color(active?(choice?0x103e54:0x522234):0x19182c)
 rim.color.setHex(active?colors[choice]:0x9674e6)
 a.update({dt,mode:'idle',heading:Math.sin(t*.84)*.34})
 renderer.setViewport(r.x,innerHeight-r.bottom,r.width,r.height)
 renderer.setScissor(r.x,innerHeight-r.bottom,r.width,r.height)
 renderer.render(studio,lens)
 }
 renderer.setScissorTest(false)
 renderer.setViewport(0,0,innerWidth,innerHeight)
}
export async function load(players,local){
 rev++
 portraits.forEach(o=>o.dispose());portraits.clear()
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
export function draw(s,t,dt,map=false,world=0,seat=null){
 clock.value=t
 const id=s?s.id:'map'
 if(key!==id){build(s);key=id;if(s){center=s.p[0].x;cy=s.p[0].y+1;dist=13}}
  const ease = 1 - Math.exp(-dt * 5);
  dust.position.set(6, Math.sin(t * 0.23) * 2, -6);
  dust.rotation.z = t * 0.03;

  if (map) lights.forEach((l) => (l.intensity = 0));
  if (!s) {
    stand.visible=false;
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
    if(!map)mini.forEach(o=>o.visible=false)
  } else {
 const p=s.p[seat??0],q=s.p[seat??1],dx=Math.abs(p.x-q.x),dy=Math.abs(p.y-q.y)
 const opening=s.events.find(e=>Temple.traits[e.k]||e.k==='plate')
 const focus=opening?Math.sin(pi*(s.t-opening.t)/36):0
 center+=((p.x+q.x)*.5+(opening?T.MathUtils.clamp(opening.x-center,-2,2)*focus:0)-center)*ease
 cy+=((p.y+q.y)*.5+1.6-cy)*ease
 dist+=(Math.max(12+dy*1.3,(dx+9)*1.55/camera.aspect)-dist)*ease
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
      if (v.hang || v.haul || v.cast || v.swim || tug || v.carry || v.grip) {
        if(v.cast)lights[i].position.set(v.x+.64*v.ax,v.y+.88+.65*v.ay,.23);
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
          Math.min(1, v.cast / 6 + (v.hang || v.haul || v.swim || tug || v.grip ? 1 : 0)),
        );
      }
    });
animate(s,t)
  }
back.position.x=s?center*.39:0;dust.position.x=center;
  camera.position.set(
    center + Math.sin(t * 0.26) * 0.43,
    cy + dist * 0.18,
    dist,
  );
  camera.lookAt(center, cy, 0);
  split = !!(
    s &&
    seat === null &&
    Math.abs(s.p[0].x - s.p[1].x) > (split?8:10) &&
    camera.aspect > 1.05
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
  } else renderer.render(scene, camera);if(!s&&!map)cast(t,dt)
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
