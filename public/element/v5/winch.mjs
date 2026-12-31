export const station = (hot) => [hot ? 3 : -3, 10];
export function at(p, [x, z]) {
  return p.floor === "jetty" && !p.ride && Math.hypot(p.x - x, p.z - z) < 1.25;
}
export const bells = [4.9, 15];
export function winchTick(a, P, K, signal) {
  const d = a.dock;
  if (a.gate || a.carry >= 0) {
    delete d.echo;
    return;
  }
  const w = (d.winch ??= {
    heat: 0,
    water: 0,
    turn: 0,
    active: 0,
    open: false,
  });
  w.active = 0;
  w.flow = false;
  const visitors = P.map((p) => at(p, bells));
  if (!visitors.some(Boolean) || d.photo) delete d.echo;
  else if (!d.photo && !P.some((p) => p.ride)) {
    const e = (d.echo ??= {
      leader: visitors.indexOf(true),
      round: 0,
      notes: [],
      index: 0,
      start: 0,
    });
    const player = e.index ? 1 - e.leader : e.leader;
    if (visitors[player] && K[player].press) {
      d.bellAt = a.age;
      P[player].heading = Math.atan2(4.95 - P[player].x, 14.5 - P[player].z);
      d.bellSeat = player;
      if (!e.index) {
        if (!e.notes.length) e.start = a.age;
        const gap = a.age - e.start;
        if (gap > 150) {
          e.notes = [];
          e.start = a.age;
        }
        e.notes.push(a.age - e.start);
        if (e.notes.length === 3) e.index = 1;
        signal(a, "chime");
      } else {
        if (e.index === 1) e.start = a.age;
        if (Math.abs(a.age - e.start - e.notes[e.index - 1]) > 12) {
          e.index = 1;
          signal(a, "echoRetry");
        } else if (++e.index === 4) {
          e.leader = 1 - e.leader;
          e.index = 0;
          e.notes = [];
          if (++e.round === 2) {
            d.photo = true;
            signal(a, "portrait");
          } else signal(a, "echoSwap");
        } else signal(a, "chime");
      }
    }
  }
  // Optional two-person greeting on the safe end of the jetty.
  // Preserve all movement, lever and bell inputs.
  const close = !w.open && !visitors.some(Boolean) &&
    P.every(p => p.floor === "jetty" && !p.ride && p.z > 12) &&
    Math.hypot(P[0].x-P[1].x,P[0].z-P[1].z) < 2.5;
  if (!close) delete d.offer;
  else if (!d.greeting || a.age - d.greeting.at > 100) {
    if (d.offer && a.age - d.offer.at > 72) delete d.offer;
    for (const p of P) {
      if (!K[p.seat].press) continue;
      if (!d.offer) d.offer = {seat:p.seat,at:a.age};
      else if (p.seat !== d.offer.seat) {
        d.greeting = {at:a.age, x:(P[0].x+P[1].x)/2, z:(P[0].z+P[1].z)/2};
        delete d.offer;
        break;
      }
    }
  }
  if (w.open || P.some((p) => p.ride)) return;
  for (const p of P) {
    if (K[p.seat].use && at(p, station(p.seat === a.fire))) {
      w.active |= 1 << p.seat;
      if (p.seat !== a.fire) w.flow = true;
      p.heading = Math.PI;
      // Ease into the handhold while stationary. Movement always releases the player.
      if (!K[p.seat].x && !K[p.seat].z && !p.dash) {
        const [x, z] = station(p.seat === a.fire);
        p.x += (x - p.x) * 0.15;
        p.z += (z - p.z) * 0.15;
        p.vx = p.vz = 0;
      }
    }
  }
  for (const [name, i] of [
    ["heat", a.fire],
    ["water", 1 - a.fire],
  ])
    w[name] = Math.max(
      0,
      Math.min(48, w[name] + (w.active & (1 << i) ? 1 : -1)),
    );
  // A dry brake seizes. The bucket must cool it before the next pull.
  if (w.heat === 48 && w.water < 12 && !w.jammed) {
    w.jammed = true;
    signal(a, "seize");
  }
  if (w.jammed) {
    if (w.flow) w.heat = Math.max(0, w.heat - 4);
    if (w.water >= 12 && w.heat <= 16) {
      w.jammed = false;
      signal(a, "cooled");
    }
  }
  if (!w.jammed && w.heat >= 36 && w.water >= 36) w.turn++;
  else w.turn = Math.max(0, w.turn - 1);
  // A matched lift charges an emergency bypass for the next machine.
  if (w.turn && w.active === 3 && Math.abs(w.heat - w.water) <= 5)
    w.paired = Math.min(w.turn, (w.paired || 0) + 1);
  else w.paired = 0;
  if (w.turn === 30) {
    w.bypass = w.paired >= 24;
    w.open = true;
    w.flow = false;
    w.active = 0;
    signal(a, "netLift");
  }
}
