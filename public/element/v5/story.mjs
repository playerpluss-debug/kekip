import { orchard, land, returnHome, advance as rootTick } from "./roots.mjs";
import { enterTide, tideTick, terrain, place } from "./tide.mjs";
import {
  gardenDeck,
  gardenTick,
  spawn,
  bends,
  winds,
  seeds,
} from "./garden.mjs";
// Positions, moving decks and interaction rules are shared by both runtimes.
// A scene change is also a checkpoint. No client supplies its own progress.
export const titles = [
  "İlk randevu",
  "Kırılan iskele",
  "İki katlı savak",
  "Yelkovan değirmeni",
  "Akıntıya karşı",
  "Fener merdiveni",
  "Son kare",
  "Yarın",
];
export const lines = [
  [
    "Gece · İlk randevumuzda düşürdüğün makine şu şamandırada mı?",
    "Gölge · Sen elimi tutunca başka neyi bırakabilirdim?",
  ],
  [
    "Gölge · Son karede biz varız. Fenerde.",
    "Gece · Ama oraya hiç gitmedik ki… Tahtalar kırılıyor!",
  ],
  [
    "Gece · Alttaki kol sende. Yukarıdan seni geçiririm.",
    "Gölge · Tamam sevgilim. Bu kez elimi bırakabilirsin.",
  ],
  [
    "Gölge · Değirmen durmuş. Kürekleri beraber çevirelim.",
    "Gece · Su yolu açılırsa tekneyi kurtarabiliriz.",
  ],
  [
    "Gece · Kayaları sen söyle, ben dümeni tutarım.",
    "Gölge · Bu defa makine bende kalmasın.",
  ],
  [
    "Gölge · Fotoğraftaki ışık şu pencereden geliyor.",
    "Gece · Her katta bir ayna var. Işığı yukarı taşıyalım.",
  ],
  [
    "Gece · Aynı yerde duralım. Zamanlayıcıyı sen kur.",
    "Gölge · Şimdi elini tutabilir miyim?",
  ],
  [
    "Gece · Fotoğrafta eksik olan şeyi buldum.",
    "Gölge · Ne?     Gece · Çektikten sonra attığın o kahkaha.",
  ],
];
const side = (i) => (i ? 1 : -1);
const PI = Math.PI;
export function selectable(mode, chapter = 12) {
  return (mode === 7 || mode === 8) && chapter === 12;
}
// Retain the historical simulation and save format separately from public entry.
function validScene(mode, chapter) {
  if (mode === 9 || mode === 10) return chapter === 18;
  return (
    Number.isInteger(chapter) &&
    (mode === 7 || mode === 8
      ? chapter >= 12 && chapter <= 16
      : mode === 3 || mode === 4
        ? chapter >= 0 && chapter <= 6
        : (mode === 5 || mode === 6) && chapter >= 8 && chapter <= 10)
  );
}
export function story(s, fire = 0, start = null) {
  s.tale = { chapter: 0, fire: fire % 2, joke: false, started: s.t };
  if (fire === 6 || fire === 7) return orchard(s, start);
  const chapter = validScene(fire + 3, start?.chapter)
    ? start.chapter
    : fire >= 4
      ? 12
      : fire >= 2
        ? 8
        : 0;
  if (chapter >= 12) {
    enterTide(s, chapter);
    return s;
  }
  if (chapter >= 8) s.tale.gardenStart = s.t;
  begin(s, chapter);
  const count =
    limit[chapter] ?? [bends.length, winds.length, seeds.length][chapter - 8];
  if (Number.isInteger(start?.step) && start.step > 0 && start.step < count) {
    s.tale.step = start.step;
    s.solids = deck(s.tale);
    for (const p of s.players) reset(s, p);
  }
  return s;
}
function begin(s, n) {
  const a = s.tale;
  Object.assign(a, {
    chapter: n,
    step: 0,
    phase: 0,
    charge: 0,
    age: 0,
    clock: 0,
    miss: 0,
    boat: 0,
    aim: 0,
    cleared: false,
    spoken: 0,
    swap: 0,
    marks: [0, 0],
    locks: [0, 0],
  });
  if (n === 7) {
    a.elapsed = s.t - a.started;
    return;
  }
  if (n === 8) a.gardenStart = s.t;
  s.solids = deck(a);
  for (const p of s.players) reset(s, p);
}
export const limit = [1, 6, 5, 10, 20, 8, 1, 1];
export const driver = (a) => (a.fire + Math.floor(a.step / 4)) % 2;
export const lane = (a) =>
  [-1, 1, 0, 1, -1, 0, -1, 1, 0, -1, 1, -1, 0, 1, 0, -1, 1, 0, -1, 0][a.step];
export const target = (a) =>
  [1, -1, 1, 0, 1, -1, 0, -1, 1, 0, -1, 0, 1, -1, 1, 0, -1, 1, 0, -1][a.step];
export const helmsman = (a) => (a.step + a.fire) % 2;
const pierX = [0, -4, 1, 5, 0, -5, 0];
function dock(a, k, i) {
  const high = i === 0 ? 3.8 : 0;
  return a.chapter === 1
    ? [pierX[k] + side(i) * 1.3, 0, 18 - 6 * k]
    : [side(i) * 5, high, 17 - 7 * k];
}
export function station(a, i) {
  const n = a.chapter,
    k = a.step;
  if (n === 0) return [side(i) * 1.15, 0, 6];
  if (n === 1 || n === 2) {
    const first = helmsman(a),
      moving = a.phase ? first : 1 - first;
    const [x, y, z] = dock(a, k + (a.phase || i === moving ? 1 : 0), i);
    if (n === 2 && i === moving && a.charge < 300)
      return [x, y, z + 7 - 2.35 - (a.charge / 300) * 2.3];
    return [x, y, z];
  }
  if (n === 3)
    return [
      side(i) * 5 + [0, 3, -3, 2, -2, 3, 0, -3, 3, -2][(k + 4 * i) % 10],
      i * 1.4,
      [-2, 3, 0, -3, 2][(k * 2 + i) % 5],
    ];
  if (n === 4) return [a.boat + side(i), 0, 6];
  if (n === 5) {
    const angle = (k * PI) / 2 + i * PI;
    return [Math.sin(angle) * 5, k * 1.2, Math.cos(angle) * 5];
  }
  return [side(i) * 0.85, 0, 1];
}
export function deck(a) {
  if (a.chapter === 18) return land(a);
  if (a.chapter >= 12) return terrain(a);
  if (a.chapter >= 8) return gardenDeck(a);
  const out = [];
  function add(id, x, y, z, w, d, h = 0.4) {
    out.push({ id, x, y, z, w, d, h, slope: 0 });
  }
  const n = a.chapter,
    k = a.step;
  if (n === 0) add("home", 0, 0, 10, 12, 16);
  if (n === 1) {
    for (let j = k; j <= 6; j++)
      add("pier" + j, pierX[j], 0, 18 - 6 * j, 9, 3.3);
    if (a.phase || a.charge >= 90)
      add("plank", (pierX[k] + pierX[k + 1]) / 2, 0, 15 - 6 * k, 4.4, 2.72);
  }
  if (n === 2) {
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j <= 5; j++)
        add("dock" + i + "-" + j, ...dock(a, j, i), 5, 3.2);
      const rider = a.phase ? helmsman(a) : 1 - helmsman(a);
      const [x, y, z] = dock(a, k, i);
      add(
        "lift" + i,
        x,
        y,
        z - 2.35 - (i === rider ? (a.charge / 300) * 2.3 : 2.3),
        3,
        1.55,
      );
    }
  }
  if (n === 3)
    for (let i = 0; i < 2; i++)
      add("bank" + i, side(i) * 5, i * 1.4, 0, 9.6, 10);
  if (n === 4) add("boat", a.boat, 0, 6, 5, 5);
  if (n === 5) {
    add("ring", 0, k * 1.2, 0, 14, 14);
    add("shaft", 0, 16, 0, 4, 4, 16);
  }
  if (n >= 6) add("top", 0, 0, 0, 13, 11);
  return out;
}
export function reset(s, p) {
  if (s.tale.chapter === 18) return returnHome(s, p);
  if (s.tale.chapter >= 12) {
    s.tale.falls++;
    place(s.tale, p);
    return;
  }
  const a = s.tale,
    i = p.seat,
    n = a.chapter;
  let [x, y, z] = [side(i) * 1.5, 0, 14];
  if (n === 1 || n === 2)
    [x, y, z] = dock(a, a.step + (a.phase && i !== helmsman(a) ? 1 : 0), i);
  if (n === 3) [x, y, z] = [side(i) * 5, i * 1.4, 4];
  if (n === 4) [x, y, z] = station(a, i);
  if (n === 5) [x, y, z] = [side(i) * 5, a.step * 1.2, 4];
  if (n >= 6) [x, y, z] = [side(i) * 3, 0, 3];
  if (n >= 8) [x, y, z] = spawn(a, i);
  const b = s.solids.find(
    (b) =>
      Math.abs(x - b.x) <= b.w / 2 &&
      Math.abs(z - b.z) <= b.d / 2 &&
      Math.abs(y - b.y) < 0.01,
  );
  Object.assign(p, {
    x,
    y,
    z,
    floor: b?.id || null,
    vx: 0,
    vy: 0,
    vz: 0,
    land: 0,
    buffer: 0,
    grace: 6,
    heading: n === 6 || n === 7 || n === 11 ? 0 : PI,
    scene: n,
    power: 0,
    dash: 0,
    cooldown: 0,
    pulse: 0,
    aerial: false,
  });
}
export function near(p, pos, r = 1.13) {
  return (
    !!p.floor &&
    Math.abs(p.y - pos[1]) < 0.28 &&
    Math.hypot(p.x - pos[0], p.z - pos[2]) <= r
  );
}
function advance(s) {
  const a = s.tale;
  if (a.chapter === 1) {
    a.broken = s.t;
    a.brokenX = pierX[a.step];
    a.brokenZ = 18 - 6 * a.step;
  }
  if (++a.step >= limit[a.chapter]) return begin(s, a.chapter + 1);
  a.phase = a.clock = a.charge = 0;
  a.marks = [0, 0];
  a.cleared = false;
  a.locks = [0, 0];
  s.solids = deck(a);
  if (a.chapter === 5) for (const p of s.players) p.y = a.step * 1.2;
}
export const cycle = (a) =>
  a.chapter === 3 ? 540 : a.chapter === 4 ? 540 : 420;
export function adventure(s, inputs) {
  const a = s.tale,
    n = a.chapter,
    P = s.players;
  const keys = P.map((_, i) => inputs[i] || {});
  if (n === 18) return rootTick(s, keys);
  if (n >= 12) return tideTick(s, keys);
  if (n >= 8) return gardenTick(s, keys, begin);
  if (n === 7) {
    a.age++;
    if (a.age > 90) {
      keys.forEach((k, i) => {
        if (k.press) a.locks[i] = 1;
      });
      if (a.locks.every(Boolean)) {
        begin(s, 8);
        return [{}, {}];
      }
    }
    for (const p of P) {
      p.heading = 0;
      p.vx = p.vz = 0;
    }
    return [{}, {}];
  }
  a.age++;
  if (a.miss) a.miss--;
  if (a.swap) a.swap--;
  if (!a.swap && keys.some((k) => k.swap) && n !== 4) {
    a.fire = 1 - a.fire;
    a.swap = 36;
    if (n === 1 || n === 2) {
      a.charge = 0;
      a.phase = 0;
      s.solids = deck(a);
      P.forEach((p) => reset(s, p));
    }
  }
  const on = P.map((p, i) => near(p, station(a, i)));
  if (n === 0 || n === 6) {
    if (n === 6)
      for (const p of P) if (on[p.seat] && keys[p.seat].use) p.heading = 0;
    if (n === 0 && P.some((p, i) => near(p, [4, 0, 12]) && keys[i].press)) {
      a.joke = true;
      a.spoken = 300;
    }
    if (a.spoken) a.spoken--;
    a.charge = on.every(Boolean) && keys.every((k) => k.use) ? a.charge + 1 : 0;
    if (a.charge >= (n === 0 ? 90 : 180)) {
      begin(s, n + 1);
      return [{}, {}];
    }
  } else if (n === 1 || n === 2) {
    const h = a.phase ? 1 - helmsman(a) : helmsman(a),
      r = 1 - h;
    const hold = on[h] && keys[h].use;
    const old = a.charge;
    if (n === 1) {
      if (!a.phase) a.charge = hold ? Math.min(90, a.charge + 1) : 0;
      else a.charge = 90;
      if (old !== a.charge) s.solids = deck(a);
    } else {
      const passenger = P[r];
      if (hold && passenger.floor === "lift" + r)
        a.charge = Math.min(300, a.charge + 1);
      else if (
        !hold ||
        (!on[r] && passenger.floor !== "lift" + r && a.charge < 300)
      )
        a.charge = Math.max(0, a.charge - 3);
      if (old !== a.charge) {
        if (passenger.floor === "lift" + r)
          passenger.z -= ((a.charge - old) * 2.3) / 300;
        s.solids = deck(a);
      }
    }
    if (
      hold &&
      on[r] &&
      (n === 1 || P[r].floor === "dock" + r + "-" + (a.step + 1)) &&
      keys[r].use &&
      a.charge >= (n === 1 ? 90 : 300)
    ) {
      if (a.phase) advance(s);
      else {
        a.phase = 1;
        a.charge = 0;
        s.solids = deck(a);
      }
      return [{}, {}];
    }
  } else if (n === 4) {
    const i = driver(a),
      gun = 1 - i;
    a.boat = Math.max(
      -7,
      Math.min(
        7,
        a.boat +
          (keys[i].x || 0) * 0.085 +
          (a.step >= 8 ? 0.023 * Math.sin(a.clock / 48 + a.step) : 0),
      ),
    );
    a.aim = Math.max(-1, Math.min(1, a.aim + (keys[gun].x || 0) * 0.035));
    a.clock++;
    if (a.clock >= 240 && keys[gun].press && Math.abs(a.aim - target(a)) < 0.38)
      a.cleared = true;
    if (a.clock >= cycle(a)) {
      if (a.cleared && Math.abs(a.boat - 5 * lane(a)) < 1.95) advance(s);
      else {
        a.miss = 100;
        a.clock = 0;
        a.cleared = false;
      }
    }
    if (a.chapter === 4) {
      s.solids = deck(a);
      P.forEach((p) => reset(s, p));
    }
    return [{}, {}];
  } else {
    // The wheel only turns under joint pressure. A release at the bell latches each pawl.
    const brake = helmsman(a);
    if (n === 3 && a.clock === 180 && !a.marks[brake]) {
      if (!keys[brake].use && keys[1 - brake].use) a.marks[brake] = 1;
    } else if (n === 3 && a.clock === 360 && !a.marks[1 - brake]) {
      if (!keys[1 - brake].use && keys[brake].use) a.marks[1 - brake] = 1;
    } else if (on.every(Boolean) && keys.every((k, i) => k.use || a.locks[i]))
      a.clock++;
    if (a.clock >= cycle(a) - 90) {
      for (let i = 0; i < 2; i++) if (on[i] && !keys[i].use) a.locks[i] = 1;
      if (a.locks.every(Boolean) && on.every(Boolean)) {
        advance(s);
        return [{}, {}];
      }
    }
    if (!on.every(Boolean)) {
      a.clock = 0;
      a.locks = [0, 0];
      a.marks = [0, 0];
    }
  }
  return keys;
}
