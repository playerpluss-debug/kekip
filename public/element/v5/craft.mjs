import * as T from "three";

// One reusable cedar crown, built from overlapping tapered fans.
export function cedar(low) {
  const xyz = [],
    rgb = [];
  const tri = (a, b, c, shade) => {
    xyz.push(...a, ...b, ...c);
    for (const f of [1, 0.78, 1.14]) rgb.push(shade * f, shade * f, shade * f);
  };
  const levels = low ? 5 : 8;
  for (let j = 0; j < levels; j++) {
    const u = j / levels,
      r = 0.29 * (1 - u * 0.87),
      y = 0.26 + u * 0.78;
    const count = low ? 6 : 10;
    for (let k = 0; k < count; k++) {
      const phase = j * 2.4 + (k * 6.283185) / count;
      const point = (a, h, l) => [
        Math.sin(phase + a) * r * l,
        y + h,
        Math.cos(phase + a) * r * l,
      ];
      const base = point(0, 0.21, 0.04),
        tip = point(
          0,
          -0.065 + 0.03 * Math.sin(k * 12 + j),
          1 + 0.16 * Math.cos(j + k * 3),
        );
      const ridge = point(0.06, 0.09, 0.67);
      for (const side of [-1, 1]) {
        const edge = point((side * 4.7) / count, 0, 0.78);
        const shade = 0.48 + 0.56 * u + 0.15 * Math.cos(k * 7 + j);
        if (side < 0) {
          tri(base, edge, ridge, shade);
          tri(ridge, edge, tip, shade);
        } else {
          tri(base, ridge, edge, shade);
          tri(ridge, tip, edge, shade);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  return g;
}

// Embroidered chest panels sit on the moving collar, leaving the wardrobe intact.
export function mantle(group, i, cloth, gold) {
  const n = 32,
    rows = 6;
  const mesh = new T.PlaneGeometry(1, 1, n, rows);
  const pos = mesh.attributes.position;
  const colors = [],
    dye = new T.Color();
  for (let j = 0; j <= rows; j++) {
    const u = j / rows;
    for (let k = 0; k <= n; k++) {
      const theta = (k * Math.PI * 2) / n,
        mid = Math.cos(theta);
      const fold = 0.008 * Math.cos(theta * 10) * u;
      const r = 0.11 + u * 0.105 + fold;
      pos.setXYZ(
        j * (n + 1) + k,
        r * Math.sin(theta),
        -0.006 - u * (0.062 + 0.092 * Math.abs(mid) ** 4),
        (0.112 + 0.045 * u + fold) * mid,
      );
      dye.setHex(
        j === rows
          ? 0xffd594
          : j === rows - 1
            ? 0x45233f
            : i
              ? 0x17778b
              : 0x9f2445,
      );
      colors.push(dye.r, dye.g, dye.b);
    }
  }
  mesh.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  mesh.computeVertexNormals();
  const woven = cloth.clone();
  woven.vertexColors = true;
  woven.color.setHex(0xffffff);
  woven.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 threadUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nthreadUV=uv;",
      );
    shader.fragmentShader =
      "varying vec2 threadUV;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
  #include <color_fragment>
  vec2 fiber=threadUV*vec2(114.,16.);
  diffuseColor.rgb*=1.+.12*sin(fiber.x*6.28+sin(fiber.y*6.28))/(1.+fwidth(fiber.x)*3.);
  vec2 diamond=abs(vec2(fract(threadUV.x*24.)-.5,(threadUV.y-.35)*2.7));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.64,.22),.85*(1.-smoothstep(.035,.07,abs(diamond.x+diamond.y-.32))));
  `,
      );
  };
  group.add(new T.Mesh(mesh, woven));
  const pendant = new T.Mesh(new T.OctahedronGeometry(0.023), gold);
  pendant.position.set(0, -0.145, 0.165);
  pendant.scale.y = 1.5;
  group.add(pendant);
  return mesh;
}

// A single dynamic mesh for gliding and flapping seabirds. The wrist leads
// the wingtip through the upstroke. Body banking follows the curved flight.
export function gulls(scene, low) {
  const count = low ? 3 : 7;
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 2 * 5 * 9), 3);
  geo.setAttribute("position", pos);
  const mat = new T.MeshStandardMaterial({
    color: 0xb5acb1,
    side: T.DoubleSide,
    flatShading: true,
  });
  const flock = new T.Mesh(geo, mat);
  flock.frustumCulled = false;
  scene.add(flock);
  return (active, t) => {
    flock.visible = active;
    if (!active) return;
    let n = 0;
    for (let j = 0; j < count; j++) {
      const phase = t * 0.173 + j * 0.072,
        cycle = t * 6.4 + j * 1.68;
      const x = Math.sin(phase) * 14,
        z = Math.cos(phase) * 7 - 13 - j * 0.85,
        y = 9.4 + j * 0.36 + Math.sin(phase * 3);
      const heading = Math.atan2(14 * Math.cos(phase), -7 * Math.sin(phase));
      const c = Math.cos(heading),
        s = Math.sin(heading);
      const beat = T.MathUtils.smoothstep(
        Math.sin(t * 1.3 + j * 0.83),
        -0.34,
        0.51,
      );
      const wing = 0.095 + 0.21 * beat * Math.sin(cycle);
      const tip = 0.05 + 0.34 * beat * Math.sin(cycle - 0.74);
      const vertex = ([a, b, h]) =>
        pos.setXYZ(n++, x + a * c + b * s, y + h - a * 0.19, z - a * s + b * c);
      const face = (...pts) => pts.forEach(vertex);
      for (const side of [-1, 1]) {
        const nose = [0, 0.3, 0],
          root = [0.074 * side, 0.07, 0.05],
          tail = [0, -0.29, 0];
        const elbow = [side * 0.34, 0.13, wing],
          back = [side * 0.32, -0.065, wing - 0.036],
          end = [side * 0.69, -0.13, tip];
        face(nose, root, tail);
        face(root, elbow, back);
        face(root, back, tail);
        face(elbow, end, back);
        face([0, -0.12, 0.02], tail, [side * 0.12, -0.37, 0.055]);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
