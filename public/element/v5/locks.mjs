import * as T from "three";

// Tapered elliptical locks. Only fit the two known cuts, to keep wardrobe
// replacements free of stray locks. Vertices live in the head joint frame.
export function locks(root, seat, low) {
  const head = root.getObjectByName("head");
  const base = root.getObjectByName(
    seat ? "Alpha_Textured_Hair_Cards" : "Gece_Cift_Topuz_Dogal",
  );
  if (!head || !base?.visible) return null;
  const g = new T.BufferGeometry(),
    rgb = [],
    indices = [],
    vertices = [],
    anchors = [],
    c = new T.Color();
  const rows = low ? 8 : 15,
    cols = low ? 4 : 7;
  const tint = seat
    ? [0x30212a, 0x52302b, 0x402a28]
    : [0x675077, 0x98738c, 0x554365];
  for (const side of [-1, 1])
    for (let j = 0; j < (seat ? 6 : 9); j++) {
      const a = j * 0.19;
      const path = new T.CatmullRomCurve3([
        new T.Vector3(side * 0.069, 0.424, 0.076),
        new T.Vector3(
          side * (0.177 + 0.021 * Math.sin(a)),
          0.356,
          0.169 - a * 0.124,
        ),
        new T.Vector3(
          side * (0.209 + 0.042 * Math.sin(a)),
          0.243,
          0.133 - a * 0.19,
        ),
        new T.Vector3(
          side * (0.209 + 0.051 * Math.sin(a * 2)),
          (seat ? 0.19 : 0.106) - 0.048 * Math.cos(j * 1.94),
          0.108 - a * 0.193,
        ),
        new T.Vector3(
          side * (0.188 + 0.06 * Math.sin(a * 2)),
          (seat ? 0.16 : 0.005) - 0.039 * Math.cos(j * 1.81),
          0.12 - a * 0.21,
        ),
      ]);
      const start = vertices.length / 3;
      for (let l = 0; l <= rows; l++) {
        const u = l / rows,
          v = path.getPoint(u),
          t = path.getTangent(u),
          axis = new T.Vector3(side, 0, 0.6 - a).normalize();
        const b = t.clone().cross(axis).normalize(),
          n = b.clone().cross(t).normalize();
        const r =
          (0.021 + 0.008 * Math.sin(j * 7)) *
          (0.06 + Math.sin(Math.PI * Math.pow(u, 0.78)) ** 0.72);
        for (let k = 0; k < cols; k++) {
          const theta = (k * Math.PI * 2) / cols,
            point = v
              .clone()
              .addScaledVector(n, r * 0.51 * Math.cos(theta))
              .addScaledVector(b, r * Math.sin(theta));
          vertices.push(...point);
          anchors.push(u * u, j);
          c.setHex(tint[j % 3]).multiplyScalar(
            0.84 + 0.22 * Math.cos(theta * 3 + j) + 0.25 * u,
          );
          rgb.push(...c);
          if (l < rows) {
            const q = start + l * cols + k,
              w = start + l * cols + ((k + 1) % cols);
            indices.push(q, q + cols, w, w, q + cols, w + cols);
          }
        }
      }
    }
  const pos = new T.Float32BufferAttribute(vertices, 3);
  g.setAttribute("position", pos);
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.48,
  });
  const mesh = new T.Mesh(g, material);
  head.add(mesh);
  let dye;
  mesh.visible = false;
  return {
    match(source, uniform) {
      if (source === base) dye = uniform;
    },
    update(t, sway, lift) {
      mesh.visible = base.visible && !dye?.value;
      if (!mesh.visible) return;
      for (let k = 0; k < pos.count; k++) {
        const w = anchors[2 * k],
          phase = anchors[2 * k + 1] * 0.73 + t * 0.12 - w * 1.7;
        pos.setXYZ(
          k,
          vertices[k * 3] + w * (0.012 * sway + 0.005 * Math.sin(phase)),
          vertices[k * 3 + 1] + w * 0.018 * lift,
          vertices[k * 3 + 2] - w * (0.028 * lift + 0.005 * Math.cos(phase)),
        );
      }
      pos.needsUpdate = true;
    },
    hide() {
      mesh.visible = false;
    },
    dispose() {
      mesh.removeFromParent();
      g.dispose();
      material.dispose();
    },
  };
}
