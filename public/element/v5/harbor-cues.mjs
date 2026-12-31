import { band, dwell, strokeOf } from "./dock.mjs";
import { windowStart } from "./relay.mjs";
import { waveAhead, aim } from "./passage.mjs";
import { fillTime } from "./wish.mjs";
// Detect edges, not individual tick numbers: network snapshots can skip frames.
export function transitions() {
  let last;
  return (a) => {
    if (a.chapter !== 12) {
      last = null;
      return [];
    }
    const d = a.dock,
      b = a.skiff,
      r = d.relay,
      [lo, hi] = band(d);
    const target = b?.prism && aim(b);
    const now = {
      age: a.age,
      unitedHands: d.greeting?.at,
      shipBell: d.bellAt,
      pawl: !!d.winch?.open,
      relief: !!d.winch?.jammed,
      lens: r?.round,
      impact: b?.prism?.keeper?.phase === "recoil",
      spray: !!b?.surf && !!b?.surge,
      horn: !!b?.prism?.keeper,
      gear: b?.prism?.keeper?.phase==="brake" && b.prism.keeper.turn>=42,
      vent: b?.prism?.keeper?.phase==="vent",
      release: b?.prism?.keeper?.phase==="free",
      rope: d.gallery?.phase==="tension",
      sail: !!b && !b.prism && b.sail>.86,
      swim: d.splash?.at,
      cast: d.castAt,
      grip: d.grabAt,
      save: d.rescueAt,
      heat: !d.vent && !d.pins && d.pressure >= lo && d.pressure <= hi,
      cool: d.pins >= 1 && d.stable === dwell,
      tether: !!r?.extra,
      united: r?.round === 2 && r.caught?.every(Boolean),
      grab: r && r.round < 3 && r.clock >= windowStart(r),
      wish: d.wish?.fill === fillTime && !d.wish.lit,
      haul: d.lit ? strokeOf(d) : 0,
      wave: !!b && waveAhead(b),
      lantern: b?.litGates,
      shield: !!b?.guard,
      crash: !!b?.stun || b?.prism?.keeper?.phase === "recoil",
      steam: b?.prism?.keeper?.phase === "steam",
      tug: b?.prism?.keeper?.pulls,
      lock: target?.horizontal && target.vertical,
      open: b?.prism?.step === 3,
    };
    const old = last;
    last = now;
    if (!old || now.age <= old.age || now.age - old.age > 42) return [];
    return Object.keys(now).filter(
      (k) => k !== "age" && now[k] && now[k] !== old[k],
    );
  };
}
