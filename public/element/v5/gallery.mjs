// World-space access routes. The west stair is fixed; the east one pivots
// around the foot of the stair. The overhead walk leaves the quay clear.
export const level = 3.12,
  landing = 9,
  pivot = 1,
  radius = 4.4,
  anchorY = 6.4;
export const activeGallery = (d) =>
  !!d?.gallery && !["optics", "clear"].includes(d.gallery.phase);
export const escaping = (g) => !!g?.escape && g.phase !== "clear";
export const newGallery = (fire) => ({
  phase: "stairs",
  fire,
  rotation: 0,
  wash: 0,
  dry: 0,
  misses: 0,
  age: 0,
  held: 0,
});
export function releaseVelocity(r) {
  const speed = Math.max(-9, Math.min(9, r.omega * radius));
  return [speed * Math.cos(r.angle), speed * Math.sin(r.angle)];
}
const side = (g, i) => (i === g.fire ? -1 : 1);
export const canRelease = (r) =>
  !!r && r.omega < 0 && r.angle < -0.08 && r.angle > -0.65;
export function gallerySolids(a, add) {
  const g = a.dock?.gallery;
  if (!activeGallery(a.dock) || escaping(g)) return;
  for (const k of [-1, 1]) {
    const h = level * (k < 0 ? 1 : g.rotation / 100);

    add("towerRamp" + k, 5 * k, -7, 6, 2.65, h / 2, 0.19, (k * h) / 6);
    add("towerDeck" + k, landing * k, -8.5, 2.1, 5.65, h, 0.24);
  }
  if (g.phase === "cross") add("towerWalk", 0, -10, 16, 2.24, level, 0.22);
}
function high(p, k, z = -7) {
  return (
    p.floor?.startsWith("tower") &&
    p.y > level - 0.27 &&
    Math.hypot(p.x - k * landing, p.z - z) < 1.17
  );
}
export function atGalleryControl(g, p) {
  return g.phase !== "cross" && high(p, side(g, p.seat));
}
export function marker(g, p) {
  const k = side(g, p.seat);
  if (g.phase === "cross" && p.y > level - 0.26) {
    if (p.z > -9.12) return [Math.sign(p.x) * landing, -10];
    return [-k * landing, -10];
  }
  if (p.z > -3) return [0, p.z > 3 && Math.abs(p.x) > 1.6 ? 5 : -4];
  if (p.y < 0.2 && (Math.abs(p.z + 7) > 1 || p.x * k < 0))
    return [k * 1.65, -7];
  return [k * landing, -7];
}
function phase(a, name, signal, event) {
  const g = a.dock.gallery;
  g.phase = name;
  g.age = 0;
  if (event) signal(a, event);
}
export function galleryTick(a, P, K, signal, ride) {
  const d = a.dock,
    g = d.gallery,
    F = P[g.fire],
    W = P[1 - g.fire],
    fire = K[F.seat],
    water = K[W.seat];
  g.age++;
  g.held = 0;
  for (const p of P) p.crank = 0;
  function grip(p) {
    g.held |= 1 << p.seat;
    p.crank = 12 + 10 * Math.sin(a.age * 0.12);
    p.heading = Math.PI;
  }
  if (g.phase === "stairs") {
    if (high(F, -1) && fire.use) {
      grip(F);
      g.rotation++;
      if (g.rotation === 100) phase(a, "wash", signal, "stairLock");
      return true;
    }
  } else if (g.phase === "wash") {
    if (high(W, 1) && water.use) {
      grip(W);
      g.wash = Math.min(90, g.wash + 1);
    } else g.wash = Math.max(0, g.wash - 1);
    if (g.wash === 90) {
      g.symbol = 0;
      g.target = 1 + ((Number(!!d.pennant) + g.fire) % 2);
      phase(a, "match", signal, "cleanLens");
    }
  } else if (g.phase === "match") {
    if (high(F, -1) && fire.press && (!g.turnAt || a.age - g.turnAt >= 8)) {
      g.turnAt = a.age;
      grip(F);
      g.symbol = (g.symbol + 1) % 3;
      signal(a, "glassTurn");
    }

    if (high(W, 1) && high(F, -1) && water.press) {
      if (g.symbol === g.target) phase(a, "dry", signal, "focused");
      else {
        g.errors = (g.errors || 0) + 1;
        signal(a, "wrongLens");
      }
    }
  } else if (g.phase === "dry") {
    if (high(F, -1) && high(W, 1) && fire.use && !water.use) {
      grip(F);
      g.dry++;
    } else g.dry = Math.max(0, g.dry - 1);
    if (g.dry === 65) {
      phase(a, "cross", signal, "walkOpen");
      return true;
    }
  } else if (g.phase === "cross") {
    if (high(F, 1, -10) && high(W, -1, -10)) {
      phase(a, "optics", signal, "swapWalk");
      for (const p of P)
        ride(p, "descent", -side(g, p.seat) * 4, 0, -10, 50, 0.72);
      return true;
    }
  }
  return false;
}
export function startEscape(a, P, ride) {
  const g = a.dock.gallery;
  g.escape = true;
  g.phase = "raise";
  g.age = 0;
  g.canvas = 0;
  g.tension = 0;
  g.held = 0;
  for (const p of P)
    ride(p, "gallery", p.seat === g.fire ? 5.3 : -2, 4.1, -13, 72, 0);
}
export function escapeTick(a, P, K, signal, ride) {
  const g = a.dock.gallery,
    F = P[g.fire],
    W = P[1 - g.fire],
    f = K[F.seat],
    w = K[W.seat];
  if (
    ["tension", "swing", "air", "net"].includes(g.phase) &&
    (W.y < -0.3 || W.z > -3)
  ) {
    Object.assign(W, {
      x: -3.6,
      y: 0.02,
      z: -13,
      vx: 0,
      vy: 0,
      vz: 0,
      ride: null,
      floor: "far",
    });
  }
  ++g.age;
  if (g.phase === "raise" && g.age >= 72)
    phase(a, "crack", signal, "woodCrack");
  else if (g.phase === "crack") {
    g.canvas = Math.min(45, g.canvas + (f.use ? 1 : 0));
    if (g.age >= 95 && g.canvas === 45) phase(a, "jump", signal, "canvas");
    else if (g.age >= 210) {
      g.cracks = (g.cracks || 0) + 1;
      phase(a, "catchNet", signal, "brokenFloor");
      ride(W, "gallery", -2, 4.1, -13, 85, 0);
    }
  } else if (g.phase === "catchNet" && g.age >= 85) {
    g.canvas = 0;
    phase(a, "crack", signal, "woodCrack");
  } else if (g.phase === "jump" && (w.jump || w.press)) {
    phase(a, "drop", signal, "drop");
    ride(W, "gallery", -3.6, 0, -13, 53, 1.34);
  } else if (g.phase === "drop" && g.age >= 53) {
    W.ride = null;
    W.y = 0.02;
    phase(a, "tension", signal, "braceRope");
  } else if (g.phase === "tension") {
    const ready = W.floor && Math.hypot(W.x + 3.6, W.z + 13) < 1.35 && w.use;
    g.tension = Math.max(0, Math.min(48, g.tension + (ready ? 1 : -2)));
    W.crank = ready ? 12 : 0;
    if (ready) W.heading = Math.PI / 2;
    if (g.tension === 48 && (f.press || f.jump)) {
      g.assist = false;
      phase(a, "swing", signal, "swing");
      Object.assign(F.ride, {
        angle: Math.acos((anchorY - 4.1 - 1.33) / radius),
        omega: 0,
        armed: false,
      });
    }
  } else if (g.phase === "swing") {
    const r = F.ride;
    g.assist = !!w.use && r.angle < 0.25 && r.angle > -0.74 && r.omega < 0;
    g.window = canRelease(r);
    W.crank = g.assist ? 18 : 0;
    if (!f.use && !f.press) r.armed = true;
    if (r.armed && f.press) {
      [r.dx, r.dy] = releaseVelocity(r);
      phase(a, "air", signal, "releaseLine");
    } else if (g.age > (g.misses >= 2 ? 216 : 136))
      phase(a, "net", signal, "safetyNet");
  } else if (g.phase === "air" && F.y <= 0.08) {
    if (F.x <= -1.25 && F.x >= -6.9) {
      F.ride = null;
      F.y = 0.02;
      F.vx = F.vy = 0;
      phase(a, "clear", signal, "safeQuay");
    } else phase(a, "net", signal, "safetyNet");
  }
  if (g.phase !== "swing" && g.phase !== "tension") W.crank = 0;
  if (g.phase === "net" && g.age === 0) {
    g.misses++;
    ride(F, "gallery", 5.3, 4.1, -13, 55, 1.75);
  } else if (g.phase === "net" && g.age >= 55)
    phase(a, "tension", signal, "braceRope");
}
export function galleryMove(a, p) {
  const r = p.ride,
    g = a.dock.gallery;
  if (g.phase === "catchNet" && p.seat !== g.fire) {
    p.y = 4.1 - 3.46 * Math.sin((Math.PI * g.age) / 85);
    return;
  }
  if (g.phase === "swing") {
    const dt = (g.assist ? 0.54 : g.misses >= 2 ? 0.64 : 1) / 60;
    r.omega -= (22 / radius) * Math.sin(r.angle) * dt;
    r.angle += r.omega * dt;
    p.x = pivot + radius * Math.sin(r.angle);
    p.y = anchorY - radius * Math.cos(r.angle) - 1.33;
    p.heading = -Math.PI / 2;
  } else if (g.phase === "air") {
    r.dy -= 22 / 60;
    p.x += r.dx / 60;
    p.y = Math.max(0, p.y + r.dy / 60);
  } else {
    const u = Math.min(1, ++r.age / r.len),
      v = u * u * (3 - 2 * u);
    p.x = r.from[0] + (r.x - r.from[0]) * v;
    p.y = r.from[1] + (r.y - r.from[1]) * v + 4 * r.h * u * (1 - u);
    p.z = r.from[2] + (r.z - r.from[2]) * v;
  }
}

const runes = ["Halka", "Üçgen", "Yıldız"];
export function galleryHint(g, p, key) {
  const i = p.seat,
    hot = g.fire === i,
    k = side(g, i);
  if (!escaping(g)) {
    const target = marker(g, p);
    if (p.z > -3) return [target, "Köprüden fenere geç"];
    if (g.phase === "cross")
      return [
        target,
        high(p, -k, -10)
          ? "Eşini bekle"
          : p.z > -9.12
            ? "Üst geçide çık"
            : "Karşı balkona geç",
      ];
    if (!high(p, k)) {
      if (!hot && g.phase === "stairs")
        return [[1.7, -7], "Eşin merdiveni açacak"];
      return [
        target,
        hot ? "Soldaki iç galeriye çık" : "Sağdaki dış galeriye çık",
      ];
    }
    if (g.phase === "stairs")
      return [
        target,
        hot ? key + " tut · Merdiveni çevir" : "Basamaklar açılıyor",
      ];
    if (g.phase === "wash")
      return [target, hot ? "Mercekteki kiri izle" : key + " tut · Camı yıka"];
    if (g.phase === "match")
      return [
        target,
        hot
          ? key +
            " bas · " +
            runes[g.symbol] +
            " · " +
            (g.errors >= 2 ? "Hedef " + runes[g.target] : "Eşine sor")
          : runes[g.target] + " · Eşleşince " + key + " bas",
      ];
    return [
      target,
      hot ? key + " tut · Çerçeveyi kurut" : "Suyu bırak · Mercekte bekle",
    ];
  }
  if (!hot && g.phase === "tension")
    return [[-3.6, -13], key + " tut · Halatı ger"];
  const tasks = {
    raise: ["Fener sizi yukarı çekiyor", "Fener sizi yukarı çekiyor"],
    crack: [key + " tut · Brandayı aç", "Çatlağı izle · Brandayı bekle"],
    catchNet: ["Ağ tuttu · Tekrar dene", "Ağ seni geri kaldırıyor"],
    jump: ["Brandayı sabitledin", key + " bas · Brandaya atla"],
    drop: ["İnişi izle", "Alt makaraya iniyorsun"],
    tension: [
      g.tension === 48
        ? key + " bas · Halata atla"
        : "Halatın gerilmesini bekle",
      "",
    ],
    swing: [
      canRelease(p.ride)
        ? key + " BAS · Şimdi atla"
        : "Tuşu bırak · Sol yayı bekle",
      g.window ? "Şimdi! · Freni bırakma" : key + " tut · Salınımı yavaşlat",
    ],
    air: ["İnişe hazırlan", "İniş alanını boş tut"],
    net: ["Ağ tuttu · Salınımı tekrarla", "Makarada kal"],
  };
  return [null, tasks[g.phase]?.[hot ? 0 : 1] || ""];
}
export function galleryCard(g, i, card) {
  const hot = g.fire === i;
  const data = {
    stairs: ["Dönen merdiven", g.rotation / 100],
    wash: ["Tuzlu mercek", g.wash / 90],
    match: [hot ? "Mercek" : "Yansıma", null],
    dry: ["Isıl kilit", g.dry / 65],
    cross: ["Üst geçit", null],
    raise: ["Fener asansörü", g.age / 72],
    crack: ["Kırılan galeri", g.canvas / 45],
    catchNet: ["Emniyet ağı", g.age / 85],
    jump: ["Kurtarma brandası", 1],
    drop: ["Alt rıhtım", g.age / 53],
    tension: ["Makara", g.tension / 48],
    swing: ["Salınım", null],
    air: ["Serbest uçuş", null],
    net: ["Emniyet ağı", g.age / 55],
  }[g.phase];
  return card(
    2,
    data[0],
    g.phase === "crack"
      ? "Çöküş " + Math.ceil((210 - g.age) / 60) + " sn"
      : hot
        ? "Ateş"
        : "Su",
    data[1],
    null,
    g.phase === "crack" || g.phase === "swing",
  );
}
