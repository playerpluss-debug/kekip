// An optional detour on the west pier. No movement lock, no new input type.
export const pads = [
    [-11.55, 11],
    [-8.65, 11],
  ],
  fillTime = 72,
  grace = 42;
export function spot(p) {
  return p.floor === "pierWest" && !p.ride
    ? pads.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.92)
    : -1;
}
export function wishTick(a, P, K, signal) {
  const d = a.dock;
  if (d.wish?.lit || a.gate) return;
  const sides = P.map(spot);
  if (!d.wish && sides.every((x) => x < 0)) return;
  const w = (d.wish ??= { fill: 0, until: 0, lit: 0, reset: false });
  const keys = P.map((p) => !!K[p.seat].use);
  if (w.reset) {
    if (!keys.some(Boolean)) w.reset = false;
    return;
  }
  if (sides.includes(-1) || sides[0] === sides[1]) {
    w.fill = 0;
    w.until = 0;
    return;
  }
  for (const p of P) p.heading = Math.atan2(-10.1 - p.x, 10.15 - p.z);
  if (w.fill < fillTime) {
    w.fill = keys.every(Boolean) ? w.fill + 1 : Math.max(0, w.fill - 2);
    return;
  }
  if (w.until && a.age > w.until) {
    w.fill = w.until = 0;
    w.reset = true;
    signal(a, "wishRetry");
    return;
  }
  if (keys.every(Boolean)) return;
  if (!w.until) w.until = a.age + grace;
  if (!keys.some(Boolean)) {
    w.lit = a.age;
    signal(a, "wish");
  }
}
export function wishHint(a, p, q, key) {
  const w = a.dock.wish,
    j = spot(p),
    k = spot(q);
  if (
    a.gate ||
    a.carry >= 0 ||
    p.ride ||
    q.ride ||
    a.dock.pins ||
    q.floor === "far" ||
    p.floor === "far"
  )
    return;
  if (w?.lit)
    return p.floor === "pierWest"
      ? [[0, 11], "Dilek feneri hazır · İskeleye dön"]
      : null;
  if (p.floor !== "pierWest" && k < 0) return;
  if (j < 0 || j === k)
    return [
      pads[k >= 0 ? 1 - k : p.x < -10 ? 0 : 1],
      "Dilek feneri · Boş halkaya geç",
    ];
  if (k < 0) return [null, "Dilek feneri · Eşini bekle"];
  if (w?.reset) return [null, key + " bırak · Yeniden deneyin"];
  if (w?.fill === fillTime) return [null, "Şimdi birlikte bırakın"];
  return [
    null,
    key + " tut · Fener %" + Math.floor(((w?.fill || 0) * 100) / fillTime),
  ];
}
