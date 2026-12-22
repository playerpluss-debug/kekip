// Orthographic view aligned with City P(x,y): 48px horizontally, 24px vertically.
import {createFields} from './city-farm-view.mjs?v=3';
import * as T from '/vendor/three/0.170.0/build/three.module.js';
const L = globalThis.IslandLand;
const tau = 2 * Math.PI;
export function createView() {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 220);
  const renderer = new T.WebGLRenderer({ antialias: innerWidth > 600, alpha: false });
  renderer.setClearColor(0x239fb1);
  const sun = new T.DirectionalLight(0xffedc4, 2.05);
  sun.position.set(-16, 26, 10);
  scene.add(sun, new T.HemisphereLight(0xfffafa, 0xa79cce, 1.88));
  const exterior = new T.Group(),
    interior = new T.Group();
  scene.add(exterior, interior);
  let seed = 7733;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const clock = { value: 0 };
  const groups = new Map(),
    dummy = new T.Object3D();
  const shapes = {
    block: new T.BoxGeometry(),
    stone: new T.DodecahedronGeometry(0.5, 0),
    pebble: new T.IcosahedronGeometry(0.5, 1),
    pole: new T.CylinderGeometry(0.45, 0.5, 1, 10),
    leaf: new T.ConeGeometry(0.5, 1, 6),
    disk: new T.CylinderGeometry(0.5, 0.5, 1, 20),
  };
  const mats = {
    base: new T.MeshStandardMaterial({ roughness: 0.88 }),
    bright: new T.MeshBasicMaterial(),
    shade: new T.MeshBasicMaterial({ transparent: true, opacity: 0.21, depthWrite: false }),
    wind: new T.MeshLambertMaterial(),
  };
  mats.wind.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x+=0.038*sin(clock*1.6+instanceMatrix[3].z*.8+instanceMatrix[3].x)*(.8+position.y);',
      );
  };
  function add(type, color, x, h, z, w, b, d, rz = 0, ry = 0, material = 'base', rx = 0) {
    const key = type + ':' + material + ':' + Math.floor(x / 9) + ':' + Math.floor(z / 9);
    if (!groups.has(key)) groups.set(key, { type, material, items: [] });
    dummy.position.set(x, h, z);
    dummy.scale.set(w, b, d);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.updateMatrix();
    groups.get(key).items.push([dummy.matrix.clone(), new T.Color(color)]);
  }
  const box = (...a) => add('block', ...a);
  const shade = (x, z, w, d) => add('disk', 0x173831, x + 0.19, 0.033, z - 0.06, w, 0.009, d, 0, 0, 'shade');
  // Elevation tapers into the lagoon. Distant water extends beyond every zoom level.
  const resolution = innerWidth < 600 ? 152 : 224;
  const grid = new T.PlaneGeometry(48, 48, resolution, resolution);
  grid.rotateX(-Math.PI / 2);
  grid.translate(20, 0, 20);
  const pos = grid.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      k = L.coast(x, z),
      q = L.pond(x, z);
    const noise = Math.sin(x * 2 + Math.sin(z)) * Math.cos(z * 0.95) * 0.04 + rand() * 0.06;
    const h = L.elevation(x, z);
    pos.setY(i, h);
    const c = new T.Color(0x84bf6a).lerp(
      new T.Color(0xc6d980),
      0.38 + 0.21 * Math.sin(0.83 * x + z * 0.46) + 0.17 * Math.sin(z * 1.6 - x * 0.7),
    );
    if (k + noise * 4 < 1.95 || q < 1.19) c.set(0xffdf9d);
    if (k < 0.55 || q < 1.03) c.set(0x78dbcb);
    c.multiplyScalar(0.94 + noise);
    colors.push(c.r, c.g, c.b);
  }
  grid.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  grid.computeVertexNormals();
  exterior.add(new T.Mesh(grid, new T.MeshLambertMaterial({ vertexColors: true })));
  const sea = new T.Mesh(
    new T.PlaneGeometry(170, 170),
    new T.ShaderMaterial({
      uniforms: { t: clock },
      vertexShader: `varying vec2 p;void main(){vec4 v=modelMatrix*vec4(position,1.);p=v.xz;gl_Position=projectionMatrix*viewMatrix*v;}`,
      fragmentShader: `uniform float t;varying vec2 p;
 void main(){
 vec2 uv=(p-20.)/vec2(19.6,17.4);float a=atan(uv.y,uv.x);
 float k=16.*(1.+.06*sin(5.*a)+.046*cos(9.*a)+.036*cos(3.*a)-length(uv));
 float pond=length((p-vec2(28.,16.))/vec2(3.6,2.5))+.05*sin(3.*p.x+p.y);
 float dist=min(k,(pond-1.)*3.);
 float f=sin(p.y*12.+sin(p.x*4.+t)+t*1.7)*.5+.5;
 float r=sin(p.x*2.8-t+sin(p.y*4.))+sin(p.y*10.+t+cos(p.x*3.));
 vec3 c=mix(vec3(.006,.16,.38),vec3(.075,.76,.67),smoothstep(-7.,.4,dist));
 c+=.013*r+.016*f;
 c=mix(c,vec3(.78,1.,.97),.85*(1.-smoothstep(.0,.09,abs(dist+.37+.14*sin(t*1.7+a*12.)+.09*f))));
 c+=vec3(.52)*smoothstep(1.92,2.,r);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(20, -0.32, 20);
  exterior.add(sea);
  const oak = 0x955130,
    cedar = 0xb57140,
    edge = 0x59344b,
    cream = 0xffdfa8,
    gold = 0xffb843;
  function lamp(x, z) {
    shade(x, z, 0.65, 0.45);
    add('pole', edge, x, 0.62, z, 0.13, 1.35, 0.13);
    for (const h of [1.24, 1.67]) add('pole', gold, x, h, z, 0.41, 0.08, 0.41);
    add('pole', 0xffdf83, x, 1.45, z, 0.32, 0.36, 0.32, 0, 0, 'bright');
    add('leaf', edge, x, 1.82, z, 0.55, 0.31, 0.55);
    add('stone', gold, x, 2, z, 0.13, 0.19, 0.13);
  }
  for (const o of L.rocks) {
    shade(o.x, o.y, 2.7 * o.r, 1.9 * o.r);
    for (let j = 0; j < 5; j++) {
      const s = j ? o.r * (0.42 + rand() * 0.66) : o.r * 2;
      add(
        'stone',
        pick([0x80768f, 0x978998, 0x6e7386, 0xb5a8a2]),
        o.x + (j ? (rand() - 0.5) * o.r : 0),
        s * 0.19,
        o.y + (j ? (rand() - 0.5) * o.r : 0),
        s,
        s * 0.9,
        s * 0.9,
        rand(),
        rand() * 4,
      );
    }
  }
  for (let j = 0; j < 110; j++) {
    const a = rand() * tau,
      x = 20 + Math.cos(a) * (16 + rand() * 6),
      z = 20 + Math.sin(a) * (15 + rand() * 5);
    if (L.coast(x, z) > -0.7 || L.dock(x, z)) continue;
    const s = 0.3 + rand() * 1.4;
    add('stone', 0x586882, x, -0.44, z, s, s * 0.9, s, rand(), a);
  }
  const leaves = [
    [0x376948, 0x548c45, 0x87b842],
    [0x604c9c, 0x9163cc, 0xca92ee],
    [0x216c61, 0x32966b, 0x72bd6a],
    [0xb94f82, 0xe88099, 0xffb4bc],
  ];
  for (const { x, y: z } of L.trees) {
    const palette = pick(leaves),
      s = 0.68 + rand() * 0.38;
    shade(x, z, 3.3 * s, 2.55 * s);
    shade(x, z, 1.5, 1);
    add('pole', oak, x, 1.13 * s, z, 0.47, 2.6 * s, 0.47, 0.06);
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5;
      add(
        'pole',
        cedar,
        x + 0.32 * Math.cos(a),
        1.62 * s,
        z - 0.32 * Math.sin(a),
        0.18,
        1.27 * s,
        0.18,
        -0.71,
        a,
      );
      add('stone', oak, x + 0.25 * Math.cos(a), 0.07, z + 0.25 * Math.sin(a), 0.44, 0.28, 0.38);
    }
    for (let j = 0; j < 25; j++) {
      const a = 2.4 * j,
        l = j / 25,
        r = Math.sqrt(1 - l) * 1.18 * s;
      const bx = x + r * Math.cos(a),
        bz = z + r * Math.sin(a),
        h = (2.14 + l * 1.93 + rand() * 0.31) * s;
      add(
        'pebble',
        palette[Math.floor(l * 2.99)],
        bx,
        h,
        bz,
        1.59 * s,
        1.39 * s,
        1.52 * s,
        rand(),
        a,
        'wind',
      );
      if (j % 2)
        add(
          'stone',
          palette[Math.min(2, Math.floor(l * 3) + 1)],
          bx + 0.42,
          h + 0.14,
          bz + 0.35,
          0.58,
          0.42,
          0.58,
          rand(),
          a,
          'wind',
        );
    }
  }
  // Scalloped shingle cottage, stone chimney, lit mullions, porch and planters.
  const { x, y: z } = L.hut;
  shade(x, z, 6.7, 5.1);
  for (let j = 0; j < 14; j++) box(j % 2 ? 0xcb8350 : 0xd8945e, x, 0.1 + j * 0.17, z, 4.72, 0.163, 3.56);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) box(edge, x + side * 2.3, 1.22, z + end * 1.76, 0.19, 2.54, 0.19);
    for (let j = 0; j < 14; j++) {
      const len = (14 - j) * 0.31;
      box(cedar, x, 2.38 + j * 0.12, z, len, 0.12, 3.6);
    }
    const angle = -side * 0.62;
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 12; i++) {
        const dx = j * 0.279;
        box(
          pick([0x593964, 0x683e78, 0x7d4d87, 0x735089]),
          x + side * dx,
          4.16 - dx * 0.714,
          z - 2.14 + i * 0.39 + (j % 2) * 0.06,
          0.51,
          0.145,
          0.38,
          angle,
        );
      }
    for (const end of [-1, 1]) box(cream, x + side * 1.32, 3.21, z + end * 2.39, 3.49, 0.2, 0.17, angle);
    box(edge, x + side * 2.68, 2.19, z, 0.18, 0.23, 4.93);
  }
  box(edge, x, 4.29, z, 0.36, 0.3, 5);
  box(0x80546a, x + 1.45, 3.52, z - 1, 0.64, 2, 0.62);
  for (let i = 0; i < 6; i++) box(0xaa7272, x + 1.45, 3 + i * 0.29, z - 1, 0.67, 0.06, 0.65);
  box(cream, x + 1.45, 4.54, z - 1, 0.86, 0.18, 0.83);
  function windowAt(bx, bz, side) {
    const panel = (color, offset, h, w, b, d) =>
      box(color, bx + (side ? d : offset), h, bz + (side ? offset : d), side ? 0.1 : w, b, side ? w : 0.1);
    panel(edge, 0, 1.35, 1.13, 1.25, 0);
    panel(0xffcb62, 0, 1.35, 0.94, 1.09, 0.05);
    panel(edge, 0, 1.35, 0.07, 1.21, 0.12);
    panel(edge, 0, 1.35, 1.08, 0.075, 0.12);
    panel(cream, 0, 0.72, 1.29, 0.14, 0.16);
    panel(oak, 0, 0.54, 1.18, 0.28, 0.22);
    for (let i = 0; i < 12; i++)
      add(
        'stone',
        pick([0xff7684, 0xffcd70, 0xfff3be, 0x589744]),
        bx + (side ? 0.26 : rand() - 0.5),
        0.69 + rand() * 0.18,
        bz + (side ? rand() - 0.5 : 0.29),
        0.19,
        0.2,
        0.18,
      );
  }
  for (const side of [-1, 1]) {
    windowAt(x + side * 1.52, z + 1.81, false);
    windowAt(x + 2.4, z + side * 0.82, true);
  }
  box(edge, x, 1, z + 1.82, 1.32, 2.15, 0.14);
  for (let i = 0; i < 6; i++) box(0x40837e, x - 0.46 + 0.184 * i, 0.99, z + 1.91, 0.171, 1.96, 0.09);
  add('stone', gold, x + 0.38, 0.92, z + 2, 0.15, 0.15, 0.15);
  for (let i = 0; i < 3; i++) box(cedar, x, 0.19 - i * 0.065, z + 2 + i * 0.22, 1.74, 0.12, 0.26);
  for (let i = 0; i < 29; i++)
    box(
      pick([cedar, 0xc08952, 0xbe804e]),
      20,
      0.015,
      32 + i * 0.28,
      2.62,
      0.15,
      0.268,
      0,
      (rand() - 0.5) * 0.034,
    );
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const bx = 20 + side * 1.21,
        bz = 32 + i * 1.95;
      add('pole', oak, bx, 0.02, bz, 0.24, 1.6, 0.24);
      for (let j = 0; j < 3; j++) add('pole', cream, bx, 0.48 + j * 0.082, bz, 0.27, 0.07, 0.27);
    }
  // Violet canvas, scalloped valance, brass lanterns and slatted display trays
  const sx=18, sz=22.3;
  shade(sx,sz,2.5,1.65);
  for(const side of [-1,1]){
    add('pole',oak,sx+side*.88,1,sz,.12,2,.12);
    add('pole',gold,sx+side*.88,1.4,sz,.16,.07,.16);
    add('stone',0xffdb79,sx+side*.88,1.61,sz+.29,.23,.32,.23);
  }
  for(let j=-4;j<=4;j++){
    const color=j%2?0xb077d3:0x58296f;
    box(color,sx+j*.24,2.06,sz,.245,.12,1.36,0,0,'base',.19);
    add('stone',color,sx+j*.24,1.87,sz+.63,.29,.34,.15);
    box(gold,sx+j*.24,1.93,sz+.68,.245,.045,.05);
  }
  for(let j=0;j<5;j++)box(j%2?oak:cedar,sx,.14+j*.14,sz,1.74,.132,.82);
  box(cream,sx,.81,sz,1.97,.1,.99);
  for(let j=-1;j<=1;j++){
    for(const side of [-1,1]){
      box(oak,sx+j*.57,.96,sz+side*.28,.54,.18,.04);
      box(cedar,sx+j*.57+side*.25,.96,sz,.04,.18,.56);
    }
  }
  const sign = L.board;
  box(oak, sign.x, 0.55, sign.y, 0.13, 1.1, 0.13);
  box(edge, sign.x, 1.12, sign.y, 1.1, 0.79, 0.16, 0, Math.PI / 4);
  box(cream, sign.x + 0.07, 1.12, sign.y + 0.07, 0.94, 0.64, 0.06, 0, Math.PI / 4);
  for (let j = 0; j < 3; j++)
    box(cedar, sign.x + 0.1, 1.24 - 0.13 * j, sign.y + 0.1, 0.62 - j * 0.08, 0.044, 0.04, 0, Math.PI / 4);
  box(0x734172, sign.x, 1.56, sign.y, 1.27, 0.14, 0.42, 0, Math.PI / 4);
  add('stone', gold, sign.x, 1.72, sign.y, 0.19, 0.28, 0.19);
  for (const o of L.lamps) lamp(o.x, o.y);
  for (const { x, y } of L.weeds)
    for (let j = 0; j < 9; j++) {
      const a = (j * tau) / 9;
      add(
        'leaf',
        j % 2 ? 0x557345 : 0x95ba42,
        x + 0.16 * Math.cos(a),
        0.22,
        y - 0.16 * Math.sin(a),
        0.19,
        0.54,
        0.18,
        -0.52,
        a,
        'wind',
      );
    }
  for (let j = 0; j < 88; j++) {
    const u = j / 87,
      bz = 20.7 + 11 * u,
      bx = L.pathX(bz);
    if (Math.hypot(bx - L.gate.x, bz - L.gate.y) < 1.23) continue;
    add(
      'disk',
      pick([0xe1bc88, 0xe9cb99, 0xe5c294]),
      bx + rand() - 0.5,
      0.018,
      bz,
      1.45,
      0.018,
      0.82,
      0,
      rand(),
    );
    add(
      'stone',
      pick([0xebd4ab, 0xffebbf, 0xcda884]),
      bx + rand() * 1.7 - 0.85,
      0.044,
      bz,
      0.48,
      0.068,
      0.31,
      0,
      rand() * 2,
    );
  }
  for (let j = 0; j < (innerWidth < 600 ? 870 : 1350); j++) {
    const bx = 3 + rand() * 34,
      bz = 5 + rand() * 30;
    if (
      Math.hypot(bx - L.gate.x, bz - L.gate.y) < 2 ||
      L.cell(Math.round(bx), Math.round(bz)).tillable ||
      (bz > 31 && Math.abs(bx - 20) < 1.6) ||
      !L.free(bx, bz) ||
      L.coast(bx, bz) < 1.85 ||
      L.dock(bx, bz) ||
      (bz > 20 && Math.abs(bx - (15 + Math.min(5, (bz - 20) * 1.27))) < 1.4)
    )
      continue;
    const bloom = j % 7 === 0,
      petal = pick([0xffaf45, 0xffedef, 0xeb6491, 0xa668df]);
    for (let i = 0; i < 5; i++) {
      const xx = bx + rand() * 0.74,
        zz = bz + rand() * 0.55,
        h = 0.12 + rand() * 0.24;
      if (L.cell(Math.round(xx), Math.round(zz)).tillable) continue;
      add(
        'leaf',
        pick([0x57964c, 0x6ba74b, 0x97bd4d]),
        xx,
        h * 0.45,
        zz,
        0.098,
        h,
        0.085,
        rand() - 0.5,
        rand() * 6,
        'wind',
      );
      if (bloom) add('stone', petal, xx, h, zz, 0.15, 0.11, 0.14, 0, 0, 'wind');
    }
  }
  for (let j = 0; j < 32; j++) {
    const bx = 25 + rand() * 6,
      bz = 14 + rand() * 4;
    if (L.pond(bx, bz) > 0.82) continue;
    add('disk', 0x419765, bx, -0.29, bz, 0.52, 0.03, 0.38, 0, j);
    if (j % 3 === 0) add('stone', 0xff91b9, bx, -0.18, bz, 0.26, 0.23, 0.26);
  }
  function commit(parent) {
    for (const { type, material, items } of groups.values()) {
      const m = new T.InstancedMesh(shapes[type], mats[material], items.length);
      items.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, color);
      });
      m.computeBoundingSphere();
      parent.add(m);
    }
    groups.clear();
  }
  commit(exterior);
  // Open-front lodge. Leave the back left and east bays free for later stations.
  for (let i = 0; i < 18; i++)
    box(i % 2 ? 0xbe7751 : 0xd38c59, 20, -0.09, 17 + (i + 0.5) / 3, 7, 0.18, 0.328);
  for (let j = 0; j < 15; j++) {
    const wood = j % 2 ? 0xca8559 : 0xe5a873;
    box(wood, 20, 0.1 + j * 0.2, 17, 7, 0.195, 0.18);
    box(wood, 16.5, 0.1 + j * 0.2, 20, 0.18, 0.195, 6);
  }
  for (const x of [16.5, 20, 23.5]) box(edge, x, 1.52, 17.08, 0.18, 3.12, 0.22);
  for (const h of [0.16, 2.95]) {
    box(oak, 20, h, 17.12, 7.15, 0.2, 0.24);
    box(oak, 16.6, h, 20, 0.24, 0.2, 6);
  }
  for (const x of [18.3, 21.9]) {
    box(edge, x, 1.85, 17.16, 1.65, 1.68, 0.15);
    box(0xffd27a, x, 1.85, 17.25, 1.46, 1.48, 0.06, 0, 0, 'bright');
    box(oak, x, 1.85, 17.31, 0.09, 1.48, 0.08);
    box(oak, x, 1.85, 17.31, 1.46, 0.09, 0.08);
    box(cream, x, 1, 17.36, 1.85, 0.12, 0.36);
  }
  const [bed, desk, plant] = L.furniture;
  box(oak, bed.x, 0.22, bed.y, bed.w, 0.44, bed.h);
  box(cream, bed.x, 0.52, bed.y, 1.48, 0.2, 2.49);
  box(0x755695, bed.x, 0.63, 18.39, 1.52, 0.18, 1.62);
  box(gold, bed.x, 0.73, 18.94, 1.52, 0.03, 0.09);
  add('pebble', 0xfff1ca, bed.x, 0.7, 17.48, 1.31, 0.35, 0.69);
  box(cedar, desk.x, 0.43, desk.y, desk.w, 0.86, desk.h);
  box(oak, desk.x, 0.89, desk.y, 2.1, 0.1, 1.08);
  for (let i = 0; i < 3; i++)
    box([0x39676a, edge, 0x98354d][i], 21.43, 0.98 + i * 0.1, 17.65, 0.52, 0.09, 0.37, 0, i * 0.14);
  add('pole', 0xbd6049, plant.x, 0.31, plant.y, 0.59, 0.62, 0.59);
  for (let i = 0; i < 8; i++) add('leaf', 0x538463, plant.x, 0.85, plant.y, 0.28, 1, 0.26, 0.63, i * 0.8);
  for (const [i, color] of [edge, gold, 0x5e437b, 0x865f99].entries())
    add('disk', color, 20, 0.01 + i * 0.006, 20, 3.7 - i * 0.24, 0.009, 2.88 - i * 0.24);
  for (let i = 0; i < 12; i++)
    add(
      'stone',
      cream,
      20 + 1.15 * Math.cos((i * tau) / 12),
      0.041,
      20 + 0.82 * Math.sin((i * tau) / 12),
      0.15,
      0.025,
      0.15,
    );
  box(edge, 20, 0.035, 22.65, 1.9, 0.06, 0.64);
  for (const side of [-1, 1]) {
    box(gold, 20 + side * 0.14, 0.075, 22.65, 0.38, 0.02, 0.07, 0, side * 0.62);
    lamp(20 + side * 1.25, 22.93);
  }
  commit(interior);
  for (const o of L.furniture) shade(o.x, o.y, o.w * 1.44, o.h * 1.32);
  commit(interior);
  const light = new T.PointLight(0xffaf5c, 8, 7);
  light.position.set(20, 2.8, 19);
  interior.add(light);
  // City painters use the existing 2D context. Capture only their local rectangles.
  // Vertical pixels project at cos(30°). Below the feet, fold shadows onto the floor.
  const unit = 48 * Math.SQRT2,
    rise = unit * Math.sqrt(0.75);
  function card(width, top, bottom, local = false) {
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d');
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.generateMipmaps = false;
    map.minFilter = T.LinearFilter;
    const geo = new T.PlaneGeometry(width / unit, 1, 1, 2);
    for (let i = 0; i < 6; i++) {
      const row = i >> 1;
      geo.attributes.position.setY(i, row === 0 ? top / rise : 0);
      geo.attributes.position.setZ(i, row === 2 ? (bottom * 2) / unit : 0);
      geo.attributes.uv.setY(i, row === 0 ? 1 : row === 1 ? bottom / (top + bottom) : 0);
    }
    // Transparent sorting uses the ground contact, independent of sprite height.
    geo.boundingSphere = new T.Sphere(
      new T.Vector3(),
      Math.hypot(width / (2 * unit), top / rise, (bottom * 2) / unit),
    );
    const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, alphaTest: 0.012 });
    const mesh = new T.Mesh(geo, mat);
    mesh.rotation.y = Math.PI / 4;
    scene.add(mesh);
    if (local) {
      // Only fragments rejected by opaque scenery receive a soft silhouette.
      // The original depth buffer and every other avatar remain untouched.
      const reveal = mat.clone();
      reveal.depthFunc = T.GreaterDepth;
      reveal.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          '#include <alphatest_fragment>',
          'diffuseColor.a *= .67 * smoothstep(.09,.23,vMapUv.y);\n#include <alphatest_fragment>',
        );
      };
      mesh.add(new T.Mesh(geo, reveal));
    }
    return {
      mesh,
      ctx,
      update(x, y, h, scale) {
        const w = Math.ceil(scale * width),
          b = Math.ceil(scale * (top + bottom));
        if (canvas.width !== w || canvas.height !== b) {
          // Three uses immutable WebGL2 texture storage. Reallocate on zoom or DPR change.
          map.dispose();
          canvas.width = w;
          canvas.height = b;
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, w, b);
        ctx.setTransform(w / width, 0, 0, b / (top + bottom), w / 2, (b * top) / (top + bottom));
        mesh.position.set(x, h + 0.018, y);
        mesh.visible = true;
        map.needsUpdate = true;
      },
      dispose() {
        scene.remove(mesh);
        map.dispose();
        geo.dispose();
        mesh.traverse((o) => o.material.dispose());
      },
    };
  }
  const produce=Array.from({length:9},(_,i)=>{
    const mesh=new T.Mesh(new T.IcosahedronGeometry(.106,1),new T.MeshStandardMaterial());
    mesh.position.set(sx+(Math.floor(i/3)-1)*.57+(i%3-1)*.13,1.06,sz+(i%2?-.1:.1));
    exterior.add(mesh);return mesh;
  });
  const fields=createFields(exterior,clock);
  const portal = card(155, 124, 38),
    slots = [];
  return {
    draw({ g, width, height, zoom, P, dpr, t, quality, actors, p, local, remote, drawPortal, inside }) {
      const items=globalThis.CityMarket?.items||[];
      produce.forEach((mesh,i)=>{
        const key=items[Math.floor(i/3)];
        mesh.visible=!!key;
        if(key)mesh.material.color.set(globalThis.CityMarket.color(key));
      });
      const scale = unit * zoom,
        ratio = Math.min(dpr, width < 600 || quality === 0 ? 1 : 1.35);
      const w = Math.round(width * ratio),
        h = Math.round(height * ratio);
      if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
      const [ox, oy] = P(0, 0),
        dx = (width / 2 - ox) / (48 * zoom),
        dy = (height / 2 - oy) / (24 * zoom);
      const cx = (dx + dy) / 2,
        cz = (dy - dx) / 2;
      cam.position.set(cx + 60, Math.sqrt(2400), cz + 60);
      cam.lookAt(cx, 0, cz);
      cam.right = width / (2 * scale);
      cam.left = -cam.right;
      cam.top = height / (2 * scale);
      cam.bottom = -cam.top;
      cam.updateProjectionMatrix();
      if(!inside)fields(globalThis.CityFarm?.frame({p,P,zoom,t,g,actors}),t);
      clock.value = t * 0.001;
      exterior.visible = portal.mesh.visible = !inside;
      interior.visible = inside;
      renderer.setClearColor(inside ? 0x31213e : 0x239fb1);
      if (!inside) {
        portal.update(L.gate.x, L.gate.y, 0.065, 1.5);
        drawPortal(portal.ctx, 0, 0, t, 0.64);
        // The gate is itself translucent and cannot participate in the opaque
        // depth pass. Soften just its overlap with a player standing behind it.
        const dx = p.x - L.gate.x, dz = p.y - L.gate.y;
        const lateral = (dx - dz) * 48, depth = (dx + dz) * 24;
        if (depth < 0 && depth > -120 && Math.abs(lateral) < 94) {
          const ctx = portal.ctx;
          ctx.save();
          ctx.translate(lateral, depth - 40);
          ctx.scale(1, 1.65);
          const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 40);
          glow.addColorStop(0, 'rgba(0,0,0,.72)');
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = glow;
          ctx.fillRect(-40, -40, 80, 80);
          ctx.restore();
        }
      }
      let count = 0;
      for (const a of [p, ...actors]) {
        const [x, y] = P(a.x, a.y);
        if (
          a !== p &&
          (x < -125 * zoom || x > width + 125 * zoom || y < -24 * zoom || y > height + 180 * zoom)
        )
          continue;
        const slot = (slots[count] ??= card(250, 180, 24, a === p));
        count++;
        slot.update(
          a.x,
          a.y,
          inside ? 0.065 : Math.max(L.floor(a.x, a.y), Math.hypot(a.x - 20, a.y - 24) < 0.95 ? 0.11 : -1),
          Math.min(2, zoom * ratio),
        );
        const left = x - 125 * zoom,
          up = y - 180 * zoom;
        g.save();
        g.clearRect(left - 1, up - 1, 250 * zoom + 2, 204 * zoom + 2);
        if (a === p) local();
        else remote(a);
        g.restore();
        slot.ctx.drawImage(
          g.canvas,
          left * dpr,
          up * dpr,
          250 * zoom * dpr,
          204 * zoom * dpr,
          -125,
          -180,
          250,
          204,
        );
      }
      for (let i = count; i < slots.length; i++) slots[i].mesh.visible = false;
      renderer.render(scene, cam);
      g.drawImage(renderer.domElement, 0, 0, width, height);
    },
    dispose() {
      for (const slot of [portal, ...slots]) slot.dispose();
      scene.traverse((o) => {
        o.dispose?.();
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
