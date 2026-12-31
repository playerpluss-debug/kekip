// All counters use the shared 60 Hz simulation. The plunger and slide have
// separate travel so lowering the elevator cannot strand the second player.
export const outlets = [
  [-1.9, 7.75],
  [1.9, -7.1],
];
export const shore = (p) => (p.z < 1 ? 1 : 0);
export const working = (d) => !!d?.sluice && d.sluice.stage !== "done";
const clamp = (v, max = 100) => Math.min(max, Math.max(0, v));
// Keep the physical forward key stable across the catch and descent even
// when the camera has turned to face the opposite bank.
export function usesLeverAxes(g, seat) {
  return !!g && (["push", "catch", "return"].includes(g.stage) ||
    (g.stage === "done" && !!(g.forwardMask & (1 << seat))));
}
export function heights(g) {
  const h = [0, 0];
  if (g) {
    h[g.bank] = (g.rise / 100) * 2.4;
    h[1 - g.bank] = (g.slide / 100) * 1.4;
  }
  return h;
}
export function newGate(bank) {
  return {
    stage: "prime",
    bank,
    heat: 0,
    flow: 0,
    rise: 0,
    slide: 0,
    relief: 0,
    wide: false,
    steam: 0,
    delay: 0,
    held: 0,
    attempts: 0,
  };
}
export function platforms(a, points, add) {
  const g = a.dock?.sluice;
  if (!working(a.dock)) return;
  heights(g).forEach((height, i) => {
    if (height > 0) add("sluice" + i, ...points[i], 3.24, 2.42, height, 0.24);
  });
}
export function sluiceTick(a, P, K, points, signal) {
  const g = a.dock.sluice;
  const on = (p, point) =>
    p.floor && !p.ride && Math.hypot(p.x - point[0], p.z - point[1]) < 1.24;
  const F = P[a.fire],
    W = P[1 - a.fire],
    b = g.bank;
  const fire = K[F.seat],
    water = K[W.seat];
  const up = on(F, points[b]),
    down = on(W, points[1 - b]);
  // During the push, forward is a lever command on either bank.
  // It never creates a press edge for the final latch.
  const warm = up && fire.use,
    wet = down && (water.use || (g.stage === "push" && water.z < -0.25));
  const both = up && down;
  g.held = 0;
  if (g.steam) g.steam--;
  function sound(event) {
    signal(a, event);
  }
  function work(p) {
    const [x, z] = points[shore(p)];
    if (!K[p.seat].x && !K[p.seat].z && !p.dash) {
      p.x += (x - p.x) * 0.12;
      p.z += (z - p.z) * 0.12;
      p.vx = p.vz = 0;
    }
    g.held |= 1 << p.seat;
    p.heading = Math.PI;
    p.crank = 12 + 11 * Math.sin(a.age * 0.15);
  }
  function lower() {
    g.rise = clamp(g.rise - 2);
    g.slide = clamp(g.slide - 2);
  }
  if (g.stage === "return") {
    lower();
    if (!g.rise && !g.slide) {
      g.forwardMask = (K[0].z < -0.25 ? 1 : 0) | (K[1].z < -0.25 ? 2 : 0);
      g.stage = "done";
      sound("sluiceReady");
    }
    return;
  }
  if (g.stage === "reset") {
    lower();
    if (g.delay) g.delay--;
    if (!g.rise && !g.slide && !g.delay) g.stage = "prime";
    return;
  }
  if (!both && ["pump", "push", "catch"].includes(g.stage)) {
    g.stage = "reset";
    g.heat = g.flow = 0;
    sound("lostLift");
    return;
  }
  if (g.stage === "prime") {
    if (F.floor && W.floor && shore(F) !== shore(W)) g.bank = shore(F);
    if (!g.wide) {
      const paired =
        P.every((p) => on(p, outlets[shore(p)]) && K[p.seat].use) &&
        shore(F) !== shore(W);
      g.relief = clamp(g.relief + (paired ? 1 : -2), 90);
      if (g.relief === 90) {
        g.wide = true;
        sound("relief");
      }
    }
    if (b !== g.bank) return;
    if (warm) work(F);
    if (wet) work(W);
    g.heat = clamp(g.heat + (warm ? 1 : -0.28));
    if (g.heat === 100) {
      g.stage = "reset";
      g.delay = 60;
      g.heat = 0;
      g.attempts++;
      g.steam = 60;
      sound("fuse");
      return;
    }
    if (down && water.press) {
      if (up && g.heat >= (g.wide ? 35 : 55)) {
        g.stage = "pump";
        g.heat = 0;
        g.flow = 22;
        g.steam = 90;
        sound("condense");
      } else {
        g.heat = 0;
        g.steam = 24;
        g.attempts++;
        sound("coldValve");
      }
    }
    return;
  }
  if (g.stage === "pump") {
    if (wet) work(W);
    g.flow = clamp(g.flow + (wet ? 1.05 : -0.62));
    // The fire player can bleed pressure in short pulses while the other
    // player pumps. This cannot lift a platform with an empty water line.
    if (warm && g.flow > 58) {
      work(F);
      g.flow -= 1.6;
      g.steam = 12;
      g.bleed = (g.bleed || 0) + 1;
    }
    if (g.flow === 100 && a.dock.winch?.bypass) {
      a.dock.winch.bypass = false;
      g.flow = 48;
      g.steam = 48;
      g.saved = true;
    }
    if (g.flow === 100) {
      g.stage = "reset";
      g.delay = 42;
      g.attempts++;
      g.heat = g.flow = 0;
      g.steam = 58;
      sound("spill");
      return;
    }
    if (g.flow >= (g.wide ? 20 : 35) && g.flow <= (g.wide ? 90 : 69)) {
      g.rise = clamp(g.rise + (g.wide ? 0.52 : 0.82));
    } else g.rise = clamp(g.rise - 0.42);
    if (g.rise === 100) {
      g.stage = "push";
      g.steam = 45;
      sound("topLatch");
    }
    return;
  }
  if (g.stage === "push") {
    if (wet) work(W);
    if (!wet) g.slide = clamp(g.slide - 0.32);
    if (wet && warm && (fire.z < -0.25 || fire.x * (b ? -1 : 1) > 0.25)) {
      work(F);
      F.heading = b ? -Math.PI / 2 : Math.PI / 2;
      g.slide = clamp(g.slide + 0.85);
    }
    if (g.slide === 100) {
      g.stage = "catch";
      g.released = false;
      sound("stepUp");
    }
    return;
  }
  if (g.stage === "catch" && !water.use && !water.press) g.released = true;
  if (g.stage === "catch" && g.released && down && water.press) {
    work(W);
    g.stage = "return";
    g.steam = 55;
    sound("stepLock");
  }
}
export function sluiceHint(a, p, key, points) {
  const g = a.dock.sluice,
    b = shore(p),
    hot = p.seat === a.fire;
  const point = points[b];
  const near = Math.hypot(p.x - point[0], p.z - point[1]) < 1.24;
  if (g.stage === "return")
    return [null, "Mandal kapandı · Birlikte iniyorsunuz"];
  if (g.stage === "reset") return [point, "Piston geri dönüyor · Yeniden dene"];
  if (!near) {
    if (
      !g.wide &&
      g.stage === "prime" &&
      Math.hypot(p.x - outlets[b][0], p.z - outlets[b][1]) < 1.24
    )
      return [
        outlets[b],
        key + " tut · İki tahliye de açılırsa aralık genişler",
      ];
    return [point, hot ? "Bakır vanaya git" : "Su çarkına git"];
  }
  if (g.stage === "prime" && g.attempts >= 2 && !g.wide && !g.heat)
    return [outlets[b], "İpucu · Izgaralarda birlikte tutun"];
  if (g.stage === "prime")
    return [
      point,
      hot
        ? g.heat > 80
          ? "Bırak · Sigorta yanacak"
          : key + " tut · Pimi yükselt"
        : g.heat >= (g.wide ? 35 : 55)
          ? key + " BAS · Buharı ver"
          : "Pim yükselince " + key + " bas",
    ];
  if (g.stage === "pump")
    return [
      point,
      hot
        ? (g.flow > 58 ? key + " tut · Fazla basıncı boşalt" : "Platformda kal · Basıncı izle")
        : key + (g.flow > 55 ? " bırak · Taşmayı önle" : " tut · Çarkı besle"),
    ];
  const forward = key === "L" ? "↑" : key === "F" ? "W" : "ileri";
  if (g.stage === "push" && hot && !(g.held & (1 << (1 - a.fire))))
    return [point, "Su fren kolunu tutsun"];
  if (g.stage === "push")
    return [
      point,
      hot
        ? key + " + " + forward + " tut · Ağırlığı it"
        : forward + " veya " + key + " tut · Freni sabitle",
    ];
  return [
    point,
    hot
      ? "Eşin mandalı kapatsın"
      : g.released
        ? key + " BAS · Basamağı kilitle"
        : "Freni bırak · Mandalı hazırla",
  ];
}
