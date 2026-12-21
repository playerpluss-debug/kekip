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
    "İlk yağmurda iki kardeş bir yıldızı söndürdü. Şimdi küllerinden orman büyüyor.",
    "Dökümhanede yıldızın kabuğu hâlâ sıcak. Kalbi altı parçaya kim ayırdı?",
    "Buzun içinde iki el izi var. Mühür, kardeşleri birbirinden korumak için vurulmuş.",
    "Kum saati geri akıyor. Hatırla… Yıldızı söndürmeseydiniz şehir yanacaktı.",
    "Bulutların ötesinde kayıp kalp hâlâ atıyor. İki ritmi de duyabiliyor musun?",
    "Tapınak bir kilit. Kardeşlerin ayırdığı güçleri bu defa birlikte taşıyın.",
  ];
  const levels = [
    [
      "İlk Yağmur",
      "torch vine douse plate river wheel root stream steam prism",
    ],
    [
      "Uyuyan Koruluk",
      "root river vine cargo mist spring plate douse steam hunt",
    ],
    [
      "Cüruf Ocağı",
      "lava cargo forge tide shock smelt cart obsidian steam forge",
    ],
    [
      "Kül Yürüyüşü",
      "smelt forge obsidian tide cargo lava shock spring steam hunt",
    ],
    [
      "Çatlayan Göl",
      "melt ice frost brittle prism stream steam melt spring brittle portal",
    ],
    [
      "Kırağı Nöbeti",
      "brittle frost mist melt river prism ice portal shock frost hunt",
    ],
    [
      "Gölge Takvimi",
      "mirror clock prism buried cart portal pendulum shock clock mirror",
    ],
    [
      "Güneşin Borcu",
      "buried pendulum mirror cargo clock portal prism mist spring hunt",
    ],
    [
      "Göğe Açılan Kapı",
      "wind vine sail spring pendulum steam turbine wind portal sail",
    ],
    [
      "Fırtına Gözü",
      "turbine mist wind pendulum sail portal spring vine steam wind hunt",
    ],
    [
      "Kırık Yıldız",
      "river lava obsidian frost buried mirror cargo turbine wind clock prism portal",
    ],
    [
      "Tek Kalp",
      "smelt brittle portal sail root shock mist pendulum tide prism steam obsidian hunt",
    ],
  ].map(([name, seq], i) => ({
    name,
    seq: seq.split(" "),
    world: i >> 1,
    boss: !!(i % 2),
    goal: seq.split(" ").length * 15 + (i % 2 ? 55 : 15),
  }));
  // V1 rows and records are retained. Legacy progress unlocks routes, never V2 times.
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
    return current;
  }
  const hints = {
    douse: "Su atışıyla karşıdaki yangını söndür",
    root: "Ateş kökü açsın, Su tohumu sulasın",
    smelt: "Su ocağı soğutsun, Ateş kalıbı patlatsın",
    spring: "Biri sol kolu tutsun, diğeri karşıya sıçrasın",
    cargo: "Yüke yanaşın, ikiniz de tutup sağa taşıyın",
    brittle: "Çatlak buzu geçin • Durursanız kırılır",
    buried: "Alt dehlize inip iki mührü birlikte tutun",
    turbine: "Yelkene su püskürt, karşı kolu Ateş sabitlesin",
    hunt: "Muhafızın zayıf noktasını vurun",
    torch: "Ateş • Karşıdaki fitile ateş at",
    wheel: "Su atışıyla çarkı döndür",
    plate: "Biriniz plakada dururken diğeri karşı kolu çeksin",
    stream: "Su • çarkı çalıştır, salı bekle",
    river: "Su • Dal, alttaki vanayı tut ve kıyıya yüz",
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
    melt: "Ateş atışıyla buz duvarını erit",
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
      cd: 0,
      swim: false,
      land: 0,
      hang: 0,
      haul: 0,
    }));
    return {
      id,
      mode,
      p,
      t: 0,
      age: 0,
      lift: 0,
      bond: 0,
      shots: [],
      impact: null,
      seal: 0,
      hp: 3,
      hurt: 0,
      mark: 0,
      crack: 0,
      valve: false,
      exit: 0,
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
  // A shared landing connects successive landmarks. Numbers are terrace heights.
  const paths = [
    ["120", "210", "1210", "01210", "110", "1010", "12321", "210", "1210"],
    ["1210", "21210", "120", "12321", "101", "210", "123210", "120", "1010"],
    ["1010", "010", "12121", "12321", "210", "012", "1210", "101", "210"],
    ["121", "01210", "120", "10121", "212", "1010", "12321", "210", "1210"],
    [
      "1210",
      "1010",
      "210",
      "01210",
      "12321",
      "101",
      "210",
      "01210",
      "121",
      "123210",
    ],
    [
      "012",
      "12121",
      "1010",
      "120",
      "210",
      "1210",
      "10121",
      "12321",
      "1010",
      "1210",
    ],
    ["1010", "210", "101", "01210", "120", "10121", "210", "12321", "1210"],
    ["210", "1010", "12321", "121", "012", "1210", "10121", "101", "123210"],
    ["12321", "1010", "1210", "212", "120", "01210", "12321", "101", "1210"],
    [
      "12121",
      "123210",
      "210",
      "012",
      "1210",
      "101",
      "12321",
      "210",
      "1010",
      "12321",
    ],
    [
      "101",
      "12321",
      "1210",
      "10121",
      "123210",
      "120",
      "210",
      "121",
      "01210",
      "101",
      "1210",
    ],
    [
      "12321",
      "01210",
      "121",
      "210",
      "1010",
      "12121",
      "123210",
      "120",
      "10121",
      "210",
      "12321",
      "1210",
    ],
  ];
  // Paired routes above and below the aqueduct. The lower switch lifts its rider.
  function fork(s) {
    const row = paths[s.id][s.segment];
    if (!row || row.length < 4) return -1;
    return (s.id + s.segment + Number(s.mode === 2)) % 2;
  }
  function path(s) {
    const seq = paths[s.id][s.segment] || "",
      h = boost[type(s)] || 0;
    return Array.from(seq, (c, j) => [18.1 + j * 4.25, h + Number(c) * 0.69]);
  }
  function end(s) {
    const a = path(s);
    return a.length ? a.at(-1)[0] + 4.25 : 13;
  }
  function connected(s) {
    const k = type(s);
    return (
      (!(k in ranged) || s.active || s.latched) &&
      (s.latched ||
        ![
          "river",
          "lava",
          "plate",
          "sail",
          "spring",
          "turbine",
          "cargo",
          "buried",
        ].includes(k))
    );
  }
  function terrain(s) {
    const k = type(s),
      u = s.age * dt,
      open = s.active > 0 || s.latched,
      h = boost[k] || 0;
    const a = [
      [-2, 3, 0],
      [11, 15.6, h],
    ];
    function step(x, y, w = 2) {
      a.push([x - w / 2, x + w / 2, y]);
    }
    switch (k) {
      case "hunt":
        step(7, 0, 8);
        step(4, 1.4, 2.6);
        step(10, 1.4, 2.6);
        break;
      case "buried":
        step(4.5, -1.2, 3);
        step(7, -2.25, 3);
        step(9.7, -1.2, 2.65);
        break;
      case "cargo":
        step(7, 0, 8);
        break;
      case "brittle":
        if (s.crack < 80 || s.crack > 200) step(7, 0, 8);
        break;
      case "spring":
        if (s.latched) step(7, 0, 8);
        else step(7, 1.25, 3.4);
        break;
      case "river":
        step(7, -1.85, 8);
        break;
      case "turbine":
        step(open ? 7 + 2.45 * Math.sin(u * 1.42) : 4.55, 0, 3.7);
        break;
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
    if (s.latched && ["lava", "river", "portal"].includes(k)) step(7, 0, 8);
    // A side trail opens when one partner holds the rune at the rear.
    if (s.trail) {
      step(-3.65, 1.12, 2.4);
      step(-6.65, 2.28, 2.5);
    }
    const steps = path(s);
    if (steps.length) {
      for (const [x, y] of steps) {
        if (fork(s) !== -1 && x === 18.1) {
          step(x, h + 1.25, 3.24);
          step(x, h - 1.22 + Math.min(1.55, s.lift || 0), 4.65);
        } else step(x, y, 3.12);
      }
      const edge = end(s);
      a.push([edge - 2, edge + 3, h]);
    }
    return a;
  }
  const dual = ["steam", "shock", "obsidian", "mist", "prism", "portal"];
  const timed = { mist: 320, clock: 245, obsidian: 350, frost: 360 };
  function hazard(s) {
    const w = levels[s.id].world,
      attack = w === 5 ? (3 - s.hp) % 5 : w,
      period = 238 - w * 6 - (3 - s.hp) * 16 - s.mode * 24,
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
    if (s.mode === 2 && zones.length < 3) zones.push(14 - zones[0]);
    return {
      warning: phase >= period - 78,
      hit,
      x,
      zones,
      attack,
      radius: [0.83, 0.76, 0.55, 0.88, 1.12][attack],
    };
  }

  const guardians = [
    "Kök Ana",
    "Dökümcü",
    "Ayaz",
    "Kum Saati",
    "Şimşekkuş",
    "İlk Kıvılcım",
  ];
  const ranged = {
    torch: 0,
    douse: 1,
    wheel: 1,
    melt: 0,
    turbine: 1,
    root: 0,
    smelt: 1,
  };
  const phase = (s) => 3 - s.hp;
  function counter(s) {
    const w = levels[s.id].world,
      n = phase(s);
    return [
      [
        [2, 10],
        [10, 4],
        [4, 12],
      ],
      [
        [4, 12],
        [12, 2],
        [2, 10],
      ],
      [
        [2, 4],
        [4, 10],
        [10, 12],
      ],
      [
        [12, 2],
        [4, 12],
        [10, 4],
      ],
      [
        [4, 10],
        [12, 4],
        [2, 10],
      ],
      [
        [2, 12],
        [10, 4],
        [4, 10],
      ],
    ][w][Math.min(n, 2)];
  }
  function target(s) {
    const k = type(s);
    if (k === "hunt") return [7, 3.12];
    return [k === "melt" ? 7 : 6, 1.3];
  }
  function shotHit(s, i) {
    const k = type(s),
      w = levels[s.id].world;
    s.impact = { i, t: s.t, pos: target(s) };
    if (k === "hunt") {
      if (!s.hp || s.hurt || s.p[i].down || hazard(s).hit) return;
      const j = 1 - i,
        friend = s.p[j];
      const supported =
        Math.abs(friend.x - counter(s)[j]) < 1.13 &&
        friend.keys & 8 &&
        !friend.down &&
        friend.on >= 0;
      const elevated = s.p[i].y > 1.15;
      const ready = [
        i === 0 && supported, // tether the roots
        i === 1 && supported && s.heat >= 30, // vent the boiler
        i === 0 && s.seal > 0, // break the frozen shield
        supported && i === phase(s) % 2, // alternating mirror
        elevated && supported && i === 1, // shoot the wings from a perch
        s.seal > 0 && s.mark !== i,
      ][w];
      if (w === 2 && i === 1) {
        s.seal = 260 - s.mode * 45;
        return;
      }
      if (w === 5 && !s.seal) {
        s.seal = 130 - s.mode * 30;
        s.mark = i;
        return;
      }
      if (ready) {
        s.hp--;
        s.heat = 0;
        s.hurt = 78;
        s.seal = 0;
        s.mark = 0;
      }
      return;
    }
    if (!(k in ranged)) return;
    if (["root", "smelt"].includes(k)) {
      if (!s.seal && i === ranged[k]) s.seal = 245 - 50 * s.mode;
      else if (s.seal && i !== ranged[k]) s.active = 99999;
    } else if (i === ranged[k]) s.active = 99999;
  }
  function shoot(s, v, i) {
    const [x, y] = target(s),
      dx = x - v.x;
    if (v.cd || v.down || v.haul) return;
    v.cd = i ? 21 : 32;
    v.cast = 18;
    const aim = type(s) === "hunt" || type(s) in ranged;
    if (aim && Math.abs(dx) < 7.6) v.face = dx < 0 ? -1 : 1;
    const n = Math.ceil((aim ? Math.min(7.6, Math.abs(dx)) : 6) * 5) + 1;
    s.shots.push({
      x: v.x,
      y: v.y + 1.15,
      i,
      n,
      a: 0,
      to: aim && Math.abs(dx) < 7.6 ? x : v.x + v.face * 6,
      ty: aim ? y : v.y + 0.6,
      hit:
        aim &&
        Math.abs(dx) < 7.6 &&
        (type(s) !== "hunt" || Math.abs(v.x - counter(s)[i]) < 1.12),
    });
  }
  function project(q) {
    const u = Math.min(1, q.a / q.n);
    return [
      q.x + (q.to - q.x) * u,
      q.y + (q.ty - q.y) * u + Math.sin(Math.PI * u) * (q.i ? 0.78 : 0.34),
    ];
  }
  function tick(s, inputs) {
    if (s.won) return;
    const l = levels[s.id],
      k = type(s),
      p = s.p;
    s.t++;
    s.age++;
    if (s.active > 0 && s.active !== 99999) s.active--;
    if (s.seal) s.seal--;
    if (s.hurt) s.hurt--;
    if (k === "hunt" && l.world === 1) {
      const v = p[0];
      s.heat =
        !v.down && Math.abs(v.x - counter(s)[0]) < 1.1 && v.keys & 8
          ? Math.min(45, (s.heat || 0) + 1)
          : 0;
    }
    if (s.crack && ++s.crack > 210) s.crack = 0;
    s.shots = s.shots.filter((q) => {
      if (++q.a < q.n) return true;
      if (q.hit) shotHit(s, q.i);
      return false;
    });
    const at = (v, x) => !v.down && Math.abs(v.x - x) < 1.25 && v.on >= 0;
    p.forEach((v, i) => {
      const b = inputs[i] & 31;
      if (b & 4 && !(v.keys & 4)) v.buffer = 9;
      v.pressed = !!(b & 8 && !(v.keys & 8));
      v.keys = b;
      if (v.cd) v.cd--;
      if (v.land) v.land--;
      if (b & 16) shoot(s, v, i);
      if (v.signal > 0) v.signal--;
      if (v.cast > 0) v.cast--;
      v.grip = b & 8 && !v.down ? 14 : Math.max(0, (v.grip || 0) - 1);
      if (v.grip) v.cast = 12;
    });
    const [f, w] = p;
    const using = (v, x) => at(v, x) && v.grip > 0;
    if (
      k === "cargo" &&
      !s.latched &&
      p.every((v) => using(v, s.cart) && !v.down)
    ) {
      s.cart = Math.min(10, Math.max(1, s.cart + Math.min(f.v, w.v) * dt));
      if (s.cart >= 9.85) s.latched = true;
    }
    if (k === "buried" && using(f, 5) && using(w, 9)) s.latched = true;
    if (k === "spring" && p.some((v) => using(v, 1.3))) s.active = 100;
    if (k === "river" && w.y < -0.82 && Math.abs(w.x - 7) < 1.5 && w.keys & 8)
      s.valve = true;
    if (k === "cart" && p.some((v) => using(v, s.cart)))
      s.cart = Math.min(
        3,
        Math.max(
          1,
          s.cart + p.reduce((n, v) => n + (using(v, s.cart) ? v.v * dt : 0), 0),
        ),
      );
    if (k === "mirror" && at(f, 2) && f.pressed)
      s.turn = Math.min(3 + s.mode, s.turn + 1);
    if (!s.latched) {
      if (k === "plate") s.active = p.some((v) => at(v, 1.8)) ? 50 : 0;
      if (
        (["thorn", "forge"].includes(k) && using(f, 2)) ||
        (["stream", "ice", "sail"].includes(k) && using(w, 2)) ||
        (k === "cart" && s.cart >= 2.95) ||
        s.turn === 3 + s.mode
      )
        s.active = 99999;
      if (k in timed && ["clock", "frost"].includes(k) && using(w, 2))
        s.active = timed[k] - s.mode * 45;
      if (
        dual.includes(k) &&
        using(f, k === "portal" || k === "prism" ? 0 : 2) &&
        using(w, k === "portal" ? 5 : 2)
      )
        s.active = timed[k] ? timed[k] - s.mode * 40 : 99999;
      if (
        ([
          "plate",
          "river",
          "lava",
          "sail",
          "turbine",
          "spring",
          "cargo",
          "buried",
        ].includes(k) &&
          p.some(
            (v, i) =>
              using(v, 12) &&
              !["cargo", "buried"].includes(k) &&
              (k === "plate" || k === "spring" || i === +(k === "river")) &&
              (k !== "river" || s.valve),
          )) ||
        (![
          "plate",
          "river",
          "lava",
          "sail",
          "turbine",
          "spring",
          "cargo",
          "buried",
        ].includes(k) &&
          p.some((v) => v.x >= 11 && v.on === 1) &&
          s.active)
      )
        s.latched = true;
    }
    if (k !== "hunt" && p.some((v) => v.x < -0.82 && v.on === 0 && v.grip))
      s.trail = true;
    const upper = fork(s);
    if (upper !== -1) {
      if (s.lift) s.lift = Math.min(1.55, s.lift + 0.05);
      else {
        const base = boost[k] || 0;
        const linked = p.every(
          (v, i) =>
            !v.down &&
            v.on >= 0 &&
            Math.abs(v.x - 18.1) < 1.32 &&
            Math.abs(v.y - base - (i === upper ? 1.25 : -1.22)) < 0.12 &&
            v.keys & 8,
        );
        s.bond = linked ? s.bond + 1 : Math.max(0, s.bond - 1);
        if (s.bond >= 15 + 10 * s.mode) s.lift = 0.05;
      }
    }
    const a = terrain(s),
      blast = hazard(s);
    for (const [i, v] of p.entries()) {
      const other = p[1 - i];
      if (v.haul) {
        const u = 1 - --v.haul / 26;
        v.x = v.fromX + (v.toX - v.fromX) * u;
        v.y = v.fromY + (v.toY - v.fromY) * u + Math.sin(Math.PI * u) * 0.65;
        if (!v.haul) {
          v.on = v.toTile;
          v.shield = 65;
          v.v = v.vy = 0;
          v.tile = null;
        }
        continue;
      }
      if (v.down) {
        if (
          !other.down &&
          other.on >= 0 &&
          other.keys & 8 &&
          Math.abs(other.x - v.x) < 5
        ) {
          Object.assign(v, {
            haul: 26,
            down: 0,
            fromX: v.x,
            fromY: v.y,
            toX: other.x,
            toY: other.y,
            toTile: other.on,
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
          const bank = v.x > 14.5 && connected(s);
          Object.assign(
            v,
            start(s.id).p[i],
            { shield: 90 },
            bank ? { x: 13 + i * 0.65, y: boost[k] || 0, on: 1 } : {},
          );
          continue;
        }
        continue;
      }
      if (v.hang) {
        if (v.buffer || (other.keys & 8 && Math.abs(v.x - other.x) < 3)) {
          Object.assign(v, {
            hang: 0,
            haul: 26,
            fromX: v.x,
            fromY: v.y,
            toX: v.edge,
            toY: v.top,
            toTile: 1,
            buffer: 0,
          });
        } else if (--v.hang === 0) v.down = 42;
        continue;
      }
      if (v.shield) v.shield--;
      const axis = Number(!!(v.keys & 2)) - Number(!!(v.keys & 1));
      if (axis) v.face = axis;
      v.swim =
        k === "river" &&
        i === 1 &&
        v.x > 3.15 &&
        v.x < 10.85 &&
        v.y < 0 &&
        !s.latched;
      if (v.swim) {
        v.vy = v.keys & 4 ? 4.6 : Math.max(v.vy, -2);
        v.grace = 0;
      }
      v.v +=
        (axis *
          (v.swim ? 3.3 : k === "cargo" && v.cast && !s.latched ? 3.15 : 5.6) -
          v.v) *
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
        v.vy = k === "spring" && s.active ? 11.5 : 9;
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
      v.x = Math.max(
        s.trail ? -7.5 : -1.5,
        Math.min(connected(s) ? end(s) + 2 : 14.65, v.x + v.v * dt),
      );
      if (
        ["clock", "shock", "melt", "mist"].includes(k) &&
        !s.active &&
        !s.latched
      )
        v.x = Math.min(v.x, 6.25);
      if (upper !== -1 && !s.lift) v.x = Math.min(v.x, 19.29);
      if (k === "buried" && !s.latched) v.x = Math.min(10, v.x);
      if (k === "hunt" && s.hp) v.x = Math.min(12.45, v.x);
      if (k === "cargo" && !s.latched) v.x = Math.min(v.x, s.cart + 0.76);
      const prev = v.on;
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
          if (prev < 0 && v.vy < -3) v.land = 10;
          if (k === "brittle" && j === 2 && !s.crack) s.crack = 1;
          v.y = top;
          v.vy = 0;
          v.on = j;
          v.tile = left;
        }
      });
      if (
        v.on < 0 &&
        v.vy < 0 &&
        v.x >= 10.56 &&
        v.x <= 11.15 &&
        v.y < a[1][2] - 0.05 &&
        v.y > a[1][2] - 1.14 &&
        v.face > 0
      ) {
        Object.assign(v, {
          hang: 95,
          edge: 11.6,
          top: a[1][2],
          x: 10.72,
          y: a[1][2] - 0.97,
          v: 0,
          vy: 0,
        });
        continue;
      }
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
          k === "hunt" &&
          s.hp &&
          !s.hurt &&
          blast.hit &&
          blast.zones.some((x) => Math.abs(v.x - x) < blast.radius) &&
          !(k === "mist" && s.active) &&
          (blast.attack === 2 ||
            blast.attack === 4 ||
            v.y < (v.x >= 10.9 ? boost[k] || 0 : 0) + 0.92))
      )
        v.down = 52;
      if (
        !v.down &&
        Math.abs(v.x - 12) < 0.8 &&
        Math.abs(v.y - (boost[k] || 0) - 1.3) < 0.85
      )
        s.gems |= 1 << s.segment;
      if (
        !v.down &&
        (k === "hunt"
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
        (v) =>
          v.on === (path(s).length ? a.length - 1 : 1) &&
          !v.down &&
          !v.haul &&
          v.x >= end(s),
      ) &&
      (k !== "hunt" || (!s.hp && !s.hurt)) &&
      (!(k in ranged) || s.active || s.latched) &&
      (s.latched ||
        ![
          "river",
          "lava",
          "plate",
          "sail",
          "spring",
          "turbine",
          "cargo",
          "buried",
        ].includes(k))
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
        lastEnd: end(s),
        distance: (s.distance || 0) + end(s),
        segment: s.segment + 1,
        trail: false,
        p: p.map((v) => ({
          ...v,
          x: v.x - end(s),
          y: 0,
          on: 0,
          tile: -2,
          swim: false,
        })),
        lift: 0,
        bond: 0,
        shots: [],
        impact: null,
        seal: 0,
        crack: 0,
        valve: false,
        mark: 0,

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
    fork,
    end,
    path,
    connected,
    counter,
    chronicle,
    guardians,
    ranged,
    project,
    target,
    progress,
    boost,
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Temple = api;
})(globalThis);
