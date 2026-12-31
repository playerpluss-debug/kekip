// All phase timers, including the two independent rope edges, belong to the
// authoritative skiff snapshot. Only visual spray uses the render clock.
export function keeper(fire, x) {
  return {
    phase: "hook",
    fire,
    side: x > 0 ? -1 : 1,
    time: 0,
    miss: 0,
    heat: 0,
    turn: 0,
    pulls: 0,
    taps: [0, 0],
    ready: [false, false],
  };
}
export const deadline = (k) =>
  (k.phase === "hook" ? 174 : 128) + (k.miss >= 2 ? 70 : 0) + (k.phase === "wave" && k.grace ? 55 : 0);
export const safeLane = (b, k) => b.x * k.side >= 3.4;
const clamp = (v, l, h) => Math.min(h, Math.max(l, v));
export function begin(b, phase) {
  const k = b.prism.keeper;
  delete k.grace;
  Object.assign(k, { phase, time: 0 });
  b.braced = [false, false];
  b.v = 0;
}
export function command(b, i, key, jump) {
  const k = b.prism?.keeper;
  if (!k) return;
  const helm = i === 1;
  switch (k.phase) {
    case "hook":
      return helm
        ? safeLane(b, k)
          ? "Dümeni ortala"
          : k.side < 0
            ? "← Sola kaç"
            : "Sağa kaç →"
        : key + " tut · Hızlan";
    case "recoil":
      return k.miss >= 2 ? "Daha uzun kaçış süresi" : "Kancadan tekrar kaç";
    case "brake":
      return i === k.fire
        ? k.heat < 39
          ? key + " tut · Isıt"
          : k.heat > 64
            ? key + " bırak · Soğut"
            : "Isıyı koru · " + key + " bas-bırak"
        : k.turn < 42
          ? "← Sola çevir"
          : "Sağa çevir →";
    case "vent":
      return "Fren kızdı · Soğuyor";
    case "steam":
      return k.balanced >= 65 ? "Dengeli fren · Buhar hazır" : "Makara serbest!";
    case "wave":
      if (k.grace && !b.braced[i]) return jump + " · Buhar süre kazandırdı!";
      return b.braced[i] ? "Tutundun · Eşine bak" : jump + " · Tutun";
    case "wash":
      return "Dalga geri çekiliyor";
    case "pull":
      if (k.taps[1 - i] && k.ready[i]) return key + " şimdi · Halatı yakala";
      return k.taps[i]
        ? "Eşini bekle"
        : !k.ready[i]
          ? key + " bırak"
          : key + " bas · Birlikte çek";
  }
}
export function meter(b, i) {
  const k = b.prism.keeper;
  switch (k.phase) {
    case "hook":
      return [
        "Kanca",
        i === 1
          ? safeLane(b, k)
            ? "Güvenli hat"
            : "Gölgeden çık"
          : b.sail >= 0.78
            ? "Hız yeterli"
            : "Yelkeni aç",
        k.time / deadline(k),
        null,
        true,
      ];
    case "brake":
      return [
        i === k.fire ? "Ateş · Fren" : "Su · Çark",
        "Isı %" +
          Math.round(k.heat) +
          " · Çark %" +
          Math.floor((k.turn / 84) * 100),
        i === k.fire ? k.heat / 100 : k.turn / 84,
        i === k.fire ? [0.32, 0.76] : null,
        k.heat > 76,
      ];
    case "wave":
      return [
        "Büyük dalga",
        b.braced[1 - i] ? "Eşin hazır" : "İkiniz de tutunun",
        k.time / deadline(k),
        null,
        !b.braced[i],
      ];
    case "pull":
      return [
        "Çekiş " + (k.pulls + 1) + "/2",
        k.taps[1 - i] ? "Şimdi çek" : k.taps[i] ? "Eşini bekle" : "Birlikte",
        Math.max(...k.taps) / (k.slips >= 2 ? 72 : 54),
        null,
        !!k.taps[1 - i],
      ];
    case "align":
    case "free":
      return;
    default:
      return [
        "Şamandıra Ustası",
        k.phase === "steam" ? "Buhar" : "Tekrar",
        k.time / 48,
      ];
  }
}
export function rescue(a, b, K) {
  const r = b.prism,
    k = r.keeper;
  k.time++;
  function retry(phase) {
    k.miss++;
    a.falls++;
    a.flash = 10;
    begin(b, phase);
  }
  function unlock(phase) {
    r.step++;
    a.beat++;
    k.miss = 0;
    begin(b, phase);
  }
  switch (k.phase) {
    case "hook": {
      b.wheel += ((K[1].x || 0) - b.wheel) * 0.14;
      b.sail = clamp(b.sail + (K[0].use ? 0.028 : -0.038), 0, 1);
      b.v = b.v * 0.86 + b.wheel * 0.014;
      b.x = clamp(b.x + b.v, -6, 6);
      if (k.time >= deadline(k)) {
        if (safeLane(b, k) && b.sail >= 0.78) unlock("brake");
        else retry("recoil");
      }
      break;
    }
    case "recoil":
      b.x *= 0.91;
      b.sail *= 0.93;
      b.wheel *= 0.9;
      if (k.time >= 48) begin(b, "hook");
      break;
    case "brake": {
      // Automatic eddy. Swapping elements on the pier also swaps these jobs.
      b.x += (1.4 * Math.sin(k.time * 0.034) - b.x) * 0.06;
      b.wheel += ((K[1 - k.fire].x || 0) - b.wheel) * 0.2;
      b.sail *= 0.94;
      k.heat = clamp(k.heat + (K[k.fire].use ? 1 : -0.55), 0, 100);
      if (k.heat >= 100) {
        k.balanced = 0;
        k.turn = k.turn >= 42 ? 42 : 0;
        retry("vent");
        break;
      }
      if (k.heat >= 32 && k.heat <= 76) {
        const reverse = k.turn >= 42;
        if ((reverse ? 1 : -1) * b.wheel > 0.48) {
          k.turn++;
          if (k.heat >= 41 && k.heat <= 67) k.balanced = (k.balanced || 0) + 1;
        }
      }
      if (k.turn >= 84) {
        if (k.balanced >= 65) b.reserve = true;
        unlock("steam");
      }
      break;
    }
    case "vent":
      k.heat = Math.max(0, k.heat - 2);
      if (k.time >= 48) begin(b, "brake");
      break;
    case "steam":
    case "wash":
      b.x *= 0.92;
      b.wheel *= 0.9;
      if (k.time >= 48) begin(b, "wave");
      break;
    case "wave":
      for (let i = 0; i < 2; i++) if (K[i].jump) b.braced[i] = true;
      if (k.time >= deadline(k)) {
        // The boiler buys time, never a free pass for the missing player.
        if (b.reserve && !k.grace && b.braced.filter(Boolean).length === 1) {
          b.reserve = false;
          k.grace = true;
          return;
        }
        b.surge = 48;
        b.surf = b.braced.every(Boolean);
        if (b.surf) {
          k.miss = 0;
          a.beat++;
          // The freed arm knocks the beam towards the escape lane. Neither
          // seat can finish the last crystal without the other.
          r.x = k.side * 3.25;
          b.wheel = 0;
          begin(b, "align");
        } else retry("wash");
      }
      break;
    case "pull":
      for (let i = 0; i < 2; i++) {
        if (k.taps[i] && !--k.taps[i]) k.slips = (k.slips || 0) + 1;
        if (!k.taps[i] && k.time > 26 && !K[i].use && !K[i].press)
          k.ready[i] = true;
        if (!k.taps[i] && k.ready[i] && K[i].press) {
          k.taps[i] = k.slips >= 2 ? 72 : 54;
          k.ready[i] = false;
        }
      }
      if (k.taps.every(Boolean)) {
        if (Math.abs(k.taps[0]-k.taps[1]) <= 8) k.inTime = (k.inTime || 0) + 1;
        k.taps = [0, 0];
        k.ready = [false, false];
        k.pulls++;
        k.time = 0;
        a.beat++;
        if (k.pulls === 2) {
          r.step = 3;
          begin(b, "free");
        }
      }
      break;
  }
}

// The paired input clears both tap windows immediately. Keep the pull visible
// on slower renderers and on clients that receive only every third tick.
export function pullWeight(k, i) {
  if (!k || !["pull", "free"].includes(k.phase)) return 0;
  if (k.taps[i]) return Math.min(1, ((k.slips >= 2 ? 72 : 54) - k.taps[i]) / 8);
  return k.pulls && k.time < 26 ? Math.sin((Math.PI * k.time) / 26) : 0;
}
