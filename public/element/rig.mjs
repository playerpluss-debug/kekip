import * as T from "three";
import { castWeight } from "./presentation.mjs?v=45";
const V = T.Vector3, pi = Math.PI;

// Restore offsets before the actor mixer samples its next pose.
export function articulate(actor, p, i, t, dt, tug, box) {
  if (!actor.offsets) {
    actor.offsets = [];
    actor.root.traverse((b) => {
      if (b.isBone && /^(shoulder|elbow|hip|knee|ankle)_[LR]$/.test(b.name))
        actor.offsets.push({ b, base: b.quaternion.clone(), angle: 0 });
    });
  }
  for (const j of actor.offsets) {
    const { b, base } = j,
      [part, side] = b.name.split("_"),
      d = side === "L" ? 1 : -1;
    const wave = Math.sin(t * 6.5 + (d * pi) / 2);
    const bend = p.down ? 1 : p.carry || tug ? 0.52 : p.hold > 12 ? 0.22 : 0;
    let pose = { knee: bend, hip: -bend * 0.72, elbow: -bend * 0.55 };
    if (p.swim)
      pose = {
        hip: wave * 0.48,
        knee: 0.43 - 0.35 * wave,
        ankle: 0.28,
        shoulder: -1.6 + wave * 1.24,
        elbow: -0.54 - 0.44 * Math.cos(t * 6.5 + (d * pi) / 2),
      };
    else if (p.hang || p.haul || p.climb)
      pose = {
        shoulder: -2.76,
        elbow: p.hang ? -0.28 : -1.04,
        hip: d > 0 ? -1.06 : -0.42,
        knee: d > 0 ? 1.18 : 0.8,
      };
    else if (p.carry || tug)
      pose.shoulder = tug ? -1.2 : p.face * (box.x - p.x) > 0 ? -0.88 : -0.45;
    else if (p.dash) {
      pose.shoulder = 0.55 + d * 0.24;
      pose.hip = -0.5 + d * 0.44;
      pose.knee = 0.68 - d * 0.42;
    } else if (p.recoil) {
      const release = Math.sin((pi * p.recoil) / 19);
      pose.shoulder = i
        ? -1.1 - release * (0.62 + 0.2 * d)
        : -1.45 + release * 0.75;
      pose.elbow = i ? -0.28 : -0.9 * release;
      pose.knee = 0.36 * release;
    } else if (p.hold > 12) {
      const charge = Math.min(1, p.hold / 50);
      pose.shoulder = i ? -1.3 + 0.22 * wave : -0.74 - 0.45 * charge + d * 0.22;
      pose.elbow = i ? -0.36 + 0.22 * wave : -0.7 * charge;
      pose.knee = charge * (i ? 0.16 : 0.38);
    } else if (p.freeze) {
      pose.shoulder = -0.69 - 0.24 * d;
      pose.elbow = -0.46;
    } else if (p.down) pose.shoulder = -0.7 + d * 0.36;
    base.copy(b.quaternion);
    j.angle += ((pose[part] || 0) - j.angle) * (1 - Math.exp(-dt * 16));
    b.rotateX(j.angle);
  }
}

// Layer accents on top of the city mixer, then undo them before its next sample.
export function prepareRig(actor) {
  const names = [
    "head",
    "neck",
    "chest",
    "spine",
    "shoulder_L",
    "elbow_L",
    "wrist_L",
    "shoulder_R",
    "elbow_R",
    "wrist_R",
    "ankle_L",
    "ankle_R",
  ];
  const joints = names
    .map((n) => actor.root.getObjectByName(n))
    .filter((b) => b?.isBone);
  const frames = joints.map((b) => [b, new T.Quaternion()]);
  const vec = new V();
  const feet = joints.filter((b) => b.name.startsWith("ankle"));
  const sole = () =>
    Math.min(...feet.map((b) => b.getWorldPosition(vec).y)) -
    actor.root.position.y;
  const rest = sole();
  let saved = false,
    turn = 0,
    velocity = 0,
    rise = 0;
  actor.resetAccents = () => {
    if (saved) for (const [b, q] of frames) b.quaternion.copy(q);
    actor.root.position.y -= rise;
    rise = 0;
    saved = false;
  };
  actor.accents = (p, i, t, dt, d, mate) => {
    const a = d?.actors[i],
      film = !!d?.cut;
    const talk = a && d.who === i ? d.weight : 0;
    const settled =
      film || (!p.down && !p.swim && !p.hang && !p.haul && p.on >= 0);
    const idle = settled && (a ? a.mode === "idle" : Math.abs(p.v) < 0.25);
    const breath = Math.sin(t * (i ? 2.2 : 2.68) + i * 2.4);
    const beat = !talk
      ? 0
      : talk *
        (0.65 * Math.sin(d.elapsed * 0.23) + 0.35 * Math.sin(d.elapsed * 0.47));
    const glance =
      idle && !film && Math.abs(mate.x - p.x) < 4
        ? Math.sin(t * 0.94 + i) * 0.09
        : 0;
    const spell = a ? 0 : castWeight(p);
    const landing = settled && !film ? Math.sin((pi * p.land) / 10) : 0;
    const recover =
      !film && p.inv > 76 && !p.haul ? Math.sin((pi * (100 - p.inv)) / 24) : 0;
    const drop =
      !settled && !p.swim && !p.hang && !p.haul && !p.down
        ? T.MathUtils.clamp(-p.vy / 9, -1, 1)
        : 0;
    const change = T.MathUtils.clamp(
      (velocity - p.v) * p.face * 0.065,
      -0.27,
      0.27,
    );
    turn += ((film ? 0 : change) - turn) * (1 - Math.exp(-dt * 14));
    velocity = p.v;
    const concern = a && ["stoop", "brace"].includes(d.action) ? d.weight : 0;
    const startled = a && d.action === "startle" ? d.weight : 0;
    const attention = film && d.action === "point" ? -0.17 * d.weight : 0;
    const sway = idle ? 0.027 * Math.sin(t * 1.14 + i) : 0;
    const hand =
      talk && !a.reach && !a.gesture
        ? talk * (0.22 + 0.13 * Math.sin(d.elapsed * 0.082))
        : 0;
    for (const [b, q] of frames) {
      q.copy(b.quaternion);
      const [part, side] = b.name.split("_"),
        sign = side === "L" ? 1 : -1;
      if (part === "chest") {
        b.rotateX(
          0.018 * breath +
            0.15 * landing +
            0.13 * recover +
            0.09 * drop +
            turn +
            0.15 * concern,
        );
        b.rotateY(spell * (i ? -0.21 : 0.26) + sway + beat * 0.045);
        b.rotateZ(sway + spell * (i ? 0.14 : -0.08));
      } else if (part === "head") {
        b.rotateX(
          attention +
            beat * 0.062 +
            concern * 0.16 -
            0.13 * startled -
            0.05 * drop +
            0.016 * breath,
        );
        b.rotateY(glance + 0.06 * Math.sin(t * 1.51 + i) * Number(idle));
        b.rotateZ(-sway * 1.7 + 0.096 * concern * (i ? 1 : -1));
      } else if (part === "neck") b.rotateX(-0.45 * turn + 0.054 * landing);
      else if (part === "spine") b.rotateZ(sway * 0.68);
      else if (part === "shoulder") {
        b.rotateZ(
          sign *
            (0.018 * breath +
              0.15 * startled +
              0.16 * landing +
              0.18 * Math.max(0, drop)),
        );
        if (side === "L")
          b.rotateX(-hand - spell * (i ? 1.08 : 0.32) + 0.08 * recover);
      } else if (part === "elbow" && side === "L")
        b.rotateX(-hand * 1.36 - spell * (i ? 0.38 : 0.74) - 0.16 * concern);
      else if (part === "wrist")
        b.rotateZ(sign * (0.044 * breath + 0.22 * spell + 0.18 * hand));
    }
    saved = true;
    if (settled && feet.length === 2) {
      rise = T.MathUtils.clamp(
        rest - sole(),
        idle ? -0.09 : -0.046,
        idle ? 0.09 : 0.046,
      );
      actor.root.position.y += rise;
    }
  };
}

