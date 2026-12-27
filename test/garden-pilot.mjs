import {
  leader,
  anchor,
  far,
  winds,
  seeds,
} from "../public/element/v5/garden.mjs";
export function gardenPilot(s, i) {
  const p = s.players[i],
    a = s.tale,
    j = leader(a);
  let x = 0,
    z = 0,
    press = false;
  if (a.chapter === 8) {
    if (!a.phase && i !== j) [x, , z] = anchor(a);
    else {
      [x, , z] = far(a);
      if (p.floor === "root" && (Math.abs(x - p.x) > 0.45 || a.charge < 24))
        z = anchor(a)[2];
    }
  } else if (a.chapter === 9) {
    const dx = winds[a.step] * 4 - a.boat;
    x =
      a.boat +
      (Math.abs(dx) < 0.8 ? (i ? 1 : -1) : Math.sign(dx) * (i ? 1.35 : 2.25));
  } else if (a.chapter === 10) {
    [x, z] = seeds[a.step];
    press =
      !!a.phase &&
      i === j &&
      Math.hypot(
        s.players[0].x - s.players[1].x,
        s.players[0].z - s.players[1].z,
      ) < 1.85;
  }
  return {
    x: Math.abs(x - p.x) > 0.28 ? Math.sign(x - p.x) : 0,
    z: Math.abs(z - p.z) > 0.28 ? Math.sign(z - p.z) : 0,
    press,
  };
}
