// Geometry and timing are shared between the authoritative tick and both views.
export const hoop = [1.85, 5.6, -0.15],
  plate = [4, -5],
  flightTime = 82;
const clamp = (x, limit) => Math.max(-limit, Math.min(limit, x));
export const onPlate = (x) => Math.abs(x - plate[0]) <= 1.15;
export const canBrace = (r) => r.age >= r.len - 31 && r.age < r.len;
export function arc(from, x, u) {
  return [
    from[0] * (1 - u) + x * u,
    from[1] * (1 - u) + 18.4 * u * (1 - u),
    from[2] * (1 - u) + plate[1] * u,
  ];
}
export function steer(r, key) {
  r.drift = 0.83 * (r.drift || 0) + 0.017 * clamp(key.x || 0, 1);
  r.x = clamp(r.x + r.drift, 5);
}
export function crossesHoop(p, r) {
  const [x, y, z] = arc(r.from, r.x, (r.age + 1) / r.len);
  if (p.z < hoop[2] || z >= hoop[2]) return false;
  const u = (p.z - hoop[2]) / (p.z - z);
  return (
    Math.hypot(
      p.x + (x - p.x) * u - hoop[0],
      p.y + (y - p.y) * u + 0.65 - hoop[1],
    ) < 1.1
  );
}
export function flight(a, p, f, K, signal) {
  const r = p.ride,
    d = a.dock;
  steer(r, K[p.seat]);
  const holding =
    f.floor === "jetty" && Math.hypot(f.x, f.z - 5.6) < 3.5 && K[f.seat].use;
  r.charge = Math.max(0, Math.min(36, (r.charge || 0) + (holding ? 1 : -1)));
  if (!r.linked && r.charge === 36) {
    r.linked = true;
    signal(a, "linked");
  }
  if (!d.pennant && crossesHoop(p, r)) {
    d.pennant = true;
    signal(a, "pennant");
  }
  if (canBrace(r) && K[p.seat].press) r.braced = true;
  // The thrower can send one pulse along a charged tether. Either seat
  // may act first, but the pull begins only when the passenger braces.
  if (
    r.linked &&
    !r.pulse &&
    holding &&
    K[f.seat].press &&
    r.age >= 36 &&
    r.age <= r.len - 8
  )
    r.pulse = r.age;
  if (r.pulse && r.braced && r.x >= 1.5 && r.age - r.pulse <= 34)
    r.caught = true;
  if (r.caught) {
    r.drift *= 0.5;
    r.x += (plate[0] - r.x) * 0.18;
  }
  if (r.age === r.len - 1) {
    d.caught = !!r.caught;
    d.landing = r.x;
    d.touchdown = a.age;
    d.landedSeat = p.seat;
    d.combo = !!(r.linked && r.braced && onPlate(r.x));
    if (d.combo && !d.spent) d.buffer = 90;
    signal(a, d.combo ? "combo" : "land");
  }
}
