// Bake small sculptures once. One vertex-coloured draw per moving assembly.
// Dimensions are diameters, except for tubes whose width is the radius.
export function sculpt(T, build) {
  const vertices = [],
    colors = [],
    tint = new T.Color();
  function add(g, c, x, y, z, w, h = w, d = w, rz = 0, rx = 0, ry = 0) {
    g.scale(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
    tint.set(c);
    const p = g.attributes.position;
    for (let n = 0; n < (g.index?.count ?? p.count); n++) {
      const i = g.index ? g.index.getX(n) : n;
      vertices.push(p.getX(i), p.getY(i), p.getZ(i));
      colors.push(tint.r, tint.g, tint.b);
    }
    g.dispose();
  }
  build({
    box: (...a) => add(new T.BoxGeometry(), ...a),
    egg: (...a) => add(new T.IcosahedronGeometry(0.5, 1), ...a),
    gem: (...a) => add(new T.OctahedronGeometry(0.5), ...a),
    cone: (...a) => add(new T.ConeGeometry(0.5, 1, 10), ...a),
    drum: (...a) => add(new T.CylinderGeometry(0.5, 0.5, 1, 16), ...a),
    hoop: (...a) => add(new T.TorusGeometry(0.45, 0.05, 6, 24), ...a),
    cord: (c, r, ...points) =>
      add(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
          Math.max(10, points.length * 3),
          r,
          6,
        ),
        c,
        0,
        0,
        0,
        1,
      ),
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
const gold = 0xffb938,
  milk = 0xfff1cf,
  violet = 0x7544b6,
  night = 0x302041,
  red = 0xe44052,
  aqua = 0x41ebe2,
  blue = 0x408ce6;
const sides = [-1, 1];
export function artifact(T, id) {
  return sculpt(T, ({ box, egg, gem, cone, drum, hoop, cord }) => {
    const band = (c, y, w, h = 0.065) => drum(c, 0, y, 0, w, h, w);
    switch (id) {
      case 0:
      case 7:
        for (const s of id === 0 ? sides : [0]) {
          const x = s * 0.25,
            y = s * 0.1;
          box(s < 0 ? milk : violet, x, y, 0, 0.46);
          for (const k of sides) {
            egg(gold, x + 0.106 * k, y + 0.106 * k, 0.23, 0.085);
            egg(night, x + 0.106 * k, y + 0.23, 0.106 * k, 0.09);
            egg(gold, x + 0.23, y + 0.1 * k, -0.1 * k, 0.08);
          }
          egg(s < 0 ? night : milk, x, y, 0.23, 0.09);
        }
        if (id === 7) {
          hoop(gold, 0, 0, 0, 1, 0.78, 1, 0.58, 0.62);
          gem(aqua, 0.36, 0.24, 0.12, 0.2);
        }
        break;
      case 1:
        band(milk, 0, 0.43, 0.68);
        cone(red, 0, 0.48, 0, 0.45, 0.36, 0.45);
        band(night, -0.32, 0.49);
        cone(gold, 0, -0.52, 0, 0.26, 0.36, 0.26, Math.PI);
        hoop(gold, 0, 0.07, 0.216, 0.29);
        egg(blue, 0, 0.07, 0.21, 0.226, 0.226, 0.11);
        for (const s of sides) box(red, s * 0.26, -0.23, 0, 0.15, 0.38, 0.12, s * 0.42);
        break;
      case 2:
        for (let i = -1; i <= 1; i++)
          gem(i ? blue : aqua, i * 0.24, -Math.abs(i) * 0.12, 0, 0.39, i ? 0.78 : 1.1, 0.42, -i * 0.42);
        band(milk, -0.35, 0.59);
        break;
      case 3:
        for (const s of sides) {
          box(s < 0 ? gold : aqua, 0, s * 0.16, 0, 0.66, 0.13, 0.13);
          cone(s < 0 ? gold : aqua, s * 0.34, s * 0.16, 0, 0.38, 0.32, 0.38, -s * 1.57);
        }
        hoop(violet, 0, 0, -0.14, 0.94);
        break;
      case 4:
        for (const [c, w, z] of [
          [gold, 0.94, 0],
          [blue, 0.79, 0.07],
        ]) {
          drum(c, 0, 0.07, z, w, 0.14, w, 0, Math.PI / 2);
          gem(c, 0, -0.18, z, w, 0.88, 0.152);
        }
        gem(milk, 0, 0.03, 0.21, 0.33, 0.57, 0.22);
        break;
      case 5:
        egg(violet, 0, -0.1, 0, 0.86, 0.76, 0.63);
        cone(night, 0, 0.34, 0, 0.5, 0.39, 0.48, Math.PI);
        band(gold, 0.22, 0.45);
        drum(gold, 0, -0.1, 0.31, 0.36, 0.07, 0.36, 0, 1.57);
        box(night, 0, -0.1, 0.36, 0.07, 0.25, 0.04);
        break;
      case 6:
      case 10:
        if (id === 10) {
          band(night, -0.15, 0.1, 0.89);
          for (const s of sides) box(red, s * 0.1, -0.46, 0, 0.12, 0.31, 0.075, -s * 0.54);
        } else hoop(violet, 0, 0, 0, 0.87);
        for (let i = 0; i < 4; i++)
          gem(gold, 0, id === 10 ? 0.28 : 0, 0.03, 0.21, i % 2 ? 0.57 : 0.85, 0.18, i * 0.7854);
        gem(aqua, 0, id === 10 ? 0.28 : 0, 0.14, 0.28);
        break;
      case 8:
      case 11:
        band(night, -0.17, 0.93, 0.24);
        band(gold, -0.05, 0.96);
        band(red, -0.25, 0.97);
        egg(id === 11 ? red : violet, 0, 0.01, 0, 0.5, 0.39, 0.5);
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          cone(
            id === 11 ? gold : milk,
            0.38 * Math.sin(a),
            0.08,
            0.38 * Math.cos(a),
            0.17,
            id === 11 ? 0.24 : 0.43,
            0.17,
            0,
            id === 11 ? 0.65 : -0.42,
            a,
          );
        }
        if (id === 11) hoop(milk, 0, 0.24, 0, 0.33);
        break;
      case 9:
        box(violet, 0, -0.05, 0, 0.74, 0.63, 0.74);
        box(red, 0, 0.26, 0, 0.8, 0.14, 0.8);
        box(gold, 0, 0, 0, 0.15, 0.74, 0.82);
        box(gold, 0, 0, 0, 0.82, 0.74, 0.15);
        for (const s of sides) hoop(gold, s * 0.14, 0.43, 0, 0.33, 0.2, 0.37, s * 0.55);
        break;
      case 12:
        egg(aqua, 0, -0.12, 0, 0.72, 0.76, 0.63);
        band(blue, 0.2, 0.29, 0.37);
        band(gold, 0.34, 0.39, 0.1);
        band(0xb65b41, 0.45, 0.25, 0.13);
        box(milk, 0, -0.12, 0.32, 0.39, 0.1, 0.04);
        box(milk, 0, -0.12, 0.32, 0.1, 0.39, 0.04);
        break;
      case 13:
        band(gold, -0.2, 0.13, 0.77);
        box(night, 0, 0.23, 0, 0.62, 0.38, 0.38);
        for (const s of sides) gem(s < 0 ? blue : violet, s * 0.34, 0.23, 0, 0.42, 0.62, 0.52, s * 0.31);
        gem(milk, 0, 0.23, 0.22, 0.23);
        break;
      case 14:
        for (let i = -1; i <= 1; i++) egg(i ? blue : violet, i * 0.25, i ? 0.16 : 0.26, 0, 0.53, 0.5, 0.52);
        for (const s of sides) gem(gold, s * 0.06, -0.12 + s * 0.158, 0.21, 0.25, 0.58, 0.18, -0.58);
        break;
      case 15:
        for (const s of sides) {
          band(gold, s * 0.43, 0.7, 0.1);
          cone(aqua, 0, s * 0.19, 0, 0.51, 0.38, 0.51, s > 0 ? Math.PI : 0);
          box(violet, s * 0.29, 0, 0, 0.055, 0.83, 0.055);
        }
        band(milk, 0, 0.11);
        break;
      case 16:
        box(red, 0, 0.19, -0.09, 0.45, 0.54, 0.46);
        egg(red, 0, 0.04, 0.17, 0.47, 0.32, 0.59);
        box(night, 0, -0.11, 0.06, 0.49, 0.11, 0.79);
        box(gold, 0, 0.42, -0.09, 0.52, 0.13, 0.54);
        cord(
          gold,
          0.036,
          ...Array.from({ length: 28 }, (_, i) => [
            0.18 * Math.cos(i * 0.73),
            -0.15 - i * 0.013,
            0.18 * Math.sin(i * 0.73),
          ]),
        );
        band(night, -0.5, 0.52);
        break;
      case 17:
        for (let i = -2; i <= 2; i++)
          egg(
            i % 2 ? blue : violet,
            i * 0.146,
            -0.05,
            -i * i * 0.028,
            0.27,
            0.98 - Math.abs(i) * 0.09,
            0.23,
            i * 0.22,
          );
        for (const s of sides) egg(milk, s * 0.18, 0.31, 0.1, 0.53, 0.26, 0.42, -s * 0.22);
        gem(aqua, 0, 0.25, 0.32, 0.24, 0.4, 0.17);
        break;
      default:
        throw RangeError('Unknown KEKIPOLY item');
    }
  });
}

export function workshop(T, root, nodes, still) {
  const library = new Map(),
    paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.14 });
  function model(id) {
    if (!library.has(id)) library.set(id, artifact(T, id));
    return library.get(id);
  }
  const prop = new T.Mesh(model(9), paint),
    start = new T.Vector3(),
    end = start.clone(),
    up = new T.Vector3(0, 1, 0),
    axis = start.clone();
  root.add(prop);
  prop.visible = false;
  let last = null;
  const origin = new T.Vector3();
  function cast(cue, u, pawn, network, state) {
    prop.visible = !!pawn;
    if (!pawn) return;
    const id = cue.id,
      actor = network.getActor?.(cue.slot);
    const joint = actor?.root.getObjectByName(id === 16 ? 'ankle_R' : 'wrist_R');
    if (joint) {
      joint.getWorldPosition(start);
      root.worldToLocal(start);
    } else {
      start.copy(pawn.position);
      start.y += 1.25;
    }
    const trap =
      [8, 11].includes(id) && state.economy.traps?.findLast((t) => t.slot === cue.slot && t.kind === id);
    const dest = trap && nodes[trap.node - 1],
      target = cue.target != null && network.getPawn(cue.target);
    const flying = dest || (target && [2, 10, 13, 16].includes(id));
    const release = id === 16 ? 0.32 : 0.26,
      progress = Math.min(1, Math.max(0, (u - release) / (0.62 - release)));
    // Freeze the wrist at release. Arm recovery must not bend the trajectory.
    if (flying || id === 1) {
      if (last !== cue || u <= release) origin.copy(start);
      else start.copy(origin);
      last = cue;
    }
    prop.geometry = model(id);
    prop.rotation.set(0, 0, 0);
    prop.position.copy(start);
    let size = 0.53;
    if (flying) {
      if (dest) end.set(dest.x + 0.77, dest.y + 0.28, dest.z);
      else {
        end.copy(target.position);
        end.y += 1;
      }
      const height = id === 16 ? 0.54 : 1.65;
      prop.position.lerp(end, progress);
      prop.position.y += height * Math.sin(Math.PI * progress);
      axis.subVectors(end, start);
      if (id === 10 || id === 2) {
        axis.y += height * Math.PI * Math.cos(Math.PI * progress);
        prop.quaternion.setFromUnitVectors(up, axis.normalize());
      } else if (id === 13) prop.rotation.x = progress * Math.PI * 2;
      else prop.rotation.y = Math.atan2(axis.x, axis.z);
      size = (size + 0.41 * Math.sin(Math.PI * progress)) * Math.min(1, (0.64 - u) * 18);
    } else if (id === 1) {
      const v = Math.max(0, (u - 0.3) / 0.7);
      prop.position.y += v * v * 5;
      prop.rotation.z = -0.15;
      size += v * 0.66;
    } else if (id === 12) {
      // Tip the spout toward the face regardless of the pawn's heading.
      const angle = 1.92 * Math.sin(Math.PI * u) ** 2;
      axis.subVectors(pawn.position, start);
      axis.y = 0;
      axis.normalize().multiplyScalar(Math.sin(angle));
      axis.y = Math.cos(angle);
      prop.quaternion.setFromUnitVectors(up, axis);
      prop.position.addScaledVector(axis, -0.095 * Math.sin(Math.PI * u));
      size = 0.44;
    } else {
      const f = Math.min(1, Math.max(0, (u - 0.25) / 0.32));
      end.copy(pawn.position);
      end.y += 2.65;
      prop.position.lerp(end, f);
      prop.rotation.y = f * Math.PI * 2;
      size += 0.33 * f;
    }
    prop.visible = size > 0;
    prop.scale.setScalar(Math.max(0.001, size * Math.min(1, u * 12, (1 - u) * 6)));
  }
  // Use the board GL context only on selection, never start another render loop.
  let target, studio, lens, sample;
  const photos = new Map();
  function display(renderer) {
    if (!renderer) return;
    const panel = document.querySelector('#crown-shop:not([hidden]) .kp-shop-feature-art[data-model]');
    if (!panel || panel.querySelector('canvas')) return;
    const id = Number(panel.dataset.model);
    if (!Number.isInteger(id) || id < 0 || id > 17) return;
    const crest = document.querySelector('#crown-shop .kp-merchant-crest');
    if (crest && !crest.querySelector('canvas')) picture(renderer, crest, -1);
    picture(renderer, panel, id);
  }
  function picture(renderer, panel, id) {
    const n = 160;
    if (!target) {
      target = new T.WebGLRenderTarget(n, n, { colorSpace: T.SRGBColorSpace });
      lens = new T.OrthographicCamera(-0.81, 0.81, 0.81, -0.81, 0.01, 12);
      lens.position.set(2, 1.65, 4);
      lens.lookAt(0, 0, 0);
      studio = new T.Scene();
      sample = new T.Mesh(body, paint);
      const key = new T.DirectionalLight(0xffeed9, 2.2);
      key.position.set(-3, 5, 4);
      studio.add(sample, key, new T.HemisphereLight(0xffffff, 0xcdaaff, 1.85));
    }
    if (!photos.has(id)) {
      const bytes = new Uint8Array(n * n * 4),
        prev = renderer.getRenderTarget(),
        bg = renderer.getClearColor(new T.Color()),
        alpha = renderer.getClearAlpha();
      sample.geometry = id === -1 ? body : model(id);
      sample.scale.setScalar(id === -1 ? 1.62 : 1);
      sample.rotation.y = id === -1 ? 0.35 : 0;
      sample.position.y = id === -1 ? -0.8 : 0;
      try {
        renderer.setClearColor(0, 0);
        renderer.setRenderTarget(target);
        renderer.render(studio, lens);
        renderer.readRenderTargetPixels(target, 0, 0, n, n, bytes);
      } finally {
        renderer.setRenderTarget(prev);
        renderer.setClearColor(bg, alpha);
      }
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = n;
      canvas.style.cssText =
        'width:100%;height:100%;position:absolute;inset:0;transform:scaleY(-1);filter:drop-shadow(0 4px 4px #22113277)';
      canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(bytes.buffer), n, n), 0, 0);
      photos.set(id, canvas);
    }
    panel.querySelector('svg')?.setAttribute('style', 'display:none');
    if (id === -1) {
      panel.setAttribute('role', 'img');
      panel.setAttribute('aria-label', 'Baykuş tüccar');
    }
    panel.append(photos.get(id));
  }
  const body = sculpt(T, ({ egg, gem, cone, drum }) => {
    egg(violet, 0, 0.23, 0, 0.59, 0.57, 0.46);
    egg(milk, 0, 0.21, 0.096, 0.43, 0.46, 0.34);
    for (const s of sides) {
      egg(gold, s * 0.129, 0.04, 0.093, 0.18, 0.11, 0.19);
      cone(violet, s * 0.23, 0.66, 0, 0.21, 0.27, 0.18, -s * 0.42);
    }
    egg(night, 0, 0.51, 0, 0.7, 0.51, 0.49);
    for (const s of sides) {
      egg(milk, s * 0.155, 0.51, 0.171, 0.31, 0.32, 0.18);
      egg(gold, s * 0.155, 0.51, 0.23, 0.24, 0.25, 0.116);
      egg(night, s * 0.144, 0.51, 0.269, 0.141, 0.177, 0.066);
      egg(0xffffff, s * 0.144 - 0.023, 0.55, 0.303, 0.047);
    }
    gem(gold, 0, 0.414, 0.262, 0.13, 0.17, 0.16);
    drum(gold, 0, 0.722, 0, 0.57, 0.038, 0.49);
    cone(violet, 0, 0.815, 0, 0.47, 0.24, 0.43);
    gem(aqua, 0, 0.736, 0.238, 0.126, 0.19, 0.083);
  });
  const wing = sculpt(T, ({ egg }) => {
    for (let j = 0; j < 3; j++)
      egg(j === 1 ? violet : night, 0, -0.12 - j * 0.026, j * 0.062, 0.133, 0.3, 0.128);
  });
  const owls = [];
  function stall(n, a) {
    const bird = new T.Mesh(body, paint),
      flap = new T.Mesh(wing, paint);
    bird.position.set(
      n.x + 1.08 * Math.cos(a) - 1.04 * Math.sin(a),
      n.y + 0.54,
      n.z - 1.08 * Math.sin(a) - 1.04 * Math.cos(a),
    );
    bird.scale.setScalar(0.87);
    const left = new T.Mesh(wing, paint);
    left.position.set(-0.29, 0.35, 0.02);
    left.rotation.z = -0.24;
    bird.add(flap, left);
    flap.position.set(0.29, 0.35, 0.02);
    root.add(bird);
    owls.push({ bird, flap, n, a });
  }
  function frame(t, state, renderer) {
    display(renderer);
    for (const { bird, flap, n, a } of owls) {
      const here = state.economy.arrival?.node === n.id && state.phase === 'property-action';
      const sale = here && state.economy.event?.endsWith(' alındı');
      const v = still ? 0 : t * 0.003 + n.id;
      bird.rotation.y = a - (here ? 0.77 : 0.25) + 0.13 * Math.sin(v);
      bird.rotation.x = still ? 0 : here ? 0.17 * Math.sin(v * 2) : 0.045 * Math.sin(v);
      bird.position.y =
        n.y + 0.54 + (still ? 0 : sale ? 0.1 * Math.abs(Math.sin(v * 3)) : 0.018 * (1 + Math.cos(v)));
      flap.rotation.z = here ? 1.72 + 0.53 * Math.sin(v * 3) : 0.28 + 0.13 * Math.cos(v);
    }
  }
  return {
    cast,
    frame,
    model,
    paint,
    stall,
    dispose() {
      body.dispose();
      wing.dispose();
      target?.dispose();
      photos.clear();
      for (const g of library.values()) g.dispose();
    },
  };
}
