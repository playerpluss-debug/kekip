// Static set builders share the stage's instance buffers. No private round
// state is passed here. Coordinates exclude player lanes and puzzle surfaces.
const sets = {
  reflex({ box, gold }) {
    // Racing gantry and chevron lanes.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (4.94 + i * 0.64);
        for (const sign of [-1, 1])
          box(
            i % 2 ? '#df9154' : gold,
            x,
            3.65 + sign * 0.55,
            -5.02,
            0.24,
            1.38,
            0.19,
            0,
            0,
            sign * side * 0.57,
          );
      }
      for (let i = 0; i < 12; i++)
        for (let row = 0; row < 2; row++)
          box(
            (i + row) % 2 ? '#40364e' : '#c5b69d',
            side * (7.9 + 0.43 * row),
            0.062,
            -3.8 + i * 0.86,
            0.42,
            0.04,
            0.86,
          );
    }
  },
  color({ box, gem, rings }) {
    // Neutral pearl galleries frame two botanical stained-glass windows.
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = s * (4.42 + j * 1.39),
          y = 3.7 + Math.sin((j * Math.PI) / 2) * 0.8;
        box('#142f3b', x, y - 1.16, -5.79, 1.29, 4.91, 0.16);
        rings.push(['#a4cdc0', x, y + 1.22, -5.55, 0.68, 0.69, 0.68]);
        for (let k = 0; k < 3; k++)
          gem(['#639b9e', '#a0c7c1', '#5986a2'][k], x, y + 0.8 - k * 1.29, -5.4, 0.53, 0.59, 0.16);
        for (const d of [-1, 1]) box('#b0c4b2', x + d * 0.64, y - 1.25, -5.46, 0.06, 4.92, 0.12);
      }
    }
  },
  length({ box, gold, c }) {
    // Twin truss towers, on the far side of the ruler.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const y = 1 + i * 1.14;
        box('#152b41', side * 7.74, y, -5.71, 1.56, 1.11, 0.32);
        box(i % 2 ? c : gold, side * 7.74, y, -5.43, 1.87, 0.12, 0.18, 0, 0, side * (i % 2 ? 0.61 : -0.61));
        box('#637d8c', side * 7.74, y - 0.55, -5.41, 1.67, 0.094, 0.2);
      }
    }
  },
  timing({ box, rings, gold }) {
    // Escapement wheels. Deliberately stationary so they cannot act as a timer.
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) box('#ba8158', s * 6, 3.2, -4.88, 0.09, 2.5, 0.11, 0, 0, (j * Math.PI) / 6);
      rings.push([gold, s * 6, 3.2, -4.79, 0.41, 0.41, 0.41]);
      for (let j = 0; j < 3; j++) {
        const x = s * (7.98 + j * 0.51);
        box('#94604a', x, 4.7, -5.11, 0.044, 4, 0.07);
        box(gold, x, 2.86 + j * 0.38, -5.04, 0.28, 0.69, 0.32);
      }
    }
  },
  luck({ box, gem, gold }) {
    for (let i = -8; i <= 8; i++) {
      const y = 5.6 - 0.023 * i * i;
      box('#792854', i, y, -6.6, 1.02, 0.83, 0.55, 0, 0, -0.046 * i);
      gem(gold, i, y - 0.39, -6.26, 0.24, 0.37, 0.16);
    }
  },
  glass({ box, c }) {
    for (const s of [-1, 1])
      for (let j = 0; j <= 8; j++) {
        const h = 0.84 + Math.abs(j - 4) * 0.32;
        box(c, s * 5, 0.78 + h / 2, -j * 2.65, 0.038, h, 0.038);
        box('#48608c', s * 4.5, -1.2, -j * 2.65, 1.65, 0.19, 0.38, 0, 0, s * 0.73);
      }
  },
  balance({ box, gold }) {
    for (let j = 0; j < 64; j++) {
      const a = (j * Math.PI) / 32;
      box(
        j % 8 ? '#896790' : gold,
        9.63 * Math.sin(a),
        -1.89,
        9.63 * Math.cos(a),
        0.12,
        0.09,
        j % 8 ? 0.4 : 1,
        0,
        a,
      );
    }
  },
  ice({ gem }) {
    for (let i = 0; i < 42; i++) {
      const a = i * 2.4,
        r = 12.3 + (i % 3) * 0.71;
      gem(
        i % 3 ? '#30628a' : '#8dbbcd',
        r * Math.cos(a),
        -3.66,
        r * Math.sin(a),
        1.9,
        2.6 + 1.6 * Math.sin(a * 4),
        2.6,
        0.35,
        a,
        0.18,
      );
    }
  },
};
export function buildHallSet(kind, parts) {
  sets[kind]?.(parts);
}
