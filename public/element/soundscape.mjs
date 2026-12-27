import {
  books,
  pitch,
  barStep,
  layers,
  transport,
  perspective,
  cinema,
  surface,
  sample,
  transitions,
} from "./orchestra.mjs?v=bell6";
export const defaults = {
  master: 80,
  music: 68,
  effects: 80,
  air: 55,
  film: 78,
  muted: false,
};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function settings(input) {
  const result = { ...defaults };
  for (const k in result)
    if (typeof input?.[k] === typeof result[k])
      result[k] =
        k === "muted"
          ? input[k]
          : Number.isFinite(input[k])
            ? clamp(Math.round(input[k]), 0, 100)
            : defaults[k];
  return result;
}
// Partial strengths, attack, sustain fraction and a small pitch glide.
// Harmonics above the useful register are removed by Web Audio's band-limited wavetable.
const colors = {
  bow: [[1, 0.34, 0.23, 0.16, 0.085, 0.07, 0.03, 0.03], 0.24, 0.84, 0.988],
  silk: [[1, 0.12, 0.19, 0.06, 0.025], 0.28, 0.79, 1.011],
  choir: [[1, 0.19, 0.36, 0.22, 0.036, 0.08, 0.02], 0.17, 0.76, 0.997],
  reed: [[1, 0.09, 0.43, 0.04, 0.1, 0.025, 0.06], 0.055, 0.58, 0.98],
  flute: [[1, 0.2, 0.054, 0.021], 0.062, 0.7, 0.946],
  brass: [[1, 0.54, 0.47, 0.32, 0.18, 0.09, 0.058, 0.048], 0.058, 0.61, 0.97],
  wood: [[1, 0.11, 0.035, 0.31, 0.021, 0.038], 0.003, 0.1, 1.035],
  iron: [[0.8, 0.08, 0.21, 0.03, 0.03, 0.23, 0.03, 0.04, 0.09], 0.002, 0.12, 1],
  felt: [[1, 0.39, 0.16, 0.06, 0.09, 0.04, 0.03], 0.009, 0.24, 1.006],
  glass: [[1, 0.035, 0.012, 0.17, 0.014, 0.042], 0.006, 0.31, 1],
  harp: [[1, 0.29, 0.22, 0.19, 0.04, 0.031], 0.006, 0.19, 1.003],
  lute: [[1, 0.48, 0.33, 0.06, 0.18, 0.08, 0.036], 0.003, 0.21, 1.018],
  drum: [[1, 0.31, 0.135, 0.035], 0.004, 0.24, 2.14],
  skin: [[1, 0.15, 0.28, 0.078, 0.12], 0.002, 0.1, 1.38],
};
const feet = {
  stone: [186, 1530, 0.102, "skin"],
  wood: [257, 870, 0.16, "wood"],
  grass: [106, 2680, 0.134, "skin"],
  sand: [119, 3980, 0.204, "skin"],
  ice: [910, 3320, 0.155, "glass"],
  metal: [427, 2120, 0.192, "iron"],
  water: [313, 1270, 0.19, "flute"],
};
const signatures = [
  ["wood", 97, [1, 1.5, 0.72], 470],
  ["iron", 127, [1, 2.76, 1.41], 1880],
  ["glass", 392, [2, 1.5, 1], 3410],
  ["lute", 147, [1, 1.06, 1.5], 980],
  ["brass", 196, [0.75, 1.5, 2], 2290],
  ["choir", 146.83, [1, 1.5, 2.52], 1250],
];
const actions = {
  root: 0.82,
  stone: 1.3,
  palm: 0.65,
  wave: 1.5,
  hammer: 0.76,
  shard: 1.2,
  sting: 1.35,
  bolt: 1.6,
  echo: 1,
};
const priority = {
  warning: 5,
  slam: 4,
  restore: 5,
  phase: 5,
  entrance: 5,
  gate: 4,
  weak: 4,
  steam: 3,
  hurt: 4,
  rescue: 4,
  rebirth: 3,
  retry: 3,
  checkpoint: 3,
  seal: 3,
  foot: 0,
};
function set(p, v, t, d = 0.04) {
  p.setTargetAtTime(v, t, d);
}
function fade(p, t, d = 0.025) {
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
  else {
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
  }
  p.linearRampToValueAtTime(0, t + d);
}
function gain(c, target, v = 1) {
  const g = c.createGain();
  g.gain.value = v;
  g.connect(target);
  return g;
}
function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export class Soundscape {
  constructor(c, options = {}) {
    this.c = c;
    this.rand = random(731);
    this.active = new Set();
    this.clips = new Map();
    this.waves = new Map();
    this.cool = new Map();
    const ceiling = c.createWaveShaper();
    ceiling.curve = Float32Array.from(
      { length: 2049 },
      (_, i) => 0.89 * Math.tanh((i - 1024) / 920),
    );
    ceiling.connect(c.destination);
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 5;
    comp.attack.value = 0.006;
    comp.release.value = 0.19;
    comp.connect(ceiling);
    const hp = c.createBiquadFilter(),
      lp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 44;
    lp.frequency.value = 8100;
    hp.Q.value = lp.Q.value = 0.52;
    hp.connect(lp).connect(comp);
    this.master = gain(c, hp, 0);
    this.bus = {};
    for (const k of ["music", "effects", "air", "film"])
      this.bus[k] = gain(c, this.master, 0);
    this.mix(options);
    // One short stereo chamber. Distant, denser reflections arrive later.
    const impulse = c.createBuffer(
      2,
      Math.ceil(0.93 * c.sampleRate),
      c.sampleRate,
    );
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      let low = 0;
      for (let i = Math.floor(c.sampleRate * 0.024); i < d.length; i++) {
        low += 0.33 * (2 * this.rand() - 1 - low);
        d[i] = low * (1 - i / d.length) ** 3;
      }
    }
    this.room = c.createConvolver();
    this.room.buffer = impulse;
    this.room.connect(gain(c, this.master, 0.21));
    this.bus.music.connect(this.room);
    this.bus.film.connect(this.room);
    this.bus.effects.connect(gain(c, this.room, 0.36));
    this.stems = Array.from({ length: 5 }, () => gain(c, this.bus.music, 0));
    // Filtered stationary noise has no periodic amplitude seam. Independent offsets
    // keep nearby streams and the high wind from comb filtering one another.
    this.noise = c.createBuffer(
      1,
      Math.floor(c.sampleRate * 2.7),
      c.sampleRate,
    );
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = 2 * this.rand() - 1;
    this.started = 0;
    this.peak = 0;
    this.epoch = 0;
    this.frame = null;
    this.sleeping = true;
  }
  mix(input) {
    this.options = settings(input);
    const t = this.c.currentTime;
    if (this.options.muted || !this.options.master)
      fade(this.master.gain, t, 0.025);
    else set(this.master.gain, this.options.master / 100, t, 0.014);
    for (const k in this.bus) {
      if (this.options[k])
        set(this.bus[k].gain, this.options[k] / 100, t, 0.025);
      else fade(this.bus[k].gain, t);
    }
  }
  wave(name) {
    if (!this.waves.has(name)) {
      const partials = colors[name][0],
        real = new Float32Array(partials.length + 1);
      this.waves.set(
        name,
        this.c.createPeriodicWave(real, Float32Array.from([0, ...partials])),
      );
    }
    return this.waves.get(name);
  }
  release(v, seconds = 0.035) {
    if (!this.active.delete(v)) return;
    const now = this.c.currentTime;
    fade(v.volume.gain, now, seconds);
    v.src.stop(now + seconds + 0.005);
  }
  preview(channel) {
    const now = this.c.currentTime;
    if (now < (this.audition || 0)) return;
    this.audition = now + 0.135;
    const bus =
      channel === "master"
        ? ["film", "effects", "music", "air"].find((k) => this.options[k])
        : channel;
    if (!bus) return;
    const tone = {
      music: "felt",
      film: "glass",
      effects: "wood",
      air: "noise",
    }[bus];
    this.voice(tone, bus === "air" ? 910 : 392, 0.43, 0.14, 0, bus, 3, now);
    if (bus === "music")
      this.voice("harp", 587, 0.48, 0.11, 0.12, bus, 3, now + 0.086);
  }
  // A hard reservation for urgent signals. A quieter voice is retired with
  // a short ramp even when the incoming event has already won the slot.
  voice(kind, hz, dur, amp, pan, bus, rank, at, options = {}) {
    const c = this.c,
      now = c.currentTime;
    if (
      !Number.isFinite(hz) ||
      !Number.isFinite(at) ||
      this.options.muted ||
      !this.options.master ||
      !this.options[bus]
    )
      return;
    for (const v of this.active) if (v.end <= now) this.active.delete(v);
    if (this.active.size >= (rank >= 4 ? 48 : 40)) {
      let victim;
      for (const v of this.active)
        if (
          !v.loop &&
          v.rank <= rank &&
          (!victim ||
            v.rank < victim.rank ||
            (v.rank === victim.rank && v.end < victim.end))
        )
          victim = v;
      if (!victim) return;
      this.release(victim, 0.012);
    }
    const noise = kind === "noise",
      preset = colors[kind],
      loop = !!options.loop;
    const clip = options.clip;
    const src = noise || clip ? c.createBufferSource() : c.createOscillator(),
      stereo = c.createStereoPanner();
    stereo.pan.value = clamp(pan, -1, 1);
    const volume = gain(c, stereo, 0);
    stereo.connect(
      options.layer === undefined ? this.bus[bus] : this.stems[options.layer],
    );
    let filter;
    if (clip) {
      src.buffer = clip.buffer;
      src.playbackRate.value = hz;
      src.connect(volume);
    } else if (noise) {
      src.buffer = this.noise;
      src.loop = true;
      filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = options.q || 0.79;
      src.connect(filter).connect(volume);
    } else {
      src.setPeriodicWave(this.wave(kind));
      src.connect(volume);
    }
    if (!clip) {
      const pitch = (filter || src).frequency;
      pitch.setValueAtTime(clamp(hz * (noise ? 1 : preset[3]), 53, 6600), at);
      if (!loop)
        pitch.exponentialRampToValueAtTime(
          clamp(options.end || hz, 53, 6600),
          at + dur * (options.end ? 0.84 : 0.22),
        );
    }
    const a = volume.gain;
    if (!loop) {
      const attack = Math.min(
        dur * 0.32,
        options.attack ?? (clip ? 0.004 : noise ? 0.014 : preset[1]),
      );
      a.setValueAtTime(0, at);
      a.linearRampToValueAtTime(amp, at + attack);
      a.exponentialRampToValueAtTime(
        Math.max(0.0001, amp * (clip ? 0.63 : noise ? 0.32 : preset[2])),
        at + dur * 0.52,
      );
      a.exponentialRampToValueAtTime(0.0001, at + dur * 0.97);
      a.linearRampToValueAtTime(0, at + dur);
    }
    const v = {
      src,
      volume,
      filter,
      stereo,
      rank,
      loop,
      bus,
      layer: options.layer,
      end: loop ? Infinity : at + dur,
    };
    this.active.add(v);
    this.started++;
    this.peak = Math.max(this.peak, this.active.size);
    src.onended = () => {
      this.active.delete(v);
      src.disconnect();
      filter?.disconnect();
      volume.disconnect();
      stereo.disconnect();
    };
    if (clip) src.start(at, clip.offset);
    else if (noise) src.start(at, this.rand() * 2.6);
    else src.start(at);
    if (!loop) src.stop(at + dur + 0.002);
    return v;
  }
  duck(strength, now) {
    this.until = Math.max(this.until || 0, now + strength);
    for (const [j, g] of this.stems.entries())
      set(g.gain, layers[this.state][j] * 0.28, now, 0.022);
  }
  cue(key, x, y, i = 2, film = false, delay = 0) {
    const w = this.world,
      b = this.boss,
      c = this.c,
      t = c.currentTime,
      at = t + delay;
    const rank = film ? 5 : (priority[key] ?? 1);
    const bus = film
      ? "film"
      : [
            "bird",
            "wing",
            "crust",
            "ratchet",
            "chime",
            "memory",
            "machine",
            "stride",
            "pool",
          ].includes(key)
        ? "air"
        : "effects";
    const id = bus + ":" + key + ":" + i;
    if (t < (this.cool.get(id) ?? -1)) return;
    this.cool.set(
      id,
      t +
        (film
          ? 0.04
          : ({
              foot: 0.093,
              splash: 0.17,
              spark: 0.11,
              jet: 0.14,
              ignite: 0.13,
              machine: 0.47,
              stride: 0.62,
              seal: 0.23,
              steam: 0.24,
              bond: 0.32,
            }[key] ?? 0.088)),
    );
    const pos = perspective(this.listener, this.seat, x, y);
    const level = film ? 1 : Math.max(rank >= 4 ? 0.64 : 0.18, pos.level),
      pan = film ? (i === 2 ? 0 : i ? 0.19 : -0.19) : pos.pan;
    const variance = 0.947 + this.rand() * 0.106;
    const sound = (name, f, len, amp, offset = 0, end, spread = 0, attack) =>
      this.voice(
        name,
        f,
        len,
        amp * level,
        pan + spread,
        bus,
        rank,
        at + offset,
        { end, attack },
      );
    const detail = (name, amp, dur, rate = 1) => {
      const clip = this.clips.get(name);
      if (clip)
        this.voice(
          "clip",
          rate * variance,
          dur,
          amp * level,
          pan,
          bus,
          rank,
          at,
          { clip },
        );
    };
    const air = (f, len, v, offset = 0, end = f * 0.48) =>
      sound("noise", f, len, v, offset, end);
    const bell = (hz, span, amp, d = 0) => {
      sound("glass", hz, span, amp, d);
      sound("iron", hz * 2.013, span * 0.55, amp * 0.27, d + 0.004);
      sound("felt", hz * 0.5, span * 0.74, amp * 0.35, d + 0.012);
    };
    const chord = (
      degrees,
      len = 0.76,
      v = 0.103,
      gap = 0.068,
      kind = "harp",
    ) =>
      degrees.forEach((deg, j) =>
        sound(
          kind,
          pitch(books[w], deg),
          len,
          v,
          j * gap,
          undefined,
          (j - 1) * 0.12,
        ),
      );
    const [mask, f0, pattern, band] = signatures[w],
      f = f0 * (actions[b?.action] || 1);
    if (
      (rank >= 4 || key === "steam") &&
      this.options[bus] &&
      !this.options.muted
    )
      this.duck(film ? 0.81 : 0.48, t);
    switch (key) {
      case "foot": {
        const p = this.listener.p[i],
          material = surface(p, this.layout);
        const [hz, cut, d, skin] = feet[material],
          hard = p.land > 4 ? 1.42 : Math.abs(p.v) > 4 ? 1 : 0.73;
        if (material === "wood" || material === "stone")
          detail(material === "wood" ? "plank" : "rock", 0.125 * hard, 0.26);
        const side = (this.left[i] ^= 1);
        const v = hard * (side ? 0.93 : 1.03);
        air(cut * variance, d, v * (material === "sand" ? 0.186 : 0.105));
        sound(skin, hz * variance, d, v * 0.078, 0.003);
        if (material === "water" || material === "ice")
          sound("glass", hz * 1.26, d * 1.4, 0.042, 0.041, hz * 1.63);
        if (material === "grass" || material === "sand")
          air(2600, d * 0.7, 0.054, 0.046, 1250);
        if (p.land > 4) sound("drum", 92, 0.25, 0.075);
        break;
      }
      case "jump":
      case "signal":
        sound(
          i ? "flute" : "wood",
          i ? 334 : 185,
          0.24,
          0.109,
          0,
          i ? 623 : 346,
        );
        air(i ? 1630 : 860, 0.21, 0.085, 0, 2730);
        break;
      case "fall":
        detail("air", 0.125, 0.68);
        air(2660, 0.62, 0.13, 0, 260);
        sound("reed", 305, 0.53, 0.064, 0, 95);
        break;
      case "hurt":
        sound("drum", 86, 0.4, 0.23);
        sound("bow", 246, 0.54, 0.116, 0, 84);
        air(1840, 0.32, 0.22);
        break;
      case "rescue":
      case "rebirth":
      case "retry":
      case "checkpoint":
      case "gift":
        chord(key === "retry" ? [4, 2, 0] : [0, 4, 7], 1, 0.11, 0.109, "felt");
        air(420, 0.55, 0.08, 0, 1900);
        break;
      case "ignite":
      case "fire":
      case "heat":
      case "ember":
      case "spark":
      case "crust": {
        const v = key === "spark" || key === "crust" ? 0.5 : 1;
        air(660 * variance, 0.4, 0.25 * v, 0, 2380);
        sound("skin", 151 * variance, 0.27, 0.126 * v, 0, 68);
        for (let j = 0; j < 3; j++)
          air(
            2400 + this.rand() * 1750,
            0.064,
            0.14 * v,
            0.03 + j * 0.058 * variance,
          );
        break;
      }
      case "jet":
      case "splash":
      case "drop":
      case "feed":
      case "pool":
      case "rain": {
        if (key === "jet" || key === "drop") detail("bubble", 0.11, 0.27, 1.17);
        const v = key === "jet" ? 1 : key === "rain" ? 0.87 : 0.57;
        air(1500, 0.43, 0.16 * v, 0, 550);
        for (let j = 0; j < (key === "rain" ? 6 : 3); j++) {
          const h = (280 + this.rand() * 315) * variance;
          sound(
            "flute",
            h,
            0.132,
            0.089 * v,
            j * (key === "rain" ? 0.16 : 0.046),
            h * 1.94,
            (this.rand() - 0.5) * 0.34,
            0.003,
          );
        }
        break;
      }
      case "kindle":
      case "pressure":
        sound(
          key === "kindle" ? "reed" : "flute",
          key === "kindle" ? 190 : 410,
          0.27,
          0.08,
          0,
          key === "kindle" ? 460 : 820,
        );
        air(830, 0.2, 0.07, 0.01, 1800);
        break;
      case "dash":
      case "flare":
        air(1400, 0.21, 0.16, 0, 220);
        sound("drum", 146, 0.22, 0.09);
        break;
      case "surge":
      case "mist":
        air(320, 0.54, 0.14, 0, 2400);
        sound("flute", 540, 0.33, 0.064, 0.04, 172);
        break;
      case "fracture":
      case "glass":
      case "temper":
        air(2200, 0.37, 0.13, 0.01, 470);
        bell(713, 0.73, 0.11, -0.18);
        bell(1069, 0.55, 0.075, 0.23);
        break;
      case "steam":
      case "blast":
      case "obsidian":
      case "unite":
      case "bond":
        sound("drum", 90, 0.61, 0.195);
        air(470, 0.88, 0.24, 0.02, 3600);
        sound("reed", 290, 0.49, 0.085, 0.013, 577, -0.31);
        sound("flute", 820, 0.49, 0.091, 0.02, 580, 0.31);
        bell(581, 1.25, 0.104, 0.31);
        break;
      case "frost":
      case "ice":
      case "thaw":
      case "glint":
      case "mirror":
      case "lens":
      case "chime":
      case "fracture":
        detail("fracture", 0.13, 0.56, 0.89);
        chord(
          key === "thaw" ? [12, 9, 7] : [7, 11, 15],
          0.83,
          0.075,
          0.061,
          "glass",
        );
        air(3610, 0.24, 0.132);
        break;
      case "weak":
      case "seal":
      case "relic":
      case "rise":
        chord([2, 4, 7], 0.85, 0.11, 0.076, books[w].answer);
        sound(mask, f0 * 2, 0.6, 0.093, 0.14);
        break;
      case "gate":
      case "phase":
      case "restore":
      case "fleet":
      case "home":
        air(band, 0.97, 0.22, 0, 185);
        sound("drum", 73, 0.83, 0.187);
        sound(mask, f0, 0.85, 0.16, 0, key === "phase" ? f0 * 0.65 : f0 * 1.5);
        chord(
          key === "phase" ? [7, 4, 0] : [0, 4, 7, 9, 11],
          1.65,
          0.12,
          0.108,
          books[w].lead,
        );
        if (key === "restore" || key === "home")
          bell(pitch(books[w], 7), 2.65, 0.13, 0.52);
        break;
      case "warning":
      case "entrance":
      case "stride":
      case "slam": {
        const slam = key === "slam",
          soft = key === "stride",
          v = soft ? 0.34 : 1;
        const len = slam ? 0.24 : key === "entrance" ? 1.55 : 0.61;
        pattern.forEach((ratio, j) =>
          sound(
            mask,
            f * ratio * (slam ? 0.72 : 1),
            len,
            v * 0.13,
            j * (slam ? 0.016 : w === 3 ? 0.082 : 0.119),
            undefined,
            (j - 1) * 0.14,
          ),
        );
        air(band * variance, len, v * 0.19, 0, slam ? 119 : band * 1.48);
        if (slam)
          detail(
            ["earth", "strike", "fracture", "fault", "swish", "earth"][w],
            0.26,
            0.69,
            0.85,
          );
        if (slam || key === "entrance") sound("drum", 74 + w * 5, 0.72, 0.24);
        if (key === "warning") bell(510 + w * 37, 0.49, 0.115, 0.027);
        break;
      }
      case "anvil":
        detail("strike", 0.24, 0.35);
        sound("drum", 87, 0.52, 0.17);
        sound("iron", 252, 0.92, 0.126);
        sound("iron", 674, 1.64, 0.085, 0.016);
        air(1310, 0.29, 0.19);
        break;
      case "call":
      case "knock":
      case "long": {
        const h = w === 5 ? 392 : 294;
        if (key !== "long") {
          bell(h, 0.36, 0.138);
          bell(h, 0.36, 0.135, 0.4);
        }
        if (key !== "knock") bell(h, 1.99, 0.154, key === "call" ? 0.99 : 0);
        break;
      }
      case "bird":
      case "wing":
      case "air":
        if (key !== "bird") detail("air", 0.093, 0.67, 0.85);
        air(780, 0.85, 0.08, 0, 2100);
        if (key !== "air") {
          sound("flute", 870 * variance, 0.3, 0.05, 0, 1360);
          sound("flute", 1250 * variance, 0.27, 0.041, 0.196, 782);
        }
        break;
      case "rewind":
      case "sand":
      case "swell":
      case "sigh":
      case "turbine":
        sound("noise", 295, 1.19, 0.143, 0, 2150, 0, 0.35);
        if (key === "rewind" || key === "swell")
          chord([10, 7, 4, 2, 0], 0.59, 0.1, 0.11, "lute");
        break;
      case "memory":
      case "charge":
      case "pulse":
      case "bolt":
        sound("silk", 186, 0.8, 0.105, 0, 373);
        sound("silk", 376, 0.84, 0.078, 0, 373);
        if (key !== "memory") sound("skin", 112, 0.31, 0.143);
        break;
      case "touch":
      case "step":
      case "carry":
      case "plate":
        sound("wood", 194 * variance, 0.161, 0.104);
        air(1266, 0.092, 0.089);
        break;
      case "vine":
      case "seed":
      case "rope":
        sound("wood", 141, 0.429, 0.101, 0, 273);
        air(1080, 0.41, 0.138);
        break;
      case "valve":
      case "chain":
      case "wheel":
      case "machine":
      case "ratchet":
        detail("strike", 0.105, 0.32);
        for (let j = 0; j < 3; j++)
          sound(
            j % 2 ? "iron" : "wood",
            (j % 2 ? 380 : 155) * variance,
            0.2,
            0.08,
            j * 0.079,
          );
        air(440, 0.53, 0.13);
        break;
    }
  }
  stop(keepBeat = false) {
    if (this.sleeping && !this.frame && !this.active.size && !this.book) return;
    for (const v of [...this.active]) this.release(v, 0.064);
    this.cool.clear();
    this.frame = null;
    this.beds = [];
    this.sleeping = true;
    this.until = 0;
    this.ducked = false;
    this.state = null;
    this.line = null;
    this.listener = null;
    this.boss = null;
    this.layout = null;
    if (!keepBeat) {
      this.book = null;
      this.step = 0;
      this.lastShot = null;
    }
  }
  // Three persistent emitters per landscape: wind, nearest flow, and resonance.
  ambience(s, l, now) {
    const [low, high, q, detail, period] = this.book.weather;
    const at = (x, y) => perspective(s, this.seat, x, y);
    const listenerX =
      this.seat == null ? (s.p[0].x + s.p[1].x) * 0.5 : s.p[this.seat].x;
    let nearest = null;
    for (const [a, b, h, k] of l.pools) {
      const pos = at(clamp(listenerX, a, b), h);
      if (!nearest || nearest.level < pos.level)
        nearest = {
          ...pos,
          hz: k === "lava" ? 213 : k === "sand" ? 2030 : 1010,
        };
    }
    if (l.fall) {
      const pos = at(...l.fall);
      if (!nearest || nearest.level < pos.level) nearest = { ...pos, hz: 1690 };
    }
    const b = s.b,
      highWind =
        this.world === 4 ? 0.012 * Math.max(0, s.p[this.seat ?? 0].y) : 0;
    const breeze = Math.sin((now - this.epoch) * 0.52);
    const feeds = [
      [
        low * (1.03 + 0.2 * breeze),
        0.117 + highWind + 0.021 * breeze,
        breeze * 0.44,
        q,
      ],
      [
        nearest?.hz || high,
        nearest?.level * 0.158 || 0.027,
        nearest?.pan ?? -0.45,
        0.68,
      ],
      [
        b?.hp ? signatures[this.world][3] * 0.45 : high * 0.54,
        b?.hp ? 0.069 * at(b.x, b.y).level : 0.032,
        b?.hp ? at(b.x, b.y).pan : 0.48,
        2.5,
      ],
    ];
    feeds.forEach(([hz, v, pan, width], j) => {
      let voice = this.beds[j];
      if (!voice) {
        voice = this.voice("noise", hz, 1, 0, pan, "air", 1, now, {
          loop: true,
          q: width,
        });
        if (!voice) return;
        this.beds[j] = voice;
      }
      set(
        voice.volume.gain,
        v * (now < this.until ? 0.44 : this.state === "film" ? 0.68 : 1),
        now,
        0.37,
      );
      set(voice.stereo.pan, pan, now, 0.19);
      set(voice.filter.frequency, hz, now, 0.41);
    });
    if (now >= this.nextDetail) {
      this.nextDetail = now + period * (0.87 + 0.39 * this.rand());
      this.cue(detail, s.p[0].x + 16 * this.rand() - 8, 2);
    }
    if (
      b?.hp &&
      !s.story?.cut &&
      !b.warn &&
      !b.attack &&
      now >= this.nextMove
    ) {
      this.cue("stride", b.x, b.y);
      this.nextMove = now + 2.8 + this.rand() * 1.7;
    }
  }
  music(now) {
    if (!this.book || this.sleeping) return;
    const b = this.book,
      beat = 30 / b.bpm;
    if (this.next < now - 0.05) {
      this.step += Math.floor((now - this.next) / beat);
      this.next = now + 0.016;
    }
    while (this.next < now + 0.16) {
      const time = Math.max(now, this.next);
      barStep(
        this.world,
        this.step++,
        this.state,
        this.boss?.phase || 0,
        (layer, name, f, len, amp, pan, offset) => {
          if (layers[this.state][layer] < 0.01) return;
          this.voice(name, f, len, amp, pan, "music", 2, time + offset, {
            layer,
          });
        },
      );
      this.next += beat;
    }
  }
  update(s, l, seat, shot) {
    const now = this.c.currentTime,
      old = this.frame;
    if (
      old &&
      s.id === old.id &&
      (s.t < old.t ||
        (old.won && s.won) ||
        (s.t === old.t &&
          old.cut &&
          s.story?.cut === old.cut &&
          s.story.age < old.age))
    )
      return;
    const change = this.book !== books[l.world] || (old && old.id !== s.id);
    if (change) this.stop();
    if (this.sleeping) {
      this.world = l.world;
      this.book = books[l.world];
      this.sleeping = false;
      this.next = now + 0.016;
      this.step ??= 0;
      this.epoch = now;
      this.nextDetail = now + 1.76;
      this.nextMove = now + 2.4;
      this.nextAir = now;
      this.beds = [];
      this.left = [0, 1];
      this.walk = [0, 0];
      this.drive = 0;
      this.danger = 0;
    }
    this.listener = s;
    this.layout = l;
    this.seat = seat;
    this.boss = s.b;
    const prev = this.frame,
      cut = s.story?.cut;
    const fresh =
      !prev || s.room !== prev.room || s.t - prev.t > 15 || s.t < prev.t;
    if (prev && (fresh || cut !== prev.cut)) {
      for (const v of [...this.active])
        if (!v.loop && v.bus !== "music") this.release(v, 0.087);
      this.line = null;
      this.cool.clear();
      this.walk.fill(0);
      this.nextAir = now;
    }
    let state = transport(s, l);
    if (state === "danger") this.danger = now + 1.35;
    if (now < this.danger && ["field", "puzzle"].includes(state))
      state = "danger";
    const duck = now < this.until;
    if (
      this.state !== state ||
      this.ducked !== duck ||
      this.shot !== shot?.index ||
      fresh
    ) {
      this.state = state;
      this.ducked = duck;
      this.shot = shot?.index;
      const quiet =
        cut && (shot?.line[2] === "stoop" || shot?.line[3] === "face");
      this.stems.forEach((g, j) =>
        set(
          g.gain,
          layers[state][j] * (duck ? 0.28 : quiet ? 0.44 : 1),
          now,
          duck ? 0.026 : state === "climax" ? 0.22 : 0.44,
        ),
      );
    }
    if (s.won) {
      if (prev && !prev.won) {
        this.stop();
        this.world = l.world;
        this.book = books[l.world];
        this.listener = s;
        this.state = "victory";
        this.frame = sample(s);
        this.cue("home", ...l.exit);
      } else {
        this.stop();
        this.frame = sample(s);
      }
      return;
    }
    // A successful last hit may also enter the closing film on the same tick.
    if (
      cut &&
      prev &&
      !fresh &&
      cut !== prev.cut &&
      s.b?.dead &&
      s.events.some((e) => e.k === "restore" && e.t > prev.t)
    )
      this.cue("restore", 0, 3);
    if (cut && shot) {
      const id = cut + ":" + shot.index;
      if (this.line !== id) {
        this.line = id;
        if (shot.elapsed <= 12 && this.lastShot !== id) {
          this.lastShot = id;
          const key = cinema[cut]?.[shot.index];
          if (key)
            this.cue(
              key,
              undefined,
              undefined,
              shot.line[0],
              true,
              shot.line[3] === "sky" ? 0.105 : 0.041,
            );
        }
      }
    } else if (!cut) {
      for (const event of transitions(prev, s, l))
        this.cue(event.key, event.x, event.y, event.i);
      if (!fresh && prev.t < s.t) {
        s.p.forEach((p, i) => {
          const dx = Math.abs(p.x - prev.p[i].x);
          if (
            !p.down &&
            (p.on >= 0 || p.swim) &&
            Math.abs(p.v) > 0.75 &&
            dx < 1.6
          ) {
            this.walk[i] += dx;
            if (this.walk[i] > (Math.abs(p.v) > 4 ? 1.44 : 1.06)) {
              this.walk[i] = 0;
              this.cue("foot", p.x, p.y, i);
            }
          } else this.walk[i] = 0;
          if (
            s.id < 2 &&
            p.hold > 14 &&
            Math.floor(p.hold / 18) !== Math.floor((prev.p[i].hold || 0) / 18)
          )
            this.cue(i ? "jet" : "ignite", p.x, p.y, i);
        });
        if (now >= this.drive) {
          let best = 0,
            point;
          s.motion.forEach((m, j) => {
            const [a, r, h, , dx = 0, dy = 0] = l.slabs[j];
            const x = (a + r) / 2 + m * dx,
              y = h + m * dy,
              level = perspective(s, seat, x, y).level;
            if (Math.abs(m - prev.motion[j]) > 0.0005 && level > best) {
              point = [x, y];
              best = level;
            }
          });
          if (point && best > 0.23) {
            this.cue("machine", ...point);
            this.drive = now + 0.81 + this.rand() * 0.36;
          }
        }
      }
    }
    this.frame = sample(s);
    if (now >= this.nextAir) {
      this.ambience(s, l, now);
      this.nextAir = now + 0.21;
    }
    this.music(now);
  }
}
