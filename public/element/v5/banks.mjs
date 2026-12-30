import * as T from "three";
import { breeze } from "./wind.mjs";
import shapes from "./roots-mesh.mjs";

// Folded blades use a shared midrib and lateral vein texture. The hinge
// sits at the stalk end so wind never detaches the leaf from its stem.
function blade() {
  const [pos, index] = shapes.leaf,
    g = new T.BufferGeometry(),
    uv = [];
  for (let i = 0; i < pos.length / 3; i++)
    uv.push((i % 7) / 6, Math.floor(i / 7) / 16);
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.translate(0, 0, 1);
  g.computeVertexNormals();
  return g;
}
function veins() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const c = canvas.getContext("2d"),
    grad = c.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#fff9c0");
  grad.addColorStop(0.65, "#c9daab");
  grad.addColorStop(1, "#70857b");
  c.fillStyle = grad;
  c.fillRect(0, 0, 256, 512);
  for (let j = 0; j < 106; j++) {
    c.strokeStyle = j % 9 ? "#37412c24" : "#f9ffa282";
    c.lineWidth = j % 9 ? 1 : 3;
    for (const side of [-1, 1]) {
      const y = 5 * j;
      c.beginPath();
      c.moveTo(128, y);
      c.quadraticCurveTo(128 + side * 48, y - 50, 128 + side * 135, y - 80);
      c.stroke();
    }
  }
  c.fillStyle = "#fff9bcaa";
  c.fillRect(126, 0, 4, 512);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function banks(scene, low) {
  const group = new T.Group(),
    clusters = [],
    o = new T.Object3D();
  scene.add(group);
  let seed = 73;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const map = veins();
  const leaves = new T.InstancedMesh(
    blade(),
    new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.035,
      roughness: 0.63,
      side: T.DoubleSide,
    }),
    1300,
  );
  leaves.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      "#include <clipping_planes_fragment>\n if(vViewPosition.z < 2.1) discard;",
    );
  };
  leaves.castShadow = !low;
  leaves.receiveShadow = true;
  group.add(leaves);
  const bark = new T.MeshStandardMaterial({
    color: 0x694428,
    roughness: 0.92,
    vertexColors: true,
  });
  function root(points, radius) {
    const line = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const g = new T.TubeGeometry(line, 26, radius, 12, false),
      p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const t = Math.floor(i / 13) / 26,
        center = line.getPointAt(t);
      const v = new T.Vector3().fromBufferAttribute(p, i).sub(center);
      const fold = Math.sin(((i % 13) * Math.PI * 2) / 3 + t * 5);
      v.multiplyScalar((1 - 0.86 * t) * (1 + 0.14 * fold)).add(center);
      p.setXYZ(i, v.x, v.y, v.z);
      const f = 0.86 + fold * 0.27 + random() * 0.12;
      colors.push(f, f + (v.y > center.y ? 0.35 : 0), f);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, bark);
    mesh.receiveShadow = true;
    mesh.castShadow = !low;
    group.add(mesh);
  }
  function spray(x, y, z, size, count, flower = false) {
    for (let i = 0; i < count; i++) {
      const theta = i * 2.4 + random() * 0.24,
        length = size * (0.56 + random() * 0.48);
      leaves.setColorAt(
        clusters.length,
        new T.Color(
          flower
            ? i % 2
              ? 0xffad43
              : 0xffdf7b
            : [0x86bb44, 0x49873f, 0x339566, 0xb0ce50, 0x619842][
                Math.floor(random() * 5)
              ],
        ),
      );
      clusters.push({
        x,
        y,
        z,
        theta,
        length,
        width: length * (flower ? 0.24 : 0.25 + random() * 0.43),
        tilt: flower ? -0.36 : -0.12 - random() * 1.25,
        roll: random() * 0.6 - 0.3,
      });
    }
  }
  for (const d of [-1, 1]) {
    for (const z of [4, -13, -23]) {
      const x = d * (z === 4 ? 11 : 15);
      root(
        [
          [x * 1.7, 11, z - 4],
          [x * 1.3, 5, z - 1],
          [x, 1, z],
          [x * 0.92, -1, z + 6],
        ],
        1.8,
      );
      spray(x * 1.35, 5, z - 1, 4.3, 13);
      spray(x, 0, z, 2.6, 12);
      spray(x * 0.93, 0, z + 3, 1.8, 10);
    }
    for (const z of [4.2, -2.4, -15.6]) {
      for (let j = 0; j < 9; j++) {
        const x = d * (2.85 + j * 0.46);
        spray(x, -0.1, z, 0.46 + random() * 0.52, low ? 3 : 6);
        if (j % 3 === 1) spray(x, 0.38, z, 0.24, 7, true);
      }
    }
    for (let i = 0; i < 7; i++) spray(d * 6.88, -0.04, 5 + i * 0.52, 0.56, 5);
    for (let i = 0; i < 6; i++) spray(d * (2.6 + i * 2), -0.4, -19, 2.4, 8);
    for (const z of [6.8, 7.45, 8.1]) {
      spray(d * 4.6, 0, z, 1.2, 9);
      spray(d * 4.6, 0.65, z, 0.4, 8, true);
    }
    for (let j = 0; j < 8; j++) spray(d * 3.75, 0.18 + j * 0.42, 9.25, 0.31, 4);
  }
  leaves.count = clusters.length;
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return (a, t) => {
    group.visible = a.chapter === 12 && !a.skiff;
    if (!group.visible) return;
    const lift = (a.dock.winch?.turn || 0) / 30;
    clusters.forEach(({ x, y, z, theta, length, width, tilt, roll }, i) => {
      const gust = breeze(t, x, z);
      o.position.set(x, y, z);
      o.rotation.set(
        tilt + 0.07 * gust - (z === 4.2 ? 0.32 * lift : 0),
        theta,
        roll + 0.05 * gust,
        "YXZ",
      );
      o.scale.set(width, length, length);
      o.updateMatrix();
      leaves.setMatrixAt(i, o.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
  };
}
