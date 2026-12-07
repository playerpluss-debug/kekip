(function (root) {
  'use strict';

  // 20.0.16.2: painted fishing-shop footprint is independent of sprite dimensions.
  function layerFootprint(object) {
    if (object.id === 'fishing-shop' && object.collision) {
      const b=object.collision;
      return {x:object.x+b.dx,y:object.y+b.dy,w:b.w,h:b.h};
    }
    return object;
  }

  function depth(object) {
    object=layerFootprint(object);
    return object.x + object.y + (object.w || 0) / 2 + (object.h || 0) / 2;
  }

  function bounds(object) {
    object=layerFootprint(object);
    const w = (object.w || 0) / 2;
    const h = (object.h || 0) / 2;
    return { left: object.x - w, right: object.x + w, top: object.y - h, bottom: object.y + h };
  }

  const actorOccluders = new Set(['building', 'tree', 'bench', 'planter', 'bin', 'gazebo', 'market', 'gardenFenceRail', 'gardenFencePost', 'gardenStatue', 'fountain', 'waterfall', 'natureSpring', 'clock', 'sign', 'lamp', 'cafeTable', 'cafeRailVisual', 'cafeLanternVisual', 'cafePotVisual', 'cafeMenuVisual', 'pierPostVisual', 'pierRopeVisual', 'pondShoreVisual', 'arch', 'bike', 'rack', 'mail']);

  function actorFlankOrder(actor, object, box) {
    if ((actor.id !== '@actor' && actor.kind !== 'remoteActor') || !actorOccluders.has(object.kind)) return 0;
    // Use the nearest edge along the camera ray instead of the far front corner.
    const lateral = Math.max(box.left - box.bottom, Math.min(box.right - box.top, actor.x - actor.y));
    const front = Math.min(2 * box.right - lateral, 2 * box.bottom + lateral);
    const difference = actor.x + actor.y - front;
    return Math.abs(difference) <= 1e-6 ? 0 : Math.sign(difference);
  }

  function relativeBounds(a, b, first, second) {
    const epsilon = 1e-6;
    // For the shop, compare the actor against the actual visible front edge,
    // even when nominal art and collision rectangles overlap diagonally.
    if (b.id === 'fishing-shop' && (a.id === '@actor' || a.kind === 'remoteActor')) return actorFlankOrder(a,b,second);
    if (a.id === 'fishing-shop' && (b.id === '@actor' || b.kind === 'remoteActor')) return -actorFlankOrder(b,a,first);
    const before = first.right <= second.left + epsilon || first.bottom <= second.top + epsilon;
    const after = second.right <= first.left + epsilon || second.bottom <= first.top + epsilon;
    if (before && after) return actorFlankOrder(a, b, second) || -actorFlankOrder(b, a, first) || 0;
    if (!before && !after) return 0;
    return before ? -1 : 1;
  }

  function relative(a, b) {
    return relativeBounds(a, b, bounds(a), bounds(b));
  }

  function orderScene(items) {
    const list = items.slice().sort((a, b) =>
      depth(a) - depth(b) || String(a.id || '').localeCompare(String(b.id || '')));
    const count = list.length;
    const footprints = list.map(bounds);
    const laterals = list.map(object => {const b=layerFootprint(object);return b.x-b.y;});
    const radii = list.map(object => {const b=layerFootprint(object);return ((b.w || 0) + (b.h || 0))/2;});
    // Sweep horizontally overlapping footprints only; retain original edge ordering.
    const sweep = list.map((_, i) => i).sort((a,b) => (laterals[a]-radii[a])-(laterals[b]-radii[b]) || a-b);
    const candidates = Array.from({length: count}, () => []);
    for(let k=0;k<count;k++) {
      const i=sweep[k], right=laterals[i]+radii[i]+2;
      for(let l=k+1;l<count;l++) {
        const j=sweep[l];
        if(laterals[j]-radii[j]>right)break;
        if(Math.abs(laterals[i]-laterals[j])<=radii[i]+radii[j]+2)candidates[Math.min(i,j)].push(Math.max(i,j));
      }
    }
    const edges = Array.from({ length: count }, () => []);
    const incoming = new Uint16Array(count);
    const used = new Uint8Array(count);
    const ordered = [];

    // Only footprints with overlapping horizontal projections can obscure one another.
    for (let i = 0; i < count; i++) {
      const a = list[i];
      for (const j of candidates[i].sort((a,b)=>a-b)) {
        const b = list[j];
        const relation = relativeBounds(a, b, footprints[i], footprints[j]);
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
      let actorKey = 'seat';
      if (actor) {
        const footprint = bounds(actor), lateral = actor.x - actor.y, actorDepth = depth(actor);
        actorKey = staticItems.map(object => {
          const b=layerFootprint(object);
          const reach = ((b.w || 0) + (b.h || 0)) / 2 + 2;
          const distance = Math.abs(lateral - (b.x - b.y));
          const relation = distance > reach ? 0 : relativeBounds(actor, object, footprint, bounds(object));
          const rank = actorDepth - depth(object) || actor.id.localeCompare(object.id);
          return (rank < 0 ? 'a' : 'b') + (relation + 1);
        }).join('');
      }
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
