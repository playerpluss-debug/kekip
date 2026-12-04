(function (root) {
  'use strict';

  function depth(object) {
    return object.x + object.y + (object.w || 0) / 2 + (object.h || 0) / 2;
  }

  function bounds(object) {
    const w = (object.w || 0) / 2;
    const h = (object.h || 0) / 2;
    return { left: object.x - w, right: object.x + w, top: object.y - h, bottom: object.y + h };
  }

  const actorOccluders = new Set(['building', 'tree', 'bench', 'planter', 'bin', 'gazebo']);

  function actorFlankOrder(actor, object, box) {
    if (actor.id !== '@actor' || !actorOccluders.has(object.kind)) return 0;
    // Use the nearest edge along the camera ray instead of the far front corner.
    const lateral = Math.max(box.left - box.bottom, Math.min(box.right - box.top, actor.x - actor.y));
    const front = Math.min(2 * box.right - lateral, 2 * box.bottom + lateral);
    const difference = actor.x + actor.y - front;
    return Math.abs(difference) <= 1e-6 ? 0 : Math.sign(difference);
  }

  function relative(a, b) {
    const first = bounds(a);
    const second = bounds(b);
    const epsilon = 1e-6;
    const before = first.right <= second.left + epsilon || first.bottom <= second.top + epsilon;
    const after = second.right <= first.left + epsilon || second.bottom <= first.top + epsilon;
    if (before && after) return actorFlankOrder(a, b, second) || -actorFlankOrder(b, a, first) || 0;
    if (!before && !after) return 0;
    return before ? -1 : 1;
  }

  function orderScene(items) {
    const list = items.slice().sort((a, b) =>
      depth(a) - depth(b) || String(a.id || '').localeCompare(String(b.id || '')));
    const count = list.length;
    const edges = Array.from({ length: count }, () => []);
    const incoming = new Uint16Array(count);
    const used = new Uint8Array(count);
    const ordered = [];

    // Only footprints with overlapping horizontal projections can obscure one another.
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const a = list[i];
        const b = list[j];
        const reach = ((a.w || 0) + (a.h || 0) + (b.w || 0) + (b.h || 0)) / 2 + 2;
        if (Math.abs((a.x - a.y) - (b.x - b.y)) > reach) continue;
        const relation = relative(a, b);
        if (!relation) continue;
        const from = relation < 0 ? i : j;
        const to = relation < 0 ? j : i;
        edges[from].push(to);
        incoming[to]++;
      }
    }

    for (let k = 0; k < count; k++) {
      let index = list.findIndex((_, i) => !used[i] && !incoming[i]);
      if (index < 0) index = list.findIndex((_, i) => !used[i]);
      used[index] = 1;
      ordered.push(list[index]);
      for (const neighbor of edges[index]) {
        if (incoming[neighbor]) incoming[neighbor]--;
      }
    }
    return ordered;
  }

  function createSceneOrderCache() {
    let sceneKey = '';
    let sceneOrder = [];

    function clear() {
      sceneKey = '';
      sceneOrder = [];
    }

    function order(items) {
      const actor = items.find(object => object.id === '@actor');
      const staticItems = items.filter(object => object !== actor);
      const layout = staticItems.map(object =>
        `${object.id},${object.kind || ''},${object.x},${object.y},${object.w || 0},${object.h || 0}`).join('|');
      const actorKey = actor ? staticItems.map(object => {
        const reach = ((object.w || 0) + (object.h || 0)) / 2 + 2;
        const distance = Math.abs((actor.x - actor.y) - (object.x - object.y));
        const relation = distance > reach ? 0 : relative(actor, object);
        const rank = depth(actor) - depth(object) || actor.id.localeCompare(object.id);
        return (rank < 0 ? 'a' : 'b') + (relation + 1);
      }).join('') : 'seat';
      const key = layout + '@' + actorKey;
      if (key !== sceneKey) {
        sceneKey = key;
        const indices = new Map(staticItems.map((object, index) => [object, index]));
        sceneOrder = orderScene(items).map(object => object === actor ? -1 : indices.get(object));
      }
      return sceneOrder.map(index => index === -1 ? actor : staticItems[index]);
    }

    return { order, clear };
  }

  const api = { depth, relative, orderScene, createSceneOrderCache };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitySceneOrder = api;
})(globalThis);
