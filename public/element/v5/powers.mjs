// Signed fixed-step counter. Positive is a committed flame burst, negative a steerable glide.
export const FLAME = 14,
  GLIDE = 54;
export const fireSeat = (s) => s.tale?.fire ?? s.duet?.fire ?? 0;
export function airPower(p, hot, activate, free, x, z) {
  if (!free || p.floor || (p.power && hot !== p.power > 0)) {
    if (p.power > 0) {
      const scale = Math.max(1, Math.hypot(p.vx, p.vz) / 5.6);
      p.vx /= scale;
      p.vz /= scale;
    }
    p.power = 0;
    return;
  }
  if (p.power) p.power -= Math.sign(p.power);
  if (activate && p.aerial) {
    p.aerial = false;
    p.buffer = 0;
    p.power = hot ? FLAME : -GLIDE;
    if (hot) {
      p.vy = 4.6;
    } else {
      p.vy = Math.min(1.4, Math.max(0, p.vy));
    }
  }
  if (p.power > 0) {
    const speed = 5.6 + (8.4 * (p.power - 1)) / (FLAME - 1);
    p.vx = Math.sin(p.heading) * speed;
    p.vz = Math.cos(p.heading) * speed;
  } else if (p.power < 0) {
    const scale = 4.8 / Math.max(1, Math.hypot(x, z));
    p.vx += (x * scale - p.vx) * 0.26;
    p.vz += (z * scale - p.vz) * 0.26;
    // Gravity is applied by world.tick immediately after this step.
    p.vy = Math.max(p.vy, -1.05 + 22 / 60);
  }
}
