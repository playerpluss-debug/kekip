// Room data stays local. Only the room number and changing physical state travel.
(function (root) {
  const floor = [-12, 12, 0],
    deck = (x, r, h) => [x, r, h, "garden"],
    lift = (x, h = 5) => [x - 1.6, x + 1.6, 0, "lift", 0, h],
    banks = [
      [-12, -8, 0],
      [-8, -3, -1.6],
      [-3, 3, 0],
      [3, 8, -0.55],
      [8, 12, 0],
    ],
    pools = [
      [-8, -3, 0.05, "water", 1.65],
      [3, 8, 0, "lava", 0.55],
    ],
    chamber = (name, spawn, exit, slabs, nodes, echo, extra = {}) => ({
      world: 0,
      name,
      spawn,
      exit,
      slabs,
      nodes,
      echo,
      pools: [],
      relic: null,
      ...extra,
    });
  const chapters = [
    [
      chamber(
        "Kör savak",
        [0, 0],
        [9.8, 5],
        [
          ...banks,
          lift(0),
          deck(2, 6, 5),
          deck(7, 12, 5),
          deck(-9, -3, 5),
          deck(-12, -10, 7),
        ],
        [
          ["valve", -9, 1],
          ["heat", 9, 1],
          ["wheel", 0, 3],
        ],
        [
          "Su • Yatağı kuru ama duvarın içinde bir nehir var.",
          "Ateş • Bentteki reçine eridi. Çarkı duyuyor musun?",
          "Suyun altında eski bir patika belirdi.",
        ],
        {
          pools,
          relic: [-11, 7],
          hint: "Su soldaki vanayı çevirsin. Ateş sağdaki mili sıcak tutsun. Çark ortadaki asansöre bağlı.",
        },
      ),
      chamber(
        "Kabuğun iki yüzü",
        [0, 0],
        [0, 6],
        [
          [-12, -10, 0],
          [-10, -2, -3],
          [-2, 12, 0],
          [-8, -4, -0.4, "roof"],
          lift(0, 6),
          deck(-5, -2, 6),
          deck(2, 5, 6),
          [6, 11, 0, "lift", 0, 2],
        ],
        [
          ["vine", 9, 1],
          ["valve", -9, -2],
          ["plate", -11, 0],
          ["plate", 10, 2],
        ],
        [
          "Ateş • O izler pençe değil. Biri burayı içeriden kapatmış.",
          "Su • Mağaranın tavanı kalktı. Şimdi sıra bende.",
          "İki kıyı birbirine cevap verdi.",
        ],
        {
          pools: [[-10, -2, 0, "water", 3]],
          hint: "Sağdaki köke alev biriktirip bırakın. Su tünelden dalıp vanayı açsın. İki uçtaki taşlara birlikte basın.",
        },
      ),
      chamber(
        "Taşın hafızası",
        [-8, 0],
        [9, 5],
        [floor, lift(5), deck(7, 12, 5), deck(-11, -7, 2), deck(-6, -3, 4)],
        [
          ["plate", 1, 0],
          ["fire", 9, 6],
        ],
        [
          "Su • Şu taşın üstünde iki el izi var. Bizimki kadar küçük.",
          "Ateş • Altında bir çocuk adı var. Kök Ana onu da saklamış.",
          "Külün altından bir ninni yükseldi.",
        ],
        {
          box: [-5, 0],
          heavy: true,
          hint: "Taşı iki yandan tutup altın plakaya bırakın. Sağdaki asansörden yangına ulaşın.",
        },
      ),
      chamber(
        "Nefes odası",
        [0, 0],
        [9, 6],
        [
          floor,
          lift(0, 6),
          deck(2, 6, 6),
          deck(7, 12, 6),
          deck(-7, -2, 6),
          deck(-11, -8, 8),
        ],
        [
          ["feed", -4, 1],
          ["heat", 4, 1],
          ["steam", 0, 3],
        ],
        [
          "Ateş • Kazanın orada bir kalp atıyor.",
          "Su • Hayır, bu ormanın nefesi. Çok ısıtırsak kaçırıyor.",
          "Buhar yukarıdaki camı temizledi.",
        ],
        {
          hint: "Ortadan dışa doğru püskürtün. Su ve ısı göstergelerini doldurun. Ateşi keserek taşmayı önleyin.",
        },
      ),
      chamber(
        "Yağmur merceği",
        [-8, 0],
        [9, 5],
        [floor, lift(7), deck(9, 12, 5), deck(-10, -6, 2), deck(-5, -2, 4)],
        [
          ["mirror", 0, 1],
          ["lens", 4, 5],
          ["plate", -7, 2],
          ["lens", -4, 5],
          ["plate", 5, 0],
        ],
        [
          "Su • Çiğ taneleri göğe doğru düşüyor.",
          "Ateş • Avucunda bir kor tutan kadın… Kök Ana mı bu?",
          "İlk damla düştü. Kökler suyu içmek yerine derine taşıdı.",
        ],
        {
          hint: "Sol balkondaki taş ışığı açar. Su aynayı darbelerle döndürsün. Sağ göz yanınca sağdaki taşa geçip sol gözü yakın.",
        },
      ),
    ],
    [
      chamber(
        "Aşı bahçesi",
        [0, 0],
        [0, 7],
        [
          floor,
          lift(-5, 4),
          lift(5, 4),
          deck(-11, -7, 4),
          deck(7, 11, 4),
          deck(-7, -3, 5.7),
          deck(3, 7, 5.7),
          deck(-2, 2, 7),
          deck(-2, 2, 4),
        ],
        [
          ["seed", -8, 1],
          ["vine", 8, 1],
          ["seed", 8, 5],
          ["vine", -8, 5],
        ],
        [
          "Su • Yağmur burada durdu. Dikenler filizleri boğuyor.",
          "Ateş • Dikenin içi sıcak. Kökler yanmasın diye mi sarılmış?",
          "İki dal eski gözlemevini taşıyor.",
        ],
        {
          hint: "Aşağıdaki tohum sol dalı, diken sağ dalı serbest bırakır. Üst katta yer değiştirin.",
        },
      ),
      chamber(
        "İkiz terazi",
        [-1, 0],
        [0, 9],
        [
          floor,
          lift(6),
          deck(8, 12, 5),
          lift(-6),
          deck(-12, -8, 5),
          deck(-8, -4, 5),
          deck(4, 8, 5),
          deck(-4, -1, 7),
          deck(1, 4, 7),
          deck(-1, 1, 9),
        ],
        [
          ["plate", -6, 0],
          ["plate", 9, 5],
          ["heat", -10, 6],
          ["feed", 11, 6],
        ],
        [
          "Ateş • Ben basınca sen yükseliyorsun.",
          "Su • Karşı ağırlıkta bir çekirdek var. Hâlâ canlı!",
          "Kabuk çatladı. İçinden lav sızıyor.",
        ],
        {
          hint: "Sol plakadan sağdaki eşi kaldırın. Sağdaki plaka sol asansörü kaldırır. İki balkonun uçlarını eş zamanlı besleyin.",
        },
      ),
      chamber(
        "Kor yatağı",
        [-9, 0],
        [10, 0],
        [
          [-12, -5, 0],
          [-5, 5, -0.8],
          [5, 12, 0],
          deck(-4, -1, 2),
          deck(1, 4, 3.8),
          deck(5, 8, 5.6),
        ],
        [
          ["charge", 10, 1],
          ["seed", 7, 6.6],
        ],
        [
          "Ateş • Yıldızı söndürdüğümüzde buraya düşmüş.",
          "Su • O geceyi hatırlıyorum. Yağmur yukarıdan gelmemişti.",
          "Kök Ana bütün nehri koru soğutmak için çekmiş.",
        ],
        {
          pools: [[-5, 5, 0, "lava", 0.8]],
          relic: [6, 5.6],
          hint: "Su lavı parça parça soğutsun ya da üst dallara sıçrasın. Sağ kıyıdaki kabuğa şarjlı patlama gönderin.",
        },
      ),
      chamber(
        "Özsu kuyusu",
        [0, 0],
        [10, 6],
        [floor, lift(0, 6), deck(-11, -2, 6), deck(2, 11, 6), deck(-12, -9, 8)],
        [
          ["valve", -9, 1],
          ["heat", 5, 1],
          ["steam", 0, 3],
          ["mirror", 0, 7],
          ["lens", -4, 11],
          ["plate", 8, 6],
          ["lens", 4, 11],
          ["plate", -8, 6],
        ],
        [
          "Su • Koru söndürürsek kökler de donar.",
          "Ateş • O zaman ısısını yukarı taşıyalım.",
          "Işık kalbe ulaştı. Bir şey bizi geri itiyor.",
        ],
        {
          hint: "Vanayı açıp kazanı ısıtın. Yukarıda sağ plaka ışık verir. Önce sol, sonra sağ gözü yakmak için plaka değiştirin.",
        },
      ),
      chamber(
        "Ormanın kalbi",
        [0, 0],
        [0, 0],
        [floor, lift(-6, 2), lift(6, 2), deck(-3, 3, 4)],
        [
          ["vine", -10, 1],
          ["seed", 10, 1],
          ["plate", -6, 2],
          ["plate", 6, 2],
          ["heat", -9, 1],
          ["feed", 9, 1],
          ["steam", 0, 3],
        ],
        [
          "Kök Ana • Son koru alırsanız altı vadi de söner!",
          "Su • Onu almaya gelmedik. Suyu geri vereceğiz.",
          "Kök Ana • Altı damardan biri uyandı. Korun kardeşi dökümhanede.",
        ],
        {
          boss: true,
          fall: [-11, 0],
          hint: "Saldırıyı kıyıya çekip sıyrılın. Bağları çözün, dalları dengeleyin. Kazanı besleyip buhara girin.",
        },
      ),
    ],
  ];
  const layout = (s) => chapters[s.id][s.room],
    sat = (x) => Math.max(0, Math.min(1, x));
  function init(s) {
    s.rain = 0;
    s.memory = 0;
    s.rainmark = 0;
    s.since = s.t;
    s.balance = 0;
    s.bypass = 0;
    s.beam = null;
    s.cleared = 0;
    s.level = 0;
    s.check = [null, null];
    s.flow = 0;
    s.pressure = 0;
    s.vent = 0;
    s.gust = null;
    s.open = false;
    s.b = null;
    s.bloom = 0;
    s.n.forEach((n) => Object.assign(n, { value: 0, angle: 0 }));
    if (layout(s).boss)
      s.b = {
        hp: 3,
        max: 3,
        phase: 0,
        age: 0,
        x: 0,
        y: 3,
        need: 0,
        style: 0,
        stun: 0,
        armor: 1,
      };
  }
  function impact(s, j, q, burst) {
    const l = layout(s),
      [k, x, y] = l.nodes[j],
      n = s.n[j];
    if (
      s.b &&
      (s.b.phase === 1 ||
        (s.b.phase === 0 && j > 1) ||
        (s.b.phase === 2 && j < 4))
    )
      return;
    if (!s.id && s.room === 1 && j === 1 && (!s.n[0].done || !s.p[1].swim))
      return;
    if (k === "mirror" || k === "valve") {
      if (q.i && !q.stream) {
        n.angle = (n.angle + 1) % (k === "mirror" ? 4 : 3);
        burst(s, x, y, "plate");
      }
      return;
    }
    if (k === "charge" || k === "vine") {
      if (!q.i)
        n.value = sat(
          n.value +
            (q.blast ? 1 : k === "charge" ? 0 : q.stream ? 0.085 : 0.14),
        );
    } else if (k === "heat") {
      n.value = sat(n.value + (q.i ? -0.24 : q.stream ? 0.085 : 0.18));
    } else if (["fire", "seed", "feed"].includes(k) && q.i)
      n.value = sat(n.value + 0.105);
  }
  function update(s, burst, hurt) {
    const l = layout(s),
      a = s.n,
      b = s.b,
      rate = [0.014, 0.011, 0.009][s.mode] * (s.memory ? 1.2 : 1),
      id = s.id * 10 + s.room;
    function set(j, on) {
      const n = a[j],
        [k, x, y] = l.nodes[j];
      if (on && !n.done) {
        n.at = s.t;
        burst(s, x, y, k);
      }
      n.done = !!on;
    }
    const cycleLift = (at) => (1 - Math.cos((s.t - at) / 54)) / 2;
    function drive(j, u, speed = 0.015) {
      const old = s.motion[j],
        d = Math.max(-speed, Math.min(speed, u - old)),
        [x, r, y, , dx, dy] = l.slabs[j];
      s.motion[j] += d;
      for (const p of s.p)
        if (
          p.on === j ||
          (d > 0 &&
            p.on >= 0 &&
            p.x > x &&
            p.x < r &&
            Math.abs(p.y - y - old * dy) < 0.03)
        )
          p.y += dy * d;
    }
    function latch(ok) {
      if (!ok || s.open) return;
      s.open = true;
      s.cleared = s.t;
      burst(s, ...l.exit, "relic");
    }
    if (s.gust && !--s.gust.life) s.gust = null;
    if (s.vent) s.vent--;
    l.nodes.forEach(([k, x, y], j) => {
      const n = a[j];
      if (k === "plate") {
        const bodies = id === 2 && s.mode ? [s.box] : [s.box, ...s.p];
        set(
          j,
          bodies.some(
            (p) =>
              p &&
              !p.down &&
              p.on >= 0 &&
              Math.abs(p.x - x) < 0.88 &&
              Math.abs(p.y - y) < 0.24,
          ),
        );
        return;
      }
      if (k === "valve") {
        set(j, n.angle === 1);
        return;
      }
      if (["lens", "wheel", "steam", "mirror"].includes(k)) return;
      const thermal = k === "heat" || k === "feed";
      if (thermal || !n.done)
        n.value = sat(
          n.value - (thermal ? 0.0024 : k === "vine" ? 0.004 : 0.001),
        );
      set(
        j,
        thermal ? n.value > (n.done ? 0.32 : 0.57) : n.done || n.value >= 0.995,
      );
    });
    const joint = (j, k) => a[j].done && a[k].done;
    function fill(j, ok, loss = 0.005) {
      const n = a[j];
      n.value = sat(n.value + (ok ? rate : -loss));
      set(j, n.value >= 1);
    }
    function boiler(j) {
      if (s.open && id !== 13) return;
      if (s.vent) {
        s.pressure = 0;
        return;
      }
      const temp = a[j - 1].value,
        water = id === 13 ? s.flow : a[j - 2].value;
      const dry = temp > 0.87 && water < 0.32;
      const flooded = id === 3 && s.mode > 0 && water > 0.93;
      if (flooded && a[j - 2].value > 0.98) {
        a[j - 2].value = 0.44;
        s.pressure = Math.max(0, s.pressure - 0.26);
        burst(s, -4, 1, "splash");
      }
      s.pressure = sat(
        s.pressure +
          (dry
            ? 0.024
            : !flooded && temp > 0.46 && water > 0.4
              ? rate
              : -0.006),
      );
      if (dry && s.pressure > 0.92) {
        s.vent = 100;
        s.pressure = 0;
        a[j - 1].value = 0.2;
        burst(s, 0, 3, "steam");
      }
      if (
        !dry &&
        water > 0.4 &&
        temp > 0.46 &&
        s.pressure === 1 &&
        !a[j].done
      ) {
        set(j, true);
        s.gust = { x: 0, y: 2, life: 105 };
      }
      a[j].value = s.pressure;
    }
    function ray(j, enabled) {
      const next = a[j + 1].done;
      const receiver = next ? j + 3 : j + 1;
      enabled = enabled && a[receiver + 1].done;
      // Horizontal incident ray, reflected about a mirror tangent.
      const n = a[j],
        sign = id === 4 ? 1 : -1,
        theta = (sign * Math.PI * n.angle) / 8;
      const dx = sign * Math.cos(2 * theta),
        dy = sign * Math.sin(2 * theta);
      const [, , h] = l.nodes[j],
        [, x, y] = l.nodes[receiver];
      const hit =
        enabled &&
        dx * x + dy * (y - h) > 0 &&
        Math.abs(dx * (y - h) - dy * x) < 0.32;
      s.beam = enabled ? [dx, dy, hit ? Math.hypot(x, y - h) : 9] : null;
      set(j, hit);
      if (!s.open) fill(receiver, hit);
      latch(a[j + 3].done);
    }
    if (id === 0 || id === 13) {
      s.flow = sat(
        s.flow + ((id === 13 ? a[0].done : joint(0, 1)) ? 0.012 : -0.005),
      );
      if (id === 0) {
        s.bypass = sat(s.bypass + (a[0].angle === 2 ? 0.02 : -0.005));
        s.crack[9] = s.bypass > 0.5 ? 0 : 2;
        fill(2, s.flow > 0.58);
        a[2].angle += s.flow * 0.06;
        latch(a[2].done);
        drive(5, s.open ? (1 - Math.cos((s.t - s.cleared) / 55)) / 2 : 0);
      } else {
        boiler(2);
        drive(1, a[2].done ? (1 - Math.cos((s.t - a[2].at) / 54)) / 2 : 0);
        ray(3, a[2].done);
      }
    } else if (id === 1) {
      s.crack[3] = a[0].done ? 2 : 0;
      s.flow = sat(s.flow + (a[1].done ? 0.016 : -0.012));
      s.level = -1.25 * s.flow - 0.38 * (1 - s.rain) * (1 - s.flow);
      drive(7, s.flow);
      latch(joint(0, 1) && joint(2, 3));
      drive(4, s.open ? (1 - Math.cos((s.t - s.cleared) / 56)) / 2 : 0);
    } else if (id === 2) {
      drive(1, a[0].done ? cycleLift(a[0].at) : 0);
      latch(joint(0, 1));
      if (Math.abs(s.box.x) > 11.4 || s.box.y > 1.8) {
        Object.assign(s.box, { x: l.box[0], y: 0, v: 0, vy: 0, on: -1 });
        burst(s, -5, 0, "carry");
      }
    } else if (id === 3) {
      boiler(2);
      latch(a[2].done);
      drive(1, s.open ? (1 - Math.cos((s.t - s.cleared) / 56)) / 2 : 0);
    } else if (id === 4) {
      ray(0, true);
      drive(1, s.open ? cycleLift(s.cleared) : 0);
    } else if (id === 10) {
      for (const j of [1, 2]) {
        const call = s.p.some(
          (p) =>
            Math.abs(p.x - (j === 1 ? -5 : 5)) < 1.55 &&
            p.y < 0.1 &&
            p.on === 0,
        );
        if (call && s.motion[j] > 0.05) a[j - 1].recall = true;
        if (s.motion[j] === 0) a[j - 1].recall = false;
        drive(j, +(a[j - 1].done && !a[j - 1].recall), 0.009);
      }
      s.crack[5] = a[3].done ? 0 : 2;
      s.crack[6] = a[2].done ? 0 : 2;
      latch(joint(0, 1) && joint(2, 3));
    } else if (id === 11) {
      drive(1, a[0].done ? cycleLift(a[0].at) : 0);
      drive(3, a[1].done ? cycleLift(a[1].at) : 0);
      if (joint(2, 3))
        s.balance = Math.max(s.balance, Math.min(a[2].value, a[3].value));
      latch(joint(2, 3));
    } else if (id === 12) latch(joint(0, 1));
    else if (b && !b.dead) {
      b.age++;
      b.stun = Math.max(0, b.stun - 1);
      const cycle = b.age % [258, 214, 184][s.mode];
      if (cycle === 70) {
        const p = s.p[b.turn || 0];
        b.turn = 1 - (b.turn || 0);
        b.tx = p.x;
        b.ty = p.y;
        b.warn = 1;
        burst(s, b.tx, b.ty, "warning");
      }
      if (cycle === 130) {
        if (!b.phase && Math.abs(b.tx) > 7.5 && b.ty < 1.2) {
          b.armor = 0;
          burst(s, b.tx, b.ty, "blast");
        }
        b.warn = 0;
        b.attack = 1;
        b.rx = b.tx;
        b.ry = b.ty;
        b.root = 1;
      }
      if (cycle === 160) b.attack = 0;
      if (cycle === 32) b.root = 0;
      if (b.attack)
        for (const p of s.p)
          if (Math.abs(p.x - b.tx) < 0.94 && Math.abs(p.y - b.ty) < 1.2)
            hurt(s, p);
      drive(1, +(b.phase === 1));
      drive(2, +(b.phase === 1));
      s.crack[3] = b.phase === 1 ? 0 : 2;
      if (b.phase === 1) {
        s.balance = sat(s.balance + (joint(2, 3) ? 0.014 : -0.002));
        // Opposed branches carry the two plates. Their roots pulse out from the centre.
        b.wave = cycle >= 90 && cycle < 180 ? (cycle - 90) / 8 : 0;
        if (b.wave)
          for (const p of s.p)
            if (p.y < 0.35 && Math.abs(Math.abs(p.x) - b.wave) < 0.43)
              hurt(s, p);
      } else if (b.phase === 2) {
        boiler(6);
        if (a[6].done) {
          b.attack = b.warn = 0;
          if (!s.gust) s.gust = { x: 0, y: 1, life: 110 };
          for (const [j, p] of s.p.entries())
            if (!p.down && Math.abs(p.x) < 1.6 && p.y > 2.8)
              b.blessed |= 1 << j;
        }
        if (!a[6].done && cycle === 55)
          for (const dir of [-1, 1])
            s.shots.push({ i: 2, x: 0, y: 0.84, v: dir * 4, vy: 0, life: 165 });
      }
      const success = [
        joint(0, 1) && !b.armor,
        s.balance === 1,
        b.blessed === 3,
      ][b.phase];
      if (success) {
        b.wave = 0;
        b.phase++;
        b.changed = s.t;
        b.hp--;
        b.need = b.phase % 2;
        b.age = 0;
        b.stun = 32;
        b.warn = b.attack = b.root = 0;
        b.armor = 0;
        burst(s, 0, 3, "phase");
        if (!b.hp) {
          s.gust = null;
          b.dead = true;
          b.fall = s.t;
          latch(true);
        }
      }
    }
    // A safe landing stays valid only on permanent ledges.
    if (s.mode < 2)
      for (const [i, p] of s.p.entries()) {
        const slab = l.slabs[p.on];
        if (
          !p.down &&
          slab &&
          slab[3] === "garden" &&
          p.y >= 4 &&
          !s.crack[p.on] &&
          (!b || b.dead) &&
          !(id === 10 && p.on === 8)
        )
          s.check[i] = [(slab[0] + slab[1]) / 2, p.y];
      }
    if (id === 12)
      s.crack[3] = s.rain > 0 && s.rain < 0.7 && !a[0].done ? 2 : 0;
    if ((id === 4 && a[1].done) || (id === 13 && a[4].done)) s.rainmark = 1;
    s.bloom = sat(s.bloom + (s.open ? 0.012 : 0));
  }

  const api = { chapters, layout, init, impact, update };
  if (typeof module !== "undefined") module.exports = api;
  else root.TempleForest = api;
})(globalThis);
