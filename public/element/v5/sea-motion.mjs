import { deadline, pullWeight } from "./keeper.mjs";
const clamp = (v) => Math.max(0, Math.min(1, v));
export function ease(v) {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
}
export const wheelAngle = (b) => -0.93 * b.wheel;
export function crew(b, i, age) {
  const k = b.prism?.keeper;
  const breath = Math.sin(age * 0.045 + i * 1.37);
  const roll =
    0.09 * Math.sin(age * 0.065 - 0.45) + 0.045 * Math.sin(age * 0.031 + i);
  const load =
    k?.phase === "brake"
      ? i === k.fire
        ? k.heat / 100
        : Math.abs(b.wheel)
      : b.sail;
  const pull = pullWeight(k, i);
  const release = k?.phase === "free" ? ease((k.time - 24) / 28) : 0;
  const glance =
    k?.phase === "free" ? Math.sin(Math.PI * clamp((k.time - 18) / 82)) : 0;
  const impact = b.surge ? Math.sin((Math.PI * b.surge) / 48) : 0;
  return {
    prepare: b.primeTicks ? Math.sin(Math.PI*b.primeTicks/54) : 0,
    roll: roll - .12 * (b.v || 0) - .07 * (b.wheel || 0) * load,
    breath,
    load,
    pull,
    release,
    glance: glance * (i ? 1 : -1),
    impact,
  };
}
// Two equal links. The pole vector points away from the torso and down.
// Project it onto the plane normal to the shoulder-to-wrist direction.
export function linkage(start, goal, s, length = 2.72) {
  const delta = goal.map((v, i) => v - start[i]),
    d = Math.hypot(...delta);
  const axis = d < 1e-6 ? [s, 0, 0] : delta.map((v) => v / d);
  const span = Math.min(d, 2 * length - 0.002);
  const pole = [s * 0.35, -1, 0.27];
  const dot = pole.reduce((n, x, i) => n + x * axis[i], 0);
  let perp = pole.map((x, i) => x - axis[i] * dot);
  if (Math.hypot(...perp) < 1e-6) perp = [-axis[1], axis[0], 0];
  const h =
    Math.sqrt(length * length - (span * span) / 4) / Math.hypot(...perp);
  const end = start.map((x, i) => x + span * axis[i]);
  return { end, elbow: start.map((x, i) => (x + end[i]) / 2 + h * perp[i]) };
}
export function machine(b, t, z) {
  const r = b.prism,
    k = r.keeper,
    phase = k.phase;
  const f = phase === "hook" ? k.time / deadline(k) : 0;
  const recover = phase === "recoil" || (phase === "brake" && k.time < 42);
  const back = recover ? 1 - ease(k.time / 42) : 0;
  const wind = ease(f / 0.48),
    drop = ease((f - 0.76) / 0.24);
  const strike = phase === "hook" ? wind : back;
  const wave = phase === "wave" ? k.time / deadline(k) : 0;
  const rise = r.step >= 2 ? (phase === "steam" ? ease(k.time / 48) : 1) : 0;
  const slam = wave ? ease(wave / 0.21) * (1 - ease((wave - 0.21) / 0.48)) : 0;
  // Counterweight rises before the blow. A damped return starts at
  // contact and tapers to zero before the next network phase.
  const windup = ease(wave/.095)*(1-ease((wave-.095)/.115));
  const settle = Math.max(0,wave-.21);
  const bounce = Math.sin(settle*34)*Math.exp(-settle*8)*
    (1-ease((settle-.32)/.27));
  const recoil = recover ? Math.sin(k.time*.21)*back : 0;
  const load = Math.sin(Math.PI*wind)*(1-drop);
  const lift = ease(r.open / 62);
  const y =
    4.82 +
    0.115 * Math.sin(2 * t) +
    .33*windup + .21*bounce + .12*recoil - .18*load +
    lift * 11 -
    1.02 * slam -
    0.28 * (drop + back);
  const depth = z + 1.85 - .36*windup + .23*slam - .17*recoil;
  const arms = [-1, 1].map((s) => {
    const a = s === -k.side ? strike : 0;
    const joint = [s * 1.94, y - 0.53, depth];
    const goal = [
      s * (5.72 - 3.42 * a + .25*windup),
      y - 0.61 + 2 * rise + .47*windup + .3*bounce - 4.82 * slam + a * (2.97 - 2.26 * (drop + back)),
      depth + 1.46 + 3.12 * a,
    ];
    return { s, joint, ...linkage(joint, goal, s) };
  });
  return { arms, y, depth, slam, drop, back, f, lift };
}
