// A bar is counted in eighth notes. Scale degrees are shared by the cantus,
// its answering voice, and the guardian's counter-melody. A dot is a rest.
export const books = [
  {
    name: "Islak kabuk",
    bpm: 78,
    root: 50,
    mode: [0, 2, 3, 5, 7, 9, 10],
    bass: [0, 3, 5, 2, 0, 3, 6, 4],
    lead: "reed",
    answer: "wood",
    tune: ["4.6.72", "..432.", "0..2.4", "3.21.."],
    hunt: ["034.76", "0.4321", "025764", "3.1.0."],
    drum: "X..x..",
    weather: [730, 2100, 0.35, "bird", 5.6],
  },
  {
    name: "Bakır nöbet",
    bpm: 108,
    root: 45,
    mode: [0, 1, 3, 5, 7, 8, 10],
    bass: [0, 0, 1, 3, 0, 5, 3, 1],
    lead: "brass",
    answer: "iron",
    tune: ["0..1..4.", "..3.10..", "4..5..7.", "..43.1.."],
    hunt: ["00.410.3", "01.54.31", "400.754.", "11.30.10"],
    drum: "X.xX.xx.",
    weather: [165, 710, 0.6, "crust", 3.8],
  },
  {
    name: "Tersine sefer",
    bpm: 68,
    root: 53,
    mode: [0, 2, 4, 6, 7, 9, 11],
    bass: [0, 1, 5, 4, 2, 1, 4, 0],
    lead: "glass",
    answer: "felt",
    tune: ["7..4.2", "3...1.", "2.4..6", "7..9.."],
    hunt: ["742.14", "2.746.", "964247", "1.20.."],
    drum: "X..x.x",
    weather: [980, 3100, 0.26, "chime", 7.3],
  },
  {
    name: "İkinci öğle",
    bpm: 94,
    root: 47,
    mode: [0, 1, 4, 5, 7, 8, 10],
    bass: [0, 1, 0, 6, 3, 1, 4, 0],
    lead: "lute",
    answer: "reed",
    tune: ["01.2.40", "1..0.6.", "3.21.02", "4.3.1.."],
    hunt: ["014.210", "432101.", "034.564", "1.20.10"],
    drum: "X.xX.x.",
    weather: [490, 2400, 0.41, "ratchet", 4.9],
  },
  {
    name: "Altı posta",
    bpm: 102,
    root: 55,
    mode: [0, 2, 4, 5, 7, 9, 11],
    bass: [0, 4, 5, 3, 2, 3, 4, 0],
    lead: "flute",
    answer: "harp",
    tune: ["0.2.4.7.", "..9.7..5", "2..4.57.", "9...84.."],
    hunt: ["024.579.", "479.875.", "245.7975", "4.30.24."],
    drum: "X..xx.X.",
    weather: [440, 1540, 0.22, "wing", 6.5],
  },
  {
    name: "İçeriden bir uzun",
    bpm: 84,
    root: 50,
    mode: [0, 2, 3, 5, 7, 8, 10],
    bass: [0, 5, 2, 6, 3, 5, 6, 0],
    lead: "felt",
    answer: "choir",
    tune: ["0.2.4...", "..7.65..", "4.7.9...", "..8.74.."],
    hunt: ["024.742.", "235.875.", "457.9875", "42.10..."],
    drum: "X.x.X.xx",
    weather: [330, 1320, 0.47, "memory", 5.25],
  },
];
export function pitch(book, d) {
  return (
    440 *
    2 **
      ((book.root +
        book.mode[((d % 7) + 7) % 7] +
        12 * Math.floor(d / 7) -
        69) /
        12)
  );
}
export function transport(s, l) {
  const b = s.b,
    cut = s.story?.cut;
  if (s.won || b?.dead || cut === "dawn" || cut?.startsWith("return"))
    return "victory";
  if (cut) return "film";
  if (b?.hp) return b.hp === 1 ? "climax" : "battle";
  if (
    s.p.some(
      (p) =>
        p.down ||
        p.cold ||
        p.vy < -10 ||
        l.pools.some(
          ([x, r, y, k], j) =>
            k !== "water" && !s.ice[j] && p.x > x && p.x < r && p.y < y + 1.1,
        ),
    )
  )
    return "danger";
  if (
    l.nodes.some(
      ([, x, y], j) =>
        !s.n[j]?.done &&
        s.p.some((p) => Math.hypot(p.x - x, p.y + 1 - y) < 3.25),
    )
  )
    return "puzzle";
  return "field";
}
// Continuous stem gains. Changes never reset the position in the phrase.
export const layers = {
  field: [1, 0.92, 0.08, 0, 0],
  puzzle: [0.84, 0.32, 1, 0.12, 0],
  danger: [0.6, 0.18, 0.35, 0.85, 0.38],
  battle: [0.88, 0.12, 0.3, 1, 0.92],
  climax: [1, 0.26, 0.65, 1.18, 1],
  film: [0.65, 0.08, 0.06, 0, 0],
  victory: [0.93, 1, 0.56, 0, 0],
};
export function barStep(w, step, state, phase, play) {
  const b = books[w],
    n = b.drum.length,
    bar = Math.floor(step / n),
    i = step % n;
  const win = state === "victory",
    last = state === "climax",
    bass = win ? [0, 3, 4, 0][bar % 4] : b.bass[bar % 8];
  const note = (layer, voice, d, length, level, pan = 0, delay = 0) =>
    play(layer, voice, pitch(b, d), (length * 30) / b.bpm, level, pan, delay);
  if (!i) {
    note(0, "bow", bass - 7, n * 1.24, 0.105, -0.23);
    note(0, "silk", bass - 3, n * 1.16, 0.078, 0.25, 0.043);
    if (bar % 2 === 0 || win || last)
      note(0, "choir", bass + 2, n * 1.08, 0.056, 0.04, 0.112);
  }
  const j = (bar + Math.floor(bar / 8)) % 4,
    m = b.tune[j][i],
    h = b.hunt[(j + phase) % 4][i];
  if (m !== ".")
    note(
      1,
      b.lead,
      +m + 7,
      i === n - 2 ? 2.7 : 1.93,
      0.107,
      -0.15,
      0.008 * (step % 3),
    );
  if ((i + bar) % 2 === 0 || last) {
    const d = [0, 2, 4, 7, 4, 2, 5, 4][(i + bar * 2) % 8];
    note(
      2,
      b.answer,
      bass + d + (w === 1 ? 0 : 7),
      1.55,
      0.071,
      i % 4 < 2 ? 0.39 : -0.39,
      0.022,
    );
  }
  if (b.drum[i] !== "." || (last && i % 2)) {
    const accent = b.drum[i] === "X";
    play(
      3,
      accent ? "drum" : "skin",
      [92, 70, 119, 101, 104, 80][w] * (accent ? 1 : 1.55),
      accent ? 0.56 : 0.24,
      accent ? 0.17 : 0.082,
      accent ? 0 : 0.25,
      0,
    );
    if (w === 1 && accent) note(3, "iron", bass + 3, 1.3, 0.075, -0.3);
  }
  if (h !== ".") {
    note(
      4,
      ["wood", "brass", "glass", "lute", "flute", "choir"][w],
      +h + (w === 1 ? 0 : 7),
      1.44,
      0.106,
      0.14,
    );
    if (last || i === 0)
      note(
        4,
        w === 5 ? "brass" : "bow",
        bass - 7 + (i % 2 ? 4 : 0),
        1.45,
        0.112,
        -0.19,
      );
  }
  if (last && i % 2 === 0)
    note(4, b.answer, 7 + [4, 6, 7, 9][i >> 1], 1.7, 0.062, -0.42, 0.115);
}
// One cue per shot boundary. Gesture and camera determine the attack, decay and spread.
export const cinema = {
  call: ["call", "glint", "knock", "unite", "step", "air"],
  gate: ["chain", "sigh", "swell"],
  mural: ["glint", "fracture", "sigh", "gift"],
  pact: ["rope", "sigh", "gift", "call"],
  rain: ["drop", "rise", "bird"],
  truth: ["ember", "fall", "sigh", "pulse"],
  vigil: ["entrance", "sigh", "gift"],
  dawn: ["rain", "sigh", "knock", "gift", "long", "anvil"],
  arrival1: ["knock", "entrance", "chain"],
  return1: ["anvil", "ember", "unite"],
  arrival2: ["entrance", "sigh", "fracture"],
  return2: ["glint", "sigh", "sand"],
  arrival3: ["sand", "entrance", "pulse"],
  return3: ["rope", "unite", "wing"],
  arrival4: ["entrance", "knock", "air"],
  return4: ["wing", "sigh", "rise"],
  arrival5: ["entrance", "pulse", "sigh", "unite"],
  return5: ["rise", "rain", "knock", "long", "fleet", "home"],
};
export function surface(p, l) {
  if (p.swim) return "water";
  const k = l.slabs[p.on]?.[3];
  if (p.on >= l.slabs.length)
    return p.on < l.slabs.length + l.pools.length ? "ice" : "grass";
  return (
    {
      garden: "grass",
      swing: "wood",
      bridge: "wood",
      box: "wood",
      lift: "metal",
      ice: "ice",
      floe: "ice",
      brittle: "ice",
      rubble: "stone",
    }[k] || ["stone", "metal", "ice", "sand", "stone", "stone"][l.world]
  );
}
export function perspective(s, seat, x, y) {
  const u = seat == null ? (s.p[0].x + s.p[1].x) / 2 : s.p[seat].x,
    v = seat == null ? (s.p[0].y + s.p[1].y) / 2 : s.p[seat].y;
  const dx = (x ?? u) - u;
  return {
    pan: 0.86 * Math.tanh(dx * 0.19),
    level: 1 / (1 + 0.135 * Math.hypot(dx, (y ?? v) - v)),
  };
}
export function sample(s) {
  const b = s.b;
  return {
    id: s.id,
    room: s.room,
    t: s.t,
    cut: s.story?.cut,
    age: s.story?.age,
    won: s.won,
    open: s.open,
    solved: s.n.length > 0 && s.n.every((n) => n.done),
    nodes: s.n.map((n) => n.done),
    motion: s.motion.slice(),
    p: s.p.map(
      ({ x, y, cast, land, down, on, grip, vy, hang, signal, hold }) => ({
        x,
        y,
        cast,
        land,
        down,
        on,
        grip,
        vy,
        hang,
        signal,
        hold,
      }),
    ),
    phase: b?.phase,
    weak: b?.mode === "weak" || (!!b && b.armor === 0),
    rewind: b?.wait,
    thread: b?.thread,
    bonded: b?.bonded,
    shield: b?.shield,
    stamp: b?.trial?.stamp,
    answer: b?.step,
  };
}
// Audio consumes snapshots, never writes to game state. This also works for
// local ticks, whose player and mechanism objects mutate in place.
export function transitions(old, s, l) {
  const out = [],
    add = (key, x, y, i = 2) => out.push({ key, x, y, i });
  if (!old || old.id !== s.id || s.t < old.t || s.t - old.t > 15) return out;
  if (old.room !== s.room) {
    add("checkpoint", ...l.spawn);
    return out;
  }
  if (s.t === old.t) return out;
  const b = s.b;
  for (const e of s.events)
    if (e.t > old.t && s.t - e.t < 13 && e.k !== "land") add(e.k, e.x, e.y);
  s.p.forEach((p, i) => {
    const a = old.p[i],
      at = (k) => add(k, p.x, p.y, i);
    if (p.down) return;
    if (a.down && !p.haul) at("rebirth");
    if (p.cast > a.cast) at(i ? "jet" : "ignite");
    if (p.land > a.land) at("foot");
    if (p.vy > 7 && a.vy <= 0) at("jump");
    if (p.vy < -10 && a.vy >= -10) at("fall");
    if (p.hang && !a.hang) at("rope");
    if (p.grip && !a.grip) at("touch");
    if (p.signal > a.signal) at("signal");
    if (p.hold >= 50 && !(a.hold >= 50)) at("charge");
  });
  if (
    !b &&
    !old.open &&
    (s.open || (!old.solved && s.n.length && s.n.every((n) => n.done)))
  )
    add("gate", ...l.exit);
  if (b && !b.dead) {
    if (
      (!old.weak && (b.mode === "weak" || b.armor === 0)) ||
      (!old.stamp && b.trial?.stamp)
    )
      add("weak", 0, 3);
    if (l.world === 3 && !old.rewind && b.wait) add("rewind", 0, 2);
    if (!old.shield && b.shield) add("ice", 0, 1);
    if (!old.bonded && b.bonded) add("bond", 0, 2);
    if (l.world === 5 && b.phase === 3 && b.step > old.answer)
      add("knock", 0, 1);
  }
  l.nodes.forEach(([k, x, y], j) => {
    if (s.n[j].done && !old.nodes[j] && !out.some((e) => e.key === k))
      add(k, x, y);
  });
  return out;
}
