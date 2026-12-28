export const floatTime = 150;
export const floating = (p) => p.ride?.kind === "float";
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
      Math.hypot(q.x - p.x, q.z - p.z) < 8
    ) {
      p.ride = { kind: "float", age: 0, len: floatTime, from: [p.x, p.y, p.z] };
      p.vx = p.vy = p.vz = p.dash = p.power = p.pulse = p.buffer = p.grace = 0;
      p.aerial = false;
      a.dock.splash = { x: p.x, z: p.z, at: a.age };
    }
    if (!floating(p)) continue;
    const r = p.ride;
    if (r.age >= floatTime) {
      p.ride = null;
      p.y = -2.5;
      p.vy = -1;
      K[p.seat] = {};
      continue;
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
  if (floating(p))
    return [
      [q.x, q.z],
      (Math.ceil((floatTime - p.ride.age) / 6) / 10).toFixed(1) +
        " sn · Eşine yüz",
    ];
  if (floating(q)) return [[q.x, q.z], key + " tut · Kıyıya yaklaş"];
  if (p.ride?.kind === "save") return [null, "Halata tutun"];
  if (q.ride?.kind === "save") return [null, "Eşini çekiyorsun"];
}
