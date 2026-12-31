// Pairs of shore beacons show the working circuit. At sea their smaller
// counterparts travel in channel coordinates, not camera coordinates.
export function watchlights({ put, rod, low }, a, t) {
  const b = a.skiff,
    d = a.dock;
  function beacon(x, y, z, lit, side, wind) {
    const trim = 0xb97d43,
      iron = 0x253843;
    put("brassPole", iron, x, y, z, 0.46, 0.18, 0.46);
    put("brassPole", trim, x, y + 0.12, z, 0.35, 0.1, 0.35);
    put("pole", lit ? 0xffc15d : 0x326067, x, y + 0.39, z, 0.28, 0.5, 0.28);
    if (lit) put("lamp", 0xffebaf, x, y + 0.4, z, 0.32, 0.44, 0.32);
    for (const sign of [-1, 1])
      rod(
        [x + 0.18 * sign, y + 0.1, z],
        [x + 0.18 * sign, y + 0.68, z],
        0.035,
        iron,
      );
    put("cone", 0x356862, x, y + 0.74, z, 0.48, 0.24, 0.48);
    put("brassRing", trim, x, y + 0.91, z, 0.09, 0.12, 0.09);
    if (low) return;
    const top = y + 1.39;
    rod([x, y + 0.85, z], [x, top, z], 0.026, trim);
    let last = top - 0.09;
    for (let j = 0; j < 6; j++) {
      const h =
        top -
        0.09 +
        (0.085 * Math.sin(t * 4.6 - j * 0.88 + z) * (j + 1)) / 6 -
        (0.06 * j) / 6;
      put(
        "box",
        j === 1 ? 0xffe5a1 : side < 0 ? 0xb73d25 : 0x2b8492,
        x + side * (j + 0.5) * 0.115,
        (h + last) / 2,
        z,
        0.125,
        0.2 - j * 0.026,
        0.026,
        0,
        0,
        side * Math.atan((h - last) / 0.115) * wind,
      );
      last = h;
    }
  }
  if (!b) {
    const stations = [
      [-4.6, 7, !!d.sluice],
      [4.6, -6, d.pins === 2],
      [-7, -18, d.lit],
      [7, -18, d.lit],
    ];
    for (const [x, z, on] of stations) {
      const side = Math.sign(x),
        X = x + side * 1.22;
      put("board", 0x603b2b, X, 0.35, z, 0.3, 2.1, 0.3);
      for (const y of [0.28, 1.1, 1.22])
        put("brassPole", 0xb08251, X, y, z, 0.44, 0.075, 0.44);
      beacon(X, 1.4, z, on, side, 1);
    }
    return;
  }
  const open = b.prism?.open || 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < (low ? 1 : 2); i++) {
      const z = -b.d + 6 - 27 * i;
      if (z > 4 || z < -37 || b.prism) continue;
      const x = side * 9.6 + 0.16 * Math.sin(t + side),
        y = 0.1 + 0.13 * Math.sin(2.8 * t + side + z);
      put("ball", 0x943d2a, x, y - 0.38, z, 1.48, 1.25, 1.48);
      put("pole", 0xffe4b4, x, y - 0.23, z, 1.49, 0.19, 1.49);
      put("pole", 0x24323c, x, y + 0.12, z, 0.88, 0.22, 0.88);
      beacon(x, y + 0.24, z, true, side, 1.3);
    }
    if (open > 0) {
      for (let j = 0; j < 6; j++) {
        const rise = Math.max(0, (open - j * 7) / 65);
        if (!rise) continue;
        const x = side * (3.5 + j * 0.74 + Math.sin(t + j) * 0.32),
          y = 0.32 + rise * rise * 4,
          z = -4 - j * 2;
        put("lamp", 0xffd295, x, y, z, 0.34, 0.5, 0.34);
        put("brassPole", 0xae542a, x, y - 0.26, z, 0.32, 0.09, 0.32);
        put("cone", 0xe08549, x, y + 0.28, z, 0.37, 0.16, 0.37);
      }
    }
  }
}
