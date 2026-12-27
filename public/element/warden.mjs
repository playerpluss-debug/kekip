// The roots are anchored below the causeway. A separate articulated crown watches the locked target.
export function warden(
  parent,
  { group, line, stone, ring, plant, patch, bake, effigy },
) {
  const ink = 0x20203a,
    bark = 0x574039,
    jade = 0x27554e,
    moss = 0x7da852,
    brass = 0xc18c54,
    mint = 0x90ffe1,
    amber = 0xffb657;
  const rig = group(parent, 0, 0, -2.55),
    body = group(rig),
    torso = group(body),
    face = effigy(body, 0),
    hands = [],
    plates = [],
    notes = [],
    markers = [],
    zones = [],
    sprigs = [];
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  face.position.set(0, 4.32, 0.18);
  face.scale.setScalar(1.23);
  const crown = group(face);
  for (let k = -4; k <= 4; k++) {
    const petal = group(crown);
    petal.rotation.z = k * 0.313;
    stone(
      petal,
      0,
      1,
      -0.13,
      0.34,
      1.65 - 0.1 * Math.abs(k),
      0.33,
      k % 2 ? brass : jade,
      2,
    );
    stone(
      petal,
      0,
      1.26,
      0.23,
      0.065,
      1.07 - 0.08 * Math.abs(k),
      0.1,
      k === 0 ? amber : mint,
      1,
      true,
    );
  }
  bake(crown);
  for (let k = -6; k <= 6; k++) {
    const a = k * 0.22;
    line(
      torso,
      [
        [k * 0.74, -2, 0.42],
        [a * 1.55, 0.3, 0.24],
        [a * 0.74, 1.64, 0],
        [a * 1.36, 2.84, -0.23],
        [a, 4, 0],
      ],
      0.31,
      k % 2 ? bark : ink,
    );
  }
  const chest = group(body, 0, 2.13, 1.18);
  for (let k = 0; k < 12; k++) {
    const spoke = group(chest);
    spoke.rotation.z = (Math.PI * k) / 6;
    stone(spoke, 0, 0.34, 0, 0.16, 0.77, 0.16, k % 2 ? jade : brass, 1);
  }
  ring(chest, 0.51, 0.035, mint);
  bake(chest);
  const core = patch(body, "fire", 1.67, 1.81, 0, 2.37, 1.46);
  const heart = patch(body, "halo", 3.3, 3.3, 0, 2.05, 1.24);
  const breath = patch(body, "veil", 2.4, 3, 0, 2.3, 1.42);
  const water = patch(body, "drop", 1.08, 1.08, 0, 2.05, 1.55);
  for (const d of [-1, 1]) {
    const arm = group(body, d * 1.5, 3.06, -0.12),
      upper = group(arm),
      hand = group(arm, d * 2.96, -0.77, 0.38);
    hands.push({ arm, hand, d });
    for (let j = 0; j < 5; j++) {
      const h = (j - 2) * 0.19;
      line(
        upper,
        [
          [0, h, 0],
          [d * 1.42, 0.24 - h, 0.12],
          [d * 2.14, -0.18 + h, 0.19],
          [d * 3, -0.75 + h, 0.46],
        ],
        0.23,
        j % 2 ? jade : bark,
      );
      line(
        torso,
        [
          [d * 0.4, 2.27, 0.78],
          [d * 1.57, 2.77, 0.34],
          [d * 2.25, 3.44, 0],
          [d * (3 + j * 0.48), 3.7 + j * 0.66, -0.62],
        ],
        0.12,
        j === 2 ? brass : bark,
      );
      plant(torso, d * (3 + j * 0.48), 3.7 + j * 0.66, -0.62, 0.82, moss);
      stone(
        hand,
        d * (j - 2) * 0.255,
        -1 + Math.abs(j - 2) * 0.11,
        0.62,
        0.185,
        1.02,
        0.26,
        j % 2 ? jade : bark,
        3,
      );
      stone(
        hand,
        d * (j - 2) * 0.255,
        -1.09 + Math.abs(j - 2) * 0.11,
        0.73,
        0.128,
        0.36,
        0.12,
        brass,
        2,
      );
    }
    stone(hand, 0, -0.47, 0.19, 0.97, 1.22, 0.76, jade);
    ring(hand, 0.38, 0.042, amber, 0, 0.15, 0.95);
    stone(hand, 0, -0.14, 0.98, 0.16, 0.62, 0.13, mint, 1, true);
    for (let j = 0; j < 3; j++) {
      stone(
        upper,
        d * (0.38 + j * 0.52),
        -0.34,
        0.33,
        0.6,
        1.21 - j * 0.14,
        0.51,
        j % 2 ? brass : jade,
        3,
      );
      plant(upper, d * (0.38 + j * 0.52), 0.54, 0.33, 0.82, moss);
    }
    bake(upper);
    bake(hand);
    const shell = group(body, d * 0.12, 2.18, 1.51);
    plates.push(shell);
    for (let j = 0; j < 4; j++) {
      stone(
        shell,
        d * (0.24 + j * 0.27),
        -0.91 + j * 0.16,
        0,
        0.42,
        1.86 - j * 0.21,
        0.32,
        j % 2 ? jade : ink,
        3,
      );
      line(
        shell,
        [
          [d * 0.05, -0.6 + j * 0.32, 0.32],
          [d * 0.55, -0.47 + j * 0.33, 0.35],
          [d * 1.32, 0.17 + j * 0.29, 0.1],
        ],
        0.03,
        brass,
      );
    }
    bake(shell);
    const note = group(parent);
    ring(note, 0.4, 0.044, d < 0 ? amber : mint);
    patch(note, d < 0 ? "fire" : "drop", 0.92, 1, 0, 0, 0.09);
    notes.push(note);
    const rune = group(parent);
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      stone(
        rune,
        0.43 * Math.sin(a),
        0.43 * Math.cos(a),
        0,
        0.068,
        0.17,
        0.065,
        d < 0 ? amber : mint,
        1,
        true,
      ).rotation.z = -a;
    }
    ring(rune, 0.51, 0.022, d < 0 ? amber : mint);
    bake(rune);
    markers.push(rune);
    const z = group(parent),
      mark = group(z),
      strike = group(z);
    ring(mark, 1, 0.054, 0xff814c, 0, 0, 0).rotation.x = Math.PI / 2;
    for (let j = -3; j <= 3; j++) {
      stone(mark, j * 0.3, 0, 0.68, 0.051, 0.16, 0.064, 0xffdf74, 2, true);
      stone(
        strike,
        j * 0.28,
        0,
        0.35,
        0.19,
        0.94 - 0.04 * Math.abs(j),
        0.24,
        j % 2 ? 0xb64d34 : brass,
        2,
      );
      stone(strike, j * 0.28, 0.04, 0.55, 0.062, 0.68, 0.1, amber, 1, true);
    }
    bake(mark);
    bake(strike);
    zones.push({ z, mark, strike });
    const plume = group(parent, d * 6, 0, -0.78);
    for (let j = -2; j <= 2; j++)
      line(
        plume,
        [
          [j * 0.53, -0.09, 0],
          [j * 0.25, 0.51, 0.18],
          [j * 0.65, 1, 0.1],
        ],
        0.14,
        j % 2 ? jade : bark,
      );
    bake(plume);
    sprigs.push(plume);
  }
  bake(torso);
  const sockets = [0, 1].map((i) =>
    patch(parent, i ? "drop" : "fire", 1.2, 1.3, i ? 0.38 : -0.38, 3, 0.09),
  );
  const target = ring(parent, 0.96, 0.047, amber, 0, 3, 0);
  const meteor = group(parent);
  for (let k = -2; k <= 2; k++)
    stone(
      meteor,
      k * 0.41,
      -0.24 + Math.abs(k) * 0.12,
      0,
      0.47,
      1.2,
      0.58,
      k % 2 ? brass : ink,
      3,
    );
  bake(meteor);
  const column = group(parent);
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.23;
    line(
      column,
      [
        [x, 0, 0],
        [x * 0.55, 0.63, 0.1],
        [x, 1.45, 0],
      ],
      0.16,
      j % 2 ? bark : jade,
    );
    plant(column, x, 1.4, 0, 0.26, moss);
  }
  bake(column);
  const aura = patch(parent, "flash", 2, 2, 0, 3, -0.54);
  const warning = patch(parent, "flash", 2, 1, 0, 0, 0.73);
  return (s, t, film) => {
    const b = s.b;
    const intro = film?.cut === "vigil",
      ending = film?.cut === "dawn";
    const clock = film?.cut ? film.time : t;
    const exposed = b.carried === 3 && b.mode !== "weak" && !b.dead;
    target.visible = exposed;
    target.scale.setScalar(1 + 0.055 * Math.cos(t * 6));
    sockets.forEach((o, i) => {
      o.visible = exposed;
      o.scale.setScalar(b.chord[i] ? 0.35 : 1);
    });
    const emerged = intro ? ease(film.age / 93) : 1;
    const calm = b.dead
      ? ease((s.t - b.fall + (ending ? film.age : 0)) / 84)
      : 0;
    const phase =
      b.mode === "shift" ? Math.sin((Math.PI * b.time) / b.delay) : 0;
    const prep = b.warn ? ease(b.time / b.delay) : 0;
    const blow = b.attack ? Math.exp(-b.time * 0.12) : 0;
    const flinch = Math.sin(b.stun * 0.32) * b.stun * 0.003;
    body.position.y =
      -4 * (1 - emerged) -
      calm * 1.48 -
      0.38 * phase +
      0.059 * Math.sin(clock * 1.83) +
      flinch;
    face.position.y = 4.32 + Math.max(...s.motion) * 1.19;
    torso.scale.y = 1 + 0.22 * Math.max(...s.motion);
    face.rotation.y =
      (b.warn || b.attack ? b.tx * 0.028 : 0) + 0.07 * Math.sin(clock * 0.86);
    face.rotation.x =
      0.12 + calm * 0.39 + phase * 0.23 - prep * 0.19 + 0.21 * blow;
    face.userData.pose(clock, { warn: false, attack: false });
    crown.rotation.z = 0.035 * Math.sin(clock * 0.66);
    chest.rotation.z = clock * 0.3 + b.bond * Math.PI;
    core.visible = !b.dead;
    water.visible = b.phase >= 2;
    breath.visible = b.mode === "weak" || b.dead;
    heart.scale.setScalar(1 + 0.15 * Math.sin(clock * 3) + phase);
    const pulse = s.events.find(
      (e) => e.k === "phase" || e.k === "seal" || e.k === "restore",
    );
    aura.visible = !!pulse && !film?.cut;
    if (pulse) {
      aura.position.set(pulse.x, pulse.y, -0.56);
      aura.scale.setScalar(0.42 + (s.t - pulse.t) * 0.13);
    }
    const areas = TempleGuardians.zones(b);
    warning.visible = !!b.warn && b.action !== "wave";
    warning.position.set(b.tx, b.ty + 0.27, 0.74);
    warning.scale.x = areas.length ? areas[0].r * 1.33 : 1;
    hands.forEach(({ arm, hand, d }, i) => {
      const leading = b.tx * d >= 0;
      const lift = leading
        ? prep * (0.66 - 1.24 * ease((prep - 0.89) / 0.11)) - blow * 0.58
        : 0;
      arm.rotation.z =
        d *
        (0.094 * Math.sin(clock * 1.6 + i) + lift + phase * 0.45 + calm * 0.36);
      hand.rotation.z =
        -d * (0.19 + lift * 0.73 + 0.07 * Math.sin(clock * 2 + i));
      plates[i].position.x =
        d * (b.armor & (1 << i) ? 0.1 : 1.32 + calm * 0.58);
      plates[i].rotation.z =
        d * (b.armor & (1 << i) ? 0 : -0.44 - phase * 0.42);
      const note = notes[i],
        rune = markers[i];
      note.visible = b.phase === 2 && s.n[6].done && b.mode !== "weak";
      if (note.visible) {
        const pos = TempleGuardians.note(b, i);
        const p = s.p[i];
        if (b.carried & (1 << i)) note.position.set(p.x, p.y + 1.97, 0.2);
        else note.position.set(pos.x, pos.y, 0.21);
        note.rotation.z = 0.12 * Math.sin(t * 4);
      }
      rune.visible = !film?.cut && (b.phase === 1 || !!(b.armor & (1 << i)));
      rune.position.set(
        b.phase === 1 ? (b.relay ? -d * 1.55 : d * 6) : d * 9,
        b.phase === 1 ? (b.relay ? 4.52 : 0.46 + 2 * s.motion[i + 1]) : 0.51,
        0.12,
      );
      rune.rotation.z = d * clock;
      sprigs[i].scale.y = Math.max(0.01, s.motion[i + 1] * 2);
      const { z, mark, strike } = zones[i],
        a = areas[i];
      z.visible = !!a;
      if (a) {
        z.position.set(a.x, a.y + 0.04, 0);
        mark.scale.set(a.r, 0.8 + 0.4 * prep, 0.88);
        mark.visible = !!b.warn;
        strike.scale.set(a.r, a.h + 0.15, 1);
        strike.visible = !!b.attack && b.action !== "root";
      }
    });
    column.visible = !!b.root;
    if (column.visible) column.position.set(b.rx, b.ry, 0);
    meteor.visible = b.action === "stone" && !!b.warn;
    meteor.position.set(b.tx, b.ty + 5.6 * (1 - prep) + 0.36, 0.07);
    meteor.rotation.z = clock * 1.85;
  };
}
