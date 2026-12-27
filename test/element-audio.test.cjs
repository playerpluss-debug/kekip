const test = require("node:test"),
  assert = require("node:assert/strict"),
  E = require("../public/element/engine"),
  Story = require("../public/element/story");
let Soundscape, M, UI;
test.before(async () => {
  ({ Soundscape } = await import("../public/element/soundscape.mjs"));
  M = await import("../public/element/orchestra.mjs");
  UI = await import("../public/element/audio.mjs");
});
// Deterministic scheduling probe. Records node lifetimes and automation, not sound quality.
class Param {
  value = 0;
  setValueAtTime(v, t) {
    assert.ok(Number.isFinite(v) && Number.isFinite(t));
    this.value = v;
  }
  setTargetAtTime(v, t, d) {
    assert.ok(d > 0);
    this.setValueAtTime(v, t);
  }
  linearRampToValueAtTime(v, t) {
    this.setValueAtTime(v, t);
  }
  exponentialRampToValueAtTime(v, t) {
    assert.ok(v > 0);
    this.setValueAtTime(v, t);
  }
  cancelAndHoldAtTime() {}
}
function context() {
  const nodes = [];
  function node() {
    const n = {
      connect(x) {
        return x;
      },
      disconnect() {
        this.done = true;
      },
      setPeriodicWave() {},
      start(t) {
        assert.ok(Number.isFinite(t));
        this.time = t;
        nodes.push(this);
      },
      stop(t) {
        this.end = t;
      },
    };
    for (const key of [
      "frequency",
      "Q",
      "gain",
      "playbackRate",
      "pan",
      "threshold",
      "knee",
      "ratio",
      "attack",
      "release",
    ])
      n[key] = new Param();
    return n;
  }
  return {
    nodes,
    currentTime: 0,
    sampleRate: 8000,
    destination: node(),
    createGain: node,
    createBiquadFilter: node,
    createConvolver: node,
    createDynamicsCompressor: node,
    createStereoPanner: node,
    createWaveShaper: node,
    createPeriodicWave: node,
    createOscillator: node,
    createBufferSource: node,
    createBuffer: (n, len) => ({ getChannelData: () => new Float32Array(len) }),
    advance(seconds) {
      this.currentTime += seconds;
      for (const n of nodes)
        if (!n.done && n.end <= this.currentTime) n.onended();
    },
  };
}
const frame = (a, s, seat = null) =>
  a.update(s, E.layout(s), seat, Story.read(s));
test("Six distinct guardian orchestrations and valid notes over 16 bars", () => {
  const songs = new Set();
  for (const [w, b] of M.books.entries()) {
    let notes = [];
    for (let j = 0; j < 16 * b.drum.length; j++)
      M.barStep(w, j, "climax", 2, (layer, name, hz, d, amp, p, t) => {
        assert.ok(
          hz > 48 &&
            hz < 3000 &&
            d > 0 &&
            amp > 0 &&
            Math.abs(p) <= 1 &&
            t >= 0,
        );
        if (layer === 4) notes.push([name, hz]);
      });
    songs.add(JSON.stringify(notes));
  }
  assert.equal(songs.size, 6);
});
test("A single clock survives approach, puzzle, danger, battle and victory", () => {
  const a = new Soundscape(context()),
    s = E.start(2, 1);
  s.p.forEach((p) => Object.assign(p, { x: 11, y: 0 }));
  frame(a, s);
  assert.equal(a.state, "field");
  const started = a.started,
    next = a.next,
    bed = a.beds[0];
  for (let j = 0; j < 30; j++) frame(a, s);
  assert.equal(a.started, started);
  assert.equal(a.next, next);
  s.p[0].x = -5;
  s.t++;
  frame(a, s);
  assert.equal(a.state, "puzzle");
  s.p[1].down = 20;
  s.t++;
  frame(a, s);
  assert.equal(a.state, "danger");
  assert.equal(a.beds[0], bed);
  const arena = E.start(3, 1, 1);
  frame(a, arena);
  assert.equal(a.state, "battle");
  const count = a.step;
  arena.b.hp = 1;
  arena.t++;
  frame(a, arena);
  assert.equal(a.state, "climax");
  assert.equal(a.step, count);
  arena.b.dead = true;
  arena.t++;
  frame(a, arena);
  assert.equal(a.state, "victory");
  arena.won = true;
  frame(a, arena);
  const result = a.started;
  frame(a, arena);
  assert.equal(a.started, result);
});
test("All 18 films have timed cues and replaying a frame never re-triggers one", () => {
  assert.deepEqual(
    Object.keys(M.cinema).sort(),
    Object.keys(Story.films).sort(),
  );
  for (const [cut, lines] of Object.entries(Story.films)) {
    const w = Number(cut.at(-1)) || 0,
      s = Story.start(E.start(w * 2 + 1, 1, w ? 1 : 4));
    s.story.cut = cut;
    assert.equal(M.cinema[cut].length, lines.length);
    const a = new Soundscape(context());
    for (let j = 0; j < Story.lengths[cut]; j++) {
      s.story.age = j;
      if (Story.read(s).elapsed) continue;
      a.c.advance(0.82);
      frame(a, s);
      const start = a.started;
      assert.ok(
        [...a.active].some((v) => v.bus === "film"),
        cut + " " + j,
      );
      frame(a, s);
      assert.equal(a.started, start);
    }
  }
});
test("Two local listeners place remote actions on opposite sides and steps vary by material", () => {
  const s = E.start(5, 1, 1);
  s.p[0].x = -6;
  s.p[1].x = 6;
  assert.ok(
    M.perspective(s, 0, 1, 0).pan > 0 && M.perspective(s, 1, 1, 0).pan < 0,
  );
  assert.ok(M.perspective(s, 0, 6, 0).level < M.perspective(s, 0, -6, 0).level);
  const materials = new Set(
    ["garden", "lift", "ice", "swing", null].map((k) =>
      M.surface({ on: 0 }, { world: 0, slabs: [[0, 0, 0, k]] }),
    ),
  );
  materials.add(M.surface({ on: 0 }, { world: 3, slabs: [[0, 0, 0]] }));
  materials.add(M.surface({ swim: true }, {}));
  assert.equal(materials.size, 7);
  const a = new Soundscape(context());
  frame(a, s, 0);
  const prev = a.started;
  s.p.forEach((p) => {
    p.land = 10;
    p.on = 0;
  });
  s.t++;
  frame(a, s, 0);
  assert.ok(a.started >= prev + 4);
});
test("No history on rejoin, no duplicates, stale snapshots cannot rewind a warning", () => {
  const a = new Soundscape(context()),
    s = E.start(7, 1, 1);
  frame(a, s, 1);
  s.t = 3;
  s.events.push({ t: 2, x: -5, y: 0, k: "warning" });
  frame(a, s, 1);
  const n = a.started;
  assert.ok([...a.active].some((v) => v.rank === 5));
  a.c.advance(0.12);
  frame(a, s, 1);
  frame(a, { ...s, t: 1 }, 1);
  frame(a, s, 1);
  assert.equal(a.started, n);
  assert.equal(a.frame.t, 3);
  a.stop(true);
  frame(a, s, 1);
  assert.ok(![...a.active].some((v) => v.rank === 5));
  s.t += 120;
  frame(a, s, 1);
  assert.ok(![...a.active].some((v) => v.rank === 5));
});
test("Scene disposal retires every emitter and frees panners, filters and sources", () => {
  const c = context(),
    a = new Soundscape(c);
  frame(a, E.start(3, 1, 1));
  const old = [...a.active];
  frame(a, E.start(9, 1, 1));
  assert.ok(old.every((v) => !a.active.has(v)));
  assert.equal(a.beds.length, 3);
  a.stop();
  c.advance(0.4);
  assert.equal(a.active.size, 0);
  assert.equal(a.frame, null);
  assert.ok(c.nodes.every((v) => v.done));
  assert.ok(
    old.every(
      (v) => v.stereo.done && v.volume.done && (!v.filter || v.filter.done),
    ),
  );
});
test("Simultaneous bursts cannot starve a boss alarm or bypass the cap", () => {
  const a = new Soundscape(context());
  frame(a, E.start(11, 1, 1));
  for (let j = 0; j < 80; j++) a.cue("steam", 0, 0, j);
  a.cue("warning", 0, 0);
  assert.ok(a.peak <= 48);
  assert.ok([...a.active].some((v) => v.rank === 5));
  assert.ok(a.until > 0);
});
test("Mute and five personal levels persist safely, including denied storage", () => {
  let raw;
  const storage = { setItem: (k, v) => (raw = v), getItem: () => raw };
  const options = UI.writeMix(
    { muted: true, music: 17, effects: 72, air: 82, film: 33, master: 144 },
    storage,
  );
  assert.equal(options.master, 100);
  assert.deepEqual(UI.readMix(storage), options);
  const a = new Soundscape(context(), options);
  frame(a, E.start(3, 1, 1));
  assert.equal(a.started, 0);
  const b = new Soundscape(context());
  assert.ok(b.master.gain.value > 0);
  assert.equal(a.master.gain.value, 0);
  raw = "{";
  assert.equal(UI.readMix(storage).master, 80);
  assert.doesNotThrow(() =>
    UI.writeMix(
      {},
      {
        setItem() {
          throw Error();
        },
      },
    ),
  );
});
test("State comparisons recognize thaw, joint cast, shield, local rewind and final knocks", () => {
  const s = E.start(11, 1, 1),
    l = E.layout(s);
  s.b.phase = 3;
  const old = M.sample(s);
  s.t = 3;
  s.events = [
    { t: 1, k: "steam" },
    { t: 2, k: "thaw" },
  ];
  s.b.shield = 10;
  s.b.step = 1;
  assert.deepEqual(
    M.transitions(old, s, l).map((e) => e.key),
    ["steam", "thaw", "ice", "knock"],
  );
  const d = E.start(7, 1, 1),
    before = M.sample(d);
  d.t++;
  d.b.wait = 30;
  assert.ok(
    M.transitions(before, d, E.layout(d)).some((v) => v.key === "rewind"),
  );
});
test("Both seats receive the same ordered combat cues over duplicated 20 Hz snapshots", () => {
  const pilot = require("./crossing-pilot.cjs"),
    forest = require("./forest-pilot.cjs");
  for (const id of [1, 3, 5, 7, 9, 11]) {
    const s = E.start(id, 1, id === 1 ? 4 : 1);
    const logs = [[], []];
    const players = logs.map((log, i) => {
      const a = new Soundscape(context(), {
        music: i * 62,
        effects: 80 - i * 10,
      });
      a.cue = (k, x, y, who) => {
        if (
          ![
            "bird",
            "chime",
            "ratchet",
            "crust",
            "wing",
            "memory",
            "machine",
            "stride",
          ].includes(k)
        )
          log.push([s.t, k, x, y, who]);
      };
      a.voice = () => null;
      return a;
    });
    for (let n = 0; n < 4200 && !s.won; n++) {
      const keys = s.p.map((_, i) => (id === 1 ? forest : pilot)(s, i));
      for (let q = 0; q < 3; q++) E.tick(s, keys);
      const snap = JSON.parse(JSON.stringify(s));
      players.forEach((a, i) => {
        a.c.advance(0.05);
        frame(a, snap, i);
        const emitted = logs[i].length;
        frame(a, snap, i);
        assert.equal(logs[i].length, emitted);
      });
    }
    assert.ok(s.won);
    assert.deepEqual(logs[0], logs[1]);
    for (const k of ["warning", "slam", "phase", "ignite", "jet"])
      assert.ok(
        logs[0].some((e) => e[1] === k),
        E.guardians[id >> 1] + " " + k,
      );
  }
});
test("A reconnect during a shot restores the score without replaying dialogue or its accent", () => {
  const a = new Soundscape(context()),
    s = Story.start(E.start(9, 1, 1));
  s.story.age = 93;
  frame(a, s);
  assert.ok(![...a.active].some((v) => v.bus === "film"));
  a.stop(true);
  s.story.age = 120;
  frame(a, s);
  assert.equal(a.state, "film");
  assert.equal(a.beds.length, 3);
  assert.ok(![...a.active].some((v) => v.bus === "film"));
});

test("Element charge, discharge and transformation sounds share the voice budget", () => {
  const a = new Soundscape(context());
  frame(a, E.start(2));
  const before = a.active.size;
  for (const key of [
    "kindle",
    "pressure",
    "surge",
    "dash",
    "flare",
    "temper",
    "fracture",
    "mist",
    "glass",
  ])
    for (let i = 0; i < 12; i++) a.cue(key, 0, 1);
  assert.ok(a.active.size > before && a.peak <= 48);
  a.stop();
});
