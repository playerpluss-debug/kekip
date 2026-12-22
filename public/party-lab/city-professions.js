// Shared progression definitions. Only the server commits changes.
(function (root) {
  const thresholds = [0];
  for (let n = 1; n < 100; n++) thresholds.push(thresholds[n - 1] + Math.floor(14 + 4 * n + (n * n) / 9));
  const tiers = [
    ['Başlangıç', 1, 0, 18, '1×1', 1, 1, '#c78d5b'],
    ['Bakır', 3, 20, 26, '1×2', 2, 1, '#e98453'],
    ['Demir', 9, 55, 36, '1×3', 3, 1, '#90aac5'],
    ['Çelik', 20, 110, 48, '2×2', 2, 2, '#7ed7e5'],
    ['Altın', 38, 220, 66, '3×3', 3, 3, '#ffd05b'],
    ['Ay Ustası', 65, 420, 90, '3×4', 4, 3, '#ba92ff'],
  ].map(([name, level, cost, capacity, label, length, width, color], index) => ({
    name,
    level,
    cost,
    capacity,
    label,
    length,
    width,
    color,
    index,
  }));
  const grades = ['Normal', 'Kaliteli', 'Üstün', 'Mükemmel'];
  const milestones = [5, 20, 60],
    cropSteps = [3, 12, 36];
  const disciplines = {
    soil: ['Toprak', 'Çapa ve ekim', 'Çapa erişimi +0,1'],
    water: ['Su', 'Sulanan bitki', 'Nem süresi +%5'],
    harvest: ['Hasat', 'Toplanan ürün grubu', 'Kalite şansı +%3'],
    garden: ['Bahçe', 'Farklı ürün', 'Kalite şansı +%2'],
  };
  const gardening = [3, 6, 12];
  const rules = {
    till: 1,
    sow: 2,
    water: 2,
    harvest: 9,
    finish: 5,
    first: 6,
    efficiency: 5,
    qualityBase: 8,
    care: 4,
    spec: 3,
  };
  const catalog = {
    farm: { name: 'Tarım', thresholds, disciplines, tiers, grades, rules, tools: ['farm_can', 'farm_hoe'] },
  };
  function create(key = 'farm') {
    const definition = catalog[key],
      zero = (ids) => Object.fromEntries(ids.map((id) => [id, 0]));
    return {
      xp: 0,
      level: 1,
      skills: zero(Object.keys(definition.disciplines)),
      crops: {},
      tools: zero(definition.tools),
    };
  }
  function addXP(p, xp, key = 'farm') {
    const old = p.xp;
    p.xp = Math.min(catalog[key].thresholds.at(-1), old + xp);
    p.level = level(p.xp, key);
    return p.xp - old;
  }
  function level(xp, key = 'farm') {
    return catalog[key].thresholds.filter((n) => n <= xp).length;
  }
  function steps(id) {
    return id === 'garden' ? gardening : milestones;
  }
  const rank = (p, id) => steps(id).filter((n) => n <= p.skills[id]).length;
  const spec = (p, id) => cropSteps.filter((n) => n <= (p.crops[id] || 0)).length;
  const reach = (p, kind) => 1.85 + (kind === 'till' ? rank(p, 'soil') * 0.1 : 0);
  const cost = (p, n) => n - (p.level >= 15 ? Math.floor(n / rules.efficiency) : 0);
  const moisture = (p) => 1 + rank(p, 'water') * 0.05;
  function rates(p, id, cared) {
    const chance =
      rules.qualityBase +
      Math.floor(p.level / 5) +
      rank(p, 'harvest') * 3 +
      rank(p, 'garden') * 2 +
      spec(p, id) * rules.spec +
      (cared ? rules.care : 0);
    const top = Math.min(5, Math.floor(chance / 12)),
      fine = Math.floor(chance / 4);
    return [100 - chance, chance - fine - top, fine, top];
  }
  function quality(p, id, cared, roll) {
    const weights = rates(p, id, cared);
    for (let i = 0; i < 4; i++) {
      roll -= weights[i];
      if (roll < 0) return i;
    }
    return 0;
  }
  function reward(p, kind, count, crop, final = false) {
    let xp = 0;
    if (kind === 'till' || kind === 'sow') {
      p.skills.soil += count;
      xp = rules[kind] * count;
    }
    if (kind === 'water') {
      p.skills.water += count;
      xp = rules.water * count;
    }
    if (kind === 'harvest') {
      const first = !p.crops[crop.id];
      p.skills.harvest++;
      p.crops[crop.id] = (p.crops[crop.id] || 0) + 1;
      if (first) p.skills.garden++;
      xp =
        rules.harvest +
        Math.floor(2 * Math.sqrt(crop.duration / 60000)) +
        (final ? rules.finish : 0) +
        (first ? rules.first : 0);
    }
    return addXP(p, xp);
  }
  // Direction is derived from the actor to the anchor, never from client-supplied cells.
  function direction(p, x, y) {
    const dx = x - p.x,
      dy = y - p.y;
    return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 2 : 0) : dy < 0 ? 3 : 1;
  }
  function area(p, x, y, mode, kind, job) {
    const { length, width } = tiers[mode],
      dir = direction(p, x, y),
      u = [1, 0, -1, 0][dir],
      v = [0, 1, 0, -1][dir],
      out = [];
    for (let i = 0; i < length; i++)
      for (const j of [0, 1, -1].slice(0, width)) {
        const a = x + i * u - j * v,
          b = y + i * v + j * u;
        out.push({ x: a, y: b, close: Math.hypot(a - p.x, b - p.y) <= reach(job, kind) + Math.hypot(i, j) });
      }
    return out;
  }
  const api = {
    catalog,
    create,
    addXP,
    thresholds,
    tiers,
    grades,
    disciplines,
    level,
    rank,
    steps,
    cropSteps,
    spec,
    reach,
    cost,
    moisture,
    rates,
    quality,
    reward,
    area,
    direction,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CityProfessions = api;
})(globalThis);
