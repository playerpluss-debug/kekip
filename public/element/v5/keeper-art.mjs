import { deadline } from "./keeper.mjs";
const brass = 0xe6a44b,
  copper = 0xae5236,
  iron = 0x182838,
  enamel = 0x16616a,
  light = 0x8effed,
  rope = 0xd39c67;
export function automaton({ box, rod, put, low }) {
  return (b, t, z) => {
    const r = b.prism,
      k = r?.keeper;
    if (!k || r.open > 62) return;
    const lift = Math.min(1, r.open / 60),
      y = 4.85 + 0.16 * Math.sin(t * 2) + lift * 11;
    const depth = z + 1.85;
    const hook = k.phase === "hook",
      brake = k.phase === "brake";
    const f = hook ? k.time / deadline(k) : 0;
    // Riveted bell housing and a recessed binocular visor.
    put("pole", enamel, 0, y - 1, depth, 4, 4.3, 3.3);
    put("ball", copper, 0, y + 1, depth, 3.9, 2.8, 3.38);
    for (const dy of [-2.9, -1.9, 0.12, 1.05])
      put("pole", brass, 0, y + dy, depth, 4.23, 0.19, 3.6);
    box(iron, 0, y + 0.51, depth + 1.61, 2.78, 0.85, 0.52);
    put("pole", iron, 0, y + 2.35, depth, 0.72, 1.23, 0.72);
    put(
      "gem",
      r.step === 3 ? light : brass,
      0,
      y + 3.15,
      depth,
      0.83,
      1.22,
      0.83,
      0,
      t,
    );
    for (const s of [-1, 1]) {
      const eye = s * 0.69;
      put("ring", brass, eye, y + 0.53, depth + 1.93, 0.41, 0.41, 0.41);
      put(
        "ball",
        hook ? 0xff7442 : light,
        eye + b.x * 0.019,
        y + 0.54,
        depth + 1.96,
        0.49,
        0.46,
        0.31,
      );
      const joint = [s * 2.17, y - 0.65, depth],
        elbow = [s * 4.3, y - 1.75, depth + 0.86];
      const attack = s === -k.side && hook;
      const end = attack
        ? [
            s * (4 - 2 * f),
            y + 1.1 + 1.36 * Math.sin(f * Math.PI),
            depth + 2 + 5 * f,
          ]
        : [s * 5.75, y + (r.step >= 2 ? 1.65 : -0.46), depth + 1.54];
      rod(joint, elbow, 0.68, copper);
      rod(elbow, end, 0.49, enamel);
      put("ball", iron, ...elbow, 1.67, 1.67, 1.67);
      put("ball", brass, ...end, 1.14, 1.14, 1.14);
      put("ring", brass, elbow[0], elbow[1], elbow[2] + 0.72, 0.63, 0.63, 0.63);
      for (let j = 0; j < 3 - r.step; j++) {
        const h = y - 0.9 + j * 0.34;
        rod(
          [s * 5.86, y - 0.88 + j * 0.18, depth + 1.84],
          [-s * 1.69, h, depth + 1.95],
          0.082,
          rope,
        );
        rod(
          [-s * 1.69, h, depth + 1.95],
          [-s * 6.8, 0.2, z + 0.1],
          0.082,
          rope,
        );
      }
      if (attack) {
        const drop = Math.max(0, (f - 0.76) / 0.24) ** 2,
          tip = [s * 1.5, 4.4 - 3.75 * drop, -0.85];
        rod(end, tip, 0.105, iron);
        let last = tip;
        for (let j = 1; j <= 13; j++) {
          const a = j * 0.34,
            next = [
              tip[0] + s * (1 - Math.cos(a)) * 0.62,
              tip[1] - 0.68 * Math.sin(a),
              tip[2],
            ];
          rod(last, next, 0.18 - j * 0.009, brass);
          last = next;
        }
        for (let j = 0; j < 12; j++) {
          box(iron, s * 1.45, -0.32, 2 - j * 0.74, 9.5, 0.045, 0.75);
          box(0xff5832, s * -3.27, -0.19, 2 - j * 0.74, 0.14, 0.1, 0.62);
          box(
            light,
            k.side * 4.9,
            -0.19,
            2 - j * 0.74,
            1.28,
            0.1,
            0.19,
            0,
            s * 0.36,
          );
        }
      }
    }
    const ring = brake
      ? k.heat > 76
        ? 0xff4223
        : k.heat >= 32
          ? light
          : copper
      : brass;
    put("pole", iron, 0, y - 1.26, depth + 1.94, 2.21, 0.44, 2.21, Math.PI / 2);
    put("ring", ring, 0, y - 1.26, depth + 2.26, 1, 1, 1);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6 + Math.min(k.turn, 84 - k.turn) * 0.066;
      box(
        j % 3 ? ring : enamel,
        Math.sin(a) * 1.13,
        y - 1.26 + Math.cos(a) * 1.13,
        depth + 2.22,
        0.31,
        0.39,
        0.32,
        0,
        0,
        -a,
      );
    }
    if (["vent", "steam"].includes(k.phase)) {
      for (let j = 0; j < (low ? 14 : 36); j++) {
        const u = (k.time / 48 + j * 0.618) % 1;
        put(
          "ball",
          0xe1fbff,
          (j % 2 ? 1 : -1) * (2 + u * 2),
          y + u * u * 3,
          depth + 1 + Math.sin(j) * u,
          0.49 * u,
          0.8 * u,
          0.54 * u,
        );
      }
    }
  };
}
