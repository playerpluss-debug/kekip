import { load } from "./undertow.mjs";
import { ease } from "./sea-motion.mjs";

const pulse = (n, d) =>
  n <= 0 || n >= d ? 0 : Math.sin((Math.PI * n) / d) ** 2;
// Cues use chapter ticks, never elapsed render time or a random timer.
export function acting(a, i) {
  const d = a.dock,
    k = a.skiff?.prism?.keeper,
    t = a.age;
  const start = !d.freeLook && !a.skiff && t < 90;
  const end = k?.phase === "free";
  const rescue = d.rescueAt ? pulse(t - d.rescueAt - 30 - i * 9, 122) : 0;
  const wish = d.wish?.lit ? pulse(t - d.wish.lit - 6, 100) : 0;
  // Answer one another after alignment; shield eyes on the first lighthouse sweep.
  const aligned = d.alignedAt == null ? 0 : pulse(t - d.alignedAt - i * 11, 47);
  const flash = d.litAt == null ? 0 : pulse(t - d.litAt - 6 - i * 3, 13);
  const bell = d.bellAt ? pulse(t - d.bellAt - (i === d.bellSeat ? 0 : 12), 36) : 0;
  const recoil = k?.phase === "recoil" || k?.phase === "wash" ? pulse(k.time - i * 3, 39) : 0;
  const answer = k?.phase === "pull" && k.taps[1-i] ? ease(k.taps[1-i] / 16) : 0;
  const relief = Math.max(
    bell * .8,
    d.greeting ? pulse(t-d.greeting.at-i*7,82) : 0,
    aligned,
    rescue,
    wish,
    end ? pulse(k.time - 12, 98) : 0,
  );
  const close = start ? 1 - ease((t - 44) / 29) : 0;
  const response = start ? pulse(t - i * 12, 60) : 0;
  const shock = Math.max(
    k?.phase === "hook" ? pulse(k.time - 12 - i * 6, 88) : 0,
    k?.phase === "wave" ? pulse(k.time, 60) : 0,
    d.gallery?.phase === "crack" ? pulse(d.gallery.age, 62) : 0,
  );
  const glance = !a.skiff && t > 90 ? pulse(((t + i * 81) % 252) - 118, 73) : 0;
  const g = d.sluice;
  const working = g?.held & (1 << i);
  const strain = working ? 0.5 + 0.5 * Math.sin(t * 0.15 + i) : 0;
  const brace = g?.stage==="push" && working ? ease(g.slide/38) : 0;
  const settle = g?.stage==="return" ? pulse(100-g.rise,100) : 0;
  const force = load(a);
  const exert = force*(.55+.45*Math.sin(t*.19+i*.72));
  const heat = a.fire===i;
  const surge = a.skiff?.surf ? force : 0;
  const smile = Math.max(
    0.53 * response,
    0.78 * relief,
    g?.stage === "return" ? 0.39 : 0,
  );
  const nod = start
    ? pulse(t - 15 - i * 14, 29)
    : end
      ? pulse(k.time - 37 - i * 9, 32)
      : 0;
  const blink = end
    ? pulse(k.time - 22 - i * 8, 10)
    : start
      ? pulse(t - 29 - i * 12, 8)
      : 0;
  const promise = end
    ? ease((k.time - 48 - i * 6) / 15) * (1 - ease((k.time - 85 - i * 5) / 19))
    : start && i === 0
      ? pulse(t - 3, 46)
      : 0;
  return {
    promise,
    smile: Math.max(smile,.62*surge),
    shock: Math.max(recoil, shock, strain * 0.32),
    blink: Math.max(recoil ** 5, blink, flash, heat ? .29*exert : 0),
    tilt: (i ? 1 : -1) * ((heat?.042:-.065)*exert + 0.092 * response + 0.105 * relief + .047*brace),
    nod:
      (heat?.104:.063)*exert-.18*surge + 0.095 * strain + .065*brace - .045*settle +
      0.116 * aligned -
      0.08 * flash +
      0.105 * nod + .1 * bell - .16 * recoil -
      0.071 * shock -
      0.084 * wish,
    look:
      (i ? 1 : -1) *
      (0.24 * answer + .22 * bell + 0.107 * glance +
        0.17 * close +
        0.19 * aligned +
        0.33 * rescue +
        0.04 * relief),
    close,
  };
}
export function portrait(lens, a, p, i) {
  if (a.chapter !== 12) return false;
  const k = a.skiff?.prism?.keeper;
  const finale = k?.phase === "free" && k.time >= 44 && k.time < 91;
  if (!finale && (a.skiff || a.dock.freeLook || a.age >= 53)) return false;
  const u = ease(finale ? (k.time - 44) / 47 : a.age / 53);
  const side = i ? 1 : -1;
  const range = 1 + Math.max(0, 0.8 - lens.aspect) * 1.25;
  const height = p.y + (i ? 1.24 : 1.16);
  lens.position.set(
    p.x - side * (finale ? 1.31 + 0.21 * u : 1.05 + 0.22 * u),
    height + 0.14 - 0.13 * u,
    p.z - (finale ? 0.32 + 0.06 * u : 1.07 + 0.12 * u) * Math.min(1.13, range),
  );
  lens.lookAt(p.x - side * 0.062, height + 0.035, p.z);
  return true;
}
// Apply only after the actor and reach layers have sampled their poses.
// Record every touched channel, including legacy eyelid in-betweens.
export function performanceLayer(root) {
  const head = root.getObjectByName("head");
  const base = head?.quaternion.clone(),
    channels = [];
  let active = false;
  root.traverse((mesh) => {
    if (!mesh.morphTargetInfluences) return;
    for (const [name, index] of Object.entries(
      mesh.morphTargetDictionary || {},
    )) {
      let fn;
      if (name === "Smile") fn = (c) => c.smile;
      else if (/^Cheek_[LR]_Raise$/.test(name)) fn = (c) => c.smile * 0.43;
      else if (/^Brow_[LR]_Raise$/.test(name))
        fn = (c) => c.shock * 0.67 + c.smile * 0.17;
      else if (name === "Look_Left" || name === "Look_Right")
        fn = (c) =>
          Math.max(0, (name === "Look_Left" ? 1 : -1) * c.look * 0.38);
      else if (name === "BlinkReveal") fn = (c) => c.blink;
      else if (/^(Blink|close)(25|50|75|100)$/.test(name)) {
        const step = Number(name.match(/\d+/)[0]) / 25;
        fn = (c) => Math.max(0, 1 - Math.abs(c.blink * 4 - step));
      }
      if (fn)
        channels.push({
          arr: mesh.morphTargetInfluences,
          index,
          fn,
          blink: /^(Blink|close)/.test(name),
        });
    }
  });
  function restore() {
    if (!active) return;
    if (head) head.quaternion.copy(base);
    for (const m of channels) m.arr[m.index] = m.saved;
    active = false;
  }
  return {
    restore,
    apply(c) {
      restore();
      active = true;
      if (head) {
        base.copy(head.quaternion);
        head.rotateY(c.look);
        head.rotateX(c.nod);
        head.rotateZ(c.tilt);
      }
      for (const m of channels) {
        const v = (m.saved = m.arr[m.index]);
        if (m.blink && c.blink > 0) m.arr[m.index] = m.fn(c);
        else m.arr[m.index] = Math.max(v, m.fn(c));
      }
    },
  };
}
