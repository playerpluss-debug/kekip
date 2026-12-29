import * as T from "three";

// One indexed canvas per side. The seams and patch are woven into the mesh;
// only the free hem moves. Pin the upper corners to the timber frame.
function canvas(side, low) {
  const columns = low ? 10 : 20,
    rows = low ? 8 : 16;
  const cloth = new T.PlaneGeometry(1, 1, columns, rows);
  const pos = cloth.attributes.position;
  const colors = [],
    dye = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    const u = (i % (columns + 1)) / columns,
      v = Math.floor(i / (columns + 1)) / rows;
    const patch = u > 0.32 && u < 0.61 && v > 0.28 && v < 0.68;
    const hem = v > 0.9 || u < 0.06 || u > 0.94;
    dye.setHex(
      hem ? 0xe4ad68 : patch ? 0x9d5042 : side < 0 ? 0x166e78 : 0x963d29,
    );
    dye.multiplyScalar(0.85 + 0.15 * Math.cos(8 * Math.PI * u));
    colors.push(dye.r, dye.g, dye.b);
    pos.setXYZ(
      i,
      side * (3.15 + 2.72 * u),
      3.95 - v * (1.32 + 0.21 * Math.sin(3.14 * u) + 0.05 * Math.sin(31 * u)),
      8.82,
    );
  }
  cloth.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.96,
  });
  const mesh = new T.Mesh(cloth, material);
  mesh.castShadow = !low;
  mesh.receiveShadow = true;
  return {
    mesh,
    update(t) {
      for (let i = 0; i < pos.count; i++) {
        const u = (i % (columns + 1)) / columns,
          v = Math.floor(i / (columns + 1)) / rows;
        pos.setZ(
          i,
          8.82 +
            v *
              (0.29 * Math.sin(t * 1.6 + side * u * 4) +
                0.074 * Math.sin(24 * u + v * 2 + t * 2.2)),
        );
      }
      pos.needsUpdate = true;
      cloth.computeVertexNormals();
    },
  };
}
export function rigging(scene, low) {
  const group = new T.Group(),
    cloths = [canvas(-1, low), canvas(1, low)];
  scene.add(group);
  for (const { mesh } of cloths) group.add(mesh);
  // Twisted strands around a sagging cable, with staggered frayed ends.
  const strands = [];
  for (const side of [-1, 1])
    for (let strand = 0; strand < 3; strand++) {
      const points = [];
      for (let j = 0; j <= 48; j++) {
        const v = j / 48,
          angle = v * 39 + (strand * 2 * Math.PI) / 3;
        const end = Math.max(0, (v - 0.92) / 0.08);
        points.push(
          new T.Vector3(
            side * (2.97 - v * (2.5 + 0.09 * strand)),
            3.91 - 0.68 * v * v + 0.04 * Math.sin(angle) - end * strand * 0.08,
            8.98 + 0.04 * Math.cos(angle) + end * (strand - 1) * 0.12,
          ),
        );
      }
      strands.push(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points),
          low ? 32 : 80,
          0.044,
          low ? 4 : 6,
          false,
        ),
      );
    }
  const ropeMaterial = new T.MeshStandardMaterial({
    color: 0xc58347,
    roughness: 0.93,
  });
  for (const geometry of strands) group.add(new T.Mesh(geometry, ropeMaterial));
  let lastTime;
  return (a, t, concealed = false) => {
    group.visible = !concealed && a.chapter === 12 && !a.skiff;
    if (group.visible && lastTime !== t) {
      lastTime = t;
      for (const cloth of cloths) cloth.update(t);
    }
  };
}
