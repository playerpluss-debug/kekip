import * as T from "three";
import { pad } from "./duet.mjs";
const names = ["Buhar", "Döküm", "Karşı ağırlık", "Fener ocağı", "Fener yandı"];
const colors = [0xff802b, 0x42dfff];
function instruction(s, i, key) {
  const d = s.duet,
    n = d.stage,
    hot = i === d.fire,
    p = s.players[i];
  if (n === 4) return "Birlikte başardınız";
  if (p.flight)
    return n === 2 ? "Karşı kıyıya uçuyorsun" : "Buhar sizi yükseltiyor";
  if (n === 1 && d.count === 3) return "Metalden geç · Soldaki halkana ilerle";
  if (n === 2 && d.rope) return "Köprü açık · İkiniz de karşıya geçin";
  if (n === 2 && d.launched)
    return hot ? "Su dönüş köprüsünü kuracak" : key + " ile köprüyü indir";
  if (!d.ready[i]) {
    const a = pad(n, i);
    return (
      "Halkana git · " + Math.ceil(Math.hypot(a.x - p.x, a.z - p.z)) + " m"
    );
  }
  if (!d.ready[1 - i]) return "Eşinin halkaya gelmesini bekle";
  if (n === 1 || (n === 3 && !d.count)) {
    const start = n === 3 ? 36 : 24 + 6 * d.count;
    const label = n === 1 ? d.count + 1 + "/3 · " : "Kazan · ";
    if (d.miss) return "Zaman kaçtı · Bir sonraki dökümü bekle";
    if (hot)
      return (
        label +
        key +
        " basılı tut · " +
        (d.clock >= start ? "Su şimdi soğutsun" : "Metal akıt")
      );
    return (
      label +
      (!d.clock
        ? "Ateş metali akıtsın"
        : d.clock < start
          ? "Maviyi bekle"
          : key + " şimdi soğut!")
    );
  }
  const lever = n === 2;
  if (n === 3 && d.count && !hot)
    return key + " basılı tut · " + Math.ceil(d.heat / 60) + " sn içinde buhar";
  if (hot === lever)
    return key + " basılı tut · " + (lever ? "Ağırlığı çek" : "Suyu yönlendir");
  return d.charge >= (lever ? 30 : 24)
    ? key + (lever ? " şimdi fırlat!" : " şimdi buharlaştır!")
    : "Eşinin güç vermesini bekle";
}
export function effects(scene, s, local) {
  const hints = [...document.querySelectorAll(".hint")];
  const mesh = (geometry, color) => {
    const m = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color, metalness: 0.22, roughness: 0.55 }),
    );
    scene.add(m);
    return m;
  };
  const box = (x, y, z, w, h, d, color) => {
    const m = mesh(new T.BoxGeometry(w, h, d), color);
    m.position.set(x, y, z);
    return m;
  };
  const rings = [0, 1].map(() =>
    mesh(new T.TorusGeometry(0.87, 0.065, 8, 36), 0xffffff),
  );
  const shapes = ["cast1", "cast2", "cast3", "rope"].map((id, j) => ({
    id,
    m: box(
      2 - j * 1.4,
      3.04 + j * 0.22,
      5 - j * 2,
      5,
      0.35,
      j === 3 ? 4 : 2,
      0x56909a,
    ),
  }));
  const steam = rings.map(() =>
    mesh(new T.CylinderGeometry(0.6, 0.85, 1, 20, 1, true), 0x91eeff),
  );
  for (const m of steam) {
    m.material.transparent = true;
    m.material.depthWrite = false;
  }
  const chain = box(-5, 5, -2, 0.09, 4, 0.09, 0x44322a);
  const weight = box(-5, 4, -2, 1.2, 1.1, 1.2, 0x6b594d);
  box(-5, 7, -2, 2, 0.25, 0.42, 0x593323);
  box(-5.8, 5.25, -2, 0.3, 3.5, 0.42, 0x754426);
  const arm = box(-2, 3.71, -2, 4, 0.09, 0.6, 0x86402c);
  const lid = box(0, 3.8, -13, 3, 0.18, 1, 0xd87728);
  const jet = new T.InstancedMesh(
    new T.SphereGeometry(0.12, 7, 5),
    new T.MeshBasicMaterial({ color: 0x80eaff }),
    22,
  );
  jet.frustumCulled = false;
  scene.add(jet);
  const matrix = new T.Matrix4();
  const beacon = mesh(new T.SphereGeometry(1.65, 14, 10), 0xffbd54);
  beacon.position.set(4, 17.66, -20);
  beacon.material.emissive.set(0xff9f20);
  return () => {
    const d = s.duet,
      n = d.stage;
    beacon.visible = n === 4;
    jet.visible = n !== 2 && (d.clock > 0 || d.charge > 0);
    if (jet.visible) {
      const from = s.players[d.clock ? d.fire : 1 - d.fire];
      const to = d.clock
        ? (n === 3 ? lid : shapes[d.count].m).position
        : s.players[d.fire];
      jet.material.color.set(d.clock ? 0xff7435 : 0x70edff);
      for (let j = 0; j < jet.count; j++) {
        const t = (((s.t % 22) + j) % 22) / 22;
        matrix.makeTranslation(
          from.x + (to.x - from.x) * t,
          from.y + 1 + (to.y - from.y - 0.8) * t + Math.sin(t * Math.PI),
          from.z + (to.z - from.z) * t,
        );
        jet.setMatrixAt(j, matrix);
      }
      jet.instanceMatrix.needsUpdate = true;
    }
    const pull = n === 2 ? d.charge / 60 : 0;
    weight.position.y = 4.28 + pull * 2;
    chain.scale.y = 0.68 - pull * 0.45;
    chain.position.y = 5.6 + pull;
    arm.rotation.z = (d.fire ? 1 : -1) * pull * 0.32;
    lid.visible = n === 3;
    lid.material.color.set(
      d.count ? 0x75e1f2 : d.clock >= 36 ? 0x49dbff : 0xff6414,
    );
    shapes.forEach(({ id, m }, j) => {
      const b = s.solids.find((o) => o.id === id);
      const pouring = n === 1 && d.count === j && d.clock > 0;
      m.visible = !!b || pouring;
      if (b) m.position.set(b.x, b.y - b.h / 2, b.z);
      m.scale.x = pouring ? Math.min(1, d.clock / (24 + j * 6)) : 1;
      m.material.color.set(
        pouring
          ? d.clock >= 24 + j * 6
            ? 0x43dcff
            : 0xff6414
          : j === 3
            ? 0xbd894a
            : 0x568696,
      );
    });
    hints.forEach((el, i) => {
      const hot = i === d.fire,
        key = i && local == null ? "L" : "F",
        swap = i && local == null ? "P" : "T";
      const label =
        names[n] +
        " · " +
        (hot ? "Ateş" : "Su") +
        "　" +
        (local != null && !s.t
          ? "İki oyuncu hazır olduğunda başlar"
          : instruction(s, i, key));
      if (el.textContent !== label) el.textContent = label;
      el.style.borderBottom = "3px solid " + (hot ? "#ff9356" : "#42dfff");
      const footer = el.nextElementSibling;
      const line =
        (i && local == null
          ? "Oklar · Sağ Shift · , / . · Enter"
          : "WASD · Boşluk · Q / E · R") +
        "　" +
        key +
        " güç · " +
        swap +
        " takas";
      if (footer.textContent !== line) footer.textContent = line;
      const next =
        (n === 1 && d.count === 3) ||
        (n === 2 && (d.rope || (d.launched && !hot)));
      const a = pad(next ? n + 1 : n, i),
        ring = rings[i];
      ring.visible = n !== 4;
      ring.position.set(a.x, a.y + 0.11, a.z);
      ring.rotation.x = -Math.PI / 2;
      ring.material.color.set(colors[hot ? 0 : 1]);
      ring.material.emissive
        .copy(ring.material.color)
        .multiplyScalar(d.ready[i] ? 0.65 : 0.2);
      const m = steam[i],
        p = s.players[i];
      m.visible = (!!p.flight && n !== 2) || (d.charge > 0 && n !== 2);
      m.scale.y = p.flight ? Math.max(0.1, p.y - a.y) : 0.12 + d.charge / 60;
      m.position.set(p.x, a.y + m.scale.y / 2, p.z);
      m.material.opacity = 0.38 + 0.1 * Math.sin(s.t * 0.24);
    });
  };
}
