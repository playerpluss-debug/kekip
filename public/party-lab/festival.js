'use strict';
(() => {
  const games = {
    convoy: [
      'Çılgın Nakliyat',
      75,
      'Kamyonlarda kal. Kenarda atlarsan geri tırmanırsın. Son 30 sn düşen elenir.',
      'Atla',
      'İt',
      'Tut',
      '#ffab43',
      8,
    ],
    fuse: [
      'Bomba Bende Değil!',
      90,
      'Temasla bombayı devret. Sayaç kaybolunca kaç! Elenirsen bir kez tuzak kur.',
      'Atıl / Hayalet',
      '#ff496c',
      9,
    ],
    market: [
      'Market Yağması',
      90,
      'Kendi üç ürününü topla ve kasaya götür. Tam liste +5. Son 15 sn çift puan.',
      'Turbo',
      '#47dec4',
      2,
    ],
    rubble: [
      'Yıkım Ekibi',
      90,
      'Balyozu önüne savur. Tahtaya bir, betona iki darbe vur. En üstte kal.',
      'Atla',
      'Balyoz',
      '#ff8058',
      8,
    ],
    coop: [
      'Tavuk Soygunu',
      90,
      'Tavuğu al, yıldızlı kümese götür. Rakipten çal veya yumurtayla kurtar. Altın +3.',
      'Yakala / Çal',
      'Yumurta',

      '#ffd05e',
      11,
    ],
    highway: [
      'Trafik Terörü',
      100,
      'Bitişe ilk ulaş. Lambanın yanında E ile öndeki iki şeride yeni araç girişini durdur.',
      'Atla',
      'İt',
      'Trafiği durdur',
      '#54e6a4',
      8,
    ],
    polarity: [
      'Manyetik Felaket',
      80,
      'Sol tık çek, Q it, E atıl. Zil çaldığında yıldızlı alandaysan +1. En çok puan kazanır.',
      'Çek', 'İt', 'Atıl',
      '#75dbff',
      7,
    ],
    stalls: [
      'Son Kabin',
      91,
      'Yeşil oka önden gir. İlk giren kapıyı kilitler. Rakibini it. Son kalan kazanır.',
      'İt',
      '#46ffac',
      5,
    ],
    jets: [
      'Kontrolsüz Roketler',
      70,
      'Sol tık turbo, sağ tık gelen roketi sektir. Her turbo vuruşu +1. En çok puan kazanır.',
      'Turbo', 'Savuştur',
      '#ff8564',
      8,
    ],
    vault: [
      'Soygun Sonrası',
      90,
      'Paraları ışıklı araca taşı. Yükün ağırlaştıkça yavaşlarsın.',
      'Vur',
      '#fcd065',
      9,
    ],
    swap: [
      'Kumanda Kimde?',
      90,
      'Yıldız senin. Boşlukla atla. Değişimde sol tıkla kumandanı geri al, E ile kilitle.',
      'Atla', 'Geri al', 'Kilitle',
      '#ac95ff',
      6,
    ],
    den: [
      'Canavarı Uyandırma',
      72,
      'Kristalleri arabaya taşı. Bronz zeminde ve ejderhanın yanında sessiz yürü. En çok teslimat kazanır.',
      'Sessiz yürü',
      'Taş at',
      '#8fffd2',
      12,
    ],
  };
  const { sin, cos, PI, hypot, abs, min, max, floor } = Math,
    clamp = (x, a, b) => min(b, max(a, x)),
    d = (p, q) => hypot(p.x - q.x, p.z - q.z),
    near = (p, a, r = Infinity) => {
      let best;
      for (const q of a) {
        let v = d(p, q);
        if (v < r) {
          r = v;
          best = q;
        }
      }
      return best;
    };
  const ring = (i, n, r) => ({ x: r * sin((i * 2 * PI) / n), z: r * cos((i * 2 * PI) / n) });
  function create(k, { slots, id = crypto.randomUUID(), now = Date.now, random = Math.random }) {
    const n = slots.length;
    if (
      !Object.hasOwn(games, k) ||
      n < 2 ||
      n > 8 ||
      new Set(slots).size !== n ||
      slots.some((s) => !Number.isInteger(s) || s < 0 || s > 7)
    )
      throw Error('seats');
    const R = 9 + n * 0.65,
      race = k === 'highway' || k === 'swap',
      survival = ['convoy', 'fuse', 'rubble'].includes(k),
      L = k === 'swap' ? 156 : 252;
    const startsAt = now() + 3000,
      duration = k === 'stalls' ? (n - 1) * 13000 : games[k][1] * 1000,
      endsAt = startsAt + duration,
      rand = (a) => a[floor(random() * a.length)],
      spot = (r = R - 2) => ring(random(), 1, r * Math.sqrt(random()));
    let t = 0,
      phase = 'countdown',
      ranking = null,
      serial = 0,
      rev = 0,
      events = [],
      next = 0,
      round = 0,
      goal = false;
    const P = slots.map((slot, i) => ({
      slot,
      ...ring(i, n, R * 0.58),
      y: 0,
      h: PI,
      vx: 0,
      vz: 0,
      vy: 0,
      score: 0,
      bag: 0,
      cd: [0, 0, 0],
      safe: 0,
      stun: 0,
      online: true,
      driver: slot,
      hp: 3,
      sign: i % 2 ? -1 : 1,
      checkpoint: 0,
      alive: 0,
      effort: 0,
      tie: random(),
    }));
    const inputs = new Map(slots.map((s) => [s, {}])),
      O = [],
      meta = { R, L },
      live = () => P.filter((p) => !p.out && !p.done),
      by = (s) => P.find((p) => p.slot === s);
    const add = (type, pos, data = {}) => {
        const o = { type, id: ++serial, x: pos.x, z: pos.z, ...data };
        O.push(o);
        return o;
      },
      all = (type) => O.filter((o) => o.type === type && !o.dead),
      fx = (type, p, extra = {}) =>
        events.push({
          id: ++serial,
          t,
          type,
          x: p.x,
          z: p.z,
          y: p.y ?? -(p.level || 0) * 4,
          slot: p.slot,
          ...extra,
        });
    const kill = (p) => {
        if (!p.out) {
          p.out = t;
          fx(k === 'convoy' ? 'fall' : 'blast', p);
        }
      },
      walk = (o, q, v) => {
        const f = min(1, (v * 0.05) / max(0.001, d(o, q)));
        o.x += (q.x - o.x) * f;
        o.z += (q.z - o.z) * f;
      };
    function hit(p, o, v = 9, ms = 400) {
      if (p.safe > t || p.out || p.done || p.dropAt) return false;
      const a = Math.atan2(p.x - o.x, p.z - o.z);
      p.vx = v * sin(a);
      p.vz = v * cos(a);
      p.stun = t + ms;
      p.safe = t + ms + 950;
      fx('hit', p);
      return true;
    }
    function drop(p) {
      const m = Math.ceil(p.bag / 2);
      p.bag -= m;
      for (let i = 0; i < m; i++)
        add(
          'loot',
          {
            x: clamp(p.x + sin(i * 2.4) * 2, -R + 1, R - 1),
            z: clamp(p.z + cos(i * 2.4) * 2, -R + 1, R - 1),
          },
          { at: t + 350, expiry: t + 9000 },
        );
    }
    const wall = (x, z, w, b, type = 'wall') => add(type, { x, z }, { w, b });
    const inside = (p, o, m = 0) => abs(p.x - o.x) < o.w + m && abs(p.z - o.z) < o.b + m;
    function repel(p, o) {
      if (!inside(p, o, 0.43)) return;
      if (o.w - abs(p.x - o.x) < o.b - abs(p.z - o.z)) p.x = o.x + Math.sign(p.x - o.x || 1) * (o.w + 0.43);
      else p.z = o.z + Math.sign(p.z - o.z || 1) * (o.b + 0.43);
    }
    const grid = () => {
      for (let i of [-1, 1]) for (let j of [-1, 1]) wall(i * R * 0.44, j * R * 0.4, 2, 0.65);
    };
    const floorAt = (p) =>
      near(
        p,
        all('tile').filter((o) => o.level === p.level && inside(p, o, 0.02)),
      );
    const side = n > 4 ? 7 : 5;
    function crack(o, delay) {
      if (o && !o.breakAt) {
        o.breakAt = t + delay;
        fx('crack', o);
      }
    }

    function shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = floor(random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }
    // One choice per aisle. Each binary combination is unique for up to eight seats.
    const baskets = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
    function order(p, i) {
      const used = new Set(P.filter((q) => q !== p).map((q) => q.mask));
      const mask =
        baskets
          .slice(i)
          .concat(baskets.slice(0, i))
          .find((v) => !used.has(v) && v !== p.mask) ?? p.mask;
      p.mask = mask;
      p.list = [0, 1, 2].map((j) => 2 * j + ((mask >> j) & 1));
    }
    function cabins() {
      const a = live(),
        count = a.length + 1;
      meta.round = ++round;
      meta.capacity = a.length - 1;
      meta.alarm = t + 5400;
      meta.wave = t + 11400;
      next = t + 13000;
      for (const o of all('door')) o.dead = true;
      const angle = random();
      for (let i = 0; i < count; i++) add('door', ring(i + angle, count, 6.6), { close: meta.wave, face: Math.atan2(-ring(i + angle,count,6.6).x,-ring(i + angle,count,6.6).z) });
      shuffle(a).forEach((p, i) => {
        Object.assign(p, ring(i + angle, a.length, 2.1), {
          lock: false,
          stun: t + 450,
          vx: 0,
          vz: 0,
          mx: 0,
          mz: 0,
          safe: t + 1100,
        });
        p.cd[0] = 0;
      });
    }
    function closeDoors(a) {
      // Each occupied entrance has priority. Spare seats rescue the closest runner, so only one drops.
      const doors = all('door').filter((o) => o.green && !o.closed),
        waiting = new Set(a.filter(p => !p.lock));
      const pool = shuffle([...waiting]).flatMap((p) =>
        doors.map((o) => ({ p, o, gap: d(p, o), available: p.online && p.lastMotion >= meta.alarm - 5400 })),
      );
      pool.sort((u, v) => Number(v.available) - Number(u.available) || u.gap - v.gap);
      for (const { o, p } of pool) {
        if (o.closed || !waiting.has(p)) continue;
        // A spare life keeps the elimination cadence, without entering a cabin.
        waiting.delete(p);
        o.closed = true;
        fx('pulse', p);
      }
      for (const p of waiting) kill(p);
      fx('wave', { x: 0, z: 0 });
      if (a.length === 2) meta.endAt = t + 1450;
    }
    function recover(p, pos, grace = 1800) {
      Object.assign(p, pos, { vx: 0, vz: 0, mx: 0, mz: 0, vy: 0, y: 0, safe: t + grace, stun: t + 200 });
      fx('pulse', p);
    }
    function convoyFall(p) {
      if (t < 45000) {
        const lane = all('truck').sort(
          (a, b) =>
            min(...P.filter((q) => q !== p).map((q) => d(q, b))) -
            min(...P.filter((q) => q !== p).map((q) => d(q, a))),
        )[0];
        recover(p, { x: lane.x, z: lane.z + 1 });
        p.falls = (p.falls || 0) + 1;
      } else kill(p);
    }
    // Pick a random minimum-repeat derangement for the connected roster.
    let assignment = '',
      lastPairs = new Map(),
      pairs = new Map();
    function controls(cycle, switched) {
      const ids = P.filter((p) => p.online).map((p) => p.slot),
        key = cycle + '-' + switched + '-' + ids.join('.');
      if (key === assignment) return;
      assignment = key;
      P.forEach((p) => (p.driver = p.slot));
      if (!switched || ids.length < 2) return;
      let win,
        best = Infinity;
      for (let j = 0; j < 60; j++) {
        const order = shuffle(ids.slice()),
          pair = new Map(order.map((id, i) => [id, order[(i + 1) % order.length]]));
        const cost = ids.reduce(
          (v, i) => v + (lastPairs.get(i) === pair.get(i) ? 10 : 0) + (pairs.get(i + ':' + pair.get(i)) || 0),
          0,
        );
        if (cost < best) {
          win = pair;
          best = cost;
        }
        if (!best) break;
      }
      lastPairs = win;
      for (const [i, driver] of win) {
        by(i).driver = driver;
        const key = i + ':' + driver;
        pairs.set(key, (pairs.get(key) || 0) + 1);
      }
    }
    function bomb() {
      const eligible = live().filter((p) => !p.fuse);
      const available = eligible.filter((p) => !(p.grace > t));
      const a = available.length ? available : eligible;
      if (!a.length) return;
      const p = rand(a);
      p.fuse = min(
        duration - 50,
        t + min(24000, (duration - t) / max(1, live().length - 1)) * (0.82 + 0.16 * random()),
      );
      p.grace = t + 850;
      fx('alarm', p);
    }
    function truckX(i, s) {
      return (i - 1) * (5.35 + 0.8 * sin(s * 1.4)) + 1.9 * sin(s * 0.66);
    }
    function init() {
      if (race)
        P.forEach((p, i) => {
          p.x = (i - (n - 1) / 2) * 1.5;
          p.z = 0;
        });
      switch (k) {
        case 'convoy':
          for (let i = 0; i < 3; i++) add('truck', { x: truckX(i, 0), z: 0 }, { lane: i, w: 2.25, b: 8 });
          P.forEach((p, i) => {
            p.x = truckX(i % 3, 0);
            p.z = 2 - 2 * floor(i / 3);
          });
          next = 2300;
          break;
        case 'fuse':
          if (n > 2) P.forEach((p, i) => Object.assign(p, ring(i + 0.22, n, R * 0.32)));
          P.forEach((p) => (p.lives = n <= 3 ? 3 : n <= 5 ? 2 : 1));
          grid();
          for (let i = 0; i < 4; i++) add(i % 2 ? 'boost' : 'gate', ring(i, 4, R - 1.5));
          bomb();
          break;
        case 'market':
          for (let j = 0; j < 3; j++) {
            const x = (j - 1) * 5.6;
            for (const z of [-4.6, 4.6]) {
              wall(x, z, 0.93, 2.15, 'shelf');
              for (const sign of [-1, 1])
                for (let i = 0; i < 2; i++)
                  add(
                    'food',
                    { x: x + sign * 1.67, z: z + (i - 0.5) * 2.25 },
                    { item: 2 * j + (z < 0 ? 1 - i : i), stock: 1 },
                  );
            }
          }
          for (const side of [-1, 1]) add('till', { x: side * 3, z: R - 1 });
          P.forEach((p, i) => {
            p.orders = 0;
            order(p, i);
            p.cart = [];
            p.x = (i - (n - 1) / 2) * 1.44;
            p.z = 0;
          });
          break;
        case 'rubble':
          for (let level = 0; level < 3; level++)
            for (let i = 0; i < side; i++)
              for (let j = 0; j < side; j++) {
                const x = (i - (side - 1) / 2) * 3,
                  z = (j - (side - 1) / 2) * 3;
                add('tile', { x, z }, { level, w: 1.5, b: 1.5, y: -level * 4 });
                if ((abs(x) === 3 && abs(z) === 3) || (x === 0 && abs(z) === 6))
                  add('pillar', { x, z }, { level, w: x ? 0.55 : 1.45, b: 0.55, y: -level * 4 });
              }
          P.forEach((p, i) => {
            Object.assign(p, ring(i + 0.32, n, n > 4 ? 7.6 : 5.1));
            p.level = 0;
          });
          next = 9000;
          break;
        case 'coop':
          meta.teams = n >= 4 && n % 2 === 0;
          const sides = meta.teams ? 2 : n;
          for (let i = 0; i < sides; i++) add('nest', ring(i, sides, R - 1.7), { slot: i });
          shuffle(P.slice()).forEach((p, i) => {
            p.side = i % sides;
            p.personal = 0;
            const home = all('nest')[p.side];
            p.z = home.z * 0.74;
            p.x = home.x * 0.74 + (meta.teams ? (floor(i / 2) - (n / 2 - 1) / 2) * 1.65 : 0);
          });
          for (let i = 0; i < n * 3 + 4; i++)
            add('hen', spot(6), { value: i % 7 === 0 ? 3 : i % 5 === 0 ? -1 : 1, seed: random() * 6 });
          break;
        case 'highway':
          for (let j = 1; j < L / 3; j++)
            if (j % 3) {
              const dir = j % 2 ? 1 : -1;
              for (let i = 0; i < 2; i++)
                add(
                  'car',
                  { x: i * (R + 4) - R, z: -3 * j },
                  {
                    lane: j,
                    v: dir * (4 + (j % 4)),
                    speed: 0,
                    model: (i + j) % 5,
                    w: [1.4, 2.4, 3, 1.5, 1.5][(i + j) % 5],
                    b: 0.78,
                  },
                );
            } else add('light', { x: j % 2 ? 5 : -5, z: -3 * j });
          break;
        case 'polarity':
          meta.radius = R;
          meta.pad = 3.7;
          meta.zone = { x: 0, z: 0 };
          P.forEach((p, i) => Object.assign(p, ring(i + 0.5, n, R * 0.46)));
          for (let i = 0; i < 4; i++) add('magnet', ring(i, 4, R + 0.7), { sign: i % 2 ? 1 : -1 });
          break;
        case 'stalls':
          cabins();
          break;
        case 'jets':
          P.forEach((p, i) => {
            Object.assign(p, ring(i + 0.21, n, R * 0.52));
            p.h = Math.atan2(-p.x, -p.z);
            p.safe = 1250;
            p.cd[0] = 1250;
          });
          break;
        case 'vault':
          P.forEach((p, i) => Object.assign(p, ring(i + 0.22, n, R * 0.74), { safe: 4500 }));
          grid();
          for (let i = 0; i < 2; i++) add('cop', ring(i + 0.5, 2, R - 1));
          add('van', ring(0, 4, R - 1));
          add('laser', spot(), { w: 4, b: 0.15 });
          for (const x of [-4, 4]) wall(x, 0, 0.35, 2, 'shutter');
          next = 15000;
          break;
        case 'swap':
          for (let j = 1; j < 26; j++)
            add(
              j % 3 ? 'bar' : 'pit',
              { x: 0, z: -6 * j },
              { w: j % 3 ? R * 0.47 : R, b: j % 3 ? 0.42 : 0.92 },
            );
          break;
        case 'den':
          P.forEach((p, i) => Object.assign(p, ring(i + 0.22, n, R * 0.75)));
          grid();
          meta.wake = 0;
          for (let i = 0; i < 4; i++) add('chime', ring(i + 0.5, 4, 4.6), { w: 1.85, b: 1.85 });
          for (let i = 0; i < n + 4; i++) add('loot', ring(i + 0.25, n + 4, 2.9), { at: 0 });

          add('beast', { x: 0, z: 0 }, { mode: 'sleep', h: 0 });
          add('exit', { x: 0, z: R - 1 });
          break;
      }
    }

    init();
    // Empty seats have a short reconnect window. Idle players cannot win survival by standing still.
    const inactive = (p) => t - (p.lastMotion || 0) > 18000;

    let noiseBudget = 0;
    function world(a) {
      const s = t / 1000;
      switch (k) {
        case 'convoy':
          meta.tunnel = t % 15500 >= 11800;
          for (const o of all('truck')) {
            const x = truckX(o.lane, s),
              z = 1.65 * sin(1.2 * s + o.lane);
            for (const p of a)
              if (!p.dropAt && !p.y && inside(p, o)) {
                p.x += x - o.x;
                p.z += z - o.z;
              }
            o.x = x;
            o.z = z;
            o.b = 8 - floor(t / 17000);
            o.warning = t % 17000 > 15000;
            o.dx = sin(s * 0.66);
            o.speed = 5 + (3 * t) / duration + 2 * sin(s * 1.2);
            if (t % 8000 === 5500) {
              o.alert = t + 1700;
              if (!o.lane) fx('alarm', o);
            }
            if (t % 8000 === 7200)
              for (const p of a) if (!p.y && inside(p, o) && !p.dropAt) p.vz += 3 + (t / duration) * 4;
          }
          if (t >= next) {
            const b = rand(all('truck'));
            add(
              round++ % 4 === 3 ? 'arch' : 'crate',
              { x: b.x, z: b.z - 11 },
              { lane: b.lane, w: round % 4 ? 0.72 : 2.35, b: 0.48 },
            );
            fx('horn', b);
            next = t + 3700 - t / 45;
          }
          for (const o of O)
            if (o.lane != null && o.type !== 'truck') {
              o.z += 0.05 * all('truck')[o.lane].speed;
              o.x = all('truck')[o.lane].x + (o.type === 'crate' ? 1.25 * sin(s * 3) : 0);
              if (o.z > 11) o.dead = true;
            }
          break;
        case 'fuse':
          for (const p of a)
            if (p.fuse && t >= p.fuse) {
              p.burns = (p.burns || 0) + 1;
              p.lives--;
              if (p.lives <= 0 && t >= 47000) kill(p);
              else {
                p.lives = max(1, p.lives);
                p.grace = t + 1900;
                p.stun = t + 600;
                fx('blast', p);
              }
              p.fuse = 0;
            }
          if (live().length > 1 && !live().some((p) => p.fuse)) bomb();
          if (live().length >= 5 && t > 8000 && live().filter((p) => p.fuse).length === 1) bomb();
          if (t >= next) {
            add('trap', spot(), { expiry: t + 5500 });
            next = t + 3500;
          }
          for (const p of P)
            if (
              p.out &&
              !p.used &&
              inputs.get(p.slot).edge & 1 &&
              t > p.out + 1500 &&
              t > (meta.ghost || 0)
            ) {
              add('trap', spot(5), { expiry: t + 2400 });
              p.used = true;
              meta.ghost = t + 4500;
            }
          break;
        case 'rubble':
          for (const o of all('debris'))
            if (o.expiry - t === 100)
              for (const p of a) if (p.level === o.level && d(o, p) < 1.9) hit(p, o, 7);
          if (t >= next) {
            fx('alarm', a[0] || P[0]);
            meta.quake = t + 1950;
            next = t + 9000;
            for (const o of all('tile')) if (random() < 0.055 + (t / duration) * 0.16) crack(o, 1950);
          }
          for (const o of O)
            if (o.breakAt <= t) {
              o.dead = true;
              fx('crack', o);
              if (o.type === 'pillar') {
                for (const f of all('tile')) if (f.level === o.level && d(f, o) < 3.1) crack(f, 1050);
              } else {
                for (const block of all('pillar'))
                  if (block.level === o.level && inside(block, o)) block.dead = true;
                add('debris', o, { level: o.level + 1, expiry: t + 650 });
              }
            }
          break;
        case 'coop':
          if (t % 17000 === 0) add('rooster', spot(), { expiry: t + 7500 });
          for (const o of all('hen')) {
            if (o.owner != null) continue;
            if (o.fuse <= t && o.carrier == null) {
              fx('blast', o);
              for (const p of a) if (d(p, o) < 3) hit(p, o);
              Object.assign(o, spot(4));
              delete o.fuse;
              continue;
            }
            if (o.carrier != null) {
              const p = by(o.carrier);
              o.x = p.x;
              o.z = p.z;
              if (!p.online) {
                o.carrier = null;
                continue;
              }
              if (o.fuse <= t) {
                fx('blast', o);
                for (const q of a) if (d(q, o) < 3.5) hit(q, o, 12, 600);
                o.carrier = null;
                Object.assign(o, spot(4));
                delete o.fuse;
              }
              continue;
            }
            const q = near(o, a, 4),
              h = q ? Math.atan2(o.x - q.x, o.z - q.z) : o.seed + sin(o.seed + s) * 3;
            o.x = clamp(o.x + sin(h) * (q ? 0.19 : 0.064), -R + 1, R - 1);
            o.z = clamp(o.z + cos(h) * (q ? 0.19 : 0.064), -R + 1, R - 1);
          }
          for (const o of all('rooster')) {
            const q = near(o, a);
            if (q) {
              walk(o, q, 6.8);
              if (d(q, o) < 1.3 && hit(q, o, 13)) {
                const hen = all('hen').find((h) => h.carrier === q.slot);
                if (hen) hen.carrier = null;
              }
            }
          }
          for (const o of all('egg')) {
            o.x += o.vx;
            o.z += o.vz;
            const q = near(
              o,
              a.filter((p) => p.side !== by(o.slot).side),
              0.94,
            );
            if (q) {
              if (q.side !== by(o.slot).side && hit(q, o, 5, 500)) {
                const hen = all('hen').find((h) => h.carrier === q.slot);
                if (hen) {
                  hen.carrier = null;
                  hen.x = q.x;
                  hen.z = q.z;
                  fx('flap', hen);
                }
              }
              o.dead = true;
            }
          }
          break;
        case 'highway': {
          for (const o of all('car')) {
            const stage = floor(o.lane / 21),
              stop = meta.until > t && [meta.stop, meta.stop + 1].includes(o.lane);
            const speed = o.v * (0.82 + 0.12 * stage) * (o.model >= 3 ? 1.24 : 1);
            const side = Math.sign(o.v),
              progress = o.x * side;
            // Stop traffic at the approach, not on top of the crossing.
            const target = stop && (o.braking || progress < -R + o.w + 1.5) ? 0 : speed;
            if (!target && abs(o.speed) > 1 && !o.braking) {
              fx('brake', o);
              o.braking = true;
            }
            if (target) o.braking = false;
            o.speed += clamp(target - o.speed, -0.5, 0.5);
            o.x += o.speed * 0.05;
            if (o.model === 4) o.z = -o.lane * 3 + 0.52 * sin(2 * s + o.id);
            if (abs(o.x) > R + 4) {
              o.x = -side * (R + 3.9);
              if (a.some((p) => abs(p.z - o.z) < 6)) fx('horn', o);
            }
          }
          break;
        }
        case 'polarity': {
          const phase = t % 8000,
            cycle = floor(t / 8000),
            magnets = all('magnet');
          if (phase === 50) {
            meta.pole = meta.pole == null ? floor(random() * 4) : (meta.pole + 1 + floor(random() * 3)) % 4;
            meta.zone = ring(meta.pole + 2, 4, cycle ? R * 0.31 : 0);
            meta.pad = 3.8 - 0.11 * cycle;
            meta.bell = t + 7150;
            meta.pull = t + (cycle ? 3150 : 4500);
          }
          const pole = magnets[meta.pole];
          pole.warn = phase >= 1350 && phase < 7200;
          pole.active = t >= meta.pull && phase < 7200;
          if (phase === 1350) fx('alarm', pole);
          if (pole.active)
            for (const p of a) {
              const f = (0.6 + 0.048 * cycle) / max(1, d(p, pole));
              p.vx += (pole.x - p.x) * f;
              p.vz += (pole.z - p.z) * f;
            }
          if (phase === 7200) {
            fx('wave', meta.zone);
            for (const p of a)
              if (p.online && p.lastMotion > t - 7500 && d(p, meta.zone) <= meta.pad) {
                p.score++;
                fx('bank', p);
              }
          }
          break;
        }
        case 'stalls': {
          if (t >= next && a.length > 1) cabins();
          if (t === meta.alarm) {
            const doors = shuffle(all('door'));
            doors.forEach((o, i) => {
              o.green = i < meta.capacity;
              o.fake = !o.green;
            });
            fx('alarm', doors[0]);
          }
          if (t === meta.wave) closeDoors(a);
          break;
        }
        case 'jets':
          break;
        case 'vault': {
          const v = all('van')[0],
            beam = all('laser')[0];
          beam.z = sin(s * 0.7) * 4;
          beam.x = cos(s * 0.6) * 4;
          for (const o of all('shutter')) {
            o.open = t % 8500 < 5600;
            o.warn = o.open && t % 8500 > 4300;
          }
          meta.route = next - t <= 3000 && next < duration ? ring(round + 1, 4, R - 1) : null;
          if (next - t === 3000 && next < duration) fx('horn', v);
          if (t >= next - 1800 && next < duration) {
            const a = ((round + (t - next + 1800) / 1800) * PI) / 2;
            v.x = sin(a) * (R - 1);
            v.z = cos(a) * (R - 1);
          }
          if (t >= next) {
            Object.assign(v, ring(++round, 4, R - 1));
            next = t + 15000;
            fx('alarm', v);
          }
          if (t === 73000) fx('alarm', { x: 0, z: 0 });
          if (t === 75000) {
            fx('blast', { x: 0, z: 0 });
            for (let i = 0; i < 32; i++) add('loot', spot(5), { at: t });
          }
          for (const o of all('cop')) {
            const q =
              near(
                o,
                a.filter((p) => p.bag),
              ) || near(o, a);
            if (q && t >= 4500) walk(o, q, 2.35 + (1.15 * t) / duration);
          }
          break;
        }
        case 'swap': {
          const cycle = floor(t / 10000),
            u = t % 10000;
          controls(cycle, t < 80000 && u >= 6200);
          // Keep a bijection even when two players reclaim on the same tick.
          if (t < 80000 && u >= 6200) {
            for (const body of a) {
              const pilot=by(body.driver), edge=inputs.get(body.driver).edge;
              if (edge & 4 && !(pilot.lockCD > t)) {
                pilot.signalLock=t+850; pilot.lockCD=t+12500;
                fx('pulse',body);
              }
            }
            for (const pilot of a) {
              if (pilot.driver===pilot.slot || !(inputs.get(pilot.slot).edge & 2) || pilot.takeCD>t) continue;
              const body=a.find(q=>q.driver===pilot.slot);
              if (!body) continue;
              if (by(pilot.driver).signalLock>t) {
                pilot.takeCD=t+950;
                fx('clang',pilot);
                continue;
              }
              body.driver=pilot.driver;
              pilot.driver=pilot.slot;
              pilot.takeCD=t+14500;
              fx('pass',pilot);
            }
          }

          if (t < 80000 && (u === 6200 || !u)) fx('alarm', P[0]);
          for (const o of all('bar')) o.x = sin(s * 1.7 + o.id) * (R - o.w);
          break;
        }
        case 'den': {
          const o = all('beast')[0],
            q = near(o, a);
          if (!q) break;
          // Cap the combined sound per 50 ms step, independent of room size.
          noiseBudget = 0.85;
          if (o.awake && t >= o.awake + 16500) {
            Object.assign(o, { awake: 0, mode: 'sleep', impact: 0, priority: 0, target: null, culprit: null });
            meta.wake = 0;
          }
          if (!o.awake && meta.wake < 100) meta.wake = max(0, meta.wake - 0.1);
          if (!o.awake && meta.wake >= 100) {
            o.awake = t;
            // Early chases end without cutting the match short.
            if (t + 16500 >= 60000) meta.endAt = min(duration, t + 16500);
            meta.wake = 100;
            fx('roar', o);
            o.next = t + 3500;
          }
          if (o.awake) {
            const target =
              o.priority > t ? o.target : by(o.culprit)?.online && o.awake + 3500 > t ? by(o.culprit) : q;
            o.mode = t < o.awake + 1550 ? 'rise' : 'rage';
            if (t >= o.next) {
              o.impact = t + 1500;
              o.mark = { x: q.x, z: q.z };
              o.next = t + 6500;
              fx('alarm', o.mark);
            }
            if (o.impact > t) o.mode = 'wind';
            else if (t === o.impact) {
              fx('blast', o.mark);
              for (const p of a) if (d(o.mark, p) < 3.4 && p.y < 1 && hit(p, o.mark, 10, 600)) drop(p);
              for (const wall of all('wall'))
                if (d(o.mark, wall) < 4) {
                  wall.dead = true;
                  fx('crack', wall);
                }
            }
            if (o.mode === 'rage') {
              walk(o, target, 3.8 + t / duration);
              for (const obstacle of all('wall'))
                if (inside(o, obstacle, 0.95)) {
                  obstacle.dead = true;
                  fx('crack', obstacle);
                }
            }
          } else {
            o.mode = meta.wake < 25 ? 'sleep' : meta.wake < 60 ? 'alert' : 'search';
            if (o.mode !== 'sleep' && t % 5000 === 0) fx('growl', o);
            if (o.mode === 'search' && o.target) walk(o, o.target, 1.4);
            else if (o.mode === 'sleep') walk(o, { x: 0, z: 0 }, 2.8);
          }
          o.h = Math.atan2(q.x - o.x, q.z - o.z);
          if (o.mode === 'rage' && d(o, q) < 1.8 && hit(q, o, 11, 600)) {
            drop(q);
            fx('roar', o);
          }
          break;
        }
      }
      if (['den', 'vault'].includes(k) && all('loot').length < n * 2 + 6 && t % 350 === 0) {
        const pos = k === 'den' ? ring(random(), 1, 2 + random() * 2) : spot(4);
        if (!(k === 'den' && d(pos, all('exit')[0]) < 3) && !O.some((o) => o.w && inside(pos, o, 0.55)))
          add('loot', pos, { at: t });
      }
    }
    function noise(p, v) {
      const o = all('beast')[0];
      if (o.awake || p.quiet || !p.online) return;
      const actual = min(v, p.allowance ?? 12);
      if (actual <= 0) return;
      p.allowance = (p.allowance ?? 12) - actual;
      const heard = min(actual, noiseBudget);
      noiseBudget -= heard;
      meta.wake = min(100, meta.wake + heard);
      p.noise = min(100, (p.noise || 0) + actual * 3);
      if (p.noise > 25 && !(p.rustle > t)) {
        p.rustle = t + 1800;
        fx('rustle', p);
        o.culprit = p.slot;
        if (!(o.priority > t)) {
          o.target = { x: p.x, z: p.z };
          o.priority = t + 900;
        }
      }
    }
    function move(p, a) {
      const c = inputs.get(p.driver),
        valid = c.until >= t && p.stun <= t && !p.lock;
      let x = valid ? c.x : 0,
        z = valid ? c.z : 0;
      const use = (i, ms, held = false) => {
        if (!valid || !((held ? c.keys : c.edge) & (1 << i)) || p.cd[i] > t) return false;
        p.cd[i] = t + ms;
        p.action = t + 330;
        p.skill = i;
        return true;
      };
      if (k === 'convoy' && p.dropAt) {
        const truck = all('truck')[p.hook],
          age = t - p.dropAt;
        if (age < 580) {
          p.x = clamp(p.x, truck.x - truck.w - 0.33, truck.x + truck.w + 0.33);
          p.z = clamp(p.z, truck.z - truck.b - 0.33, truck.z + truck.b + 0.33);
        }
        if (age < 580 && valid && c.edge & 1) {
          recover(p, { x: truck.x, z: clamp(p.z, truck.z - truck.b + 0.6, truck.z + truck.b - 0.6) }, 1450);
          p.dropAt = 0;
        } else if (age >= 1650) {
          convoyFall(p);
          p.dropAt = 0;
        }
        return;
      }
      if (k === 'stalls' && p.lock) {
        const door = all('door').find((o) => o.slot === p.slot);
        if (door) {
          p.x += (door.x - p.x) * 0.26;
          p.z += (door.z - p.z) * 0.26;
          p.speed = 0;
        }
        return;
      }
      const rivals = a.filter((q) => p !== q && !q.dropAt && !q.lock && q.level === p.level),
        target = near(p, rivals, 2.65);
      let speed =
        k === 'highway'
          ? 4.15
          : k === 'vault'
            ? 4.95
            : k === 'market'
              ? 5
              : k === 'polarity'
                ? 5.2
                : k === 'convoy'
                  ? 5.6
                  : 5.45;
      if (k === 'vault') speed -= p.bag * 0.21;
      if (k === 'den') {
        p.noise = max(0, (p.noise || 0) - 0.22);
        p.allowance = min(12, (p.allowance ?? 12) + 0.6);
        p.quiet = !!(valid && c.keys & 1);
        p.risk = !!all('chime').find((o) => inside(p, o)) || d(p, all('beast')[0]) < 4.25;
        speed = (p.quiet ? 2.65 : 5.65) - p.bag * 0.15;
        if (hypot(x, z) > 0.2 && p.risk) noise(p, 0.7 + 0.13 * p.bag);
      }
      if (k === 'swap') speed = 4.85;
      if (k === 'market' || k === 'fuse') {
        if (use(0, 3200)) p.boost = t + (k === 'market' ? 880 : 260);
        if (p.boost > t) speed = 12;
      }
      if (valid && (x || z || c.keys)) p.lastMotion = t;
      if (k === 'jets') {
        if (!(p.boost > t) && use(1, 2400)) {
          p.parry = t + 300;
          fx('pulse', p);
        }
        if (valid && (x || z)) {
          const delta = Math.atan2(x, z) - p.h;
          p.turn = clamp(Math.atan2(sin(delta), cos(delta)), -0.48, 0.48);
          p.h += p.turn;
        } else p.turn = 0;
        if (!(p.parry > t) && use(0, 2950)) {
          p.boost = t + 650;
          fx('pulse', p);
        }
        speed = p.stun > t ? 0 : p.boost > t ? 14 : valid && (x || z) ? 6 : 0;
        x = sin(p.h);
        z = cos(p.h);
      } else if (x || z) p.h = Math.atan2(x, z);
      const jump = k === 'den' ? 2 : 0;
      if (['convoy', 'rubble', 'highway', 'swap'].includes(k) && !p.y && use(jump, 900)) {
        p.vy = 8;
      }
      p.y = max(0, p.y + 0.05 * p.vy);
      p.vy = p.y ? p.vy - 1 : 0;
      if (k === 'polarity' && !(p.fieldUntil > t) && (use(0, 2400) || use(1, 2400))) {
        p.fieldUntil = t + 2400;
        p.cd[0] = p.cd[1] = p.fieldUntil;
        const push = p.skill === 1;
        for (const q of rivals) {
          const gap = d(p,q);
          if (gap > 5 || gap < .01 || q.insulated > t) continue;
          const force = (push ? 12 : -10) * (1-gap/8) / gap;
          q.vx += (q.x-p.x)*force;
          q.vz += (q.z-p.z)*force;
          q.insulated = t + 600;
        }
        fx(push ? 'repel' : 'attract', p);
      }
      if (k === 'polarity' && use(2, 3100)) {
        const h = x || z ? p.h : Math.atan2(meta.zone.x - p.x, meta.zone.z - p.z);
        p.vx = sin(h) * 12;
        p.vz = cos(h) * 12;
        fx('pulse', p);
      }
      const slide = k === 'jets' ? 0.35 : k === 'market' ? 0.84 : 0.32;
      p.mx = (p.mx || 0) * slide + (1 - slide) * x * speed;
      p.mz = (p.mz || 0) * slide + (1 - slide) * z * speed;
      p.x += 0.05 * (p.mx + p.vx);
      p.z += 0.05 * (p.mz + p.vz);
      p.vx *= 0.83;
      p.vz *= 0.83;
      p.speed = hypot(p.mx, p.mz);
      if (p.speed > 0.3 && valid && (x || z)) p.effort++;
      for (const o of O)
        if (
          ['wall', 'shelf', 'pillar', 'shutter'].includes(o.type) &&
          o.level === p.level &&
          !o.open &&
          inside(p, o, 0.43)
        ) {
          repel(p, o);
          if (k === 'den' && p.speed > 4 && !(p.bump > t)) {
            noise(p, 16);
            p.bump = t + 900;
          }
        }
      if (
        (k === 'highway' || k === 'convoy' || k === 'vault') &&
        use(k === 'vault' ? 0 : 1, 1600) &&
        target &&
        hit(target, p, 14) &&
        k === 'vault'
      )
        drop(target);
      if (k === 'convoy') {
        if (use(2, 3300) && target && hit(target, p, -4, 480)) {
          p.hold = target.slot;
          p.release = t + 450;
        }
        if (p.hold != null) {
          const q = by(p.hold);
          if (q.out || d(p, q) > 3.15 || p.stun > t) p.hold = null;
          else if (t < p.release) {
            q.x = p.x + sin(p.h);
            q.z = p.z + cos(p.h);
            q.vx = q.vz = 0;
          } else {
            q.vx = sin(p.h) * 11;
            q.vz = cos(p.h) * 11;
            fx('hit', q);
            p.hold = null;
          }
        }
        const b = all('truck').find((o) => inside(p, o, 0.08));
        if (!b && !p.y && !p.dropAt) {
          p.dropAt = t;
          const edge = near(p, all('truck'));
          p.hook = edge.lane;
          p.h = Math.atan2(edge.x - p.x, edge.z - p.z);
          p.vx = p.vz = 0;
          fx('fall', p);
        }
        if (b && !p.y) {
          p.vx += 0.055 * b.dx;
          p.vz += 0.045 * (b.speed - 10);
        }
        for (const o of O)
          if ((o.type === 'crate' || o.type === 'arch') && inside(p, o, 0.26) && p.y < 1.1)
            hit(p, { x: p.x, z: p.z - 1 }, 16);
      } else if (k === 'polarity' || k === 'jets' || k === 'stalls') {
        const limit = k === 'stalls' ? 7.35 : R - 0.65,
          radius = hypot(p.x, p.z);
        if (radius > limit) {
          const h = Math.atan2(p.x, p.z);
          p.x = limit * sin(h);
          p.z = limit * cos(h);
          if (k === 'jets') {
            if (p.boost > t) {
              p.boost = 0;
              p.stun = t + 250;
              fx('hit', p);
            }
            p.vx = -sin(h) * 5;
            p.vz = -cos(h) * 5;
            p.h = h + PI;
          }
        }
      } else if (k === 'rubble') {
        if (use(1, 1750)) {
          p.swing = t;
          p.action = t + 1150;
          p.aim = p.h;
        }
        if (p.swing && t - p.swing === 550) {
          const front = { x: p.x + sin(p.aim) * 2, z: p.z + cos(p.aim) * 2 };
          const o =
            near(
              front,
              all('pillar').filter((o) => o.level === p.level),
              1.6,
            ) || floorAt({ ...front, level: p.level });
          if (o) {
            const steel = o.type === 'pillar',
              wood = !steel && ((o.x + o.z) / 3 + o.level) % 2 === 0;
            fx(steel ? 'clang' : wood ? 'splinter' : 'hammer', o);
            if (steel || !wood) {
              o.damage = (o.damage || 0) + 1;
              if (o.damage >= (steel ? 3 : 2)) crack(o, 850);
            } else crack(o, 650);
          }
          const enemy = near(front, rivals, 1.8);
          if (enemy) hit(enemy, p, 8);
        }
        if (!p.y && !floorAt(p) && !(p.fall > t)) {
          p.level++;
          p.fall = t + 300;
          fx('fall', p);
          if (p.level >= 3) {
            const tile = near(
              p,
              all('tile').filter((o) => o.level === 0 && !o.breakAt),
            );
            if (t < 42000 && tile) {
              p.level = 0;
              recover(p, { x: tile.x, z: tile.z });
              p.falls = (p.falls || 0) + 1;
            } else kill(p);
          }
        }
      } else if (race) {
        if (k === 'highway') {
          if (!(meta.until > t) && near(p, all('light'), 2.4) && use(2, 6500)) {
            const o = near(p, all('light'), 2.4);
            if (o) {
              meta.stop = o.lane ?? -o.z / 3 + 1;
              meta.until = t + 5200;
              fx('pulse', p);
            }
          }
          p.ride = false;
          for (const o of all('car'))
            if (abs(p.z - o.z) < 1.2 && inside(p, o, 0.27) && abs(o.speed) > 0.45) {
              if (o.model === 1 && (p.y > 0.75 || p.roof === o.id)) {
                p.ride = true;
                p.roof = o.id;
                p.x += o.speed * 0.05;
              } else if (p.safe <= t) {
                hit(p, o, 12);
                p.reset = t + 440;
              }
            }
          if (!p.ride) p.roof = null;
        } else
          for (const o of O)
            if (inside(p, o, 0.2) && (o.type === 'bar' || p.y < 0.75)) {
              if (o.type === 'pit' && p.safe <= t && !p.reset) {
                p.reset = t + 460;
                p.stun = t + 460;
                fx('fall', p);
              } else if (o.type === 'bar') {
                const oldZ = p.z - 0.05 * (p.mz + p.vz);
                p.z = o.z + Math.sign(oldZ - o.z || 1) * (o.b + 0.43);
                if (!(p.bump > t)) {
                  p.bump = t + 800;
                  fx('hit', p);
                }
              }
            }
        if (k === 'swap') p.x = clamp(p.x, -R + 0.45, R - 0.45);
        if (abs(p.x) > R || p.reset <= t) {
          p.x = 0;
          p.z = -p.checkpoint - (k === 'swap' && p.checkpoint ? 2 : 0);
          p.safe = t + 1250;
          p.reset = undefined;
          p.vx = p.vz = 0;
          fx('fall', p);
        }
        p.z = min((k === 'swap' && p.checkpoint ? -1.45 : 1) - p.checkpoint, p.z);
        if (!p.reset) {
          const interval = k === 'swap' ? 18 : 9;
          p.checkpoint = max(p.checkpoint, floor((-p.z + (k === 'swap' ? -1.4 : 0.4)) / interval) * interval);
          p.score = max(p.score, floor(-p.z * 100));
          if (-p.z >= L) goal = true;
        }
      } else {
        p.x = clamp(p.x, -R, R);
        p.z = clamp(p.z, -R, R);
      }
    }
    function interact(p, a) {
      const c = inputs.get(p.driver),
        use = (i, ms) => {
          if (p.stun > t || p.lock || c.until < t || !(c.edge & (1 << i)) || p.cd[i] > t) return false;
          p.cd[i] = t + ms;
          p.action = t + 350;
          p.skill = i;
          return true;
        };
      const take = (type, r) =>
        near(
          p,
          all(type).filter((o) => !(o.at > t)),
          r,
        );
      const pickup = () => fx('gem', p);
      switch (k) {
        case 'fuse': {
          if (take('boost', 1) && !(p.pad > t)) {
            p.boost = t + 900;
            p.pad = t + 2200;
            pickup();
          }
          if (take('trap', 1.2)) hit(p, take('trap', 1.2), 5);
          const gate = take('gate', 1.2);
          if (gate && !(p.portal > t)) {
            Object.assign(p, ring(gate.z > 0 ? 2 : 0, 4, R - 3));
            p.portal = t + 1500;
            fx('pulse', p);
          }
          const q = near(
            p,
            a.filter((q) => q !== p && !q.fuse && !(q.grace > t)),
            1.55,
          );
          if (p.fuse && p.grace <= t && q && p.fuse - t > 400) {
            fx('pass', p, { to: q.slot });
            q.fuse = p.fuse;
            p.fuse = 0;
            p.grace = t + 2100;
            q.grace = t + 780;
            fx('alarm', q);
          }
          break;
        }
        case 'market': {
          const o = near(
            p,
            all('food').filter((o) => !(o.at > t) && p.list.includes(o.item) && !p.cart.includes(o.item)),
            1.04,
          );
          if (o && !(p.pick > t)) {
            p.cart.push(o.item);
            p.pick = t + 340;
            fx('pickup', o, { to: p.slot, item: o.item });
            if (o.loose) o.dead = true;
            else o.at = t + 4800;
          }
          if (take('till', 2) && p.cart.length === 3) {
            p.score += (6 + 5) * (t >= 75000 ? 2 : 1);
            p.orders++;
            p.cart = [];
            order(p, P.indexOf(p));
            fx('bank', p);
          }
          break;
        }
        case 'coop': {
          const nest = take('nest', 2),
            hens = all('hen'),
            carry = hens.find((h) => h.carrier === p.slot);
          if (carry && nest?.slot === p.side && carry.value > 0 && !(nest.open > t)) {
            carry.carrier = null;
            carry.owner = p.side;
            p.personal += carry.value;
            fx('bank', p);
          }
          if (!carry && use(0, 540)) {
            const o =
              near(
                p,
                hens.filter((h) => h.carrier == null && h.owner == null),
                2.15,
              ) ||
              (nest && nest.slot !== p.side && !(nest.safe > t) && hens.find((h) => h.owner === nest.slot));
            if (o) {
              if (o.owner != null) nest.safe = t + 3200;
              o.owner = null;
              o.carrier = p.slot;
              if (o.value < 0 && !o.fuse) o.fuse = t + 3600;
              fx('flap', p);
            }
          }
          if (use(1, 2300))
            add('egg', p, { slot: p.slot, vx: 0.76 * sin(p.h), vz: 0.76 * cos(p.h), expiry: t + 1050 });
          break;
        }
        case 'stalls': {
          if (t >= meta.wave || p.lock) break;
          for (const o of all('door')) {
            const dx=p.x-o.x, dz=p.z-o.z, a=sin(o.face), b=cos(o.face);
            const front=dx*a+dz*b, side=dx*b-dz*a;
            if (abs(side)>1.55 || abs(front)>1.52) continue;
            if (o.green && !o.closed && front>0.75 && abs(side)<1.04 && p.online &&
                p.stun<=t && c.until>=t && c.x*a+c.z*b < -.18) {
              o.closed=true; o.close=t; o.slot=p.slot;
              p.lock=true; p.score++;
              p.mx=p.mz=p.vx=p.vz=0;
              fx('bank',o);
              return;
            }
            if (abs(front)>=abs(side)) {
              const shift=Math.sign(front||1)*1.53-front;
              p.x+=shift*a; p.z+=shift*b;
            } else {
              const shift=Math.sign(side)*1.56-side;
              p.x+=shift*b; p.z-=shift*a;
            }
          }
          const q = near(
            p,
            a.filter((q) => q !== p && !q.lock),
            2.48,
          );
          if (q && use(0, 2450) && hit(q, p, 13, 340)) fx('pulse', p);
          break;
        }
        case 'den':
        case 'vault': {
          const den = k === 'den',
            o = take('loot', 1.25);
          if (o && p.bag < (den ? 5 : 10) && p.stun <= t && (!den || d(o, all('exit')[0]) > 2.3)) {
            o.dead = true;
            p.bag++;
            pickup();
            if (den) noise(p, 8);
          }
          if (den) {
            if (!(all('beast')[0].priority > t) && use(1, 6500)) {
              const b = all('beast')[0];
              b.target = { x: clamp(p.x + 8 * sin(p.h), -R, R), z: clamp(p.z + 8 * cos(p.h), -R, R) };
              b.priority = t + 2100;
              b.until = t + 3600;
              fx('crack', b.target, { fromX: p.x, fromZ: p.z });
            }
            if (p.bag && take('exit', 2)) {
              p.score += p.bag;
              p.bag = 0;
              fx('bank', p);
            }
          } else {
            const guard = take('cop', 1.3) || all('laser').find((o) => inside(p, o, 0.3));
            if (guard && hit(p, guard)) drop(p);
            if (p.bag && take('van', 2.25)) {
              p.score += p.bag;
              p.bag = 0;
              fx('bank', p);
            }
          }
          break;
        }
      }
    }
    const jetContacts=[];
    function resolveJets(){
      for(let i=jetContacts.length-1;i>=0;i--){
        const {u,v,deadline}=jetContacts[i];
        if(v.parry>t){
          v.parry=0;
          u.h=Math.atan2(u.x-v.x,u.z-v.z);
          u.safe=t;
          hit(u,v,16,320);
          v.safe=t+400;
          fx('clang',v);
        }else if(t<deadline)continue;
        else if(hit(v,u,19,370)){
          u.score++;
          u.safe=t+420;
          fx('blast',v);
          fx('bank',u);
        }
        jetContacts.splice(i,1);
      }
    }
    function step() {
      t += 50;
      events = events.filter((e) => t - e.t < 650).slice(-16);
      for (const o of O) if (o.expiry <= t) o.dead = true;
      world(live());
      const a = live();
      for (const p of a) {
        p.alive += p.stun > t ? 0 : 50;
        move(p, a);
      }
      for (let i = 0; i < a.length; i++)
        for (let j = 0; j < i; j++) {
          const p = a[i],
            q = a[j],
            r = d(p, q);
          if (p.dropAt || q.dropAt) continue;
          if (k === 'jets' && r < 1.9) {
            const hot = (u) => u.boost > t && u.online && u.stun <= t;
            const strike = (u, v) =>
              hot(u) && v.online && v.safe <= t && sin(u.h) * (v.x - u.x) + cos(u.h) * (v.z - u.z) > r * 0.27;
            const left = strike(p, q),
              right = strike(q, p);
            if (left && right) {
              p.boost = q.boost = 0;
              hit(p, q, 10, 260);
              hit(q, p, 10, 260);
              fx('blast', p);
            } else if (left || right) {
              const u = left ? p : q,
                v = left ? q : p;
              // Hold a contact for two ticks. Never trust a client timestamp.
              u.boost = 0;
              jetContacts.push({u,v,deadline:min(duration,t+100)});
            }
          }
          if (r > 1.38 || p.level !== q.level || p.lock || q.lock || abs(p.y - q.y) > 1) continue;
          if (k === 'market') {
            const impact = (u, v) => (u.mx * (v.x - u.x) + u.mz * (v.z - u.z)) / max(0.01, r);
            const [u, v] = impact(p, q) > impact(q, p) ? [p, q] : [q, p];
            if (impact(u, v) > 3.2) {
              if (k === 'market' && hit(v, u, 10, 240) && v.cart.length) {
                const food = add(
                  'food',
                  {
                    x: clamp(v.x + sin(u.h) * 1.9, -R + 1, R - 1),
                    z: clamp(v.z + cos(u.h) * 1.9, -R + 1, R - 1),
                  },
                  { loose: true, item: v.cart.pop(), at: t + 300, expiry: t + 9000 },
                );
                for (const shelf of all('shelf')) repel(food, shelf);
              }
            }
          }
          if (r < 0.88) {
            const h = Math.atan2(p.x - q.x, p.z - q.z),
              m = (0.88 - r) / 2;
            p.x += sin(h) * m;
            p.z += cos(h) * m;
            q.x -= sin(h) * m;
            q.z -= cos(h) * m;
          }
        }
      if (jetContacts.length) resolveJets();
      // A crowd can push the outer runner past the rim after movement is resolved.
      if (['polarity', 'jets', 'stalls'].includes(k)) {
        const limit = k === 'stalls' ? 7.35 : R - 0.65;
        for (const p of a) {
          const radius = hypot(p.x, p.z);
          if (radius > limit) {
            p.x *= limit / radius;
            p.z *= limit / radius;
          }
        }
      }
      // Resolve same-tick ties without a permanent seat advantage.
      const order=live();
      for (const p of k==='stalls'?shuffle(order):order) interact(p, live());
      if (k === 'coop')
        for (const p of P) {
          p.score = all('hen')
            .filter((h) => h.owner === p.side)
            .reduce((v, o) => v + o.value, 0);
          p.carry = all('hen').find((h) => h.carrier === p.slot)?.value;
        }
      for (const c of inputs.values()) c.edge = 0;
      for (let i = O.length - 1; i >= 0; i--) if (O[i].dead) O.splice(i, 1);
      if (survival && t > 55000 && live().some((p) => !inactive(p)))
        for (const p of live()) if (inactive(p)) kill(p);
      if (survival && live().length <= 1 && !meta.endAt) meta.endAt = t + 1350;
      if (t >= duration || goal || t >= meta.endAt) finish();
    }
    function finish() {
      phase = 'results';
      for (const p of P) {
        if (survival) p.score = p.out || t + 1;
        if (race) p.score = max(p.score, Math.round(-p.z * 100));
      }
      const compare = (a, b) =>
        b.score - a.score ||
        (k === 'den' ? (a.done || Infinity) - (b.done || Infinity) : 0) ||
        (k === 'stalls' ? (b.out || Infinity) - (a.out || Infinity) : 0) ||
        (k === 'rubble' ? a.level - b.level : 0) ||
        (k === 'coop' ? b.personal - a.personal : 0) ||
        (a.falls || a.burns || 0) - (b.falls || b.burns || 0) ||
        Number(b.online) - Number(a.online) ||
        b.effort - a.effort ||
        a.tie - b.tie;
      ranking = P.slice()
        .sort(compare)
        .map((p, i) => ({
          slot: p.slot,
          rank: i + 1,
          score: p.score,
          stat:
            k === 'stalls'
              ? p.out
                ? p.score + ' tur'
                : 'Son kalan'
              : survival
                ? p.out
                  ? (p.out / 1000).toFixed(1) + ' sn'
                  : 'Hayatta'
                : race
                  ? (p.score / 100).toFixed(1) + ' m'
                  : k === 'den' && !p.score
                    ? 'Teslim yok'
                    : p.score + ' puan',
        }));
    }
    function tick() {
      if (ranking) return false;
      if (now() < startsAt) {
        const changed =
          !cache || Math.ceil((startsAt - cache.serverTime) / 1000) !== Math.ceil((startsAt - now()) / 1000);
        if (changed) cache = null;
        return changed;
      }
      const until = min(duration, now() - startsAt);
      phase = 'play';
      while (!ranking && t + 50 <= until) step();
      rev++;
      cache = null;
      return true;
    }
    function input(slot, r) {
      const c = inputs.get(slot);
      if (
        !c ||
        now() >= endsAt ||
        phase !== 'play' ||
        !by(slot).online ||
        !r ||
        r.id !== id ||
        !Number.isSafeInteger(r.seq) ||
        r.seq <= (c.seq || 0) ||
        !Number.isInteger(r.keys) ||
        r.keys < 0 ||
        r.keys > 7 ||
        ![r.x, r.z].every((x) => Number.isFinite(x) && abs(x) <= 1) ||
        Object.keys(r).some((key) => !['id', 'seq', 'keys', 'x', 'z'].includes(key))
      )
        return { ok: false };
      const m = max(1, hypot(r.x, r.z));
      Object.assign(c, {
        seq: r.seq,
        x: r.x / m,
        z: r.z / m,
        edge: (c.edge || 0) | (r.keys & ~(c.keys || 0)),
        keys: r.keys,
        until: t + 350,
      });
      return { ok: true };
    }
    const clearInput = (slot) => {
      if (inputs.has(slot)) inputs.set(slot, { seq: inputs.get(slot).seq });
    };
    function setOnline(slot, value) {
      const p = by(slot);
      if (p) {
        p.online = value;
        if (!value) clearInput(slot);
        cache = null;
      }
    }
    const result = () => ranking?.map((o) => ({ ...o })) ?? null;
    let cache;
    function snapshot() {
      if (cache) return cache;
      const players = P.map(({ tie, effort, vx, vz, vy, mx, mz, alive, checkpoint, grace, fuse, ...p }) => ({
        ...p,
        inputSeq: inputs.get(p.slot).seq || 0,
        bomb: fuse ? (t + 3000 >= fuse ? -1 : Math.ceil((fuse - t) / 1000)) : 0,
      }));
      cache = JSON.parse(
        JSON.stringify(
          {
            id,
            kind: k,
            phase,
            startsAt,
            endsAt: meta.endAt ? min(endsAt, startsAt + meta.endAt) : endsAt,
            serverTime: now(),
            revision: rev,
            t,
            players,
            objects: O,
            meta,
            events,
            ranking: result(),
          },
          (_, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v),
        ),
      );
      return cache;
    }
    return { tick, input, clearInput, setOnline, snapshot, result };
  }
  // A deck cell is identified by its layer and grid index. Send an intact mask and only the pending fractures.
  function pack(state) {
    if (state.kind === 'highway') {
      const cars = [],
        signals = [];
      for (const o of state.objects)
        if (o.type === 'car') cars.push([o.id, o.x, o.z, o.model, o.v, o.speed, o.lane]);
        else signals.push([o.id, o.x, o.z]);
      return { ...state, objects: [], cars, signals };
    }
    if (state.kind !== 'rubble') return state;
    const side = state.players.length > 4 ? 7 : 5,
      rows = Array(3 * side).fill(0),
      pending = [],
      damage = [];
    const objects = state.objects.filter((o) => {
      if (o.type !== 'tile') return true;
      const row = o.level * side + o.x / 3 + (side - 1) / 2,
        col = o.z / 3 + (side - 1) / 2;
      rows[row] |= 1 << col;
      if (o.damage) damage.push(row * side + col);
      if (o.breakAt) pending.push([row * side + col, o.breakAt]);
      return false;
    });
    return { ...state, objects, rows, pending, damage };
  }
  function unpack(state) {
    if (state?.cars)
      return {
        ...state,
        objects: [
          ...state.cars.map(([id, x, z, model, v, speed, lane]) => ({
            id,
            type: 'car',
            x,
            z,
            model,
            v,
            speed,
            lane,
            w: [1.4, 2.4, 3, 1.5, 1.5][model],
            b: 0.78,
          })),
          ...state.signals.map(([id, x, z]) => ({ id, type: 'light', x, z })),
        ],
      };
    if (!state?.rows) return state;
    const objects = state.objects.slice(),
      side = state.rows.length / 3,
      pending = new Map(state.pending);
    state.rows.forEach((mask, i) => {
      const level = floor(i / side);
      for (let j = 0; j < side; j++)
        if (mask & (1 << j)) {
          const id = i * side + j;
          objects.push({
            id: -1 - id,
            type: 'tile',
            level,
            x: ((i % side) - (side - 1) / 2) * 3,
            y: -4 * level,
            z: (j - (side - 1) / 2) * 3,
            breakAt: pending.get(id),
            damage: state.damage?.includes(id) ? 1 : 0,
          });
        }
    });
    return { ...state, objects };
  }
  const api = { games, create, pack, unpack };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.kpFestival = api;
})();
