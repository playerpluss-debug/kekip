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
    "Buzun içinde iki el izi var. Mühür, kardeşleri birbirinden korumak için vurulmuş.",
    "Kum saati geri akıyor. Hatırla… Yıldızı söndürmeseydiniz şehir yanacaktı.",
    "Bulutların ötesinde kayıp kalp hâlâ atıyor. İki ritmi de duyabiliyor musun?",
    "Tapınak bir kilit. Kardeşlerin ayırdığı güçleri bu defa birlikte taşıyın.",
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
        "Su • Dökümcü zırhını soğutuyor.",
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
        "Su • Ayaz diğer izi buzun altına sakladı.",
        "Buzu eritince kardeşlerin yeminini duyduk.",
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
        "Su • Kum Saati zamanı durdurup şehri kurtardı.",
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
        "Su • Kanatlara su taşıyorlar.",
        "Ateş • Rüzgârı tersine çevirebiliriz.",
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
        "Su • Şimşekkuş son yumurtasını ateşten korudu.",
        "Yuvada bir yıldız parçası var. Altıncı ses bizim.",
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
    return s.id < 2 ? F.layout(s) : levels[s.id];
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
      })),
      n: l.nodes.map(() => ({ done: false, bits: 0, time: 0 })),
      ice: l.pools.map(() => 0),
      cells: l.pools.map(([x, r]) =>
        id < 2 ? Array(Math.ceil((r - x) / 1.65)).fill(0) : [],
      ),
      motion: l.slabs.map(() => 0),
      crack: l.slabs.map(() => 0),
      box: l.box && { x: l.box[0], y: l.box[1], v: 0, vy: 0, on: -1 },
      shots: [],
      events: [],
      secrets: 0,
      deaths: 0,
      rescues: 0,
      won: false,
      stars: 0,
    };
    if (id < 2) F.init(s);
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
      s.id < 2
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
  function hurt(s, p) {
    if (p.inv || p.down) return;
    p.hold = 0;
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
  function react(s, j, i) {
    const l = layout(s),
      [k, x, y, link] = l.nodes[j],
      n = s.n[j];
    if (n.done || !live(s, link)) return;
    const need = traits[k];
    if (!need || !(need & (1 << i))) return;
    if (k === "mirror" && i !== Number(n.bits === 1)) return;
    n.bits |= 1 << i;
    n.time = [900, 400, 165][s.mode];
    if (n.bits === need) {
      if (k === "steam")
        for (const p of s.p)
          if (abs(x - p.x) < 1.6 && abs(y - p.y) < 1.2) p.vy = 8;

      n.done = true;
      n.at = s.t;
      burst(s, x, y, k);
      if (k === "charge")
        s.crack.forEach((_, a) => {
          if (l.slabs[a][3] === "rubble") s.crack[a] = 1e9;
        });
    }
  }
  function shoot(s, p, i, key, blast = false) {
    const angle =
      key & 128
        ? ((key >>> 8) * Math.PI) / 128
        : Math.atan2(!!(key & 64) - !!(key & 32), p.face);
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    if (abs(dx) > 0.01) p.face = Math.sign(dx);
    p.ax = dx;
    p.ay = dy;
    p.cd = i ? 21 : 25;
    const stream = s.id < 2 && p.hold > 12 && !blast;
    const speed = s.id >= 2 ? 13 : blast ? 16 : i ? 15 : stream ? 10 : 22;
    if (s.id < 2) p.cd = blast ? 23 : stream ? 4 : i ? 13 : 12;
    p.cast = 14;
    s.shots.push({
      i,
      x: p.x + 0.35 * dx,
      y: p.y + 1 + 0.3 * dy,
      v: dx * speed,
      vy: dy * speed,
      stream,
      blast,
      life: s.id >= 2 ? 67 : stream ? (i ? 32 : 33) : i ? 48 : 42,
    });
  }
  function detonate(s, q) {
    const { x, y } = q;
    layout(s).nodes.forEach(([, cx, cy], j) => {
      if (Math.hypot(x - cx, y - cy) < 2.45) F.impact(s, j, q, burst);
    });
    burst(s, x, y, "blast");
    return false;
  }
  function advance(s, q, a) {
    const l = layout(s),
      { i } = q;
    if (--q.life <= 0) return q.blast && q.life === 0 ? detonate(s, q) : false;
    if (i === 1 && s.id < 2) q.vy -= 0.087;
    for (let step = 0; step < 3; step++) {
      q.x += q.v / 180;
      q.y += q.vy / 180;
      const { x, y } = q;
      if (i === 2) {
        for (const p of s.p)
          if (Math.hypot(p.x - x, p.y + 0.8 - y) < 0.8) {
            hurt(s, p);
            if (s.b?.style === 2) p.cold = 68;
            return false;
          }
      } else {
        if (s.id === 1 && s.b && F.heart(s, q, burst)) return false;
        const other = s.shots.find(
          (z) =>
            z.i === 1 - i && z.life > 0 && Math.hypot(z.x - x, z.y - y) < 0.35,
        );
        if (other) {
          other.life = 0;
          if (s.id < 2) s.gust = { x, y, life: 82 };
          burst(s, x, y, "steam");
          for (const p of s.p)
            if (
              (s.id >= 2 || y < 8) &&
              abs(p.x - x) < 1.8 &&
              abs(p.y - y) < 2.3
            )
              p.vy = 12;
          return false;
        }
        if (s.id >= 2 && hitBoss(s, q)) return false;
        if (
          s.b?.hp &&
          s.b.slag &&
          i === 1 &&
          abs(x - s.b.sx) < 1.7 &&
          abs(y - s.b.sy) < 0.63
        ) {
          s.b.slag = 0;
          s.b.stun = 50;
          burst(s, x, y, "obsidian");
          return false;
        }
        for (let j = 0; j < l.nodes.length; j++) {
          const [k, u, v, link] = l.nodes[j];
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
            if (q.blast) return detonate(s, q);
            F.impact(s, j, q, burst);
            return false;
          }
          if (
            !s.n[j].done &&
            live(s, link) &&
            traits[k] &&
            Math.hypot(x - u, y - v) < 0.79
          ) {
            react(s, j, i);
            burst(s, x, y, i ? "splash" : "spark");
            return false;
          }
        }
        for (let j = 0; j < l.pools.length; j++) {
          const [u, r, h, k, d] = pool(s, j);
          if (x > u && x < r && y < h + 0.19 && y > h - d && k !== "sand") {
            if (s.id < 2) {
              if (i && y < h - 0.35 && k === "water") continue;
              const cell = Math.floor(
                ((x - u) * Math.ceil((r - u) / 1.65)) / (r - u),
              );
              if (!i && !s.cells[j][cell] && k === "lava") continue;
              s.cells[j][cell] = i ? [550, 340, 210][s.mode] : 0;
              s.ice[j] = s.cells[j].reduce((m, v) => Math.max(m, v || 0), 0);
              if (!i && k === "water") s.gust = { x, y: h, life: 75 };
            } else {
              if (!i && k === "lava" && !s.ice[j]) continue;
              s.ice[j] = i ? [600, 390, 220][s.mode] : 0;
            }
            burst(s, x, h, i ? (k === "lava" ? "obsidian" : "frost") : "steam");
            return false;
          }
        }
      }
      if (
        a.some(
          ([u, r, h, k, gone]) =>
            !gone && x >= u && x <= r && y < h && y > h - 0.47,
        )
      ) {
        if (q.blast) return detonate(s, q);
        burst(s, x, y, i === 1 ? "splash" : "spark");
        return false;
      }
    }
    return true;
  }
  function machines(s) {
    const l = layout(s);
    if (s.id < 2) {
      F.update(s, burst, hurt);
      s.cells.forEach((cells, j) => {
        cells.forEach((v, k) => {
          if (v) cells[k]--;
        });
        s.ice[j] = cells.reduce((m, v) => Math.max(m, v || 0), 0);
      });
      return;
    }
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
      if (k === "lift") s.motion[j] = clamp((s.motion[j] - 0.07) / 0.86, 0, 1);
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
    s.ice.forEach((n, j) => {
      if (n) {
        if (n === 1) burst(s, l.pools[j][0], l.pools[j][2], "thaw");
        s.ice[j]--;
      }
    });
    s.n.forEach((n, j) => {
      if (n.time && !--n.time && !n.done) n.bits = 0;
      const [k, x, y, link] = l.nodes[j];
      if (
        k === "plate" &&
        !n.done &&
        live(s, link) &&
        [s.box, ...s.p].some(
          (p) =>
            p &&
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
    const old = p.y;
    p.x += p.v / 60;
    p.y += p.vy / 60;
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
      } else if (!["lift", "swing", "bridge", "garden", "frozen"].includes(k)) {
        const base = h - (k === "box" ? 1 : 0.46);
        if (old + body <= base + 0.001 && p.y + body >= base && p.vy > 0) {
          p.y = base - body;
          p.vy = 0;
        } else if (old < h - 0.01 && old + body > base + 0.01) {
          if (p.x - p.v / 60 + width <= x + 0.001) {
            p.x = x - width;
            p.v = 0;
          } else if (p.x - p.v / 60 - width >= r - 0.001) {
            p.x = r + width;
            p.v = 0;
          }
        }
      }
    });
  }
  function cargo(s, a, keys) {
    const b = s.box,
      l = layout(s);
    if (!b) return;
    const hands = s.p.filter(
      (p, i) =>
        !p.down && abs(p.x - b.x) < 1.48 && abs(p.y - b.y) < 1.2 && keys[i] & 8,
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
    if (b.y < -8) Object.assign(b, { x: l.box[0], y: l.box[1], v: 0, vy: 0 });
    a.push([b.x - 0.5, b.x + 0.5, b.y + 1, "box"]);
  }
  function move(s, p, i, key, a) {
    const l = layout(s),
      mate = s.p[1 - i],
      jump = key & 4 && !(p.keys & 4),
      dir = !!(key & 2) - !!(key & 1);
    p.keys = key;
    p.grip = !!(key & 8);
    for (const k of [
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
      if (!--p.down) {
        s.deaths++;
        const home = s.check?.[i] || (s.b ? l.exit : l.spawn);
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
      !mate.haul &&
      abs(mate.x - p.x) < 1.85 &&
      mate.y < p.y + 0.6 &&
      mate.y > p.y - (3.5 - s.mode * 0.5) &&
      (mate.down || mate.vy < -4 || mate.hang)
    ) {
      if (mate.down) s.rescues++;
      mate.down = mate.hang = 0;
      mate.haul = 28;
      mate.inv = 100;
      burst(s, p.x, p.y, "rescue");
    }
    if (p.haul) {
      p.v = clamp((mate.x - p.x) * 6, -6, 6);
      p.vy = (mate.y + 0.65 - p.y) * 7;
      integrate(p, a, 0.24, 1.43);
      return;
    }
    if (p.climb) p.climb--;
    if (p.hang) {
      if (jump) {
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
    if (s.id < 2) {
      if (key & 16) {
        p.hold = Math.min(90, (p.hold || 0) + 1);
        p.aimKey = key;
        if (!p.cd) shoot(s, p, i, key);
      } else {
        if (!i && p.hold >= 50) shoot(s, p, i, p.aimKey, true);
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
    if (p.on >= 0) p.grace = 6;
    const before = p.swim;
    p.swim = false;
    for (let j = 0; j < l.pools.length; j++) {
      const [x, r, h, k, d] = pool(s, j);
      if (
        p.x < x ||
        p.x > r ||
        p.y >= h - 0.08 ||
        p.y < h - d - 0.15 ||
        (s.id >= 2 && s.ice[j])
      )
        continue;
      if (k === "sand") p.v -= 0.38;
      else if ((k === "water") !== !!i) hurt(s, p);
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
    if (
      s.b?.hp &&
      s.b.slag &&
      i &&
      abs(p.x - s.b.sx) < 1.6 &&
      abs(p.y - s.b.sy) < 0.21
    )
      hurt(s, p);
    if (p.down) return;
    p.v +=
      (dir * (p.cold ? 2 : p.carry ? 3.4 : p.swim ? 4.4 : 5.6) - p.v) *
      (slide ? 0.045 : p.on >= 0 ? 0.45 : 0.22);
    const boost =
      mate.grip &&
      !mate.down &&
      abs(mate.x - p.x) < 1.18 &&
      abs(mate.y - p.y) < 1.6;
    if (p.buffer && (p.grace || p.swim || boost)) {
      p.vy = boost ? 14 : 11;
      p.buffer = p.grace = 0;
      p.on = -1;
    }
    if (p.swim && key & 4) p.vy = Math.max(p.vy, 5);
    if (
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
    p.vy = Math.max(-17, p.vy - (p.swim ? 0.14 : 0.4));
    integrate(p, a, 0.24, 1.43);
    if (
      p.on >= 0 &&
      a[p.on][3] === "brittle" &&
      --s.crack[p.on] < -[100, 50, 24][s.mode]
    ) {
      s.crack[p.on] = 180;
      burst(s, p.x, p.y, "thaw");
    }
    if (p.vy < 0 && !p.release && dir && !p.swim)
      for (const [x, r, h, k, gone] of a) {
        const delta = dir > 0 ? x - p.x : p.x - r;
        if (
          !gone &&
          delta >= 0.2 &&
          delta < 0.37 &&
          abs(h - p.y - 1.3) < 0.18
        ) {
          p.hang = 1;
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
    if (s.id < 2 && p.y > 14) {
      p.y = 14;
      p.vy = Math.min(p.vy, 0);
    }
    if (p.y < Math.min(-6, l.spawn[1] - 7)) hurt(s, p);
  }
  // Each exposed core changes polarity on impact. A warning locks the target
  // before the attack, so moving after the cue always works.
  function hitBoss(s, q) {
    const b = s.b;
    if (!b || !b.hp || b.age < 55 || Math.hypot(q.x - b.x, q.y - b.y) > 0.89)
      return false;
    if (b.need === q.i && !b.stun) {
      if (b.armor > 0) {
        b.armor--;
        burst(s, b.x, b.y, "thaw");
        b.stun = 10;
        return true;
      }
      b.hp--;
      b.stun = 18;
      b.need ^= 1;
      burst(s, b.x, b.y, b.hp ? "shock" : "charge");
      if (!b.hp) {
        b.fall = s.t;
        s.shots.forEach((v) => {
          if (v.i === 2) v.life = 0;
        });
      }
    } else burst(s, q.x, q.y, "spark");
    return true;
  }
  function bossTick(s) {
    const l = layout(s),
      w = l.world,
      [cx, cy] = l.exit;
    if (!s.b) {
      if (!s.p.every((p) => Math.abs(p.y - cy) < 3 && Math.abs(p.x - cx) < 8))
        return;
      const max = [8, 10, 10, 12, 12, 16][w] + s.mode * 2;
      s.b = {
        x: cx,
        y: cy + 2,
        max,
        hp: max,
        need: w % 2,
        age: 0,
        stun: 0,
        wait: 105,
        round: 0,
        phase: 0,
      };
    }
    const b = s.b;
    if (!b.hp) {
      b.dead = s.t - b.fall > 80;
      return;
    }
    if (b.stun) b.stun--;
    const phase = Math.min(2, Math.floor((1 - b.hp / b.max) * 3));
    if (phase !== b.phase) {
      b.phase = phase;
      b.armor = w === 2 ? 1 + phase : w === 5 ? 2 : 0;
      b.stun = 32;
      burst(s, b.x, b.y, "phase");
    }
    if (b.root) b.root--;
    if (b.slag) b.slag--;
    b.age++;
    const t = (b.orbit = (b.orbit || 0) + 1 / (53 - b.phase * 6)),
      style = w === 5 ? b.round % 5 : w;
    b.style = style;
    b.x = cx + [3, 2, 3.3, 2.7, 4][style] * Math.sin(t);
    b.y =
      cy + 1.45 + [0.46, 0.37, 1.36, 0.68, 1.62][style] * Math.cos(t * 1.65);
    if (style === 4) b.y = Math.max(cy + 1, b.y + 1);
    if (b.wait > 0) {
      if (--b.wait === 0) {
        const v = s.p[(b.round + b.need) % 2];
        b.tx = v.x + v.v * 0.16;
        b.ty = v.y;
        b.warn = 62 - s.mode * 10 - b.phase * 6;
        burst(s, b.tx, b.ty, "warning");
      }
      return;
    }
    if (b.warn > 0) {
      if (!--b.warn) {
        b.attack = 30 + b.phase * 7;
        if (style === 0) {
          b.root = 175;
          b.rx = b.tx;
          b.ry = cy;
        }
        if (style === 1) {
          b.slag = 160;
          b.sx = b.tx;
          b.sy = cy;
        }
        if (style === 2)
          for (let j = 0; j < l.slabs.length; j++)
            if (l.slabs[j][3] === "brittle") s.crack[j] = 160;
        burst(
          s,
          b.tx,
          b.ty,
          ["vine", "charge", "frost", "sand", "bolt"][style],
        );
        if (style === 2 || style === 1 || b.phase === 2) {
          const angle = Math.atan2(b.ty + 0.7 - b.y, b.tx - b.x);
          for (let j = -b.phase; j <= b.phase; j++)
            s.shots.push({
              x: b.x,
              y: b.y,
              i: 2,
              v: Math.cos(angle + j * 0.46) * 6,
              vy: Math.sin(angle + j * 0.46) * 6,
              life: 150,
            });
        }
      }
      return;
    }
    if (style === 3) b.tx += (b.round % 2 ? 1 : -1) * 0.058;
    if (style === 4) {
      b.x += (b.tx - b.x) * Math.sin((Math.PI * b.attack) / (30 + b.phase * 7));
      b.y = cy + 1 + abs(b.attack - 15) * 0.1;
    }
    for (const p of s.p) {
      const dx = abs(p.x - b.tx),
        dy = p.y - b.ty;
      if (style === 3 && dx < 5) p.v += Math.sign(b.tx - p.x) * 1.8;
      if (style === 4 && dx < 5) p.v += Math.sign(p.x - b.tx) * 1.1;
      if (style === 2 && dx < 2) p.cold = 80;
      if (style === 1 && p === s.p[0]) continue;
      if (
        dx < (style === 1 ? 2 : 1.04) &&
        dy >= -1 &&
        dy < [1.6, 0.8, 0.46, 6, 8][style]
      )
        hurt(s, p);
    }
    if (!--b.attack) {
      b.round++;
      b.wait = 85 - 15 * b.phase - s.mode * 9;
    }
  }
  function tick(s, keys) {
    if (s.won) return;
    s.t++;
    s.events = s.events.filter((e) => e.t > s.t - 36);
    const l = layout(s);
    machines(s);
    const a = terrain(s);
    cargo(s, a, keys);
    s.p.forEach((p, i) => move(s, p, i, keys[i], a));
    s.shots = s.shots.filter((q) => advance(s, q, a)).filter((q) => q.life > 0);
    if (!s.secrets && l.relic && !(s.id === 0 && s.room === 0 && s.crack[9])) {
      const [u, v] = l.relic;
      const close = s.p.findIndex(
        (p) => !p.down && Math.hypot(p.x - u, p.y - v) < 1.12,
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
      if (s.clue) s.clue--;
    }
    if (s.id < 2) {
      for (const p of s.p) p.x = clamp(p.x, -11.8, 11.8);
      if (!s.open) return;
    } else {
      if (!s.n.every((n) => n.done)) return;
      if (l.boss) bossTick(s);
    }
    if (
      (!l.boss || s.b?.dead) &&
      s.p.every(
        (p) => !p.down && Math.hypot(p.x - l.exit[0], p.y - l.exit[1]) < 1.7,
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
  const api = {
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
