// One tile shares the City projection. Scene IDs are opaque PostgreSQL UUIDs.
(function (root) {
  const hub = { x: 12, y: 17 },
    gate = { x: 20, y: 24 },
    arrival = { x: 21, y: 24 },
    back = { x: 13, y: 16.5 };
  const isScene = (id) =>
    typeof id === 'string' && /^island:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id);
  function near(p, q) {
    return Math.hypot(p.x - q.x, p.y - q.y) <= 2.05;
  }
  function coast(x, y) {
    const u = (x - 20) / 18,
      v = (y - 20) / 16,
      a = Math.atan2(v, u);
    return (
      (1 + 0.06 * Math.sin(5 * a) + 0.046 * Math.cos(9 * a) + 0.036 * Math.cos(3 * a) - Math.hypot(u, v)) * 16
    );
  }
  const pond = (x, y) => Math.hypot((x - 28) / 3.6, (y - 16) / 2.5) + 0.05 * Math.sin(3 * x + y);
  const dock = (x, y) => x >= 18.9 && x <= 21.1 && y >= 32 && y <= 40;
  const hut = { x: 15, y: 18, w: 4.8, h: 3.6 };
  const trees = [],
    rocks = [];
  for (const [x, y] of [
    [8, 16],
    [7, 19],
    [6, 23],
    [9, 25],
    [11, 27],
    [11, 30],
    [15, 31],
    [13, 29],
    [24, 31],
    [29, 29],
    [31, 26],
    [33, 25],
    [34, 22],
    [33, 18],
    [30, 12],
    [27, 11],
    [25, 9],
    [21, 7],
    [16, 9],
    [12, 10],
    [10, 13],
    [12, 15],
    [18, 15],
    [23, 17],
    [26, 20],
    [16, 25],
    [28, 26],
    [8, 21],
  ])
    trees.push({ x, y, r: 0.5 });
  for (const [x, y, r] of [
    [9, 14, 1],
    [8, 13, 0.68],
    [10, 14, 0.48],
    [25, 15, 0.6],
    [29, 13, 0.65],
    [32, 16, 0.72],
    [13, 31, 0.78],
    [31, 25, 0.56],
    [27, 8, 1],
    [25, 8, 0.56],
    [6, 20, 0.55],
    [22, 33, 0.54],
    [16, 14, 0.6],
    [23, 13, 0.75],
  ])
    rocks.push({ x, y, r });
  const obstacles = trees.concat(rocks);
  function free(x, y) {
    if (!Number.isFinite(x + y)) return false;
    if (dock(x, y)) return true;
    return (
      coast(x, y) > 0.42 &&
      pond(x, y) > 1.12 &&
      !(Math.abs(x - hut.x) < 2.64 && Math.abs(y - hut.y) < 2.04) &&
      !obstacles.some((o) => Math.hypot(x - o.x, y - o.y) < o.r + 0.21)
    );
  }
  function cell(x, y) {
    return {
      x,
      y,
      open: free(x, y),
      tillable: free(x, y) && coast(x, y) > 2 && !dock(x, y) && !near({ x, y }, gate),
      expansion: coast(x, y) <= 0,
    };
  }
  function world(city) {
    return {
      WIDTH: 41,
      HEIGHT: 41,
      SIZE: 41,
      TILE: 48,
      CHUNK: 16,
      objects: [],
      roads: [],
      zones: [],
      parcels: [],
      districts: [],
      project: city.project,
      inverse: city.inverse,
      chunk: city.chunk,
      free,
      move(p, dx, dy) {
        if (!Number.isFinite(dx + dy)) return p;
        const n = Math.ceil(Math.hypot(dx, dy) / 0.1);
        for (let i = 0; i < n; i++) {
          if (free(p.x + dx / n, p.y)) p.x += dx / n;
          if (free(p.x, p.y + dy / n)) p.y += dy / n;
        }
        return p;
      },
      nearby: (p) => (near(p, gate) ? { action: 'islands', id: 'tide' } : null),
      districtName: () => 'Özel Ada',
      visible: () => [],
      surface: (x, y) =>
        dock(x, y)
          ? 'wood'
          : coast(x, y) < 0 || pond(x, y) < 1
            ? 'pond-water'
            : coast(x, y) < 2
              ? 'pond-shore'
              : 'grass',
    };
  }
  const api = {
    hub,
    gate,
    arrival,
    back,
    isScene,
    near,
    world,
    trees,
    rocks,
    hut,
    coast,
    pond,
    dock,
    free,
    cell,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.IslandLand = api;
})(globalThis);
