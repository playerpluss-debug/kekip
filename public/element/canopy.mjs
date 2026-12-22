import * as T from "three";
import { clock } from "./tides.mjs?v=pressure41";

// Separately authored sunlight, valley haze and accent per chamber.
const lightKeys = [
  [0xffdfa2, 0x426f78, 0xffc367, 1.95],
  [0xa3dffa, 0x223555, 0x88ffe1, 1.55],
  [0xffc38c, 0x705465, 0xffb070, 1.86],
  [0xffae77, 0x40324c, 0xff9256, 1.68],
  [0xfff4cf, 0x599b9b, 0xffeda4, 2.24],
  [0xffedaa, 0x488779, 0xff9c98, 2.19],
  [0xdacbff, 0x474769, 0xd5a7ff, 1.93],
  [0xffb278, 0x622d47, 0xff8754, 1.71],
  [0xacefff, 0x22596a, 0x6aeaff, 1.82],
  [0xffe3a8, 0x498786, 0xffd57a, 2.38],
];
const brass = 0xbb8044,
  jade = 0x29605a,
  shadow = 0x202639,
  moss = 0x668749;
const clamp = (x) => Math.min(1, Math.max(0, x));
const pi = Math.PI;
// A common field for airborne leaves and pollen. Motion stays on the GPU.
const drift = new T.ShaderMaterial({
  uniforms: { time: clock },
  transparent: true,
  depthWrite: false,
  vertexShader: `
 uniform float time; varying float blink; varying float leaf;
 void main(){
 vec3 p=position;
 float a=p.x*13.3+p.y*7.5;
 leaf=step(.74,fract(a));
 float t=time*(.55+.32*sin(a));
 p.x+=sin(t+a)*.58+leaf*1.2*sin(t*1.8);
 p.y=mix(p.y+.4*sin(t*1.8+a),mod(p.y-t*1.5+60.,14.)-3.,leaf);
 blink=.55+.44*sin(a+t*3.1+sin(t*1.7));
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp((90.+80.*leaf)/max(1.,-v.z),2.,24.);
 }`,
  fragmentShader: `varying float blink; varying float leaf;
 void main(){
 vec2 d=gl_PointCoord-.5;
 float f=length(d);
 vec4 c=vec4(1.,.89,.4,blink*(exp(-16.*f*f)+exp(-150.*f*f)));
 d.y+=d.x*(blink-.5)*1.3;
 if(leaf>.5)c=vec4(.9,.66,.24,.8*(1.-smoothstep(.23,.32,length(vec2(d.x,d.y*(2.+blink))))));
 gl_FragColor=c;}`,
});
export function canopy(
  l,
  s,
  parent,
  { group, stone, line, ring, mesh, bake, patch, rand },
  quality,
) {
  const id = s.id * 5 + s.room,
    [key, fog, tint, power] = lightKeys[id];
  const fixed = group(parent),
    leaves = group(parent),
    small = quality < 1 || innerWidth < 800;
  const haze = new T.Color(fog),
    clear = new T.Color(0x82c7ae),
    sunlight = new T.Color(key);
  const motes = [];
  for (let j = 0; j < (small ? 56 : 144); j++)
    motes.push(rand() * 27 - 13.5, rand() * 12 - 2, -0.9 - rand() * 5);
  const air = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(motes, 3),
    ),
    drift,
  );
  air.userData.shared = true;
  parent.add(air);
  // Folded, veined leaf silhouette with a raised central ridge.
  function leaf(g, x, y, z, angle, size, c) {
    const v = [
      0, 0, 0, -0.23, 0.41, 0, -0.18, 0.7, -0.05, 0.05, 1, -0.13, 0.22, 0.55, 0,
      0, 0.49, 0.13,
    ];
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    geo.setIndex([0, 5, 1, 1, 5, 2, 2, 5, 3, 3, 5, 4, 4, 5, 0]);
    geo.computeVertexNormals();
    const o = mesh(g, geo, c, x, y, z);
    o.rotation.z = angle;
    o.scale.setScalar(size);
  }
  function garland(x, y, z, length) {
    line(
      leaves,
      [
        [x, y, z],
        [x + 0.2, y - length * 0.45, z],
        [x - 0.08, y - length, z],
      ],
      0.026,
      jade,
    );
    for (let k = 0; k < length * 5; k++) {
      const u = k / (length * 5);
      leaf(
        leaves,
        x + 0.18 * Math.sin(4 * u),
        y - length * u,
        z + 0.03,
        (k % 2 ? 1 : -1) * (1.94 + rand() * 0.66),
        0.24 + rand() * 0.32,
        k % 3 ? moss : jade,
      );
    }
  }
  function cluster(x, y, z, size) {
    const g = group(fixed, x, y, z);
    g.scale.setScalar(size);
    for (let j = 0; j < 3; j++) {
      const a = 0.24 * j,
        h = 0.26 + rand() * 0.42;
      line(
        g,
        [
          [a, 0, 0],
          [a - 0.06, h * 0.6, 0],
          [a, h, 0],
        ],
        0.036,
        0xe7c5a0,
      );
      stone(g, a, h - 0.05, 0, 0.22, 0.07, 0.21, tint, 0, true);
      stone(
        g,
        a,
        h,
        0,
        0.24,
        0.19,
        0.24,
        id === 1 || id === 8 ? jade : 0xa04549,
        2,
      );
      for (let k = -1; k < 2; k++)
        stone(
          g,
          a + k * 0.108,
          h + 0.075,
          0.135,
          0.025,
          0.045,
          0.032,
          tint,
          1,
          true,
        );
    }
  }
  // The twin ferry sentinels repeat the story's pair of short strokes and one long one.
  function owl(x, y, z, scale) {
    const g = group(fixed, x, y, z);
    g.scale.setScalar(scale);
    stone(g, 0, -6, 0, 1, 6, 0.94, shadow);
    stone(g, 0, -0.22, 0, 1.22, 0.32, 1.08, jade);
    stone(g, 0, 0, 0, 1.08, 2.25, 0.78, jade, 1);
    for (const d of [-1, 1]) {
      stone(g, d * 0.52, 1.38, 0, 0.73, 1, 0.54, jade);
      stone(g, d * 0.76, 1.88, 0, 0.39, 1.04, 0.41, jade, 2).rotation.z =
        -d * 0.39;
      mesh(
        g,
        new T.TorusGeometry(0.32, 0.05, 5, 20),
        brass,
        d * 0.47,
        1.88,
        0.51,
      );
      line(
        g,
        [
          [d * 0.06, 1.99, 0.63],
          [d * 0.53, 2.23, 0.57],
          [d * 1.07, 2.36, 0.29],
        ],
        0.098,
        jade,
      );
      stone(g, d * 0.47, 1.6, 0.51, 0.28, 0.51, 0.07, shadow);
      stone(g, d * 0.47, 1.75, 0.59, 0.088, 0.25, 0.14, tint, 1, true);
      for (let j = 0; j < 3; j++)
        leaf(
          g,
          d * (0.72 + j * 0.12),
          1.48 - j * 0.18,
          0.48,
          d * 2.84,
          1.27 - j * 0.12,
          j === 1 ? brass : jade,
        );
    }
    stone(g, 0, 1.15, 0.74, 0.22, 0.72, 0.23, brass, 1);
    for (let j = -1; j <= 1; j++)
      stone(
        g,
        j * 0.23,
        0.56,
        0.73,
        0.048,
        j === 1 ? 0.51 : 0.26,
        0.06,
        brass,
        1,
        false,
      );
  }
  function petals(x, y, z, r, n) {
    const g = group(leaves, x, y, z);
    for (let j = 0; j < n; j++)
      leaf(
        g,
        0,
        0,
        0,
        (j * 2 * pi) / n,
        r * (0.72 + rand() * 0.38),
        j % 2 ? jade : moss,
      );
    stone(g, 0, -0.14, 0.12, 0.16, 0.28, 0.12, tint, 1, true);
  }
  for (const d of [-1, 1]) {
    // Distant colonnade, broken capitals and staggered streaming water.
    for (let j = 0; j < 4; j++) {
      const x = d * (2.6 + 4.3 * j),
        h = 4 + rand() * 5;
      stone(fixed, x, -11, -10, 0.77, 11 + h, 0.8, shadow);
      for (let k = 0; k < 3; k++)
        stone(
          fixed,
          x,
          h - 0.42 + k * 0.22,
          -10,
          0.9 + k * 0.13,
          0.25,
          1,
          j === 2 ? brass : jade,
        );
      if (j % 2 === 0) garland(x, h, -9, 2 + rand() * 4);
    }
    if ([0, 4, 8, 9].includes(id))
      patch(
        parent,
        "fall",
        id === 8 ? 3.8 : 1.6,
        14,
        d * (id === 0 ? 3 : 5),
        3,
        -7.2,
      );
    for (let j = 0; j < 5; j++) {
      const x = d * (2.6 + j * 2.1),
        y = 7.7 + Math.sin(j * 3 + d) * 1.1;
      garland(x, y, -3.1, 1 + rand() * 3);
      for (let k = 0; k < 8; k++)
        leaf(
          leaves,
          x,
          y,
          -3,
          rand() * 5 - 2.5,
          0.6 + rand() * 1.1,
          k % 2 ? jade : moss,
        );
    }
    for (let j = 0; j < 3; j++) {
      const x = d * (11 - j * 3),
        h = 2 + j * 0.6;
      line(
        fixed,
        [
          [x + d * 3, 11, -6],
          [x + d, 6, -5.6],
          [x, h, -5.3],
          [x - d * 1.6, -1, -5],
          [x - d * 4, -3, -4],
        ],
        0.44 - j * 0.088,
        0x483142,
      );
      garland(x, h, -4.7, 1.7);
    }
    // Landmarks are silhouettes behind the route, never collidable scenery.
    switch (id) {
      case 0:
        owl(d * 5.9, -0.62, -4.65, 1.14);
        break;
      case 1:
        for (let k = 0; k < 5; k++)
          cluster(d * (2.1 + k * 0.68), -0.6, -2.8, 1.5 + rand() * 2.5);
        break;
      case 2:
        owl(d * 3.7, -0.42, -4, 1.63);
        break;
      case 3:
        for (let k = 0; k < 3; k++) {
          const x = d * (2.2 + k * 0.92);
          line(
            fixed,
            [
              [x, -2, -4],
              [x, 4 + k, -4],
              [x + d * 0.55, 4.6 + k, -4],
              [x + d * 0.78, 4 + k, -4],
            ],
            0.31,
            brass,
          );
          patch(parent, "smoke", 1.3, 3, x + d * 0.78, 3 + k, -3.7);
        }
        break;
      case 4:
        petals(d * 4, 3.8, -4, 3.3, 18);
        break;
      case 5:
        for (let k = 0; k < 4; k++)
          petals(d * (2 + 2 * k), 1 + rand() * 3, -4, 1.3 + rand(), 10);
        break;
      case 6:
        line(
          fixed,
          [
            [0, 6, -4],
            [d * 3.7, 5.7, -4],
            [d * 3.7, 2, -4],
          ],
          0.091,
          brass,
        );
        stone(fixed, d * 3.7, 1, -4, 1.32, 1, 1, brass, 3);
        owl(d * 3.7, 2, -4, 0.69);
        break;
      case 7:
        for (let j = 0; j < 6; j++) {
          const x = d * (2 + j * 0.75),
            h = 2 + rand() * 3;
          stone(fixed, x, -1, -4, 0.68, h, 0.63, shadow, 2);
          stone(fixed, x, h - 1.7, -3.9, 0.14, 1, 0.14, tint, 1, true);
          patch(parent, "halo", 2, 3, x, h - 1.4, -3.6);
        }
        break;
      case 8:
        for (let j = 0; j < 4; j++)
          ring(
            fixed,
            2.2 + j * 0.22,
            0.067,
            j % 2 ? brass : jade,
            d * 4,
            3,
            -5,
          ).scale.x = 0.42;
        break;
      case 9:
        owl(d * 9, -0.27, -5.25, 1.14);
        petals(d * 9, 2.4, -6.5, 2.6, 22);
    }
  }
  for (const [a, b, y, k] of l.slabs) {
    if (k || y < 0) continue;
    for (let x = a + 0.55; x < b - 0.3; x += 2.2 + rand()) {
      cluster(x, y, -0.72, 0.5 + rand() * 0.59);
      garland(x, y - 0.18, 1.11, 1 + rand() * 1.5);
      for (let i = -3; i <= 3; i++)
        leaf(
          leaves,
          x,
          y - 0.16,
          1.12,
          i * 0.48 + pi,
          0.28 + rand() * 0.53,
          i % 2 ? jade : moss,
        );
    }
  }
  bake(fixed);
  bake(leaves);
  const [x, y] = l.exit;
  const door = group(parent, x, y, -1.26);
  for (let j = -3; j <= 3; j++) {
    const h = 2.9 - Math.abs(j) * 0.33;
    stone(
      door,
      j * 0.37,
      -0.05,
      0,
      0.29,
      h,
      0.23,
      Math.abs(j) % 2 ? jade : shadow,
    );
    stone(door, j * 0.37, h - 0.46, 0.21, 0.071, 0.36, 0.06, brass, 1);
  }
  for (const d of [-1, 1])
    line(
      door,
      [
        [d * 1.24, 0.43, 0.21],
        [d * 0.52, 1.15, 0.24],
        [d * 1.24, 1.72, 0.21],
      ],
      0.054,
      brass,
    );
  ring(door, 0.54, 0.08, brass, 0, 1.15, 0.26);
  stone(door, 0, 0.68, 0.28, 0.23, 0.93, 0.18, tint, 1, true);
  bake(door);
  const beam = patch(parent, "shaft", 9, 15, 0, 4, -2.22);
  beam.rotation.z = -0.37;
  return (state, t, d, sun, scene, motion) => {
    const film = d?.cut;
    const amount = state.open ? clamp((state.t - state.cleared) / 52) : 0;
    // Backing stone retracts behind the active portal. Entry is controlled only by state.open.
    door.position.y = y + 3.24 * amount * amount * (3 - 2 * amount);
    door.visible = id !== 9 && amount < 1 && !film;
    leaves.rotation.z = motion
      ? 0.004 * Math.sin(t * 0.86) * (0.7 + 0.3 * Math.sin(t * 0.21))
      : 0;
    leaves.position.x = motion ? 0.055 * Math.sin(t * 1.35 + id) : 0;
    air.visible = motion;
    beam.position.x = film ? d.x - 1 : Math.sin(id * 5) * 3;
    beam.scale.x = film ? 0.63 + d.weight * 0.22 : 1 + state.bloom * 0.36;
    sun.color.copy(sunlight).lerp(clear, state.bloom * 0.19);
    sun.intensity = power + state.bloom * 0.36 + (film ? 0.21 * d.out : 0);
    scene.background.copy(haze).lerp(clear, state.bloom * 0.38);
    if (id === 9) {
      const b = state.b;
      const mix =
        b.phase === 0
          ? 0
          : b.phase === 3
            ? state.bloom
            : Math.min(1, b.age / 82);
      const shades = [0x263043, 0x1b5a69, 0x58304c, 0x82c7ae];
      scene.background
        .setHex(shades[Math.max(0, b.phase - 1)])
        .lerp(clear.setHex(shades[b.phase]), mix);
      clear.setHex(0x82c7ae);
      sun.intensity += b.mode === "weak" ? 0.45 : 0.12;
    }
    scene.fog.color.copy(scene.background);
    scene.fog.density = id === 9 ? 0.029 : film ? 0.054 : 0.044;
  };
}
