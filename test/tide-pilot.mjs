import {
  activeGallery,
  escaping,
  marker,
  canRelease,
} from "../public/element/v5/gallery.mjs";
import {
  goal,
  windowStart,
  onTile,
  sideOf,
  sender,
  receiver,
} from "../public/element/v5/relay.mjs";
import {
  strokeOf,
  band,
  dwell,
  stations,
  controls,
  remaining,
} from "../public/element/v5/dock.mjs";
import {
  reef,
  aim,
  channel,
  pad,
  waveAhead,
} from "../public/element/v5/passage.mjs";
export function pilot(s, i) {
  const a = s.tale,
    p = s.players[i],
    k = { x: 0, z: 0, use: true },
    side = i ? 1 : -1;
  function go(x, z) {
    const dx = x - p.x,
      dz = z - p.z;
    k.x = Math.abs(dx) > 0.32 ? Math.sign(dx) : 0;
    k.z = Math.abs(dz) > 0.32 ? Math.sign(dz) : 0;
  }
  if (a.skiff) {
    const { helm, x, low } = channel(a.skiff);
    if (a.skiff.prism) {
      const r = a.skiff.prism.keeper;
      if (r?.phase === "hook") return { z: 0, x: i ? r.side : 0, use: !i };
      if (r?.phase === "brake")
        return i === r.fire
          ? { x: 0, z: 0, use: r.heat < 52 }
          : { z: 0, x: r.turn < 42 ? -1 : 1 };
      if (r?.phase === "wave") return { x: 0, z: 0, jump: !a.skiff.braced[i] };
      if (r?.phase === "pull")
        return { x: 0, z: 0, press: r.ready[i] && !r.taps[i] };
      const target = aim(a.skiff);
      k.x =
        i === helm && target && Math.abs(target.dx) > 0.27
          ? Math.sign(target.dx)
          : 0;
      k.use = !!target && target.dy > 0;
      return k;
    }
    if (i === helm)
      k.x = Math.max(-1, Math.min(1, (x - a.skiff.x - a.skiff.v * 8) * 0.75));
    k.use = !low && !reef(a.skiff);
    k.jump = waveAhead(a.skiff) && a.skiff.d < 21 && !a.skiff.braced[i];
    return k;
  }
  const socket = pad(a, i);
  if (socket) {
    if (a.chapter === 13 && p.z > 8) go(i === a.fire ? -5 : 5, 6);
    else if (a.chapter === 13 && a.lock === 2 && p.z > -5)
      go(i === a.fire ? -6 : 6, -6);
    else go(...socket);
    return k;
  }
  if (a.chapter === 12) {
    const d = a.dock;
    const r = p.ride;
    if (r?.kind === "throw") {
      k.x = r.x < 3.95 ? 1 : 0;
      k.press = r.age >= 59 && !r.braced;
      k.use = k.press;
      return k;
    }
    if (s.players[1 - i].ride?.kind === "throw") {
      const partner = s.players[1 - i].ride;
      k.use = !partner.linked || partner.age >= 52;
      k.press = partner.age >= 52 && !partner.pulse;
      return k;
    }
    if (
      d.sluice &&
      d.sluice.stage !== "done" &&
      s.players.some((v) => v.z < 1)
    ) {
      const g = d.sluice,
        hot = a.fire === i;
      go(...stations[p.z < 1 ? 1 : 0]);
      k.use = false;
      if (g.stage === "prime") {
        k.use = hot ? g.heat < 73 : (k.press = g.heat >= 60);
      } else if (g.stage === "pump") k.use = !hot && g.flow < 51;
      else if (g.stage === "push") {
        k.use = true;
        if (hot) k.x = g.bank ? -1 : 1;
      } else if (g.stage === "catch" && g.released && !hot)
        k.use = k.press = true;
      return k;
    }
    if (activeGallery(d)) {
      const g = d.gallery,
        hot = i === g.fire;
      k.use = false;
      if (escaping(g)) {
        if (hot) {
          k.use = g.phase === "crack";
          k.press =
            (g.phase === "tension" && g.tension === 48) ||
            (g.phase === "swing" && canRelease(p.ride));
        } else if (g.phase === "jump") k.jump = true;
        else if (g.phase === "tension") {
          go(-3.6, -13);
          k.use = true;
        }
      } else {
        go(...marker(g, p));
        if (g.phase === "match")
          k.press = hot ? g.symbol !== g.target : g.symbol === g.target;
        k.use = hot ? ["stairs", "dry"].includes(g.phase) : g.phase === "wash";
      }
      return k;
    }
    if (a.gate) {
      if (p.z > -3) go(0, p.z > 6 ? 5.85 : -4);
      else if (d.lit) {
        go(side * 2.4, -14);
        k.use = !d.slack && (strokeOf(d) === 2 || strokeOf(d) === i);
      } else if (d.relay) {
        const r = d.relay,
          j = sideOf(r, p);
        go(...goal(r, p));
        k.use = onTile(r, p) && !r.clock && sender(r, j);
        k.press =
          onTile(r, p) &&
          r.clock >= windowStart(r) + 10 &&
          receiver(r, j) &&
          !r.caught[j];
        if (k.press) k.use = true;
      } else {
        go(...controls[i]);
        k.use = k.press =
          remaining(d)[i] > 0 &&
          !d.turn[i] &&
          Math.hypot(p.x - controls[i][0], p.z + 10) < 1;
      }
    } else if (
      p.floor === "far" ||
      s.players[1 - i].floor === "far" ||
      p.ride?.kind === "throw"
    ) {
      go(...stations[p.floor === "far" || p.ride ? 1 : 0]);
      if (d.pins === 1) {
        k.use = i === a.fire ? (k.press = d.stable === dwell) : d.pressure > 36;
        return k;
      }
      const [lo, hi] = band(d);
      k.use =
        i === a.fire
          ? d.pressure < hi - 4
          : (k.press = d.pressure >= lo + 3 && d.pressure <= hi);
    } else if (a.carry === -1 && !d.winch?.open) go(i === a.fire ? 3 : -3, 10);
    else if (a.carry === -1) go(side * 0.55, 12);
    else {
      go(0, 5.6);
      if (i !== a.fire) k.x = 0;
      k.press = p.z < 6.6 && i === a.fire;
    }
  }
  if (a.chapter === 13) go(side * 5, -16);
  if (a.chapter === 14) {
    if (p.floor === "launch") go(side * 3, 9);
    else if (!p.ride) {
      const x = p.z > -7.35 ? 4 : p.z > -13.35 ? -4 : 4;
      go(x, Math.abs(p.x - x) > 1 ? p.z : -23);
    }
  }
  if (a.chapter === 15) go(side * 1.1, a.gate ? -14 : a.stone + 1.6);
  if (a.chapter === 16) {
    go(side * 2, -2);
    if (
      a.warning?.type === 2 &&
      p.floor &&
      a.warning.time <= 24 &&
      a.warning.time >= 14
    )
      k.jump = true;
  }
  return k;
}
