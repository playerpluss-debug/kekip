// A film only stages the presentation rig. Simulation coordinates never move.
import * as T from "three";
const { zone, marks, read, lengths } = TempleStory;
const ease = (t) => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};
const mix = (a, b, u) => a + (b - a) * u;
const pi = Math.PI;
const poses = {
  rescue0: "offer",
  rescue1: "offer",
  safe: "laugh",
  plate: "cheer",
  bridge: "point",
  branch: "laugh",
  stone: "laugh",
  wheel: "laugh",
  flood: "startle",
  relic: "stoop",
  close0: "brace",
  close1: "brace",
  left: "wave",
  wait0: "wave",
  wait1: "wave",
  roots: "point",
  mother: "startle",
  mirror: "point",
};
export function direct(s) {
  const beat = read(s);
  if (!beat) return null;
  const {
    index,
    line: [who, , gesture, shot],
    len,
    elapsed,
  } = beat;
  const { cut, age, say } = s.story;
  const u = elapsed / len,
    action = gesture || poses[say] || "look";
  const x = (s.p[0].x + s.p[1].x) / 2,
    y = cut ? 0 : (s.p[0].y + s.p[1].y) / 2;
  const out = cut ? ease((lengths[cut] - age) / 55) : 0;
  const weight = ease(elapsed / 19) * ease((len - elapsed) / 22);
  const time = age / 60;
  const signs = s.p[0].x > s.p[1].x ? [1, -1] : [-1, 1];
  const together = action === "join" || action === "offer";
  const radius = together ? 0.47 : action === "step" ? 0.96 : 0.73;
  const actors = s.p.map((p, i) => {
    const active = i === who || who === 2,
      sign = signs[i],
      other = s.p[1 - i];
    if (
      !cut &&
      (p.down ||
        p.grip ||
        p.haul ||
        p.swim ||
        p.hang ||
        p.cast ||
        p.on < 0 ||
        Math.abs(p.v) > 0.25)
    )
      return null;
    const stage = !!cut,
      move = stage ? out : 0;
    const entrance = cut === "call" ? 1 - ease(age / 86) : 0;
    const px = mix(
      p.x,
      x + sign * (mix(0.72, radius, weight) + 1.14 * entrance),
      move,
    );
    const py = mix(p.y, y, move);
    const pz = mix(i ? 0.32 : -0.26, 0.47, move);
    const looking = stage ? -sign : Math.sign(other.x - p.x) || p.face;
    const focus = stage || Math.abs(other.x - p.x) < 6;
    const nod = active
      ? Math.sin(elapsed * 0.15) * 0.038
      : Math.sin(elapsed * 0.05) * 0.035;
    const laugh = action === "laugh" ? Math.sin(elapsed * 0.32) * weight : 0;
    const recoil =
      action === "startle" ? Math.exp(-Math.pow((u - 0.23) * 8, 2)) : 0;
    const bow = action === "stoop" || action === "brace";
    let reach = null;
    if (together && (active || action === "join"))
      reach = new T.Vector3(x, y + 1.01 + 0.08 * weight, 0.52);
    if (active && action === "point")
      reach = new T.Vector3(px + looking * 0.85, py + 1.76, pz + 0.18);
    if (active && action === "knock")
      reach = new T.Vector3(
        px + looking * (0.36 + 0.24 * Math.max(0, Math.sin(elapsed * 0.16))),
        py + 1.22,
        pz + 0.28,
      );
    const step =
      entrance > 0.03 ||
      (stage &&
        Math.abs(radius - 0.72) > 0.14 &&
        (elapsed < 18 || len - elapsed < 18));
    return {
      pos: new T.Vector3(px + sign * 0.14 * recoil, py, pz),
      heading: focus
        ? looking * (together ? 1.37 : 0.88 + 0.26 * weight)
        : p.face * 1.38,
      mode: step ? "walk" : "idle",
      speed: step ? 0.88 : 0,
      reach,
      weight,
      choreo: {
        pitch:
          weight * (nod + (bow ? 0.22 : action === "point" ? -0.11 : 0)) -
          0.23 * recoil +
          0.08 * laugh,
        lift: 0.028 * laugh - 0.058 * weight * Number(bow),
        lean: sign * 0.035 * weight,
        twist: sign * (active ? 0.12 : -0.05) * weight,
        brace: bow ? 0.65 * weight : recoil,
      },
      gesture:
        action === "cheer" || (action === "wave" && active)
          ? { kind: action, age: elapsed / 60 }
          : null,
    };
  });
  return {
    cut,
    who,
    action,
    index,
    u,
    time,
    out,
    weight,
    x,
    y,
    actors,
    shot,
    age,
    elapsed,
  };
}
export function frame(camera, d, center, cy, motion) {
  if (!d?.cut) return;
  const { out } = d;
  const { q, target } = framePose(
    [d.who, null, null, d.shot],
    d,
    camera.aspect,
    motion,
  );
  // Interpolate in story time, including after reconnect. No stateful camera integrator.
  if (d.index && motion) {
    const previous = TempleStory.films[d.cut][d.index - 1];
    const pre = framePose(previous, d, camera.aspect);
    const a = ease(d.elapsed / 50);
    q.lerp(pre.q, 1 - a);
    target.lerp(pre.target, 1 - a);
  }
  camera.position.lerp(q, motion ? out : 0.7 * out);
  camera.lookAt(
    new T.Vector3(center, cy, 0).lerp(target, motion ? out : 0.7 * out),
  );
}
function framePose([who, , , shot], d, aspect, motion = true) {
  const { x, y, time } = d,
    lead = d.actors[who] || d.actors[0],
    side = lead.pos.x > x ? 1 : -1;
  const close = shot === "face",
    up = shot === "sky",
    hands = shot === "hands",
    bell = shot === "bell";
  const cx = close ? lead.pos.x - side * 0.16 : x,
    h = up ? 1.66 : bell ? 1.41 : hands ? 1.12 : close ? 1.34 : 1.31;
  const distance = {
    call: 7.2,
    gate: 5.15,
    mural: 4.83,
    pact: 4.34,
    rain: 6.65,
    truth: 4.76,
    dawn: 7.65,
    vigil: 12.2,
  };
  const drift = motion ? 0.14 * Math.sin(time * 0.47) : 0;
  const span =
    (close
      ? 2.44
      : hands
        ? 3.15
        : up
          ? (distance[d.cut] ?? 15)
          : bell
            ? 4.84
            : 5.63) + drift;
  const orbit =
    motion && !close
      ? (d.cut === "truth" ? -0.33 : d.cut === "dawn" ? 0.46 : 0.24) *
        Math.sin(time * 0.36)
      : 0;
  return {
    q: new T.Vector3(
      cx +
        (close ? -side * 0.85 : up ? 1.44 : hands ? -0.3 : 0) +
        (motion ? orbit + 0.12 * Math.sin(time * 0.59) : 0),
      y + h + (up ? 1.15 : close ? 0.16 : 0.38),
      Math.max(span, (close ? 1.94 : hands ? 2.8 : 3.65) / aspect) + 0.42,
    ),
    target: new T.Vector3(
      cx,
      y +
        h +
        (up && !distance[d.cut] ? 1.75 : d.cut === "vigil" && up ? 0.98 : 0),
      close ? 0.4 : 0,
    ),
  };
}
export function history(
  s,
  parent,
  { group, line, ring, stone, mesh, patch, bake },
) {
  const z = zone(s),
    [x, y, kind] = marks[z],
    bronze = 0xc58246,
    mint = 0x85e1c6,
    ink = 0x263a49;
  const relic = group(parent, x, y, -1.23),
    base = group(relic),
    glints = [];
  const stroke = (g, p, c = bronze, r = 0.034) =>
    line(
      g,
      p.map(([a, b]) => [a, b, 0.05]),
      r,
      c,
      true,
    );
  function boat(g) {
    for (let i = 0; i < 3; i++)
      stroke(
        g,
        [
          [-1.32, 0.86 - i * 0.07],
          [-0.76, 0.48 - i * 0.07],
          [0.68, 0.48 - i * 0.07],
          [1.34, 0.91 - i * 0.07],
        ],
        i === 0 ? bronze : 0x704032,
        0.061,
      );
    for (const sign of [-1, 1]) {
      stroke(
        g,
        [
          [sign * 0.2, 0.47],
          [sign * 0.67, 1.24],
        ],
        0x9a6237,
        0.048,
      );
      stone(
        g,
        sign * 0.7,
        1.31,
        0.05,
        0.096,
        0.27,
        0.05,
        bronze,
        1,
      ).rotation.z = -sign * 0.52;
    }
  }
  if (kind === "boat") boat(base);
  if (kind === "wall") {
    for (let j = -2; j <= 2; j++)
      stone(
        base,
        j * 0.55,
        1.1,
        -0.27,
        0.46,
        1.2 + 0.09 * Math.cos(j * 2),
        0.18,
        ink,
        3,
      );
    boat(base);
    ring(base, 0.32, 0.032, bronze, 0, 1.83, 0.12);
    for (const side of [-1, 1]) {
      ring(base, 0.118, 0.03, mint, side * 0.28, 1.1, 0.1);
      stroke(
        base,
        [
          [side * 0.28, 0.55],
          [side * 0.28, 0.94],
          [side * 0.68, 1.43],
        ],
        mint,
      );
    }
    for (let j = 0; j < 6; j++) {
      const g = group(relic, (j - 2.5) * 0.38, 1.87 + 0.15 * Math.cos(j), 0.2);
      glints.push(g);
      stroke(
        g,
        [
          [-0.08, 0],
          [0, 0.18],
          [0.09, 0],
          [0, -0.08],
          [-0.08, 0],
        ],
        0xffd981,
        0.022,
      );
    }
  } else if (kind !== "boat") {
    for (let i = 0; i < 2; i++) {
      const post = group(base, i ? 1 : -1);
      post.rotation.z = i ? -0.15 : 0.08;
      stone(post, 0, 0.8, 0, 0.16, 1.55, 0.13, 0x673e39, 3);
      for (let n = 0; n < 4; n++)
        ring(post, 0.2, 0.032, bronze, 0, 1.25 + n * 0.08, 0).rotation.x =
          pi / 2;
    }
    stroke(
      base,
      [
        [-1, 1.42],
        [-0.4, 1],
        [0.28, 0.87],
        [1.1, 1.42],
      ],
      0xb68554,
      0.044,
    );
    for (const side of [-1, 1])
      ring(base, 0.113, 0.04, mint, side * 0.34, 0.97, 0.1);
  }
  bake(base);
  const memory = group(parent);
  if (z === 1) {
    boat(memory);
    bake(memory);
  }
  const tableau = group(parent),
    bell = group(tableau),
    copper = group(bell);
  const profile = [
    [0.02, 0.64],
    [0.21, 0.64],
    [0.31, 0.57],
    [0.38, 0.38],
    [0.43, 0],
    [0.53, -0.25],
    [0.69, -0.37],
    [0.69, -0.46],
    [0.56, -0.46],
    [0.42, -0.25],
    [0.27, 0.37],
    [0.02, 0.51],
  ];
  mesh(
    copper,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      36,
    ),
    0x956039,
  );
  for (const [r, h] of [
    [0.68, -0.41],
    [0.49, -0.16],
    [0.37, 0.41],
    [0.29, 0.56],
  ])
    ring(copper, r, 0.028, 0xffc366, 0, h, 0).rotation.x = pi / 2;
  ring(copper, 0.15, 0.045, bronze, 0, 0.76, 0);
  line(
    copper,
    [
      [0, 0.62, 0.24],
      [0.09, 0.22, 0.42],
      [-0.06, 0.03, 0.46],
      [0.12, -0.41, 0.69],
    ],
    0.022,
    0xffedc1,
    true,
  );
  bake(copper);
  const bridge = group(tableau);
  for (let n = -3; n <= 3; n++) {
    const plank = group(bridge, n * 0.56, 1.18 + 0.046 * n * n, -0.64);
    stone(plank, 0, 0, 0, 0.33, 0.12, 0.14, 0x955b37, 3);
    stone(plank, 0, 0.12, 0, 0.05, 0.15, 0.05, bronze, 1, true);
  }
  for (const sign of [-1, 1]) {
    stroke(
      bridge,
      [
        [sign * 1.95, 2.65],
        [sign * 1.02, 2.02],
        [0, 1.92],
      ],
      bronze,
    );
    stroke(
      bridge,
      [
        [sign * 1.8, 1.55],
        [sign * 1.8, 2.78],
      ],
      0x76543e,
      0.068,
    );
  }
  bridge.position.z = -0.92;
  bake(bridge);
  const sparks = [];
  for (let j = 0; j < 6; j++) {
    const chip = group(tableau);
    stone(
      chip,
      0,
      0,
      0,
      0.088,
      0.21,
      0.07,
      j % 2 ? 0x99efff : 0xffbc67,
      1,
      true,
    );
    patch(chip, "halo", 0.71, 0.71, 0, 0, 0);
    sparks.push(chip);
  }
  const wave = ring(tableau, 1, 0.015, mint);
  const source = new T.PointLight(0xffc070, 0, 5);
  tableau.add(source);
  const thread = group(tableau);
  for (const sign of [-1, 1])
    stroke(
      thread,
      [
        [0, 0],
        [sign * 0.26, 0.11],
        [sign * 0.46, -0.05],
      ],
      sign > 0 ? mint : 0xffad52,
      0.019,
    );
  const signs = ["fire", "drop", "veil"].map((k) =>
    patch(tableau, k, 0.52, 0.58, 0, 0, 0.6),
  );
  return (state, d) => {
    const active = !!d?.cut;
    if (z === 1) {
      memory.visible = state.open;
      memory.position.set(-6, -2.45 + state.bloom * 1.98, -0.62);
    }
    tableau.visible = active;
    if (!active) {
      relic.position.y = y;
      relic.scale.setScalar(1);
      glints.forEach((o) => (o.visible = state.open));
      return;
    }
    const { time: t, x: cx, index, action, weight, cut, out } = d;
    const mural = cut === "mural" || cut === "truth";
    if (mural) relic.position.y = 0.31;
    relic.scale.setScalar(mural ? 1 + 0.22 * weight : 1);
    glints.forEach((g, j) => {
      g.visible = index === 0 || j > index;
      g.position.y = 1.9 + 0.14 * Math.sin(j + t);
    });
    tableau.position.set(cx, 0, 0);
    const pulse = Math.pow(Math.max(0, Math.cos(t * 4)), 6);
    const grades = {
      call: 0xffb65b,
      gate: 0xf9d68a,
      mural: 0x86ffc1,
      pact: 0xff956b,
      rain: 0x6ee8ff,
      truth: 0xb1afff,
      dawn: 0xffdc86,
      vigil: 0x8df5cc,
    };
    const joined = action === "join" || action === "offer";
    signs.forEach((o, i) => {
      o.visible = joined;
      if (joined) {
        o.position.set(
          i === 2 ? 0 : (i ? 1 : -1) * (0.42 - 0.38 * weight),
          1.07 + (i === 2 ? 0.39 : 0.08 * Math.sin(4 * t + i)),
          0.62,
        );
        o.scale.setScalar(weight * (i === 2 ? 1.52 : 0.57));
      }
    });
    thread.visible = joined;
    thread.position.set(0, 1.12, 0.52);
    thread.scale.setScalar(weight);
    const lift = action === "point" || action === "startle";
    bridge.visible = cut === "gate";
    bridge.scale.setScalar(out);
    bell.visible =
      cut !== "vigil" &&
      !mural &&
      cut !== "pact" &&
      cut !== "gate" &&
      cut !== "rain";
    bell.position.set(0, 2.38 + 0.13 * Math.sin(t * 1.8), -0.46);
    bell.scale.setScalar(out * (cut === "gate" ? 0.65 : 1));
    bell.rotation.z = 0.22 * Math.sin(t * 4) * Math.exp(-t * 0.16);
    wave.visible = bell.visible && (lift || action === "knock" || joined);
    wave.position.copy(bell.position);
    wave.scale.setScalar(out * (0.65 + 1.14 * (t % 1)));
    source.position.set(0, joined ? 0.78 : 2.18, 1.16);
    source.color.setHex(grades[cut]);
    source.intensity =
      out * (0.94 + pulse * 0.58 + weight * Number(joined) * 0.76);
    sparks.forEach((o, j) => {
      const a = (j * pi) / 3 + t * 0.39,
        side = j % 2 ? -1 : 1;
      const fall =
        cut === "rain"
          ? ((t * 0.48 + j / 6) % 1) * 3.9
          : 2.18 + Math.sin(a) * 0.9;
      const gather = joined ? weight : 0;
      o.position.set(
        mix(Math.cos(a) * 1.48, side * 0.07, gather),
        mix(fall, 1.04, gather),
        mix(-0.23, 0.65, gather),
      );
      if (cut === "dawn" && action === "cheer") o.position.x += d.u * d.u * 5;
      o.rotation.z = a;
      o.scale.setScalar(
        out * (0.59 + 0.18 * Math.sin(t * 4 + j)) * (1 - 0.44 * gather),
      );
    });
  };
}
