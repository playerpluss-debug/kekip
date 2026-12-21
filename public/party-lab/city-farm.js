// One clock model for the authoritative simulation and its read-only display.
(function (root) {
  const minute = 60000,
    capacity = 18,
    reach = 1.85;
  const rows = [
    // id, label, first crop (minutes), moisture window, yield, harvest limit, colour, starter seeds
    ['lettuce', 'Marul', 2, 10, 1, 1, '#8ec848', 6],
    ['wheat', 'Buğday', 5, 12, 3, 1, '#edb13c', 5],
    ['carrot', 'Havuç', 9, 15, 2, 1, '#ff822e', 4],
    ['onion', 'Soğan', 15, 18, 2, 1, '#c96cad', 3],
    ['potato', 'Patates', 22, 25, 3, 1, '#d8a25c', 3],
    ['cucumber', 'Salatalık', 32, 36, 2, 3, '#60a949', 3],
    ['tomato', 'Domates', 45, 50, 3, 3, '#ee4936', 3],
    ['strawberry', 'Çilek', 60, 65, 3, 3, '#ee3558', 3],
    ['corn', 'Mısır', 80, 45, 2, 1, '#ffd54b', 2],
    ['sunflower', 'Ayçiçeği', 110, 60, 2, 1, '#ffac1d', 2],
    ['watermelon', 'Karpuz', 150, 80, 2, 1, '#478849', 2],
    ['pumpkin', 'Balkabağı', 210, 110, 2, 1, '#f58b28', 2],
  ];
  const crops = Object.fromEntries(
    rows.map(([id, name, min, wet, yieldCount, limit, color, start], index) => [
      id,
      {
        id,
        name,
        duration: min * minute,
        wet: wet * minute,
        yieldCount,
        limit,
        color,
        start,
        index,
        seed: 'seed_' + id,
        key: 'crop_' + id,
      },
    ]),
  );
  const tools = { farm_hoe: 'Çapa', farm_can: 'Sulama kabı' };
  const rights = { till: 'Çapa', sow: 'Ekim', water: 'Sulama', harvest: 'Hasat' };
  function status(cell, now) {
    const crop = crops[cell?.crop];
    if (!crop) return null;
    const age = Math.min(crop.duration, cell.age + Math.max(0, Math.min(now, cell.until) - cell.updated));
    const progress = age / crop.duration,
      ready = progress >= 1;
    return {
      age,
      progress,
      ready,
      wet: cell.until > now && !ready,
      remaining: crop.duration - age,
      stage: ready ? 4 : progress >= 0.68 ? 3 : progress >= 0.34 ? 2 : progress >= 0.07 ? 1 : 0,
    };
  }
  const besidePond = (land, p) => land.pond(p.x, p.y) <= 1.55 && land.free(p.x, p.y);
  const api = { crops, tools, rights, status, capacity, reach, besidePond };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FarmCatalog = api;
})(globalThis);
