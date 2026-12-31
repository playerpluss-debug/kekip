import { scoreDirector, tracks, effects, urlFor } from "./soundings.mjs";
import { transitions } from "./harbor-cues.mjs";
import { cycle, helmsman } from "./story.mjs";
export function release(a, i) {
  if (a.chapter !== 3 && a.chapter !== 5) return false;
  return (
    !a.locks[i] &&
    (a.clock >= cycle(a) - 90 ||
      (a.chapter === 3 &&
        a.clock === (helmsman(a) === i ? 180 : 360) &&
        !a.marks[i]))
  );
}
export function snapshot(a) {
  return {
    chapter: a.chapter,
    step: a.step,
    fire: a.fire,
    miss: !!a.miss,
    hit: a.cleared,
    bell: [release(a, 0), release(a, 1)],
    joke: !!a.spoken,
    phase: a.phase,
  };
}
export function cue(old, next, seat) {
  if (!old) return;
  if (old.chapter !== next.chapter)
    return next.chapter === 7 ? "camera" : "pass";
  if (next.miss && !old.miss) return "miss";
  if (next.hit && !old.hit) return "hit";
  if (
    next.bell.some((v, i) => v && !old.bell[i] && (seat == null || i === seat))
  )
    return "bell";
  if (next.step !== old.step || next.phase !== old.phase) return "pass";
  if (next.fire !== old.fire || (next.joke && !old.joke)) return "click";
}
// Per-event trim in dB for the quiet wood/spray and loud glass/bell recordings.
const trim = { wood: 10, spray: 12, lens: -5, shipBell: -4 };
let mixer;
export function setup() {
  const panel = document.querySelector("#mix"),
    score = document.querySelector("#score");
  const prefs = {
    master: 80,
    music: 58,
    sfx: 75,
    amb: 45,
    ui: 65,
    sensitivity: 100,
  };
  try {
    Object.assign(prefs, JSON.parse(localStorage.halatMix || "{}"));
  } catch {}
  const save = () => {
    try {
      localStorage.halatMix = JSON.stringify(prefs);
    } catch {}
  };
  let ctx,
    bus = {},
    filter,
    current,
    epoch = 0,
    serial = 0,
    requests = 0,
    playing,
    ended = false,
    level = 1;
  const cache = new Map(),
    voices = new Set(),
    loops = new Map();
  function sync() {
    if (!ctx) return;
    for (const [key, node] of Object.entries(bus))
      node.gain.setTargetAtTime(
        key === "music" && !score.checked
          ? 0
          : (prefs[key] / 100) * (key === "music" ? level : 1),
        ctx.currentTime,
        0.05,
      );
  }
  for (const [name, label] of Object.entries({
    master: "Ana ses",
    music: "Müzik",
    sfx: "Efekt",
    amb: "Ortam",
    ui: "Arayüz",
    sensitivity: "Kamera",
  })) {
    const row = document.createElement("label");
    row.textContent = label;
    const input = document.createElement("input");
    input.type = "range";
    input.max = name === "sensitivity" ? 180 : 100;
    input.min = name === "sensitivity" ? 20 : 0;
    input.value = prefs[name];
    input.oninput = () => {
      prefs[name] = +input.value;
      document.body.dataset.sensitivity = prefs.sensitivity / 100;
      sync();
      save();
    };
    input.oninput();
    row.append(input);
    panel.append(row);
  }
  score.checked = prefs.score !== false;
  score.onchange = () => {
    prefs.score = score.checked;
    sync();
    save();
  };
  for (const id of ["contrast", "still"]) {
    const el = document.getElementById(id);
    if (id in prefs) el.checked = prefs[id];
    el.addEventListener("change", () => {
      prefs[id] = el.checked;
      save();
    });
    document.body.classList.toggle(id, el.checked);
  }
  for (const [key, title] of Object.entries({
    contrast: "Yüksek kontrast",
    still: "Hareketi azalt",
    noShake: "Kamera sarsıntısını kapat",
    noFX: "Parçacıkları azalt",
    noShadow: "Dinamik gölgeleri kapat",
    noSpeech: "Altyazıları gizle",
  })) {
    const row = document.createElement("label"),
      input = document.createElement("input"),
      original = document.getElementById(key);
    row.textContent = title;
    input.type = "checkbox";
    const apply = () => document.body.classList.toggle(key, input.checked);
    input.checked = original?.checked ?? !!prefs[key];
    original?.addEventListener("change", () => {
      input.checked = original.checked;
      apply();
    });
    input.onchange = () => {
      if (original) {
        original.checked = input.checked;
        original.dispatchEvent(new Event("change"));
      }
      apply();
      prefs[key] = input.checked;
      save();
    };
    apply();
    row.append(input);
    panel.append(row);
  }
  const help = document.querySelector("#moves");
  if (help) {
    const info = document.createElement("details");
    info.innerHTML = "<summary>Kontroller</summary>" + help.innerHTML;
    panel.append(info);
  }
  const quality = document.querySelector("label select");
  quality.selectedIndex = prefs.quality ?? 0;
  quality.addEventListener("change", () => {
    prefs.quality = quality.selectedIndex;
    save();
  });
  let active = false;
  function wake() {
    if (!window.AudioContext) return;
    if (!ctx) {
      ctx = new AudioContext();
      for (const name of ["master", "music", "sfx", "amb", "ui"])
        bus[name] = ctx.createGain();
      filter = ctx.createBiquadFilter();
      filter.frequency.value = 20000;
      bus.amb.connect(filter).connect(bus.master);
      for (const name of ["music", "sfx", "ui"]) bus[name].connect(bus.master);
      bus.master
        .connect(ctx.createDynamicsCompressor())
        .connect(ctx.destination);
      sync();
      if (active) {
        effect("sea", 0, 0.34);
        effect("birds", 0, 0.23);
      }
      change(0);
    }
    if (ctx.state === "suspended" && !document.hidden)
      ctx.resume().catch(() => {});
  }
  document.addEventListener("pointerdown", wake);
  document.addEventListener("keydown", wake);
  document.addEventListener("visibilitychange", () => {
    if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("button,summary")) {
      wake();
      effect("ui");
    }
  });
  // Long stereo cues decode to tens of MB. Keep only the last two.
  const recent = new Set();
  function load(url) {
    if (url.includes("/score/") && !cache.has(url)) {
      recent.add(url);
      if (recent.size > 2) {
        const oldest = recent.values().next().value;
        recent.delete(oldest);
        cache.delete(oldest);
      }
    }
    if (!cache.has(url))
      cache.set(
        url,
        fetch(url)
          .then((r) => {
            if (!r.ok) throw Error(url);
            return r.arrayBuffer();
          })
          .then((data) => ctx.decodeAudioData(data))
          .catch(() => {
            cache.delete(url);
            return null;
          }),
      );
    return cache.get(url);
  }
  function source(buffer, channel, volume, loop, pan = 0, rate = 1) {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pos = ctx.createStereoPanner();
    src.buffer = buffer;
    src.loop = loop;
    src.playbackRate.value = rate;
    gain.gain.value = volume;
    pos.pan.value = pan;
    src.connect(pos).connect(gain).connect(bus[channel]);
    src.start();
    return {
      src,
      gain,
      fade(seconds) {
        gain.gain.setTargetAtTime(0, ctx.currentTime, seconds / 4);
        src.stop(ctx.currentTime + seconds);
      },
    };
  }
  async function change(id) {
    if (!ctx || current === id) return;
    current = id;
    document.body.dataset.cue = id;
    const ticket = ++serial,
      track = tracks[id];
    if (playing?.track === track && id !== 17) return;
    const data = await load(
      new URL("./score/" + track + ".mp3", import.meta.url).href,
    );
    if (ticket !== serial) return;
    if (!data) {
      // No per-frame download storm if a cue is unavailable.
      setTimeout(() => { if (ticket === serial) current = null; }, 8000);
      return;
    }
    playing?.fade(1.2);
    playing = source(data, "music", 0, id !== 17);
    playing.track = track;
    playing.gain.gain.setTargetAtTime(0.58, ctx.currentTime, 0.32);
  }
  async function effect(key, pan = 0, volume = 0.36, rate = 1) {
    if (!ctx || document.hidden || (ended && key !== "ui")) return;
    const token = epoch,
      ambient = ["birds", "sea"].includes(key);
    const data = await load(urlFor(effects[key]));
    if (!data || token !== epoch || (document.hidden && !ambient)) return;
    if (ambient) {
      if (!loops.has(key)) loops.set(key, source(data, "amb", volume, true));
      return;
    }
    const priority = ["wood", "stone", "steel", "splashStep", "ui"].includes(key) ? 0 : 1;
    if (voices.size >= 10) {
      const victim = [...voices].find((v) => v.priority < priority);
      if (!victim) return;
      victim.fade(0.03);
      voices.delete(victim);
    }
    const v = source(
      data,
      key === "ui" ? "ui" : "sfx",
      volume * 10 ** ((trim[key] || 0) / 20),
      false,
      pan,
      rate,
    );
    v.priority = priority;
    voices.add(v);
    v.src.onended = () => voices.delete(v);
  }
  function stop() {
    epoch++;
    for (const v of [...voices, ...loops.values()]) v.fade(0.08);
    voices.clear();
    loops.clear();
  }
  mixer = {
    effect,
    change(id) {
      requests++;
      return change(id);
    },
    begin() {
      active = true;
      ended = false;
      stop();
      if (ctx) {
        effect("sea", 0, 0.34);
        effect("birds", 0, 0.23);
      }
    },
    environment(a) {
      if (!ctx) return;
      const inside = !!a.dock.gallery && !a.dock.lit;
      filter.frequency.setTargetAtTime(
        inside ? 1400 : 18000,
        ctx.currentTime,
        0.22,
      );
      loops
        .get("birds")
        ?.gain.gain.setTargetAtTime(a.skiff ? 0 : 0.23, ctx.currentTime, 0.4);
      loops
        .get("sea")
        ?.gain.gain.setTargetAtTime(
          a.skiff?.index >= 6 ? 0.7 : a.skiff?.index >= 0 ? 0.5 : 0.3,
          ctx.currentTime,
          0.5,
        );
      const next = document
        .querySelector("body:not(.noSpeech) .tideLine:not([hidden])")
        ?.textContent?.trim()
        ? 0.55
        : 1;
      if (level !== next) {
        level = next;
        sync();
      }
    },
    finish() {
      if (ended) return;
      active = false;
      ended = true;
      stop();
      level = 1;
      sync();
      // The presentation may switch directly to the epilogue in this turn.
      const finishTicket = requests;
      queueMicrotask(() => {
        if (ended && finishTicket === requests) change(17);
      });
    },
    reset() {
      active = false;
      level = 1;
      sync();
      stop();
      ended = false;
      change(0);
    },
    count: () => loops.size,
  };
  return mixer;
}
export function harbor(button, signal, seat) {
  if (!mixer) return;
  const audio = mixer,
    direct = scoreDirector(),
    edges = transitions(),
    last = [{}, {}];
  let phase,
    age = -1;
  audio.begin();
  signal.addEventListener("abort", () => audio.reset(), { once: true });
  return (a, players = []) => {
    if (a.finished) {
      audio.finish();
      return;
    }
    if (a.chapter !== 12) return;
    audio.change(direct(a));
    audio.environment(a);
    for (const event of edges(a)) audio.effect(event);
    const g = a.dock.gallery?.phase;
    if (g === "crack" && phase !== g) audio.effect("crack");
    phase = g;
    if (age === a.age) return;
    const continuous = age >= 0 && a.age > age && a.age - age <= 42;
    age = a.age;
    players.forEach((p, i) => {
      const prev = last[i],
        peer = players[seat],
        pan = seat == null ? (i ? 0.48 : -0.48) : Math.tanh((p.x - peer.x) / 6);
      const gain = peer
        ? 0.36 / (1 + Math.hypot(p.x - peer.x, p.z - peer.z) * 0.16)
        : 0.34;
      const play = (id, scale = 1) =>
        audio.effect(id, pan, gain * scale, i ? 0.96 : 1.04);
      const burst = !!(p.dash || p.pulse);
      let next = continuous ? prev.next : age;
      if (continuous) {
        if (burst && !prev.burst) play(a.fire === i ? "fire" : "water");
        if (!p.ride && !a.skiff) {
          if (p.floor && !prev.floor) play("land");
          if (!p.floor && prev.floor && p.vy > 0) play("jump");
          const v = Math.hypot(p.vx, p.vz);
          if (p.floor && v > 0.8 && age >= next) {
            const surface = p.floor.startsWith?.("sluice") ? "steel"
              : p.floor === "pool" ? "splashStep"
              : p.floor.startsWith?.("tower") ? "stone" : "wood";
            play(surface, 0.58);
            next = age + Math.max(12, 32 - 3 * v);
          }
        }
      }
      last[i] = { burst, floor: p.floor, next };
    });
  };
}
