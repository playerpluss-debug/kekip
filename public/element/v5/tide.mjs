import { goal as relayGoal } from "./relay.mjs";
import {
  activeGallery,
  escaping,
  newGallery,
  gallerySolids,
  galleryTick,
  startEscape,
  escapeTick,
  galleryMove,
  atGalleryControl,
} from "./gallery.mjs";
import {
  working,
  heights,
  newGate,
  platforms,
  sluiceTick,
  shore,
} from "./sluice.mjs";
import { winchTick, at, bells } from "./winch.mjs";
import { floating, overboard, tether } from "./lifeline.mjs";
import { wishTick } from "./wish.mjs";
import { flight, flightTime, plate } from "./launch.mjs";
import {
  unveiling,
  haul,
  cleats,
  boatZ,
  dockState,
  stations,
  dockTick,
  signal,
  near,
} from "./dock.mjs";
import { board, sail, charge } from "./passage.mjs";
// Authoritative simulation. A client supplies movement and action edges only.
export const chapters = [
  "Kopuk halat",
  "Cam mağara",
  "Çam boğazı",
  "Kırık mühür",
  "Gelgit Bekçisi",
  "Gün doğumu",
];
export const lines = [
  [
    "Gece · Yıl dönümümüzde fener yine sönmüş, sevgilim.",
    "Gölge · İki kez çekince yanardı. Üçüncüde elimi tutmuştun.",
  ],
  [
    "Gölge · Şelalenin arkasında bir geçit var.",
    "Gece · Önce sen çık. Kayarsam beni yakala.",
  ],
  [
    "Gece · Ağaçların arasından bir ses geliyor…",
    "Gölge · Arkana bakma sevgilim, dalga geliyor!",
  ],
  [
    "Gölge · Kilidi ne ateş ne de su açtı.",
    "Gece · İkimiz de tek başımıza denedik. Bir de birlikte itelim.",
  ],
  [
    "Gece · Bekçi fenerin ışığını göğsünde saklıyor.",
    "Gölge · Sen kabuğu ısıt. Ben buharla çatlatırım.",
  ],
  [
    "Gölge · İlk randevuyu yeniden yaşamak için epey yol geldik.",
    "Gece · Bir dahakine kahveyi ben getiririm. Sen de dalgaları evde bırak.",
  ],
];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const distance = (p, x, z) => Math.hypot(p.x - x, p.z - z);
export function terrain(a) {
  if (a.skiff) return [];
  const out = [],
    n = a.chapter;
  function add(id, x, z, w, d, y = 0, h = 0.65, slope = 0) {
    out.push({ id, x, y, z, w, d, h, slope });
  }
  if (n === 12) {
    add("jetty", 0, 11, 14, 14);
    add("pierWest", -10, 11, 6, 5);
    add("far", 0, -9, 15, 14);
    platforms(a, stations, add);
    gallerySolids(a, add);
    if (a.gate) add("planks", 0, 1, 4, 6);
  } else if (n === 13) {
    add("inlet", 0, 14, 14, 8);
    add("pool", 0, 0, 25, 20, -1.25);
    add("bank", 0, -14, 16, 8, 2, 4);
    add("islet", -9, 1, 4, 4, 0.1, 1.8);
    add("rock", 1, 0, 5, 5, 3, 5);
  } else if (n === 14) {
    add("launch", 0, 13, 16, 10);
    add("trail", 0, -13, 14, 24);
    for (const [i, x] of [-3, 3, -3].entries())
      add("bark" + i, x, -6 - i * 6, 8, 1, 2.6, 3);
  } else if (n === 15) {
    add("fort", 0, 1, 22, 34);
    if (!a.gate) add("seal", 0, -8, 22, 1.2, 5, 6);
  } else add("court", 0, 0, 24, 26);
  return out;
}
export function place(a, p) {
  const n = a.chapter,
    side = p.seat ? 1 : -1;
  Object.assign(p, {
    x: side * 1.3,
    y: 0,
    z: n >= 16 ? 8 : 14,
    heading: n === 17 ? 0 : Math.PI,
    scene: n,
    floor: { 12: "jetty", 13: "inlet", 14: "launch", 15: "fort" }[n] || "court",
    vx: 0,
    vy: 0,
    vz: 0,
    dash: 0,
    power: 0,
    cooldown: 0,
    pulse: 0,
    buffer: 0,
    grace: 6,
    land: 0,
    aerial: false,
    ride: null,
    crank: 0,
    pitch: 0,
    hp: 4,
    safe: 0,
    strike: 0,
    swim: false,
    slide: 0,
  });
}
export function enterTide(s, n) {
  const prev = s.tale;
  s.tale = {
    chapter: n,
    age: 0,
    step: 0,
    phase: 0,
    clock: 0,
    fire: prev.fire,
    started: prev.started,
    found: prev.found || 0,
    falls: prev.falls || 0,
    carry: -1,
    gate: false,
    lock: 0,
    fill: 0,
    contact: [],
    shield: 0,
    wave: 25,
    stone: 9,
    velocity: 0,
    opening: 0,
    hits: [0, 0],
    enemies: n === 15 ? [-5, 5].map((x) => ({ x, z: 3, hp: 3 })) : [],
    boss: 6,
    warning: null,
    beam: 0,
    beat: 0,
    flash: 0,
    swap: 0,
  };
  if (n === 12) s.tale.dock = dockState();
  s.solids = terrain(s.tale);
  for (const p of s.players) place(s.tale, p);
}
export function anchor(i) {
  return i ? 3 : -3;
}
export function relic(n) {
  return { 12: [-11, 11], 13: [-10, 1], 14: [5, -22] }[n];
}
export function rescued(s, i) {
  const p = s.players[i],
    q = s.players[1 - i];
  return (
    !p.ride &&
    !!p.floor &&
    (!q.ride || floating(q)) &&
    !q.floor &&
    (q.vy < 0 || floating(q)) &&
    q.y < p.y - 0.2 &&
    q.y > p.y - 2.4 &&
    (distance(q, p.x, p.z) < 5 ||
      (s.tale.chapter === 12 && distance(q, p.x, p.z) === 5))
  );
}
function ride(p, kind, x, y, z, len, h) {
  p.ride = { kind, x, y, z, len, h, age: 0, from: [p.x, p.y, p.z] };
  p.floor = null;
  p.power = p.dash = p.pulse = p.vx = p.vy = p.vz = 0;
  p.aerial = false;
}
function travel(p) {
  const r = p.ride,
    t = ++r.age / r.len,
    [x, y, z] = r.from;
  const u = r.long
    ? t * t * (3 - 2 * t)
    : r.kind === "rope"
      ? 0.5 - 0.5 * Math.cos(Math.PI * t)
      : t;
  p.x = x + (r.x - x) * u;
  p.z = z + (r.z - z) * u;
  p.y = y + (r.y - y) * u + r.h * 4 * u * (1 - u);
  if (r.kind === "rope") p.y = 7 - Math.sqrt(6.9 ** 2 - (p.z - 3.5) ** 2);
  if (t >= 1) {
    p.ride = null;
    p.y = r.y + 0.025;
  }
}
function hurt(a, p) {
  if (p.safe || p.ride) return;
  p.safe = 80;
  p.hp--;
  a.flash = 12;
  if (p.hp <= 0) {
    a.falls++;
    p.deaths++;
    place(a, p);
    p.safe = 120;
  }
}
export function threat(a, p) {
  const w = a.warning;
  if (!w) return false;
  if (w.type === 0) return distance(p, w.x, w.z) < 3.3;
  if (w.type === 1) return Math.abs(p.x - w.x) < 2.4;
  return p.y < 0.85;
}
export function tideTick(s, input) {
  const a = s.tale,
    n = a.chapter,
    P = s.players,
    K = P.map((_, i) => input[i] || {});
  a.age++;
  if (
    n === 12 &&
    a.age < 90 &&
    K.some((k) => k.jump || k.press || Math.hypot(k.x || 0, k.z || 0) > 0.2)
  )
    a.dock.freeLook = true;
  if (n === 17 || (a.age < 90 && !a.dock?.freeLook)) return [{}, {}];
  for (const key of ["flash", "beam", "swap"]) if (a[key]) a[key]--;
  for (const p of P) {
    if (p.safe) p.safe--;
    if (p.strike) p.strike--;
    p.swim = p.floor === "pool";
    if (p.slide) p.slide--;
  }
  if (a.dock?.boarding) {
    if (++a.dock.boarding >= 49) {
      a.dock.boarding = 0;
      a.dock.pulling = [];
      board(s);
    }
    return [{}, {}];
  }
  if (a.skiff) {
    if (!a.finished && sail(s, K)) {
      if (s.singleChapter) a.finished = true;
      else enterTide(s, 13);
    }
    return [{}, {}];
  }
  if (
    !a.swap &&
    !activeGallery(a.dock) &&
    (!working(a.dock) || a.dock.sluice.stage === "prime") &&
    K.some((k) => k.swap) &&
    a.carry < 0 &&
    !P.some((p) => p.ride)
  ) {
    a.fire = 1 - a.fire;
    a.swap = 35;
    a.hits = [0, 0];
  }
  const both = (fn) => P.every((p) => !!p.floor && fn(p));
  const next = () => {
    enterTide(s, n + 1);
    return [{}, {}];
  };
  if (n === 12 && !escaping(a.dock.gallery)) overboard(s, K);
  charge(a, P, K);
  const star = relic(n);
  if (star && P.some((p) => p.floor && distance(p, ...star) < 1.45))
    a.found |= 1 << (n - 12);
  for (let i = 0; i < 2; i++) {
    if ((rescued(s, i) || (n === 12 && tether(P[1 - i], P[i]))) && K[i].use) {
      const p = P[i];
      const q = P[1 - i];
      if (n === 12) {
        const b = s.solids.find((b) => b.id === p.floor);
        const side = p.x > b?.x ? -1 : 1;
        const x = b
          ? clamp(p.x + side * 1.35, b.x - b.w / 2 + 0.55, b.x + b.w / 2 - 0.55)
          : p.x;
        const z = b
          ? clamp(p.z, b.z - b.d / 2 + 0.55, b.z + b.d / 2 - 0.55)
          : p.z;
        p.heading = Math.atan2(q.x - p.x, q.z - p.z);
        const long = !!tether(q, p);
        q.heading = Math.atan2(p.x - q.x, p.z - q.z);
        ride(q, "save", x, p.y, z, long ? 64 : 44, long ? 2.05 : 1.65);
        q.ride.long = long;
        a.dock.rescueAt = a.age;
        a.dock.rescues = (a.dock.rescues || 0) + 1;
      } else ride(q, "save", p.x, p.y, p.z, 28, 1.2);
      a.beat++;
    }
  }
  if (n === 12) {
    wishTick(a, P, K, signal);
    winchTick(a, P, K, signal);
    const f = P[a.fire],
      w = P[1 - a.fire];
    if (
      !a.gate &&
      a.carry < 0 &&
      (!a.dock.rescueAt || a.age - a.dock.rescueAt > 60) &&
      a.dock.winch?.open &&
      !P.some((p) => at(p, bells)) &&
      both((p) => p.floor === "jetty") &&
      distance(f, w.x, w.z) < 2.2 &&
      K.every((k) => k.use)
    ) {
      a.carry = w.seat;
      a.dock.aim = 0;
      ride(w, "carry", 0, 0, 0, 20, 0);
      a.beat++;
    } else if (a.carry >= 0) {
      a.dock.aim = Math.max(
        -5,
        Math.min(5, (a.dock.aim || 0) + 0.085 * (K[w.seat].x || 0)),
      );
      if (!f.floor || f.z > 18) {
        w.ride = null;
        a.carry = -1;
      } else if (f.z <= 6.7 && Math.abs(f.x) < 3 && K[f.seat].press) {
        ride(w, "throw", a.dock.aim, 0, plate[1], flightTime, 4.6);
        f.pitch = 24;
        a.carry = -1;
        a.beat++;
      }
    }
    const d = a.dock;
    if (!a.gate && d.pins < 2 && both((p) => p.floor === "far")) {
      const back = P.find((p) => near(p, [0, -5]) && K[p.seat].press);
      if (back) ride(back, "return", 0, 0, 6, 48, 3);
    }
    if (w.ride?.kind === "throw") flight(a, w, f, K, signal);
    if (
      !d.sluice &&
      !a.gate &&
      !d.pins &&
      P.some((p) => p.floor === "far") &&
      P.some((p) => p.floor === "jetty")
    )
      d.sluice = newGate(shore(f));
    if (working(d)) {
      const g = d.sluice,
        prev = heights(g);
      for (const p of P) {
        p.crank = 0;
        if (p.pitch) p.pitch--;
      }
      sluiceTick(a, P, K, stations, signal);
      const now = heights(g);
      if (prev.some((h, i) => h !== now[i])) {
        for (const p of P) {
          const i = shore(p),
            [x, z] = stations[i];
          if (
            p.floor === "sluice" + i ||
            (!prev[i] &&
              p.floor &&
              Math.abs(x - p.x) < 1.62 &&
              Math.abs(z - p.z) < 1.21)
          ) {
            p.y += now[i] - prev[i];
            p.floor = now[i] ? "sluice" + i : i ? "far" : "jetty";
          }
        }
        s.solids = terrain(a);
      }
    } else if (activeGallery(d)) {
      if (escaping(d.gallery)) escapeTick(a, P, K, signal, ride);
      else if (galleryTick(a, P, K, signal, ride)) s.solids = terrain(a);
    } else {
      const lit = d.lit;
      if (dockTick(a, P, K)) {
        if (a.gate) d.gallery = newGallery(a.fire);
        s.solids = terrain(a);
      }
      if (!lit && d.lit && d.gallery) {
        d.gallery.fire = a.fire;
        startEscape(a, P, ride);
      }
    }
    if (d.lit && !activeGallery(d) && !unveiling(a) && haul(d, P, K)) {
      d.boarding = 1;
      signal(a, "depart");
      for (const p of P)
        ride(p, "board", p.seat ? 1 : -1, 0, boatZ(d), 48, 1.9);
      return [{}, {}];
    }
  } else if (n === 13) {
    for (const p of P) {
      if (p.swim && distance(p, -9, 1) < 3.1 && K[p.seat].use) {
        ride(p, "climb", -9, 0.1, 1, 40, 0.9);
        a.beat++;
      } else if (
        a.lock === 3 &&
        p.swim &&
        p.z < -8.4 &&
        Math.abs(p.x) < 7 &&
        K[p.seat].use
      ) {
        ride(p, "climb", p.x, 2, -11.6, 54, 1.4);
        a.beat++;
      }
    }
    if (a.lock === 3 && both((p) => p.floor === "bank" && p.z < -15))
      return next();
  } else if (n === 14) {
    for (const p of P) {
      if (
        p.floor === "launch" &&
        distance(p, anchor(p.seat), 9) < 2 &&
        K[p.seat].use
      ) {
        ride(p, "rope", anchor(p.seat), 0, -2, 75, 0);
        a.beat++;
      }
      if (p.floor === "trail" && K[p.seat].dash) p.slide = 23;
    }
    if (P.some((p) => p.floor === "trail")) a.clock = 1;
    if (a.clock) {
      a.wave -= 0.037;
      if (P.some((p) => p.z > a.wave) || a.wave < -26) {
        const falls = a.falls + 1;
        enterTide(s, n);
        s.tale.falls = falls;
        return [{}, {}];
      }
    }
    if (both((p) => p.z < -21)) return next();
  } else if (n === 15 || n === 16) {
    a.clock++;
    if (a.opening) a.opening--;
    for (const p of P) {
      if (p.floor && K[p.seat].use && !p.strike) {
        p.strike = 26;
        for (const e of a.enemies)
          if (e.hp && distance(p, e.x, e.z) < 4) {
            e.hp--;
            a.beat++;
          }
        if (n === 16 && distance(p, 0, -5) < 6.5) a.hits[p.seat] = a.clock;
      }
    }
    if (n === 15) {
      for (const [i, e] of a.enemies.entries()) {
        if (!e.hp) continue;
        const p = P[i],
          d = distance(p, e.x, e.z) || 1;
        e.x += ((p.x - e.x) / d) * 0.044;
        e.z = Math.max(-6, e.z + ((p.z - e.z) / d) * 0.044);
        if (d < 1.3 && p.y < 1) hurt(a, p);
      }
      if (!a.gate && a.enemies.every((e) => !e.hp)) {
        const force = P.filter(
          (p) =>
            p.floor &&
            Math.abs(p.x) < 2.7 &&
            p.z >= a.stone &&
            p.z < a.stone + 3.3 &&
            K[p.seat].use,
        ).length;
        a.velocity = clamp(
          a.velocity * 0.95 + (force === 2 ? -0.005 : 0.003),
          -0.067,
          0.027,
        );
        a.stone = clamp(a.stone + a.velocity, -6.4, 9);
        if (a.stone <= -6.39) {
          a.gate = true;
          a.beat++;
          s.solids = terrain(a);
        }
      }
      if (a.gate && both((p) => p.z < -12)) return next();
    } else {
      if (a.shield) return K;
      const phase = Math.floor((6 - a.boss) / 2);
      if (
        !a.warning &&
        !a.opening &&
        (phase === 2
          ? !a.beam || a.beam < 50
          : a.clock % (145 - phase * 23) === 1)
      ) {
        const p = P[(a.clock >> 6) % 2];
        a.warning = { type: phase, x: p.x, z: p.z, time: 72 - phase * 9 };
      }
      if (a.warning && --a.warning.time === 0) {
        if (
          phase === 2 &&
          P.every((p) => !threat(a, p) && !p.ride && distance(p, 0, -5) < 7)
        ) {
          a.opening = 90;
          a.hits = [0, 0];
          a.beat++;
        }
        for (const p of P) if (threat(a, p)) hurt(a, p);
        a.warning = null;
        a.flash = 10;
      }
      if (
        !a.beam &&
        (phase === 0 || P[0].x * P[1].x < 0) &&
        (phase !== 2 || a.opening) &&
        a.hits.every((v) => v > 0 && a.clock - v < 34) &&
        P.every((p) => distance(p, 0, -5) < 6.5)
      ) {
        a.hits = [0, 0];
        a.boss--;
        a.opening = 0;
        a.beam = 80;
        a.beat++;
        if (a.boss % 2 === 0) {
          a.shield = (6 - a.boss) / 2;
          a.warning = null;
          a.clock = 0;
        }
        if (!a.boss) return next();
      }
    }
  }
  return K.map((k, i) => {
    const p = P[i];
    if (p.ride) return {};
    const g = a.dock?.gallery;
    if (
      n === 12 &&
      escaping(g) &&
      p.seat !== g.fire &&
      ["swing", "air", "net"].includes(g.phase)
    ) {
      p.vx = p.vz = 0;
      return {};
    }
    if (n === 12 && P[1 - i].ride?.long) {
      const swimmer = P[1 - i];
      p.heading = Math.atan2(swimmer.x - p.x, swimmer.z - p.z);
      p.vx = p.vz = 0;
      return {};
    }
    if (n === 12 && p.floor && braced(a, p, k)) {
      // Controls have already reached the mechanism. Consume only locomotion,
      // including residual dash velocity and buffered jumps, on both runtimes.
      p.vx = p.vz = p.dash = p.buffer = 0;
      return {};
    }
    // Brake gradually on approach. Never synthesize a catch or lock movement.
    const relay = a.dock?.relay;
    if (n === 12 && relay && relay.round < 3 && !a.dock.lit && p.floor === "far" && !k.jump && !k.dash) {
      const [x,z] = relayGoal(relay,p);
      const distance = Math.hypot(p.x-x,p.z-z);
      if (distance < 1.85) {
        const scale = .32 + .68 * Math.max(0,(distance-.65)/1.2);
        const limit = 5.6 * scale / Math.max(.001,Math.hypot(p.vx,p.vz));
        if (limit < 1) { p.vx *= limit; p.vz *= limit; }
        return {...k, x:(k.x||0)*scale, z:(k.z||0)*scale};
      }
    }
    if (a.carry >= 0 || p.swim)
      return { x: (k.x || 0) * 0.56, z: (k.z || 0) * 0.56 };
    if (p.slide) return { x: (k.x || 0) * 0.6, z: -1 };
    return k;
  });
}
function braced(a, p, k) {
  const d = a.dock, bit = 1 << p.seat;
  if (a.carry >= 0) return false;
  if (working(d)) {
    const g = d.sluice;
    const [x,z] = stations[shore(p)];
    // Both feet stay planted during pressure modulation, braking and the
    // release/re-press latch. An actual lost platform still triggers reset.
    if (Math.hypot(p.x-x,p.z-z) < 1.24 || p.floor.startsWith("sluice")) {
      if (g.stage !== "prime" || (g.held & bit)) return true;
    }
  }
  if (d.winch?.active & bit) return true;
  if (activeGallery(d)) {
    const g = d.gallery;
    if (escaping(g)) return g.phase === "tension" && p.seat !== g.fire && !!p.crank;
    return !!(g.held & bit) || (k.use && atGalleryControl(g, p));
  }
  if (!a.gate && d.sluice?.stage === "done" && d.pins < 2) {
    // A direction carried through descent is consumed until released. New
    // movement after the player lets go is free, including forward.
    const g = d.sluice;
    if (!(k.z < -0.25) || k.jump) g.forwardMask &= ~bit;
    return near(p, stations[shore(p)]) && !k.jump &&
      (k.use || (g.forwardMask & bit));
  }
  return d.lit && d.pulling?.[p.seat] && near(p,cleats[p.seat]);
}

export function moveSpecial(s, p) {
  if (!p.ride) return false;
  if (p.ride.kind === "gallery") {
    galleryMove(s.tale, p);
    return true;
  }
  if (floating(p)) {
    p.ride.age++;
    return true;
  }
  if (p.ride.kind === "carry") {
    const f = s.players[1 - p.seat];
    const r = p.ride,
      u = Math.min(1, ++r.age / r.len),
      blend = u * u * (3 - 2 * u);
    const [x, y, z] = r.from;
    p.x = x + (f.x + 0.24 * Math.cos(f.heading) - x) * blend;
    p.y =
      y +
      (f.y + 1.15 + 0.036 * Math.sin(s.t * 0.26) - y) * blend +
      0.32 * Math.sin(u * Math.PI);
    p.z = z + (f.z - 0.24 * Math.sin(f.heading) - z) * blend;
    p.heading = f.heading - (s.tale.dock.aim || 0) * 0.08;
  } else travel(p);
  return true;
}
