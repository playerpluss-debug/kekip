import * as T from "three";
export function deckFX(scene, low) {
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    }),
    192,
  );
  const pulls = [0, 0];
  const tmp = new T.Object3D(),
    color = new T.Color(),
    events = [];
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  return (s, p, i, gait, enabled) => {
    if (!i) mesh.count = 0;
    if (!enabled) {
      events.length = 0;
      mesh.visible = false;
      return;
    }
    const k = s.tale?.skiff?.prism?.keeper;
    const step = k
      ? {
          contact: 0,
          launch: false,
          landing: k.pulls > pulls[i] && k.time < 24,
        }
      : gait.deck;
    pulls[i] = k?.pulls || 0;
    if (step.landing || step.launch || step.contact) {
      const offset = step.contact * 0.16;
      events.push({
        seat: i,
        t: s.t,
        x: p.x + Math.cos(p.heading) * offset,
        z: p.z - Math.sin(p.heading) * offset,
        y: step.launch ? 0 : p.y,
        hot: s.tale.fire === i,
        wide: step.landing || step.launch,
        heading: p.heading,
      });
    }
    for (let k = events.length - 1; k >= 0; k--) {
      const e = events[k],
        u = (s.t - e.t) / (e.wide ? 26 : 16);
      if (u >= 1 || u < 0) {
        events.splice(k, 1);
        continue;
      }
      if (e.seat !== i) continue;
      const count = e.wide ? (low ? 12 : 26) : low ? 3 : 6;
      for (let j = 0; j < count && mesh.count < 192; j++) {
        const angle =
          e.heading + Math.PI + (e.wide ? j * 2.4 : Math.sin(j * 7) * 0.9);
        const radius =
          (0.13 + u * (e.wide ? 1.15 : 0.48)) * (0.9 + 0.18 * Math.cos(4 * j));
        const lift =
          4 * u * (1 - u) * (e.wide ? 0.54 : 0.17) * (0.45 + (j % 4) * 0.23);
        tmp.position.set(
          e.x + radius * Math.sin(angle),
          e.y + 0.05 + (e.hot ? lift * 0.63 + u * 0.27 : lift),
          e.z + radius * Math.cos(angle),
        );
        const size = (1 - u) * (e.wide ? 0.042 : 0.025);
        tmp.scale.set(size, size * (e.hot ? 2.2 : 1.35), size);
        tmp.rotation.set(u * 4, angle, j + u);
        tmp.updateMatrix();
        mesh.setMatrixAt(mesh.count, tmp.matrix);
        mesh.setColorAt(
          mesh.count++,
          color.setHex(
            e.hot ? (j % 3 ? 0xff9438 : 0xffed91) : j % 3 ? 0x45daff : 0xc9ffff,
          ),
        );
      }
    }
    mesh.visible = mesh.count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
}
