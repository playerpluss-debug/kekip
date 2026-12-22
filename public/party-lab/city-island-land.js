// One tile shares the City projection. Scene IDs are opaque PostgreSQL UUIDs.
(function (root) {
  const hub = { x: 12, y: 17 },
    gate = { x: 20, y: 24 },
    arrival = { x: 21, y: 24 },
    back = { x: 13, y: 16.5 };
  const isScene = (id) =>
    typeof id === 'string' && /^island:[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}(?::cabin)?$/.test(id);
  function near(p, q) {
    return Math.hypot(p.x - q.x, p.y - q.y) <= 2.05;
  }
  function coast(x, y) {
    const u = (x - 20) / 19.6,
      v = (y - 20) / 17.4,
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
    [8, 21],
  ])
    trees.push({ x, y, r: 0.34 });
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
  ])
    rocks.push({ x, y, r });
  const lamps = [
    [18.8, 39.8],
    [21.2, 39.8],
    [14.9, 22.8],
    [23.5, 25.3],
    [18, 30],
    [23, 19],
  ].map(([x, y]) => ({ x, y, r: 0.12 }));
  const weeds = [
    [11, 21],
    [10, 27],
    [24, 10],
    [30, 23],
  ].map(([x, y]) => ({ x, y, r: 0.28 }));
  const resources = Object.entries({ tree: trees, rock: rocks, weed: weeds }).flatMap(([kind, items]) =>
    items.map((o) => ({ ...o, id: kind + '-' + o.x + '-' + o.y, kind, solid: kind !== 'weed' })),
  );
  const board = { x: 18.5, y: 20.4, r: 0.27 };
  const obstacles = [...trees, ...rocks, ...lamps, board];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) obstacles.push({ x: 20 + side * 1.21, y: 32 + i * 1.95, r: 0.12 });
    obstacles.push({ x: 20 + side * 0.52, y: 24 - side * 0.52, r: 0.13 });
  }
  const cabin = (id) => isScene(id) && id.endsWith(':cabin');
  const entry = { x: 15, y: 20.65 },
    exit = { x: 20, y: 22.65 };
  const furniture = [
    { x: 17.65, y: 18, w: 1.55, h: 2.55 },
    { x: 21.9, y: 17.4, w: 2, h: 1 },
    { x: 17.1, y: 21.8, w: 0.8, h: 0.8 },
  ];
  const insideFree = (x, y) =>
    !(y > 22.45 && Math.abs(Math.abs(x - 20) - 1.25) < 0.32) &&
    Math.abs(x - 20) <= 3.22 &&
    Math.abs(y - 20) <= 2.72 &&
    !furniture.some((o) => Math.abs(x - o.x) < o.w / 2 + 0.22 && Math.abs(y - o.y) < o.h / 2 + 0.22);
  const doors = [[exit, 1.22, 'exit', 'Kulübeden çık']];
  const outside = [
    [{x:18,y:22.3},1.55,'market04','Ada dükkânı'],
    [gate, 2.05, 'back', 'Şehre dön'],
    [entry, 1.34, 'enter', 'Kulübeye gir'],
    [board, 1.4, 'board', 'Ada yönetimi'],
  ];
  function target(p, inside = false) {
    const options = inside ? doors : outside;
    let best = null,
      dist = Infinity;
    for (const [at, r, id, label] of options) {
      const delta = Math.hypot(p.x - at.x, p.y - at.y);
      if (delta <= r && delta < dist) {
        best = { action: 'islands', id, label, ...at };
        dist = delta;
      }
    }
    return best;
  }
  const pathX = (y) => 15 + Math.min(5, ((y - 20.7) * 14) / 11) + 0.48 * Math.sin(((y - 20.7) * 6) / 11);
  function elevation(x, y) {
    return Math.min(0, (coast(x, y) - 0.8) * 0.46, (pond(x, y) - 1.2) * 2);
  }
  function floor(x, y) {
    if (dock(x, y)) return 0.09;
    if (Math.abs(x - 15) < 0.87 && y >= 20 && y < 20.58) return y < 20.13 ? 0.25 : y < 20.35 ? 0.185 : 0.12;
    return elevation(x, y);
  }
  function field(x, y) {
    return (
      !(y >= 31.5 && Math.abs(x - 20) < 2.1) &&
      coast(x, y) > 2.65 &&
      pond(x, y) > 1.52 &&
      !(Math.abs(x - 15) < 3.4 && Math.abs(y - 18) < 2.95) &&
      !(y >= 20 && y <= 32.5 && Math.abs(x - pathX(y)) < 2.05) &&
      Math.hypot(x - gate.x, y - gate.y) > 2.25 &&
      !obstacles.some(
        (o) =>
          Math.hypot(Math.max(0, Math.abs(x - o.x) - 0.5), Math.max(0, Math.abs(y - o.y) - 0.5)) < o.r + 0.23,
      ) &&
      !weeds.some((o) => Math.hypot(x - o.x, y - o.y) < 1)
    );
  }
  function free(x, y) {
    if (!Number.isFinite(x + y)) return false;
    if (obstacles.some((o) => Math.hypot(x - o.x, y - o.y) < o.r + 0.23)) return false;
    if (Math.abs(x-18)<1.04 && Math.abs(y-22.3)<0.58) return false;
    if (dock(x, y)) return true;
    return (
      coast(x, y) > 0.42 && pond(x, y) > 1.12 && !(Math.abs(x - hut.x) < 2.64 && Math.abs(y - hut.y) < 2.04)
    );
  }
  function cell(x, y) {
    return {
      x,
      y,
      open: free(x, y),
      height: floor(x, y),
      tillable: Number.isInteger(x) && Number.isInteger(y) && field(x, y) && free(x, y),
      expansion: !dock(x, y) && coast(x, y) <= 0,
    };
  }
  function world(city, inside = false) {
    const free = inside ? insideFree : api.free;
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
      nearby: (p) => target(p, inside),
      districtName: () => 'Özel Ada',
      visible: () => [],
      surface: (x, y) =>
        inside || dock(x, y)
          ? 'wood'
          : coast(x, y) < 0 || pond(x, y) < 1
            ? 'pond-water'
            : coast(x, y) < 2
              ? 'pond-shore'
              : 'grass',
    };
  }
  const api = {
    board,
    lamps,
    weeds,
    resources,
    obstacles,
    cabin,
    entry,
    exit,
    target,
    insideFree,
    furniture,
    elevation,
    floor,
    pathX,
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
