import { bloom } from "./bloom.mjs";
import { release } from "./harbor.mjs";
import * as T from "three";
import {
  titles,
  lines,
  station,
  near,
  driver,
  lane,
  target,
  helmsman,
  limit,
  cycle,
} from "./story.mjs";
const direction = (x) => (x < -0.45 ? "sol" : x > 0.45 ? "sağ" : "orta");
function task(s, i, key) {
  const a = s.tale,
    p = s.players[i],
    n = a.chapter,
    at = near(p, station(a, i));
  if (n === 7)
    return (
      "Fotoğraf hazır · " +
      Math.floor(a.elapsed / 3600) +
      " dk " +
      (Math.floor(a.elapsed / 60) % 60) +
      " sn"
    );
  if (n === 4) {
    if (a.miss) return "Tekne takıldı · Aynı geçidi tekrar dene";
    if (i === driver(a))
      return (
        "Dümen · " +
        direction(lane(a)) +
        " geçide yönel · " +
        (Math.abs(a.boat - lane(a) * 5) < 1.95 ? "Hizada" : "Sağa / sola git")
      );
    return a.cleared
      ? "Yol açık · Dümeni arkadaşın tutuyor"
      : "Nişan · " +
          direction(target(a)) +
          " · " +
          (Math.abs(a.aim - target(a)) > 0.38
            ? "Sağa / sola çevir"
            : a.clock < 240
              ? "Yaklaşmayı bekle"
              : key + " ile engeli kır");
  }
  if (n === 0 && near(p, [4, 0, 12]))
    return key + " · Ördeğe evlenme teklif et";
  if (n === 0 || n === 6)
    return at
      ? key + " basılı tut · " + (n ? "Birlikte poz verin" : "Şamandırayı açın")
      : "Renkli halkana git";
  if (n === 1 || n === 2) {
    const h = a.phase ? 1 - helmsman(a) : helmsman(a);
    if (i === h)
      return at
        ? key +
            " basılı tut · " +
            (n === 1 ? "Tahtaları sabitle" : "Diğer asansörü çalıştır")
        : "Kumanda halkana dön";
    if (n === 1 && !a.phase && a.charge < 90)
      return "Eşin tahtaları sabitlesin";
    if (n === 2 && a.charge < 300)
      return p.floor === "lift" + i
        ? "Hareket bitene dek dur"
        : "Küçük platforma bin ve dur";
    return at ? key + " basılı tut · Eşini geçir" : "Karşı halkaya geç";
  }
  if (!at) return "Işıklı halkana git";
  if (!near(s.players[1 - i], station(a, 1 - i)))
    return "Eşinin yerini almasını bekle";
  if (a.locks[i]) return "Kilit oturdu · Eşini bekle";
  if (a.clock >= cycle(a) - 90) return key + " tuşunu şimdi bırak";
  if (n === 3 && a.clock === (helmsman(a) === i ? 180 : 360) && !a.marks[i])
    return key + " bırak, sonra tekrar bas";
  return key + " basılı tut · " + (n === 3 ? "Çarkı döndür" : "Işığı yükselt");
}
export function stage(scene, s, local, rigs) {
  const hints = [...document.querySelectorAll(".hint")];
  const voice = document.createElement("div"),
    print = document.createElement("figure"),
    image = document.createElement("canvas");
  image.width = 600;
  image.height = 420;
  voice.className = "voice";
  print.className = "memory";
  print.hidden = true;
  print.append(image, document.createTextNode("İlk kez, yine burada."));
  document.body.append(voice, print);
  const group = new T.Group();
  scene.add(group);
  const boxGeo = new T.BoxGeometry(),
    roundGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16);
  const wood = 0x683827,
    brass = 0xe6a248,
    ink = 0x183c43,
    ivory = 0xffedcb;
  function piece(parent, color, x, y, z, w, h, d, shape = boxGeo) {
    const m = new T.Mesh(
      shape,
      new T.MeshStandardMaterial({ color, roughness: 0.78 }),
    );
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const box = (...v) => piece(group, ...v);
  const disc = (...v) => box(...v, roundGeo);
  const blocks = Array.from({ length: 16 }, () => box(wood, 0, 0, 0, 1, 1, 1));
  const rings = [0, 1].map(() => {
    const m = box(
      brass,
      0,
      0,
      0,
      1,
      1,
      1,
      new T.TorusGeometry(0.98, 0.075, 6, 32),
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  });
  const wheel = new T.Group(),
    boat = new T.Group(),
    tower = new T.Group(),
    buoy = new T.Group();
  group.add(wheel, boat, tower, buoy);
  wheel.position.set(0, 5, -11);
  for (let j = 0; j < 16; j++) {
    const r = (j * Math.PI) / 8;
    piece(
      wheel,
      j % 2 ? wood : brass,
      5 * Math.cos(r),
      5 * Math.sin(r),
      0,
      0.7,
      2.1,
      3,
    ).rotation.z = r;
    if (j < 8) piece(wheel, wood, 0, 0, 0, 10, 0.3, 0.5).rotation.z = r;
  }
  for (const z of [-1.3, 1.3])
    piece(wheel, ink, 0, 0, z, 1, 1, 1, new T.TorusGeometry(4.5, 0.26, 6, 32));
  piece(wheel, brass, 0, 0, 0, 1.8, 4, 1.8, roundGeo).rotation.x = Math.PI / 2;
  for (let j = 0; j < 10; j++)
    piece(
      boat,
      j % 2 ? 0xc1874a : 0x995732,
      0,
      0,
      j * 0.49 - 2.2,
      5,
      0.13,
      0.465,
    );
  for (const k of [-1, 1]) {
    piece(boat, ink, 2.48 * k, 0.24, 0, 0.14, 0.62, 5);
    piece(boat, brass, 2.48 * k, 0.58, 0, 0.18, 0.1, 5);
    piece(boat, wood, k * 1.25, 0.14, -3, 2.85, 0.36, 0.18).rotation.y =
      -k * 0.46;
  }
  for (let j = 0; j < 6; j++)
    piece(
      tower,
      j % 2 ? 0xa83122 : ivory,
      0,
      j * 2.5 + 1.25,
      0,
      4 - j * 0.2,
      2.5,
      4 - j * 0.2,
      roundGeo,
    );
  piece(tower, ink, 0, 15, 0, 5, 0.47, 5, roundGeo);
  piece(
    tower,
    0xffc048,
    0,
    16,
    0,
    2.8,
    2,
    2.8,
    roundGeo,
  ).material.emissive.setHex(0xc36714);
  piece(tower, ink, 0, 18, 0, 4, 2, 4, new T.ConeGeometry(0.5, 1, 12));
  for (let j = 0; j < 3; j++)
    piece(
      buoy,
      j === 1 ? ivory : 0xde4f22,
      0,
      j * 0.27,
      0,
      1,
      0.27,
      1,
      roundGeo,
    );
  piece(buoy, ink, 0, 1, 0, 0.86, 0.55, 0.5);
  piece(buoy, brass, 0, 1, 0.31, 0.37, 0.2, 0.37, roundGeo).rotation.x =
    Math.PI / 2;
  const duck = new T.Group();
  group.add(duck);
  duck.position.set(4, 0.35, 12);
  piece(duck, brass, 0, 0, 0, 0.7, 0.48, 0.94, roundGeo);
  piece(duck, brass, 0, 0.4, 0.25, 0.45, 0.45, 0.45, roundGeo);
  piece(duck, 0xc34b1d, 0, 0.4, 0.55, 0.32, 0.12, 0.24);
  for (const k of [-1, 1])
    piece(duck, ink, 0.16 * k, 0.47, 0.42, 0.07, 0.07, 0.07);
  const sails = [-1, 0, 1].map((i) => {
    const log = new T.Group();
    group.add(log);
    for (const k of [-1, 1]) {
      piece(
        log,
        0x544439,
        0,
        k * 0.41,
        0,
        0.82,
        4.8,
        0.82,
        roundGeo,
      ).rotation.z = Math.PI / 2;
      piece(log, brass, k * 1.68, 0, 0, 0.25, 2, 1);
      piece(log, 0x913929, k * 1.68, 1.08, 0, 0.4, 0.27, 0.4, roundGeo);
    }
    return log;
  });
  const wake = box(0xffeeaa, 0, 0, 0, 0.09, 0.09, 1);
  const arrows = Array.from({ length: 2 }, (_, i) =>
    box(0x71ffe1, 0, 0, 0, 1.65, 0.13, 0.24),
  );
  const beacon = piece(
    tower,
    0xffdb86,
    0,
    16,
    0,
    8,
    8,
    8,
    new T.ConeGeometry(0.65, 2, 20, 1, true),
  );
  beacon.material.transparent = true;
  beacon.material.opacity = 0.13;
  beacon.material.depthWrite = false;
  const wheelRoom = new T.Group();
  group.add(wheelRoom);
  piece(wheelRoom, 0x804839, 0, 3, -15, 13, 8, 3);
  for (const side of [-1, 1]) {
    piece(wheelRoom, ink, 3.4 * side, 8, -15, 7.7, 0.35, 5).rotation.z =
      -side * 0.33;
    for (const j of [-1, 0, 1]) {
      piece(wheelRoom, wood, side * 5.95, 3, -11 + j * 1.4, 0.34, 8, 0.34);
      piece(wheelRoom, ivory, side * 5.3, 3 + j * 2.2, -13.4, 1.25, 1.35, 0.25);
    }
  }
  const mirrors = [0, 1].map(() => disc(0x9de9ec, 0, 0, 0, 1.2, 0.15, 1.2));
  const rays = [0, 1].map(() => box(0xffd085, 0, 0, 0, 0.09, 0.09, 1));
  const light = new T.PointLight(0xffbe76, 0, 11);
  group.add(light);
  const bells = [0, 1].map(() => disc(brass, 0, 0, 0, 0.5, 0.8, 0.5));
  const island = new T.Group();
  group.add(island);
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    piece(
      island,
      0x59665c,
      3 * Math.sin(a),
      -0.8,
      3 * Math.cos(a),
      2.6,
      1.9 + (j % 3) * 0.34,
      2.9,
      new T.DodecahedronGeometry(0.6),
    );
  }
  piece(island, 0x77824d, 0, -0.35, 0, 6, 0.85, 6, roundGeo);
  const shipWheel = new T.Group();
  boat.add(shipWheel);
  piece(
    shipWheel,
    brass,
    0,
    0,
    0,
    1,
    1,
    1,
    new T.TorusGeometry(0.49, 0.075, 6, 20),
  );
  for (let k = 0; k < 3; k++)
    piece(shipWheel, wood, 0, 0, 0, 1.24, 0.07, 0.08).rotation.z =
      (k * Math.PI) / 3;
  const cannon = piece(boat, ink, 0, 1, -0.78, 0.44, 1.45, 0.44, roundGeo);
  cannon.rotation.x = Math.PI / 2;
  const cue = new T.Vector3();
  const source = new T.Vector3();
  function beam(m, from, to) {
    const a = source.set(...from),
      b = cue.set(...to);
    m.position.copy(a).lerp(b, 0.5);
    m.scale.z = a.distanceTo(b);
    m.lookAt(b);
    m.material.emissive.copy(m.material.color).multiplyScalar(0.6);
  }

  const sight = disc(brass, 0, 0, 0, 0.7, 0.24, 0.7);
  const lock = box(brass, 0, 0, 0, 1, 1, 1, new T.DodecahedronGeometry(1));
  const foam = new T.InstancedMesh(
    boxGeo,
    new T.MeshLambertMaterial({ color: 0xa8e4d9 }),
    20,
  );
  foam.frustumCulled = false;
  group.add(foam);
  const linesToHand = [0, 1].map(() => box(brass, 0, 0, 0, 0.035, 0.035, 1));
  const wrist = [],
    hand = new T.Vector3(),
    goal = new T.Vector3();
  const rim = new T.DirectionalLight(0xffebca, 1.15);
  rim.position.set(4, 6, -8);
  group.add(rim);
  const edges = new T.InstancedMesh(
    boxGeo,
    new T.MeshBasicMaterial({ color: ivory }),
    64,
  );
  edges.frustumCulled = false;
  group.add(edges);
  const cracks = Array.from({ length: 6 }, () => box(wood, 0, 0, 0, 1, 1, 1));
  // One reusable grain map, with countersunk nails at each end.
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 48;
  const ink2 = canvas.getContext("2d");
  ink2.fillStyle = "#bf8858";
  ink2.fillRect(0, 0, 512, 48);
  for (let j = 0; j < 62; j++) {
    ink2.fillStyle = j % 2 ? "#6f3f2544" : "#ffe4ad45";
    ink2.fillRect((j * 191) % 512, (j * 17) % 48, 14 + ((j * 79) % 145), 0.8);
  }
  for (const x of [10, 502])
    for (const y of [10, 38]) {
      ink2.fillStyle = "#563827";
      ink2.beginPath();
      ink2.arc(x, y, 2.3, 0, Math.PI * 2);
      ink2.fill();
    }
  const grain = new T.CanvasTexture(canvas);
  grain.colorSpace = T.SRGBColorSpace;
  const trim = new T.InstancedMesh(
    boxGeo,
    new T.MeshLambertMaterial({ map: grain }),
    420,
  );
  trim.frustumCulled = false;
  group.add(trim);
  const matrix = new T.Matrix4();
  let index = 0;
  function board(x, y, z, w, h, d) {
    matrix.makeScale(w, h, d).setPosition(x, y, z);
    trim.setColorAt(
      index,
      new T.Color().setScalar(0.75 + ((index * 13) % 17) * 0.022),
    );
    trim.setMatrixAt(index++, matrix);
  }
  let garden;
  function paint() {
    if (s.tale.chapter >= 8) {
      group.visible = false;
      print.hidden = true;
      voice.style.bottom = "";
      garden ??= bloom(scene, s, local, rigs, hints, voice);
      garden();
      return;
    }
    const a = s.tale,
      n = a.chapter;
    index = 0;
    edges.count = 0;
    blocks.forEach((m, i) => {
      const b = s.solids[i];
      m.visible = !!b && n !== 4 && b.id !== "shaft";
      if (!m.visible) return;
      m.position.set(b.x, b.y - b.h / 2, b.z);
      m.scale.set(b.w, b.h, b.d);
      m.material.color.setHex(b.id.startsWith("lift") ? 0x249fa7 : wood);
      for (const side of [-1, 1]) {
        edges.setMatrixAt(
          edges.count,
          matrix
            .makeScale(b.w, 0.025, 0.075)
            .setPosition(b.x, b.y + 0.036, b.z + side * (b.d / 2 - 0.06)),
        );
        edges.setColorAt(
          edges.count++,
          new T.Color(
            b.id.startsWith("lift")
              ? 0x48ffe4
              : b.id === "plank"
                ? 0xffb247
                : 0xe3b675,
          ),
        );
      }
      const rows = Math.ceil(b.d * 1.8);
      for (let j = 0; j < rows; j++)
        board(
          b.x,
          b.y,
          b.z - b.d / 2 + ((j + 0.5) * b.d) / rows,
          b.w,
          0.055,
          b.d / rows - 0.025,
        );
      if (!b.id.startsWith("lift") && b.id !== "plank")
        for (const k of [-1, 1])
          for (const l of [-1, 1]) {
            const x = b.x + k * (b.w / 2 - 0.18),
              z = b.z + l * (b.d / 2 - 0.17);
            board(x, b.y / 2 - 0.46, z, 0.3, b.y + 2.6, 0.3);
            board(x, b.y + 0.58, z, 0.37, 0.18, 0.37);
            if (n === 2 || n === 0 || n >= 5)
              board(x, b.y + 0.35, b.z + (l * b.d) / 4, 0.1, 0.12, b.d / 2);
          }
    });
    edges.instanceMatrix.needsUpdate = true;
    if (edges.instanceColor) edges.instanceColor.needsUpdate = true;
    trim.count = index;
    if (trim.instanceColor) trim.instanceColor.needsUpdate = true;
    trim.instanceMatrix.needsUpdate = true;
    cracks.forEach((m, i) => {
      const age = s.t - (a.broken ?? -1000);
      m.visible = n === 1 && age < 95;
      if (m.visible) {
        m.position.set(
          a.brokenX + i * 1.5 - 3.75,
          -0.2 - age * age * 0.00085,
          a.brokenZ,
        );
        m.scale.set(1.43, 0.35, 3.2);
        m.rotation.x = age * 0.013 * ((i % 3) - 1);
      }
    });
    wheel.visible = n === 3;
    wheel.rotation.z = ((a.step + a.clock / 450) * Math.PI) / 3;
    tower.visible = n !== 3;
    tower.position.set(n === 5 ? 0 : 7, n === 5 ? 0 : -1, n === 5 ? 0 : -21);
    buoy.visible = duck.visible = n === 0;
    buoy.position.set(0, 0.22 + 0.075 * Math.sin(s.t / 25), 6);
    boat.visible = n === 4;
    boat.position.set(a.boat, 0, 6);
    island.visible = tower.visible && n !== 5;
    island.position.copy(tower.position);
    island.position.y = 0;
    if (n >= 6) {
      tower.position.set(3, 0, -7);
      island.position.copy(tower.position);
    }
    beacon.position.set(9 * Math.sin(s.t / 145), 16, 9 * Math.cos(s.t / 145));
    beacon.rotation.order = "YXZ";
    beacon.rotation.y = s.t / 145;
    beacon.rotation.x = -Math.PI / 2;
    wheelRoom.visible = n === 3;
    light.position.set(0, n === 5 ? a.step * 1.2 + 3 : 3, 0);
    light.intensity = n === 5 ? 16 + a.clock * 0.12 : 0;
    const helm = driver(a);
    shipWheel.position.set(helm ? 1 : -1, 0.93, -0.86);
    shipWheel.rotation.z = a.boat * 0.28;
    cannon.position.x = helm ? -1 : 1;
    const forward = -17 + (a.clock / 540) * 23;
    sails.forEach((m, j) => {
      m.visible = n === 4 && j !== lane(a) + 1;
      m.position.set((j - 1) * 5, 0.06, forward);
    });
    arrows.forEach((m, j) => {
      m.visible = n === 4;
      m.position.set(5 * lane(a) + (j ? 1 : -1) * 0.65, -0.4, forward);
      m.rotation.y = (j ? -1 : 1) * 0.61;
    });
    wake.visible = n === 4 && a.cleared && a.clock % 100 < 20;
    if (wake.visible)
      beam(
        wake,
        [a.boat + (helm ? -1 : 1), 1, 5],
        [target(a) * 5, 1.55, forward],
      );
    lock.visible = n === 4 && !a.cleared;
    lock.position.set(5 * target(a), 1.55, forward);
    lock.material.color.setHex(a.clock >= 240 ? 0xff6619 : 0xffd679);
    sight.visible = n === 4;
    sight.position.set(5 * a.aim, 0.14, forward + 1.4);
    sight.material.color.setHex(
      Math.abs(a.aim - target(a)) < 0.38 ? 0x46ffcd : ivory,
    );
    foam.visible = n === 4;
    if (foam.visible) {
      for (let j = 0; j < 20; j++)
        foam.setMatrixAt(
          j,
          matrix
            .makeScale(0.11, 0.08, 1.7)
            .setPosition(
              ((j % 2) * 2 - 1) * (3 + ((j * 3) % 9)),
              -0.83,
              -18 + ((j * 5 + s.t * 0.05) % 30),
            ),
        );
      foam.instanceMatrix.needsUpdate = true;
    }
    const guide = s.confirmed ? { players: s.confirmed, tale: a } : s;
    hints.forEach((el, i) => {
      const p = guide.players[i],
        pos = station(a, i),
        ring = rings[i],
        hot = a.fire === i;
      ring.visible = n !== 4 && n !== 7;
      ring.scale.setScalar(
        near(p, pos) ? 0.86 : 1 + 0.055 * Math.sin(s.t / 13),
      );
      ring.position.set(pos[0], pos[1] + 0.11, pos[2]);
      ring.material.color.setHex(hot ? 0xff6d18 : 0x25dfff);
      ring.material.emissive.copy(ring.material.color).multiplyScalar(0.52);
      const [x, y, z] = pos;
      const mirror = mirrors[i],
        ray = rays[i],
        bell = bells[i];
      mirror.visible = n === 5;
      mirror.position.set(x * 1.24, y + 1.55, z * 1.24);
      mirror.rotation.x = 1.23;
      bell.visible = n === 3;
      bell.position.set(x, y + 0.7, z - 1.3);
      bell.material.emissive.setHex(
        a.clock === (helmsman(a) === i ? 180 : 360) && !a.marks[i]
          ? 0xff6b26
          : 0x241403,
      );
      ray.visible = (n === 3 || n === 5) && near(p, pos) && a.clock > 0;
      if (ray.visible)
        beam(ray, [x, y + 0.38, z], n === 5 ? [0, 15, 0] : [0, 5, -11]);
      const second = local == null && i === 1,
        key = second ? "L" : "F";
      const dx = pos[0] - p.x,
        dz = pos[2] - p.z;
      const dir = Math.round(
        ((Math.atan2(dx, -dz) - rigs[i].yaw) * 4) / Math.PI,
      );
      const arrow =
        n !== 4 && n !== 7 && !near(p, pos)
          ? [
              "İleri",
              "Sağ ileri",
              "Sağ",
              "Sağ geri",
              "Geri",
              "Sol geri",
              "Sol",
              "Sol ileri",
            ][((dir % 8) + 8) % 8] + " · "
          : "";
      const label =
        titles[n] +
        (limit[n] > 1 ? " " + (a.step + 1) + "/" + limit[n] : "") +
        " · " +
        arrow +
        (n === 7 && a.age > 90
          ? a.locks[i]
            ? "Eşini bekle"
            : key + " · Göğe Asılı Bahçe’ye geç"
          : task(guide, i, key));
      if (el.textContent !== label) el.textContent = label;
      el.style.borderColor = hot ? "#ff9960" : "#57deff";
      const footer = el.nextElementSibling;
      const now = release(a, i);
      el.dataset.now = String(now);
      const controls =
        (hot ? "Ateş" : "Su") +
        " · " +
        (n === 7
          ? "Hatıra fotoğrafı"
          : n === 4
            ? (second ? "← / →" : "A / D") +
              (i === driver(a) ? " dümen" : " nişan")
            : now
              ? key + " bırak"
              : !near(p, pos)
                ? second
                  ? "Oklarla ilerle · Sağ Shift ile zıpla"
                  : "WASD ile ilerle · Boşluk ile zıpla"
                : (second ? "P" : "T") + " ile güç değiştir");
      footer.hidden = n === 7;
      if (footer.textContent !== controls) footer.textContent = controls;
      el.style.background =
        "linear-gradient(to right,#12545beb " + progress(a) + "%,#0a2135ed 0)";
    });
    const line = a.spoken
      ? "Gölge · Vak dedi. Bu evet mi?     Gece · Yüzüğü geri al."
      : lines[n][a.age < 260 ? 0 : 1];
    voice.hidden = !a.spoken && a.age > 540 && n !== 7;
    if (voice.textContent !== line) voice.textContent = line;
    if (n === 7) voice.style.bottom = "9%";
  }
  paint.pose = (actor, i) => {
    const a = s.tale,
      n = a.chapter,
      p = s.players[i],
      line = linesToHand[i];
    line.visible = false;
    if (n !== 4 && n !== 0 && n !== 3 && n !== 7) return;
    const pos = station(a, i);
    if (n !== 4 && n !== 7 && (!near(p, pos) || Math.hypot(p.vx, p.vz) > 0.4))
      return;
    if (n === 0) goal.set(0, buoy.position.y + 0.72, 6);
    if (n === 3) goal.set(pos[0], pos[1] + 0.92, pos[2] - 1.3);
    if (n === 4) {
      const helm = driver(a) === i;
      goal.set(p.x + (helm ? -0.36 : 0), helm ? 1.23 : 1, helm ? 5.14 : 5.78);
    }
    if (n === 7) goal.set(p.x + 0.54, 1.68, p.z + 0.25);
    if (!actor.reach(goal, n === 7 ? 0.82 : 1) || n === 7) return;
    wrist[i] ??= actor.root.getObjectByName("wrist_R");
    if (!wrist[i]) return;
    wrist[i].getWorldPosition(hand);
    line.visible = true;
    beam(line, hand.toArray(), goal.toArray());
  };
  let done = false;
  paint.photo = (renderer, actors) => {
    if (s.tale.chapter !== 7 || done) return;
    done = true;
    for (const actor of actors)
      for (let i = 0; i < 10; i++)
        actor.update({ heading: 0, dt: 0.08, mode: "idle" });
    actors.forEach(paint.pose);
    const camera = new T.PerspectiveCamera(34, 600 / 420, 0.1, 100);
    camera.position.set(0, 1.45, 5.6);
    camera.lookAt(0, 1, 1);
    const w = renderer.domElement.width,
      h = renderer.domElement.height;
    renderer.setScissorTest(false);
    renderer.setViewport(
      0,
      0,
      w / renderer.getPixelRatio(),
      h / renderer.getPixelRatio(),
    );
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const sw = Math.min(w, (h * 600) / 420),
      sh = (sw * 420) / 600;
    image
      .getContext("2d")
      .drawImage(
        renderer.domElement,
        (w - sw) / 2,
        (h - sh) / 2,
        sw,
        sh,
        0,
        0,
        600,
        420,
      );
    renderer.setScissorTest(true);
    print.hidden = false;
  };
  return paint;
}
function progress(a) {
  return Math.min(
    100,
    100 *
      [
        a.charge / 90,
        a.charge / 90,
        a.charge / 300,
        a.clock / 450,
        a.clock / 540,
        a.clock / 330,
        a.charge / 180,
        1,
      ][a.chapter],
  );
}
