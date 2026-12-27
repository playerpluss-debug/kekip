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
  const chronicle = [
    "İki kısa, bir uzun. Yıllardır susan iskele çanı, iki kardeşi evden çağırıyor.",
    "Ormanın çağrısına dökümhaneden bir çekiç cevap verdi. Kim hâlâ nöbette?",
    "Boş kalıbın ardında iki avuç izi ve donmuş bir vapur bileti var.",
    "Annenin son cümlesi yarım. Kum takvimi o sabah iki ayrı saat gösteriyor.",
    "Göğe bakın. Altı tanığın altı cevabı hâlâ fırtınada asılı.",
    "Çanın içinde tek bir ses için yer var. Geri kalanını kime emanet edeceksiniz?",
  ];
  function progress(rows) {
    let open = 0;
    const current = [];
    for (const x of rows) {
      if (x.stage >= 100 && x.stage < 112)
        current.push({ ...x, stage: x.stage - 100 });
      else if (x.stage >= 0 && x.stage < 30)
        open = Math.max(
          open,
          Math.floor(x.stage / 5) * 2 +
            (x.stage % 5 === 4 ? 2 : x.stage % 5 >= 1 ? 1 : 0),
        );
    }
    for (let i = 0; i < open; i++)
      if (!current.some((x) => x.stage === i))
        current.push({ stage: i, legacy: true, stars: 0, secrets: 0 });
    // Keep earned stars, relics and unlocks. Timings across different maps
    // are historical records, never a time to beat on the new course.
    const v3 = rows
      .filter((x) => x.stage >= 200 && x.stage < 212)
      .map((x) => ({ ...x, stage: x.stage - 200 }));
    const saved = migrate(current, v3);
    const newer = rows
      .filter((r) => r.stage === 300 || r.stage === 301)
      .map((r) => ({ ...r, stage: r.stage - 300 }));
    return [
      ...migrate(
        saved.filter((r) => r.stage < 2),
        newer,
      ),
      ...saved.filter((r) => r.stage >= 2),
    ];
  }
  function migrate(v2, v3 = []) {
    const records = v3.map((x) => ({ ...x }));
    for (const old of v2) {
      const next = records.find((v) => v.stage === old.stage);
      if (!next) {
        records.push({
          ...old,
          previousTicks: old.ticks ?? old.previousTicks,
          ticks: null,
        });
        continue;
      }
      next.stars = Math.max(next.stars || 0, old.stars || 0);
      next.secrets = (next.secrets || 0) | (old.secrets || 0);
      next.previousTicks = old.ticks ?? old.previousTicks;
    }
    return records;
  }
  const guardians = [
    "Kök Ana",
    "Dökümcü",
    "Ayaz",
    "Kum Saati",
    "Şimşekkuş",
    "İlk Kıvılcım",
  ];
  // Coordinates in metres. Slabs [left,right,top,material,travelX,travelY,circuit].
  // Nodes [material,x,y,prerequisite]. Pools [left,right,surface,kind,depth].
  const C =
    typeof module !== "undefined" ? require("./crossings.js") : root.Crossings;
  const F =
    typeof module !== "undefined" ? require("./forest.js") : root.TempleForest;
  const levels = [
    { ...F.chapters[0][0], name: "İlk Yağmur", echo: F.chapters[0][4].echo },
    {
      ...F.chapters[1][0],
      name: "Uyuyan Koruluk",
      echo: F.chapters[1][4].echo,
    },
    {
      name: "Cüruf Ocağı",
      spawn: [-10, 0],
      exit: [-8, 6],
      relic: [13, 4],
      slabs: [
        [-13, -4, 0],
        [-4, 5, -0.72],
        [5, 11, 0],
        [8, 11, 0, "lift", 0, 6, "12"],
        [12, 15, 4],
        [3, 7, 6],
        [-1, 2, 6, "bridge", -2, 0, "3"],
        [-11, -4, 6],
      ],
      pools: [[-4, 5, 0, "lava", 0.72]],
      box: [-8, 0],
      nodes: [
        ["plate", -5, 0],
        ["heat", 7, 1, "0"],
        ["wheel", -11, 1, "1"],
        ["steam", 5, 7, "12"],
        ["charge", -9, 7, "3"],
      ],
      echo: [
        "Ateş • Ağırlık kalıbın izine uyuyor.",
        "Su • Ocak kızınca vanadaki su geri tepti.",
        "Demirci bizi beklemiş. Kalıpta iki avuç izi var.",
      ],
    },
    {
      name: "Kül Yürüyüşü",
      spawn: [8, 5],
      exit: [-3, 0],
      relic: [12, -1],
      slabs: [
        [5, 11, 5],
        [-2, 1, 5, "swing", 4, 0, "0"],
        [-9, -3, 5],
        [-12, -10, 3, "rubble"],
        [-11, 3, 0],
        [3, 9, -0.8],
        [9, 14, -1],
      ],
      pools: [[3, 9, 0, "lava", 0.8]],
      nodes: [
        ["wheel", 9, 6],
        ["charge", -7, 6, "0"],
        ["heat", -9, 1, "1"],
        ["steam", 1, 1, "2"],
        ["wheel", 11, 0, "1"],
      ],
      echo: [
        "Su • Aynı üç vuruş. Dökümcü annemi duymuş olmalı.",
        "Ateş • Kalbini körüğe zincirlemişler.",
        "Zincir koptu. Kuzeyde bir buzul çatladı.",
      ],
    },
    {
      name: "Çatlayan Göl",
      spawn: [0, 5],
      exit: [11, 0],
      relic: [-12, 2],
      fall: [9, 0],
      slabs: [
        [-4, 4, 5, "ice"],
        [-10, -5, 5, "brittle"],
        [5, 10, 5, "ice"],
        [-14, -11, 2, "ice"],
        [-12, -7, 0],
        [-7, 5, -1.4],
        [5, 13, 0, "ice"],
        [-2, 1, 0.02, "brittle"],
        [10.3, 12.9, 0, "lift", 0, 5],
      ],
      pools: [[-7, 5, 0, "water", 1.4]],
      nodes: [
        ["ice", -9, 6],
        ["wheel", 8, 6],
        ["heat", -10, 1, "1"],
        ["fire", 9, 1, "0"],
        ["steam", 7, 1, "23"],
      ],
      echo: [
        "Ateş • Gölde iki gölge, kıyıda tek ayak izi.",
        "Su • O vapuru hatırladım. Son yolcusu annemdi.",
        "Pruvada bir kelime duruyor. Tersten okuyunca «önce».",
      ],
    },
    {
      name: "Kırağı Nöbeti",
      spawn: [-9, 0],
      exit: [1, 5],
      relic: [12, 7],
      slabs: [
        [-12, -6, 0, "ice"],
        [-6, 1, -1.3],
        [1, 9, 0],
        [6, 9, 0, "lift", 0, 5, "02"],
        [-7, 5, 5, "ice"],
        [-11, -8, 5, "brittle"],
        [10, 14, 7, "brittle"],
        [-6, -4, 0.13, "swing", 5, 0, "1"],
      ],
      pools: [[-6, 1, 0.04, "water", 1.34]],
      nodes: [
        ["ice", -11, 1],
        ["wheel", 5, 1, "0"],
        ["steam", -7, 1, "1"],
        ["ice", -9, 6, "2"],
        ["fire", 3, 6, "3"],
      ],
      echo: [
        "Su • Beni hatırlıyor.",
        "Ateş • Ayaz kalbini buzla kaplamış.",
        "Buzun içinde kum akıyor. Zaman tersine dönmüş.",
      ],
    },
    {
      name: "Gölge Takvimi",
      spawn: [9, 0],
      exit: [9, 6],
      relic: [-12, 5],
      box: [7, 0],
      heavy: true,
      slabs: [
        [2, 13, 0],
        [-5, 2, -0.48],
        [-11, -5, 0],
        [-9, -6, 0, "lift", 0, 6, "12"],
        [-14, -11, 5],
        [-4, 0, 6],
        [1, 5, 6, "swing", 1, 0, "3"],
        [8, 13, 6],
      ],
      pools: [[-5, 2, 0, "sand", 0.48]],
      nodes: [
        ["plate", 3, 0],
        ["mirror", -8, 1, "0"],
        ["heat", 11, 1, "1"],
        ["mirror", -2, 7, "2"],
        ["wheel", 11, 7, "3"],
      ],
      echo: [
        "Su • Taşın iki yanında da kulp var.",
        "Ateş • Önce altın ışık, ardından mavi.",
        "Güneş, kentin yandığı güne döndü.",
      ],
    },
    {
      name: "Güneşin Borcu",
      spawn: [0, 6],
      exit: [-1, 0],
      relic: [-13, 0],
      slabs: [
        [-3, 3, 6],
        [-9, -6, 6, "swing", 2, 0],
        [6, 10, 6],
        [-14, -9, 0],
        [-9, -5, -0.5],
        [-5, 6, 0],
        [6, 11, 0, "bridge", -2, 0, "01"],
      ],
      pools: [[-9, -5, 0, "sand", 0.5]],
      nodes: [
        ["mirror", -7, 7],
        ["wheel", 9, 7],
        ["charge", -12, 1, "01"],
        ["mirror", 4, 1, "2"],
      ],
      echo: [
        "Ateş • İki gölge, aynı öğlen.",
        "Su • Bu halatı ben çektim. Ama o sırada sen…",
        "Saat işlemeye başlayınca gök yarıldı.",
      ],
    },
    {
      name: "Göğe Açılan Kapı",
      spawn: [-6, 0],
      exit: [-7, 11],
      relic: [12, 8],
      slabs: [
        [-10, 0, 0],
        [3, 8, 4, "garden"],
        [9, 13, 8, "garden"],
        [0, 5, 10, "garden"],
        [-5, -1, 11, "swing", 1, 0, "2"],
        [-10, -6, 11],
      ],
      pools: [],
      wind: [
        [-2, 4, 5, "0"],
        [6, 11, 9, "1"],
        [3, 7, 12, "2"],
      ],
      nodes: [
        ["turbine", -8, 1],
        ["heat", 6, 5, "0"],
        ["turbine", 11, 9, "1"],
        ["steam", 2, 11, "2"],
        ["vine", -8, 12, "3"],
      ],
      echo: [
        "Su • Şu kanatlarda annemin el yazısı var.",
        "Ateş • Altı ayrı mühür… Neden hepsi yarım?",
        "Bulutlar açıldı. Fırtınanın içinde bir yuva var.",
      ],
    },
    {
      name: "Fırtına Gözü",
      spawn: [0, 0],
      exit: [0, 7],
      relic: [-13, 9],
      slabs: [
        [-6, 6, 0],
        [-13, -8, 4, "garden"],
        [8, 13, 4, "garden"],
        [-6, 6, 7, "garden"],
        [-15, -11, 9, "garden"],
      ],
      pools: [],
      wind: [
        [-10, -4, 5, "0"],
        [4, 10, 5, "1"],
        [-12, -7, 10, "2"],
        [6, 10, 8, "3"],
      ],
      nodes: [
        ["heat", -4, 1],
        ["turbine", 4, 1],
        ["wheel", -11, 5, "1"],
        ["vine", 11, 5, "0"],
        ["steam", 0, 8, "23"],
      ],
      echo: [
        "Ateş • Her yıldırımda aynı anı görüyorum.",
        "Su • Her fener başka bir seferi gösteriyor.",
        "Altı ses, altı iskele. Defterde hepsine yer var.",
      ],
    },
    {
      name: "Kırık Yıldız",
      spawn: [0, 0],
      exit: [0, 10],
      relic: [13, 6],
      slabs: [
        [-3, 3, 0],
        [-10, -3, -1.5],
        [3, 10, -0.6],
        [-14, -10, 0],
        [10, 14, 0],
        [-13, -10, 0, "lift", 0, 6, "01"],
        [-9, -4, 6, "ice"],
        [5, 14, 6, "garden"],
        [-4, 4, 10, "garden"],
      ],
      pools: [
        [-10, -3, 0, "water", 1.5],
        [3, 10, 0, "lava", 0.6],
      ],
      wind: [
        [10, 14, 7, "01"],
        [-6, 7, 11, "23", 9],
      ],
      nodes: [
        ["wheel", -12, 1],
        ["heat", 12, 1],
        ["ice", -7, 7, "01"],
        ["turbine", 9, 7, "01"],
        ["mirror", -2, 11, "23"],
        ["steam", 2, 11, "4"],
      ],
      echo: [
        "Su • Parçaları birleştirirsek yangın geri gelir mi?",
        "Ateş • Onu tek başıma taşımaya çalışmıştım.",
        "Bu kez yükü bölüştük. Mühür bizi içeri aldı.",
      ],
    },
    {
      name: "Tek Kalp",
      spawn: [-10, 6],
      exit: [0, 0],
      relic: [12, 8],
      slabs: [
        [-13, -7, 6],
        [-5, -2, 6, "swing", 4, 0, "0"],
        [4, 10, 6, "ice"],
        [11, 14, 8],
        [-14, -10, 0],
        [-10, -6, -1.2],
        [-6, 6, 0],
        [6, 10, -0.66],
        [10, 14, 0],
      ],
      pools: [
        [-10, -6, 0, "water", 1.2],
        [6, 10, 0, "lava", 0.66],
      ],
      wind: [
        [-13, -10, 7, "0"],
        [10, 14, 8, "1"],
      ],
      nodes: [
        ["steam", -9, 7],
        ["mirror", 8, 7, "0"],
        ["seed", -12, 1, "1"],
        ["charge", 12, 1, "1"],
        ["steam", 0, 1, "23"],
      ],
      echo: [
        "Ateş • İlk Kıvılcım hâlâ korkuyor.",
        "Su • Onu söndürmeye gelmedik.",
        "Altı muhafız kapıyı açtı. Şehrin üstüne ilk sıcak yağmur düştü.",
      ],
    },
  ];
  levels.forEach((l, i) => {
    l.world = i >> 1;
    l.boss = !!(i % 2);
  });
  const type = (s) => (s.b?.hp > 0 ? "hunt" : "field");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    abs = Math.abs;
  function layout(s) {
    return s.id < 2
      ? F.layout(s)
      : s.room === 1 && s.id % 2
        ? C.layout(s)
        : levels[s.id];
  }
  function start(id, mode = 0, room = 0) {
    const l = layout({ id, room }),
      [x, y] = l.spawn;
    const s = {
      room,
      id,
      mode,
      t: 0,
      p: [-1, 1].map((d) => ({
        x:
          x +
          d *
            ((id === 0 && [0, 3, 4].includes(room)) ||
            (id === 1 && [0, 3].includes(room))
              ? -0.7
              : 0.7),
        y,
        v: 0,
        vy: 0,
        face: d,
        on: -1,
        cd: 0,
        cast: 0,
        down: 0,
        inv: 0,
        signal: 0,
        land: 0,
        keys: 0,
        grace: 6,
        buffer: 0,
        hang: 0,
        haul: 0,
        rest: 0,
        spent: false,
      })),
      n: l.nodes.map(() => ({ done: false, bits: 0, time: 0 })),
      ice: l.pools.map(() => 0),
      cells: l.pools.map(([x, r]) => Array(Math.ceil((r - x) / 1.65)).fill(0)),
      motion: l.slabs.map(() => 0),
      crack: l.slabs.map(() => 0),
      box: l.box && { x: l.box[0], y: l.box[1], v: 0, vy: 0, on: -1 },
      imprint: 0,
      tension: 0,
      mistUntil: 0,
      sand: {},
      dashUntil: 0,
      vapor: null,
      steamUntil: 0,
      rescueUntil: 0,
      shots: [],
      events: [],
      secrets: 0,
      deaths: 0,
      rescues: 0,
      won: false,
      stars: 0,
    };
    if (id < 2) F.init(s);
    else if (room === 1 && id % 2) C.init(s);
    return s;
  }
  const live = (s, link) => !link || [...link].every((i) => s.n[i].done);
  function pool(s, j) {
    const a = layout(s).pools[j];
    return s.level && j === 0
      ? [a[0], a[1], a[2] + s.level, a[3], a[4] + s.level]
      : a;
  }
  function terrain(s) {
    const l = layout(s),
      a = l.slabs.map(([x, r, y, k, dx = 0, dy = 0], j) => {
        const u = s.motion[j];
        return [x + dx * u, r + dx * u, y + dy * u, k, s.crack[j] > 0];
      });
    l.pools.forEach(([x, r, y], j) =>
      !s.arena
        ? Array.from({ length: Math.ceil((r - x) / 1.65) }, (_, k) => {
            const w = (r - x) / Math.ceil((r - x) / 1.65);
            a.push([
              x + k * w,
              x + (k + 1) * w,
              pool(s, j)[2] + 0.08,
              "frozen",
              !s.cells[j][k],
              j,
            ]);
          })
        : a.push([x, r, y + 0.08, "frozen", !s.ice[j], j]),
    );
    if (s.b?.root && s.b.hp)
      a.push([s.b.rx - 1.1, s.b.rx + 1.1, s.b.ry + 1.58, "garden"]);
    return a;
  }
  function burst(s, x, y, k) {
    s.events.push({ x, y, k, t: s.t });
  }
  // Bounds belong to the authored track, including both ends of a moving rail.
  const envelopes = new WeakMap();
  function bounds(l) {
    if (!envelopes.has(l)) {
      let left = Infinity,
        right = -Infinity,
        top = l.exit[1];
      for (const [x, r, h, , dx = 0, dy = 0] of l.slabs) {
        left = Math.min(left, x, x + dx);
        right = Math.max(right, r, r + dx);
        top = Math.max(top, h, h + dy);
      }
      for (const [, , h] of l.wind || []) top = Math.max(top, h);
      envelopes.set(l, { left, right, top: top + 4.2 });
    }
    return envelopes.get(l);
  }
  function supported(p, a) {
    const floor = a[p.on];
    return (
      !!floor &&
      !floor[4] &&
      floor[3] !== "box" &&
      !p.down &&
      !p.swim &&
      !p.hang &&
      !p.haul &&
      !p.vy &&
      p.x >= floor[0] &&
      p.x <= floor[1] &&
      abs(p.y - floor[2]) < 0.02
    );
  }
  // Clip a segment against solid slab interiors. Arena balconies are lattices.
  function blocked(s, a, x, y, u, v) {
    for (const [l, r, h, k, off] of a) {
      if (off || (s.arena && h > 0 && k !== "box")) continue;
      const b = h - (k === "box" ? 1 : 0.46);
      if (
        Math.max(x, u) <= l ||
        Math.min(x, u) >= r ||
        Math.max(y, v) <= b ||
        Math.min(y, v) >= h
      )
        continue;
      const dx = u - x || 1e-10,
        dy = v - y || 1e-10;
      if (
        Math.max(0, ((dx > 0 ? l : r) - x) / dx, ((dy > 0 ? b : h) - y) / dy) <
        Math.min(1, ((dx > 0 ? r : l) - x) / dx, ((dy > 0 ? h : b) - y) / dy)
      )
        return true;
    }
    return false;
  }
  function canPull(s, helper, target, a) {
    return (
      s.t >= s.rescueUntil &&
      supported(helper, a) &&
      !target.haul &&
      abs(helper.x - target.x) < 1.85 &&
      target.y < helper.y + 0.6 &&
      target.y > helper.y - (3.5 - s.mode * 0.5) &&
      !blocked(s, a, helper.x, helper.y + 1, target.x, target.y + 1) &&
      !blocked(s, a, helper.x, helper.y + 0.28, target.x, target.y + 0.28)
    );
  }
  function pull(s, helper, target) {
    s.rescueUntil = s.t + 180;
    Object.assign(target, {
      down: 0,
      hang: 0,
      haul: 28,
      inv: 75,
      on: -1,
      swim: false,
      hold: 0,
      v: 0,
      vy: 0,
      buffer: 0,
      grace: 0,
      spent: true,
      dash: 0,
      tapDir: 0,
      anchorX: helper.x,
      anchorY: helper.y,
    });
    burst(s, helper.x, helper.y, "rescue");
  }
  function hurt(s, p) {
    if (p.inv || p.down) return;
    if (
      s.duet &&
      !s.arena &&
      s.p.some((q) => q !== p && canPull(s, q, p, terrain(s)))
    ) {
      const ally = s.p.find((q) => q !== p);
      s.duet = false;
      s.rescues++;
      pull(s, ally, p);
      return;
    }
    p.on = -1;
    p.dash = p.recoil = p.freeze = p.tapDir = 0;
    p.hold = p.grace = p.buffer = p.grip = 0;
    p.down = [210, 155, 105][s.mode];
    p.v = p.vy = p.hang = p.haul = 0;
    burst(s, p.x, p.y + 1, "hurt");
  }
  const traits = {
    valve: 2,
    feed: 2,
    lens: 3,
    vine: 1,
    heat: 1,
    ice: 1,
    charge: 1,
    fire: 2,
    seed: 2,
    wheel: 2,
    turbine: 2,
    steam: 3,
    mirror: 3,
  };
  // Only marked receivers store a partial reaction. A stream is useful at
  // close range, but distant shots still work in deliberate succession.
  const material = {
    heat: "metal",
    ice: "ice",
    vine: "roots",
    seed: "seed",
    wheel: "hydraulic",
  };
  function react(s, j, i, q) {
    const l = layout(s),
      [k, x, y, link] = l.nodes[j],
      n = s.n[j];
    if (n.done || !live(s, link)) return;
    // A partly melted ice lock fractures on a quick cold return.
    if (k === "ice" && i && n.fill > 0 && n.cool - s.t >= 90) {
      n.fill = 1;
      n.done = true;
      n.at = s.t;
      if (s.id === 4) stamp(s, x, y);
      burst(s, x, y, "fracture");
      return;
    }
    const need = traits[k];
    if (!need || !(need & (1 << i))) return;
    if (k === "mirror" && i !== Number(n.bits === 1)) return;
    if (material[k]) {
      n.fill = Math.min(
        1,
        (n.fill || 0) +
          (q.blast ||
          q.surge ||
          k === "wheel" ||
          (k === "heat" && l.wind && s.mistUntil > s.t)
            ? 1
            : q.stream
              ? 0.25
              : 0.5),
      );
      n.cool = s.t + 150;
      if (s.id === 4 && k === "ice") {
        n.fill = 0.5;
        return;
      }
      if (n.fill < 1) return;
      if (k === "heat") n.hot = s.t + 180;
    }
    // Repeated jets from one side must not renew the partner's window.
    if (n.bits & (1 << i)) return;
    if (!n.bits) n.first = s.t;
    n.bits |= 1 << i;
    n.time = [900, 400, 165][s.mode];
    if (n.bits === need) {
      if (need === 3 && s.t - n.first <= [120, 85, 60][s.mode]) {
        // A well-timed duet banks one shared second chance on this route.
        s.duet = true;
        burst(s, x, y, "duet");
      }
      if (k === "steam")
        for (const p of s.p)
          if (
            abs(x - p.x) < 1.6 &&
            abs(y - p.y) < 1.2 &&
            supported(p, terrain(s)) &&
            !p.spent
          ) {
            p.vy = 8;
            p.grace = p.buffer = p.rest = 0;
            p.spent = true;
            p.on = -1;
          }

      n.done = true;
      n.at = s.t;
      burst(s, x, y, k);
      if (k === "charge")
        s.crack.forEach((_, a) => {
          if (l.slabs[a][3] === "rubble") s.crack[a] = 1e9;
        });
    }
  }
  function shoot(s, p, i, key, charged = false, jet = false) {
    const blast = charged && !i,
      surge = charged && !!i;
    let angle =
      key & 128
        ? ((key >>> 8) * Math.PI) / 128
        : Math.atan2(!!(key & 64) - !!(key & 32), p.face);
    // The digital pad has just three pitches. Keep pointer bearings exact.
    if (s.arena && !(key & 128)) {
      const goal = C.targets(s).find(
        (o) =>
          o.i === i &&
          o.kind === "shot" &&
          (s.id !== 5 || s.b.phase !== 2 || o.lit),
      );
      if (goal) {
        const aim = Math.atan2(goal.y - p.y - 1, goal.x - p.x);
        if (Math.cos(aim - angle) > 0.9) angle = aim;
      }
    }
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    if (abs(dx) > 0.01) p.face = Math.sign(dx);
    p.ax = dx;
    p.ay = dy;
    if (!jet) p.cd = i ? 21 : 25;
    const stream = jet || (!charged && s.id < 2 && p.hold > 12);
    const speed = s.id >= 2 ? 13 : blast ? 16 : i ? 15 : stream ? 10 : 22;
    if (s.id < 2) p.cd = blast ? 23 : stream ? 4 : i ? 13 : 12;
    if (charged) {
      p.cd = 28;
      p.recoil = 18;
      burst(s, p.x, p.y + 1, i ? "surge" : "flare");
    }
    p.cast = 14;
    s.shots.push({
      ...(s.arena ? { air: p.on < 0 } : {}),
      i,
      x: p.x + 0.35 * dx,
      muzzle: true,
      y: p.y + 1 + 0.3 * dy,
      v: dx * speed,
      vy: dy * speed,
      stream,
      blast,
      ...(surge ? { surge: true } : {}),
      life: charged
        ? 36
        : jet
          ? 19
          : s.id >= 2
            ? 67
            : stream
              ? i
                ? 32
                : 33
              : i
                ? 48
                : 42,
    });
  }
  function detonate(s, q, a) {
    const { x, y } = q;
    layout(s).nodes.forEach(([, cx, cy], j) => {
      if (blocked(s, a, x, y, cx, cy)) return;
      const range = Math.hypot(x - cx, y - cy);
      if (s.id < 2 && range < 2.45) F.impact(s, j, q, burst);
      else if (s.id >= 2 && range < 1.65 && material[layout(s).nodes[j][0]])
        react(s, j, 0, q);
    });
    burst(s, x, y, "blast");
    return false;
  }
  function cellAt(s, j, x) {
    const [l, r] = layout(s).pools[j],
      count = s.cells[j].length;
    return clamp(Math.floor(((x - l) * count) / (r - l)), 0, count - 1);
  }
  function solidify(s, j, x, radius, life) {
    const cells = s.cells[j],
      c = cellAt(s, j, x);
    for (
      let k = Math.max(0, c - radius);
      k <= Math.min(c + radius, cells.length - 1);
      k++
    )
      cells[k] = Math.max(cells[k], life);
    s.ice[j] = Math.max(...cells);
  }
  function surface(s, j, q, x, h, k) {
    const c = cellAt(s, j, x),
      cells = s.cells[j];
    if (k === "sand") {
      const key = j + "-" + c;
      if (q.i) {
        if (s.sand[key]?.heat > s.t) {
          solidify(s, j, x, 0, 450);
          delete s.sand[key];
          burst(s, x, h, "glass");
        } else {
          s.sand[key] = { wet: s.t + 240 };
          burst(s, x, h, "splash");
        }
      } else {
        s.sand[key] = { heat: s.t + 150 };
        burst(s, x, h, "flare");
      }
      return;
    }
    if (q.i) {
      solidify(
        s,
        j,
        x,
        q.surge ? 1 : 0,
        s.id < 2 ? [550, 340, 210][s.mode] : [720, 540, 420][s.mode],
      );
      if (k === "water" && !s.p[1].down) s.p[1].freeze = 15;
    } else {
      // A fire hit starts a short visible thaw. Obsidian fractures immediately.
      cells[c] = k === "water" && !q.blast ? Math.min(cells[c], 30) : 0;
      s.ice[j] = Math.max(...cells);
    }
    burst(s, x, h, q.i ? (k === "lava" ? "obsidian" : "frost") : "steam");
  }
  function advance(s, q, a) {
    const l = layout(s),
      { i } = q;
    if (--q.life <= 0)
      return q.blast && q.life === 0 ? detonate(s, q, a) : false;
    if (i === 1 && s.id < 2) q.vy -= 0.087;
    for (let step = 0; step < 3; step++) {
      const speed = q.muzzle ? Math.hypot(q.v, q.vy) : 0;
      const ox = q.x - (speed ? (0.35 * q.v) / speed : 0);
      const oy = q.y - (speed ? (0.3 * q.vy) / speed : 0);
      q.muzzle = false;
      q.x += q.v / 180;
      q.y += q.vy / 180;
      const { x, y } = q;
      if (
        q.surge &&
        s.box &&
        !layout(s).heavy &&
        !s.box.held &&
        s.box.on >= 0 &&
        abs(x - s.box.x) < 0.58 &&
        y >= s.box.y &&
        y <= s.box.y + 1.14 &&
        !blocked(s, a.slice(0, -1), ox, oy, x, y)
      ) {
        s.box.v = Math.sign(q.v) * 12;
        burst(s, x, y, "surge");
        return false;
      }
      if (blocked(s, a, ox, oy, x, y)) {
        if (i < 2 && !s.arena) {
          const target = a.find(
            ([u, r, h, k, off]) =>
              k === "frozen" &&
              !off &&
              x >= u &&
              x <= r &&
              y <= h &&
              y >= h - 0.46,
          );
          if (target) {
            const j = target[5];
            surface(s, j, q, x, target[2], l.pools[j][3]);
            return false;
          }
        }
        q.x = ox;
        q.y = oy;
        if (q.blast) return detonate(s, q, a);
        burst(s, ox, oy, i === 1 ? "splash" : "spark");
        return false;
      }
      if (i === 2) {
        for (const p of s.p)
          if (Math.hypot(p.x - x, p.y + 0.8 - y) < 0.8) {
            hurt(s, p);
            if (s.b?.style === 2) p.cold = 68;
            return false;
          }
      } else {
        if (s.id === 1 && s.b && F.heart(s, q, burst)) return false;
        if (s.arena && C.projectile(s, q, burst)) return false;
        const other = s.shots.find(
          (z) =>
            (s.id < 2 || (!z.stream && !q.stream)) &&
            z.i === 1 - i &&
            z.life > 0 &&
            Math.hypot(z.x - x, z.y - y) < 0.35 &&
            !blocked(s, a, x, y, z.x, z.y),
        );
        if (other) {
          other.life = 0;
          if (
            l.wind &&
            s.t >= s.mistUntil &&
            l.wind.some(([u, r, h]) => x >= u - 1 && x <= r + 1 && y < h + 1)
          ) {
            s.mistUntil = s.t + 300;
            if (s.id === 8) stamp(s, x, y);
            burst(s, x, y, "mist");
          }
          if (
            s.t >= s.steamUntil &&
            s.p.every(
              (p) =>
                supported(p, a) &&
                !p.spent &&
                abs(p.x - x) < 1.8 &&
                abs(p.y - y) < 2.3 &&
                !blocked(s, a, x, y, p.x, p.y + 1),
            )
          ) {
            s.steamUntil = s.t + 360;
            s.vapor = { x, y, at: s.t };
            burst(s, x, y, "steam");
            for (const p of s.p) {
              // One ballistic impulse. 32 ascending ticks, 3.30 units at 60 Hz.
              p.vy = 12.8;
              p.on = -1;
              p.grace = p.buffer = p.rest = 0;
              p.spent = true;
            }
          } else burst(s, x, y, "splash");
          return false;
        }

        for (let j = 0; j < l.nodes.length; j++) {
          const [k, u, v, link] = l.nodes[j];
          if (Math.hypot(x - u, y - v) > 0.79 || blocked(s, a, x, y, u, v))
            continue;
          if (s.id < 2) {
            if (
              s.b &&
              (s.b.phase === 1 ||
                (s.b.phase === 0 && j > 1) ||
                (s.b.phase === 2 && j < 4))
            )
              continue;
            if (
              k === "plate" ||
              k === "steam" ||
              k === "wheel" ||
              k === "lens" ||
              Math.hypot(x - u, y - v) > 0.78
            )
              continue;
            if (q.blast) return detonate(s, q, a);
            F.impact(s, j, q, burst);
            return false;
          }
          const n = s.n[j];
          if (k === "heat" && n.done && !n.forged && n.hot > s.t && i) {
            n.forged = true;
            if (s.id === 2) stamp(s, u, v);
            burst(s, u, v, "temper");
            // Quench the nearest lip only. No floating geometry is spawned.
            l.pools.forEach(([left, right, h, type], index) => {
              if (
                type === "lava" &&
                Math.min(abs(left - u), abs(right - u)) <= 3 &&
                abs(h - v) < 2
              )
                solidify(s, index, u, 1, 900);
            });
            s.duet = true;
            return false;
          }
          if (
            k === "heat" &&
            n.done &&
            !i &&
            (q.blast || n.hot <= s.t || !n.hot) &&
            !n.forged
          ) {
            n.hot = s.t + 180;
            return false;
          }
          if (
            !s.n[j].done &&
            live(s, link) &&
            traits[k] &&
            Math.hypot(x - u, y - v) < 0.79
          ) {
            if (q.blast && material[k]) return detonate(s, q, a);
            react(s, j, i, q);
            burst(s, x, y, i ? "splash" : "spark");
            return false;
          }
        }
        for (let j = 0; j < l.pools.length; j++) {
          const [u, r, h, k, d] = pool(s, j);
          if (x > u && x < r && y < h + 0.19 && y > h - d) {
            if (s.arena) {
              if (k === "sand" || (!i && k === "lava" && !s.ice[j])) continue;
              s.ice[j] = i ? [600, 390, 220][s.mode] : 0;
              burst(s, x, h, i ? "obsidian" : "steam");
            } else {
              if (i && y < h - 0.35 && k === "water") continue;
              if (!i && !s.cells[j][cellAt(s, j, x)] && k === "lava") continue;
              surface(s, j, q, x, h, k);
            }
            return false;
          }
        }
      }
    }
    return true;
  }
  function machines(s) {
    if (s.arena) {
      s.ice.forEach((v, i) => {
        if (v) s.ice[i]--;
      });
      return C.step(s, burst, hurt);
    }
    const l = layout(s);
    if (s.id < 2) F.update(s, burst, hurt);
    s.cells.forEach((cells, j) => {
      cells.forEach((v, k) => {
        if (v) cells[k]--;
      });
      s.ice[j] = cells.reduce((m, v) => Math.max(m, v || 0), 0);
    });
    if (s.id < 2) return;
    l.slabs.forEach(([x, r, y, k, dx, dy, link], j) => {
      if (s.crack[j] > 0) s.crack[j]--;
      if (!dx && !dy) return;
      const prev = s.motion[j];
      if (live(s, link)) {
        const start = Math.max(
          0,
          ...[...(link || "")].map((i) => s.n[i].at || 0),
        );
        s.motion[j] =
          k === "bridge"
            ? Math.min(1, prev + 0.018)
            : 0.5 - 0.5 * Math.cos((s.t - start) / (k === "swing" ? 32 : 56));
      }
      if (k === "lift" && (s.id === 2 || s.id === 6) && !cleared(s))
        s.motion[j] = 0;
      if (k === "lift") s.motion[j] = clamp((s.motion[j] - 0.07) / 0.86, 0, 1);
      // Hold the winch on a stable bank to brake the suspended crossing.
      if (k === "swing" && live(s, link)) {
        const operator = s.p.findIndex(
          (p) => p.grip && !p.down && !p.haul && p.on >= 0 && p.on !== j,
        );
        if (s.id === 5) {
          // A current from the lower channel carries the ferry. Fire brakes it.
          const flow = s.p[1].swim && s.p[1].grip;
          s.motion[j] = clamp(
            prev + (operator === 0 ? 0 : flow ? 0.014 : -0.006),
            0,
            1,
          );
        } else if (operator >= 0 || s.braked) {
          s.braked = true;
          const target = operator < 0 ? s.motion[j] : operator === 1 ? 1 : 0;
          s.motion[j] = prev + clamp(target - prev, -0.016, 0.016);
        }
      }
      // Return to the upper lock if the ice breaks before the duet.
      if (s.id === 4 && k === "lift") {
        const call = s.p.some(
          (p) => !p.down && p.grip && p.x > 10.3 && p.on >= 0,
        );
        s.motion[j] = clamp(prev + (call ? 0.012 : -0.009), 0, 1);
      }
      const d = s.motion[j] - prev;
      for (const p of [...s.p, s.box])
        if (
          p &&
          (p.on === j ||
            (k === "lift" &&
              d > 0 &&
              p.on >= 0 &&
              abs(p.y - y - dy * prev) < 0.03 &&
              p.x > x &&
              p.x < r))
        ) {
          p.x += d * dx;
          p.y += d * dy;
        }
    });
    s.n.forEach((n, j) => {
      if (!n.done && n.fill && s.t > n.cool)
        n.fill = Math.max(0, n.fill - 1 / 90);
      if (n.time && !--n.time && !n.done) n.bits = 0;
      const [k, x, y, link] = l.nodes[j];
      if (
        // Outside the forest these plates stamp permanent route seals.
        k === "plate" &&
        !n.done &&
        live(s, link) &&
        [s.box, ...s.p].some(
          (p) =>
            p &&
            !p.down &&
            !p.haul &&
            p.on >= 0 &&
            abs(p.x - x) < 0.82 &&
            abs(p.y - y) < 0.23 &&
            (s.mode === 0 || p === s.box || !s.box),
        )
      ) {
        n.at = s.t;
        n.done = true;
        burst(s, x, y, k);
      }
    });
  }
  function integrate(p, a, width, body) {
    // Subdivide only exceptional displacements. Ordinary ticks stay single-step.
    const steps = clamp(Math.ceil(Math.max(abs(p.v), abs(p.vy)) / 18), 1, 32);
    for (let n = 0; n < steps; n++)
      integrateStep(p, a, width, body, 60 * steps);
  }
  function integrateStep(p, a, width, body, hz) {
    const old = p.y;
    p.x += p.v / hz;
    p.y += p.vy / hz;
    p.on = -1;
    a.forEach(([x, r, h, k, gone], j) => {
      if (gone || p.x + width <= x || p.x - width >= r) return;
      if (
        (old >= h - 0.001 || (old >= h - 0.2 && p.vy >= -0.41)) &&
        p.y <= h &&
        p.vy <= 0
      ) {
        if (p.vy < -5) p.land = 10;
        p.y = h;
        p.on = j;
        p.vy = 0;
      } else if (
        !["lift", "swing", "bridge", "garden", "frozen", "floe"].includes(k)
      ) {
        const base = h - (k === "box" ? 1 : 0.46);
        if (old + body <= base + 0.001 && p.y + body >= base && p.vy > 0) {
          p.y = base - body;
          p.vy = 0;
        } else if (old < h - 0.01 && old + body > base + 0.01) {
          if (p.x - p.v / hz + width <= x + 0.001) {
            p.x = x - width;
            p.v = 0;
          } else if (p.x - p.v / hz - width >= r - 0.001) {
            p.x = r + width;
            p.v = 0;
          }
        }
      }
    });
  }
  // Kinematic surfaces move before the actor step. A rising deck must release
  // its rider at the underside of a solid ceiling, never push them through it.
  function separate(p, a) {
    const floor = a[p.on];
    if (
      p.down ||
      !floor ||
      !["lift", "bridge", "swing", "floe"].includes(floor[3])
    )
      return;
    for (const [x, r, h, k, off] of a) {
      if (
        off ||
        ["lift", "swing", "bridge", "garden", "frozen", "floe", "box"].includes(
          k,
        )
      )
        continue;
      const ceiling = h - 0.46 - 1.43;
      if (
        p.x + 0.24 <= x ||
        p.x - 0.24 >= r ||
        p.y >= h - 0.001 ||
        p.y <= ceiling + 0.001
      )
        continue;

      if (p.y - ceiling < 0.25 && floor[3] === "lift") {
        p.y = ceiling;
        p.vy = 0;
        p.on = -1;
        p.grace = 0;
        return;
      } else {
        p.x = p.x < (x + r) / 2 ? x - 0.24 : r + 0.24;
        p.v = 0;
      }
    }
  }
  function cargo(s, a, keys) {
    const b = s.box,
      l = layout(s);
    if (!b) return;
    const hands = s.p.filter(
      (p, i) =>
        !p.down &&
        !p.haul &&
        !p.hang &&
        p.on !== a.length &&
        abs(p.x - b.x) < 1.48 &&
        abs(p.y - b.y) < 1.2 &&
        keys[i] & 8,
    );
    for (const p of s.p) p.carry = hands.includes(p);
    if (hands.length && !b.held) burst(s, b.x, b.y, "carry");
    b.held = hands.length;
    const strength = hands.length >= 2 || !l.heavy || !s.mode;
    b.v +=
      (strength && hands.length
        ? hands.reduce(
            (sum, p) =>
              sum +
              (s.id < 2
                ? 3.4 *
                  (!!(keys[s.p.indexOf(p)] & 2) - !!(keys[s.p.indexOf(p)] & 1))
                : p.v),
            0,
          ) /
            hands.length -
          b.v
        : -b.v) * 0.24;
    b.vy =
      hands.length === 2
        ? clamp((Math.min(...hands.map((p) => p.y)) + 0.5 - b.y) * 10, -6, 6)
        : b.vy - 0.4;
    integrate(b, a, 0.48, 1);
    const { left, right } = bounds(l);
    b.x = clamp(b.x, left + 0.48, right - 0.48);
    if (b.y < -8)
      Object.assign(b, { x: l.box[0], y: l.box[1], v: 0, vy: 0, on: -1 });
    a.push([b.x - 0.5, b.x + 0.5, b.y + 1, "box"]);
  }
  function move(s, p, i, key, a) {
    if (s.arena && s.b.chill[i] > 132) {
      key = 0;
      p.v = p.buffer = 0;
    }
    const l = layout(s),
      mate = s.p[1 - i],
      jump = key & 4 && !(p.keys & 4),
      dir = !!(key & 2) - !!(key & 1);
    const tap = key & 8 && !(p.keys & 8);
    p.keys = key;

    for (const k of [
      "freeze",
      "recoil",
      "dash",
      "cd",
      "cast",
      "signal",
      "inv",
      "cold",
      "land",
      "grace",
      "buffer",
      "haul",
    ])
      if (p[k]) p[k]--;
    if (p.down) {
      p.grip = false;
      if (!--p.down) {
        s.deaths++;
        const home = s.check?.[i] || (s.b ? l.exit : l.spawn);
        delete p.safe;
        p.x = home[0] + (i ? 1 : -1) * 0.7;
        p.y = home[1];
        p.inv = 100;
        p.on = -1;
        p.swim = false;
      }
      return;
    }
    if (
      p.grip &&
      (mate.down || mate.vy < -4 || mate.hang) &&
      canPull(s, p, mate, a)
    ) {
      if (mate.down) s.rescues++;
      pull(s, p, mate);
    }
    if (p.haul) {
      // A rescuer jumping or taking a lift cannot tow the partner upwards.
      p.v = clamp((p.anchorX - p.x) * 8, -6, 6);
      p.vy = clamp((p.anchorY + 0.35 - p.y) * 9, -6, 14);
      integrate(p, a, 0.24, 1.43);
      if (p.haul === 1) p.v = p.vy = 0;
      return;
    }
    if (p.climb) p.climb--;
    if (p.hang) {
      p.hold = 0;
      // A grab can arrive a few snapshots after the jump edge. Keep the
      // climb intentional: hold toward the lip with jump, or tap jump again.
      if (jump || (dir === p.face && key & 4 && ++p.grabAge >= 6)) {
        p.climb = 20;
        p.vy = 9;
        p.v = p.face * 3;
        p.hang = 0;
      } else if (dir === -p.face || key & 64) {
        p.hang = 0;
        p.release = 16;
      } else return;
    }
    if (p.release) p.release--;

    const floor = a[p.on],
      slide = floor?.[3] === "ice" || floor?.[3] === "frozen";
    if (dir && !(key & 128)) p.face = dir;
    if (!s.arena) {
      if (key & 16) {
        if (!p.hold) p.jetAt = s.t + 13;
        p.hold = Math.min(90, (p.hold || 0) + 1);
        p.aimKey = key;
        if (p.hold === 50) burst(s, p.x, p.y + 1, i ? "pressure" : "kindle");
        if (!p.cd) shoot(s, p, i, key);
        else if (s.id >= 2 && s.t >= p.jetAt && p.cd > 4 && !p.recoil) {
          shoot(s, p, i, key, false, true);
          p.jetAt = s.t + 7;
        }
      } else {
        if (p.hold >= 50) shoot(s, p, i, p.aimKey, true);
        p.hold = 0;
      }
      if (
        s.gust &&
        abs(s.gust.x - p.x) < 1.45 &&
        p.y >= s.gust.y - 2.3 &&
        p.y < s.gust.y + 3.4
      )
        p.vy = Math.min(8, p.vy + 1.3);
    } else if (key & 16 && !p.cd) shoot(s, p, i, key);
    if (jump) p.buffer = 8;
    if (p.on >= 0 && !a[p.on]?.[4]) p.grace = 6;
    const before = p.swim;
    p.swim = false;
    for (let j = 0; j < l.pools.length; j++) {
      const [x, r, h, k, d] = pool(s, j);
      if (
        p.x < x ||
        p.x > r ||
        p.y >= h - 0.08 ||
        p.y < h - d - 0.15 ||
        (s.arena ? s.ice[j] : s.cells[j][cellAt(s, j, p.x)])
      )
        continue;
      if (k === "sand") {
        const damp = s.sand[j + "-" + cellAt(s, j, p.x)]?.wet > s.t;
        if (damp) p.v *= 0.8;
        else p.v -= 0.38;
      } else if ((k === "water") !== !!i) hurt(s, p);
      else if (i) {
        p.swim = true;
        p.v +=
          s.id < 2
            ? j === 0
              ? (s.flow - 0.5) * 0.25
              : 0
            : s.n.some(
                  (n, z) =>
                    n.done &&
                    l.nodes[z][0] === "wheel" &&
                    abs(l.nodes[z][1] - (x + r) / 2) < (r - x) / 2 + 2,
                )
              ? 0.24
              : -0.12;
      }
    }
    for (let j = 0; j < l.nodes.length; j++) {
      const [k, x, y, link] = l.nodes[j];
      if (
        k === "fire" &&
        i === 1 &&
        !s.n[j].done &&
        live(s, link) &&
        abs(x - p.x) < 0.56 &&
        abs(y - p.y - 1) < 1
      )
        hurt(s, p);
    }
    if (p.swim && abs(p.v) > 1 && s.t % 11 === 0)
      burst(s, p.x, p.y + 1.32, "splash");
    if (p.swim !== !!before) burst(s, p.x, p.y + 1, "splash");
    if (p.down || p.haul) return;
    p.v +=
      (dir * (p.cold ? 2 : p.carry ? 3.4 : p.swim ? 4.4 : 5.6) - p.v) *
      (slide ? (s.arena ? 0.14 : 0.045) : p.on >= 0 ? 0.45 : 0.22);
    // Double-tap grip on a continuous floor. No air speed or jump carry-over.
    if (
      !i &&
      !s.b &&
      tap &&
      dir &&
      !(key & 20) &&
      !p.carry &&
      !mate.haul &&
      supported(p, a) &&
      !p.spent &&
      s.t >= s.dashUntil
    ) {
      if (p.tapDir === dir && s.t - p.tapAt <= 16) {
        p.dash = 9;
        s.dashUntil = s.t + 120;
        burst(s, p.x, p.y + 0.45, "dash");
      }
      p.tapAt = s.t;
      p.tapDir = dir;
    }
    if (p.dash) {
      const end = p.x + p.tapDir * 0.23;
      if (
        dir !== p.tapDir ||
        !supported(p, a) ||
        p.buffer ||
        p.carry ||
        end < floor[0] + 0.24 ||
        end > floor[1] - 0.24
      ) {
        p.dash = 0;
        p.v = clamp(p.v, -5.6, 5.6);
      } else p.v = 13.8 * p.tapDir;
    }
    const boost =
      mate.grip &&
      supported(mate, a) &&
      supported(p, a) &&
      !p.spent &&
      abs(mate.x - p.x) < 1.18 &&
      abs(mate.y - p.y) < 1.6;
    if (p.buffer && (p.grace || p.swim || boost)) {
      if (boost) {
        burst(s, p.x, p.y, "land");
      }
      p.spent = true;
      p.rest = 0;
      p.vy = boost ? 14 : 11;
      p.buffer = p.grace = 0;
      p.on = -1;
    }
    if (p.swim && i && key & 8 && !(key & 4)) p.vy = Math.max(-4, p.vy - 0.35);
    if (p.swim && i && key & 16 && dir) p.v = clamp(p.v + dir * 0.44, -6, 6);
    if (p.swim && key & 4) p.vy = Math.max(p.vy, 5);
    if (
      cleared(s) &&
      l.wind?.some(
        ([x, r, h, link, limit]) =>
          (!limit || !s.n.every((n) => n.done) || p.y <= limit) &&
          p.x > x &&
          p.x < r &&
          p.y < h &&
          p.y >= -2 &&
          live(s, link),
      )
    )
      p.vy = Math.min(8, p.vy + 1);
    if (s.arena && C.wind(s, p.x) && p.grip && p.y < 6.6) {
      p.vy = Math.min(6, p.vy + 1.65);
      p.on = -1;
    }
    p.vy = Math.max(-17, p.vy - (p.swim ? 0.14 : 0.4));
    integrate(p, a, 0.24, 1.43);
    if (p.dash) p.v = clamp(p.v, -5.6, 5.6);
    if (
      p.on >= 0 &&
      ["brittle", "floe"].includes(a[p.on][3]) &&
      --s.crack[p.on] < -[100, 50, 24][s.mode]
    ) {
      s.crack[p.on] = 180;
      burst(s, p.x, p.y, "thaw");
    }
    if (!s.arena && p.vy < 0 && !p.release && dir && !p.swim)
      for (const [x, r, h, k, gone] of a) {
        const delta = dir > 0 ? x - p.x : p.x - r;
        if (
          !gone &&
          delta >= 0.2 &&
          delta < 0.37 &&
          abs(h - p.y - 1.3) < 0.18
        ) {
          p.hang = 1;
          p.grabAge = 0;
          p.face = dir;
          p.v = p.vy = 0;
          break;
        }
      }
    if (p.land === 10 && p.on >= 0)
      burst(s, p.x, p.y, a[p.on][3] === "frozen" ? "frost" : "land");
    if (s.id < 2 && p.on >= 0 && a[p.on]?.[3] === "frozen") {
      const [u, , , , , poolIndex] = a[p.on],
        [left, right] = l.pools[poolIndex];
      const cell = Math.round(
        ((u - left) * s.cells[poolIndex].length) / (right - left),
      );
      const cells = s.cells[poolIndex];
      cells[cell] = Math.max(0, cells[cell] - (p.land === 10 ? 24 : i ? 0 : 2));
    }
    if (s.arena) {
      const edge =
        s.id === 7 && !s.b.dead
          ? 10 - (5 * s.b.tide) / 160
          : s.id === 5 && !s.b.relay && !s.b.phase && !s.b.timers[0]
            ? 5
            : 11.65;
      p.x = clamp(p.x, -edge, edge);
      if (s.id === 7 && p.on === 0 && !s.b.dead && !s.b.wait)
        p.v -= (Math.sign(p.x) * s.b.tide) / 400;
      if (p.y > 9) {
        p.y = 9;
        p.vy = 0;
      }
    }
  }
  // The imprint belongs to the room. A completed physical action survives
  // a fall, while an unfinished pull loses tension when either end lets go.
  const trials = {
    2: [
      "Döküm rayı soğuk.",
      "Plakayı yükle. Sağdaki metali kızdırıp üç saniyede suyla döv.",
      "Su • Rayda annemin çekicinin izi var.",
    ],
    4: [
      "Vapurun kilidi iki ses bekliyor.",
      "Soldaki buza tek alev, ardından bir saniye içinde su.",
      "Ateş • Buzun altından bir düdük sesi geldi.",
    ],
    6: [
      "Kum saati adımlarınızı tartıyor.",
      "Kumu ateşle ısıt, aynı yere su tut. Camı kırılmadan geç.",
      "Su • Ayak izlerimiz artık silinmiyor.",
    ],
    8: [
      "Yelkenin dikişi görünmüyor.",
      "İlk akımın yanında karşılıklı atışları çarpıştır.",
      "Ateş • Sis eski hava yolunu çizdi.",
    ],
    10: [
      "İki kıyı aynı halata bağlı.",
      "İki alıcıyı çalıştır. Orta taşın zıt uçlarında Tut’u basılı tutun.",
      "Su • İskele, iki elimizi de hatırladı.",
    ],
  };
  const cleared = (s) => !trials[s.id] || !!s.imprint;
  function stamp(s, x, y) {
    if (cleared(s)) return;
    s.imprint = s.t;
    burst(s, x, y, "seal");
  }
  function relay(s, a) {
    if (s.b) return;
    // Signal from the upper deck steers a partner in the opposite updraft.
    if (s.id === 9) {
      s.vane = 0;
      for (const [i, p] of s.p.entries()) {
        const mate = s.p[1 - i];
        if (
          p.grip &&
          supported(p, a) &&
          p.y >= 4 &&
          mate.x * p.x < 0 &&
          !mate.down &&
          mate.on < 0 &&
          !mate.hang &&
          !mate.haul &&
          abs(mate.x) > 6 &&
          abs(mate.x) < 10 &&
          mate.y > 4 &&
          mate.y < 8
        ) {
          s.vane = Math.sign(p.x);
          mate.v = clamp(mate.v + s.vane * 0.72, -6, 6);
        }
      }
    }
    if (cleared(s)) return;
    if (s.id === 6) {
      for (const p of s.p)
        if (supported(p, a) && a[p.on][3] === "frozen") stamp(s, p.x, p.y);
    }
    if (s.id === 10 && live(s, "01")) {
      const [p, q] = s.p;
      const taut =
        p.x * q.x < 0 &&
        s.p.every(
          (v) => v.grip && supported(v, a) && v.on === 0 && abs(v.x) > 1.25,
        );
      s.tension = clamp(s.tension + (taut ? 1 : -2), 0, [24, 40, 56][s.mode]);
      if (s.tension === [24, 40, 56][s.mode]) stamp(s, 0, 1);
    }
  }
  function tick(s, keys) {
    if (s.won) return;
    s.t++;
    s.events = s.events.filter((e) => e.t > s.t - 36);
    const l = layout(s);
    const { left, right, top } = bounds(l);
    if (s.vapor && s.t - s.vapor.at >= 75) s.vapor = null;
    // Repair impossible snapshots before plates, attacks or exit tests can read them.
    for (const p of s.p) {
      if (
        ![p.x, p.y, p.v, p.vy].every(Number.isFinite) ||
        p.x < left ||
        p.x > right ||
        p.y > top + 0.5
      ) {
        const [x, y] = p.safe || l.spawn;
        Object.assign(p, {
          x,
          y,
          v: 0,
          vy: 0,
          on: -1,
          hang: 0,
          haul: 0,
          buffer: 0,
          grip: false,
          grace: 0,
          hold: 0,
          spent: true,
          rest: 0,
        });
      }
    }
    if (s.p.every((p) => p.down)) {
      for (const n of s.n) {
        if (!n.done) n.fill = 0;
        delete n.hot;
      }
      s.tension = 0;
      s.braked = false;
      s.mistUntil = 0;
      s.sand = {};
      s.vapor = s.gust = null;
      s.shots = [];
      s.duet = false;
      if (s.b && !s.b.dead) {
        for (const p of s.p) {
          delete p.safe;
          p.rest = p.hold = p.climb = p.release = 0;
          p.spent = true;
        }
      } else {
        const fresh = start(s.id, s.mode, s.room);
        s.deaths += 2;
        fresh.p.forEach((p, i) => {
          const home = s.check?.[i];
          if (home) [p.x, p.y] = home;
          p.inv = 75;
        });
        s.p = fresh.p;
        s.events = [];
        s.box = fresh.box;
        if (!s.b) {
          s.pressure = s.vent = 0;
          s.n.forEach((n) => {
            if (!n.done) n.time = n.bits = 0;
          });
        }
        s.ice = fresh.ice;
        s.cells = fresh.cells;
      }
    }
    machines(s);
    const a = terrain(s);
    cargo(s, a, keys);
    // Read both grips from the same tick, independent of seat order.
    s.p.forEach((p, i) => {
      p.grip = !!(keys[i] & 8) && !p.down && !(s.arena && s.b.chill[i] > 132);
    });
    s.p.forEach((p, i) => {
      separate(p, a);
      move(s, p, i, keys[i], a);
      separate(p, a);
      p.x = clamp(p.x, left + 0.2, right - 0.2);
      if (p.y > top) {
        p.y = top;
        p.vy = Math.min(0, p.vy);
      }
      if (p.y < -6) {
        p.inv = 0;
        hurt(s, p);
        p.y = -6;
        p.vy = 0;
      }
      if (supported(p, a)) {
        p.rest = Math.min(12, (p.rest || 0) + 1);
        if (p.rest === 12) {
          p.spent = false;
          const slab = l.slabs[p.on];
          if (
            slab &&
            !slab[4] &&
            !slab[5] &&
            !["rubble", "brittle", "floe"].includes(slab[3]) &&
            (!p.safe || p.safe[0] !== p.x || p.safe[1] !== p.y)
          )
            p.safe = [p.x, p.y];
        }
      } else {
        p.rest = 0;
        p.spent = true;
      }
    });
    relay(s, a);
    s.shots = s.shots.filter((q) => advance(s, q, a)).filter((q) => q.life > 0);
    if (s.clue) s.clue--;
    if (!s.secrets && l.relic && !(s.id === 0 && s.room === 0 && s.crack[9])) {
      const [u, v] = l.relic;
      const close = s.p.findIndex(
        (p) => !p.down && !p.haul && Math.hypot(p.x - u, p.y - v) < 1.12,
      );
      if (close >= 0) {
        const mate = s.p[1 - close];
        const pact = [
          mate.grip && mate.on >= 0,
          s.ice.some(Boolean),
          mate.cast > 0,
          mate.grip && Math.abs(mate.x - u) > 2,
          mate.on < 0,
          mate.cast > 0 && s.p[close].cast > 0,
        ];
        if (!mate.down && pact[l.world]) {
          s.secrets = 1;
          burst(s, u, v, "relic");
        } else s.clue = 100;
      }
    }
    if (s.id < 2) {
      if (!s.open) return;
    } else {
      if (!cleared(s) || !s.n.every((n) => n.done)) return;
      if (
        l.boss &&
        !s.arena &&
        s.p.every(
          (p) =>
            !p.down &&
            !p.haul &&
            !p.hang &&
            Math.hypot(p.x - l.exit[0], p.y - l.exit[1]) < 1.7,
        )
      ) {
        const { t, secrets, deaths, rescues } = s;
        Object.assign(s, start(s.id, s.mode, 1), {
          t,
          dashUntil: s.dashUntil,
          steamUntil: s.steamUntil,
          rescueUntil: s.rescueUntil,
          since: t,
          duet: false,
          secrets,
          deaths,
          rescues,
          clue: 0,
        });
        return;
      }
    }
    if (
      (!l.boss || s.b?.dead) &&
      s.p.every(
        (p) =>
          !p.down &&
          !p.haul &&
          !p.hang &&
          Math.hypot(p.x - l.exit[0], p.y - l.exit[1]) < 1.7,
      )
    ) {
      if (s.id < 2 && s.room + 1 < F.chapters[s.id].length) {
        const { t, secrets, deaths, rescues } = s;
        const rain =
          s.id === 0
            ? s.room === 0
              ? s.flow
              : s.rain
            : s.room === 1
              ? s.balance
              : s.rain;
        const memory = s.memory || s.secrets;
        Object.assign(s, start(s.id, s.mode, s.room + 1), {
          t,
          dashUntil: s.dashUntil,
          steamUntil: s.steamUntil,
          rescueUntil: s.rescueUntil,
          since: t,
          secrets,
          deaths,
          rescues,
          rain,
          memory,
          clue: 0,
        });
        return;
      }
      s.won = true;
      s.stars = 1 + Number(!s.deaths) + s.secrets;
    }
  }
  // Only capture room boundaries. Recreate actors, puzzles and films from
  // the canonical layout, never deserialize inputs or client-supplied physics.
  function checkpoint(s) {
    const { id, mode, room, t, deaths, rescues, secrets, rain, memory } = s;
    return {
      id,
      mode,
      room,
      t,
      deaths,
      rescues,
      secrets,
      rain,
      memory,
      dashUntil: s.dashUntil,
      steamUntil: s.steamUntil,
      rescueUntil: s.rescueUntil,
    };
  }
  function resume(id, mode, mark) {
    if (
      !mark ||
      mark.id !== id ||
      mark.mode !== mode ||
      !Number.isInteger(mark.room) ||
      mark.room < 1 ||
      mark.room > (id < 2 ? 4 : id % 2) ||
      ![mark.t, mark.deaths, mark.rescues, mark.secrets].every(
        (x) => Number.isSafeInteger(x) && x >= 0,
      ) ||
      mark.secrets > 1
    )
      return null;
    const s = start(id, mode, mark.room);
    for (const key of ["t", "deaths", "rescues", "secrets", "rain", "memory"])
      if (Number.isFinite(mark[key])) s[key] = mark[key];
    for (const [key, duration] of [
      ["dashUntil", 120],
      ["steamUntil", 360],
      ["rescueUntil", 180],
    ])
      if (Number.isSafeInteger(mark[key]))
        s[key] = clamp(mark[key], 0, s.t + duration);
    s.since = s.t;
    return s;
  }
  const api = {
    bounds,
    trials,
    cleared,
    checkpoint,
    resume,
    pool,
    layout,
    levels,
    worlds,
    guardians,
    chronicle,
    start,
    tick,
    progress,
    migrate,
    type,
    terrain,
    live,
    traits,
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Temple = api;
})(globalThis);
