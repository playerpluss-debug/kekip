import { activeGallery, galleryHint } from "./gallery.mjs";
import { working, shore, sluiceHint } from "./sluice.mjs";
import { at, station, bells } from "./winch.mjs";
import { wishHint } from "./wish.mjs";
import { alignment, relayTick, relayHint } from "./relay.mjs";
import { canBrace, onPlate } from "./launch.mjs";
// All timers are simulation frames. Only input edges can open a valve or turn a lens.
export function dockState() {
  return {
    haul: 0,
    boarding: 0,
    pennant: false,
    buffer: 0,
    spent: false,
    cooling: false,
    stable: 0,
    pressure: 0,
    pins: 0,
    bridge: 0,
    heat: false,
    vent: 0,
    event: "",
    stamp: 0,
    angles: [0, 1],
    turn: [0, 0],
    lit: false,
    wait: 0,
  };
}
export const stations = [
  [-4.6, 7],
  [4.6, -6],
];
export const controls = [
  [-4, -10],
  [4, -10],
];
export const targets = [3, 2];
export const dwell = 36;
export const band = (d) =>
  d.sluice?.wide
    ? d.pins
      ? [18, 58]
      : [25, 72]
    : d.pins
      ? [25, 48]
      : [32, 60];
export const near = (p, [x, z]) =>
  !!p.floor && Math.hypot(x - p.x, z - p.z) < 1.65;
export function signal(a, event) {
  a.beat++;
  a.dock.event = event;
  a.dock.stamp = a.age;
}
export function remaining(d) {
  // Each left turn moves both rays forward. Right moves the second backward.
  const x = targets[0] - d.angles[0],
    y = targets[1] - d.angles[1];
  return [(3 * (x + y) + 30) % 5, (3 * (x - y) + 30) % 5];
}
export function dockTick(a, P, K) {
  const d = a.dock;
  for (const p of P) {
    p.crank = 0;
    if (p.pitch) p.pitch--;
  }
  if (d.lit) return;
  if (a.gate) {
    if (d.relay) {
      relayTick(a, P, K, signal);
      return;
    }
    if (P.some((p) => controls.some((c) => near(p, c)))) d.wait++;

    const was = [...d.angles];
    for (let j = 0; j < 2; j++) {
      if (d.turn[j]) d.turn[j]--;
      const p =
        P.find((p) => near(p, controls[j]) && K[p.seat].press) ||
        P.find((p) => near(p, controls[j]));
      if (!p) continue;
      p.heading = Math.PI;
      if (K[p.seat].press && !d.turn[j]) {
        d.turn[j] = 24;
        d.angles[0] = (d.angles[0] + 1) % 5;
        d.angles[1] = (d.angles[1] + (j ? 4 : 1)) % 5;
        signal(a, "click");
      }
      p.crank = d.turn[j];
    }
    if (was.some((v, i) => v !== d.angles[i])) {
      d.previous = was;
      d.moved = a.age;
    }
    if (
      d.angles.every((v, i) => v === targets[i]) &&
      controls.every((point) => P.some((p) => near(p, point)))
    ) {
      alignment(d, P);
      d.alignedAt = a.age;
      signal(a, "aligned");
    }
    return;
  }
  if (d.pins === 2) {
    if (++d.bridge === 84) {
      a.gate = true;
      d.openedAt = a.age;
      signal(a, "bridge");
      return true;
    }
    return;
  }
  if (d.vent) {
    d.vent--;
    d.heat = false;
    return;
  }
  const f = P[a.fire],
    w = P[1 - a.fire];
  const station = (p) => stations.findIndex((point) => near(p, point));
  const seat = station(f),
    valve = station(w);
  if (seat !== -1) f.heading = Math.PI;
  if (valve !== -1) w.heading = Math.PI;
  d.heat = seat !== -1 && K[f.seat].use === true;
  if (d.heat) f.crank = 12 + 11 * Math.sin(a.age * 0.16);
  const [lo, hi] = band(d);
  if (d.pins === 1) {
    d.heat = false;
    d.cooling = valve !== -1 && !!K[w.seat].use;
    if (d.cooling) w.crank = 12 + 11 * Math.sin(a.age * 0.16);
    d.pressure = Math.min(100, d.pressure + (d.cooling ? -0.49 : 0.26));
    const paired = seat !== -1 && valve !== -1 && seat !== valve;
    const inside = d.pressure >= lo && d.pressure <= hi;
    d.stable = paired && inside ? Math.min(dwell, d.stable + 1) : 0;
    if (d.pressure <= 0) {
      d.pressure = 100;
      d.cooling = false;
      d.vent = 45;
      signal(a, "freeze");
    } else if (seat !== -1 && K[f.seat].press) {
      if (d.stable === dwell) {
        d.pins = 2;
        d.cooling = false;
        d.pressure = 0;
        d.vent = 32;
        signal(a, "pin");
      } else signal(a, !paired ? "absent" : !inside ? "outside" : "settle");
    }
    return;
  }
  if (d.buffer > 0 && d.pressure >= lo + 2 && d.pressure <= hi) {
    d.buffer--;
    d.spent = true;
  } else d.pressure = Math.max(0, d.pressure + (d.heat ? 0.53 : -0.31));
  if (d.pressure >= 100) {
    d.pressure = 0;
    d.vent = 66;
    d.heat = false;
    signal(a, "over");
  } else if (valve !== -1 && K[w.seat].press && d.pressure > 0) {
    if (seat !== -1 && seat !== valve && d.pressure >= lo && d.pressure <= hi) {
      d.pins++;
      d.buffer = 0;
      d.spent = true;
      signal(a, "pin");
      d.vent = 32;
    } else {
      d.vent = 35;
      signal(
        a,
        d.pressure < lo ? "early" : d.pressure > hi ? "late" : "absent",
      );
    }
    d.heat = false;
    d.pressure = d.pins === 1 ? 100 : 0;
  }
}
export const cleats = [
  [-2.4, -14],
  [2.4, -14],
];
export const boatZ = (d) => -25 + (6 * d.haul) / 72;
export const unveiling = (a) =>
  a.dock.litAt != null && a.age - a.dock.litAt < 82;
export const strokeOf = (d) => Math.min(2, Math.floor(d.haul / 24));
export const strain = (d) => (d.haul === 72 ? 1 : (d.haul % 24) / 24);
export function haul(d, P, K) {
  const ready = P.map((p, i) => p.floor === "far" && near(p, cleats[i]));
  const pulling = ready.map((at, i) => at && !!K[i].use);
  for (const p of P) if (ready[p.seat]) p.heading = Math.PI;
  d.pulling = pulling;
  d.moored = ready.every(Boolean);
  const stage = strokeOf(d);
  const correct =
    stage === 2
      ? pulling.every(Boolean)
      : pulling[stage] && !pulling[1 - stage];
  const side =
    pulling.every(Boolean) && stage < 2
      ? stage === 0
        ? 1
        : -1
      : Number(pulling[1]) - Number(pulling[0]);
  d.tension = d.moored && correct && !d.slack;
  if (d.slack) {
    if (d.moored && !pulling.some(Boolean)) d.slack--;
    else d.slack = 10;
  } else if (d.tension) {
    d.haul = Math.min((stage + 1) * 24, d.haul + 0.5);
    if (d.haul % 24 === 0 && d.haul < 72) d.slack = 10;
  } else d.haul = Math.max(24 * stage, d.haul - 0.25);
  const target = (1 - d.haul / 72) * side * (correct ? 1.4 : 2.6);
  d.sway = (d.sway || 0) * 0.93 + target * 0.07;
  if (d.haul === 72) d.sway = 0;
  return d.haul === 72;
}
export function dockHint(a, p, other, key) {
  if (activeGallery(a.dock)) return galleryHint(a.dock.gallery, p, key);
  const d = a.dock,
    hot = p.seat === a.fire;
  const wish = wishHint(a, p, other, key);
  if (wish) return wish;
  if (d.boarding) return [null, "Yelkenler fora"];
  if (d.lit) {
    if (unveiling(a)) return [null, "Fener yandı · Tekne geliyor"];
    const target = cleats[p.seat],
      stage = strokeOf(d);
    if (!near(p, target)) return [target, "Halatın başına geç"];
    if (!d.moored) return [target, "Eşin halata gelsin"];
    const prefix = stage + 1 + "/3 · ";
    if (d.slack) return [null, "İkiniz de bırakın · Halat gevşesin"];
    const percent = " %" + Math.floor(strain(d) * 100);
    if (stage === 2)
      return [null, prefix + key + " tut · Birlikte çek" + percent];
    if (stage === p.seat) return [null, prefix + key + " tut · Çek" + percent];
    return [
      null,
      prefix +
        (d.pulling[p.seat]
          ? key + " bırak · Tekne kayıyor"
          : "Halatı boşta tut" + percent),
    ];
  }
  if (a.gate) {
    if (p.z > -3)
      return [[0, p.z > 3 && Math.abs(p.x) > 1.6 ? 5 : -4], "Köprüden geç"];
    if (d.relay) return relayHint(d.relay, p, key);
    const j = p.x < 0 ? 0 : 1,
      at = near(p, controls[j]);
    if (remaining(d).every((v) => !v))
      return [
        controls[j],
        at ? "Eşini diğer kolda bekle" : "İki kolun başına geçin",
      ];
    const hint =
      d.wait > 900
        ? remaining(d)[j] + " tur kaldı"
        : d.wait > 420
          ? j
            ? "Turuncu sağa, mavi sola"
            : "İkisi de sağa"
          : j
            ? "Zıt yönler"
            : "Aynı yön";
    return [
      controls[j],
      at
        ? remaining(d)[j] === 0 && d.wait > 900
          ? "Kolu bırak · Eşini bekle"
          : key + " · " + hint
        : "Mercek koluna git",
    ];
  }
  if (d.pins === 2) return [null, "Köprü kuruluyor"];
  if (other.ride?.kind === "throw") {
    const r = other.ride;
    return [
      r.linked ? stations[0] : [0, 5.6],
      r.linked
        ? r.caught
          ? "Yakaladın · Sol çarka geç"
          : r.pulse
            ? "Bağı çektin · Su dengelesin"
            : r.age <= r.len - 8
              ? key + " bırak ve tekrar bas · Bağı çek"
              : "Sol çarka geç"
        : key + " tut · Konumunu koru %" + Math.floor((r.charge * 100) / 36),
    ];
  }
  if (p.ride?.kind === "throw") {
    const r = p.ride;
    return [
      null,
      canBrace(r)
        ? !onPlate(r.x)
          ? r.x < 4
            ? "Sağa yönel"
            : "Sola yönel"
          : r.braced
            ? "İnişe hazır"
            : key + " BAS · İnişi dengele"
        : onPlate(r.x)
          ? "Rotayı koru · İnişe hazırlan"
          : "Sağa yönel · Altın halkayı geç",
    ];
  }
  if (a.carry >= 0)
    return [
      [0, 5.6],
      hot
        ? p.z <= 6.7 && Math.abs(p.x) < 3
          ? key + " tekrar bas · Fırlat"
          : "Altın halkaya taşı"
        : onPlate(d.aim)
          ? "Hedef hazır · İnerken " + key + " bas"
          : "Sağa yönel · İnişi hedefle",
    ];
  if (working(d) && shore(p) !== shore(other))
    return sluiceHint(a, p, key, stations);
  if (p.floor === "far" && other.floor === "far")
    return [[0, -5], key + " · Geri sıçra"];
  if (
    p.floor === "far" ||
    other.floor === "far" ||
    other.ride?.kind === "throw"
  ) {
    const point = stations[p.floor === "far" ? 1 : 0];
    const [lo, hi] = band(d);
    const meter = Math.floor(d.pressure) + " / " + lo + "–" + hi;
    if (d.pins === 1) {
      const ready = d.stable === dwell;
      const action = !near(p, point)
        ? "Çarka git"
        : d.vent
          ? "Buharı bekle"
          : !near(other, stations[p.floor === "far" ? 0 : 1])
            ? "Eşin çarka gelsin"
            : hot
              ? ready
                ? key + " BAS · Sabitle"
                : d.stable
                  ? "Denge %" + Math.floor((100 * d.stable) / dwell)
                  : "Soğumasını bekle"
              : d.pressure > 40
                ? key + " tut · Soğut"
                : d.pressure < 31
                  ? key + " bırak · Isınsın"
                  : key + " bas-bırak · Dengede tut";
      return [point, meter + " · " + action];
    }
    const task = !near(p, point)
      ? "Çarka git"
      : d.spent && d.buffer > 0
        ? hot
          ? "Basınç sabit"
          : key + " BAS · Vanayı aç"
        : d.vent
          ? "Buharı bekle"
          : hot
            ? d.pressure >= hi - 3
              ? key + " bırak"
              : key + " tut · Isıt"
            : d.pressure >= lo && d.pressure <= hi
              ? key + " BAS · Vanayı aç"
              : "Yeşili bekle";
    return [point, meter + " · " + task];
  }
  if (at(p, bells) && d.photo)
    return [null, "Fotoğraf alındı · Çandan uzaklaş"];
  if (at(p, bells) && !d.photo) {
    const e = d.echo;
    const mine = e && (e.index ? 1 - e.leader : e.leader) === p.seat;
    return [
      bells,
      mine
        ? key +
          " · " +
          (e.index
            ? "Ritmi tekrarla " + e.index + "/3"
            : "Çanı çal " + (e.notes.length + 1) + "/3")
        : "Çan · Eşinin ritmini dinle",
    ];
  }
  if (!d.winch?.open) {
    const target = station(hot);
    if (d.offer && d.offer.seat !== p.seat)
      return [[other.x,other.z], key + " · Eşinin selamına karşılık ver"];
    if (d.winch?.jammed) return [target, hot ? "Fren sıkıştı · Isıyı kes" : "Kovayı doldur · Freni soğut"];
    if (at(p, target) && d.winch?.active === 3)
      return [target, key + " tut · " + (d.winch.paired ? "Birlikte kaldırıyorsunuz" : "Zinciri ger")];
    return [
      target,
      at(p, target)
        ? key + " tut · " + (hot ? "Freni ısıt" : "Kovayı doldur")
        : hot
          ? "Vincin sağ frenine git"
          : "Soldaki su oluğuna git",
    ];
  }
  return [
    [other.x, other.z],
    Math.hypot(p.x - other.x, p.z - other.z) < 2.2
      ? key + " tut · " + (hot ? "Omzuna al" : "Omzuna çık")
      : "Eşine yaklaş",
  ];
}
