import { soundings } from "./soundings.mjs";
import { transitions } from "./harbor-cues.mjs";
import { windSide } from "./passage.mjs";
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
// Wind and spray are filtered noise. Short transients mark individual actions.
export function harbor(button, signal, seat) {
  let ctx,
    bus,
    noise,
    previous,
    enabled = false;
  const options = { signal };
  const samples=soundings(signal,seat);
  const birds = new Audio(
    "/party-lab/kekipoly-audio/audio/field-forest3-c1e502d.mp3",
  );
  const steps = [0, 1].map(() => {
    const sound = new Audio(
      "/party-lab/kekipoly-audio/audio/oga-footsteps_wood01-1128dc4.mp3",
    );
    sound.volume = 0.17;
    return { sound, next: 0 };
  });
  birds.loop = true;
  birds.volume = 0.14;
  signal.addEventListener("abort", () => birds.pause(), { once: true });
  button.hidden = false;
  const sync = () => {
    samples.sync(enabled && !document.hidden);
    if (enabled && !document.hidden) birds.play().catch(() => {});
    else birds.pause();
    if (bus)
      bus.gain.setTargetAtTime(
        enabled && !document.hidden ? 0.38 : 0,
        ctx.currentTime,
        0.025,
      );
    button.textContent = enabled ? "Sesi kapat" : "Sesi aç";
    button.setAttribute("aria-pressed", String(enabled));
  };
  function spray(hz, level, seconds) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = noise;
    source.loop = !seconds;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    gain.gain.value = level;
    source.connect(filter).connect(gain).connect(bus);
    const t = ctx.currentTime;
    if (seconds) {
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      source.start(t);
      source.stop(t + seconds);
    } else {
      const swell = ctx.createOscillator(),
        depth = ctx.createGain();
      swell.frequency.value = 0.18;
      depth.gain.value = level * 0.6;
      swell.connect(depth).connect(gain.gain);
      swell.start();
      source.start();
    }
  }
  button.addEventListener(
    "click",
    async () => {
      try {
        if (!ctx) {
          ctx = new AudioContext();
          bus = ctx.createGain();
          bus.gain.value = 0;
          bus.connect(ctx.destination);
          noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
          const data = noise.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          spray(460, 0.16);
          spray(1900, 0.035);
        }
        enabled = !enabled;
        sync();
        if (enabled) await ctx.resume();
      } catch {
        button.textContent = "Ses kullanılamıyor";
        button.disabled = true;
        enabled = false;
        ctx?.close();
      }
    },
    options,
  );
  document.addEventListener("visibilitychange", sync, options);
  signal.addEventListener(
    "abort",
    () => {
      button.hidden = true;
      ctx?.close();
    },
    { once: true },
  );
  sync();
  let step = 0,
    due = 0,
    lastBeat,
    lastFlash,
    lastWind = 0,
    lastSurge = 0;
  function note(hz, length, volume, type = "sine", delay = 0) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain(),
      t = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.value = hz;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env).connect(bus);
    osc.start(t);
    osc.stop(t + length);
  }
  const accents = transitions();
  let nextLock = 0;
  function tideAudio(a) {
    for (const cue of accents(a)) {
      if (cue === "cast") spray(1650, 0.26, 0.46);
      if (cue === "grip") {
        spray(340, 0.27, 0.24);
        spray(2610, 0.13, 0.32);
      }
      if (cue === "swim") {
        spray(385, 0.41, 0.62);
        spray(3000, 0.14, 0.42);
      }
      if (cue === "save" || cue === "haul") {
        spray(242, 0.32, 0.3);
        spray(1520, 0.13, 0.19);
      }
      if (cue === "cool" || cue === "heat" || cue === "grab")
        samples.strike(a);
      if (cue === "tether") {
        spray(490, 0.29, 0.75);
        spray(1780, 0.12, 0.42);
      }
      if (cue === "united") {
        spray(220, 0.32, 0.46);
        spray(3200, 0.17, 0.86);
      }
      if (cue === "lantern") {
        spray(1760, 0.21, 0.45);
        spray(3900, 0.16, 0.76);
      }
      if (cue === "shield") {
        spray(290, 0.36, 0.75);
        spray(2100, 0.24, 0.5);
      }
      if (cue === "wave") {
        spray(175, 0.34, 1.18);
        spray(1450, 0.19, 1.45);
      }
      if (cue === "crash") {
        spray(105, 0.64, 0.68);
        spray(1840, 0.17, 0.43);
      }
      if (cue === "steam") spray(1890, 0.45, 0.6);
      if (cue === "tug" || cue === "crash") samples.strike(a);
      if (cue === "wish") note(1360, 0.86, 0.065);
      if (cue === "lock" && ctx.currentTime > nextLock) {
        spray(2400, 0.095, 0.5);
        nextLock = ctx.currentTime + 0.7;
      }
      if (cue === "open") {
        spray(175, 0.55, 2.3);
        spray(680, 0.32, 2.6);
      }
    }
    const wind = windSide(a.skiff);
    if (wind && !lastWind) {
      spray(290, 0.23, 1.9);
      spray(930, 0.11, 1.55);
    }
    lastWind = wind;
    if (a.skiff?.surge && !lastSurge) {
      spray(a.skiff.surf ? 1450 : 320, 0.43, 1.2);
      if (a.skiff.surf) note(740, 0.53, 0.13);
    }
    lastSurge = a.skiff?.surge || 0;
    if (a.flash && !lastFlash) spray(125, 0.55, 0.42);
    if (a.beat !== lastBeat && a.beat) {
      const effect =
        a.chapter === 12 && !a.skiff && a.dock && a.age - a.dock.stamp < 10
          ? a.dock.event
          : null;
      if (effect === "chime" || ["portrait", "echoSwap"].includes(effect)) {
        note(880, 0.75, 0.09);
        note(1764, 0.31, 0.035);
      } else if (["spill", "coldValve", "fuse", "lostLift"].includes(effect)) {
        spray(185, 0.55, 0.62);
        note(127, 0.27, 0.08);
      } else if (["condense", "relief", "stepLock"].includes(effect)) {
        spray(1100, 0.41, 0.85);
        note(460, 0.4, 0.09);
      } else if (["topLatch", "stepUp", "sluiceReady"].includes(effect)) {
        samples.strike(a);
      } else if (
        ["stairLock", "walkOpen", "braceRope", "swapWalk"].includes(effect)
      ) {
        spray(218, 0.62, 0.59);
        note(386, 0.41, 0.08);
      } else if (effect === "safeQuay" || effect === "woodCrack") {
        note(758, 0.65, 0.08);
        note(758, 0.65, 0.08, "sine", 0.34);
        if (effect === "safeQuay") note(513, 1.25, 0.09, "sine", 1.2);
        else spray(142, 0.53, 0.47);
      } else if (["glassTurn", "cleanLens", "focused"].includes(effect)) {
        note(730, 0.69, 0.075);
        note(1095, 0.54, 0.05);
      } else if (["brokenFloor", "drop", "wrongLens"].includes(effect)) {
        spray(127, 0.54, 0.43);
        spray(400, 0.22, 0.81);
      } else if (
        ["canvas", "swing", "releaseLine", "safetyNet"].includes(effect)
      ) {
        spray(772, 0.55, 0.77);
      } else if (effect === "netLift") {
        spray(145, 0.62, 0.49);
        note(392, 0.5, 0.12);
        note(588, 0.68, 0.08);
      } else if (effect === "send") spray(1200, 0.24, 0.67);
      else if (effect === "catch" || effect === "aligned") {
        note(784, 0.51, 0.13);
        spray(1980, 0.16, 0.31);
      } else if (effect === "retry") spray(230, 0.27, 0.61);
      else if (effect === "linked") spray(950, 0.19, 0.48);
      else if (effect === "combo") {
        spray(320, 0.36, 0.77);
        note(880, 0.55, 0.075);
      } else if (effect === "depart") spray(530, 0.42, 1.3);
      else if (effect === "pennant") note(1320, 0.55, 0.09);
      else if (effect === "land") spray(260, 0.33, 0.46);
      else if (effect === "click") spray(2150, 0.24, 0.09);
      else if (effect === "light") {
        note(660, 1.7, 0.1);
        note(990, 1.8, 0.09);
        spray(1700, 0.12, 1.2);
      } else if (effect === "bridge" || effect === "pin")
        spray(330, 0.35, 1.25);
      else if (effect) spray(1400, 0.32, 0.64);
      else spray(880, 0.17, 0.23);
      note(a.beam ? 740 : 494, 0.45, 0.15);
    }
    lastFlash = a.flash;
    lastBeat = a.beat;
    if (ctx.currentTime < due) return;
    const combat = a.chapter === 15 || a.chapter === 16;
    due = ctx.currentTime + (combat ? 0.24 : 0.42);
    const root = [146.83, 110, 130.81, 98][(step >> 3) % 4];
    if (document.querySelector("#score")?.checked) {
      if (step % 8 === 0) {
        note(root, 3, 0.14);
        note(root * 1.5, 2, 0.09);
      }
      const intervals = [
        12,
        19,
        null,
        26,
        16,
        null,
        23,
        19,
        12,
        null,
        28,
        26,
        null,
        19,
        21,
        null,
      ];
      const offset = intervals[step % 16];
      if (offset !== null)
        note(root * 2 ** (offset / 12), combat ? 0.46 : 1.5, 0.085, "triangle");
      if (combat && step % 2 === 0) note(root / 2, 0.32, 0.23, "triangle");
    }
    if (step % 8 === 0) spray(a.chapter === 13 ? 760 : 280, 0.11, 2.6);
    step++;
  }
  return (a, players = []) => {
    if (a.chapter >= 12) {
      if (enabled && !document.hidden) {
        samples.tick(a);
        birds.volume = a.skiff ? 0.02 : 0.14;
        if (!a.skiff)
          players.forEach((p, i) => {
            const v = Math.hypot(p.vx, p.vz),
              foot = steps[i];
            if (
              (!["jetty", "far", "planks", "pierWest"].includes(p.floor) && !p.floor?.startsWith("tower")) ||
              p.ride ||
              v < 0.8 ||
              a.age < foot.next
            )
              return;
            foot.next = a.age + Math.round(Math.max(12, 32 - 3 * v));
            const stepSound=samples.floor(p,i,players,foot.sound);
            stepSound.playbackRate =
              (i ? 0.94 : 1.04) + Math.min(0.09, v * 0.01);
            stepSound.currentTime = 0;
            stepSound.play().catch(() => {});
          });
        tideAudio(a);
      }
      return;
    }
    const next = snapshot(a),
      event = cue(previous, next, seat);
    previous = next;
    if (!enabled || !event || document.hidden) return;
    const [hz, seconds] = {
      hit: [130, 0.45],
      miss: [550, 0.82],
      camera: [3900, 0.12],
      pass: [820, 0.3],
      click: [2400, 0.09],
      bell: [2900, 0.15],
    }[event];
    spray(hz, 0.7, seconds);
    if (event === "bell" || event === "pass") {
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime;
      o.frequency.value = event === "bell" ? 1130 : 570;
      g.gain.value = 0.12;
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + 0.5);
    }
  };
}
