(function (root) {
  'use strict';
  const P = CityProfessions,
    C = FarmCatalog,
    L = IslandLand,
    types = Object.values(C.crops),
    images = new Map();
  const labels = {
    till: 'Çapala',
    sow: 'Ekim yap',
    water: 'Sula',
    fill: 'Kabı doldur',
    harvest: 'Hasat et',
    restore: 'Çime döndür',
  };
  const sounds = {
    till: 'land.mud',
    restore: 'step.grass.run',
    sow: 'activity.ingredient',
    water: 'cafe.pour',
    fill: 'fish.splash',
    harvest: 'reward.special',
  };
  const lessons = [
    'Çapayı seç ve açık bir alanı işle',
    'Tohum seç ve işlediğin yere ek',
    'Sulama kabını seç ve bitkiyi sula',
    'Ürün olgunlaşınca sepetle topla',
  ];

  let scene,
    self,
    data,
    stamp = 0,
    bar,
    toggle,
    panel,
    info,
    seed = types[0],
    tool = '',
    open = false,
    selecting = false,
    pin = null,
    game,
    action,
    origin = 0,
    queue = Promise.resolve(),
    lastRequest = 0,
    epoch = 0,
    message = '',
    until = 0,
    lastText = '',
    fx = [],
    refreshTimer;
  const ranks = new Map(),
    modes = { farm_can: 0, farm_hoe: 0 };
  const tank = () => P.tiers[data.job.tools.farm_can].capacity;
  let strip, pattern;
  // Keep the entire selection readable when the tray or a tree hides the far edge.
  function previewArea(cursor) {
    if (!pattern) return;
    const cells = cursor?.targets;
    pattern.hidden = !cells;
    if (!cells) return;
    const key = cursor.direction + ':' + cursor.mode + ':' + cells.map((c) => +c.valid).join('');
    if (pattern.dataset.pattern === key) return;
    pattern.dataset.pattern = key;
    const dx = cells.map((c) => c.x - c.y),
      dy = cells.map((c) => c.x + c.y);
    const x = (Math.min(...dx) + Math.max(...dx)) / 2,
      y = (Math.min(...dy) + Math.max(...dy)) / 2;
    const ctx = pattern.getContext('2d');
    ctx.clearRect(0, 0, 144, 64);
    cells.forEach((c, i) => {
      ctx.save();
      ctx.translate(72 + (dx[i] - x) * 15, 32 + (dy[i] - y) * 8);
      ctx.fillStyle = !c.valid ? '#ff8589' : i ? '#84f5ce' : '#ffda68';
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(0, -7);
      ctx.lineTo(13, 0);
      ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fill();
      if (!c.valid) {
        ctx.fillStyle = '#692e46';
        ctx.fillRect(-5, -1, 10, 2);
      }
      ctx.restore();
    });
  }
  const peers = new Map(),
    poses = new Map();
  const available = () => L.isScene(scene) && !L.cabin(scene);
  const clock = () => performance.now() + origin;
  const can = (kind) => data?.allowed.includes(kind);
  const refreshInventory = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      if (typeof cityInventoryUI !== 'undefined') cityInventoryUI?.refresh();
    }, 220);
  };
  function icon(key, tier = data?.job?.tools[key] || 0) {
    const cache = key + ':' + tier;
    if (images.has(cache)) return images.get(cache);
    const c = types.find((c) => c.key === key || c.seed === key);
    let body;
    const leaf = '<path fill="#6fb552" d="M33 25Q13 27 14 9Q30 8 33 25Q36 5 52 10Q52 25 33 25Z"/>';
    if (c) {
      const petal = (n, path) =>
        Array.from(
          { length: n },
          (_, i) => '<g transform="rotate(' + (i * 360) / n + ' 32 32)">' + path + '</g>',
        ).join('');
      const art = {
        lettuce:
          '<path d="M30 56Q9 54 12 42Q0 35 10 23Q7 10 24 14Q32 1 40 14Q59 9 54 30Q64 42 45 50Z"/><path d="M32 54Q4 28 24 24L34 31Q50 14 50 32Z" fill="#b6df52"/>',
        wheat:
          '<path d="M16 55L45 11" stroke="#875020" stroke-width="5"/>' +
          Array.from(
            { length: 4 },
            (_, i) =>
              '<path transform="translate(' +
              i * 6 +
              ' ' +
              -9 * i +
              ')" d="M22 46Q7 43 14 29Q27 31 22 46Q28 33 40 40Q36 53 22 46Z"/>',
          ).join(''),
        carrot:
          '<path d="M10 56L22 21Q30 9 44 21Q55 34 41 41Z"/><path d="M25 25l7 6m-14 6 6 5M41 39l-6-5" fill="none"/>' +
          leaf.replace('M33', 'M33'),
        potato:
          '<path d="M8 39C10 28 17 20 26 14C45 2 66 26 50 40C34 57 5 63 8 39Z"/><path d="M17 37l3 1m12-18 3 1m2 18 4-1"/>',
        tomato:
          '<path d="M31 18C4 6 0 48 26 54Q51 62 56 36Q57 11 31 18Z"/><path fill="#4c9a49" d="M32 17L26 6L36 14L49 12L40 21L45 26L32 23L22 29L24 21L15 17Z"/>',
        cucumber:
          '<path d="M42 8C55 4 63 21 51 33L28 54Q11 63 7 45Q7 37 19 29Z"/><path d="M17 43L44 16M33 39l4-3" stroke="#b5dd64"/>',
        corn: '<ellipse cx="32" cy="30" rx="15" ry="25"/><path d="M27 9V47M37 9V47M18 20H46M18 30H46"/><path d="M32 57Q9 52 9 21L31 43L54 23Q51 54 32 57Z" fill="#61a84a"/>',
        strawberry:
          '<path d="M32 57C-6 27 11 9 31 16C53 8 68 27 32 57Z"/>' +
          leaf +
          '<path stroke="#ffe7a0" d="M23 30v2m15-3v2m-8 8v2m14-5v2"/>',
        onion:
          '<path d="M29 7Q36 15 44 19C65 35 50 57 31 54C10 56 0 31 20 19Q30 14 29 7Z"/><path d="M30 18Q16 42 32 53Q44 33 30 18" fill="#efabd7"/>',
        pumpkin:
          '<path d="M32 27L28 6L38 7L36 26" fill="#528849"/>' +
          [21, 43, 32].map((x) => '<ellipse cx="' + x + '" cy="35" rx="15" ry="20"/>').join(''),
        watermelon:
          '<path d="M5 23H59A27 27 0 0 1 5 23Z"/><path d="M11 23H53A21 21 0 0 1 11 23Z" fill="#ff5760" stroke="#e9f497"/><path d="M22 30l1 3m8-2v4m9-6-1 3"/>',
        sunflower:
          petal(11, '<ellipse cx="32" cy="17" rx="6" ry="13"/>') +
          '<circle cx="32" cy="32" r="13" fill="#873c28"/>',
      };
      body = '<g fill="' + c.color + '">' + art[c.id] + '</g>';
      if (key === c.seed)
        body =
          '<path fill="#f2d091" d="M9 6H55L52 58H12Z"/><path fill="' +
          c.color +
          '" d="M9 6H55V16H9Z"/><g transform="translate(11 14) scale(.63)">' +
          body +
          '</g><path d="M14 53H50" stroke="#bf8646"/>';
    } else
      body = {
        farm_hoe:
          '<path d="M12 54L47 8" stroke="#723d27" stroke-width="10"/><path d="M12 54L47 8" stroke="#ebaf66" stroke-width="5"/><path fill="#9aaac5" d="M28 10L33 5L56 24L50 43L32 31L40 21Z"/><path d="M35 30L50 40" stroke="white"/>',
        farm_can:
          '<path fill="none" stroke="#387979" stroke-width="6" d="M21 31C3 22 4 48 19 45M21 30Q25-2 40 28"/><path fill="#44bcb4" d="M14 24H43L42 38L55 19L59 24L42 49Q27 56 14 48Z"/><path fill="#ffc757" d="M49 17L55 13L63 23L58 27ZM15 25H43V31H15Z"/>',
        harvest:
          '<path d="M15 37Q32-15 49 37" fill="none" stroke="#9c572c" stroke-width="5"/>' +
          leaf +
          '<circle cx="35" cy="31" r="11" fill="#ff7149"/><path d="M6 31H58L50 53H14Z" fill="#edaa53"/><path d="M9 39H54M19 32L24 52M32 32V53M44 32L39 52"/>',
        restore:
          '<path d="M10 51L31 41L56 48L34 59Z" fill="#9e603e"/><path d="M29 51L9 22Q25 23 29 34L34 8L39 35Q44 20 58 22L37 51Z" fill="#82c54d"/>',
        inspect:
          '<path d="M37 37L55 55" stroke="#ad6c42" stroke-width="10"/><circle cx="26" cy="26" r="18" fill="#91e4ed" stroke="#725495" stroke-width="6"/><path d="M15 26Q16 15 27 15" stroke="white" fill="none"/>',
      }[key];
    if (!body) return null;
    if (tier && P.tiers[tier] && (key === 'farm_hoe' || key === 'farm_can')) {
      const color = P.tiers[tier].color;
      body = body.replace('#9aaac5', color).replace('#44bcb4', color);
      body +=
        '<path fill="' +
        color +
        '" d="M13 2L23 13L13 24L3 13Z"/><path stroke="#fff" stroke-width="3" d="M10 12L13 8"/>';
      if (tier >= 3) body += '<path fill="#ffe293" d="M4 13L1 4L10 9M22 13L25 4L16 9"/>';
      if (tier === 5) body += '<path fill="#adfcff" d="M44 38L48 46L56 50L48 54L44 62L40 54L32 50L40 46Z"/>';
    }
    const url =
      'data:image/svg+xml;charset=UTF-8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g stroke="#542e42" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
          body +
          '</g></svg>',
      );
    images.set(cache, url);
    return url;
  }
  function el(tag, parent, cls, text) {
    const e = document.createElement(tag);
    e.className = cls || '';
    if (text) e.textContent = text;
    parent.append(e);
    return e;
  }
  function button(parent, title, key, fn, count) {
    const b = el('button', parent, 'farmBtn');
    b.type = 'button';
    b.title = title;
    b.setAttribute('aria-label', title);
    b.onclick = fn;
    if (key) {
      const img = el('img', b);
      img.alt = '';
      img.src = icon(key);
      b.dataset.item = key;
      b.setAttribute('aria-pressed', String(tool === key));
      if (count != null) el('b', b, '', String(count));
    } else b.textContent = title;
    return b;
  }
  function note(text) {
    message = text;
    until = performance.now() + 2600;
  }
  function mount() {
    if (bar) return;
    bar = el('section', document.body, 'farmTray');
    bar.id = 'farmTray';
    info = el('div', bar, 'farmInfo');
    strip = el('div', bar, 'careerStrip');
    panel = el('div', bar, 'farmSlots');
    toggle = button(bar, 'Tarım', null, () => {
      if (action) return;
      open = !open;
      selecting = false;
      pick('');
      render();
    });
    el('img', toggle).src = icon('farm_hoe');
    toggle.classList.add('farmToggle');
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && available() && data && !action) sync();
    });
    const canvas = document.querySelector('canvas');
    let down;
    canvas.addEventListener('pointerdown', (e) => {
      down = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
    });
    canvas.addEventListener('pointercancel', () => {
      down = null;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down = null;
    });
    canvas.addEventListener('pointerup', (e) => {
      if (
        !game ||
        !data ||
        !open ||
        !tool ||
        action ||
        down?.id !== e.pointerId ||
        Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10
      )
        return;
      const rect = canvas.getBoundingClientRect(),
        [ox, oy] = game.P(0, 0),
        dx = (e.clientX - rect.left - ox) / (48 * game.zoom),
        dy = (e.clientY - rect.top - oy) / (24 * game.zoom);
      let x = Math.round((dx + dy) / 2),
        y = Math.round((dy - dx) / 2);
      // Also accept taps on the upper leaves rather than only on the roots.
      if (['harvest', 'inspect', 'farm_can'].includes(tool) && !data.cells[x + ',' + y]?.crop) {
        for (let i = 1; i <= 2; i++) {
          const a = x + i,
            b = y + i;
          if (data.cells[a + ',' + b]?.crop) {
            x = a;
            y = b;
            break;
          }
        }
      }
      pin = { x, y };
      message = '';
      selecting = false;
      render();
    });
    root.addEventListener('keydown', (e) => {
      if (
        !data ||
        !open ||
        action ||
        document.querySelector('dialog[open]') ||
        e.target.closest?.('input,textarea,[contenteditable]')
      )
        return;
      if (e.key === 'Escape') {
        pick('');
        open = false;
        render();
      }
      if (e.key.toLowerCase() === 'f' && !e.repeat) pick('farm_hoe');
    });
  }
  function render() {
    if (!bar) return;
    bar.hidden = !data;
    document.body.classList.toggle('farmOpen', !!data && open);
    if (!data) return;
    bar.classList.toggle('active', open);
    toggle.firstChild.nodeValue = open ? 'Kapat' : 'Tarım';
    panel.replaceChildren();
    if (!open) return;
    strip.replaceChildren();
    pattern = null;
    const career = button(strip, '✦ Tarım · Sv. ' + data.job.level, null, async () => {
      if (action) return;
      selecting = false;
      try {
        await request('read');
        if (data) CityCareer.open(data, request, icon);
      } catch (e) {
        error(e);
      }
    });
    career.classList.add('cpLaunch');
    if (data.job.tools[tool]) {
      const t = P.tiers[data.job.tools[tool]];
      pattern = el('canvas', strip, 'cpPattern');
      pattern.width = 144;
      pattern.height = 64;
      pattern.hidden = true;
      pattern.setAttribute('aria-hidden', 'true');
      const mode = button(strip, t.name + ' · ' + P.tiers[modes[tool]].label + '  ↻', null, () => {
        if (action) return;
        modes[tool] = (modes[tool] + 1) % (t.index + 1);
        render();
      });
      mode.classList.add('cpMode');
      mode.title = 'Alanı değiştir';
    }
    for (const [k, name] of Object.entries(C.tools))
      button(panel, name, k, () => pick(k), k === 'farm_can' ? data.water + '/' + tank() : null);
    button(panel, seed.name + ' ek', seed.seed, () => pick(seed.seed), data.inventory[seed.seed] || 0);
    button(panel, 'Tohumlar', null, () => {
      selecting = !selecting;
      render();
    }).classList.add('farmMore');
    for (const k of ['harvest', 'inspect', 'restore'])
      button(panel, k === 'inspect' ? 'İncele' : labels[k], k, () => pick(k));
    if (selecting) {
      const grid = el('div', panel, 'farmSeeds');
      for (const c of types) {
        const n = data.inventory[c.seed] || 0;
        const b = button(grid, c.name, c.seed, () => pick(c.seed), n);
        b.disabled = !n;
        el('span', b, '', c.name);
        b.title = c.name + ' · ' + c.duration / 60000 + ' dk · ' + c.limit + ' hasat';
      }
      if (!types.some((c) => data.inventory[c.seed])) {
        const b = button(grid, 'Yedek tohum al', null, () =>
          request('supply')
            .then(() => pick(types[0].seed))
            .catch(error),
        );
        if (data.nextSeeds > clock()) {
          b.disabled = true;
          b.textContent = 'Yedek paket • ' + Math.ceil((data.nextSeeds - clock()) / 60000) + ' dk';
        }
      }
    }
  }
  function error(e) {
    note(e.message || 'Ada bağlantısını kontrol et.');
  }
  function state(next) {
    epoch++;
    scene = next;
    data = action = pin = game = null;
    tool = '';
    stamp++;
    self = null;
    fx = [];
    poses.clear();
    peers.clear();
    ranks.clear();
    modes.farm_can = modes.farm_hoe = 0;
    CityCareer.close();
    message = '';
    selecting = open = false;
    render();
  }
  function session(s) {
    if (!available()) return;
    if (self !== s.self) {
      state(s.scene);
      self = s.self;
      const n = epoch;
      mount();
      setTimeout(() => {
        if (epoch === n) sync();
      }, 260);
    }
    for (const id of peers.keys())
      if (!s.players.some((p) => p.id === id)) {
        peers.delete(id);
        poses.delete(id);
      }
  }
  function request(kind, extras = {}) {
    const n = epoch;
    const run = async () => {
      await new Promise((r) => setTimeout(r, Math.max(0, lastRequest + 125 - performance.now())));
      if (n !== epoch) throw Error('Ada değişti.');
      let result;
      try {
        result = await CityOnline.islands({ op: 'farm', scene, kind, ...extras });
      } finally {
        lastRequest = performance.now();
      }
      if (n !== epoch) throw Error('Ada değişti.');
      origin = result.now - performance.now();
      if (result.ranks) for (const [id, v] of Object.entries(result.ranks)) ranks.set(id, v);
      if (result.cells) {
        for (const [id, k] of Object.entries(result.equipped)) peers.set(id, k);
        if (!data) {
          open = result.owner && result.lesson < 4;
          seed = types.find((c) => result.inventory[c.seed]) || types[0];
        }
        if (data) Object.assign(data, result);
        else data = result;
        stamp++;
      } else if (data) {
        if (result.delta) apply(result);
        CityCareer.report(data.job, result);
        data.job = result.job;
        if (result.balance != null) data.balance = result.balance;
        if (result.upgraded) modes[result.upgraded] = result.job.tools[result.upgraded];
        Object.assign(data, {
          inventory: result.inventory,
          water: result.water,
          lesson: result.lesson,
          allowed: result.allowed,
          nextSeeds: result.nextSeeds,
        });
      }
      if (result.upgraded || result.fresh || kind === 'sow' || kind === 'harvest' || kind === 'supply')
        refreshInventory();
      if (kind !== 'equip') render();
      return result;
    };
    const res = queue.then(run, run);
    queue = res.catch(() => {});
    return res;
  }
  function sync(retry = 0) {
    const n = epoch;
    request('read').catch((e) => {
      if (epoch !== n) return;
      error(e);
      if (retry < 2)
        setTimeout(() => {
          if (n === epoch) sync(retry + 1);
        }, 1300);
      else window.cityEntryNotice?.(e.message);
    });
  }
  function apply(e) {
    if (!data || e.version <= data.version) return;
    if (e.version > data.version + 1) {
      sync();
      return;
    }
    for (const d of [e.delta, ...(e.extra || [])]) data.cells[d.key] = d.cell;
    data.version = e.version;
    stamp++;
  }
  function pick(k) {
    if (!data || action) return;
    const type = types.find((c) => c.seed === k);
    if (type) {
      if (!data.inventory[k]) {
        selecting = true;
        render();
        return;
      }
      seed = type;
    }
    selecting = false;
    tool = k;
    if (!k) pin = null;
    message = '';
    render();
    const equipped = Object.hasOwn(C.tools, k) || type ? k : k === 'restore' ? 'farm_hoe' : '';
    request('equip', { tool: equipped }).catch(error);
  }
  function quick(k) {
    if (!data) return;
    if (Object.hasOwn(C.tools, k) || types.some((c) => c.seed === k)) {
      open = true;
      pick(k);
    }
  }
  function evaluate(x, y, kind, inRange) {
    const cell = data.cells[x + ',' + y],
      s = C.status(cell, clock());
    const close = inRange ?? Math.hypot(x - game.p.x, y - game.p.y) <= P.reach(data.job, kind);
    const valid =
      close &&
      L.cell(x, y).tillable &&
      (kind === 'inspect'
        ? !!s
        : can(kind) &&
          (kind === 'till'
            ? !cell?.soil
            : kind === 'sow'
              ? cell?.soil && !s && data.inventory[seed.seed] > 0
              : kind === 'restore'
                ? cell?.soil && !s
                : kind === 'water'
                  ? s && !s.ready && !s.wet && data.water > 0
                  : s?.ready));
    return { action: 'farm', kind, x, y, valid: !!valid, cell, s, label: labels[kind], rev: cell?.rev || 0 };
  }
  function choose() {
    const q = anchor();
    if (!q || !['till', 'water'].includes(q.kind) || !modes[tool]) return q;
    const mode = modes[tool],
      targets = P.area(game.p, q.x, q.y, mode, q.kind, data.job).map((pt) =>
        evaluate(pt.x, pt.y, q.kind, pt.close && q.valid),
      );
    const count = targets.filter((v) => v.valid).length,
      units = q.kind === 'water' ? P.cost(data.job, count) : 0;
    if (units > data.water) for (const a of targets) a.valid = false;
    return {
      ...q,
      targets,
      count,
      units,
      valid: q.valid && units <= data.water,
      mode,
      version: data.version,
      direction: P.direction(game.p, q.x, q.y),
    };
  }
  function anchor() {
    if (!open || !game || !data || !tool || selecting || !CityOnline.online) return null;
    const p = game.p,
      kind = tool === 'farm_can' ? 'water' : tool === 'farm_hoe' ? 'till' : tool === seed.seed ? 'sow' : tool;
    if (pin && Math.hypot(p.x - pin.x, p.y - pin.y) > 3.8) pin = null;
    if (kind === 'water' && L.pond(p.x, p.y) <= 1.55 && data.water < tank() && !pin)
      return { kind: 'fill', valid: true, action: 'farm', label: labels.fill };

    if (pin) return evaluate(pin.x, pin.y, kind);
    let best,
      nearbyPlant,
      plantDistance = Infinity,
      dist = Infinity;
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = Math.round(p.x) + i,
          y = Math.round(p.y) + j,
          d = Math.hypot(x - p.x, y - p.y);
        if (d > Math.min(dist, P.reach(data.job, kind)) || d < 0.48) continue;
        const item = evaluate(x, y, kind);
        if (item.s && d < plantDistance && (kind === 'water' || kind === 'harvest')) {
          nearbyPlant = item;
          plantDistance = d;
        }
        if (item.valid) {
          dist = d;
          best = item;
        }
      }
    return best || nearbyPlant || evaluate(Math.round(p.x + 0.7), Math.round(p.y + 0.7), kind);
  }
  function target() {
    if (!data || !game || action) return null;
    const q = choose();
    if (!pin && !q?.valid && L.target(game.p)) return null;
    return q?.valid && q.kind !== 'inspect' ? q : null;
  }
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  function animate(id, kind, x, y, at, selected) {
    const p = id === self ? game.p : game.actors.find((a) => a.state.id === id);
    if (!p) return;
    if (kind === 'fill') {
      const d = Math.hypot(28 - p.x, 16 - p.y);
      x = p.x + (28 - p.x) / d;
      y = p.y + (16 - p.y) / d;
    }
    const dx = x - p.x,
      dy = y - p.y,
      yaw = Math.atan2(dx - dy, dx + dy);
    const pose = { at, kind, yaw, nozzle: {}, tool: selected, x, y, ax: p.x, ay: p.y };
    poses.set(id, pose);
    return pose;
  }
  function burst(a) {
    if (!a) return;
    fx.push({ ...a, at: performance.now() });
    if (a === poses.get(self)) root.CityAudioEvent?.(sounds[a.kind], { volume: 0.36, cooldown: 0.38 });
  }
  async function perform(q) {
    if (!q?.valid || action || !data) return;
    const n = epoch,
      start = performance.now();
    action = animate(self, q.kind, q.x, q.y, start, tool);
    const a = action;
    a.wide = !!q.mode;
    try {
      await delay(330);
      if (n !== epoch || !CityOnline.online || Math.hypot(game.p.x - a.ax, game.p.y - a.ay) > 0.4) return;
      const result = await request(q.kind, {
        x: q.x,
        y: q.y,
        rev: q.rev,
        crop: seed.id,
        mode: q.mode,
        version: q.version,
        direction: q.direction,
      });
      if (n !== epoch) return;
      a.targets = affected(result);
      burst(a);
      if (result.reward)
        note(
          (data.owner ? 'Sepetine' : 'Ada sahibine') +
            ' +' +
            result.reward.count +
            ' ' +
            C.crops[result.reward.id].name +
            (result.reward.grade ? ' · ' + P.grades[result.reward.grade] : ''),
        );
      else if (q.kind === 'fill') note('Sulama kabı doldu');
      if (q.kind === 'sow' && !data.inventory[seed.seed]) {
        selecting = true;
        tool = '';
        request('equip', { tool: '' }).catch(error);
      }
      pin = null;
    } catch (e) {
      if (n === epoch) {
        error(e);
        sync();
      }
    } finally {
      await delay(Math.max(0, start + 850 - performance.now()));
      if (n === epoch) {
        action = null;
        render();
      }
    }
  }
  function affected(e) {
    return e.delta
      ? [e.delta, ...(e.extra || [])].map((v) => {
          const [x, y] = v.key.split(',').map(Number);
          return { x, y };
        })
      : undefined;
  }
  function event(e) {
    if (e.kind === 'inventory') {
      refreshInventory();
      if (data && !action) sync();
      return;
    }
    if (e.scene !== scene || !available()) return;
    if (e.kind === 'rights') {
      sync();
      return;
    }
    if (!data) return;
    peers.set(e.actor, e.tool);
    ranks.set(e.actor, e.ranks || {});
    if (e.delta) apply(e);
    if (game && e.kind !== 'equip') {
      const a = animate(e.actor, e.kind, e.x, e.y, performance.now() - 340, e.tool);
      if (a) {
        a.targets = affected(e);
        a.wide = a.targets?.length > 1;
        burst(a);
      }
    }
  }
  function pose(id) {
    if (!data) return null;
    const local = id === 'local',
      key = local ? self : id.replace(/^@remote:/, ''),
      a = poses.get(key);
    const selected = local ? (tool === 'restore' ? 'farm_hoe' : tool) : peers.get(key);
    const phase = a ? (performance.now() - a.at) / 850 : 1;
    const held = phase < 1 ? (a.kind === 'restore' ? 'farm_hoe' : a.tool) : selected;
    const tier = (local ? data.job.tools : ranks.get(key))?.[held] || 0;
    if (phase < 1) return { ...a, phase, tier, tool: a.kind === 'restore' ? 'farm_hoe' : a.tool };
    return selected && selected !== 'inspect' && selected !== 'harvest'
      ? { tool: selected, phase: 1, tier }
      : null;
  }
  function frame(f) {
    game = f;
    if (!data) return null;
    const time = performance.now(),
      now = clock(),
      cursor = choose();
    fx = fx.filter((a) => time - a.at < 550);
    let text = '';
    if (open) {
      previewArea(cursor);
      if (time < until) text = message;
      else if (selecting) text = 'Tohum seç • Ekimde kendi tohumun kullanılır';
      else if (cursor?.units > data.water) text = 'Su yetersiz · ' + cursor.units + ' birim gerekli';
      else if (cursor?.mode && cursor.valid)
        text =
          cursor.count + ' hücre' + (cursor.units ? ' · ' + cursor.units + ' su' : '') + ' · ' + cursor.label;
      else if (cursor?.s && (tool === 'inspect' || pin)) {
        const s = cursor.s,
          c = C.crops[cursor.cell.crop],
          secs = Math.ceil(s.remaining / 1000);
        text =
          c.name +
          ' · ' +
          (s.ready
            ? 'Hasada hazır'
            : Math.floor(s.progress * 100) +
              '% · ' +
              (s.wet ? 'Nemli' : 'Su gerekli') +
              ' · ' +
              Math.floor(secs / 60) +
              ' dk ' +
              (secs % 60) +
              ' sn');
      } else if (!data.owner && cursor && !can(cursor.kind) && !['inspect', 'fill'].includes(cursor.kind))
        text = 'Bu işlem için ada sahibinden izin iste';
      else if (!data.owner) text = 'Kendi tohumun · Hasat ada sahibine';
      else if (tool === 'farm_hoe' && cursor && !cursor.valid && L.target(f.p))
        text = 'Portaldan uzaklaş ve açık bir alan seç';
      else if (data.lesson < 4) text = lessons[data.lesson];
      else if (tool === 'farm_can' && !data.water) text = 'Gölet kıyısında doldur';
      else if (cursor && !cursor.valid) text = 'Uygun bir hücre seç';
      else
        text = tool
          ? C.tools[tool] || labels[tool] || (tool === 'inspect' ? 'Bitkiye dokun' : seed.name)
          : 'Tarım aracı seç';
    }
    const key = text + open + data.lesson + data.owner;
    if (lastText !== key) {
      lastText = key;
      info.textContent = text;
      if (data.owner && data.lesson < 4) button(info, 'Atla', null, () => request('skip').catch(error));
    }
    return { cells: data.cells, now, stamp, cursor: action || cursor?.kind === 'fill' ? null : cursor, fx };
  }
  // Keep selected tools readable while an avatar is using City's 2D fallback.
  const sprites = new Map();
  function fallback(g, id, x, y, z) {
    const a = pose(id);
    if (!a?.tool || a.tool === 'harvest') return;
    const key = a.tool + ':' + a.tier;
    let img = sprites.get(key);
    if (!img) {
      img = new Image();
      img.src = icon(a.tool, a.tier);
      sprites.set(key, img);
    }
    if (!img.naturalWidth) return;
    const pulse = Math.sin(Math.PI * a.phase);
    g.save();
    g.translate(x + (14 + pulse * 9) * z, y - (35 - 12 * pulse) * z);
    g.scale(z, z);
    g.rotate(pulse * (a.kind === 'fill' ? -0.8 : 1.1));
    g.drawImage(img, -9, -21, 30, 30);
    g.restore();
  }
  root.CityFarm = {
    fallback,
    frame,
    event,
    state,
    session,
    target,
    quick,
    perform,
    pose,
    icon,
    locked: () => !!action,
  };
})(globalThis);
