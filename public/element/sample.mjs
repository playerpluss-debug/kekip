// Smooth positions only between nearby, ordered snapshots. Always present
// current collision flags, cast edges and boss cues, even after a long gap.
export function sample(previous, s, age) {
  if (
    !s ||
    !previous ||
    previous.id !== s.id ||
    previous.room !== s.room ||
    previous.t >= s.t ||
    s.t - previous.t > 6 ||
    previous.story?.cut !== s.story?.cut ||
    s.won
  )
    return s;
  const u = Math.min(1, Math.max(0, age / 50));
  const blend = (a, b) => a + (b - a) * u;
  const position = (p, q) =>
    p &&
    q &&
    !!p.down === !!q.down &&
    p.haul === q.haul &&
    Math.hypot(p.x - q.x, p.y - q.y) < 2
      ? { ...q, x: blend(p.x, q.x), y: blend(p.y, q.y) }
      : q;
  return {
    ...s,
    p: s.p.map((v, i) => position(previous.p[i], v)),
    motion: s.motion.map((v, i) => blend(previous.motion[i], v)),
    box: position(previous.box, s.box),
    b: position(previous.b, s.b),
  };
}
