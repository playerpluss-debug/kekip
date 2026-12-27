// The five landings share the fixed clock and combat envelope, never a client-supplied result.
(function (root) {
  const G =
    typeof module !== "undefined"
      ? require("./guardians.js")
      : root.TempleGuardians;
  const names = [
    "",
    "Çift Kalıp",
    "Son Vapur",
    "İki Öğle",
    "Altı Fener",
    "Yolcu Defteri",
  ];

  const world = (s) => s.id >> 1,
    side = (i) => (i ? 1 : -1),
    clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const routes = [
    null,
    [
      [-12, -6, 0],
      [-6, -2, -0.7],
      [-2, 2, 0],
      [2, 6, -0.7],
      [6, 12, 0],
      [-6, -2, 0, "lift", 0, 2],
      [2, 6, 0, "lift", 0, 2],
    ],
    [
      [-12, -7, 0, "ice"],
      [-7, 7, 0],
      [7, 12, 0, "ice"],
      [-9, -6, 2, "floe", 1, 0],
      [6, 9, 2, "floe", -1, 0],
      [-5, 5, 2, "garden"],
    ],
    [
      [-12, 12, 0],
      [-9, -5, 0, "lift", 0, 2.3],
      [5, 9, 0, "lift", 0, 2.3],
      [-3, 3, 2.3, "garden"],
    ],
    [
      [-12, -7, -1.8, "garden"],
      [-3, 3, 0, "garden"],
      [7, 12, -1.8, "garden"],
      [-7, -3, 0, "swing", 1.25, 0],
      [3, 7, 0, "swing", -1.25, 0],
      [-10, -5, 3, "garden"],
      [5, 10, 3, "garden"],
      [-3, 3, 6, "garden"],
    ],
    [
      [-12, -8, 0, "swing", 0.48, 0.32],
      [-8, -3, 0, "lift", 0, 2.25],
      [-3, 3, 0],
      [3, 8, 0, "lift", 0, 2.25],
      [8, 12, 0, "swing", -0.48, 0.32],
      [-3, 3, 4, "garden"],
      [-8, -3, -0.1, "swing", 0.36, 0.24],
      [3, 8, -0.1, "swing", -0.36, 0.24],
    ],
  ];
  const arenas = routes.map(
    (slabs, w) =>
      w && {
        slabs,
        boss: true,
        world: w,
        name: names[w],
        exit: [0, 0],
        spawn: [0, 0],
        nodes: [],
        pools:
          w === 1
            ? [
                [-6, -2, 0, "lava", 0.7],
                [2, 6, 0, "lava", 0.7],
              ]
            : [],
        echo: [],
      },
  );
  const layout = (s) => arenas[world(s)];
  function init(s, k = 0) {
    const w = world(s),
      max = w === 5 ? 4 : 3;
    s.arena = true;
    s.open = false;
    const b = (s.b = Object.assign(G.create(k), {
      world: w,
      max,
      hp: max - k,
      age: 0,
      tide: 0,
      relay: 0,
      mark: 0,
      bonded: false,
      progress: 0,
      step: 0,
      trial: {},
      timers: [0, 0],
      touch: [0, 0],
      chill: [0, 0],
      wait: 0,
      shield: 0,
      turn: 0,
      delay: 125,
      serial: 0,
      armor: 1,
    }));
    if (w === 5) {
      b.trial.hands = [(1 << (2 * k)) - 1, (1 << (2 * k)) - 1];
      b.trial.prints = Array.from({ length: 2 * k }, (_, i) => i);
    }
    if (w === 4) b.trial.lit = (1 << (k * 2)) - 1;
    if (w === 2) {
      b.song = [
        [0, 2, 1],
        [1, 0, 2],
        [2, 1, 0],
      ][s.mode];
      // A checkpoint restores only the recordings made on earlier decks.
      for (const record of b.song.slice(0, k === 2 ? 3 : k))
        G.trials.frost(b.trial, { record });
      s.crack[5] = 2;
    }
    if (w === 3) s.crack[3] = 2;
    if (w === 5) s.crack[5] = 2;
    s.check = [
      [-0.8, 0],
      [0.8, 0],
    ];
    s.since = s.t;
  }
  const book = {
    hammer: { radius: 1.52, height: 1.44, wind: 99, active: 24 },
    shard: { radius: 1.23, height: 1.65, wind: 90, active: 20 },
    sting: { radius: 1.62, height: 1.2, wind: 91, active: 22 },
    bolt: { radius: 1.16, height: 2.2, wind: 94, active: 23 },
    echo: { radius: 1.7, height: 1.33, wind: 96, active: 28 },
    wave: { radius: 0.5, height: 0.8, wind: 95, active: 160 },
  };
  const strike = ["", "hammer", "shard", "sting", "bolt", "echo"];
  function select(s) {
    const b = s.b,
      w = world(s);
    let i = b.turn;
    if (s.p[i].down) i = 1 - i;
    const p = s.p[i],
      sweep =
        b.last === strike[w] && (w !== 1 || b.phase !== 2 || b.round % 3 !== 1);
    if (w === 1 && b.phase === 2 && b.double) {
      b.double = false;
      b.action = b.last = "hammer";
      b.serial++;
      b.hit = 0;
      return;
    }
    b.target = i;
    b.action = b.last = sweep ? "wave" : strike[w];
    b.round++;
    b.serial++;
    b.hit = 0;
    if (!sweep) b.turn = 1 - i;
    b.tx = sweep ? 0 : p.x;
    b.ty = sweep ? 0 : Math.max(0, p.y);
    // A locked strike follows the selected deck, including the lower sky islands.
    // Jumping after the tell still clears the original volume.
    if (!sweep && p.on >= 0) b.ty = p.y;
    else if (w === 1) b.ty = 0;
    b.flank = [];
    if (sweep || (!b.phase && (w !== 1 || b.relay))) return;
    const extra = (x, y, r, h) => b.flank.push({ x, y, r, h });
    if (w === 1 && !b.double)
      for (const d of [-1, 1]) extra(b.tx + 3 * d, 0, 0.65, 0.64);
    if (w === 2) extra(-b.tx, b.ty, 0.92, 1.7);
    if (w === 3) for (const d of [-1, 1]) extra(b.tx + 2.6 * d, 0, 1.04, 0.55);
    if (w === 4) extra(-b.tx, b.phase === 2 ? 1.5 : 0, 1.12, 2.25);
    if (w === 5) {
      const mate = s.p[1 - i];
      extra(mate.x, Math.max(0, mate.y), 1.1, 1.2);
      if (b.phase === 2) extra(0, 4, 2.9, 1.05);
    }
  }
  function flanks(b) {
    return b.warn || b.attack ? b.flank || [] : [];
  }
  function impact(s, emit) {
    const b = s.b;
    if (b.action === "hammer" && b.trial.hot && Math.abs(b.tx - mould(b)) < 2) {
      if (b.phase === 2 && (!b.trial.dent || b.trial.dent !== b.serial - 1)) {
        b.trial.dent = b.serial;
        b.double = true;
        emit(s, b.tx, 1, "spark");
        return;
      }
      G.trials.forge(b.trial, { strike: true });
      b.wait = 360 - s.mode * 45;
      emit(s, mould(b), 1, "seal");
    }
  }
  const mould = (b) => (b.phase === 2 ? 9 : -9);
  const wind = (s, x) => {
    const w = world(s),
      b = s.b;
    return (
      !b.dead &&
      ((w === 4 && Math.abs(Math.abs(x) - 4.3) < 1.5) ||
        (w === 5 && b.phase === 2 && Math.abs(Math.abs(x) - 5.5) < 1.8))
    );
  };
  function surfaces(s) {
    const b = s.b,
      w = world(s);
    const move = (j, to) => {
      const old = s.motion[j],
        v = (s.motion[j] = old + clamp(to - old, -0.022, 0.022));
      const [x, r, y, , dx, dy] = layout(s).slabs[j];
      for (const p of s.p)
        if (
          p.on === j ||
          (dy &&
            v > old &&
            p.on >= 0 &&
            p.x > x &&
            p.x < r &&
            Math.abs(p.y - y - dy * old) < 0.045)
        ) {
          p.x += dx * (v - old);
          p.y += dy * (v - old);
        }
    };
    if (w === 1) {
      for (let i = 0; i < 2; i++)
        move(
          5 + i,
          b.phase === 1 &&
            ((!b.relay && b.timers[1 - i]) || (b.relay && b.mark === 2))
            ? 1
            : b.phase === 2 &&
                !b.step &&
                b.age % 400 > 160 &&
                b.age % 400 < 290 &&
                !s.ice[i] &&
                i === Math.floor(b.age / 400) % 2
              ? -0.35
              : 0.042,
        );
    }
    if (w === 2) {
      b.drift = (b.drift || 0) + (b.attack && b.action === "wave" ? -1 : 1);
      for (const j of [3, 4]) {
        if (s.crack[j] > 0) s.crack[j]--;
        move(j, b.phase ? 0.5 + 0.5 * Math.sin(b.drift / 65) : 0);
      }
      s.crack[5] = b.shield && !b.relay ? 0 : 2;
    }
    if (w === 3) {
      // Only the dial is rewound. Player input, attack serials and elapsed time always move forward.
      b.tide = clamp(b.tide + (b.wait > 0 ? -2 : 1), 0, 160);
      const raised = 1 - b.tide / 160;
      move(1, raised);
      move(2, raised);
      if (b.glass) b.glass--;
      s.crack[3] = b.tide < 35 && b.glass ? 0 : 2;
    }
    if (w === 4)
      for (const j of [3, 4]) move(j, 0.5 + 0.5 * Math.sin(b.age / 55 + j * 2));
    if (w === 5) {
      // Four satellites and two tall lifts share one rotating phase.
      // A taut recall line folds the satellites back into their home slots.
      for (const j of [0, 4, 6, 7])
        move(
          j,
          b.thread || b.phase === 3 ? 0 : 0.5 + 0.5 * Math.sin(b.age / 51 + j),
        );
      for (let i = 0; i < 2; i++)
        move(
          i ? 3 : 1,
          b.phase === 1
            ? 1
            : b.phase === 2
              ? 0.5 + 0.5 * Math.cos(b.age / 51 + i)
              : 0,
        );
      s.crack[5] = b.phase === 2 ? 0 : 2;
    }
  }
  function point(x, y, i, kind, lit = false) {
    return { x, y, i, kind, lit: !!lit };
  }
  // Routes belong to the arena, only the active leg and its progress travel on the wire.
  // A carried light follows the bearer only while the partner powers its channel.
  const circuits = [
    null,
    [
      [
        ["Körük • Su solda, Ateş vanada", [9, 1, "shot"], [-9, 1, "hold"]],
        ["Koru potaya götür", [-8, 1, "carry", 1], [8, 1, "shot"]],
      ],
      [
        ["Basıncı çapraz boşalt", [8, 1, "shot"], [-8, 1, "shot"]],
        ["Kalıpları değiştir", [9, 1, "hold"], [-9, 1, "hold"]],
        ["Üst valfler", [-4, 3, "shot"], [4, 3, "shot"]],
      ],
      null,
    ],
    [
      [
        ["Vapurun pruvasına çık", [-8, 3, "hold"], [6, 1, "shot"]],
        ["Buz fenerini taşı", [9, 1, "shot"], [4, 1, "carry", -4]],
      ],
      [
        ["Yelkeni aç", [0, 3, "shot"], [-9, 1, "hold"]],
        ["İzi karşıya taşı", [-4, 1, "carry", 4], [-8, 3, "shot"]],
        ["Yankıyı güverteye kaydet", [8, 3, "hold"], [-6, 1, "shot"]],
        ["Kaydı geri getir", [8, 3, "shot"], [4, 1, "carry", -4]],
        ["Kıç halatını al", [-8, 3, "hold"], [8, 3, "hold"]],
      ],
      null,
    ],
    [
      [
        ["Camı batıya çek", [4, 1, "carry", -4], [4, 1, "shot"]],
        ["Suyu doğuya yürüt", [-4, 1, "shot"], [-4, 1, "carry", 4]],
      ],
      [
        ["Güneşi hizala", [-4, 1, "shot"], [4, 1, "hold"]],
        ["Gölgeyi geri sar", [4, 1, "hold"], [-4, 1, "shot"]],
      ],
      null,
    ],
    [
      [
        ["Sol rüzgârı bağla", [-8, 4, "hold"], [4, 5, "shot"]],
        ["Sağ yelkeni aç", [-4, 5, "shot"], [8, 4, "hold"]],
      ],
      [
        ["Tepenin iki ipi", [-2, 7, "hold"], [2, 7, "hold"]],
        ["Aşağı akıma dal", [8, 4, "hold"], [-4, 5, "shot"]],
        ["Çapraz yıldırım", [8, 4, "shot"], [-8, 4, "shot"]],
      ],
      [
        ["Batı kanadını topla", [-8, 4, "hold"], [4, 6, "shot"]],
        ["Doğu kanadını topla", [-4, 6, "shot"], [8, 4, "hold"]],
        ["Kuşu yuvaya çağır", [2, 7, "hold"], [-2, 7, "hold"]],
      ],
    ],
    [
      [
        ["İlk anıyı iskeleden al", [-10, 1, "hold"], [10, 1, "shot"]],
        ["Anıyı suya ver", [-9, 1, "carry", 0], [8, 1, "shot"]],
        ["Diğer kıyıya geçir", [-9, 1, "shot"], [0, 1, "carry", 9]],
      ],
      [
        ["İkiz gölgeler", [10, 1, "hold"], [-10, 1, "hold"]],
        ["İsimleri bırak", [-5, 3.25, "shot"], [5, 3.25, "shot"]],
        ["Kayıp kalıp", [-5, 3.25, "hold"], [5, 3.25, "hold"]],
      ],
      [
        ["Yıldızın iki ucu", [2, 5, "hold"], [-2, 5, "hold"]],
        ["Havadan cevap", [-6, 6, "shot"], [6, 6, "shot"]],
        ["Son kaydı bırak", [-10, 1, "hold"], [10, 1, "hold"]],
      ],
      null,
    ],
  ];
  function circuit(s) {
    const b = s.b;
    return circuits[world(s)][b.phase][b.mark]
      .slice(1)
      .map(([x, y, kind, end], i) =>
        point(
          end === undefined ? x : x + (end - x) * b.progress,
          y,
          i,
          kind,
          b.timers[i],
        ),
      );
  }
  // In the heart, the name is supported by the two ends of one tether. Both hands
  // must track its span. Losing the thread leaves the name where it was dropped.
  const threads = [
    [
      [-7, 1, 1.6],
      [-1, 1, 3.9],
      [5.8, 1, 2.8],
      [0, 1, 1.4],
    ],
    [
      [0, 1, 1.55],
      [0, 3.25, 5.4],
      [0, 1, 9.3],
      [0, 3.25, 5.4],
      [0, 1, 1.55],
    ],
    [
      [0, 1, 9.4],
      [0, 3, 5.6],
      [0, 5, 2.2],
      [0, 5.5, 5.5],
      [0, 5, 2.2],
    ],
  ];
  function thread(s) {
    const b = s.b,
      route = threads[b.phase],
      a = route[b.mark],
      c = route[b.mark + 1],
      u = b.progress;
    return [0, 1].map((i) => {
      const x = a[0] + side(i) * a[2],
        end = c[0] + side(i) * c[2];
      // The second crossing spans separate decks, so players may jump between the anchor points.
      return point(
        b.phase ? end : x + (end - x) * u,
        b.phase ? c[1] : 1,
        i,
        "carry",
        b.bonded,
      );
    });
  }
  function targets(s) {
    const b = s.b,
      w = world(s),
      k = b.phase,
      t = b.trial;
    if (b.dead) return [];
    if (b.thread) return thread(s);
    if (b.relay) return circuit(s);
    const pair = (x, y, kind, flip = false) =>
      [0, 1].map((i) =>
        point(side(i) * x * (flip ? -1 : 1), y, i, kind, b.timers[i]),
      );
    if (w === 1) {
      if (k === 1) return [...pair(9, 1, "shot"), ...pair(4, 3, "hold")];
      if (b.step) return pair(1.15, 2.3, "shot", true);
      return [
        point(
          mould(b),
          1,
          t.stamp ? 1 : 0,
          t.hot && !t.stamp ? "bait" : "shot",
        ),
      ];
    }
    if (w === 2) {
      if (!k)
        return [
          point(-6, 1, 0, "shot", b.timers[0]),
          point(6, 1, 1, "shot", b.shield),
        ];
      if (k === 1)
        return [
          point(8, 3, 0, "hold", b.touch[0]),
          point(-8, 3, 1, "hold", b.touch[1]),
          point(0, 1, 1, "shot", b.shield),
        ];
      const next = b.song[2 - (t.cursor || 0)];
      return [-6, 0, 6].map((x, j) =>
        point(
          x,
          1,
          b.timers[0] ? (j === next ? 1 : 2) : 0,
          j === next && b.timers[0] ? "hold" : "shot",
          j === next,
        ),
      );
    }
    if (w === 3) {
      if (k === 0) return pair(4, 1, "hold");
      if (k === 1)
        return b.wait ? pair(7, 3.3, "hold", true) : pair(3, 1, "shot");
      return b.step ? pair(1.65, 3.3, "hold", true) : pair(6, 1, "shot");
    }
    if (w === 4) {
      const n = k * 2 + b.step;
      return [0, 1].map((i) =>
        point(
          side(i) * 4.3 * (n % 2 ? -1 : 1),
          [2.1, 3.8, 5.5, 2.8, 6.4, 4.6][n] + i * 0.35,
          i,
          i === n % 2 ? "hold" : "shot",
          b.timers[i],
        ),
      );
    }
    if (k === 3) return pair(0.92, 1, "hold");
    const n = b.trial.prints.length;
    return pair(
      [8.5, 4, 5.5, 5.5, 5.5, 5.5][n],
      [1, 1, 3.25, 3.25, 4.6, 5.6][n],
      n % 2 ? "hold" : "shot",
      n === 3 || n === 5,
    );
  }
  const windowFor = (s) => [420, 330, 255][s.mode];
  function projectile(s, q, emit) {
    const i = q.i,
      b = s.b,
      w = world(s),
      k = b.phase;
    if (q.reflected || b.dead || (i !== 0 && i !== 1) || b.mode === "shift")
      return false;
    const other = s.p[1 - i];
    if (
      b.chill[1 - i] &&
      Math.hypot(q.x - other.x, q.y - other.y - 0.8) < 0.92
    ) {
      b.chill[1 - i] = other.cold = 0;
      s.rescues++;
      emit(s, other.x, other.y, "thaw");
      return true;
    }
    const target = targets(s).find(
      (o) =>
        (o.kind === "shot" || (o.kind === "bait" && i === 1)) &&
        Math.hypot(o.x - q.x, o.y - q.y) < 0.82,
    );
    if (!target) return false;
    if (
      !b.relay &&
      w === 2 &&
      k === 2 &&
      i === 0 &&
      !b.timers[0] &&
      !target.lit
    ) {
      b.trial.cursor = 0;
      b.notice = 90;
      b.timers[0] = 0;
      emit(s, target.x, 1, "thaw");
      return true;
    }
    if (
      w === 1 &&
      !b.relay &&
      k !== 1 &&
      !b.step &&
      i === 1 &&
      b.trial.hot &&
      !b.trial.stamp
    ) {
      G.trials.forge(b.trial, { water: true });
      b.trial.dent = 0;
      b.double = false;
      b.notice = 100;
      emit(s, target.x, 1, "steam");
      return true;
    }
    if (w === 2 && k === 2 && b.timers[0] && i === 1 && target.i === 2) {
      b.trial.cursor = b.timers[0] = 0;
      b.notice = 90;
      emit(s, target.x, 1, "thaw");
      return true;
    }
    if (target.i !== i) {
      if (w === 5 && !b.relay && !b.thread && k < 3) {
        b.wrong = i + 1;
        b.notice = 80;
        emit(s, target.x, target.y, "thaw");
        if (q.life) {
          q.reflected = true;
          q.v = -q.v;
          q.vy = -q.vy;
          q.life = Math.min(q.life, 18);
          return false;
        }
        return true;
      }
      return false;
    }
    if (b.relay) {
      if (w === 5 && k === 2 && !q.air) return false;
      b.timers[i] = windowFor(s);
    } else if (w === 3 && k === 1) {
      // The left dial heats the shared bridge mould. Early water drains away.
      if (!i) b.timers[0] = 150;
      else if (b.timers[0]) b.timers[1] = b.timers[0];
      else b.notice = 65;
    } else if (w === 3 && k === 2 && !b.step) {
      if (!b.timers[i]) {
        G.trials.sand(b.trial, i ? { tide: 1 } : { glass: 1 });
        b.timers[i] = 45;
      }
    } else if (w === 1 && k !== 1 && !b.step) {
      G.trials.forge(b.trial, i ? { water: true } : { fire: true });
    } else if (w === 2 && k !== 2 && i) b.shield = windowFor(s) + 120;
    else if (w === 4) {
      if (q.air && (!k || Math.abs(s.p[i].x - target.x) < 3))
        b.timers[i] = [210, 150, 105][s.mode];
      else return false;
    } else if (w === 5 && k === 2 && !q.air) return false;
    else b.timers[i] = windowFor(s);
    emit(s, target.x, target.y, i ? "splash" : "spark");
    return true;
  }
  function step(s, emit, hurt) {
    const b = s.b,
      w = world(s),
      k = b.phase,
      t = b.trial;
    if (b.dead) {
      b.age++;
      if (w === 3) s.crack[3] = 2;
      return;
    }
    if (s.p.every((p) => p.down)) {
      const retries = (b.retries || 0) + 1,
        serial = b.serial;
      s.deaths += 2;
      s.shots = [];
      s.events = [];
      s.ice.fill(0);
      s.motion.fill(0);
      s.crack.fill(0);
      init(s, k);
      s.b.retries = retries;
      s.b.serial = serial;
      s.p.forEach((p, i) =>
        Object.assign(p, {
          x: side(i) * 0.8,
          y: 0,
          on: -1,
          inv: 110,
          v: 0,
          vy: 0,
          cast: 0,
          cd: 0,
          keys: 0,
          down: 0,
          grip: false,
          hang: 0,
          haul: 0,
          release: 0,
          cold: 0,
          land: 0,
          grace: 6,
          buffer: 0,
          swim: false,
        }),
      );
      emit(s, 0, 1, "retry");
      return;
    }
    b.age++;
    if (b.wait && !--b.wait && w === 1) {
      t.hot = t.stamp = t.dent = 0;
      b.expired = 90;
    }
    if (b.expired) b.expired--;
    if (!b.notice) b.wrong = 0;
    if (b.shield) b.shield--;
    for (let i = 0; i < 2; i++) {
      if (b.timers[i] && !--b.timers[i] && w !== 3 && !b.relay) b.notice = 75;
      if (b.touch[i]) b.touch[i]--;
      const p = s.p[i],
        q = s.p[1 - i];
      if (b.chill[i]) {
        b.chill[i]--;
        p.cold = b.chill[i];
        if (!q.down && q.grip && Math.hypot(p.x - q.x, p.y - q.y) < 1.9) {
          p.cold = b.chill[i] = 0;
          s.rescues++;
          emit(s, p.x, p.y, "rescue");
        }
      }
      if (
        w === 4 &&
        b.warn &&
        b.action === "bolt" &&
        !p.down &&
        p.on < 0 &&
        wind(s, p.x)
      )
        p.v = clamp(p.v + (b.turn ? 0.085 : -0.085), -5.6, 5.6);
      if (w === 4 && !p.down && p.y < -3.3) {
        p.x = side(i) * 1.2;
        p.y = 0.2;
        p.inv = 78;
        p.v = p.vy = p.hang = 0;
        emit(s, p.x, p.y, "rescue");
      }
    }
    surfaces(s);
    const damage = (state, p) => {
      if (w === 2 && b.shield && !b.relay && Math.abs(p.x) < 5) return;
      if ((w === 2 || w === 5) && !p.cold) {
        p.grip = false;
        b.chill[s.p.indexOf(p)] = p.cold = 180;
        emit(s, p.x, p.y, "frost");
        return;
      }
      hurt(s, p);
    };
    G.pattern(s, emit, damage, { select, book, onStrike: impact });
    if (b.attack)
      for (const z of flanks(b))
        s.p.forEach((p, i) => {
          if (p.inv || p.down || b.hit & (1 << i)) return;
          if (
            Math.abs(p.x - z.x) <= z.r &&
            p.y >= z.y - 0.15 &&
            p.y < z.y + z.h
          ) {
            b.hit |= 1 << i;
            damage(s, p);
          }
        });
    if (b.mode === "shift") return;
    const both = s.p.every((p) => !p.down);
    const at = (i, x, y, range = 1.02) => {
      const p = s.p[i];
      return (
        !p.down &&
        p.grip &&
        Math.abs(p.x - x) < range &&
        Math.abs(p.y + 1 - y) < 1.04
      );
    };
    const pair = () => b.timers.every(Boolean) && both;
    function advance() {
      if (b.relay && w === 5 && k < 3) {
        b.relay = 0;
        b.thread = true;
        b.mark = 0;
        b.progress = 0;
        b.timers.fill(0);
        s.shots = [];
        emit(s, 0, 3, "seal");
        return;
      }
      if (!b.relay && !b.thread && circuits[w][k]) {
        b.relay = 1;
        b.progress = b.mark = 0;
        b.timers.fill(0);
        s.shots = [];
        emit(s, 0, 3, "seal");
        return;
      }
      if (w === 2 && k < 2) {
        for (const record of b.song.slice(t.notes?.length || 0, k ? 3 : 1))
          G.trials.frost(t, { record });
      }
      b.thread = b.bonded = false;
      b.relay = 0;
      b.mark = 0;

      const left = b.hp - 1;
      b.timers.fill(0);
      b.touch.fill(0);
      b.progress = b.step = b.wait = 0;
      b.shield = b.glass = 0;
      b.chill.fill(0);
      for (const p of s.p) p.cold = 0;
      if (w === 3) s.crack[3] = 2;
      G.resolve(s, emit, () => {
        s.open = true;
      });
      if (left) {
        b.trial = w === 4 || w === 5 || w === 2 ? t : {};
        b.armor = 1;
      } else {
        if (w === 5) s.crack[5] = 2;
        b.chill.fill(0);
        for (const p of s.p) {
          p.inv = 150;
          p.cold = 0;
        }
      }
    }
    if (b.thread) {
      const ends = thread(s);
      for (const o of ends)
        if (at(o.i, o.x, o.y, k ? 1.46 : 1.55)) b.touch[o.i] = k === 2 ? 22 : 3;
      b.bonded = both && b.touch.every(Boolean);
      if (b.bonded)
        b.progress = clamp(
          b.progress + 1 / (k === 0 ? 126 : k === 1 ? 56 : 16),
        );
      if (b.progress >= 1) {
        b.touch.fill(0);
        b.mark++;
        b.progress = 0;
        emit(s, 0, 2, "seal");
        if (b.mark === threads[k].length - 1) advance();
      }
      return;
    }
    if (b.relay) {
      const route = circuits[w][k],
        nodes = circuit(s);
      for (const o of nodes) {
        if (o.kind === "hold" && at(o.i, o.x, o.y, 1.25))
          b.timers[o.i] = w === 5 ? 48 : 90;
      }
      const moving = nodes.find((o) => o.kind === "carry");
      if (moving) {
        const touching = at(moving.i, moving.x, moving.y, 1.64);
        if (touching && b.timers[1 - moving.i])
          b.progress = clamp(b.progress + 1 / 210);
        else if (!touching) b.progress = Math.max(0, b.progress - 0.001);
        if (b.progress >= 1) b.timers[moving.i] = 20;
      }
      if (pair()) {
        b.timers.fill(0);
        b.progress = 0;
        b.mark++;
        s.shots = [];
        emit(s, 0, 3, "seal");
        if (b.mark === route.length) advance();
      }
      return;
    }
    function fill(ok, duration) {
      b.progress = clamp(b.progress + (ok ? 1 / duration : -0.008));
      return b.progress >= 1;
    }
    if (w === 1) {
      if (k === 1) {
        if (fill(pair() && at(0, -4, 3) && at(1, 4, 3), 42)) advance();
      } else if (b.step) {
        if (pair()) advance();
      } else if (t.cast && both) {
        if (!k) advance();
        else {
          b.step = 1;
          b.armor = 0;
          emit(s, 0, 2, "seal");
        }
      }
    } else if (w === 2) {
      if (!k) {
        if (b.timers[0] && b.shield && both) advance();
      } else if (k === 1) {
        for (const i of [0, 1])
          if (b.shield && at(i, -side(i) * 8, 3)) b.touch[i] = windowFor(s);
        if (b.touch.every(Boolean) && both) advance();
      } else {
        const x = [-6, 0, 6][b.song[2 - (t.cursor || 0)]];
        if (b.timers[0] && at(1, x, 1) && both) {
          b.timers[0] = 0;
          emit(s, x, 1, "seal");
          s.shots = [];
          if (G.trials.frost(t, { thaw: true, echo: (x + 6) / 6 })) advance();
        }
      }
    } else if (w === 3) {
      if (!k) {
        if (fill(at(0, -4, 1) && at(1, 4, 1), 65)) {
          advance();
          b.tide = 160;
        }
      } else if (k === 1) {
        if (!b.wait && pair()) {
          b.glass = 450;
          b.wait = Math.min(450, windowFor(s) + 90);
          b.timers.fill(0);
          emit(s, 0, 2, "seal");
        }
        if (b.wait && b.tide < 35 && fill(at(0, 7, 3.3) && at(1, -7, 3.3), 35))
          advance();
      } else if (!b.step) {
        const loads = weights(s);
        if (
          loads[0] >= 3 &&
          loads[0] === loads[1] &&
          both &&
          t.left === t.right
        ) {
          b.step = 1;
          b.glass = 450;
          b.wait = Math.min(450, windowFor(s) + 130);
          emit(s, 0, 2, "seal");
          b.timers.fill(0);
        }
      } else {
        if (!b.wait) {
          b.step = 0;
          t.left = t.right = 2;
          b.progress = 0;
        } else if (
          b.tide < 35 &&
          fill(at(0, 1.65, 3.3) && at(1, -1.65, 3.3), 48) &&
          G.trials.sand(t, { eclipse: true })
        )
          advance();
      }
    } else if (w === 4) {
      for (const o of targets(s))
        if (o.kind === "hold" && s.p[o.i].on < 0 && at(o.i, o.x, o.y, 1.45))
          b.timers[o.i] = [210, 150, 105][s.mode];
      if (pair() && (k !== 2 || s.p.every((p) => p.on < 0))) {
        const n = k * 2 + b.step;
        if (t.lit & (1 << n)) return;
        G.trials.sky(t, { beacon: n, flare: true, mist: true });
        s.shots = [];
        emit(s, 0, 3, "seal");
        b.timers.fill(0);
        if (b.step === 1 && (k < 2 || t.lit === 63)) advance();
        else b.step++;
      }
    } else if (k === 3) {
      // Two distinct presses, followed by a continuous shared answer.
      const joined = at(0, -0.92, 1, 1.5) && at(1, 0.92, 1, 1.5);
      if (s.p.every((p) => !p.grip)) {
        b.release = true;
        b.short = 0;
      }
      if (joined && !b.release && ++b.short > [48, 36, 26][s.mode]) {
        b.step = b.short = 0;
        b.notice = 90;
      }
      if (joined && b.release && b.step < 2) {
        b.step++;
        b.short = 1;
        b.release = false;
        emit(s, 0, 1, "seal");
      }
      if (!joined) b.progress = 0;
      if (
        b.step === 2 &&
        b.release &&
        t.hands.every((mask) => mask === 63) &&
        fill(joined, 92) &&
        G.trials.heart(t, { answer: true })
      )
        advance();
    } else {
      for (const o of targets(s))
        if (
          o.kind === "hold" &&
          at(o.i, o.x, o.y) &&
          (!k || k === 1 || s.p[o.i].on < 0)
        )
          b.timers[o.i] = k === 2 ? 100 : 55;
      if (pair()) {
        const n = t.prints.length;
        if (n !== k * 2 + b.step) return;
        for (const i of [0, 1]) if (b.timers[i]) t.hands[i] |= 1 << n;
        b.step++;
        s.shots = [];
        G.trials.heart(t, { voice: n, seal: true, release: true });
        emit(s, 0, 2, "seal");
        b.timers.fill(0);
        if (t.prints.length % 2 === 0) {
          advance();
          b.release = true;
        }
      }
    }
  }
  function weights(s) {
    return s.p.map(
      (p, i) =>
        (s.b.trial[i ? "right" : "left"] || 0) +
        Number(
          !p.down && !!p.grip && p.on === 0 && Math.abs(p.x - side(i) * 4) < 1,
        ),
    );
  }
  function goal(s) {
    const b = s.b,
      w = world(s),
      k = b.phase;
    if (b.dead) return "Kemerde buluşun";
    if (b.thread)
      return (
        ["İpi gerip anıyı taşı", "İskeleleri dengele", "Yıldızı indir"][k] +
        " · " +
        (b.mark + 1) +
        "/" +
        (threads[k].length - 1)
      );
    if (b.relay)
      return (
        circuits[w][k][b.mark][0] +
        " · " +
        (b.mark + 1) +
        "/" +
        circuits[w][k].length
      );
    if (w === 3 && k === 2 && !b.step)
      return (
        "Kefeler ≥ 3 • " + weights(s).join(" / ") + " • Sonra çapraz geçin"
      );
    if (w === 3 && b.wait)
      return (
        (k === 1 ? "Karşı sütunlara çık" : "Tutulma • Çapraz Tut") +
        " • " +
        Math.ceil(b.wait / 60) +
        " sn"
      );
    if (w === 3 && k === 1 && !b.wait)
      return b.timers[0]
        ? "Su • Camı soğut " + Math.ceil(b.timers[0] / 60) + " sn"
        : "Ateş • Önce sol kadranı ısıt";
    if (w === 5 && b.wrong && b.notice && k < 3)
      return (
        (b.wrong === 1 ? "Ateş" : "Su") +
        " • Yanlış iskele, iz " +
        (b.trial.prints.length + 1)
      );
    if (w === 1 && b.expired && !b.trial.hot)
      return "Damga soğudu • Ateş yeniden ısıtsın";
    if (w === 1 && k !== 1 && !b.step && b.notice && !b.trial.hot)
      return "Erken su • Kalıbı yeniden ısıt";
    if (
      w === 1 &&
      b.warn &&
      b.action === "hammer" &&
      b.trial.hot &&
      Math.abs(b.tx - mould(b)) < 2
    )
      return "Kalıp hedefte • Şimdi kaç";
    if (w === 1 && b.double) return "İkinci darbe • Kalıptan uzak dur";
    if (w === 1)
      return k === 1
        ? "Rayları çalıştır • Üstte Tut"
        : b.step
          ? "İki çatlağa çapraz atış"
          : (k ? "Sağ" : "Sol") +
            (b.trial.stamp
              ? " kalıbı Su soğutsun"
              : b.trial.hot
                ? " kalıba çekiç çek"
                : " kalıbı Ateş ısıtsın");
    if (w === 2)
      return !k
        ? "Buzu erit • Köprü dondur"
        : k === 1
          ? "Köprüyü dondur • Karşı ucu tut"
          : "Ters yankı " +
            (b.trial.cursor || 0) +
            "/3 • " +
            (b.timers[0] ? "Su tutsun" : "Ateş çözsün");
    if (w === 3) return "İki saati birlikte tut";
    if (w === 4) {
      const n = k * 2 + b.step;
      const task = [
        "Ateş alçakta Tut",
        "Su karşı akımda Tut",
        "Su yakından atış",
        "Ateş alçalırken atış",
        "Tepede birlikte uçun",
        "Yer değiştirip uçun",
      ][n];
      return "Fener " + (n + 1) + "/6 • " + task;
    }
    if (k === 3 && b.notice && !b.step)
      return "Uzun sürdü • Bırakıp iki kısa vurun";
    if (k === 3)
      return b.step < 2
        ? "Birlikte Tut ve bırak • " + b.step + "/2"
        : b.release
          ? "Birlikte uzun Tut"
          : "Bırakın";
    return (
      ["Kök", "Kor", "Buz", "Kum", "Rüzgâr", "Çan"][b.trial.prints.length] +
      " " +
      (b.trial.prints.length + 1) +
      "/6 • " +
      (b.trial.prints.length % 2 ? "Birlikte Tut" : "İki renge atış")
    );
  }
  function hint(s) {
    const b = s.b,
      w = world(s),
      k = b.phase;
    if (b.dead) return "Ortaya dönün";
    if (world(s) === 1 && b.wait && b.trial.stamp)
      return "Su • Damgayı soğutmak için " + Math.ceil(b.wait / 60) + " sn";
    if (
      world(s) === 3 &&
      b.phase === 2 &&
      !b.step &&
      (b.trial.left || 0) !== (b.trial.right || 0) &&
      !b.warn
    )
      return b.trial.left > (b.trial.right || 0)
        ? "Su • Sağ kefeye atış yap"
        : "Ateş • Sol kefeye atış yap";
    if (b.mode === "shift")
      return [
        "",
        [
          "",
          "Kalıp açıldı • Karşı rayı eşin yükseltir",
          "İki çekiç darbesini bekle",
        ],
        ["", "İki güverte • Buz kırılmadan geçin", "Kaydı sondan başa çalın"],
        [
          "",
          "Kadranlar yalnız taşı geri alır",
          "Kefeleri eşitle • Fazla yükün karşısına atış yap",
        ],
        [
          "",
          "Yön değişti • Atışı havadan yapın",
          "Altı tanığı yuvada birleştirin",
        ],
        [
          "",
          "Hatıralar iki iskeleye ayrıldı",
          "İki akım aynı yıldızı taşıyor",
          "İki kısa, bir uzun",
        ],
      ][world(s)][b.phase];
    if (b.warn)
      return {
        wave: [
          "",
          b.channel ? "Ray dalgası • Zıpla" : "Kıvılcım yayı • Alçaktan geç",
          "Geri akış • Kıyıdan içeri",
          "Kum • Merkezden dışarı",
          "Dalış • Akımdan çık",
          "Yankı • Gidiş ve dönüş",
        ][world(s)],
        hammer: "Çekiç kilitlendi • Halkadan çık",
        shard: "Buz yağmuru • İşaretten çık",
        sting: "Kuyruk • Gölgeye dikkat",
        bolt: b.turn
          ? "Rüzgâr sağa → • İletkenden çık"
          : "← Rüzgâr sola • İletkenden çık",
        echo: "Yankı • Çatlak zeminden ayrıl",
      }[b.action];
    if (b.notice && w === 2 && k === 2 && !b.timers[0])
      return "Yankıyı yeniden başlat • Son kayıttan başla";
    if (b.notice && w !== 1 && w !== 3 && !b.timers.some(Boolean) && k < 3)
      return "Eşleşme kaçtı • İşaretleri birlikte yenileyin";
    if (b.chill.some(Boolean))
      return "Donan arkadaşına atış yap veya yanında Tut";
    if (world(s) === 2 && b.relay && s.mode !== 0)
      return (
        "Sırayı hatırla • " +
        b.song.map((j) => ["Sol", "Orta", "Sağ"][j]).join(" · ")
      );
    if (b.thread)
      return b.phase === 2
        ? "Akımda yükselin • İki halkayı birlikte yakalayın"
        : "İki uçta Tut • İpi koparmadan ışığı izleyin";
    if (b.relay && circuit(s).some((o) => o.kind === "carry"))
      return "Çift halkada Tut ile yürü • Eşin vanayı atışla beslesin";
    if (
      world(s) === 1 &&
      b.phase === 2 &&
      !b.step &&
      b.age % 400 > 95 &&
      b.age % 400 < 290
    )
      return (
        (Math.floor(b.age / 400) % 2 ? "Sağ" : "Sol") +
        " ray eriyor • Su lava ateş etsin"
      );
    if (world(s) === 1 && b.trial.hot && !b.trial.stamp)
      return "Isınan kalıpta hedef ol, sonra uzaklaş";
    if (world(s) === 2 && b.phase === 2 && s.mode === 2 && b.age > 240)
      return "Son kayıttan başla • Ateş açar, Su tutar";
    if (world(s) === 2 && b.phase === 2)
      return (
        "Vapurun kaydı • " +
        b.song.map((j) => ["Sol", "Orta", "Sağ"][j]).join(" · ") +
        " • Sondan başla"
      );
    if (world(s) === 3 && !b.relay && b.phase === 2 && !b.step)
      return "Kefeye atış • Yerde kendi saatinde Tut ile +1";
    if (world(s) === 3 && !b.relay && b.wait)
      return "Sütunlar geri sarıldı • " + Math.ceil(b.wait / 60) + " sn";
    if (world(s) === 4 || (world(s) === 5 && b.phase === 2))
      return "Akımda Tut ile yüksel • Halka Tut, baklava atış";
    return "Turuncu Ateş • Mavi Su • Halka Tut, baklava atış";
  }
  const api = {
    weights,
    flanks,
    layout,
    init,
    step,
    targets,
    projectile,
    wind,
    goal,
    hint,
    book,
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Crossings = api;
})(globalThis);
