'use strict';
const W = require('./public/party-lab/city-world-1301'),
  cafe = require('./public/party-lab/city-cafe-layout');
const runway = require('./public/party-lab/runway'),
  wardrobe = require('./home-wardrobe');
const config = {
  max: Math.max(0, Math.min(20, Number(process.env.CITY_RESIDENTS ?? 20))),
  range: 4,
  hold: 26000,
  step: 150,
  rest: 26000,
  history: 6,
  capacity: 500,
  model: process.env.CITY_RESIDENT_MODEL || 'qwen3:4b',
  parallel: 2,
  timeout: Math.min(15000, Math.max(1000, Number(process.env.CITY_RESIDENT_TIMEOUT) || 9000)),
};
const cast = [
  ['Ece', 'poppy', 'kahve', 'içten, heyecanlı', 'kahve soğumadan gel', 'kafe', 23, 9],
  ['Deniz', 'harbor', 'olta', 'ağırbaşlı, kısa', 'rastgele', 'balık', 27, 4],
  ['Mert', 'circuit', 'yarış', 'rekabetçi, takılmayı sever', 'rövanşa hazır mısın', 'oyun', 22, 8],
  ['Duru', 'orchid', 'moda', 'meraklı, detaycı', 'bi şey sorcam', 'vitrin', 25, 8],
  ['Arda', 'denim', 'gezi', 'rahat, samimi', 'iki tur atalım mı', 'meydan', 24, 7],
  ['Selin', 'sprint', 'koşu', 'hızlı, neşeli', 'hadi çıkalım', 'park', 21, 9],
  ['Kerem', 'cassette', 'retro oyunlar', 'kuru mizah', 'tam zamanında geldin', 'oyun', 28, 6],
  ['İpek', 'lyre', 'tasarım', 'nazik ve ölçülü', 'güzel denk geldik', 'kafe', 26, 5],
  ['Bora', 'grove', 'kamp', 'maceracı', 'yeni bi yol buldum', 'park', 29, 8],
  ['Ada', 'marina', 'müzik', 'hayalperest', 'dalgaları dinlesene', 'bank', 24, 5],
  ['Zeynep', 'lotus', 'kitap', 'düşünceli', 'biraz mola iyi gelir', 'meydan', 30, 6],
  ['Ege', 'rally', 'spor', 'iddialı', 'tempo iyi bugün', 'yol', 23, 7],
  ['Defne', 'noir', 'stil', 'net ve özgüvenli', 'şu vitrine bi bak', 'vitrin', 27, 6],
  ['Can', 'bamboo', 'balık', 'şakacı', 'oltalar hazır mı', 'balık', 25, 9],
  ['Asya', 'peach', 'tatlı', 'sıcakkanlı ve konuşkan', 'aa sen de mi burdasın', 'sahil', 20, 10],
  ['Emir', 'tundra', 'doğa', 'utangaç', 'selam ya', 'yol', 22, 3],
  ['Nehir', 'koi', 'fotoğraf', 'gözlemci', 'ışık çok güzel', 'bank', 26, 4],
  ['Alp', 'dojo', 'turnuva', 'kendisiyle dalga geçer', 'yenilmeye geldim', 'merkez', 24, 8],
  ['Lara', 'prism', 'aksesuar', 'yaratıcı', 'bugün renkli bi gündeyim', 'merkez', 21, 9],
  ['Kuzey', 'eclipse', 'yıldızlar', 'az konuşur, sakin', 'hava mis gibi', 'sahil', 28, 3],
].map(([name, set, hobby, voice, hello, fav, age, social], i) => {
  const { character, style, glasses } = runway[set],
    look = wardrobe.defaults();
  for (const key of ['top', 'bottom', 'shoes', 'clip', ...(glasses ? ['glasses'] : [])])
    look.items[key] = set;
  const pair = {
    poppy:'peach', orchid:'lyre', sprint:'prism', lyre:'lotus', marina:'koi',
    lotus:'poppy', noir:'orchid', peach:'marina', koi:'sprint', prism:'noir',
    harbor:'denim', circuit:'rally', denim:'cassette', cassette:'bamboo', grove:'tundra',
    rally:'dojo', bamboo:'harbor', tundra:'grove', dojo:'eclipse', eclipse:'circuit',
  };
  look.items.bottom = pair[set];
  look.items.shoes = pair[pair[set]];
  look.hair = { style, color: ['espresso', 'black', 'chestnut', 'copper', 'honey'][i % 5] };
  const look3d = wardrobe.cleanLook(
    character,
    look,
    Object.keys(look.items)
      .map((k) => 'avatar.' + character + '.' + look.items[k] + '.' + k)
      .concat('avatar.' + character + '.hair.' + style),
  );
  const alternate=JSON.parse(JSON.stringify(look3d));
  alternate.items.bottom=set;
  alternate.items.shoes=set;
  return {
    alternate,
    id: 'resident-' + i,
    name,
    character,
    look3d,
    hobby,
    voice,
    hello,
    fav,
    age,
    social,
    friend: i ^ 1,
  };
});
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function clear(a, b, w = W) {
  const n = Math.ceil(dist(a, b) * 6);
  for (let i = 1; i <= n; i++)
    if (!w.free(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
  return true;
}
const routes = new Map();
function* route(a, b, w = W) {
  if (clear(a, b, w)) return [b];
  const key = [w === W, a.x, a.y, b.x, b.y].join('/');
  if (routes.has(key)) return routes.get(key);
  const open = new Map(),
    seen = new Set();
  function add(x, y, parent, g) {
    const k = x * 1000 + y;
    if (seen.has(k) || open.get(k)?.g <= g) return;
    const p = { x, y, g, parent, k };
    if (clear(parent, p, w)) {
      p.f = g + 1.3 * dist(p, b);
      open.set(k, p);
    }
  }
  const x = Math.round(a.x * 2) / 2,
    y = Math.round(a.y * 2) / 2;
  for (let i = -0.5; i <= 0.5; i += 0.5)
    for (let j = -0.5; j <= 0.5; j += 0.5) add(x + i, y + j, a, dist(a, { x: x + i, y: y + j }));
  while (open.size && seen.size < 2200) {
    if (seen.size && seen.size % 64 === 0) yield;
    let p;
    for (const v of open.values()) if (!p || v.f < p.f) p = v;
    open.delete(p.k);
    seen.add(p.k);
    if (dist(p, b) < 2 && clear(p, b, w)) {
      const path = [b];
      while (p !== a) {
        path.unshift({ x: p.x, y: p.y });
        p = p.parent;
      }
      if (routes.size >= 256) routes.delete(routes.keys().next().value);
      routes.set(key, path);
      return path;
    }
    for (const [dx, dy] of [
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ])
      add(p.x + dx, p.y + dy, p, p.g + 0.5);
  }
  return [];
}
const spots = [];
function site(kind, x, y, extra = {}) {
  const world = extra.indoor ? cafe : W;
  if (world.free(x, y)) spots.push({ kind, x, y, ...extra });
}
for (const o of W.objects) {
  if (o.action === 'sit')
    site('bank', o.entry.x, o.entry.y, { seat: { id: o.id, direction: 'front-right', station: false } });
  if (o.action === 'fish' && W.fishingShoreTarget(o.entry)) site('balık', o.entry.x, o.entry.y);
  if (o.id === 'cafe') site('kapı', o.entry.x, o.entry.y);
}
for (const [k, points] of Object.entries({
  kafe: [
    [11.5, 26],
    [12, 27],
    [12, 28],
  ],
  vitrin: [
    [8, 11.5],
    [9, 11.5],
    [7, 12],
  ],
  oyun: [
    [26, 11.5],
    [25, 12],
    [27, 12],
  ],
  meydan: [
    [18.5, 16],
    [16, 17.5],
    [17, 19],
  ],
  merkez: [
    [17, 14],
    [19, 15],
    [15, 16],
  ],
  sahil: [
    [59, 40],
    [59, 46],
    [59, 52],
    [59, 55],
  ],
  park: [
    [19, 25],
    [20, 27],
    [16, 23],
    [18, 28],
  ],
  yol: [
    [33, 16],
    [45, 24],
    [47, 34],
    [57, 26],
    [35, 27],
  ],
}))
  for (const [x, y] of points) site(k, x, y);
for (const o of cafe.objects.filter((o) => o.kind === 'cafe-table'))
  site('kahve', o.x < 8 ? 5.35 : 10.65, o.y, {
    indoor: true,
    seat: { id: 'coffee-' + o.id, direction: o.x < 8 ? 'back-left' : 'front-right' },
  });
const choose = (a) => a[Math.floor(Math.random() * a.length)];
const me = (p) => p.regions?.current ?? p.scene;
function near(a, b, r = config.range) {
  return a && b && me(a) === me(b) && dist(a, b) <= r && clear(a, b, me(a) === 'city' ? W : cafe);
}
function create() {
  const all = [],
    door = spots.find((s) => s.kind === 'kapı');
  let last = -Infinity,
    hour = 8,
    origin;
  function available(n) {
    return spots.filter(
      (s) =>
        s !== n.spot &&
        s.kind !== 'kapı' &&
        !all.some((a) => a !== n && (a.reserved === s || a.goal === s || a.spot === s || a.table === s)),
    );
  }
  function arrive(n, s, t) {
    Object.assign(n, {
      x: s.x,
      y: s.y,
      spot: s,
      goal: null,
      mode: 'idle',
      activity: s.kind,
      seat: s.seat,
      since: t,
      until: t + config.rest * (0.6 + Math.random() + 0.05 * (10 - n.social)),
      mood: hour < 6 ? 'huzurlu' : 'keyifli',
    });
    if (s.kind === 'balık') n.yaw = 1;
  }
  for (const [i, c] of cast.slice(0, config.max).entries()) {
    const n = { ...c, i, scene: 'city', yaw: 0, phase: 0, path: [], hold: 0 };
    const pool = available(n).filter((s) => !s.indoor);
    const s = choose(pool.filter((s) => s.kind === c.fav)) || choose(pool);
    arrive(n, s, 0);
    all.push(n);
  }
  function go(n, s) {
    n.search = route({ x: n.x, y: n.y }, s, n.scene === 'city' ? W : cafe);
    n.reserved = s;
    return resume(n);
  }
  function resume(n) {
    const { done, value: path } = n.search.next();
    if (!done) return true;
    const s = n.reserved;
    n.reserved = null;
    n.search = null;
    if (!path.length) return false;
    Object.assign(n, {
      path: path.slice(),
      goal: s,
      spot: null,
      seat: null,
      activity: 'yürüyüş',
      blocked: 0,
    });
    return true;
  }
  function plan(n, t) {
    n.until = t + 2500;
    if (n.scene !== 'city') {
      go(n, { ...cafe.spawn, kind: 'çıkış' });
      return;
    }
    const pool = available(n),
      friend = all[n.friend],
      table = choose(pool.filter((s) => s.indoor));
    if (n.spot !== door && table && door && (n.fav === 'kafe' || Math.random() < 0.13) && go(n, door)) {
      n.table = table;
      return;
    }
    const outdoor = pool.filter((s) => !s.indoor);
    const kind = hour < 6 ? 'sahil' : hour < 11 ? 'balık' : hour < 17 ? 'vitrin' : 'bank';
    const desired = Math.random() < 0.5 ? n.fav : kind;
    const meet =
      friend?.spot && Math.random() < n.social / 14 ? outdoor.filter((s) => dist(friend, s) < 3) : [];
    const s = choose(meet) || choose(outdoor.filter((s) => s.kind === desired)) || choose(outdoor);
    if (s) go(n, s);
  }
  function step(t, players, clock) {
    if (t - last < config.step) return false;
    if (origin === undefined) {
      origin = t;
      for (const n of all) {
        n.since = t;
        n.until += t;
      }
    }
    const dt = Math.min(0.25, (t - last) / 1000);
    last = t;
    hour = clock;
    let planned = false;
    for (const n of all) {
      n.sleep = (hour < 5 || hour >= 23 || players.length > 16) && n.i >= 12 && n.hold < t && !n.follow;
      if (n.sleep) continue;
      if (n.activity === 'balık') n.mood = Math.floor((t - n.since) / 16000) % 2 ? 'sabırsız' : 'umutlu';
      if (n.activity === 'bank' && hour < 6) n.mood = 'dalgın';
      if (n.seat && players.some((p) => p.seat?.id === n.seat.id)) {
        n.seat = null;
        n.hold = 0;
        n.until = 0;
      }
      if (n.follow) {
        const p = players.find((p) => p.id === n.follow);
        if (!p || !near(n, p, 6) || n.end < t) {
          n.follow = null;
          n.path = [];
          n.goal = null;
          n.until = t;
          n.hold = 0;
        } else if (dist(n, p) > 1.25) n.path = [{ x: p.x, y: p.y }];
        else n.path = [];
      }
      n.mode = 'idle';
      if (n.hold > t && !n.follow) continue;
      if (n.search) {
        if (!planned) {
          planned = true;
          if (!resume(n)) {
            n.table = null;
            n.until = t + 900;
          }
        }
        continue;
      }
      if (n.activity === 'yürüyüş' && !n.goal && !n.follow) n.path = [];
      if (!n.path.length) {
        if (n.follow) continue;
        if (t >= n.until && !planned) {
          plan(n, t);
          planned = true;
        }
        const f = all[n.friend];
        if (!n.goal && f && !f.sleep && !f.goal && near(n, f, 3) && t > (n.nextHello || 0) && t > f.hold) {
          n.aside = choose([n.hello, 'bi tur daha mı', 'sen de mi burdasın', 'yarın yine burda mı']);
          f.aside = choose(['olur ya', 'ahah tam senlik', 'bakarız', 'denk geldik yine']);
          n.at = t;
          f.at = t + 2300;
          f.nextHello = n.nextHello = t + 55000;
          n.mood = f.mood = 'neşeli';
        }
        continue;
      }
      const b = n.path[0],
        d = dist(n, b),
        k = Math.min(1, (dt * (1.35 + n.social * 0.075)) / (d || 1));
      const dx = (b.x - n.x) * k,
        dy = (b.y - n.y) * k,
        q = k === 1 ? b : { x: n.x + dx, y: n.y + dy };
      // Recheck each actual step. Route sampling can miss a corner at a different stride.
      const surface = n.scene === 'city' ? W : cafe;
      if (!surface.free(q.x, q.y) || !clear(n, q, surface)) {
        n.follow = null;
        n.goal = null;
        n.table = null;
        n.path = [];
        n.until = t + 500;
        continue;
      }
      if (
        all.some(
          (a) =>
            a !== n &&
            !a.sleep &&
            a.scene === n.scene &&
            dist(a, q) < 0.58 &&
            dist(a, q) < dist(a, n) &&
            (!a.goal || a.i < n.i),
        )
      ) {
        if (++n.blocked > 12) {
          n.goal = null;
          n.table = null;
          n.path = [];
          n.until = t;
        }
        continue;
      }
      n.blocked = 0;
      n.x = q.x;
      n.y = q.y;
      n.mode = 'walk';
      n.phase = (n.phase + dt / 1.12) % 1;
      n.yaw = Math.atan2(dx - dy, dx + dy);
      if (k === 1) n.path.shift();
      if (n.path.length || n.follow) continue;
      const s = n.goal;
      if (s === door) {
        n.goal = null;
        n.scene = 'cafe-interior';
        Object.assign(n, cafe.spawn);
        const table = n.table;
        n.table = null;
        if (!go(n, table)) arrive(n, { ...cafe.spawn, kind: 'kafe' }, t);
      } else if (s.kind === 'çıkış') {
        n.scene = 'city';
        arrive(n, door, t);
      } else arrive(n, s, t);
    }
    return true;
  }
  function snapshot(p, t, frameCache) {
    const scene = me(p);
    return all
      .filter((n) => !n.sleep && n.scene === scene && dist(n, p) < 19)
      .map((n) => {
        if (frameCache?.has(n)) return frameCache.get(n);
        const { id, name, x, y, mode, phase, yaw, seat, activity, mood } = n;
        const v = {
          id,
          name,
          x: +x.toFixed(3),
          y: +y.toFixed(3),
          mode,
          phase,
          yaw,
          seat,
          activity,
          mood,
          resident: true,
        };
        if (activity === 'balık') {
          const age = ((t - n.since) / 1000) % 16,
            phase = age < 2 ? 'cast' : age < 13 ? 'wait' : 'reel';
          const { direction, cast } = W.fishingShoreTarget(n);
          v.fishing = {
            id,
            phase,
            age: age - (phase === 'wait' ? 2 : phase === 'reel' ? 13 : 0),
            direction,
            cast,
            rod: 'bamboo_rod',
          };
          if (age > 14) v.aside = Math.floor((t - n.since) / 16000) % 2 ? 'kaçtı ya' : 'işte bu!';
        }
        if (activity === 'kahve' && (t - n.since) % 21000 < 2800) v.aside = '☕';
        if (n.at <= t && t - n.at < 2200 && n.hold < t) v.aside = n.aside;
        if (n.wave > t && !seat && !v.fishing && mode === 'idle')
          v.emote = { kind: n.gesture, yaw, age: (t - n.wave + 1800) / 1000 };
        if (n.hold > t) v.attention = n.attention;
        if (process.env.NODE_ENV === 'development' && process.env.CITY_NPC_DEBUG === '1') {
          v.goal=n.goal?.kind;
          v.route=n.path.slice(0,12).map(({x,y})=>[x,y]);
        }
        frameCache?.set(n, v);
        return v;
      });
  }
  function coffee(n,t) {
    if (!door || n.scene!=='city' || n.follow || n.search || n.seat || n.activity==='balık' || n.table) return false;
    const table=choose(available(n).filter(s=>s.indoor));
    if (!table || !go(n,door)) return false;
    n.table=table;
    n.hold=t;
    n.until=t+2500;
    return true;
  }
  return { all, step, snapshot, coffee };
}
module.exports = { create, config, cast, spots, near, route, dist };
