import { Soundscape, settings, defaults } from "./soundscape.mjs?v=duet42";
const key = "kekip.element.mix.v1";
export function readMix(storage) {
  try {
    return settings(JSON.parse((storage ?? localStorage).getItem(key)));
  } catch {
    return settings();
  }
}
export function writeMix(value, storage) {
  const safe = settings(value);
  try {
    (storage ?? localStorage).setItem(key, JSON.stringify(safe));
  } catch {}
  return safe;
}
let ctx,
  stage,
  clock,
  background = false,
  levels = readMix();
export function audio() {
  if (background || document.hidden) return;
  try {
    if (!ctx || ctx.state === "closed") {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio({ latencyHint: "interactive" });
      free();
      stage = new Soundscape(ctx, levels);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  } catch (error) {
    console.warn("Element ses sistemi", error);
  }
}
export function silence(reset = false) {
  if (clock !== undefined) {
    clearInterval(clock);
    clock = undefined;
  }
  if (reset) free();
  if (stage && (reset || !stage.sleeping)) stage.stop(!reset);
}
export function score(s, l, seat) {
  if (!stage || background || document.hidden || ctx.state !== "running")
    return;
  preload(l.world);
  stage.update(s, l, seat, s.story?.cut ? TempleStory.read(s) : null);
  // Independent of rendering cadence. Both paths consume the same next-beat cursor.
  if (s.won) {
    clearInterval(clock);
    clock = undefined;
  } else if (clock === undefined)
    clock = setInterval(() => {
      if (!document.hidden && ctx.state === "running")
        stage.music(ctx.currentTime);
    }, 60);
}
export function installMixer(onOpen) {
  const panel = document.getElementById("mix"),
    sliders = panel.querySelectorAll("input");
  const toggle = panel.querySelector("#muted"),
    buttons = document.querySelectorAll("[data-sound]");
  function draw() {
    for (const input of sliders) {
      const v = levels[input.name];
      input.value = v;
      input.style.setProperty("--amount", v + "%");
      input.parentNode.querySelector("span").textContent = v + "%";
    }
    toggle.setAttribute("aria-pressed", String(levels.muted));
    toggle.textContent = levels.muted ? "Sesi aç" : "Sessize al";
    for (const b of buttons)
      b.textContent =
        levels.muted || !levels.master ? "Ses kapalı" : "Ses ayarları";
  }
  function apply(patch) {
    levels = writeMix({ ...levels, ...patch });
    stage?.mix(levels);
    draw();
    if (!levels.muted)
      stage?.preview(
        Object.keys(patch)[0] === "muted" ? "master" : Object.keys(patch)[0],
      );
  }
  sliders.forEach(
    (input) => (input.oninput = () => apply({ [input.name]: +input.value })),
  );
  toggle.onclick = () => apply({ muted: !levels.muted });
  panel.querySelector("#mixDefault").onclick = () => apply(defaults);
  panel.querySelector("#mixClose").onclick = () => panel.close();
  for (const b of buttons)
    b.onclick = () => {
      onOpen();
      panel.showModal();
    };
  draw();
  function hide() {
    background = true;
    silence();
    if (stage?.active.size) stage.stop(true);
    ctx?.suspend().catch(() => {});
  }
  function show() {
    background = false;
    if (ctx) audio();
  }
  document.addEventListener("visibilitychange", () =>
    document.hidden ? hide() : show(),
  );
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", show);
  for (const event of ["pointerdown", "keydown", "touchend"])
    window.addEventListener(event, audio, { capture: true, passive: true });
}

// Existing CC0 transients only. Network completion populates a cache and
// cannot fire a late effect. The continuous score is entirely procedural.
const bank = {
  plank: "oga-footsteps_wood01-1128dc4",
  rock: "r3-fsstone2-fx-9f0e7ae",
  bubble: "oga-rpg-pack_rpg_sound_pack_inventory_bubble2-0f4207a",
  fracture: "bigsoundbank-ice-33fbcff",
  strike: "impact-sounds_impactsoft_heavy_003-405bc6e",
  earth: "r2-combat-part-earth-spell-impact-1_s07-fx-c8d021f",
  fault: "r2-combat-part-earth-spell-impact-3_s07-fx-fa5bb43",
  air: "r2-general2-sfx100v2_air_01-fx-9f5d604",
  swish: "oga-rpg-pack_rpg_sound_pack_battle_swing-7d4bf68",
};
const regions = [
  ["plank", "earth", "air"],
  ["strike", "fault"],
  ["fracture", "air"],
  ["fault", "swish"],
  ["swish", "air", "plank"],
  ["earth", "fracture", "swish"],
];
let request, region;
function free() {
  request?.abort();
  request = region = undefined;
  stage?.clips.clear();
}
function preload(world) {
  if (region === world || levels.muted || !levels.master) return;
  free();
  region = world;
  request = new AbortController();
  const { signal } = request;
  for (const name of ["rock", "bubble", ...regions[world]]) {
    fetch("../party-lab/kekipoly-audio/audio/" + bank[name] + ".mp3", {
      signal,
      cache: "force-cache",
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.arrayBuffer();
      })
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((buffer) => {
        if (signal.aborted) return;
        const channel = buffer.getChannelData(0);
        let start = 0;
        while (start < channel.length && Math.abs(channel[start]) < 0.025)
          start++;
        stage.clips.set(name, {
          buffer,
          offset: Math.max(0, start / buffer.sampleRate - 0.008),
        });
      })
      .catch(() => {
        /* The synthesized attack is always present. */
      });
  }
}
