import * as T from "three";
import { FLAME, GLIDE, fireSeat } from "./powers.mjs";
export function trails(scene, s, local) {
  const controls = [...document.querySelectorAll('.pad [data-index="10"]')];
  const footers = [...document.querySelectorAll("aside footer")];
  const count = 28,
    transform = new T.Object3D(),
    color = new T.Color();
  const plumes = s.players.map(() => {
    const m = new T.InstancedMesh(
      new T.SphereGeometry(1, 6, 4),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      }),
      count,
    );
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  return (p, i) => {
    const m = plumes[i],
      hot = fireSeat(s) === i,
      active = !!p.power;
    const name = hot ? "Alev" : "Süzül";
    if (local == null || local === i) {
      const button = controls[local == null ? i : 0],
        label = active ? name : p.floor ? "Atıl" : p.aerial ? name : "—";
      if (button && button.textContent !== label) button.textContent = label;
      const footer = footers[i];
      if (footer) {
        const hint = active
          ? hot
            ? "Alev atılışı"
            : "Süzülüyorsun"
          : p.aerial
            ? (local == null && i === 1 ? "K" : "C") +
              " · " +
              (hot ? "Alev atılışı" : "Süzül")
            : "";
        if (footer.dataset.power !== hint) footer.dataset.power = hint;
      }
    }
    m.visible = active;
    if (!active) return;
    const age = (hot ? FLAME : GLIDE) - Math.abs(p.power);
    const strength = Math.min(1, Math.abs(p.power) / 5);
    m.position.set(p.x, p.y + 0.18, p.z);
    m.rotation.y = p.heading;
    for (let j = 0; j < count; j++) {
      const u = j / count,
        angle = j * 2.4 + age * 0.19;
      if (hot) {
        const r = 0.2 + u * 0.17,
          size = (1 - u) * 0.14 * strength;
        transform.position.set(
          Math.cos(angle) * r,
          0.36 + Math.sin(angle) * r,
          -u * Math.min(2.6, age * 0.23 + 0.34),
        );
        transform.scale.set(size, size, size * 2.8);
        color.setHSL(0.025 + 0.115 * (1 - u), 1, 0.51 + 0.23 * (1 - u));
      } else {
        const t = u * Math.PI * 2 + age * 0.084;
        transform.position.set(
          Math.cos(t) * 0.91,
          Math.sin(t * 3 + age * 0.08) * 0.12,
          Math.sin(t) * 0.62,
        );
        transform.scale.set(
          0.14 * strength,
          0.045 * strength,
          0.065 * strength,
        );
        transform.rotation.y = -t - Math.PI / 2;
        color.setHSL(
          0.52 + 0.04 * Math.sin(t),
          1,
          0.68 + 0.17 * Math.sin(3 * t),
        );
      }
      if (hot) transform.rotation.y = 0;
      transform.updateMatrix();
      m.setMatrixAt(j, transform.matrix);
      m.setColorAt(j, color);
    }
    m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  };
}
