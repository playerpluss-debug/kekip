// The suspended net lifts clear of the throw lane. No separate render clock for progress.
export function gantry({ put, rod, paintRing, low }) {
  const brass = 0xf6b850,
    iron = 0x273044,
    hemp = 0xdeaa68;
  return (d, t) => {
    const w = d.winch,
      u = (w?.turn || 0) / 30,
      lift = u * u * (3 - 2 * u);
    const level = (w?.water || 0) / 48,
      hot = (w?.heat || 0) / 48;
    const y = 2.6 - 1.35 * level;
    for (const sign of [-1, 1]) {
      const x = sign * 3,
        color = sign > 0 ? 0xff9142 : 0x5df6f8;
      put("board", 0x885038, x, 2.1, 8.8, 0.31, 4.2, 0.36);
      rod([x + sign * 1.1, 0, 8.8], [x, 2.5, 8.8], 0.17, iron);
      for (const h of [0.26, 1, 3.9]) paintRing(x, h, 8.8, 0.26, brass);
      put("ring", iron, x, 3.8, 9, 0.38, 0.38, 0.38);
      const angle = sign * (level + lift) * 4;
      for (let j = 0; j < 3; j++)
        put(
          "board",
          brass,
          x,
          3.8,
          9,
          0.71,
          0.055,
          0.09,
          0,
          0,
          angle + (j * Math.PI) / 3,
        );
      if (!w?.open) paintRing(x, 0.06, 10, 1.2, color);
      rod([x, 3.8, 9], [x, 3.42, 6], 0.065, hemp);
      rod([x, 3.42, 6], [sign * 1.65, 0.95 + lift * 2.2, 6], 0.05, hemp);
      if (!low && !w?.open)
        for (let j = 0; j < 9; j++) {
          const v = (j / 9 + t * 0.8) % 1;
          if (sign > 0 ? hot : level)
            put(
              "ball",
              color,
              x + 0.2 * Math.sin(j * 12 + t),
              sign > 0 ? 1 + v : y + 1 - v,
              9.25,
              0.05,
              0.12,
              0.05,
            );
        }
    }
    put("board", 0x75402a, 0, 4.05, 8.8, 6.7, 0.24, 0.38);
    put("pole", 0x87523d, -3, y, 9.15, 0.85, 0.83, 0.85);
    for (const h of [-0.35, 0.34]) paintRing(-3, y + h, 9.15, 0.435, brass);
    put("pole", 0x46cfea, -3, y + 0.42, 9.15, 0.79, 0.03, 0.79);
    rod([-3, 3.8, 9], [-3, y + 0.45, 9.15], 0.055, hemp);
    put(
      "ring",
      hot > 0.73 ? 0xffe589 : hot ? 0xff6222 : brass,
      3,
      1.15,
      9.14,
      0.46,
      0.46,
      0.46,
    );
    put("board", iron, 3, 1.15, 9.15, 0.14, 1, 0.15, 0, 0, hot * 1.3);
    for (const side of [-1, 1]) {
      const end = [side * 3, 3.42, 6];
      rod([side * 3, 4, 8.8], end, 0.16, iron);
      rod([side * 3, 2, 8.8], end, 0.12, brass);
    }
    const top = 0.95 + lift * 2.2;
    rod([-1.65, top, 6], [1.65, top, 6], 0.11, hemp);
    for (let j = 0; j < 12; j++) {
      const x = -1.65 + j * 0.275;
      for (const sign of [-1, 1])
        rod(
          [x, top, 6],
          [x + 0.275, top - 0.65 * (1 - lift), 6 + sign * 0.04],
          0.027,
          hemp,
        );
    }
    put("board", 0x884f33, 5.9, 1.12, 14.5, 0.19, 2.24, 0.19);
    rod([5.9, 2.2, 14.5], [4.85, 2.2, 14.5], 0.14, iron);
    const swing = d.echo?.notes.length
      ? Math.sin(t * 9) * 0.24
      : Math.sin(t) * 0.04;
    put("bell", brass, 4.95, 1.76, 14.5, 1, 1, 1, 0, 0, swing);
    put("ball", iron, 4.95 + swing, 1.5, 14.5, 0.16, 0.2, 0.16);
    if (!d.photo) paintRing(4.9, 0.06, 15, 1.21, brass);
    else {
      put("board", 0xffefd6, 5.9, 1.3, 14.63, 0.78, 0.63, 0.04);
      put("board", 0xac6e55, 5.9, 1.34, 14.66, 0.69, 0.45, 0.02);
      for (const x of [5.8, 6])
        put("ball", iron, x, 1.33, 14.69, 0.18, 0.25, 0.04);
    }
  };
}
