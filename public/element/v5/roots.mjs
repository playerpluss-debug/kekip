// Metres and 60 Hz ticks. Only plain data travels over the room socket.
const homes = [14, 6, 2, -17, -23, -23, -37, -52, -52, -52, -52, -68];
export const bend = (i) => 1.1 * Math.sin(i * 0.7);
export const clamp = (x) => Math.max(0, Math.min(1, x));
export const cabin = (a) => [0, 4 * a.travel, -25 - 10 * a.travel];
export const storm = (t) => ({
  x: [0, -4, 4][Math.floor(t / 150) % 3],
  age: t % 150,
});
export function orchard(s, start) {
  const a = s.tale;
  const step =
    start?.chapter === 18 &&
    Number.isInteger(start.step) &&
    homes[start.step] != null
      ? start.step
      : 0;
  if (step && [0, 1].includes(start.fire)) a.fire = start.fire;
  Object.assign(a, {
    chapter: 18,
    step,
    age: 0,
    heat: 0,
    flow: 0,
    angle: 0,
    latch: 0,
    travel: step >= 6 ? 1 : 0,
    sway: 0,
    fallen: -1,
    clock: 0,
    aim: 0,
    brake: false,
    steam: 0,
    leaf: Array(7).fill(0),
  });
  s.solids = land(a);
  s.players.forEach((p) => returnHome(s, p));
  return s;
}
export function returnHome(s, p) {
  const a = s.tale;
  Object.assign(p, {
    x: p.seat ? 1 : -1,
    z: homes[a.step],
    y: a.step >= 6 ? 4 : 0,
    vx: 0,
    vy: 0,
    vz: 0,
    floor:
      a.step >= 7
        ? a.step === 11
          ? "glass"
          : "stump"
        : a.step === 6
          ? "rain"
          : a.step >= 3
            ? "bank"
            : "soil",
    scene: 18,
    dash: 0,
    power: 0,
    buffer: 0,
    grace: 6,
  });
}
export function land(a) {
  const b = [],
    n = a.step;
  function add(id, x, z, w, d, y = 0, h = 1, slope = 0) {
    b.push({ id, x, z, w, d, y, h, slope });
  }
  add("soil", 0, 9, 16, 18, 0, 4);
  add("bank", 0, -16, 17, 16, 0, 4);
  add("trunk", -6, -15, 4, 5, 22, 23);
  for (let i = 0; i < 2; i++)
    add("slope" + i, 5, -12 - 6 * i, 6, 3, 1.2, 0.6, 0.4);
  if (n >= 2)
    for (let i = 0; i < 7; i++)
      if (n > 2 || a.age >= 4 * i + 14)
        add("pad" + i, bend(i), -0.6 - 1.14 * i, 2.65, 1.75, -a.leaf[i], 0.22);
  if (n < 4) add("sluice", 0, -21, 17, 0.65, 5, 6);
  add("nut", 0, cabin(a)[2], 5, 2.6, cabin(a)[1], 0.42);
  if (a.fallen >= 0) add("safety", 0, -29, 9, 9, -1, 1);
  add("rain", 0, -42, 14, 12, 4, 8);
  // The outside routes rise above the runoff, with a safe landing at either end.
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++)
      add(
        "shelf" + side + "-" + i,
        5.7 * side,
        -39.6 - i * 1.35,
        2.6,
        1.48,
        4 + 0.22 * Math.min(i + 1, 5 - i),
        0.24,
      );
  add("stump", 0, -55, 16, 14, 4, 9);
  if (n >= 8) for (const x of [-6, 6]) add("bark" + x, x, -56, 2, 1, 5.6, 1.6);
  if (n > 10 || (n === 10 && a.age >= 27)) add("arch", 0, -65, 5, 6, 4, 0.6);
  add("glass", 0, -72, 15, 8, 4, 8);
  return b;
}
export function attack(a) {
  const t = a.age % 270;
  return {
    t,
    x: a.aim,
    z: -60 + 10 * clamp((t - 90) / 45) * (1 - clamp((t - 180) / 70)),
    rush: t >= 90 && t < 135,
  };
}
function next(a) {
  a.step++;
  Object.assign(a, {
    age: 0,
    clock: 0,
    heat: 0,
    flow: 0,
    angle: 0,
    latch: 0,
    brake: false,
    aim: 0,
  });
}
const at = (p, x, z, r = 1.65) => p.floor && Math.hypot(p.x - x, p.z - z) < r;
function hit(s, p) {
  p.deaths++;
  returnHome(s, p);
}
function cross(s, k) {
  const a = s.tale,
    P = s.players,
    f = a.fire,
    w = 1 - f;
  if (a.step === 0) {
    if (at(P[w], -2, 11) && k[w].press) a.flow = 1;
    if (at(P[f], 2, 11) && k[f].use) a.heat = clamp(a.heat + 0.025);
    if (a.heat === 1 && a.flow) next(a);
    return;
  }
  const boss = a.step === 8,
    z = boss ? -54 : 3;
  const wet = at(P[w], -4, z),
    hot = at(P[f], 4, z);
  if (wet && k[w].press) a.angle = (a.angle + 1) % 3;
  a.flow = clamp(a.flow + (a.angle === 1 ? 0.012 : -0.014));
  if (hot && k[f].use) a.heat = clamp(a.heat + 0.016);
  if (hot && k[f].use && a.heat === 1 && k[f].x < -0.4)
    a.latch = clamp(a.latch + 0.032);
  if (a.latch === 1 && a.flow === 1 && hot && wet) {
    a.steam = 65;
    next(a);
  } else if (boss && a.age % 360 === 359)
    Object.assign(a, { heat: 0, latch: 0, flow: 0, angle: 0 });
}
function lift(s, k) {
  const a = s.tale,
    P = s.players;
  if (a.fallen !== -1) {
    const other = 1 - a.fallen;
    if ((k[other].press && P[other].floor) || ++a.clock > 360) {
      Object.assign(a, { fallen: -1, clock: 0, sway: 0, travel: 0 });
      P.forEach((p) => returnHome(s, p));
    }
    return;
  }
  if (!P.every((p) => p.floor === "nut")) {
    if (a.travel > 0) {
      a.fallen = P.findIndex((p) => p.floor !== "nut");
      P[a.fallen].y = -0.9;
      P[a.fallen].z = -29;
      P[a.fallen].x = 0;
    }
    return;
  }
  const braking = k.some((v) => v.use);
  a.sway =
    a.sway * (braking ? 0.92 : 0.99) +
    (P[0].x + P[1].x) * 0.008 +
    (braking ? 0 : 0.019 * Math.sin(8 * a.travel));
  if (Math.abs(a.sway) > 0.54) {
    a.fallen = P[0].x * a.sway > P[1].x * a.sway ? 0 : 1;
    Object.assign(P[a.fallen], { x: 0, y: -0.9, z: -29, floor: null });
    return;
  }
  const old = a.travel;
  if (!braking) a.travel = clamp(old + 0.004);
  for (const p of P) {
    p.z -= 10 * (a.travel - old);
    p.y += 4 * (a.travel - old);
  }
  if (a.travel === 1) next(a);
}
function guard(s, k) {
  const a = s.tale,
    P = s.players;
  if (a.step === 10) {
    if (P.every((p) => p.floor === "glass")) next(a);
    return;
  }
  if (a.step === 11) return;
  if (a.clock) a.clock--;
  const { t, rush } = attack(a);
  if (t < 55)
    a.aim = Math.max(-5, Math.min(5, P[Math.floor(a.age / 270) % 2].x));
  const { x, z } = attack(a);
  if (rush)
    for (const p of P)
      if (
        !p.rootShield &&
        Math.abs(p.x - x) < 1.22 &&
        Math.abs(p.z - z - 1.8) < 1.4 &&
        p.y < 5.3
      ) {
        hit(s, p);
        p.rootShield = 80;
      }
  if (a.step === 7) {
    if (t === 132 && Math.abs(x) < 1.8 && P.every((p) => !p.rootShield))
      next(a);
  } else if (a.step === 8) cross(s, k);
  else {
    if (
      !a.brake &&
      Math.abs(x) > 3 &&
      t >= 90 &&
      t < 180 &&
      P.some((p, i) => at(p, -Math.sign(x) * 4, -54) && k[i].press)
    )
      a.brake = true;
    if (a.brake && P.every((p) => at(p, 0, -60, 2.6))) {
      if (k.some((v) => v.press)) a.clock = 55;
      if (a.clock && k.every((v) => v.use)) next(a);
    }
  }
}
export function advance(s, k) {
  const a = s.tale,
    P = s.players,
    n = a.step;
  a.age++;
  for (const p of P) if (p.rootShield) p.rootShield--;
  if (a.steam) a.steam--;
  if (k.some((v) => v.swap)) {
    a.fire = 1 - a.fire;
    Object.assign(a, { heat: 0, latch: 0, angle: 0, flow: 0, clock: 0 });
  }
  a.leaf.forEach((v, i) => {
    const load = P.some((p) => p.floor === "pad" + i) ? 0.14 : 0;
    a.leaf[i] = Math.abs(v - load) < 0.0001 ? load : v + (load - v) * 0.14;
  });
  if (n < 2) cross(s, k);
  else if (n < 4) {
    const upper = n === 2 ? a.fire : 1 - a.fire,
      lower = 1 - upper,
      z = n === 2 ? -12 : -18;
    if (at(P[upper], 6, z) && k[upper].use) a.clock = 100;
    else if (a.clock) a.clock--;
    if (a.clock && at(P[lower], -2, z) && k[lower].press) next(a);
  } else if (n === 4) {
    if (P.every((p) => p.floor === "nut")) next(a);
  } else if (n === 5) lift(s, k);
  else if (n === 6) {
    const drop = storm(a.age);
    for (const p of P)
      if (
        drop.age === 120 &&
        Math.abs(p.x - drop.x) < 2 &&
        p.z < -38 &&
        p.z > -47 &&
        p.y < 4.9
      )
        hit(s, p);
    if (drop.age >= 120 && drop.age < 145)
      for (const p of P) {
        if (p.floor === "rain" && Math.abs(p.x) < 3.9 && p.z < -38 && p.z > -47)
          p.z += 0.04;
      }
    if (P.every((p) => p.floor === "stump")) next(a);
  } else guard(s, k);
  s.solids = land(a);
  return k.map((v, i) =>
    n === 11
      ? {}
      : n === 5 && P[i].floor === "nut"
        ? { x: v.x }
        : n === 1 && i === a.fire && at(P[i], 4, 3) && v.use
          ? {}
          : n === 8 && i === a.fire && at(P[i], 4, -54) && v.use
            ? {}
            : v,
  );
}
