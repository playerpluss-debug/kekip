'use strict';
(() => {
  const games = {
    convoy: [
      'Çılgın Nakliyat',
      75,
      'Kasalar arasında atla, yüklerden kaç ve son kalan ol.',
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
      'Listedekileri sarı kasaya götür. Çarparak çal. Son 15 sn çift puan.',
      'Turbo',
      '#47dec4',
      2,
    ],
    rubble: [
      'Yıkım Ekibi',
      90,
      'Rakibin önündeki döşemeyi ve kolonları kır. Lavdan uzak dur.',
      'Atla',
      'Balyoz',
      '#ff8058',
      8,
    ],
    coop: [
      'Tavuk Soygunu',
      90,
      'Tavukları yıldızlı kümese taşı. Altın 3 puan, kırmızı patlar.',
      'Yakala / Çal',
      'Yumurta',
      'Kapıyı aç',
      '#ffd05e',
      11,
    ],
    highway: [
      'Trafik Terörü',
      75,
      'Yolu ilk sen geç. Düğmeden trafiği durdur, düz kasalara atla.',
      'Atla',
      'İt',
      'Işık',
      '#54e6a4',
      8,
    ],
    polarity: [
      'Manyetik Felaket',
      60,
      'Aynı renk iter, zıt renk çeker. Mıknatıslara dikkat!',
      'Kutup değiştir',
      '#75dbff',
      7,
    ],
    stalls: [
      'Son Kabin',
      88,
      'Alarmda yeşil kapıya gir. Çatlak kapılar sahte. Kilitlenmeden rakibini çıkar.',
      'Çıkar',
      '#f2a7ff',
      5,
    ],
    jets: [
      'Kontrolsüz Roketler',
      90,
      'Yön ver, arkadan çarp. Paraşütle boş roketleri yakala.',
      'Paraşüt',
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
      'Halkalı karakteri yönet. Yıldız senin. İlk bitiren beden kazanır.',
      'Atla',
      '#ac95ff',
      6,
    ],
    den: [
      'Canavarı Uyandırma',
      100,
      'Sessizce sandıkları aç. Son 20 saniyede altın çıkıştan kaç.',
      'Sessiz',
      'Taş at',
      'Atla',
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
      survival = ['convoy', 'fuse', 'rubble', 'stalls', 'polarity'].includes(k),
      L = k === 'swap' ? 156 : 54;
    const startsAt = now() + 3000,
      duration = games[k][1] * 1000,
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
      fx = (type, p) => events.push({ id: ++serial, t, type, x: p.x, z: p.z, y: p.y || 0 });
    const kill = (p) => {
        if (!p.out) {
          p.out = t;
          fx('blast', p);
        }
      },
      walk = (o, q, v) => {
        const f = min(1, (v * 0.05) / max(0.001, d(o, q)));
        o.x += (q.x - o.x) * f;
        o.z += (q.z - o.z) * f;
      };
    function hit(p, o, v = 9, ms = 400) {
      if (p.safe > t || p.out || p.done) return false;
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
    function cabins() {
      const a = live();
      round++;
      meta.alarm = t + 3000 + 50 * floor(random() * 36);
      next = meta.alarm + 6800;
      for (const o of all('door')) o.dead = true;
      const start = random(),
        fake = floor(random() * a.length);
      a.forEach((p, i) => {
        p.lock = 0;
        p.vx = p.vz = p.mx = p.mz = 0;
        Object.assign(p, ring(i, a.length, 2.4));
        add('door', ring(i + start, a.length, R - 2), { fake: i === fake });
      });
    }
    function bomb() {
      const a = live().filter((p) => !p.fuse);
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
          grid();
          for (let i = 0; i < 4; i++) add(i % 2 ? 'boost' : 'gate', ring(i, 4, R - 1.5));
          bomb();
          break;
        case 'market':
          meta.list = [0, 1, 2, 3].filter((i) => i !== floorSeed);
          for (const x of [-5, 0, 5])
            for (const z of [-4, 3]) {
              wall(x, z, 0.85, 2.2, 'shelf');
              for (let i = 0; i < 3; i++)
                add(
                  'food',
                  { x: x + (i % 2 ? 1.5 : -1.5), z: z + 1.6 * (i - 1) },
                  { item: floor(random() * 4), stock: 2 },
                );
            }
          add('till', { x: 0, z: R - 1 });
          P.forEach((p) => {
            p.cart = [];
            p.z = 0;
            p.x = (P.indexOf(p) - (n - 1) / 2) * 1.7;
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
          P.forEach((p, i) => add('nest', ring(i, n, R - 1.7), { slot: p.slot }));
          for (let i = 0; i < n * 3 + 4; i++)
            add('hen', spot(6), { value: i % 7 === 0 ? 3 : i % 5 === 0 ? -1 : 1, seed: random() * 6 });
          break;
        case 'highway':
          for (let j = 1; j < 18; j++)
            if (j % 3) {
              const dir = j % 2 ? 1 : -1;
              for (let i = 0; i < 2; i++)
                add(
                  'car',
                  { x: i * (R + 4) - R, z: -3 * j },
                  {
                    lane: j,
                    v: dir * (5 + (j % 5)),
                    model: (i + j) % 5,
                    w: [1.4, 2.4, 3, 1.5, 1.5][(i + j) % 5],
                    b: 0.78,
                  },
                );
            } else add('light', { x: j % 2 ? 5 : -5, z: -3 * j });
          break;
        case 'polarity':
          for (let i = 0; i < 4; i++) {
            add('magnet', ring(i, 4, R + 1), { sign: i % 2 ? 1 : -1 });
            add('iron', ring(i + 0.5, 4, R * 0.68), { vx: 0, vz: 0, sign: i % 2 ? -1 : 1 });
          }
          break;
        case 'stalls':
          cabins();
          for (let i = 0; i < 4; i++) add('soap', ring(i, 4, 5));
          break;
        case 'jets':
          P.forEach((p, i) => {
            Object.assign(p, ring(i + 0.21, n, R * 0.46));
            p.h = Math.atan2(-p.x, -p.z);
            p.safe = 1400;
          });
          for (let i = 0; i < 5; i++) {
            add('tower', ring(i, 5, R * 0.74));
            add(i % 2 ? 'boost' : 'repair', ring(i + 0.4, 5, 5));
            add('jet', ring(i + 0.6, 5, R * 0.85));
          }
          break;
        case 'vault':
          grid();
          for (let i = 0; i < 2; i++) add('cop', ring(i, 2, 6));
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
          grid();
          add('beast', { x: 0, z: 0 }, { mode: 'sleep' });
          add('exit', { x: 0, z: R - 1 });
          break;
      }
    }
    const floorSeed = floor(random() * 4);
    init();
    // Empty seats have a short reconnect window. Idle players cannot win survival by standing still.
    const inactive = (p) => t - (p.lastMotion || 0) > 18000;

    function world(a) {
      const s = t / 1000;
      switch (k) {
        case 'convoy':
          meta.tunnel = t % 15500 >= 11800;
          for (const o of all('truck')) {
            const x = truckX(o.lane, s),
              z = 1.65 * sin(1.2 * s + o.lane);
            for (const p of a)
              if (!p.y && inside(p, o)) {
                p.x += x - o.x;
                p.z += z - o.z;
              }
            o.x = x;
            o.z = z;
            o.b = 8 - floor(t / 17000);
            o.warning = t % 17000 > 15000;
            o.dx = sin(s * 0.66);
            o.speed = 10 + 4 * sin(s * 1.2);
          }
          if (t >= next) {
            const b = rand(all('truck'));
            add(
              round++ % 4 === 3 ? 'arch' : 'crate',
              { x: b.x, z: b.z - 11 },
              { lane: b.lane, w: round % 4 ? 0.72 : 2.35, b: 0.48 },
            );
            next = t + 2200 - t / 75;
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
              kill(p);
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
            meta.quake = t + 1200;
            next = t + 9000;
            for (const o of all('tile')) if (random() < 0.13 + (t / duration) * 0.2) crack(o, 1200);
          }
          for (const o of O)
            if (o.breakAt <= t) {
              o.dead = true;
              fx('crack', o);
              if (o.type === 'pillar') {
                for (const f of all('tile')) if (f.level === o.level && d(f, o) < 3.1) crack(f, 600);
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
              a.filter((p) => p.slot !== o.slot),
              0.94,
            );
            if (q) {
              hit(q, o, 4, 650);
              o.dead = true;
            }
          }
          break;
        case 'highway':
          for (const o of all('car')) {
            if (o.model < 3 && o.lane === meta.stop && meta.until > t) continue;
            const dx = 0.05 * o.v * (o.model >= 3 ? 1.52 : 1);
            o.x += dx;
            if (o.model === 4) o.z = -o.lane * 3 + 0.72 * sin(4 * s);
            if (abs(o.x) > R + 4) o.x = -Math.sign(dx) * (R + 3.9);
          }
          break;
        case 'polarity':
          meta.radius = R - (4 * t) / duration;
          for (const o of all('magnet'))
            o.active = floor(t / 4400) % 4 === all('magnet').indexOf(o) && t % 4400 > 1300;
          for (const p of [...a, ...all('iron')]) {
            for (const o of [...a, ...all('iron'), ...all('magnet').filter((o) => o.active)])
              if (o !== p) {
                const r = max(0.85, d(p, o)),
                  f = ((o.active ? 4.4 : 2.55) * p.sign * o.sign) / max(1, r * r * 0.14) / r;
                p.vx += f * (p.x - o.x);
                p.vz += f * (p.z - o.z);
              }
            if (p.type) {
              p.x += 0.05 * p.vx;
              p.z += 0.05 * p.vz;
              p.vx *= 0.83;
              p.vz *= 0.83;
              if (hypot(p.x, p.z) > meta.radius) Object.assign(p, spot(3), { vx: 0, vz: 0 });
              for (const q of a) if (d(p, q) < 1.25) hit(q, p, 11, 200);
            }
          }
          break;
        case 'stalls':
          if (t === meta.alarm) fx('alarm', P[0]);
          if (t >= next || (a.length > 1 && a.filter((p) => p.lock).length === a.length - 1)) {
            const doors = all('door').filter((o) => !o.fake);
            const losers = a
              .filter((p) => !p.lock)
              .sort(
                (p, q) =>
                  Number(p.online) - Number(q.online) ||
                  Number(!inactive(p)) - Number(!inactive(q)) ||
                  d(q, near(q, doors)) - d(p, near(p, doors)),
              );
            if (losers.length) kill(losers[0]);
            if (live().length > 1) cabins();
          }
          break;
        case 'jets':
          all('tower').forEach((o, i) => {
            if (i % 2) o.x = sin(s + i) * R * 0.65;
          });
          break;
        case 'vault': {
          const v = all('van')[0],
            beam = all('laser')[0];
          beam.z = sin(s * 1.2) * 4;
          beam.x = cos(s * 0.6) * 4;
          for (const o of all('shutter')) o.open = t % 5000 < 2800;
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
            if (q) walk(o, q, 3.75);
          }
          break;
        }
        case 'swap': {
          const cycle = floor(t / 10000),
            u = t % 10000;
          const b = P.filter((p) => p.online && !inactive(p));
          P.forEach((p) => (p.driver = p.slot));
          if (t < 80000 && u >= 6200 && b.length > 1)
            b.forEach((p, i) => (p.driver = b[(i + 1 + (cycle % (b.length - 1))) % b.length].slot));
          meta.link =
            t < 80000 && cycle % 2 === 1 && u > 3900 && u < 6100 && b.length >= 2
              ? b.slice(0, 2).map((p) => p.slot)
              : [];
          if (t < 80000 && (u === 6200 || !u)) fx('alarm', P[0]);
          for (const o of all('bar')) o.x = sin(s * 1.7 + o.id) * (R - o.w);
          break;
        }
        case 'den': {
          const o = all('beast')[0],
            q = near(o, a);
          if (!q) break;
          if (t === 80000) fx('roar', o);
          if (t >= 80000) {
            o.mode = 'rage';
            walk(o, q, 6.35);
          } else if (o.until > t) {
            o.mode = d(o, o.target) < 1 ? 'search' : o.until - t > 2950 ? 'alert' : 'hunt';
            if (o.mode !== 'alert') walk(o, o.target, 5.6);
          } else o.mode = 'sleep';
          if (o.mode !== 'sleep' && d(o, q) < 1.7 && hit(q, o, 14, 700)) {
            drop(q);
            fx('roar', o);
          }
          break;
        }
      }
      if (['den', 'vault'].includes(k) && all('loot').length < n * 2 + 6 && t % 350 === 0) {
        const pos = spot(k === 'den' ? R - 1 : 4);
        if (!O.some((o) => o.w && inside(pos, o, 0.55))) add('loot', pos, { at: t });
      }
    }
    function noise(p, v) {
      const o = all('beast')[0];
      p.noise = min(100, (p.noise || 0) + v);
      if (t >= 80000 || o.priority > t || (p.noise < 45 && d(p, o) > 2.7)) return;
      o.target = { x: p.x, z: p.z };
      o.until = t + 3400;
      o.priority = t + 650;
      p.noise = 0;
      fx('alarm', p);
    }
    function crash(p, q) {
      if (p.safe > t) return;
      if (--p.hp > 0) {
        p.safe = t + 900;
        p.h += PI;
        fx('hit', p);
        return;
      }
      if (q) q.score++;
      p.hitUntil = 0;
      fx('blast', p);
      p.safe = t + 3200;
      p.stun = t + 1200;
      p.hp = 3;
      p.chute = 0;
      Object.assign(p, spot(3));
    }
    function move(p, a) {
      const c = inputs.get(p.driver),
        valid = c.until >= t && p.stun <= t && !p.lock;
      let x = valid ? c.x : 0,
        z = valid ? c.z : 0;
      if (meta.link?.includes(p.slot) && valid) {
        const b = inputs.get(meta.link.find((s) => s !== p.slot));
        if (b.until >= t) {
          x = 0.6 * x + 0.4 * b.x;
          z = 0.6 * z + 0.4 * b.z;
        }
      }
      const use = (i, ms, held = false) => {
        if (!valid || !((held ? c.keys : c.edge) & (1 << i)) || p.cd[i] > t) return false;
        p.cd[i] = t + ms;
        p.action = t + 330;
        p.skill = i;
        return true;
      };
      const rivals = a.filter((q) => p !== q && !q.lock && q.level === p.level),
        target = near(p, rivals, 2.65);
      let speed = 6.3;
      if (k === 'vault') speed -= p.bag * 0.33;
      if (k === 'den') {
        p.noise = max(0, (p.noise || 0) - 1.2);
        if (c.keys & 1) speed = 2.7;
        else if (hypot(x, z) > 0.4) noise(p, 2.2);
      }
      if (k === 'swap') speed = 5.25;
      if (k === 'market' || k === 'fuse') {
        if (use(0, 3200)) p.boost = t + (k === 'market' ? 880 : 260);
        if (p.boost > t) speed = 12;
      }
      if (valid && (x || z || c.keys)) p.lastMotion = t;
      if (k === 'jets') {
        if (use(0, 6500) && !p.chute) {
          p.chute = t + 2900;
          add('jet', p, { expiry: t + 4500, at: t + 700 });
        }
        if (x || z) {
          const delta = Math.atan2(x, z) - p.h;
          p.h += clamp(Math.atan2(sin(delta), cos(delta)), -0.19, 0.19);
        }
        speed = p.stun > t ? 0 : p.chute ? 4.5 : p.boost > t ? 11 : 7;
        x = sin(p.h);
        z = cos(p.h);
      } else if (x || z) p.h = Math.atan2(x, z);
      const jump = k === 'den' ? 2 : 0;
      if (['convoy', 'rubble', 'highway', 'swap', 'den'].includes(k) && !p.y && use(jump, 900)) {
        p.vy = 8;
        if (k === 'den') noise(p, 52);
      }
      p.y = max(0, p.y + 0.05 * p.vy);
      p.vy = p.y ? p.vy - 1 : 0;
      const slide = k === 'market' ? 0.84 : k === 'stalls' && near(p, all('soap'), 1.9) ? 0.96 : 0.32;
      p.mx = (p.mx || 0) * slide + (1 - slide) * x * speed;
      p.mz = (p.mz || 0) * slide + (1 - slide) * z * speed;
      p.x += 0.05 * (p.mx + p.vx);
      p.z += 0.05 * (p.mz + p.vz);
      p.vx *= 0.83;
      p.vz *= 0.83;
      p.speed = hypot(p.mx, p.mz);
      if (p.speed > 0.3) p.effort++;
      for (const o of O)
        if (
          ['wall', 'shelf', 'pillar', 'shutter'].includes(o.type) &&
          o.level === p.level &&
          !o.open &&
          inside(p, o, 0.43)
        ) {
          repel(p, o);
          if (k === 'den' && p.speed > 4) noise(p, 16);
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
        if (!b && !p.y) kill(p);
        if (b && !p.y) {
          p.vx += 0.055 * b.dx;
          p.vz += 0.045 * (b.speed - 10);
        }
        for (const o of O)
          if ((o.type === 'crate' || o.type === 'arch') && inside(p, o, 0.26) && p.y < 1.1)
            hit(p, { x: p.x, z: p.z - 1 }, 16);
      } else if (k === 'polarity') {
        if (use(0, 1700)) {
          p.sign *= -1;
          fx('pulse', p);
        }
        if (hypot(p.x, p.z) > meta.radius) kill(p);
      } else if (k === 'rubble') {
        if (use(1, 1050)) {
          const front = { x: p.x + sin(p.h) * 2, z: p.z + cos(p.h) * 2 };
          const o =
            near(
              front,
              all('pillar').filter((o) => o.level === p.level),
              1.6,
            ) || floorAt({ ...front, level: p.level });
          crack(o, 470);
          if (target) hit(target, p, 9);
        }
        if (!p.y && !floorAt(p) && !(p.fall > t)) {
          p.level++;
          p.fall = t + 300;
          fx('fall', p);
          if (p.level >= 3) kill(p);
        }
      } else if (race) {
        if (k === 'highway') {
          if (use(2, 4500) && !(meta.until > t)) {
            const o = near(p, all('light'), 2.4);
            if (o) {
              meta.stop = o.lane ?? -o.z / 3 + 1;
              meta.until = t + 2900;
              fx('pulse', p);
            }
          }
          p.ride = false;
          for (const o of all('car'))
            if (inside(p, o, 0.27)) {
              if (o.model === 1 && (p.y > 0.75 || p.roof === o.id)) {
                p.ride = true;
                p.roof = o.id;
                if (meta.stop !== o.lane || meta.until <= t) p.x += o.v * 0.05;
              } else if (p.safe <= t) {
                hit(p, o, 12);
                p.reset = t + 440;
              }
            }
          if (!p.ride) p.roof = null;
        } else
          for (const o of O)
            if (inside(p, o, 0.2) && p.y < 0.75) {
              if (o.type === 'pit' && p.safe <= t) p.reset = t;
              else if (o.type === 'bar') repel(p, o);
            }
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
        if (k === 'jets' && (abs(p.x) > R || abs(p.z) > R)) {
          if (abs(p.x) > R) p.h = -p.h;
          if (abs(p.z) > R) p.h = PI - p.h;
        }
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
          if (p.fuse && p.grace <= t && q) {
            q.fuse = p.fuse;
            p.fuse = 0;
            p.grace = t + 2100;
            q.grace = t + 780;
            fx('alarm', q);
          }
          break;
        }
        case 'market': {
          const o = take('food', 1.04);
          if (o && p.cart.length < 5 && !(p.pick > t)) {
            p.cart.push(o.item);
            p.pick = t + 550;
            pickup();
            if (o.loose) o.dead = true;
            else if (!--o.stock) {
              o.at = t + 6200;
              o.stock = 2;
            }
          }
          if (take('till', 2) && p.cart.length) {
            p.score = max(
              0,
              p.score +
                p.cart.reduce((v, i) => v + (meta.list.includes(i) ? 2 : -3), 0) * (t >= 75000 ? 2 : 1),
            );
            p.cart = [];
            fx('bank', p);
          }
          break;
        }
        case 'coop': {
          const nest = take('nest', 2),
            hens = all('hen'),
            carry = hens.find((h) => h.carrier === p.slot);
          if (carry && nest?.slot === p.slot && carry.value > 0 && !(nest.open > t)) {
            carry.carrier = null;
            carry.owner = p.slot;
            fx('bank', p);
          }
          if (!carry && use(0, 540)) {
            const o =
              near(
                p,
                hens.filter((h) => h.carrier == null && h.owner == null),
                2.15,
              ) ||
              (nest && nest.slot !== p.slot && !(nest.safe > t) && hens.find((h) => h.owner === nest.slot));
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
          if (nest && nest.slot !== p.slot && !(nest.safe > t) && use(2, 5200)) {
            nest.open = t + 2200;
            nest.safe = t + 4500;
            for (const o of hens.filter((h) => h.owner === nest.slot).slice(0, 2)) {
              o.owner = null;
              Object.assign(o, spot(6));
              fx('flap', o);
            }
          }
          break;
        }
        case 'stalls': {
          if (p.lock || t < meta.alarm) return;
          const o = near(
            p,
            all('door').filter((o) => !o.fake && !o.closed),
            1.65,
          );
          if (!o) break;
          if (o.slot != null && o.slot !== p.slot) {
            if (!use(0, 1300)) break;
            const q = by(o.slot);
            if (!hit(q, o, 13)) break;
            o.slot = null;
          }
          if (o.slot == null) {
            o.slot = p.slot;
            o.close = t + 1350;
          }
          if (t >= o.close) {
            p.lock = true;
            o.closed = true;
            p.x = o.x;
            p.z = o.z;
            fx('bank', p);
          }
          break;
        }
        case 'jets': {
          if (p.chute) {
            const jet = take('jet', 1.55);
            if (jet) {
              jet.at = t + 3500;
              p.chute = 0;
              p.hp = 3;
              pickup();
            } else if (t >= p.chute) {
              p.chute = 0;
              p.hp = 1;
              crash(p, p.hitUntil > t ? by(p.lastHit) : null);
            }
          } else {
            const o = take('repair', 1.2) || take('boost', 1.2);
            if (o) {
              o.at = t + 5500;
              if (o.type === 'repair') p.hp = min(3, p.hp + 1);
              else p.boost = t + 2200;
              pickup();
            }
            if (take('tower', 1.48)) crash(p, p.hitUntil > t ? by(p.lastHit) : null);
          }
          break;
        }
        case 'den':
        case 'vault': {
          const den = k === 'den',
            o = take('loot', 1.25);
          if (o && p.bag < (den ? 32 : 10)) {
            o.dead = true;
            p.bag++;
            pickup();
            if (den) noise(p, 55);
          }
          if (den) {
            if (use(1, 4000)) {
              const b = all('beast')[0];
              b.target = { x: clamp(p.x + 8 * sin(p.h), -R, R), z: clamp(p.z + 8 * cos(p.h), -R, R) };
              b.priority = t + 2100;
              b.until = t + 3600;
              fx('crack', b.target);
            }
            if (t >= 80000 && take('exit', 2)) {
              p.done = t;
              p.score = p.bag;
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
          if (r > 1.38 || p.level !== q.level || p.lock || q.lock || abs(p.y - q.y) > 1) continue;
          if (k === 'market' || k === 'jets') {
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
              if (k === 'jets' && !u.chute && !v.chute && u.stun <= t && v.safe <= t) {
                v.lastHit = u.slot;
                v.hitUntil = t + 2400;
                crash(v, u);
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
      for (const o of all('door')) if (!o.closed && o.slot != null && d(by(o.slot), o) > 1.65) o.slot = null;
      for (const p of live()) interact(p, live());
      if (k === 'coop')
        for (const p of P) {
          p.score = all('hen')
            .filter((h) => h.owner === p.slot)
            .reduce((v, o) => v + o.value, 0);
          p.carry = all('hen').find((h) => h.carrier === p.slot)?.value;
        }
      for (const c of inputs.values()) c.edge = 0;
      for (let i = O.length - 1; i >= 0; i--) if (O[i].dead) O.splice(i, 1);
      if (survival && live().some((p) => !inactive(p))) for (const p of live()) if (inactive(p)) kill(p);
      if (t >= duration || goal || (survival && live().length <= 1) || (k === 'den' && !live().length))
        finish();
    }
    function finish() {
      phase = 'results';
      for (const p of P) {
        if (survival) p.score = p.out || t + 1;
        if (race) p.score = max(0, Math.round(-p.z * 100));
      }
      const compare = (a, b) =>
        b.score - a.score ||
        (k === 'den' ? (a.done || Infinity) - (b.done || Infinity) : 0) ||
        (k === 'jets' ? b.alive - a.alive : 0) ||
        (k === 'rubble' ? a.level - b.level : 0) ||
        Number(b.online) - Number(a.online) ||
        b.effort - a.effort ||
        a.tie - b.tie;
      ranking = P.slice()
        .sort(compare)
        .map((p, i) => ({
          slot: p.slot,
          rank: i + 1,
          score: p.score,
          stat: survival
            ? p.out
              ? (p.out / 1000).toFixed(1) + ' sn'
              : 'Hayatta'
            : race
              ? (p.score / 100).toFixed(1) + ' m'
              : k === 'jets'
                ? p.score + ' isabet'
                : k === 'den' && !p.done
                  ? 'Çıkamadı'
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
            endsAt,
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
    if (state.kind !== 'rubble') return state;
    const side = state.players.length > 4 ? 7 : 5,
      rows = Array(3 * side).fill(0),
      pending = [];
    const objects = state.objects.filter((o) => {
      if (o.type !== 'tile') return true;
      const row = o.level * side + o.x / 3 + (side - 1) / 2,
        col = o.z / 3 + (side - 1) / 2;
      rows[row] |= 1 << col;
      if (o.breakAt) pending.push([row * side + col, o.breakAt]);
      return false;
    });
    return { ...state, objects, rows, pending };
  }
  function unpack(state) {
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
          });
        }
    });
    return { ...state, objects };
  }
  const api = { games, create, pack, unpack };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else globalThis.kpFestival = api;
})();
