// All inputs are snapshots. Only per-view state belongs to the renderer.
export function gait(p, previous, won) {
  if (won || p.hang || p.haul || p.climb || p.swim || p.down || p.on < 0)
    return "idle";
  const speed = Math.abs(p.v);
  if (speed > (previous === "run" ? 3.65 : 4)) return "run";
  return speed > (previous === "walk" ? 0.28 : 0.4) ? "walk" : "idle";
}

export function airborne(p) {
  if (p.down || p.hang || p.haul || p.climb || p.swim) return null;
  if (p.on >= 0)
    return p.land ? { kind: "land", progress: 1 - Math.min(1, p.land / 10) } : null;
  return {
    kind: p.vy < -7 ? "fall" : "jump",
    progress: Math.min(1, Math.max(0, (9 - p.vy) / 18)),
  };
}

export function castWeight(p) {
  if (p.down || p.hang || p.haul || p.climb || p.swim || p.carry ||
      p.recoil || p.dash || p.hold > 12 || p.freeze) return 0;
  return Math.sin(Math.PI * Math.min(1, (p.cast || 0) / 15));
}

export function division(active, a, b, aspect, arena) {
  return aspect > 1.05 && (!arena || aspect < 1.47) &&
    (Math.abs(a.x - b.x) > (active ? 8 : 10) ||
     Math.abs(a.y - b.y) > (active ? 5 : 7));
}

export function transition(value, target, dt, motion) {
  if (!motion) return Number(target);
  return Math.max(0, Math.min(1, value + (target ? 1 : -1) * dt / 0.32));
}

export function frameFloor(a, b, x, y, aspect) {
  // 39° vertical lens, with room for the HUD, feet and projection tilt.
  const horizontal = Math.max(Math.abs(a.x - x), Math.abs(b.x - x)) + 1.1;
  const vertical = Math.max(y - Math.min(a.y, b.y), Math.max(a.y,b.y) + 2 - y);
  return Math.max(horizontal * 3.2 / aspect, (vertical + 0.6) * 3.35);
}

export function impactWeight(events, tick) {
  const e = events.findLast(e => ["charge","phase","slam"].includes(e.k) &&
    e.t <= tick && tick - e.t < 36);
  return e ? 1 - (tick - e.t) / 36 : 0;
}

export function inputSources() {
  const held = new Map();
  return {
    set(source, seat, mask) {
      if (mask) held.set(source, { seat, mask });
      else held.delete(source);
    },
    mask(seat) {
      let bits = 0;
      for (const v of held.values()) if (v.seat === seat) bits |= v.mask;
      return bits;
    },
    clear() { held.clear(); },
  };
}

export function preference(button, body, key, label, read, write) {
  function apply(on) {
    body.dataset[key] = String(on);
    button.setAttribute("aria-pressed", String(on));
    button.textContent = label + (on ? " • Açık" : " • Kapalı");
  }
  apply(read("temple-" + key) === "true");
  button.onclick = () => {
    apply(body.dataset[key] !== "true");
    write("temple-" + key, body.dataset[key]);
  };
}

export function fracture(crack, mode) {
  return Math.max(0, Math.min(1, -crack / [100, 50, 24][mode]));
}

// A lost capture may arrive after blur and after the next press.
export function ownPointer(owners, element, id, release) {
  if (owners.has(element)) return false;
  element.setPointerCapture(id);
  owners.set(element, id);
  element.onlostpointercapture = event => {
    if (owners.get(element) !== event.pointerId) return;
    owners.delete(element);
    release(event);
  };
  return true;
}
