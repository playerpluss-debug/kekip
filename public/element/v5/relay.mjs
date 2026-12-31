// The player on each physical side keeps that side even if elements change.
export const symbols = ["Elmas", "Üçgen", "Yıldız"];
const pairs = [
  [0, 2],
  [2, 0],
  [1, 1],
];
export function tile(side, k) {
  return [(side ? 1 : -1) * (5.9 - 2.1 * k), k === 1 ? -12 : -13.8];
}
export const crossing = (r) => r.round === 2 && r.clock > 0;
export const source = (r, i) => tile(i, pairs[r.round][i]);
export function destination(r, i) {
  if (crossing(r)) return tile(i, 2);
  return tile(i, pairs[r.round][i]);
}
export function sender(r, i) {
  return r.round === 2 || r.round === i;
}
export function receiver(r, i) {
  return r.round === 2 || r.round !== i;
}
export function alignment(d, P) {
  d.relay = {
    round: 0,
    clock: 0,
    cool: 28,
    wait: 0,
    armed: [0, 0],
    caught: [false, false],
    misses: 0,
  };
  d.relay.left = P.find((p) => p.x < 0).seat;
}
export function sideOf(r, p) {
  return p.seat === r.left ? 0 : 1;
}
export function goal(r, p) {
  return destination(r, sideOf(r, p));
}
export function onTile(r, p) {
  const [x, z] = goal(r, p);
  return p.floor === "far" && Math.hypot(x - p.x, z - p.z) < 0.93;
}
export const windowStart = (r) =>
  r.round === 2 ? (r.misses >= 2 ? 52 : 78) : r.misses >= 2 ? 21 : 41;
export const duration = (r) =>
  r.round === 2 ? (r.misses >= 2 ? 198 : 156) : 88;
export const reserve = 90;
export function anchor(r) {
  return r.round === 2 && r.caught[0] !== r.caught[1]
    ? r.caught[0]
      ? 0
      : 1
    : -1;
}
function clear(r) {
  r.pending = [0, 0];
  r.extra = 0;
  r.linked = false;
  r.firstAt = null;
  r.grabAt = [];
  r.clock = 0;
  r.armed = [0, 0];
  r.caught = [false, false];
}
export function relayTick(a, P, K, signal) {
  const d = a.dock,
    r = d.relay;
  if (r.cool) {
    r.cool--;
    return;
  }
  r.wait++;
  for (const p of P)
    if (onTile(r, p)) p.heading = sideOf(r, p) ? -Math.PI / 2 : Math.PI / 2;
  if (!r.clock) {
    for (const p of P) {
      const side = sideOf(r, p);
      if (!sender(r, side)) continue;
      if (!onTile(r, p)) r.armed[side] = 0;
      else if (K[p.seat].press || K[p.seat].use) r.armed[side] = 90;
      else if (r.armed[side]) r.armed[side]--;
    }
    if (
      P.every(
        (p) =>
          onTile(r, p) && (!sender(r, sideOf(r, p)) || r.armed[sideOf(r, p)]),
      )
    ) {
      r.clock = 1;
      signal(a, "send");
    }
    return;
  }
  // A short early press is buffered only on the receiving tile. Leaving
  // the tile cancels it, and holding the send key never catches a beam.
  r.clock++;
  r.pending ??= [0, 0];
  for (const p of P) {
    const side = sideOf(r, p);
    if (!onTile(r, p)) r.pending[side] = 0;
    else if (K[p.seat].press && receiver(r, side) &&
             r.clock >= windowStart(r) - 5 && r.clock < windowStart(r))
      r.pending[side] = windowStart(r);
    if (
      receiver(r, side) &&
      r.clock >= windowStart(r) &&
      onTile(r, p) &&
      (K[p.seat].press || r.pending[side] === r.clock)
    ) {
      if (!r.caught[side]) {
        r.firstAt ??= a.age;
        (r.grabAt ??= [])[side] = a.age;
      }
      r.caught[side] = true;
    }
  }
  // Keep the last catch frame open only while the first catcher holds their star.
  if (r.round === 2 && r.caught.every(Boolean) && a.age - r.firstAt <= 12)
    r.together = true;
  const j = anchor(r);
  const keeper = j < 0 ? null : P.find((p) => sideOf(r, p) === j);
  r.linked = !!keeper && onTile(r, keeper) && !!K[keeper.seat].use;
  if (r.clock >= duration(r) && r.linked && (r.extra || 0) < reserve) {
    r.extra = (r.extra || 0) + 1;
    r.clock = duration(r) - 1;
    return;
  }
  if (r.clock < duration(r)) return;
  const success = P.every(
    (p) =>
      !receiver(r, sideOf(r, p)) || (onTile(r, p) && r.caught[sideOf(r, p)]),
  );
  if (success && r.round === 2) {
    d.duet = r.extra ? "save" : r.together ? "sync" : "pair";
  }
  if (r.round === 2) r.closedAt = a.age;
  clear(r);
  r.together = false;
  r.cool = 32;
  if (!success) {
    r.misses++;
    signal(a, "retry");
    return;
  }
  if (++r.round === 3) {
    d.lit = true;
    d.litAt = a.age;
    signal(a, "light");
  } else {
    r.misses = 0;
    r.wait = 0;
    signal(a, "catch");
  }
}
export function relayHint(r, p, key) {
  const side = sideOf(r, p),
    target = goal(r, p),
    name = crossing(r) ? "Yıldız" : symbols[pairs[r.round][side]];
  const step = r.round + 1 + "/3 · ";
  if (crossing(r) && !onTile(r, p))
    return [
      target,
      step + (side ? "Sola" : "Sağa") + " ve ileri · Yıldıza koş",
    ];
  if (!onTile(r, p))
    return [
      target,
      step +
        (r.wait > 300 ? (side ? "Sağdaki " : "Soldaki ") : "") +
        name +
        " taşına geç",
    ];
  if (r.cool) return [null, step + "Hazırlan"];
  if (!r.clock) {
    if (!sender(r, side)) return [null, step + "Işığı bekle"];
    if (r.armed[side]) return [null, step + "Hazırsın · Eşini bekle"];
    return [
      null,
      step +
        key +
        (r.round === 2 ? " tut · Sonra yıldıza koş" : " tut · Işığı gönder"),
    ];
  }
  if (!receiver(r, side)) return [null, step + "Işık eşine gidiyor"];
  if (anchor(r) === side)
    return [
      null,
      step +
        key +
        (r.linked
          ? " basılı kalsın · Bağı koru"
          : " tut · Eşine süre kazandır"),
    ];
  if (r.extra) return [null, step + key + " BAS · Şimdi yakala"];
  if (r.caught[side]) return [null, step + "Yakaladın · Yerinde kal"];
  return [
    null,
    step +
      (r.clock >= windowStart(r)
        ? key + " BAS · Yakala"
        : "Tuşu bırak · Beyazı bekle"),
  ];
}
