import * as T from "three";

// Sections are sampled along the actual limb, including its lateral offset.
// A separate seam column keeps the embroidery continuous across the back.
export function atelier(root, seat, low) {
  const gold = seat ? 0xbdeaf4 : 0xffc269,
    ink = seat ? 0x122f50 : 0x451831,
    dye = seat ? 0x107989 : 0xb12643,
    leather = seat ? 0x253247 : 0x452334;
  const panels = [],
    bones = [],
    parts = [],
    cloth = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.61,
      side: T.DoubleSide,
    });
  const n = low ? 12 : 28;
  function cut(name, end, rows, kind) {
    const bone = root.getObjectByName(name),
      target = root.getObjectByName(end);
    if (!bone || !target) return;
    const geo = new T.PlaneGeometry(1, 1, n, rows.length - 1),
      p = geo.attributes.position,
      c = new T.Color(),
      colors = [];
    const v = target.position;
    for (const [j, [u, r, tint, depth = 1, front = 0]] of rows.entries()) {
      for (let k = 0; k <= n; k++) {
        const angle = (k / n) * 2 * Math.PI,
          x = Math.sin(angle),
          z = Math.cos(angle);
        const ridge =
          kind === "sleeve"
            ? 0.004 * Math.cos(8 * angle + u * 2)
            : 0.002 * Math.cos(angle * 4);
        const seam =
          kind === "boot" &&
          j > 2 &&
          j < rows.length - 2 &&
          z > 0.7 &&
          Math.abs(x) < 0.32;
        const R = r + ridge;
        p.setXYZ(
          j * (n + 1) + k,
          v.x * u + x * R,
          v.y * u +
            (kind === "sleeve"
              ? 0.009 * Math.cos(4 * angle) * Math.sin(u * Math.PI)
              : 0),
          (kind === "shoe" ? 0 : v.z * u) + z * R * depth + front,
        );
        c.setHex(seam ? leather : tint).multiplyScalar(0.93 + ridge * 24);
        colors.push(c.r, c.g, c.b);
      }
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    panels.push(geo);
    bones.push(bone);
  }
  for (const s of ["L", "R"]) {
    const leg = "knee_" + s,
      foot = "ankle_" + s;
    cut(
      "shoulder_" + s,
      "elbow_" + s,
      [
        [-0.26, 0.023, ink],
        [-0.15, 0.065, dye],
        [0.06, 0.083, dye],
        [0.17, 0.086, gold],
        [0.21, 0.086, gold],
        [0.24, 0.083, ink],
        [0.42, seat ? 0.075 : 0.088, dye],
        [0.64, 0.077, dye],
        [0.73, 0.069, ink],
        [0.78, 0.07, gold],
        [0.82, 0.069, gold],
        [0.86, 0.06, ink],
        [1.04, 0.052, ink],
      ],
      "sleeve",
    );
    cut(
      leg,
      foot,
      [
        [0.09, 0.055, ink],
        [0.1, 0.078, gold],
        [0.14, 0.078, gold],
        [0.17, 0.076, dye],
        [0.29, 0.074, dye],
        [0.31, 0.068, leather],
        [0.45, 0.066, leather],
        [0.66, 0.06, ink],
        [0.76, 0.062, leather],
        [0.8, 0.064, gold],
        [0.84, 0.064, gold],
        [0.88, 0.06, leather],
        [1.1, 0.06, leather],
      ],
      "boot",
    );
    cut(
      foot,
      (seat ? "toe_" : "foot_") + s,
      [
        [-0.2, 0.054, leather, 1.1],
        [0.16, 0.062, leather, 1.23],
        [0.45, 0.066, leather, 1.59, 0.029],
        [0.79, 0.073, leather, 1.76, 0.036],
        [0.86, 0.074, gold, 1.78, 0.036],
        [0.94, 0.074, ink, 1.79, 0.036],
        [1.12, 0.073, ink, 1.78, 0.036],
      ],
      "shoe",
    );
  }
  // Joint-local source coordinates already include the bind offsets.
  // Pack the six rigid panels into one draw with identity inverse binds.
  let skeleton;
  if (panels.length) {
    const combined = new T.BufferGeometry(),
      ids = [],
      weights = [],
      indices = [];
    for (const key of ["position", "normal", "color"]) {
      const values = [];
      for (const panel of panels) values.push(...panel.attributes[key].array);
      combined.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    }
    let offset = 0;
    panels.forEach((panel, index) => {
      for (const idx of panel.index.array) indices.push(idx + offset);
      for (let k = 0; k < panel.attributes.position.count; k++) {
        ids.push(index, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
      offset += panel.attributes.position.count;
      panel.dispose();
    });
    combined.setIndex(indices);
    combined.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
    combined.setAttribute(
      "skinWeight",
      new T.Float32BufferAttribute(weights, 4),
    );
    skeleton = new T.Skeleton(
      bones,
      bones.map(() => new T.Matrix4()),
    );
    const suit = new T.SkinnedMesh(combined, cloth);
    suit.name = "Kıyı • sefer kıyafeti";
    suit.bind(skeleton, new T.Matrix4());
    suit.frustumCulled = false;
    suit.visible = false;
    suit.castShadow = !low;
    root.add(suit);
    parts.push(suit);
  }
  let last = -1,
    lift = 0,
    velocity = 0,
    previous = 0;
  return {
    update(a, p) {
      const speed = Math.min(1, Math.hypot(p.vx || 0, p.vz || 0) / 5),
        fall = Math.max(-1, Math.min(1, (p.vy || 0) / 7));
      const dt = a.age - last;
      if (last < 0 || dt < 0 || dt > 12) {
        lift = velocity = 0;
        previous = fall;
      } else if (dt) {
        velocity += 0.29 * (previous - fall);
        for (let j = 0; j < dt; j++) {
          velocity +=
            (speed * 0.48 + fall * 0.22 - lift) * 0.09 -
            velocity * (seat ? 0.29 : 0.23);
          lift += velocity;
        }
        previous = fall;
      }
      last = a.age;
      for (const m of parts) m.visible = true;
      const power = Math.min(1, Math.abs(lift) * 0.35 + (p.power ? 0.65 : 0));
      cloth.emissive
        .setHex(a.fire === seat ? 0xea400c : 0x157ba3)
        .multiplyScalar(0.17 * power);
      cloth.roughness = a.fire === seat ? 0.65 : 0.57 - 0.29 * power;
      return Math.max(-0.6, Math.min(1, lift));
    },
    hide() {
      last = -1;
      for (const m of parts) m.visible = false;
    },
    dispose() {
      for (const m of parts) {
        m.removeFromParent();
        m.geometry.dispose();
      }
      skeleton?.dispose();
      cloth.dispose();
    },
  };
}
