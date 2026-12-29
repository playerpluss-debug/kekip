export const floatTime = 150;
export const floating = (p) => p.ride?.kind === "float";
export const castTime = 26;
export const reach = 8;
const gap = (p, q) => Math.hypot(q.x - p.x, q.z - p.z);
export function canGrab(p) {
  const r = p.ride,
    b = r?.buoy;
  return !!b && r.age - b.start >= castTime && gap(p, b) <= 1.35;
}
export function tether(p, q) {
  return (
    floating(p) && p.ride.buoy?.held && q.floor && !q.ride && gap(p, q) <= reach
  );
}
export function overboard(s, K) {
  const a = s.tale,
    P = s.players;
  for (const p of P) {
    const q = P[1 - p.seat],
      key = K[p.seat];
    if (
      !p.ride &&
      !p.floor &&
      p.y < -0.42 &&
      p.y > -2.4 &&
      p.vy < 0 &&
      q.floor &&
      !q.ride &&
      Math.hypot(q.x - p.x, q.z - p.z) <= reach
    ) {
      p.ride = { kind: "float", age: 0, len: floatTime, from: [p.x, p.y, p.z] };
      p.vx = p.vy = p.vz = p.dash = p.power = p.pulse = p.buffer = p.grace = 0;
      p.aerial = false;
      a.dock.splash = { x: p.x, z: p.z, at: a.age };
    }
    if (!floating(p)) continue;
    const r = p.ride;
    if (r.age >= r.len) {
      p.ride = null;
      p.y = -2.5;
      p.vy = -1;
      K[p.seat] = {};
      continue;
    }
    const dist = gap(p, q),
      shore = K[q.seat];
    if (!q.floor || q.ride || dist > reach) delete r.buoy;
    else if (!r.buoy && dist > 5 && shore.use) {
      r.buoy = { start: r.age, x: p.x, z: p.z };
      // A late throw buys one catch window, never an unlimited swim.
      if (!r.extended) {
        r.len = Math.max(floatTime, r.age + 92);
        r.extended = true;
      }
      a.dock.castAt = a.age;
    }
    if (r.buoy) {
      const b = r.buoy;
      if (!b.held && canGrab(p) && key.press) {
        b.held = true;
        a.dock.grabAt = a.age;
      }
      if (b.held || r.age - b.start < castTime)
        q.heading = Math.atan2(p.x - q.x, p.z - q.z);
      if (b.held) {
        p.heading = Math.atan2(q.x - p.x, q.z - p.z);
        p.y = -0.68 + 0.045 * Math.sin(r.age * 0.2);
        return;
      }
    }
    const x = key.x || 0,
      z = key.z || 0,
      length = Math.max(1, Math.hypot(x, z));
    const nx = p.x + (x * 0.043) / length,
      nz = p.z + (z * 0.043) / length;
    const clear = (x, z) =>
      !s.solids.some(
        (b) =>
          Math.abs(x - b.x) < b.w / 2 + 0.23 &&
          Math.abs(z - b.z) < b.d / 2 + 0.23,
      );
    if (clear(nx, p.z)) p.x = nx;
    if (clear(p.x, nz)) p.z = nz;
    p.y = -0.94 + 0.07 * Math.sin(r.age * 0.18);
    p.heading = Math.atan2(q.x - p.x, q.z - p.z);
  }
}
export function lineHint(p, q, key) {
  const swimmer = floating(p) ? p : q,
    r = swimmer.ride,
    b = r?.buoy;
  if (floating(swimmer) && b) {
    if (b.held)
      return [
        null,
        p === swimmer ? "Tutundun · Eşin çeksin" : key + " tut · Halatı çek",
      ];
    if (r.age - b.start < castTime)
      return [
        null,
        p === swimmer ? "Simidi bekle · Tuşu bırak" : "Simit havada · Tuşu tut",
      ];
    if (p !== swimmer) return [null, key + " tut · Eşini bekle"];
    return canGrab(p)
      ? [null, key + " BAS · Simidi yakala"]
      : [[b.x, b.z], "Simide yüz"];
  }
  if (floating(p))
    return [
      [q.x, q.z],
      (Math.ceil((p.ride.len - p.ride.age) / 6) / 10).toFixed(1) +
        " sn · Eşine yüz",
    ];
  if (floating(q))
    return [
      [q.x, q.z],
      gap(p, q) <= reach ? key + " tut · Simit at" : "Kıyıya yaklaş",
    ];
  if (p.ride?.kind === "save") return [null, "Halata tutun"];
  if (q.ride?.kind === "save") return [null, "Eşini çekiyorsun"];
}
