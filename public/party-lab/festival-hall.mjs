import { games, create, actions } from './festival-index.mjs';
import { studio } from './festival-art.mjs';
import { createHallAvatarFitting } from './arena-world-hall-avatar.mjs?v=starlight1';
import { score } from './kekipoly-score.mjs?v=festival19';
const { sin, cos, atan2, hypot, max, min, ceil, abs } = Math;
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
export function training(k) {
  const game = create(k, { slots: [0, 1] });
  let seq = 0,
    next = 0;
  return {
    game,
    bot(time) {
      if (time < next) return;
      next = time + 120;
      const r = game.snapshot(),
        [q, p] = r.players,
        t = r.t;
      if (r.phase !== 'play') return;
      const find = (type, f = () => true) =>
        r.objects
          .filter((o) => o.type === type && !(o.at > t) && f(o))
          .sort((a, b) => distance(p, a) - distance(p, b))[0];
      let goal = q,
        keys = seq % 4 === 0 ? 7 : 0;
      switch (k) {
        case 'convoy':
          goal = find('truck');
          if (distance(p, q) < 2.4) goal = q;
          break;
        case 'market':
          goal = p.cart.length >= 3 ? find('till') : find('food', (o) => r.meta.list.includes(o.item));
          break;
        case 'coop':
          goal = p.carry
            ? find('nest', (o) => o.slot === 1)
            : find('hen', (o) => o.value > 0 && o.carrier == null && o.owner == null);
          break;
        case 'vault':
          goal = find(p.bag > 4 ? 'van' : 'loot');
          break;
        case 'den':
          goal = find(t > 80000 ? 'exit' : 'loot');
          break;
        case 'stalls':
          goal = find('door', (o) => !o.fake);
          break;
        case 'fuse':
          if (!p.bomb) goal = { x: 7 * sin(t * 0.001), z: 7 * cos(t * 0.001) };
          break;
        case 'highway':
          goal = { x: 2 * sin(t * 0.001), z: p.z - 7 };
          break;
        case 'swap': {
          const obstacle = find('pit', (o) => o.z < p.z) || null;
          const bar = find('bar', (o) => o.z < p.z && p.z - o.z < 2.9);
          goal = { x: 0, z: p.z - 7 };
          keys = 0;
          if (obstacle && p.z - obstacle.z <= 2.85) {
            keys = 1;
            if (p.cd[0] > t && !p.y) {
              goal.z = p.z;
              keys = 0;
            }
          } else if (bar && (!obstacle || p.z - obstacle.z > 5) && Math.abs(p.x - bar.x) < bar.w + 2.5)
            keys = 1;
          break;
        }

        case 'polarity':
        case 'rubble':
          goal = distance(p, q) < 3 ? { x: 0, z: 0 } : q;
          break;
        case 'jets':
          if (!p.chute) keys = 0;
          else goal = find('jet');
          break;
      }
      goal ??= q;
      let x = goal.x - p.x,
        z = goal.z - p.z;
      if (['market', 'vault', 'den', 'fuse'].includes(k) && p.speed > 1) {
        const obstacle = r.objects.find(
          (o) =>
            ['shelf', 'wall', 'shutter'].includes(o.type) &&
            !o.open &&
            abs(p.x - o.x) < o.w + 0.7 &&
            abs(p.z - o.z) < o.b + 0.7,
        );
        if (obstacle) {
          if (abs(p.x - obstacle.x) > obstacle.w) {
            x = 0;
            z = Math.sign(z || 1);
          } else {
            z = 0;
            x = Math.sign(x || 1);
          }
        }
      }
      const l = max(1, hypot(x, z));
      game.input(1, { id: r.id, seq: ++seq, x: x / l, z: z / l, keys });
    },
  };
}
const css = `
body:has(.k19:not([hidden])) .kp-cash{display:none!important}
.k19{position:fixed;inset:0;pointer-events:none;z-index:24;font:700 clamp(11px,1.6vw,15px)/1.35 system-ui;color:#fff;text-align:center}
body.kp-rehearsal:has(.k19) nav.kp-exit{bottom:auto;top:5px;left:5px;right:auto;transform:none;display:flex;flex-direction:column}
body.kp-rehearsal:has(.k19) .kp-exit a{min-height:26px;max-width:18vw;white-space:normal;padding:4px}
body.kp-rehearsal .k19 .k19-head{max-width:58%}
.k19[data-phase=results] :is(.k19-buttons,.pad,.k19-head,.k19-stats,canvas){display:none}
.k19>.kp-mix{position:absolute!important;top:8px!important;left:auto!important;right:9px!important;bottom:auto!important;width:max-content!important;pointer-events:auto}.k19[hidden]{display:none!important}
.k19 .k19-head,.k19 .k19-stats,.k19 button,.k19 .k19-message{background:linear-gradient(#261744f5,#100c24ed);box-shadow:0 4px 14px #09051955;border:1px solid #ffffff38;border-radius:17px;padding:8px 12px}
.k19 .k19-head{position:absolute;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);max-width:65%;width:max-content;border-top:3px solid var(--accent)}
.k19 b{color:var(--accent)}.k19 .k19-message{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);font-size:clamp(16px,3vw,28px);max-width:84%}
.k19 .k19-stats{position:absolute;bottom:16px;left:16px}.k19 .k19-buttons{position:absolute;bottom:max(18px,env(safe-area-inset-bottom));right:14px;display:flex;gap:5px;align-items:flex-end}
.k19 button,.k19 .pad{touch-action:none;user-select:none;pointer-events:auto;color:#fff;font:inherit}
.k19 button{min-width:58px;min-height:56px;border-bottom:3px solid var(--accent);padding:6px}
.k19 button:active{background:#704ca8}
.k19 .pad{position:absolute;bottom:22px;left:18px;border-radius:50%;width:96px;height:96px;background:#140d297d;border:2px solid #fff5;display:grid;place-items:center}
.k19 i{width:40px;height:40px;border-radius:50%;background:var(--accent);box-shadow:0 0 18px #fff3}
.k19 .map{height:auto;aspect-ratio:1;position:absolute;right:12px;top:22%;border-radius:12px;background:#1b102eca;width:clamp(66px,10vw,118px)}
@media(pointer:fine) and (min-width:901px){.k19 .pad{display:none}}
@media(pointer:coarse),(max-width:900px){.k19 .k19-stats{bottom:130px;left:8px;max-width:30%;padding:4px}.k19 button{font-size:11px;max-width:67px;min-width:49px}.k19 .k19-buttons{right:6px}.k19 .pad{left:9px;width:82px;height:82px}.k19 .k19-head{max-width:70%;padding:4px 7px}}
@media(max-height:510px){.k19 .k19-stats{display:none}.k19 .map{top:25%;width:62px}}
`;
const sounds = {
  alarm: 'balance:final',
  blast: 'ice:kill',
  bank: 'board:gain',
  hit: 'ice:hit',
  crack: 'glass:break',
  pulse: 'glass:respawn',
  gem: 'color:ok',
  flap: 'glass:land',
  fall: 'glass:fall',
  roar: 'balance:wave',
};
const effects = {
  convoy: { hit: 'board:impactKick', blast: 'balance:fall' },
  fuse: { blast: 'board:impactBlast', alarm: 'luck:red' },
  market: { hit: 'ice:clash', bank: 'board:gain', gem: 'board:note' },
  rubble: { crack: 'board:shatter', fall: 'glass:fall' },
  coop: { bank: 'luck:safe', flap: 'board:ricochet', hit: 'ice:push' },
  highway: { hit: 'board:hit', pulse: 'board:click' },
  polarity: { pulse: 'board:impactPulse', hit: 'board:deflect' },
  stalls: { bank: 'board:contract', alarm: 'ice:final' },
  jets: { blast: 'board:impactBlast', gem: 'board:recover' },
  vault: { gem: 'board:contract', bank: 'board:crown' },
  swap: { alarm: 'board:passage', fall: 'balance:fall' },
  den: { gem: 'board:reveal', roar: 'ice:kill', alarm: 'board:trap' },
};
// Restore local offsets before the wardrobe rig samples its next clip, even on hall exit.
function seatPose(actor) {
  const joints = ['hip_L', 'hip_R', 'knee_L', 'knee_R'].map((n) => actor.root.getObjectByName(n));
  const rest = joints.map((b) => b?.quaternion.clone());
  return {
    apply() {
      joints.forEach((b, i) => {
        if (!b?.isBone) return;
        rest[i].copy(b.quaternion);
        b.rotateX(i < 2 ? -0.99 : 1.28);
        if (i < 2) b.rotateZ(i ? 0.38 : -0.38);
      });
    },
    restore() {
      joints.forEach((b, i) => {
        if (b?.isBone) b.quaternion.copy(rest[i]);
      });
    },
  };
}
export function createFestivalHall(T, k, { host, input, getPawn, getActor }) {
  const art = studio(T, k),
    fit = createHallAvatarFitting(T),
    camera = new T.PerspectiveCamera(46, 1, 0.1, 130),
    look = new T.Vector3(),
    size = new T.Vector2();
  const seats = new Map(),
    abort = new AbortController(),
    on = (o, e, f) => o.addEventListener(e, f, { signal: abort.signal }),
    taken = new Map(),
    poses = new Map(),
    held = new Set(),
    edge = new Set();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches,
    info = games[k],
    race = ['swap', 'highway'].includes(k);
  let previousObjects = new Map(),
    r,
    s,
    own,
    me,
    seq = 0,
    last = -100,
    stick = null,
    jx = 0,
    jz = 0,
    seen = 0,
    prev = 0,
    music,
    shake = 0,
    received = 0,
    first = true,
    count = 0;
  host.classList.add('k19');
  host.style.setProperty('--accent', info.at(-2));
  host.hidden = true;
  host.innerHTML =
    '<style>' +
    css +
    '</style><div class="k19-head"><b></b><div></div></div><div class="k19-message"></div><div class="k19-stats"></div><div class="pad"><i></i></div><div class="k19-buttons"></div><canvas class="map" width="160" height="160"></canvas>';
  const [, header, message, stats, pad, bar, map] = host.children,
    ctx = map.getContext('2d');
  const codes = ['Space', 'KeyQ', 'KeyE'],
    down = (code) => {
      held.add(code);
      edge.add(code);
    };
  const clear = () => {
    held.clear();
    edge.clear();
    stick = null;
    jx = jz = 0;
    pad.firstChild.style.transform = 'none';
  };
  on(window, 'blur', clear);
  on(window, 'keydown', (e) => {
    if (
      r?.phase !== 'play' ||
      !s.connected ||
      e.target.closest?.('input,textarea,[contenteditable=true]') ||
      !codes.concat(['KeyW', 'KeyA', 'KeyS', 'KeyD']).includes(e.code)
    )
      return;
    e.preventDefault();
    if (!e.repeat) down(e.code);
  });
  on(window, 'keyup', (e) => held.delete(e.code));
  const buttons = actions(k).map((label, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<b></b><br>' + label;
    bar.append(b);
    on(b, 'pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      down(codes[i]);
    });
    on(b, 'lostpointercapture', () => held.delete(codes[i]));
    return b;
  });
  function steer(e) {
    if (stick !== e.pointerId) return;
    const rect = pad.getBoundingClientRect(),
      x = e.clientX - rect.left - rect.width / 2,
      z = e.clientY - rect.top - rect.height / 2,
      m = max(26, hypot(x, z));
    jx = x / m;
    jz = z / m;
    pad.firstChild.style.transform = 'translate(' + jx * 24 + 'px,' + jz * 24 + 'px)';
  }
  on(pad, 'pointerdown', (e) => {
    stick = e.pointerId;
    pad.setPointerCapture(stick);
    steer(e);
  });
  on(pad, 'pointermove', steer);
  on(pad, 'lostpointercapture', () => {
    stick = null;
    jx = jz = 0;
    pad.firstChild.style.transform = 'none';
  });
  function send(t) {
    if (t - last < 55 || r.phase !== 'play') return;
    last = t;
    const x = jx + Number(held.has('KeyD')) - Number(held.has('KeyA')),
      z = jz + Number(held.has('KeyS')) - Number(held.has('KeyW')),
      m = max(1, hypot(x, z));
    const keys = codes.reduce((v, key, i) => (held.has(key) || edge.has(key) ? v | (1 << i) : v), 0);
    edge.clear();
    input({ id: r.id, x: x / m, z: z / m, keys, seq: ++seq });
  }
  const mix = () => globalThis.kekipolyAssetMixer?.();
  function sound(id, rate = 1) {
    mix()?.play(id, {
      owner: k,
      volume: 0.4,
      rate,
      limit: id === 'balance:final' || id === 'ice:final' ? 0.64 : 0.34,
      fadeOut: true,
      maxDelay: 180,
    });
  }
  const name = (p) => s.players.find((q) => q.slot === p.slot)?.name || 'P' + (p.slot + 1);
  function hud() {
    const { t, meta } = r,
      sec = ceil((r.endsAt - r.startsAt - t) / 1000);
    const hints = {
      convoy: meta.tunnel ? 'Tünel · Yüklere dikkat' : 'Kasada kal',
      fuse: own.bomb ? '💣 ' + (own.bomb < 0 ? '?!' : own.bomb) + ' · Devret!' : 'Taşıyıcıdan kaç',
      market:
        'Liste ' +
        (meta.list || []).map((i) => ['🔴', '🟢', '🟡', '🟣'][i]).join('') +
        ' · ' +
        own.cart?.length +
        '/5 ' +
        (sec <= 15 ? '×2' : ''),
      rubble: meta.quake > t ? 'DEPREM' : 'Kat ' + (3 - own.level),
      coop: own.carry < 0 ? 'Patlayacak!' : own.carry ? 'Kümese dön' : 'Altın +3',
      highway: Math.round(-own.z) + ' / ' + meta.L + ' m',
      polarity: own.sign > 0 ? '🔴 +' : '🔵 −',
      stalls: own.lock ? 'Güvendesin' : t < meta.alarm ? 'Alarmı bekle' : 'KABİNE GİR!',
      jets: '♥'.repeat(own.hp) + (own.chute ? ' · Mavi roket bul' : ''),
      vault: sec <= 17 && sec > 15 ? 'Kasa patlıyor!' : own.bag + ' / 10 · Araca götür',
      swap:
        (t < 80000 && t % 10000 > 5200 && t % 10000 < 6200 ? 'Değişim! ' : '') +
        (meta.link?.includes(own.slot) ? 'Bağlı · ' : '') +
        'Kontrol ' +
        name(me) +
        ' · Sen ' +
        Math.round(-own.z) +
        ' m',
      den:
        own.bag +
        ' ◆ ' +
        (sec <= 20
          ? 'ÇIKIŞA KOŞ'
          : { alert: 'Duydu!', search: 'Arıyor', hunt: 'Takipte' }[
              r.objects.find((o) => o.type === 'beast')?.mode
            ] || 'Ses ' + Math.round(own.noise || 0)),
    };
    header.firstChild.textContent = info[0] + ' · ' + sec + ' sn';
    header.lastChild.textContent = own.out
      ? k === 'fuse' && !own.used
        ? 'Hayalet · Boşluk'
        : 'İzliyorsun · ' + name(me)
      : own.done
        ? 'Kaçtın!'
        : hints[k];
    stats.textContent = ['market', 'coop', 'jets', 'vault'].includes(k)
      ? 'Sen ' + own.score + ' · Lider ' + max(...r.players.map((p) => p.score))
      : 'Kalan ' + r.players.filter((p) => !p.out && !p.done).length;
    if (['market', 'coop', 'jets', 'vault'].includes(k))
      header.lastChild.textContent += ' · ' + own.score + ' ★';
    buttons.forEach((b, i) => {
      b.firstChild.textContent = me.cd[i] > t ? ((me.cd[i] - t) / 1000).toFixed(1) : ['Boşluk', 'Q', 'E'][i];
    });
    message.hidden = r.phase === 'play' || (r.phase === 'results' && !host.closest('.kp-rehearsal'));
    if (r.phase === 'results')
      message.textContent = r.ranking.map((a) => a.rank + '. ' + name(a) + ' · ' + a.stat).join(' / ');
    else if (r.phase === 'countdown') {
      let n = ceil((r.startsAt - r.serverTime) / 1000);
      message.textContent = info[2] + '  ' + n;
      if (count !== n) {
        sound('color:ok', 0.85 + 0.08 * (3 - n));
        count = n;
      }
    }
    ctx.clearRect(0, 0, 160, 160);
    function dot(o, c, v) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(
        80 + (o.x * 70) / meta.R,
        race ? 150 + (o.z * 140) / meta.L : 80 + (o.z * 70) / meta.R,
        v,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    for (const o of r.objects)
      if (['nest', 'exit', 'van', 'till', 'beast', 'door', 'magnet', 'gate', 'light', 'jet'].includes(o.type))
        dot(
          o,
          o.type === 'beast' ? '#ff465d' : o.slot == null || o.slot === own.slot ? '#ffc436' : '#a086ad',
          7,
        );
    for (const p of r.players)
      if (!p.out && !p.done)
        dot(
          p,
          p.bomb ? '#ff425f' : p.slot === me.slot ? '#56ffce' : p.slot === own.slot ? '#ffd052' : 'white',
          p.slot === me.slot ? 8 : 5,
        );
  }
  function update(state) {
    s = state;
    if (!s.connected || !s[k]) {
      if (r) mix()?.stop(k);
      r = null;
      clear();
      host.hidden = true;
      return;
    }
    const old = r;
    r = s[k];
    if (r.phase === 'results') {
      for (const seat of seats.values()) seat.restore();
      seats.clear();
    }
    previousObjects = new Map(old?.objects.map((o) => [o.id, o]));
    received = performance.now();
    host.hidden = false;
    host.dataset.phase = r.phase;
    if (!mix()) {
      music = score(host);
      music.theme(info.at(-1));
    }
    own = r.players.find((p) => p.slot === s.you);
    seq = max(seq, own.inputSeq);
    me =
      r.players.find((p) => p.driver === s.you && !p.out && !p.done) ||
      r.players.find((p) => !p.out && !p.done) ||
      own;
    if (old?.phase !== r.phase) {
      clear();
      if (r.phase === 'play') sound('ice:push');
      if (r.phase === 'results' && music) sound(r.ranking[0].slot === own.slot ? 'board:gain' : 'color:miss');
    }
    for (const e of r.events)
      if (e.id > seen) {
        seen = e.id;
        if (sounds[e.type])
          sound(effects[k]?.[e.type] || sounds[e.type], k === 'coop' ? 1.33 : k === 'den' ? 0.74 : 1);
        if (['blast', 'hit'].includes(e.type) && distance(me, e) < 5) shake = 0.24;
      }
    hud();
  }
  function render(renderer, t = performance.now()) {
    if (!r || !s.connected) return false;
    send(t);
    const dt = min(0.12, max(0.001, (t - prev) / 1000));
    prev = t;
    const blend = 1 - Math.exp(-dt * 19),
      active = [];
    for (const p of r.players) {
      const pawn = getPawn(p.slot),
        actor = getActor(p.slot);
      if (!pawn) continue;
      if (!taken.has(p.slot)) {
        taken.set(p.slot, {
          pawn,
          parent: pawn.parent,
          position: pawn.position.clone(),
          rotation: pawn.rotation.clone(),
          visible: pawn.visible,
        });
        art.scene.add(pawn);
      }
      if (actor) fit.fit(p.slot, pawn, actor);
      const alt =
        p.y - (p.level || 0) * 4 + (p.ride ? 0.97 : 0) + (k === 'jets' ? (p.chute ? 1.6 : 0.65) : 0);
      let v = poses.get(p.slot);
      if (!v || distance(v, p) > 5) v = { ...p, alt };
      const q = {
        ...p,
        x: v.x + (p.x - v.x) * blend,
        z: v.z + (p.z - v.z) * blend,
        alt: v.alt + (alt - v.alt) * blend,
        h: v.h + atan2(sin(p.h - v.h), cos(p.h - v.h)) * blend,
      };
      poses.set(p.slot, q);
      const fall = p.out ? (r.t - p.out) / 620 : 0;
      pawn.visible = !p.done && (!p.out || fall < 1) && !(p.level < me.level);
      if (!pawn.visible) continue;
      if (!p.out) active.push(q);
      const stun = p.stun > r.t,
        acting = p.action > r.t,
        won = r.ranking?.[0].slot === p.slot;
      pawn.position.set(
        q.x,
        q.alt - 5 * fall * fall + (won && !reduced ? 0.36 * abs(sin(t * 0.006)) : 0),
        q.z,
      );
      pawn.rotation.set(
        reduced ? 0 : stun ? -0.83 : k === 'jets' ? 0.32 : 0,
        actor ? 0 : q.h,
        reduced ? 0 : fall * 4,
      );
      const seat = seats.get(actor);
      seat?.restore();
      const speed = k === 'jets' || stun || p.lock ? 0 : p.speed || 0;
      actor?.update({
        dt,
        heading: q.h,
        mode: speed > 4.7 ? 'run' : speed > 0.2 ? 'walk' : 'idle',
        speed,
        air: p.y
          ? { kind: 'jump', progress: max(0, min(1, 1 - (p.cd[k === 'den' ? 2 : 0] - r.t) / 900)) }
          : null,
        choreography: {
          brace: !stun && !acting && (p.carry || k === 'market' || k === 'jets') ? 0.91 : 0,
          clip:
            !reduced && acting && !stun
              ? p.skill === 1 && (k === 'coop' || k === 'den')
                ? 'throw'
                : k === 'rubble' || k === 'vault'
                  ? 'punch'
                  : null
              : null,
          progress: 1 - (p.action - r.t) / 330,
          action: stun ? 'shock' : won ? 'salute' : r.ranking ? 'sad' : 'push',
          force: reduced ? 0 : stun || r.ranking ? 0.94 : acting ? 0.84 : 0,
        },
      });
      if (k === 'jets' && actor?.root && !p.chute && !stun) {
        if (!seat) seats.set(actor, seatPose(actor));
        seats.get(actor).apply();
      } else seats.delete(actor);
    }
    const alpha = min(1, max(0, (performance.now() - received) / 75));
    const objects = r.objects.map((o) => {
      const a = previousObjects.get(o.id);
      if (!a || distance(a, o) > 4 || (a.x === o.x && a.z === o.z)) return o;
      return { ...o, x: a.x + (o.x - a.x) * alpha, z: a.z + (o.z - a.z) * alpha };
    });
    art.draw({ ...r, objects }, me, own, t / 1000, active);
    renderer.getSize(size);
    camera.aspect = size.x / max(1, size.y);
    camera.updateProjectionMatrix();
    const { R } = r.meta,
      wide = camera.aspect > 1.15,
      follow = race || !wide || k === 'jets' || k === 'convoy';
    const v = poses.get(me.slot) || me,
      base = -(me.level || 0) * 4;
    const portrait = camera.aspect < 0.78;
    const target = new T.Vector3(
      follow ? v.x * (portrait ? 0.96 : race ? 0.78 : 0.65) : 0,
      base,
      race ? v.z - 4 : follow ? v.z * 0.66 : 0,
    );
    look.lerp(target, first || reduced ? 1 : 1 - Math.exp(-dt * 7));
    first = false;
    const reach = portrait
      ? 25
      : race
        ? 20
        : k === 'convoy'
          ? 22
          : k === 'jets'
            ? 25
            : k === 'rubble' && wide
              ? r.players.length > 4
                ? 32
                : 24
              : wide
                ? R * 3.12
                : 29;
    const tilt = k === 'convoy' ? 0.78 : k === 'den' ? 0.93 : race ? 1.02 : k === 'polarity' ? 1.27 : 1.04;
    shake *= Math.exp(-dt * 9);
    camera.position.set(
      look.x + (reduced ? 0 : shake * sin(t)),
      look.y + reach * sin(tilt),
      look.z + reach * cos(tilt),
    );
    camera.lookAt(look);
    renderer.render(art.scene, camera);
    return true;
  }
  function preview() {
    const demo = create(k, { slots: [0, 1], id: 'intro' }).snapshot();
    art.draw(demo, demo.players[0], demo.players[0], 0, []);
    return art.scene;
  }
  function dispose() {
    abort.abort();
    for (const seat of seats.values()) seat.restore();
    seats.clear();
    fit.clear();
    mix()?.stop(k);
    music?.dispose();
    for (const { pawn, parent, position, rotation, visible } of taken.values()) {
      pawn.removeFromParent();
      parent?.add(pawn);
      pawn.position.copy(position);
      pawn.rotation.copy(rotation);
      pawn.visible = visible;
    }
    art.dispose();
    host.replaceChildren();
    host.hidden = true;
    host.classList.remove('k19');
  }
  return { update, render, preview, dispose };
}
