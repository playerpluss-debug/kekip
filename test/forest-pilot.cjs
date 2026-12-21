// Feedback controller, sampled at the room's 20Hz snapshot rate.
module.exports = function pilot(s, i) {
  const p = s.p[i],
    q = s.p[1 - i],
    a = s.n,
    d = i ? 1 : -1;
  const walk = (x) => (Math.abs(p.x - x) < 0.22 ? 0 : p.x < x ? 2 : 1);
  const jump = (x) =>
    walk(x) | ((p.on >= 0 || p.hang) && !(p.keys & 4) ? 4 : 0);
  const aim = (x, y) =>
    144 |
    ((Math.round((Math.atan2(y - p.y - 1, x - p.x) * 128) / Math.PI) & 255) <<
      8);
  const ride = (x, y, end) =>
    p.y < y - 0.24 && p.vy <= 0 ? walk(x) : jump(end);
  const pulse = (j, x, y, target = 1) =>
    a[j].angle === target || p.cd || s.shots.some((z) => z.i === i)
      ? 0
      : aim(x, y);
  if (p.down) return 0;
  switch (s.id * 10 + s.room) {
    case 0:
      if (!s.open) return i ? pulse(0, -9, 1.8) : walk(5) | aim(9, 1);
      if (p.y < 1 && p.x > 2) return jump(0);
      if (p.y < 4.75) return walk(0);
      return p.x > 4 && p.x < 7 ? jump(10) : walk(10);
    case 1:
      if (s.open) {
        if (p.y < 0 && i) return 2 | 4;
        if (Math.abs(p.x) > 2) return jump(0);
        return walk(0);
      }
      if (!i) return walk(10) | (!a[0].done ? aim(9, 1) : 0);
      if (!a[0].done) return 0;
      if (!a[1].done) {
        if (p.x > -5 || p.y > -2.6) return walk(-6);
        return pulse(1, -9, -2);
      }
      return 1 | 4;
    case 2:
      if (!a[0].done) {
        if (s.box.x > 0.73) return 0;
        if (p.x < s.box.x - 1.27) return 2;
        return 10;
      }
      if (p.x < 3) return jump(5);
      if (p.y < 4.8 && p.x < 7) return walk(5);
      return i && !a[1].done ? walk(7.36) | aim(9, 6) : walk(9);
    case 3:
      if (!s.open) return i ? (a[0].value < 0.64 ? aim(-4, 1) : 0) : aim(4, 1);
      if (p.y < 5.75 && p.x < 2.1) return walk(0);
      return p.x > 4 && p.x < 7 ? jump(9) : walk(9);
    case 4:
      if (!s.open) {
        if (i) return p.x < -4 ? 2 : pulse(0, 0, 1.25, s.rainmark ? 3 : 1);
        if (s.rainmark) return walk(5);
        return p.y < 1.9 ? jump(-7) : walk(-7);
      }
      if (p.x < 5.25) return 2;
      return p.x > 8.8 && p.y >= 5 ? walk(10) : ride(7, 5, 10);
    case 10: {
      if (s.open) {
        if (p.y < 5.5) return jump(-d * 5);
        if (Math.abs(p.x) > 2) return jump(0);
        return walk(0);
      }
      const side = -d;
      if (!a[i ? 0 : 1].done) return walk(side * 5) | aim(side * 8, 1.5);
      if (p.y < 3.85) return walk(side * 5);
      return (
        (p.x * d < 3 ? jump(d * 5) : walk(d * 5)) |
        (p.x * d > 3 ? aim(d * 8, 5) : 0)
      );
    }
    case 11:
      if (s.open) {
        if (Math.abs(p.x) > 4.2) return walk(d * 3);
        if (p.y < 6.9 || (p.on < 0 && p.y < 8)) return jump(d * 2);
        return jump(0);
      }
      if (p.y < 4.9) return walk(d * 6);
      return walk(d * 9) | aim(d * (i ? 11 : 10), 6);
    case 12:
      if (s.open) return jump(10);
      if (!i)
        return p.x < 6
          ? jump(8)
          : walk(8) | (!a[0].done && p.hold < 55 ? aim(10, 1) : 0);
      if (p.x < -6) return 2;
      if (p.y < 1.9) return jump(-2);
      if (p.y < 3.65) return jump(2.5);
      if (p.y < 5.45) return jump(6);
      return aim(7, 6.6);
    case 13:
      if (s.open) return p.y < 5.8 ? walk(0) : walk(10);
      if (!a[2].done) return i ? pulse(0, -9, 1.9) : aim(5, 1);
      if (p.y < 5.8) return walk(0);
      if (i) return pulse(3, 0, 7, s.rainmark ? 3 : 1);
      return walk(s.rainmark ? -8 : 8);
    case 14: {
      const b = s.b;
      if (s.open) return walk(0);
      if (
        (b.warn || b.attack) &&
        b.action !== "wave" &&
        Math.abs(p.x - b.tx) < 2.5 &&
        p.y < b.ty + 1.3
      )
        return walk(p.x > 0 ? p.x - 3 : p.x + 3);
      if (
        b.attack &&
        b.action === "wave" &&
        Math.abs(Math.abs(p.x) - b.wave) < 2.2 &&
        p.y < 0.6
      )
        return jump(p.x);
      if (!b.phase) {
        if (b.armor & (1 << i)) return walk(d * 9);
        return walk(d * 5) | (a[i].done ? 0 : aim(d * 10, 1));
      }
      if (b.phase === 1) {
        if (
          b.relay &&
          (p.on === 3 ||
            p.y > 2.48 ||
            (p.on < 0 && p.y > 2 && p.vy > 8 && Math.abs(p.x) > 4.5))
        )
          return walk(-d * 1.55);
        if (b.relay && p.on === i + 1 && Math.abs(p.x - d * 5.4) < 0.6)
          return jump(0);
        if (p.y < 1.9) return jump(d * 6);
        return walk(d * (b.relay ? 5.4 : 6));
      }
      if (a[6].done && b.carried !== 3) {
        const n = require("../public/element/guardians").note(b, i);
        return b.carried & (1 << i) ? walk(d * 3) : jump(n.x) | 8;
      }
      if (b.carried === 3 && b.mode !== "weak")
        return walk(d * 3) | aim(0, 3.16);
      if (a[6].done) return walk(d * 0.55) | 8;
      if (p.y > 0.2) return walk(d * 4);
      return walk(d * 4) | aim(d * 9, 1);
    }
  }
};
