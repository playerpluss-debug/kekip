import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three";

import shapes from "./roots-mesh.mjs";

// Folded blades use a shared midrib and lateral vein texture. The hinge
// sits at the stalk end so wind never detaches the leaf from its stem.
function blade() {
  const [source] = shapes.leaf;
  const pos = [], index = [], uv = [], g = new T.BufferGeometry();
  // Preserve the central fold and silhouette at background distance.
  for (let row = 0; row <= 16; row += 2) {
    for (const col of [0, 2, 3, 4, 6]) {
      const k = 3 * (row * 7 + col), n = pos.length / 3;
      pos.push(source[k], source[k+1], source[k+2]);
      uv.push(col / 6, row / 16);
      if (row && col) index.push(n-6,n-1,n-5,n-5,n-1,n);
    }
  }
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
    256,
  );
  const clock = { value: 0 };
  leaves.material.onBeforeCompile = (shader) => {
    shader.uniforms.bankTime = clock;
    shader.vertexShader = "uniform float bankTime;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
      #include <begin_vertex>
      float phase=bankTime-instanceMatrix[3].x*.051-instanceMatrix[3].z*.037;
      float wind=.32*sin(phase*2.24)+.68*pow(max(0.,sin(phase*1.37)),3.);
      transformed.y+=.038*wind*position.z*position.z;`);

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      "#include <clipping_planes_fragment>\n if(vViewPosition.z < 2.1) discard;",
    );
  };
  leaves.castShadow = false;
  leaves.receiveShadow = true;
  group.add(leaves);
  const bark = new T.MeshStandardMaterial({
    color: 0x694428,
    roughness: 0.92,
    vertexColors: true,
  });
  const roots = [];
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
    roots.push(g);
  }
  function spray(x, y, z, size, count) {
    for (let i = 0; i < count; i++) {
      const theta = i * 2.4 + random() * 0.24,
        length = size * (0.56 + random() * 0.48);
      leaves.setColorAt(
        clusters.length,
        new T.Color(
            [0x91a555, 0x426541, 0x327063, 0xabb860, 0x557f48][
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
        width: length * (0.14 + random() * 0.24),
        tilt: -0.12 - random() * 1.25,
        roll: random() * 0.6 - 0.3,
      });
    }
  }
  // Keep the full swept length of every leaf outside both decks,
  // the western spur, the gallery and the two wheel approaches.
  for (const d of [-1, 1]) {
    for (const z of [3, -14, -25]) {
      const x = d * (z === 3 ? 20 : 22);
      root([[x*1.4,12,z-4],[x*1.2,6,z-1],[x,1,z],[x*.94,-1,z+6]],1.8);
      spray(x*1.2,6,z-1,2.18,low ? 6 : 10);
      spray(x,0,z,1.31,low ? 6 : 10);
    }
    for (let j=0;j<5;j++) spray(d*(3+j*2.3),-.4,-24,1.18,low ? 4 : 7);
  }
  const embankment = new T.Mesh(mergeGeometries(roots), bark);
  embankment.receiveShadow = true;
  embankment.castShadow = !low;
  group.add(embankment);
  for (const g of roots) g.dispose();
  leaves.count = clusters.length;
  clusters.forEach(({x,y,z,theta,length,width,tilt,roll},i)=>{
    o.position.set(x,y,z);
    o.rotation.set(tilt,theta,roll,"YXZ");
    o.scale.set(width,length,length);
    o.updateMatrix();
    leaves.setMatrixAt(i,o.matrix);
  });
  leaves.computeBoundingSphere();
  leaves.boundingSphere.radius += 1;
  return (a,t) => {
    group.visible = a.chapter === 12 && !a.skiff;
    clock.value = t;
  };
}
