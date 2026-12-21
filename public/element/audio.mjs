// Existing KEKIP CC0 bank. See credits.md.
const bank = {
  19: "../party-lab/kekipoly-audio/audio/r2-combat-part-earth-spell-impact-1_s07-fx-c8d021f.mp3",
  20: "../party-lab/kekipoly-audio/audio/r2-combat-part-earth-spell-impact-3_s07-fx-fa5bb43.mp3",
  23: "../party-lab/kekipoly-audio/audio/bigsoundbank-ice-33fbcff.mp3",
  25: "../party-lab/kekipoly-audio/audio/r3-fsheal-fx-74af612.mp3",
  27: "../party-lab/kekipoly-audio/audio/r3-fsbounce-fx-9d8def6.mp3",
  28: "../party-lab/kekipoly-audio/audio/oga-footsteps_wood01-1128dc4.mp3",
  29: "../party-lab/kekipoly-audio/audio/r2-field-gravel-fx-0f3cea1.mp3",
  30: "../party-lab/kekipoly-audio/audio/r2-field-snow1-fx-4a98948.mp3",
  31: "../party-lab/kekipoly-audio/audio/r3-fsstone2-fx-9f0e7ae.mp3",
  39: "../party-lab/kekipoly-audio/audio/r2-general2-sfx100v2_air_01-fx-9f5d604.mp3",
  41: "../party-lab/kekipoly-audio/audio/oga-rpg-pack_rpg_sound_pack_inventory_bubble2-0f4207a.mp3",
  50: "../party-lab/kekipoly-audio/audio/oga-levelup-powerup_coin01-1cb5288.mp3",
  56: "../party-lab/kekipoly-audio/audio/r3-jumpland-fx-e448878.mp3",
  60: "../party-lab/kekipoly-audio/audio/impact-sounds_impactsoft_heavy_003-405bc6e.mp3",
  61: "../party-lab/kekipoly-audio/audio/r3-best-fx-29264fb.mp3",
  63: "../party-lab/kekipoly-audio/audio/oga-rpg-pack_rpg_sound_pack_battle_swing-7d4bf68.mp3",
  64: "../party-lab/kekipoly-audio/audio/r4-fs-369328-2b90e03.mp3",
  66: "../party-lab/kekipoly-audio/audio/r3-fssea-amb-d41ad1f.mp3",
  67: "../party-lab/kekipoly-audio/audio/field-forest3-c1e502d.mp3",
  69: "../party-lab/kekipoly-audio/audio/r3-dungeon-amb-0d8c9fb.mp3",
  70: "../party-lab/kekipoly-audio/audio/r3-cave2-amb-0d1b9dc.mp3",
  72: "../party-lab/kekipoly-audio/audio/r5-fs-739142-86b365e.mp3",
  73: "../party-lab/kekipoly-audio/audio/r5-fs-791046-acde442.mp3",
  75: "../party-lab/kekipoly-audio/audio/music-elf-f8594e0.mp3",
  76: "../party-lab/kekipoly-audio/audio/music-darkelf-11150fd.mp3",
  79: "../party-lab/kekipoly-audio/audio/music-tribe-765b3c0.mp3",
  82: "../party-lab/kekipoly-audio/audio/r2-field-danger-music-9538b89.mp3",
  83: "../party-lab/kekipoly-audio/audio/music-shaman-faa5ecc.mp3",
  84: "../party-lab/kekipoly-audio/audio/r2-field-fight-music-dfe9833.mp3",
  85: "../party-lab/kekipoly-audio/audio/music-battle-85190a6.mp3",
};
let ctx,
  bus,
  bed,
  track,
  lastStep = 0,
  paused = false;
const clips = new Map(),
  cool = new Map(),
  voices = new Map();
function getClip(id) {
  if (!clips.has(id))
    clips.set(
      id,
      fetch(bank[id])
        .then((r) => {
          if (!r.ok) throw Error(r.status);
          return r.arrayBuffer();
        })
        .then((b) => ctx.decodeAudioData(b))
        .catch(() => null),
    );
  return clips.get(id);
}
export function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.gain.value = 0.53;
    bus.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    for (const id of [28, 27, 63, 41, 60]) getClip(id);
  }
  ctx.resume();
}
export function mute(off) {
  if (ctx) bus.gain.setTargetAtTime(off ? 0 : 0.53, ctx.currentTime, 0.035);
}
function loop(id, prev, level) {
  if (prev?.id === id) return prev;
  if (prev) {
    prev.volume.setTargetAtTime(0, ctx.currentTime, 0.05);
    setTimeout(() => {
      prev.element.pause();
      prev.element.removeAttribute("src");
      prev.element.load();
      prev.node.disconnect();
      prev.gain.disconnect();
    }, 270);
  }
  const element = new Audio(bank[id]),
    node = ctx.createMediaElementSource(element),
    volume = ctx.createGain();
  volume.gain.value = 0;
  volume.gain.setTargetAtTime(level, ctx.currentTime, 0.35);
  node.connect(volume).connect(bus);
  element.loop = true;
  element.play().catch(() => {});
  return { element, node, volume: volume.gain, id, gain: volume };
}
export function silence() {
  if (paused) return;
  paused = true;
  for (const layer of [track, bed]) layer?.element.pause();
}
let streams = [0, 0],
  listener = 0,
  nextAmbience = 0;
function attenuate(x) {
  return 1 / (1 + Math.abs(x - listener) * 0.16);
}
// Two short taps, then one sustained answer. Trigger on crossings, never catch
// up a whole phrase on reconnect. The existing mix bus owns mute and gain.
let phrase = null,
  mark = -1;
function chime(story) {
  const cut = story?.cut;
  if (!cut) {
    phrase = null;
    return;
  }
  const age = story.age;
  if (cut !== phrase || age < mark) {
    phrase = cut;
    mark = age - 1;
  }
  const beats = {
    vigil: [32, 57, 96],
    call: [18, 43, 79],
    pact: [562, 586, 624],
    dawn: [14, 40, 79],
  }[cut];
  beats?.forEach((beat, i) => {
    if (mark >= beat || age < beat || age - beat > 9) return;
    const start = ctx.currentTime,
      len = i === 2 ? 1.85 : 0.32;
    for (const [factor, amp] of [
      [1, 0.15],
      [2.01, 0.048],
      [2.73, 0.021],
    ]) {
      const tone = ctx.createOscillator(),
        env = ctx.createGain();
      tone.frequency.value = (cut === "dawn" ? 392 : 294) * factor;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(amp, start + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, start + len);
      tone.connect(env).connect(bus);
      tone.onended = () => {
        tone.disconnect();
        env.disconnect();
      };
      tone.start(start);
      tone.stop(start + len + 0.02);
    }
  });
  mark = age;
}
export function score(s, l, seat) {
  if (!ctx || ctx.state !== "running" || s.won) return;
  chime(s.story);
  if (paused) {
    paused = false;
    for (const layer of [track, bed]) layer?.element.play().catch(() => {});
  }
  listener = seat == null ? (s.p[0].x + s.p[1].x) / 2 : s.p[seat].x;
  if (ctx.currentTime >= nextAmbience) {
    nextAmbience = ctx.currentTime + 1.1;
    for (const [x, r, , k] of l.pools) {
      const c = (x + r) / 2;
      if (attenuate(c) > 0.35)
        play(
          k === "lava" ? 19 : k === "sand" ? 39 : 41,
          0.12 * attenuate(c),
          0.8,
          k === "lava" ? 0.49 : 0.79,
          c,
        );
    }
    if (l.fall) play(39, 0.13 * attenuate(l.fall[0]), 0.87, 0.6, l.fall[0]);
  }
  if (s.id < 2)
    s.p.forEach((p, i) => {
      if (p.hold > 14 && (!streams[i] || ctx.currentTime > streams[i])) {
        streams[i] = ctx.currentTime + 0.32;
        play(i ? 66 : 39, 0.19 * attenuate(p.x), 0.46, i ? 1.55 : 0.64, p.x);
      }
    });
  const k = Temple.type(s),
    w = l.world;
  track = loop(k === "hunt" ? 85 : [75, 84, 76, 79, 83, 82][w], track, 0.25);
  bed = loop(
    ["river", "stream", "douse"].includes(k) ? 66 : [67, 69, 70, 73, 72, 66][w],
    bed,
    0.19,
  );
  if (s.t - lastStep > 16 || lastStep > s.t) {
    lastStep = s.t;
    const v = s.p.find((x) => Math.abs(x.v) > 1.6 && x.on >= 0 && !x.down);
    if (v)
      play(
        v.swim
          ? 41
          : ({
              lift: 31,
              swing: 28,
              ice: 30,
              brittle: 30,
              frozen: 30,
              bridge: 28,
            }[l.slabs[v.on]?.[3]] ?? [28, 31, 30, 29, 28, 31][w]),
        0.14,
        0.21,
        1.02 + Math.sin(s.t) * 0.08,
        v.x,
      );
  }
}
async function play(id, level, duration, rate = 1, x = listener) {
  if (!ctx || ctx.state !== "running") return;
  const start = ctx.currentTime;
  if (start - (cool.get(id) ?? -1) < 0.126) return;
  cool.set(id, start);
  const buffer = await getClip(id);
  if (!buffer || ctx.currentTime - start > 0.27 || cool.get(id) !== start)
    return;
  const t = ctx.currentTime,
    old = voices.get(id);
  if (old) {
    old.g.gain.cancelScheduledValues(t);
    old.g.gain.setTargetAtTime(0, t, 0.012);
    old.o.stop(t + 0.065);
  }
  const o = ctx.createBufferSource(),
    g = ctx.createGain();
  o.buffer = buffer;
  o.playbackRate.value = rate;
  const d = Math.min(duration, buffer.duration / rate);
  g.gain.value = level;
  g.gain.setValueAtTime(level, t + d * 0.58);
  g.gain.linearRampToValueAtTime(0, t + d);
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.tanh((x - listener) * 0.17) * 0.86;
  o.connect(g).connect(pan).connect(bus);
  o.start(t);
  o.stop(t + d);
  voices.set(id, { g, o });
  o.onended = () => {
    if (voices.get(id)?.o === o) voices.delete(id);
    g.disconnect();
    o.disconnect();
  };
}
export function fx(i, x = listener) {
  if (i >= 18) {
    const cue = [
      [20, 0.34, 0.66, 0.62],
      [39, 0.27, 0.92, 0.72],
      [50, 0.27, 0.53, 1.29],
      [61, 0.32, 1.48, 0.9],
      [28, 0.24, 0.54, 0.7],
    ][i - 18];
    if (cue) play(...cue, x);
    return;
  }
  const id = [
    27, 50, 60, 63, 41, 20, 25, 28, 31, 30, 29, 39, 23, 19, 41, 64, 20, 61,
  ][i];
  if (id !== undefined)
    play(
      id,
      (i >= 7 && i <= 12 ? 0.19 : 0.37) * attenuate(x),
      i === 17 ? 2 : i === 6 ? 0.49 : i === 16 ? 0.85 : 0.41,
      i === 13 ? 1.22 : 1,
      x,
    );
}
