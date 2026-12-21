// Sample the visible cues at 20 Hz. Only ordinary controller bits enter the simulation.
const C = require("../public/element/crossings");
module.exports = function pilot(s, i) {
  const p = s.p[i],
    b = s.b,
    w = s.id >> 1,
    k = b.phase,
    side = i ? 1 : -1,
    abs = Math.abs;
  if (p.down) return 0;
  const walk = (x) =>
    abs(x - p.x - p.v * 0.043) < 0.18 ? 0 : x > p.x + p.v * 0.043 ? 2 : 1;
  const aim = (x, y) =>
    144 |
    ((Math.round((Math.atan2(y - p.y - 1, x - p.x) * 128) / Math.PI) & 255) <<
      8);
  if (b.dead) return walk(p.y > 1.65 && abs(p.x) < 3.35 ? side * 3.8 : 0);
  const opts = C.targets(s),
    obj = opts.find((o) => o.i === i && o.kind === "shot"),
    pad = opts.find((o) => o.i === i && o.kind === "hold");
  let key = 0;
  if (b.thread) {
    const o = opts[i];
    key = walk(o.x) | 8;
    if (k === 1 && p.y < o.y - 1.95 && p.on >= 0) key |= 4;
    if (k === 2) {
      if (o.y === 5 && p.y < 3.45) key = walk(side * 5.5) | 8;
      if (p.y > o.y - 0.64) key &= ~8;
      if (p.on >= 0 && p.y < o.y - 2) key |= 4;
    }
  } else if (b.relay) {
    const o = opts[i],
      x = o.x;
    key = walk(x);
    if (o.kind === "shot") {
      key |= aim(x, o.y);
      if (w === 5 && k === 2 && p.on >= 0) key |= 4;
    } else {
      key |= 8;
      if ((w === 4 && p.y < o.y - 2) || (w === 5 && o.y === 5 && p.y < 3)) {
        const lift = Math.sign(x) * (w === 4 ? 4.3 : 5.5);
        key = walk(lift) | 8;
        if (p.y > o.y - 2.6 && p.vy > 0) key = walk(x) | 8;
      } else if (p.y + 1 < o.y - 1 && p.on >= 0 && abs(p.x - x) < 3.3) key |= 4;
      if (o.y === 1 && p.y > 1.45 && abs(p.x - x) < 1.6)
        key = walk(abs(x) > 6 ? Math.sign(x) * 10.8 : side * 5);
    }
  } else if (w === 1 && k !== 1 && !b.step) {
    const o = opts[0];
    key = walk(o.x);
    if (o.i === i && o.kind === "shot") key |= aim(o.x, o.y);
  } else if (w === 2 && k === 2) {
    const o = opts.find((v) => v.lit);
    key = walk(o.x + (i ? 0 : o.x > 0 ? -1 : 1));
    if (!i && obj && abs(p.x - o.x) < 2) key |= aim(o.x, 1);
    if (i) key |= 8;
  } else if (w === 4 || (w === 5 && k === 2)) {
    const o = obj || pad;
    key = walk(o.x);
    if (p.y + 1 < o.y + 0.2 || p.on >= 0) key |= 8;
    if (obj && p.on < 0 && abs(p.x - o.x) < 1.35) key |= aim(o.x, o.y);
  } else if (w === 5 && k === 3) {
    key = walk(side * 0.92);
    if (b.release || b.progress) key |= 8;
  } else {
    if (
      obj &&
      !(
        w === 3 &&
        k === 2 &&
        b.trial[i ? "right" : "left"] >=
          Math.max(3, b.trial[i ? "left" : "right"] || 0)
      ) &&
      (!b.timers[i] || (!pad && w !== 2) || (w === 2 && !b.shield))
    )
      key |= aim(obj.x, obj.y);
    if (pad) {
      key |= walk(pad.x) | 8;
      if (
        p.y + 1 < pad.y - 1 &&
        p.on >= 0 &&
        abs(p.x - pad.x) < (w === 2 ? 3.35 : 1.8)
      )
        key |= 4;
      if (w === 2 && p.on < 0 && abs(p.x) < 5 && p.y < 1.8)
        key = walk(side * 3);
    } else if (obj) key |= walk(obj.x + (obj.x > 0 ? -1 : 1));
  }
  if (
    b.attack &&
    b.action === "wave" &&
    abs(p.x) - b.wave < 1.65 &&
    abs(p.x) >= b.wave &&
    p.on >= 0
  )
    key |= 4;
  if (
    ((b.warn && b.delay - b.time < 24) || b.attack) &&
    b.action !== "wave" &&
    abs(p.x - b.tx) < 1.85 &&
    p.y < b.ty + 2
  )
    key = walk(b.tx + (b.tx > 0 ? -2.5 : 2.5));
  if (
    w === 1 &&
    k === 2 &&
    b.warn &&
    b.delay - b.time < 18 &&
    b.action === "hammer" &&
    p.on >= 0
  )
    key |= 4;
  return key;
};
