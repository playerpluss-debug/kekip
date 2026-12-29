import * as T from "three";
// Shore plants are outside the walkable planks. Each blade bends around its root.
export function quayside(scene, low) {
  const vertices = [],
    colors = [],
    bend = [],
    tone = new T.Color();
  const n = low ? 8 : 17;
  function add(p, h, l) {
    vertices.push(...p);
    bend.push(h);
    colors.push(tone.r * l, tone.g * l, tone.b * l);
  }
  for (const side of [-1, 1])
    for (let k = 0; k < 26; k++) {
      const z = k < 13 ? 4.85 + k * 0.98 : -14.95 + (k - 13) * 0.98;
      const x = side * ((k < 13 ? 7 : 7.5) + 0.09 + 0.14 * Math.sin(k * 14));
      if (side < 0 && z > 8 && z < 14) continue;
      for (let j = 0; j < n; j++) {
        const a = j * 2.4 + k,
          dx = Math.cos(a),
          dz = Math.sin(a);
        const len = 0.44 + 0.69 * (0.5 + 0.5 * Math.sin(k * 5 + j * 43));
        const y = -0.45 + 0.04 * Math.cos(a),
          reach = 0.31 + 0.22 * Math.sin(a * 6);
        tone.setHex([0x347559, 0x81a14a, 0x40735c, 0xbd8f43][j % 4]);
        const point = (u, w) => [
          x + dx * (0.12 + reach * u * u) - dz * w,
          y + len * (u - 0.29 * u ** 3),
          z + dz * (0.12 + reach * u * u) + dx * w,
        ];
        for (let q = 0; q < 3; q++) {
          const l = q / 3,
            h = (q + 1) / 3;
          const left = point(l, -0.054 * (1 - l * l)),
            right = point(l, 0.054 * (1 - l * l));
          const end = point(h, -0.054 * (1 - h * h)),
            other = point(h, 0.054 * (1 - h * h));
          add(left, l, 0.36 + l);
          add(right, l, 0.55 + l);
          add(end, h, 0.36 + h);
          if (q < 2) {
            add(right, l, 0.55 + l);
            add(other, h, 0.55 + h);
            add(end, h, 0.36 + h);
          }
        }
      }
    }
  const g = new T.BufferGeometry(),
    clock = { value: 0 };
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("bend", new T.Float32BufferAttribute(bend, 1));
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.9,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader =
      "attribute float bend;uniform float clock;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 transformed.x+=bend*bend*(.089*sin(clock*1.73+position.z*.68)+.026*cos(clock*3.8+position.z*5.));
 `,
      );
  };
  const reeds = new T.Mesh(g, m);
  reeds.receiveShadow = true;
  scene.add(reeds);
  let shafts;
  if (!low) {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { clock },
      vertexShader: `
    varying vec2 st;varying vec3 local;uniform float clock;
    void main(){
      st=uv;vec4 world=instanceMatrix*vec4(position,1.);
      world.x+=.08*sin(clock*2.4+world.z)*uv.y;
      local=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
      fragmentShader: `
    varying vec2 st;varying vec3 local;uniform float clock;
    void main(){
      float grain=.86+.14*sin(local.x*12.+local.z*6.+clock);
      float a=pow(st.y,2.)*smoothstep(0.,.12,st.y)*grain;
      gl_FragColor=vec4(vec3(1.,.44,.16),a*.058);
    }`,
    });
    shafts = new T.InstancedMesh(
      new T.CylinderGeometry(0.105, 1.19, 1, 18, 1, true),
      mat,
      16,
    );
    const tmp = new T.Object3D();
    let idx = 0;
    for (const side of [-1, 1])
      for (let j = 1; j < 16; j += 2) {
        const h = 4.02 - 0.93 * Math.sin(((j % 8) * Math.PI) / 8);
        tmp.position.set(6.48 * side, h * 0.5, 4.5 + 0.8 * j);
        tmp.scale.y = h;
        tmp.updateMatrix();
        shafts.setMatrixAt(idx++, tmp.matrix);
      }
    scene.add(shafts);
  }
  return (active, t) => {
    reeds.visible = active;
    if (shafts) shafts.visible = active;
    clock.value = t;
  };
}

// Slatted fish crates, floats and a folded landing net.
export function gear({ put, rod }, low) {
  for (const side of [-1, 1]) {
    const x = 6.13 * side,
      z = 6.52;
    for (let j = 0; j < 3; j++) {
      const y = 0.13 + j * 0.21;
      for (const sign of [-1, 1]) {
        put("board", 0x976142, x, y, z + sign * 0.43, 1.31, 0.18, 0.06);
        put("board", 0x734631, x + sign * 0.62, y, z, 0.06, 0.18, 0.84);
      }
    }
    for (const dx of [-0.54, 0.54])
      for (const dz of [-0.39, 0.39])
        put("board", 0x422a29, x + dx, 0.34, z + dz, 0.1, 0.68, 0.1);
    for (let j = 0; j < 6; j++)
      put(
        "ball",
        j % 2 ? 0xba4824 : 0xffdfa1,
        x - 0.45 + (j % 3) * 0.44,
        0.47,
        z + (j < 3 ? 0.17 : -0.17),
        0.39,
        0.43,
        0.36,
      );
    if (low) continue;
    for (let j = 0; j <= 8; j++) {
      const u = j / 8;
      rod(
        [x - 0.69 + u * 1.38, 0.71, z - 0.43],
        [x - 0.69 + u * 1.38, 0.71, z + 0.45],
        0.017,
        0xb49868,
      );
      rod(
        [x - 0.69, 0.71, z - 0.43 + u * 0.88],
        [x + 0.69, 0.71, z - 0.43 + u * 0.88],
        0.018,
        0xc2aa79,
      );
      rod(
        [x - 0.69 + u * 1.38, 0.71, z + 0.45],
        [x - 0.67 + u * 1.33, 0.23 + 0.1 * Math.sin(j), z + 0.59],
        0.017,
        0xb49868,
      );
    }
  }
}
