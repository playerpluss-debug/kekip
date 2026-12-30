import { angleFor, flywheel } from "./foundry.mjs";
import { inlay } from "./inlay.mjs";
import { heights, outlets } from "./sluice.mjs";
import { stations } from "./dock.mjs";
const brass = 0xf6b850,
  iron = 0x273044,
  copper = 0xae582d,
  foam = 0xa4ffff;
export function drawSluice(g, t, { put, rod, paintRing, low }) {
  const levels = heights(g);
  // An exposed steam main joins the two banks below the future bridge.
  const pipe = [
    [-4.6, 0.4, 5.48],
    [-4.6, -0.13, 3.48],
    [-2.42, -0.13, 3.48],
    [-2.42, -0.13, -1.45],
    [4.6, -0.13, -1.45],
    [4.6, 0.4, -2.55],
  ];
  for (let j = 1; j < pipe.length; j++) {
    const prev = pipe[j - 1],
      end = pipe[j];
    rod(prev, end, 0.2, copper);
    put("ball", brass, ...end, 0.34, 0.34, 0.34);
    if (g.wide || g.stage === "pump") {
      const v = (t * 1.3 + j * 0.25) % 1;
      const pulse = prev.map((n, k) => n + (end[k] - n) * (g.bank ? v : 1 - v));
      put("ball", foam, ...pulse, 0.25, 0.25, 0.25);
    }
  }

  for (let i = 0; i < 2; i++) {
    const [x, z] = stations[i],
      inward = i ? -1 : 1,
      h = levels[i],
      hot = g.bank === i;
    const color = hot ? 0xff7336 : 0x34d5ec;
    const [u, v] = outlets[i];
    const post = (x, y, z, r, height, c) =>
      put("pole", c, x, y, z, r, height, r);
    const bead = (x, y, z, r, c) => put("ball", c, x, y, z, r, r, r);
    const bar = (x, y, z, w, d, c) => put("board", c, x, y, z, w, 0.11, d);
    // Service bypass: a continuous trough and a pair of brass release jaws.
    rod([x + inward * 1.25, 0.14, z - 0.9], [u, 0.14, v], 0.21, iron);
    if (g.wide || g.relief)
      rod([x + inward * 1.25, 0.26, z - 0.9], [u, 0.26, v], 0.078, foam);
    inlay(put, u, 0.08, v, 1.15, g.wide ? foam : brass);
    for (let j = 0; j < 7; j++)
      bar(u, 0.1, v + (j - 3) * 0.145, 0.94, 0.072, iron);
    for (const side of [-1, 1]) {
      const xx = x + 1.38 * side;
      post(xx, h * 0.5, z, 0.36, h + 0.05, iron);
      if (h > 0.03)
        for (const f of [0.25, 0.6, 0.9]) paintRing(xx, h * f, z, 0.2, brass);
      rod([xx, 0.04, z - 0.9], [x - side * 1.36, h, z + 0.9], 0.095, copper);
      bar(x, h + 0.01, z + side * 1.14, 3.25, 0.12, brass);
      bead(u + side * (0.55 + g.relief * 0.004), 0.18, v, 0.21, copper);
    }
    for (let j = 0; j < 7; j++)
      bar(
        x + (j - 3) * 0.46,
        h - 0.024,
        z,
        0.447,
        2.17,
        j % 2 ? 0x905330 : 0x714235,
      );
    inlay(put, x, h + 0.055, z, 1.18, color);
    const front = z - 1.49,
      cy = h + 1.12;
    post(x, h * 0.5 + 0.52, front, 0.82, h + 1.25, iron);
    for (let j = 0; j < 3; j++)
      paintRing(x, h + 0.17 + j * 0.38, front, 0.44, copper);
    flywheel(
      { put, rod, low },
      x,
      cy,
      front + 0.4,
      angleFor(g, hot),
      hot,
      hot ? g.heat : g.flow,
    );
    // Gauge pin and the two physical notches also work with colour disabled.
    const gx = x - inward * 0.98;
    post(gx, h + 1.04, front, 0.13, 1.98, iron);
    const scale = hot ? g.heat : g.flow;
    const fill = Math.max(0.005, scale * 0.015);
    put("glass", color, gx, h + 1, front + 0.08, 0.21, 1.58, 0.16);
    post(gx, h + 0.25 + fill / 2, front + 0.12, 0.082, fill, color);
    if (!low)
      for (let j = 0; j <= 10; j++)
        rod(
          [gx - 0.12, h + 0.25 + j * 0.15, front + 0.17],
          [gx - (j % 5 ? 0.064 : 0.012), h + 0.25 + j * 0.15, front + 0.17],
          0.018,
          brass,
        );
    const marks = hot ? [g.wide ? 35 : 55, 98] : g.wide ? [20, 90] : [35, 69];
    for (const mark of marks)
      bar(gx, h + 0.25 + mark * 0.015, front, 0.44, 0.22, brass);
    put(
      "gem",
      color,
      gx,
      h + 0.25 + scale * 0.015,
      front + 0.13,
      0.31,
      0.34,
      0.31,
    );
    if (hot) {
      const railY = 2.99;
      for (const reach of [0.5, 3.14]) {
        const col = x + inward * reach;
        post(col, 1.48, front - 0.17, 0.17, 2.98, iron);
        rod(
          [col, 2.2, front - 0.17],
          [col + inward * (reach < 1 ? 0.66 : -0.66), railY, front - 0.17],
          0.095,
          copper,
        );
        paintRing(col, 0.25, front - 0.17, 0.18, brass);
      }
      for (const side of [-1, 1])
        rod(
          [x + inward * 0.4, railY, front + side * 0.18],
          [x + inward * 3.2, railY, front + side * 0.18],
          0.09,
          brass,
        );
      const cart = x + inward * (0.71 + g.slide * 0.021);
      // Wheel spokes roll with the carriage. The spring compresses at the stop.
      for (const side of [-1,1]) {
        const angle=-inward*g.slide*.021/.126;
        const hub=cart+.24*side;
        rod([hub-.115*Math.cos(angle),railY+.06-.115*Math.sin(angle),front+.27],
            [hub+.115*Math.cos(angle),railY+.06+.115*Math.sin(angle),front+.27],.035,iron);
      }
      for(let j=0;j<7;j++){
        const u=(j+.5)/7;
        put("brassPole",j%2?copper:iron,cart+(x+inward*3.3-cart)*u,
          railY+.48+.22*u,front,.138,.043,.138,0,0,Math.PI/2);
      }
      for (let j = 0; j < 4; j++)
        put(
          "box",
          j % 2 ? iron : copper,
          cart,
          railY + 0.14 + j * 0.15,
          front,
          0.74,
          0.14,
          0.61,
        );
      for (const side of [-1, 1])
        put(
          "ring",
          brass,
          cart + 0.24 * side,
          railY + 0.06,
          front + 0.26,
          0.126,
          0.126,
          0.126,
        );
      rod(
        [cart, railY + 0.48, front],
        [x + inward * 3.3, railY + 0.7, front],
        0.064,
        iron,
      );
    }
    const spray =
      g.steam > 0 ||
      (!hot && g.flow > 0 && g.stage === "pump") ||
      (hot && g.heat > 5);
    if (spray)
      for (let k = 0; k < (low ? 8 : 22); k++) {
        const f = (t * 1.35 + k * 0.618) % 1;
        const steam = g.steam > 0;
        const xx = x + inward * (0.55 + 0.35 * Math.sin(13 * k + t));
        const y = steam || hot ? cy + 1.45 * f : cy + 1.24 - 1.8 * f;
        bead(
          xx,
          y,
          front + 0.43 + 0.23 * Math.cos(k * 8 + t),
          (steam ? 0.19 : 0.092) * (1 - f) + 0.026,
          steam ? foam : color,
        );
      }
    if (!hot) {
      const pane = x + inward * 1.23;
      put("glass", 0x80d7ff, pane, cy + 0.31, front + 0.25, 0.95, 1.21, 0.06);
      const depth = Math.max(0.01, Math.min(1, g.flow / 100) * 1.1);
      put(
        "glass",
        0x1475bc,
        pane,
        cy - 0.26 + depth / 2,
        front + 0.3,
        0.86,
        depth,
        0.036,
      );
      if (g.flow > 0) {
        rod(
          [pane - 0.43, cy - 0.26 + depth, front + 0.33],
          [pane + 0.43, cy - 0.26 + depth, front + 0.33],
          0.034,
          foam,
        );
        for (let j = 0; j < 9; j++) {
          const f = (t * 0.7 + j * 0.382) % 1;
          bead(
            pane + 0.34 * Math.sin(j * 1.67 + t * 0.35),
            cy - 0.26 + depth * f,
            front + 0.342,
            0.046 * Math.sin(f * 3.14159),
            foam,
          );
        }
      }
      for (const offset of [-1, 1]) {
        rod(
          [pane + offset * 0.48, cy - 0.3, front + 0.25],
          [pane + offset * 0.48, cy + 0.92, front + 0.25],
          0.046,
          brass,
        );
        bar(pane, cy + 0.31 + offset * 0.6, front + 0.25, 1, 0.085, brass);
      }
    }
    if (g.stage === "pump" && !hot) {
      for (const dir of [-1, 1]) {
        const tip = [x + inward * 1.52, cy + 0.05, front + 0.36];
        rod(
          [x + inward * 1.23, cy + 0.23 + dir * 0.21, front + 0.36],
          tip,
          0.037,
          foam,
        );
      }

      // Condensation runs along the glass toward the working channel.
      for (let j = 0; j < 5; j++) {
        const f = (t * 0.62 + j * 0.2) % 1;
        bead(
          x + inward * (0.82 + f * 0.72),
          cy + 0.62 - f * 0.6,
          front + 0.31,
          0.082,
          foam,
        );
      }
    }
  }
}
