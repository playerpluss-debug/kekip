// Fixed ticks. This module runs on the server and in the offline duet.
(function (root) {
  const worlds = [
    "Orman Tapınağı",
    "Volkan Krallığı",
    "Donmuş Saray",
    "Kumların Sırrı",
    "Gökyüzü Tapınağı",
    "Elementlerin Kalbi",
  ];
  const levels = [
    ["İlk Kıvılcım", "torch wheel"],
    ["Köklerin Altında", "plate stream torch"],
    ["İki Kıyı", "river lava wheel"],
    ["Ormanın Nefesi", "steam plate vine"],
    ["Dikenli Taç", "wheel mist thorn"],
    ["Dökümhanenin Kapısı", "lava shock steam"],
    ["Köz Kervanı", "cart forge lava wheel"],
    ["Kara Cam", "obsidian plate shock"],
    ["Baca Hattı", "forge tide steam obsidian"],
    ["Kül Ustası", "cart shock forge"],
    ["Sırça Salon", "melt ice stream"],
    ["Donan Zaman", "ice pendulum melt wheel"],
    ["Ayna Gölü", "prism river ice mirror"],
    ["Çatlak Zirve", "frost melt steam pendulum"],
    ["Kırağı Ejderi", "mirror frost melt"],
    ["Güneş Yazıtı", "mirror plate prism"],
    ["Kayıp Terazi", "cart clock mirror cart"],
    ["Sonsuz Hol", "portal pendulum prism"],
    ["Gölgelerin Saati", "mist clock portal shock mirror"],
    ["Kum Kâhini", "prism clock portal"],
    ["İlk Uçuş", "wind vine steam"],
    ["Yelkenler", "sail wind pendulum plate"],
    ["Saat Kuşu", "pendulum portal sail wheel"],
    ["Fırtına Gözü", "wind mist tide sail steam"],
    ["Yıldırım Kanadı", "sail wind mist"],
    ["İkiz Akıntı", "tide frost lava river obsidian"],
    ["Anıların Yolu", "portal vine cart pendulum prism"],
    ["Gün Tutulması", "clock sail mist shock ice"],
    ["Son Merdiven", "steam frost mirror wind forge tide"],
    ["Birlik", "obsidian prism sail shock steam mist"],
  ].map(([name, seq], i) => ({
    name,
    seq: seq.split(" "),
    world: Math.floor(i / 5),
    boss: i % 5 === 4,
    goal: seq.split(" ").length * 20 + 10,
  }));
  const hints = {
    torch: "Ateş • meşaleyi yak",
    wheel: "Su • çarkı döndür",
    plate: "Biriniz plakada dururken diğeri karşı kolu çeksin",
    stream: "Su • çarkı çalıştır, salı bekle",
    river: "Su • akıntıyı geç ve kolu çek",
    lava: "Ateş • lavı geç ve kolu çek",
    steam: "Birlikte güç kullanın, buharla yükselin",
    vine: "Sallanan köklere atlayın",
    mist: "Birlikte sis oluşturun ve gözcüyü geçin",
    thorn: "Ateş • dikenleri yak, darbeyi zıplayarak aş",
    shock: "İkiniz de güç kullanarak kayayı çatlatın",
    cart: "Taşı güç tuşuyla tutup altın yuvaya it",
    forge: "Ateş • ocağı yak, asansöre bin",
    obsidian: "Birlikte lavı soğutup köprüden geçin",
    tide: "Lav alçalınca taşlara atlayın",
    melt: "Ateş • buz duvarını erit",
    ice: "Su • geçidi dondur, kaymaya dikkat",
    pendulum: "Salıncakları takip edin",
    prism: "Ateş soldaki kolu, Su sağdaki merceği çalıştırsın",
    mirror: "Ateş • aynayı üç kez çevirip ışığı hizala",
    frost: "Su • geçici buz basamakları oluştur",
    clock: "Su • süreli kapıyı aç ve koş",
    portal: "Su üst geçitte, Ateş başlangıçta güç kullansın",
    wind: "Hava akımında zıplayın",
    sail: "Su • türbini başlat, Ateş • karşıda sabitle",
  };
  const dt = 1 / 60;
  function start(id, mode = 0) {
    const p = [0, 1].map((i) => ({
      x: i * 1.25,
      y: 0,
      v: 0,
      vy: 0,
      face: 1,
      on: 0,
      keys: 0,
      grace: 6,
      buffer: 0,
      cast: 0,
      down: 0,
      signal: 0,
    }));
    return {
      id,
      mode,
      p,
      t: 0,
      age: 0,
      segment: 0,
      lives: 5,
      deaths: 0,
      rescues: 0,
      gems: 0,
      secrets: 0,
      trail: false,
      cart: 2,
      turn: 0,
      active: 0,
      latched: false,
      won: false,
    };
  }
  const type = (s) => levels[s.id].seq[s.segment];
  const boost = { steam: 4, wind: 3, forge: 3, frost: 2 };
  function terrain(s) {
    const k = type(s),
      u = s.age * dt,
      open = s.active > 0 || s.latched,
      h = boost[k] || 0;
    const a = [
      [-2, 3, 0],
      [11, 17, h],
    ];
    function step(x, y, w = 2) {
      a.push([x - w / 2, x + w / 2, y]);
    }
    switch (k) {
      case "river":
      case "lava":
        step(7, 0, 8);
        break;
      case "wind":
      case "steam":
        step(7.5, h, 5.4);
        break;
      case "forge":
        step(7, open ? 1.55 - 1.55 * Math.cos(u * 2) : 0, 4.5);
        break;
      case "stream":
      case "sail":
        step(open ? 7 + 2.55 * Math.sin(u * 1.55) : 4.45, 0, 3.7);
        break;
      case "pendulum":
      case "vine":
        for (let i of [-1, 1])
          step(
            7 + i * 2 + Math.sin(u * 1.8 + i) * 0.95,
            0.45 + 0.55 * Math.cos(u * 2 + i),
            2.6,
          );
        break;
      case "tide":
        step(5.55, 0.65, 3);
        step(9.4, 0.89, 3.1);
        break;
      case "frost":
        if (open) {
          step(5.55, 1, 3);
          step(9.45, 2, 3);
        }
        break;
      case "portal":
        step(5, 1, 2);
        break;
      case "mist":
      case "clock":
      case "shock":
      case "melt":
        step(7, 0, 8);
        break;
      default:
        if (open) step(7, 0, 8);
    }
    if (s.latched && ["lava", "river", "portal"].includes(k)) step(7, 0.5, 8);
    // A side trail opens when one partner holds the rune at the rear.
    if (s.trail) {
      step(-3.65, 1.12, 2.4);
      step(-6.65, 2.28, 2.5);
    }
    return a;
  }
  const dual = ["steam", "shock", "obsidian", "mist", "prism", "portal"];
  const timed = { mist: 320, clock: 245, obsidian: 350, frost: 360 };
  function hazard(s) {
    const w = levels[s.id].world,
      attack = w === 5 ? s.segment % 5 : w,
      period = 205 - w * 9 - s.segment * 5,
      phase = s.age % period;
    const cycle = Math.floor((s.age + 78) / period),
      x = 2 + ((s.segment * 3 + cycle * 5) % 11);
    const duration = [25, 49, 19, 36, 12][attack],
      hit = phase < duration && s.age >= period;
    const zones = [
      [x, 15 - x], // thorn pair
      [hit ? 2 + phase * 0.24 : 2], // ground wave
      [x - 2, x, x + 2], // falling shards
      [hit ? x + Math.sin(phase * 0.18) * 2 : x], // moving sunbeam
      [x, ((x + 5) % 12) + 1], // lightning
    ][attack];
    return {
      warning: phase >= period - 78,
      hit,
      x,
      zones,
      attack,
      radius: [0.83, 0.76, 0.55, 0.88, 1.12][attack],
    };
  }
  function counter(s) {
    const w = levels[s.id].world,
      role = (s.segment + (w === 5 ? 0 : w)) % 3;
    return role === 0 ? [13, 15] : role === 1 ? [15, 13] : [14, 14];
  }
  function tick(s, inputs) {
    if (s.won) return;
    const l = levels[s.id],
      k = type(s),
      p = s.p;
    s.t++;
    s.age++;
    if (s.active > 0) s.active--;
    const at = (v, x) => !v.down && Math.abs(v.x - x) < 1.25 && v.on >= 0;
    p.forEach((v, i) => {
      const b = inputs[i] & 15;
      if (b & 4 && !(v.keys & 4)) v.buffer = 9;
      v.pressed = !!(b & 8 && !(v.keys & 8));
      v.keys = b;
      if (v.signal > 0) v.signal--;
      if (v.cast > 0) v.cast--;
      if (b & 8 && !v.down) v.cast = 18;
    });
    const [f, w] = p;
    const using = (v, x) => at(v, x) && v.cast > 0;
    if (k === "cart" && p.some((v) => using(v, s.cart)))
      s.cart = Math.min(
        3,
        Math.max(
          1,
          s.cart + p.reduce((n, v) => n + (using(v, s.cart) ? v.v * dt : 0), 0),
        ),
      );
    if (k === "mirror" && at(f, 2) && f.pressed)
      s.turn = Math.min(3, s.turn + 1);
    if (!s.latched) {
      if (k === "plate") s.active = p.some((v) => at(v, 1.8)) ? 50 : 0;
      if (
        (["torch", "melt", "thorn", "forge"].includes(k) && using(f, 2)) ||
        (["wheel", "stream", "ice", "sail"].includes(k) && using(w, 2)) ||
        (k === "cart" && s.cart >= 2.95) ||
        s.turn === 3
      )
        s.active = 99999;
      if (k in timed && ["clock", "frost"].includes(k) && using(w, 2))
        s.active = timed[k];
      if (
        dual.includes(k) &&
        using(f, k === "portal" || k === "prism" ? 0 : 2) &&
        using(w, k === "portal" ? 5 : 2)
      )
        s.active = timed[k] || 99999;
      if (
        (["plate", "river", "lava", "sail"].includes(k) &&
          p.some(
            (v, i) => using(v, 12) && (k === "plate" || i === +(k === "river")),
          )) ||
        (!["plate", "river", "lava", "sail"].includes(k) &&
          p.some((v) => v.x >= 11 && v.on === 1) &&
          s.active)
      )
        s.latched = true;
    }
    if (!l.boss && p.some((v) => v.x < -0.82 && v.on === 0 && v.cast))
      s.trail = true;
    const a = terrain(s),
      blast = hazard(s);
    for (const [i, v] of p.entries()) {
      const other = p[1 - i];
      if (v.down) {
        if (
          !other.down &&
          other.on >= 0 &&
          other.keys & 8 &&
          Math.abs(other.x - v.x) < 5
        ) {
          Object.assign(v, {
            x: other.x,
            y: other.y,
            down: 0,
            on: other.on,
            tile: other.tile,
            vy: 0,
            v: 0,
            shield: 60,
          });
          s.rescues++;
          continue;
        }
        if (--v.down === 0) {
          s.deaths++;
          if (s.mode === 1 || (s.mode === 2 && --s.lives === 0)) {
            Object.assign(s, start(s.id, s.mode));
            return;
          }
          Object.assign(v, start(s.id).p[i], { shield: 90 });
          continue;
        }
        continue;
      }
      if (v.shield) v.shield--;
      const axis = Number(!!(v.keys & 2)) - Number(!!(v.keys & 1));
      if (axis) v.face = axis;
      v.v +=
        (axis * 5.6 - v.v) *
        (v.on < 0 ? 0.14 : k === "ice" && v.on === 2 ? 0.042 : 0.28);
      if (v.on >= 0) {
        v.grace = 7;
        const tile = a[v.on];
        if (
          tile &&
          v.tile != null &&
          tile[1] - tile[0] < 5 &&
          Math.abs(tile[0] - v.tile) < 0.4
        ) {
          v.x += tile[0] - v.tile;
          v.y = tile[2];
        }
      } else if (v.grace) v.grace--;
      if (v.buffer > 0 && v.grace) {
        v.vy = 9;
        v.grace = v.buffer = 0;
        v.on = -1;
      }
      if (v.buffer) v.buffer--;
      if (
        ((k === "steam" && s.active) || (k === "wind" && v.vy > 0)) &&
        v.x > 1 &&
        v.x < 4 &&
        v.y < 0.6 &&
        v.vy >= 0
      )
        v.vy = 15.8;
      if (k === "portal" && (s.active || s.latched) && v.x > 3.8 && v.x < 7) {
        v.x = 11.6;
        v.y = 1;
        v.vy = 0;
      }
      if (k === "plate" && !s.latched && v.x > 10.9 && v.on === 1 && v.keys & 8)
        s.latched = true;
      v.x = Math.max(s.trail ? -7.5 : -1.5, Math.min(15, v.x + v.v * dt));
      if (
        ["clock", "shock", "melt", "mist"].includes(k) &&
        !s.active &&
        !s.latched
      )
        v.x = Math.min(v.x, 6.25);
      const y = v.y;
      v.vy -= 22 * dt;
      v.y += v.vy * dt;
      v.on = -1;
      a.forEach(([left, right, top], j) => {
        if (
          v.x >= left - 0.12 &&
          v.x <= right + 0.12 &&
          y >= top - 0.035 &&
          v.y <= top &&
          v.vy <= 0 &&
          top >= v.y
        ) {
          v.y = top;
          v.vy = 0;
          v.on = j;
          v.tile = left;
        }
      });
      const bad = v.x > 3.12 && v.x < 10.88;
      if (
        v.y < -2.6 ||
        (bad &&
          ((((k === "river" && !i) || (k === "lava" && i)) &&
            v.y < 0.3 &&
            !s.latched) ||
            (k === "tide" &&
              v.y < Math.sin((s.age / 60) * 1.65) * 1.1 - 0.1))) ||
        (!v.shield &&
          l.boss &&
          blast.hit &&
          blast.zones.some((x) => Math.abs(v.x - x) < blast.radius) &&
          !(k === "mist" && s.active) &&
          (blast.attack === 2 ||
            blast.attack === 4 ||
            v.y < (v.x >= 10.9 ? boost[k] || 0 : 0) + 0.92))
      )
        v.down = 72;
      if (
        !v.down &&
        Math.abs(v.x - 12) < 0.8 &&
        Math.abs(v.y - (boost[k] || 0) - 1.3) < 0.85
      )
        s.gems |= 1 << s.segment;
      if (
        !v.down &&
        (l.boss
          ? v.x < -1 && v.y > 1.1
          : v.x < -6 &&
            v.y > 2 &&
            p.some(
              (u) => u !== v && u.x < -0.65 && u.x > -2.15 && u.cast && !u.down,
            ))
      )
        s.secrets |= 1 << s.segment;
    }
    if (
      p.every(
        (v, i) =>
          v.on === 1 &&
          !v.down &&
          (l.boss
            ? Math.abs(v.x - counter(s)[i]) < 0.8 && v.cast > 0
            : v.x >= 13),
      ) &&
      (s.latched || !["river", "lava", "plate", "sail"].includes(k))
    ) {
      if (s.segment + 1 === l.seq.length) {
        s.won = true;
        s.stars =
          1 +
          Number(s.gems === (1 << l.seq.length) - 1) +
          Number(s.t <= l.goal * 60);
        return;
      }
      Object.assign(s, {
        age: 0,
        segment: s.segment + 1,
        trail: false,
        p: start(s.id).p,
        active: 0,
        latched: false,
        turn: 0,
        cart: 2,
      });
    }
  }
  const api = {
    start,
    tick,
    levels,
    worlds,
    type,
    terrain,
    hints,
    hazard,
    counter,
    boost,
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Temple = api;
})(globalThis);
