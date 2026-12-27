// Boss rules run only on fixed ticks. Replicated state contains plain data, never timers or references.
(function (root) {
  const attacks = {
    root: { radius: 1.12, height: 1.58, wind: 88, active: 23 },
    palm: { radius: 2.35, height: 0.96, wind: 82, active: 18 },
    stone: { radius: 1.34, height: 1.46, wind: 94, active: 20 },
    wave: { radius: 0.48, height: 0.72, wind: 82, active: 132 },
  };
  const sat = (n) => Math.max(0, Math.min(1, n));
  function create(phase = 0) {
    return {
      hp: 3 - phase,
      max: 3,
      phase,
      age: 0,
      x: 0,
      y: 3,
      need: phase % 2,
      style: 0,
      stun: 0,
      armor: phase ? 0 : 3,
      turn: 0,
      round: 0,
      action: null,
      last: null,
      mode: "guard",
      time: 0,
      delay: phase ? 72 : 112,
      attack: 0,
      warn: 0,
      root: 0,
      wave: 0,
      hit: 0,
      relay: 0,
      blessed: 0,
      bond: 0,
      tx: 0,
      ty: 0,
      target: 0,
      serial: 0,
      chord: [0, 0],
      carried: 0,
      flight: 0,
    };
  }
  function enter(b, mode, duration) {
    b.mode = mode;
    b.time = 0;
    b.delay = duration;
    b.attack = +(mode === "strike");
    b.warn = +(mode === "wind");
    b.wave = 0;
  }
  function resolve(s, event, latch) {
    const b = s.b;
    b.phase++;
    b.hp--;
    b.changed = s.t;
    b.stun = 42;
    b.age = 0;
    b.need = b.phase % 2;
    b.armor = b.root = b.shelter = b.channel = 0;
    b.action = b.last = null;
    b.hit = b.notice = 0;
    if (b.flank) b.flank = [];
    b.round = 0;
    s.shots.length = 0;
    s.gust = null;
    enter(b, b.hp ? "shift" : "peace", 82);
    event(s, 0, 3, b.hp ? "phase" : "restore");
    if (!b.hp) {
      b.dead = true;
      b.fall = s.t;
      latch(true);
    }
  }
  // Lock once, before wind-up. New targets cannot drag a live hitbox.
  function intent(s) {
    const b = s.b;
    let target = b.turn;
    if (s.p[target].down) target = 1 - target;
    const p = s.p[target];
    let action;
    if (!b.phase && b.armor && b.last !== "root") action = "root";
    else if (!b.phase && b.armor && b.last === "root") action = "wave";
    else if (
      b.phase === 1 &&
      b.last !== "wave" &&
      (!b.round || s.p.some((v) => v.y < 1))
    )
      action = "wave";
    else if (b.phase === 2 && b.last !== "wave" && s.pressure > 0.12)
      action = "wave";
    else if (Math.abs(p.x) < 3 && p.y < 0.8 && b.last !== "palm")
      action = "palm";
    else action = b.last === "stone" ? "wave" : "stone";
    if (action !== "wave") b.turn = 1 - target;
    b.target = target;
    b.action = b.last = action;
    b.round++;
    b.serial++;
    b.hit = 0;
    b.tx = action === "wave" || action === "palm" ? 0 : p.x;
    b.ty =
      action === "stone" && p.y >= 1.9 && b.phase === 1
        ? Math.abs(p.x) <= 3
          ? 4
          : Math.abs(Math.abs(p.x) - 6) <= 1.6
            ? 2
            : 0
        : 0;
  }
  function heart(s, q, event) {
    const b = s.b;
    if (
      !b ||
      b.phase !== 2 ||
      b.carried !== 3 ||
      b.mode === "weak" ||
      (q.i !== 0 && q.i !== 1) ||
      Math.hypot(q.x, q.y - 3) > 1.04
    )
      return false;
    if (b.chord[q.i]) return true;
    event(s, 0, 3, q.i ? "splash" : "spark");
    b.chord[q.i] = [300, 240, 200][s.mode];
    return true;
  }
  function zones(b, book = attacks) {
    if (!b.action || (!b.warn && !b.attack)) return [];
    const { radius, height } = book[b.action];
    if (b.action !== "wave")
      return [{ x: b.tx, y: b.ty, r: radius, h: height }];
    // Both views and the hit test sample the same two fronts.
    return [-1, 1].map((d) => {
      const u = b.wave / 12;
      let x = b.wave,
        y = 0;
      switch (b.world) {
        case 1:
          y = b.channel ? 0 : 1.8 * Math.abs(Math.sin(u * Math.PI * 2));
          break;
        case 2:
          x = 12 - x;
          break;
        case 3:
          x = Math.min(x, 10 - 5 * u);
          break;
        case 4:
          y = 6 * (1 - u);
          break;
        case 5:
          x = 12 * Math.sin(u * Math.PI);
          break;
        default:
          // The broken bank shelters behind the last root.
          if (d * b.shelter > 0) x = Math.min(x, Math.abs(b.shelter) - 1.55);
          if (b.channel) y = 2;
      }
      return { x: d * x, y, r: radius, h: height };
    });
  }
  function breakSeal(s, event) {
    const b = s.b;
    if (b.action === "root") {
      b.root = 390;
      b.rx = b.tx;
      b.ry = 0;
      const bit = b.tx < 0 ? 1 : 2;
      if (Math.abs(b.tx) >= 7.5 && b.armor & bit) {
        b.armor &= ~bit;
        b.stun = 26;
        event(s, b.tx, 1, "seal");
      }
    }
  }
  function pattern(
    s,
    event,
    hurt,
    { select = intent, book = attacks, onStrike = breakSeal } = {},
  ) {
    const b = s.b;
    if (b.stun) b.stun--;
    if (b.notice) b.notice--;
    if (b.root && !--b.root) event(s, b.rx, b.ry, "land");
    if (++b.time >= b.delay) {
      if (b.warn) {
        enter(b, "strike", book[b.action].active);
        event(s, b.tx, b.ty, "slam");
        onStrike(s, event);
      } else if (b.attack) enter(b, "recover", 82 - s.mode * 10);
      else {
        select(s);
        b.channel = b.relay;
        b.shelter = b.root && Math.abs(b.rx) >= 7.5 ? b.rx : 0;
        // Let struggling pairs learn the tell without changing live hitboxes,
        // time windows on moving machinery or the number of hits required.
        const grace = Math.min(3, b.retries || 0) * [8, 4, 0][s.mode];
        enter(b, "wind", book[b.action].wind - s.mode * 9 + grace);
        event(s, b.tx, b.ty, "warning");
      }
    }
    if (!b.attack) return;
    if (b.action === "wave") b.wave = 0.1 + (11.9 * b.time) / b.delay;
    for (const z of zones(b, book))
      s.p.forEach((p, i) => {
        if (b.hit & (1 << i) || p.down || p.inv) return;
        if (
          Math.abs(p.x - z.x) <= z.r &&
          p.y >= z.y - 0.15 &&
          p.y < z.y + z.h
        ) {
          b.hit |= 1 << i;
          hurt(s, p);
        }
      });
  }
  function reset(s, event) {
    const old = s.b;
    s.b = create(old.phase);
    s.b.checkpoint = old.phase;
    s.b.retries = (old.retries || 0) + 1;
    s.b.serial = old.serial;
    s.b.changed = s.t;
    enter(s.b, "shift", 90);
    s.deaths += 2;
    s.shots = [];
    s.events = [];
    s.gust = null;
    s.vent = s.pressure = s.balance = 0;
    s.motion.fill(0);
    s.crack.fill(0);
    s.crack[3] = 2;
    s.n.forEach((n, j) =>
      Object.assign(n, {
        value: 0,
        done: j < 2 && old.phase > 0,
        at: 0,
        bits: 0,
        angle: 0,
      }),
    );
    s.p.forEach((p, i) =>
      Object.assign(p, {
        x: i ? 1.6 : -1.6,
        y: 0,
        on: 0,
        face: i ? 1 : -1,
        inv: 108,
        down: 0,
        keys: 0,
        grip: false,
        v: 0,
        vy: 0,
        cast: 0,
        hold: 0,
        cd: 0,
        hang: 0,
        haul: 0,
        buffer: 0,
        climb: 0,
        land: 0,
        grace: 6,
        release: 0,
      }),
    );
    event(s, 0, 1, "retry");
  }
  function note(b, i) {
    const u = (b.flight % 320) / 320;
    return {
      x: (i ? 1 : -1) * (6.2 + 2.9 * Math.cos(u * 2 * Math.PI)),
      y: 1.78 + 0.74 * Math.sin(u * 4 * Math.PI),
    };
  }
  function forest(s, { burst, drive, hurt, boiler, latch }) {
    const b = s.b;
    if (b.dead) return;
    if (s.p.every((p) => p.down)) {
      reset(s, burst);
      return;
    }
    b.age++;
    const both = s.p.every((p) => !p.down);
    drive(1, +(b.phase === 1));
    drive(2, +(b.phase === 1));
    s.crack[3] = b.phase === 1 && b.relay ? 0 : 2;
    if (b.phase === 0) {
      if (both && !b.armor && s.n[0].done && s.n[1].done)
        return resolve(s, burst, latch);
    } else if (b.phase === 1) {
      if (!b.relay) {
        const paired = s.p.every(
          (p, i) => p.on === i + 1 && !p.down && s.n[i + 2].done,
        );
        s.balance = sat(s.balance + (paired ? 0.011 : -0.0018));
        if (s.balance === 1) {
          b.relay = 1;
          b.last = null;
          b.round = 0;
          enter(b, "guard", 12);
          s.crack[3] = 0;
          burst(s, 0, 4, "seal");
        }
      } else {
        // Both must leave the branch and carry their note to the opposite half of the bridge.
        const crossed =
          both &&
          s.p.every(
            (p, i) => p.on === 3 && Math.abs(p.x - (i ? -1.55 : 1.55)) < 1.1,
          );
        b.bond = sat(b.bond + (crossed ? 0.022 : -0.009));
        if (b.bond === 1) {
          b.bond = 0;
          return resolve(s, burst, latch);
        }
      }
    } else {
      if (!s.n[6].done) boiler(6);
      if (s.n[6].done) {
        if (b.carried !== 3) {
          s.gust = null;
          b.flight++;
          s.p.forEach((p, i) => {
            const n = note(b, i);
            if (
              !p.down &&
              p.grip &&
              !(b.carried & (1 << i)) &&
              Math.hypot(p.x - n.x, p.y + 1 - n.y) < 1.04
            ) {
              b.carried |= 1 << i;
              burst(s, n.x, n.y, "seal");
            }
          });
          if (b.carried !== 3) {
            pattern(s, burst, hurt);
            return;
          }
        }
        if (b.mode !== "weak" && !b.chord.every(Boolean)) {
          if (b.chord.includes(1)) b.notice = 90;
          b.chord = b.chord.map((x) => Math.max(0, x - 1));
          pattern(s, burst, hurt);
          return;
        }
        if (b.mode !== "weak") {
          b.action = null;
          enter(b, "weak", 0);
          b.root = 0;
          burst(s, 0, 3, "seal");
        }
        s.gust = { x: 0, y: 1, life: 110 };
        b.blessed = 0;
        s.p.forEach((p, i) => {
          if (!p.down && p.grip && Math.abs(p.x) < 1.45 && p.y > 2.8)
            b.blessed |= 1 << i;
        });
        b.bond = sat(b.bond + (b.blessed === 3 ? 0.022 : -0.004));
        if (b.bond === 1) resolve(s, burst, latch);
        return;
      }
    }
    pattern(s, burst, hurt);
  }
  function goal(s) {
    const b = s.b;
    if (b.dead) return "Kemerin altında buluşun";
    if (!b.phase)
      return b.armor
        ? b.armor === 3
          ? "İki kıyıya kök çektirin"
          : b.armor === 1
            ? "Sol kıyıya kök çek"
            : "Sağ kıyıya kök çek"
        : "Sol bağı yak • Sağ tohumu sula";
    if (b.phase === 1)
      return b.relay
        ? "Köprüde Su sola, Ateş sağa"
        : "Sol dal Ateş • Sağ dal Su";
    if (b.carried === 3 && b.mode !== "weak")
      return b.notice && !b.chord.some(Boolean)
        ? "Süre doldu • Kalbe yeniden vurun"
        : b.chord[0]
          ? "Kalbe su at"
          : b.chord[1]
            ? "Kalbe ateş at"
            : "İkiniz de kalbe atış yapın";
    if (s.n[6].done && b.carried !== 3)
      return b.carried === 1
        ? "Su • Sağ notayı tut"
        : b.carried === 2
          ? "Ateş • Sol notayı tut"
          : "Hareketli notaları tutun";
    return s.n[6].done ? "Buharda birlikte Tut" : "Solda ısı • Sağda su";
  }
  function hint(s) {
    const b = s.b;
    if (b.warn)
      return {
        wave: b.relay
          ? "Dal dalgası • Köprüye çık"
          : "Dalga • Kökün arkasına geç ya da zıpla",
        palm: "Avuç • Ortadan uzaklaşın",
        stone: "Taş • İşaretli zeminden kaçın",
        root: "Kök • Hedef kilitlendi, halkadan çık",
      }[b.action];
    if (b.mode === "shift")
      return b.retries && b.checkpoint === b.phase
        ? "İkiniz de düştünüz • Evre yenilendi"
        : goal(s);
    if (b.phase === 0 && b.armor)
      return "Kıyıdaki altın halkada hedef ol, sonra kaç";
    if (b.phase === 1)
      return b.relay
        ? "Ortaya zıplayın ve yer değiştirin"
        : "Dallar yükselince iki plakada kalın";
    if (b.phase === 2 && b.carried === 3 && b.mode !== "weak")
      return "Ortadaki kalbe çapraz ateş ve su atın";
    if (b.phase === 2 && s.n[6].done && b.carried !== 3)
      return "Ateş sola, Su sağa • Zıpla ve Tut";
    if (b.phase === 2)
      return s.n[6].done
        ? "Akımın içinde ikiniz de Tut tuşuna basın"
        : s.vent
          ? "Kazan kuru • Önce su verin"
          : "Kazanı birlikte doldurun";
    return goal(s);
  }
  // Independent puzzle reducers for future arenas. Inputs are contacts verified by the host.
  const trials = {
    forge: (v, e) => {
      if (e.strike && v.hot) v.stamp = 1;
      if (e.fire) v.hot = 1;
      if (e.water && v.stamp) v.cast = 1;
      if (e.water) v.hot = v.stamp = 0;
      return !!v.cast;
    },
    frost: (v, e) => {
      v.notes ??= [];
      if (e.record !== undefined && v.notes.length < 3) v.notes.push(e.record);
      if (e.thaw && e.echo !== undefined && v.notes.length === 3) {
        v.cursor = v.cursor || 0;
        v.cursor = e.echo === v.notes[2 - v.cursor] ? v.cursor + 1 : 0;
      }
      return v.cursor === 3;
    },
    sand: (v, e) => {
      v.left = (v.left || 0) + (e.glass || 0);
      v.right = (v.right || 0) + (e.tide || 0);
      return v.left > 0 && v.left === v.right && !!e.eclipse;
    },
    sky: (v, e) => {
      if (e.beacon >= 0 && e.beacon < 6 && e.flare && e.mist)
        v.lit = (v.lit || 0) | (1 << e.beacon);
      return v.lit === 63;
    },
    heart: (v, e) => {
      v.prints ??= [];
      if (
        e.seal &&
        e.release &&
        Number.isInteger(e.voice) &&
        e.voice >= 0 &&
        e.voice < 6 &&
        !v.prints.includes(e.voice)
      )
        v.prints.push(e.voice);
      return v.prints.length === 6 && !!e.answer;
    },
  };
  const api = {
    create,
    enter,
    resolve,
    pattern,
    zones,
    forest,
    goal,
    hint,
    note,
    heart,
    trials,
    attacks,
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.TempleGuardians = api;
})(globalThis);
