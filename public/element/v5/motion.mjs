import { crankPose } from "./load-path.mjs";
// Presentation only. All times are seconds except the fixed-step events on p.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (x, y, rate, dt) => x + (y - x) * (1 - Math.exp(-rate * dt));
export function motion() {
  let mode = "idle",
    previous,
    lean = 0,
    bank = 0,
    burst = 0,
    tuck = 0,
    impact = 0,
    side = 1;
  return (p, elapsed) => {
    const dt = clamp(elapsed, 0, 0.1),
      speed = Math.hypot(p.vx, p.vz);
    const reset =
      !previous || p.scene !== previous.scene || p.deaths !== previous.deaths;
    if (reset) {
      mode = "idle";
      lean = bank = burst = tuck = impact = 0;
      previous = {
        scene: p.scene,
        deaths: p.deaths,
        speed,
        heading: p.heading,
        vy: 0,
        floor: p.floor,
      };
    }
    const ground = !!p.floor;
    const delta = p.heading - previous.heading;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const accel = dt > 0 ? (speed - previous.speed) / dt : 0;
    // Use different enter/exit thresholds so network corrections don't restart a stride.
    if (speed < (mode === "idle" ? 0.26 : 0.12)) mode = "idle";
    else if (speed > (mode === "run" ? 2.55 : 3.15)) mode = "run";
    else mode = "walk";
    if (ground && !previous.floor) impact = clamp((-previous.vy - 2) / 9, 0, 1);
    if (!ground) impact = 0;
    if (p.dash) side = Math.sin(p.heading) >= 0 ? 1 : -1;
    burst = ease(
      burst,
      ground && p.dash && speed > 1 ? 1 : 0,
      p.dash ? 32 : 18,
      dt,
    );
    tuck = ground
      ? 0
      : ease(
          tuck,
          p.pulse ? Math.sin((Math.PI * 0.85 * p.pulse) / 15) : 0,
          26,
          dt,
        );
    const stride = clamp(speed / 5.6, 0, 1);
    lean = ease(
      lean,
      ground && !p.dash
        ? 0.085 * stride + clamp(accel * 0.004, -0.24, 0.14)
        : 0,
      16,
      dt,
    );
    bank = ease(
      bank,
      ground && dt > 0 ? clamp(turn / dt, -6, 6) * stride * 0.042 : 0,
      13,
      dt,
    );
    previous.speed = speed;
    previous.heading = p.heading;
    previous.vy = p.vy;
    previous.floor = p.floor;
    const land = impact;
    impact *= Math.exp(-dt * 12);
    const air = !ground
      ? {
          kind: p.vy < -7 ? "fall" : "jump",
          progress: clamp((8.3 - p.vy) / 16.6, 0, 1),
        }
      : p.land
        ? { kind: "land", progress: 1 - p.land / 9 }
        : null;
    return {
      mode,
      air,
      speed: Math.min(speed, 6.3),
      lean,
      bank,
      burst: p.power > 0 ? Math.max(burst, Math.min(1, p.power / 5)) : burst,
      glide: p.power < 0 ? Math.min(1, -p.power / 6) : 0,
      tuck,
      land,
      side,
    };
  };
}
// Restore before the shared rig samples its next clip, even on an idle frame.
export function overlay(actor) {
  const joints = {};
  for (const name of [
    "spine",
    "chest",
    "neck",
    "shoulder_L",
    "shoulder_R",
    "elbow_L",
    "elbow_R",
    "hip_L",
    "hip_R",
    "knee_L",
    "knee_R",
  ]) {
    const bone = actor.root.getObjectByName(name);
    if (bone?.isBone)
      joints[name] = { bone, base: bone.quaternion.clone(), changed: false };
  }
  const list = Object.values(joints);
  function restore() {
    actor.restoreReach?.();
    for (const j of list)
      if (j.changed) {
        j.bone.quaternion.copy(j.base);
        j.changed = false;
      }
  }
  function pose(name, x, y = 0, z = 0) {
    const j = joints[name];
    if (!j || Math.abs(x) + Math.abs(y) + Math.abs(z) < 0.0001) return;
    j.base.copy(j.bone.quaternion);
    j.changed = true;
    j.bone.rotateX(x);
    j.bone.rotateY(y);
    j.bone.rotateZ(z);
  }
  function apply({
    deck,
    air,
    lean,
    bank,
    burst,
    tuck,
    land,
    side,
    glide = 0,
    action,
    stroke,
    punch,
    progress,
    crank,
    pitch,
    balance,
    helm,
    crouch,
    impact,
    drift = 0,
    braced,
    crew,
    omega = 0,
    restTime,
    seat,
    rapport = 0,
    hot,
  }) {
    if (action === "point" || action === "glance") {
      const point = action === "point",
        wave = Math.sin(Math.PI * progress),
        turn = (point ? 1 : -1) * wave;
      pose("neck", 0.15 * wave, 0.59 * turn * (1 - progress), -0.09 * turn);
      pose("spine", -0.08 * wave, 0.23 * turn, 0.045 * turn);
      if (point) {
        pose("shoulder_R", -1.48 * wave, 0.13 * wave, 0.22 * wave);
        pose("elbow_R", -0.32 * Math.sin(Math.PI * Math.sqrt(progress)));
      } else {
        pose("shoulder_L", -0.68 * wave, 0, -0.26 * wave);
        pose("elbow_L", -1.26 * wave);
      }
      return;
    }
    if (action === "castLine") {
      const wind = Math.sin(Math.PI * Math.min(1, progress * 3)),
        reach = Math.sin(Math.PI * progress);
      pose("spine", 0.16 + 0.21 * reach, -0.31 * wind);
      pose("neck", 0.16);
      pose("shoulder_R", -1.08 + 0.98 * wind - 0.6 * reach, 0, 0.27);
      pose("shoulder_L", -0.84 - 0.48 * reach, 0, -0.26);
      pose("elbow_L", -0.45);
      pose("elbow_R", -0.37 - 0.65 * wind);
      pose("hip_L", -0.39);
      pose("knee_L", 0.56);
      return;
    }
    if (action === "float" && braced) {
      pose("spine", -0.24);
      for (const suffix of ["_L", "_R"]) {
        pose("shoulder" + suffix, -1.16);
        pose("elbow" + suffix, -0.76);
        pose("hip" + suffix, -0.55);
        pose("knee" + suffix, 0.88);
      }
      return;
    }
    if (action === "save" && deck) {
      const swing = Math.sin(progress * Math.PI);
      pose("spine", -0.28 * swing);
      pose("neck", 0.19 * swing);
      for (const sign of [-1, 1]) {
        const suffix = sign === 1 ? "_R" : "_L";
        pose(
          "shoulder" + suffix,
          -1.56 - 0.35 * (1 - progress),
          0,
          0.09 * sign,
        );
        pose("elbow" + suffix, -0.15 - 0.53 * progress);
        pose("hip" + suffix, -swing * (sign === 1 ? 0.65 : 0.28));
        pose("knee" + suffix, swing * (sign === 1 ? 0.84 : 0.54));
      }
      return;
    }
    if (action === "reel" || action === "float") {
      const pull = action === "reel",
        wave = pull ? Math.sin(progress * Math.PI) : stroke;
      pose("spine", pull ? 0.45 - 0.72 * wave : 0.14);
      pose("neck", pull ? -0.14 + 0.22 * wave : -0.22);
      for (const sign of [-1, 1]) {
        const suffix = sign === 1 ? "_R" : "_L";
        pose(
          "shoulder" + suffix,
          pull ? -1.24 + 0.41 * wave : -1.12 + sign * 0.48 * wave,
          0,
          sign * (pull ? 0.14 : 0.69),
        );
        pose("elbow" + suffix, pull ? -0.38 - 0.82 * wave : -0.52);
        pose("hip" + suffix, pull ? -0.34 * wave : -0.45 + 0.33 * sign * wave);
        pose("knee" + suffix, pull ? 0.56 * wave : 0.64);
      }
      return;
    }
    if (action === "slideWeight") {
      const drive = Math.sin(progress * Math.PI),
        strain = 0.5 + 0.5 * Math.sin(progress * 8 * Math.PI);
      pose("spine", 0.26 + 0.22 * drive, 0.04 * stroke);
      pose("neck", -0.23);
      for (const sign of [-1, 1]) {
        const side = sign === 1 ? "_R" : "_L";
        pose("hip" + side, -0.32 + sign * 0.18 * drive);
        pose("knee" + side, 0.41 + 0.19 * strain);
        pose("shoulder" + side, -1.35 - 0.15 * drive, 0, sign * 0.12);
        pose("elbow" + side, -0.31 - 0.32 * strain);
      }
      return;
    }
    if (["pendulum", "freeFall", "balanceDeck", "descent"].includes(action)) {
      const hanging = action === "pendulum",
        air = action === "freeFall" || action === "descent";
      pose(
        "spine",
        hanging ? -0.31 * balance : air ? 0.16 : 0.18 + 0.05 * stroke,
      );
      pose("neck", hanging ? 0.18 * balance : -0.13);
      for (const sign of [-1, 1]) {
        const s = sign === 1 ? "_R" : "_L";
        pose(
          "shoulder" + s,
          hanging ? -2.84 : air ? -0.72 : -0.86,
          0,
          sign * (hanging ? 0.11 : air ? 1.22 : 0.4),
        );
        pose("elbow" + s, hanging ? -0.25 : -0.58);
        pose(
          "hip" + s,
          hanging
            ? -0.36 + 0.28 * balance - 0.16 * omega + sign * 0.09 * omega
            : air
              ? -0.46 + sign * 0.26
              : -0.23,
        );
        pose(
          "knee" + s,
          hanging
            ? 0.57 + 0.19 * sign + 0.14 * Math.abs(omega)
            : air
              ? 0.85
              : 0.36,
        );
      }
      return;
    }
    if (action === "bell") {
      const arc = Math.sin(Math.PI * Math.sqrt(progress));
      pose("shoulder_R", -1.76 * arc, 0, 0.27 * arc);
      pose("elbow_R", -0.62 * arc);
      pose("neck", -0.24 * arc);
      pose("spine", 0.16 * arc, -0.23 * arc);
      return;
    }
    if (action === "winch") {
      const u = Math.min(1, progress * 4);
      const {force,twist}=crankPose(hot,progress);
      const bend=u*(hot ? .24+.16*force:.18+.31*progress);
      pose("spine",bend,twist*.31,hot?-.105*force:.039*force);
      pose("neck",-bend*.56,-twist*.19);
      for (const sign of [-1, 1]) {
        const side = sign > 0 ? "_R" : "_L";
        const load = bend*(1+sign*(hot?-.29:.24)*force);
        pose("hip" + side, -load, 0, sign*.046*u);
        pose("knee" + side, 1.6 * load);
        pose("shoulder" + side, -1.46 * u + bend, 0, sign * 0.17 * u);
        pose("elbow" + side, -0.38 * u - sign * 0.13 * u * stroke);
      }
      return;
    }
    if (action === "wish") {
      const release = Math.min(1, impact / 55),
        rise = Math.sin(release * Math.PI),
        strength = 1 - release * release;
      pose("neck", -0.28 * progress * strength);
      pose("spine", (0.13 - 0.23 * progress) * strength);
      for (const suffix of ["_L", "_R"]) {
        pose(
          "shoulder" + suffix,
          -(0.74 + 0.68 * progress + 0.88 * rise) * strength,
          0,
          (suffix === "_L" ? -1 : 1) * 0.32 * strength,
        );
        pose("elbow" + suffix, -0.55 * (1 - rise) * strength);
      }
      return;
    }
    if (action === "sail") {
      const {
        prepare = 0,
        roll = 0,
        breath = 0,
        load = 0,
        pull = 0,
        release = 0,
        glance = 0,
        impact = 0,
      } = crew || {};
      const reach = Math.abs(glance) * release;
      const weight = crouch + 0.06 * load + 0.04 * breath + .17*impact + (hot?.13:.24)*prepare;
      pose(
        "spine",
        0.39 * weight - 0.66 * pull,
        (helm ? 0.14 * balance : 0) + 0.2 * glance,
        -0.18 * balance + roll + .15 * glance * release,
      );
      pose("chest", 0.035 * breath - 0.11 * pull - .065*impact, 0.15 * glance + (seat?-.17:.17)*prepare, -0.38 * roll);
      pose(
        "neck",
        -0.29 * crouch + 0.13 * pull - 0.14 * release,
        0.68 * glance + (seat?-.35:.35)*prepare,
        0.07 * balance - 0.57 * roll,
      );
      for (const sign of [-1, 1]) {
        const suffix = sign < 0 ? "_L" : "_R";
        pose(
          "shoulder" + suffix,
          -1.1 + 0.72 * release + 0.12 * sign * balance - .52 * reach,
          .3 * glance * release,
          sign * (.15 + (sign === (seat ? -1 : 1) ? .83 * reach : .16 * impact)),
        );
        pose("elbow" + suffix, -0.48 - 0.57 * pull + .28 * reach - .18 * impact);
        pose(
          "hip" + suffix,
          -0.6 * weight - 0.14 * sign - 0.1 * sign * pull,
          0,
          0.13 * sign - roll * 0.32,
        );
        pose(
          "knee" + suffix,
          Math.max(0.04, 1.05 * weight + 0.11 * sign * impact),
        );
      }
      return;
    }
    if (action === "bind") {
      const recoil = Math.sin(progress * Math.PI),
        lift = balance * progress,
        strain = braced ? progress : 0;
      pose("spine", -0.24 * recoil - 0.18 * strain + 0.12 * lift);
      pose("neck", -0.19 - 0.3 * lift);
      for (const sign of [-1, 1]) {
        const suffix = sign < 0 ? "_L" : "_R";
        pose(
          "shoulder" + suffix,
          -1.32 + 0.48 * recoil - 0.76 * lift - 0.14 * strain,
          0,
          sign * (0.24 + 0.21 * lift),
        );
        pose("elbow" + suffix, -0.38 - 0.69 * recoil - 0.23 * strain);
        pose(
          "hip" + suffix,
          -0.29 * recoil - 0.38 * strain + sign * 0.14 * strain,
        );
        pose("knee" + suffix, 0.45 * recoil + 0.59 * strain);
      }
      return;
    }
    if (action === "send" || action === "receive") {
      const send = action === "send",
        sweep = send
          ? Math.sin(progress * Math.PI)
          : Math.sin(progress * Math.PI * 0.83);
      const reach = send ? Math.min(1, progress * 4) : 1 - progress;
      pose("spine", (send ? 0.33 : -0.18) * sweep);
      pose("neck", (send ? -0.38 : -0.22) * sweep);
      for (const suffix of ["_L", "_R"]) {
        const sign = suffix === "_L" ? -1 : 1;
        pose(
          "shoulder" + suffix,
          -sweep * (1.4 + 0.82 * reach),
          0,
          sign * sweep * (0.16 + 0.45 * reach),
        );
        pose("elbow" + suffix, -sweep * (1 - reach) * 0.93);
        pose("hip" + suffix, -sweep * (0.32 + 0.18 * sign));
        pose("knee" + suffix, sweep * 0.46);
      }
      return;
    }
    if (action === "support" || action === "impact") {
      const active = action === "support";
      const bend = active
        ? 0.3 + 0.06 * stroke
        : Math.sin((Math.PI * (impact + 1)) / 20);
      pose("spine", bend * 0.54, active ? 0.25 : 0);
      pose("neck", -bend * 0.34);
      for (const sign of [-1, 1]) {
        const side = sign < 0 ? "_L" : "_R";
        pose(
          "shoulder" + side,
          active ? -1.73 + sign * 0.33 : -0.63 * bend,
          0,
          sign * (active ? 0.14 : 0.7 * bend),
        );
        pose("elbow" + side, active ? -0.28 : -0.4 * bend);
        pose("hip" + side, -0.91 * bend);
        pose("knee" + side, 1.35 * bend);
      }
      return;
    }
    if (["haul", "lift", "carry"].includes(action)) {
      const pulling = action === "haul",
        seated = action === "carry";
      const u = pulling ? 1 : progress * progress * (3 - 2 * progress),
        load = Math.sin(Math.PI * u),
        reach = (stroke + 1) / 2;
      pose(
        "spine",
        pulling
          ? 0.4 - 0.72 * reach
          : seated
            ? -0.14 * u
            : 0.43 * load + 0.09 * u,
        0,
        stroke * 0.05,
      );
      pose("neck", pulling ? -0.14 : seated ? 0.1 * u : -0.15 * load);
      for (const sign of [-1, 1]) {
        const suffix = sign < 0 ? "_L" : "_R";
        pose(
          "shoulder" + suffix,
          pulling
            ? -0.95 + 0.5 * reach
            : seated
              ? -0.68 * u
              : -1.94 * u - 0.68 * load,
          0,
          sign * (seated ? 0.42 * u : pulling ? 0.13 : 0.34 * u),
        );
        pose(
          "elbow" + suffix,
          pulling ? -0.19 - 0.91 * reach : seated ? -0.38 * u : -0.6 * u,
        );
        pose(
          "hip" + suffix,
          pulling ? -0.36 - 0.18 * sign : seated ? -1.28 * u : -0.52 * load,
          0.0,
          sign * (seated ? 0.35 * u : 0),
        );
        pose(
          "knee" + suffix,
          pulling
            ? 0.48 + 0.22 * reach
            : seated
              ? u * (1.15 + sign * 0.14 * stroke)
              : 0.68 * load,
        );
      }
      return;
    }
    if (["throw", "board", "return", "pitch", "crank"].includes(action)) {
      const air =
          action === "throw" || action === "board" || action === "return",
        turn = action === "crank";
      const swing = Math.sin(
        Math.PI * (turn ? crank / 24 : air ? progress : pitch / 24),
      );
      pose(
        "spine",
        air ? 0.54 * swing : turn ? 0.12 + 0.16 * swing : 0.52 * swing,
        turn ? 0.45 * swing : 0,
        air ? 0.32 * Math.sin(progress * 6.28) - drift * 3.4 : 0,
      );
      if (turn)
        pose("chest", 0.046 * swing, -0.18 * swing, 0.08 * (crank / 12 - 1));
      pose("neck", -0.17 * swing);
      for (const sign of [-1, 1]) {
        const suffix = sign < 0 ? "_L" : "_R";
        pose(
          "shoulder" + suffix,
          air
            ? -0.6 * swing
            : turn
              ? -1.23 + sign * 0.54 * swing
              : -2.32 + 1.8 * swing,
          0,
          sign * (air ? (braced ? 0.44 : 1.14) : 0.29),
        );
        pose("elbow" + suffix, turn ? -0.53 : -0.22 * swing);
        pose(
          "hip" + suffix,
          air ? -(0.66 + 0.29 * sign) * swing : -0.21 * swing,
        );
        pose("knee" + suffix, air ? 0.9 * swing : 0.34 * swing);
      }
      return;
    }
    if (action) {
      const swim = action === "swim",
        slide = action === "slide",
        grip = action === "climb",
        seated = action === "carry",
        hit = action === "strike";
      pose("spine", swim ? 0.94 : slide ? -0.48 : hit ? 0.28 * punch : 0.1);
      pose("neck", swim ? -0.65 : slide ? 0.38 : 0);
      for (const sign of [-1, 1]) {
        const suffix = sign < 0 ? "_L" : "_R",
          wave = stroke * sign;
        pose(
          "shoulder" + suffix,
          swim
            ? -1 + wave
            : grip
              ? -2 + 0.5 * wave
              : hit
                ? -1.45 * punch
                : slide || seated
                  ? 0.2
                  : -2.38,
          0,
          sign * (swim ? 0.85 : seated ? 0.9 : 0.28),
        );
        pose("elbow" + suffix, grip || seated ? -0.62 : -0.23);
        pose(
          "hip" + suffix,
          slide || seated
            ? -1.26
            : swim
              ? 0.31 * wave
              : grip
                ? -0.7 + 0.52 * wave
                : action === "rope"
                  ? -0.62
                  : -0.12,
        );
        pose(
          "knee" + suffix,
          grip
            ? 0.85 - 0.5 * wave
            : seated || action === "rope"
              ? 0.85
              : slide && sign > 0
                ? 1
                : 0.21,
        );
      }
      return;
    }
    if (restTime != null && !air && !burst && !land && !deck?.brake) {
      const breath = Math.sin(restTime * (hot ? 2.29 : 1.87));
      const gather = Math.pow(0.5 + 0.5 * Math.sin(restTime * 1.19), 4);
      const palm = hot ? 1 : -1;
      const stance = seat === 1 ? -1 : 1;
      const shift = Math.sin(
        restTime * 1.18 + 0.45 * Math.cos(restTime * 0.91),
      );
      pose(
        "spine",
        -0.013 * breath,
        0.061 * shift + 0.24 * rapport,
        0.064 * shift + 0.04 * stance,
      );
      pose("chest", -0.025 * breath, -0.019 * shift, -0.021 * shift);
      pose(
        "neck",
        0.014 * breath + 0.082 * gather,
        0.045 * shift + 0.12 * gather * palm + 0.2 * rapport,
        -0.028 * shift,
      );
      for (const sign of [-1, 1]) {
        const suffix = sign === 1 ? "_R" : "_L";
        const drift = Math.sin(restTime * (hot ? 2.6 : 1.8) + sign);
        pose(
          "shoulder" + suffix,
          -0.058 + 0.04 * drift,
          0.012 * shift,
          sign * (0.13 + 0.052 * breath + 0.08 * gather),
        );
        pose(
          "elbow" + suffix,
          -(sign === stance ? 0.47 : 0.19) -
            0.091 * drift -
            (sign === palm ? 0.54 : 0.13) * gather,
        );
      }
      return;
    }
    const stride = (deck?.stride || 0) * (deck?.run || 0);
    const drive = deck?.run || 0,
      stop = deck?.brake || 0;
    const flight =
      deck && air?.kind === "jump" && !glide && !tuck
        ? Math.sin(air.progress * Math.PI)
        : 0;
    const reach = flight * (1 - (air?.progress || 0));
    const spring = seat === 0 ? 1.18 : 0.79,
      roll = seat == null ? 0 : stride * (seat ? 0.077 : 0.127);
    const tilt =
      0.09 * drive * (deck ? spring : 1) -
      0.15 * stop +
      0.13 * flight +
      lean +
      0.38 * burst +
      0.18 * land +
      0.12 * tuck;
    pose("spine", tilt * 0.66, -0.073 * stride, -bank * 0.65 + 0.031 * stride);
    pose(
      "chest",
      tilt * 0.34,
      bank * 0.42 + 0.152 * stride + side * (burst * 0.16 - tuck * 0.24),
      -bank * 0.35 + roll * 0.44,
    );
    pose("neck", -tilt * 0.58, -bank * 0.3 - 0.055 * stride, bank * 0.38);
    for (const sign of [-1, 1]) {
      const suffix = sign < 0 ? "_L" : "_R";
      const leading = sign === side;
      pose(
        "shoulder" + suffix,
        burst * (leading ? -0.48 : 0.72) -
          tuck * 0.32 +
          stop * (seat === 1 ? 0.41 : 0.28) +
          sign * roll +
          reach * (sign === deck?.foot ? -0.72 : 0.36),
        0,
        sign *
          (0.31 * flight * (deck ? spring : 1) +
            0.22 * stop +
            0.85 * glide +
            0.18 * burst +
            0.45 * tuck +
            0.18 * land),
      );
      pose(
        "elbow" + suffix,
        -burst * (leading ? 0.5 : 0.15) -
          0.26 * tuck -
          0.22 * drive * (deck ? spring : 1) -
          0.28 * reach,
      );
      // Extra knee drive only in flight. Grounded leg contacts belong to the gait.
      pose(
        "hip" + suffix,
        -flight * (sign === deck?.foot ? 0.32 : 0.1) -
          tuck * (leading ? 0.64 : 0.22),
      );
      pose(
        "knee" + suffix,
        flight * (sign === deck?.foot ? 0.39 : 0.19) +
          tuck * (leading ? 0.74 : 0.48),
      );
    }
  }
  return { restore, apply };
}
