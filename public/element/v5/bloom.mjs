import * as T from "three";
import { leader, anchor, far, bends, winds, seeds, pad } from "./garden.mjs";
const dialogue = [
  [
    "Gece · Fotoğrafın arkasındaki tohum filizlendi!",
    "Gölge · Sen geç. Bu kez aşağı bakmayacağım.",
  ],
  [
    "Gölge · Yelkenin dümeni yok.",
    "Gece · O zaman dans edelim. Ağırlığını bana ver.",
  ],
  [
    "Gece · Bu tohumu tek başıma taşıyamıyorum.",
    "Gölge · Her seferinde bana kadar gelmene gerek yok. Ben de sana gelebilirim.",
  ],
  [
    "Gece · İlk randevumuzun bir bahçesi oldu.",
    "Gölge · Yarın da burada buluşalım. Bu sefer makineyi evde bırakalım.",
  ],
];
export function bloom(scene, s, local, rigs, hints, voice) {
  scene.background.setHex(0xb49adc);
  scene.fog.color.setHex(0xd9b4e7);
  scene.fog.density = 0.038;
  const root = new T.Group();
  scene.add(root);
  function mesh(shape, color, glow = false) {
    const obj = new T.Mesh(
      shape,
      glow
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({ color, roughness: 0.75 }),
    );
    root.add(obj);
    return obj;
  }
  const box = new T.BoxGeometry();
  const floors = [0, 1, 2].map(() => mesh(box, 0x318780));
  const halo = (color, r = 1) =>
    mesh(new T.TorusGeometry(r, 0.074, 8, 48), color, true);
  const rings = [halo(0xffd473), halo(0x83fff6)];
  const gate = halo(0xffdf84, 2.5);
  const curtain = halo(0xffaaca, 2.85);
  const ribs = [-1, 1].map(() => mesh(box, 0xffbd71, true));
  const vanes = [-1, 1].map(() => mesh(new T.ConeGeometry(1, 2, 4), 0xf49066));
  const seed = mesh(new T.OctahedronGeometry(0.35), 0xffec91, true);
  const petals = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
    320,
  );
  petals.frustumCulled = false;
  root.add(petals);
  const stem = new T.Object3D(),
    color = new T.Color();
  function flower(x, y, z, r, petal, count = 9) {
    for (let i = 0; i < count; i++) {
      const t = (i * 2 * Math.PI) / count;
      stem.position.set(x + r * Math.sin(t), y, z + r * Math.cos(t));
      stem.rotation.set(-0.32, t, 0, "YXZ");
      stem.scale.set(0.45 * r, 0.16 * r, r);
      stem.updateMatrix();
      petals.setColorAt(petals.count, color.setHex(petal));
      petals.setMatrixAt(petals.count++, stem.matrix);
    }
  }
  const stars = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 230; i++)
    points.push(
      25 * Math.sin(i * 37),
      1 + ((i * 7) % 19),
      ((i * 31) % 60) - 30,
    );
  stars.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const dust = new T.Points(
    stars,
    new T.PointsMaterial({ color: 0xffedb0, size: 0.095 }),
  );
  root.add(dust);
  const direction = [
    "İleri",
    "Sağ ileri",
    "Sağ",
    "Sağ geri",
    "Geri",
    "Sol geri",
    "Sol",
    "Sol ileri",
  ];
  return () => {
    const a = s.tale,
      n = a.chapter,
      j = leader(a),
      P = s.players;
    const pilot = P[j],
      step = a.step;
    const target = n === 9 ? winds[step] * 4 : 0;
    const t = s.t / 60;
    dust.position.y = 0.6 * Math.sin(t);
    petals.count = 0;
    for (let i = 0; i < 18; i++)
      flower(
        (i % 2 ? 1 : -1) * (8 + (i % 4)),
        2 + Math.sin(t * 0.7 + i) * 0.42,
        ((i * 7) % 51) - 25,
        1.5,
        i % 3 ? 0xcd77bc : 0xf7bc7e,
      );
    floors.forEach((m, k) => {
      const b = s.solids[k];
      m.visible = !!b;
      if (!b) return;
      m.position.set(b.x, b.y - b.h / 2, b.z);
      m.scale.set(b.w, b.h, b.d);
      m.material.color.setHex(
        b.id === "leaf" ? 0xa6ec72 : n === 9 ? 0x584777 : 0x30847c,
      );
      for (const sign of [-1, 1])
        flower(
          b.x + sign * b.w * 0.42,
          b.y - 0.56,
          b.z,
          b.id === "leaf" ? 0.55 : 1.5,
          n === 9 ? 0xe89550 : 0x76c49d,
        );
    });
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1,
        rib = ribs[i],
        wing = vanes[i];
      rib.visible = wing.visible = n === 9;
      rib.position.set(a.boat + d * 3.38, 5.05, 0);
      rib.scale.set(0.12, 0.12, 5);
      wing.position.set(a.boat + d * 4.4, 4.92, 0);
      wing.scale.set(0.38, 1.4, 2.2);
      wing.rotation.z = -d * (1.54 + 0.18 * Math.sin(t * 3));
    }
    gate.visible = curtain.visible = n === 9;
    if (n === 9) {
      gate.position.set(target, 6.2, -22 + (22 * a.clock) / 420);
      curtain.position.copy(gate.position);
      curtain.scale.setScalar(1 + 0.05 * Math.sin(4 * t));
      gate.material.color.setHex(
        Math.abs(a.boat - target) < 1.65 ? 0x69ffcb : 0xffce68,
      );
    }
    seed.visible = n >= 10;
    if (n === 10) {
      for (let k = 0; k < step; k++)
        flower(seeds[k][0], 6.08, seeds[k][1], 0.56, 0xff9dba);
      const [x, z] = seeds[step];
      seed.position.set(
        a.phase ? pilot.x : x,
        (a.phase ? 8.2 : 7) + 0.15 * Math.sin(4 * t),
        a.phase ? pilot.z : z,
      );
    } else if (n === 11) {
      seed.position.set(0, 7.7 + Math.min(5, a.age / 100), -2);
      for (let i = 0; i < 5; i++)
        flower(
          seeds[i][0],
          6.24,
          seeds[i][1],
          Math.min(1.2, a.age / 120 + 0.01),
          0xff9dba,
        );
    }
    seed.rotation.y = t * 2;
    petals.instanceMatrix.needsUpdate = true;
    petals.instanceColor.needsUpdate = true;
    hints.forEach((el, i) => {
      const p = P[i],
        second = local == null && i === 1,
        key = second ? "L" : "F";
      let point, task, title;
      if (n === 8) {
        title = "Çiçek geçidi " + (step + 1) + "/" + bends.length;
        const waiting = i === j;
        point = waiting || a.phase ? far(a) : anchor(a);
        if (!waiting && a.phase) point = [far(a)[0], 3, far(a)[2] + 0.35];
        task = a.phase
          ? waiting
            ? p.floor === "bud"
              ? "Köprü kilitlendi · Eşini bekle"
              : "Karşıya dön"
            : "Yapraktan karşıya geç"
          : waiting
            ? a.charge >= 24
              ? "Yapraktan geç · Halkayı kilitle"
              : "Eşin yaprağı açana kadar bekle"
            : pad(p, point)
              ? "Halkada kal · Eşin geçiyor"
              : "Halkada dur · Yaprağı aç";
        if (!a.phase && waiting && a.charge < 24)
          point = [far(a)[0], 3, anchor(a)[2] - 0.6];
        if (a.phase && waiting) point = p.floor === "bud" ? null : far(a);
        if (
          point &&
          (waiting || a.phase) &&
          p.floor === "root" &&
          Math.abs(p.x - far(a)[0]) > 0.95
        )
          point = [far(a)[0], 3, anchor(a)[2] - 0.6];
      } else if (n === 9) {
        title = "Rüzgâr yelkeni " + (step + 1) + "/" + winds.length;
        const dx = target - a.boat;
        const offset =
          Math.abs(dx) < 0.95
            ? i
              ? 1
              : -1
            : Math.sign(dx) * (i ? 1.35 : 2.25);
        point = [a.boat + offset, 5, 0];
        task =
          (a.miss ? "Kapıyı kaçırdınız · " : "") +
          (Math.abs(dx) < 0.95
            ? "Dengede kal"
            : "İkiniz de " + (dx < 0 ? "sola" : "sağa") + " geçin") +
          " · " +
          Math.ceil((420 - a.clock) / 60) +
          " sn";
      } else if (n === 10) {
        title = "El değiştiren ışık " + (step + 1) + "/" + seeds.length;
        const [x, z] = seeds[step];
        point = a.phase ? [P[1 - i].x, 6, P[1 - i].z] : [x, 6, z];
        const close =
          P.every((q) => q.floor) &&
          Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z) < 1.9;
        task = !a.phase
          ? i === j
            ? "Tohumu al"
            : "Eşine yaklaş"
          : !close
            ? "Birbirinize yaklaşın"
            : i === j
              ? key + " · Tohumu ver"
              : "Tohumu eşinden al";
      } else {
        title = "Göğe Asılı Bahçe";
        task = "Birlikte büyüttünüz · " + Math.floor(a.total / 60) + " sn";
      }
      const ring = rings[i];
      ring.visible = !!point && (n !== 10 || i === j);
      ring.material.color.setHex(i === a.fire ? 0xffaa41 : 0x79faff);
      ring.rotation.x = -Math.PI / 2;
      let arrow = "";
      if (point) {
        ring.position.set(point[0], point[1] + 0.09, point[2]);
        if (!pad(p, point)) {
          const angle =
            Math.atan2(point[0] - p.x, p.z - point[2]) - rigs[i].yaw;
          arrow =
            direction[((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8] +
            " · ";
        }
      }
      const label = title + " · " + arrow + task;
      if (el.textContent !== label) el.textContent = label;
      el.style.background = "#291e49ed";
      el.style.borderColor = i === a.fire ? "#ffad51" : "#75fffa";
      const footer = el.nextElementSibling;
      footer.hidden = n === 11;
      const text =
        (i === a.fire ? "Ateş" : "Su") +
        " · " +
        (second ? "Oklar · Enter kamera" : "WASD · R kamera");
      if (footer.textContent !== text) footer.textContent = text;
    });
    voice.hidden = a.age > 550 && n !== 11;
    const line = dialogue[n - 8][a.age < 260 ? 0 : 1];
    if (voice.textContent !== line) voice.textContent = line;
  };
}
