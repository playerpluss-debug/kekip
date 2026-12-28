import { channel, pad } from "../public/element/v5/passage.mjs";
export function pilot(s, i) {
  const a = s.tale,
    p = s.players[i],
    k = { x: 0, z: 0, use: true },
    side = i ? 1 : -1;
  function go(x, z) {
    const dx = x - p.x,
      dz = z - p.z;
    k.x = Math.abs(dx) > 0.32 ? Math.sign(dx) : 0;
    k.z = Math.abs(dz) > 0.32 ? Math.sign(dz) : 0;
  }
  if (a.skiff) {
    const { helm, x, low } = channel(a.skiff);
    if (i === helm)
      k.x = Math.max(-1, Math.min(1, (x - a.skiff.x - a.skiff.v * 8) * 0.75));
    k.use = !low;
    return k;
  }
  const socket = pad(a, i);
  if (socket) {
    if (a.chapter === 13 && p.z > 8) go(i === a.fire ? -5 : 5, 6);
    else if (a.chapter === 13 && a.lock === 2 && p.z > -5)
      go(i === a.fire ? -6 : 6, -6);
    else go(...socket);
    return k;
  }
  if (a.chapter === 12) {
    if (a.gate) go(side * 0.85, -14);
    else if (p.floor === "far") go(0, -6);
    else if (a.carry === -1) go(side * 0.55, 12);
    else {
      go(0, 5.6);
      k.press = p.z < 6.6;
    }
  }
  if (a.chapter === 13) go(side * 5, -16);
  if (a.chapter === 14) {
    if (p.floor === "launch") go(side * 3, 9);
    else if (!p.ride) {
      const x = p.z > -7.35 ? 4 : p.z > -13.35 ? -4 : 4;
      go(x, Math.abs(p.x - x) > 1 ? p.z : -23);
    }
  }
  if (a.chapter === 15) go(side * 1.1, a.gate ? -14 : a.stone + 1.6);
  if (a.chapter === 16) {
    go(side * 2, -2);
    if (
      a.warning?.type === 2 &&
      p.floor &&
      a.warning.time <= 24 &&
      a.warning.time >= 14
    )
      k.jump = true;
  }
  return k;
}
