// Each row gives the centre of a pair of sockets, the height and the support.
export const stops = [
  [0, 14, 0, "pier"],
  [2, 9, 3, "forge"],
  [-2, -2, 3.66, "lever"],
  [0, -11, 3.66, "catch"],
  [0, -18, 6.66, "island"],
];
export function course(s, fire = 0) {
  s.solids.length = 0;
  function slab(id, x, z, w, d, y, h = 0.42) {
    s.solids.push({ id, x, z, w, d, y, h, slope: 0 });
  }
  for (const [x, z, y, id] of stops)
    slab(
      id,
      x,
      z,
      id === "island" ? 15 : 10,
      id === "lever" ? 4 : id === "island" ? 9 : 6,
      y,
    );
  slab("tower", 4, -20, 4, 4, 16.66, 10);
  s.duet = {
    fire,
    stage: 0,
    charge: 0,
    count: 0,
    clock: 0,
    miss: 0,
    rope: false,
    ready: [false, false],
    checkpoint: [0, 0],
    swap: 0,
  };
  return s;
}
export function pad(stage, seat) {
  const [x, z, y, id] = stops[stage];
  return { x: x + (seat ? 1 : -1), z, y, floor: id };
}
export function restore(s, p) {
  if (!s.duet) return;
  if (s.duet.launched && p.seat !== s.duet.fire) s.duet.launched = false;
  Object.assign(p, pad(s.duet.checkpoint[p.seat], p.seat), { flight: null });
}
function launch(p, to, frames) {
  const dest = pad(to, p.seat),
    t = frames / 60;
  p.flight = { frames, to };
  p.vx = (dest.x - p.x) / t;
  p.vz = (dest.z - p.z) / t;
  p.vy = (dest.y - p.y) / t + (11 * (frames + 1)) / 60;
  p.floor = null;
  p.buffer = p.grace = 0;
}
export function fly(p) {
  const f = p.flight;
  p.x += p.vx / 60;
  p.z += p.vz / 60;
  p.vy -= 22 / 60;
  p.y += p.vy / 60;
  if (!--f.frames)
    Object.assign(p, pad(f.to, p.seat), {
      flight: null,
      vx: 0,
      vy: 0,
      vz: 0,
      land: 9,
    });
}
export function link(s, input) {
  const d = s.duet,
    F = d.fire,
    W = 1 - F,
    P = s.players;
  const fire = input[F] || {},
    water = input[W] || {};
  const at = (i, n) => {
    const p = P[i],
      a = pad(n, i);
    return p.floor === a.floor && Math.hypot(p.x - a.x, p.z - a.z) < 0.94;
  };
  const advance = () => {
    d.stage++;
    d.lifted = false;
    d.charge = d.clock = d.count = d.miss = 0;
    d.checkpoint.fill(d.stage);
  };
  if (d.stage === 4) return;
  if (!P.some((p) => p.flight) && d.stage === 3 && d.count && --d.heat <= 0) {
    d.count = 0;
    d.charge = 0;
    d.miss = 24;
  }
  if (d.miss) d.miss--;
  if (d.swap) d.swap--;
  if (
    !P.some((p) => p.flight) &&
    !d.launched &&
    input.some((v) => v?.swap) &&
    !d.swap
  ) {
    d.fire = W;
    d.clock = d.charge = 0;
    d.swap = 30;
    return;
  }
  const n = d.stage;
  d.ready = P.map((_, i) => at(i, n));
  if (P.some((p) => p.flight)) return;
  if (n === 0 || n === 3) {
    if (d.lifted && P.every((p) => p.floor === stops[n + 1][3])) {
      advance();
      return;
    }
    if (!d.ready.every(Boolean)) {
      d.charge = d.clock = 0;
      return;
    }
    if (n === 3 && !d.count) {
      temper(s, fire, water, true);
      return;
    }
    d.charge = water.use ? Math.min(45, d.charge + 1) : 0;
    if (d.charge >= 24 && fire.press) {
      d.lifted = true;
      P.forEach((p) => launch(p, n + 1, 60));
      d.charge = 0;
    }
  } else if (n === 1) {
    if (d.count === 3) {
      if (P.every((p) => p.floor === "lever")) advance();
    } else if (d.ready.every(Boolean)) temper(s, fire, water, false);
    else d.clock = 0;
  } else {
    if (d.rope) {
      if (P.every((p) => p.floor === "catch")) advance();
      return;
    }
    if (d.launched && P[W].floor === "catch") {
      if (at(W, 3) && water.press) {
        d.launched = false;
        d.rope = true;
        s.solids.push({
          id: "rope",
          x: -1,
          z: -6,
          w: 5,
          d: 4,
          y: 3.66,
          h: 0.32,
          slope: 0,
        });
      }
      return;
    }
    d.charge =
      d.ready.every(Boolean) && fire.use ? Math.min(60, d.charge + 1) : 0;
    if (d.charge >= 30 && water.press) {
      d.launched = true;
      launch(P[W], 3, 78);
      d.charge = 0;
    }
  }
}
function temper(s, fire, water, final) {
  const d = s.duet;
  if (!fire.use) {
    d.clock = 0;
    return;
  }
  d.clock++;
  const start = final ? 36 : 24 + 6 * d.count;
  if (water.press || d.clock > start + 42) {
    if (d.clock >= start && d.clock <= start + 42) {
      d.count++;
      if (final) d.heat = 300;
      if (!final)
        s.solids.push({
          id: "cast" + d.count,
          x: 2 - (d.count - 1) * 1.4,
          z: 7 - d.count * 2,
          w: 5,
          d: 2,
          y: 3 + 0.22 * d.count,
          h: 0.35,
          slope: 0,
        });
      d.miss = 0;
    } else d.miss = 25;
    d.clock = 0;
  }
}
