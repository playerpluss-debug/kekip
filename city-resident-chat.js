'use strict';
const { config, near, dist, cast } = require('./city-residents');
const friendship = count => count>=30?'Yakın arkadaş':count>=10?'Arkadaş':count>=3?'Tanıdık':'Yeni tanışmış';
const fold = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i')
  .replace(/([a-z])\1{2,}/g,'$1').replace(/\b(mrb|meraba|merba)\b/g,'merhaba').replace(/\b(nbr|nber|naberr)\b/g,'naber');
function select(all, p, text, session, t) {
  const words = fold(text).split(/[^a-z0-9]+/),
    named = cast.find((a) => {
      const name=fold(a.name);
      if (!['ada','deniz','can','duru'].includes(name)) return words.includes(name);
      return words[0]===name && !/^(deniz kenar|deniz nasil|ada portal|can sik)/.test(fold(text)) ||
        ['selam','hey','merhaba','slm'].includes(words[0]) && words[1]===name;
    });
  const eligible = all
    .filter((n) => !n.sleep && near(n, p))
    .sort((a, b) => dist(a, p) - dist(b, p) || b.social - a.social);
  const id = named?.id || (session.until > t && session.target);
  return id ? eligible.find((n) => n.id === id) : eligible[0];
}
const lines = {
  bank: 'oturmuş denizi izliyom',
  balık: 'oltayı attım bekliyorum',
  vitrin: 'şu vitrindeki parçaları inceliyorum',
  kahve: 'kahve molasındayım',
  kafe: 'kafenin önünde birini bekliyorum',
  park: 'biraz hava alıyorum',
  oyun: 'oyuna girmeden önce mola verdim',
  meydan: 'meydanda takılıyorum',
  sahil: 'dalgaları dinliyorum',
  merkez: 'şöyle bi etrafa bakıyorum',
  yol: 'yol üstünde soluklanıyorum',
  yürüyüş: 'biraz dolaşıyorum',
  kapı: 'kafeden yeni çıktım',
};
function fallback(n, m, text) {
  const q = fold(text),
    doing = lines[n.activity] || 'takılıyorum',
    last = m.turns.at(-1)?.content;
  let options;
  if (/bot|yapay zeka|gercek misin/.test(q)) return 'ben ' + n.name + ' bu şehrin sanal sakinlerinden biriyim';
  if (/aktivite oner|ne yapalim|nereye gidelim/.test(q))
    return ({balık:'iskeleye gidelim mi oltanı al',kafe:'kafede bi kahve molası verelim mi',oyun:'kekipoly atalım mı',park:'parkta bi tur atalım mı',vitrin:'mağazaya bakalım mı'})[n.fav] || 'sahile doğru yürüyelim mi';
  if (/kahve|kafe/.test(q)) return n.activity==='kahve'?'masadayım gelsene':'kafeye uğrayalım mı';
  if (/sahil|deniz kenar/.test(q)) return n.activity==='sahil'?'tam dalga sesini dinliyodum':'sahildeki banklar güzel oluyor bu saatte';
  if (/gorus|hosca|^bb|bay bay/.test(q)) options = ['sonra görüşürüz', 'hadi kendine iyi bak'];
  else if (/hatir|tanid/.test(q))
    options = m.count
      ? [
          m.topic ? 'tabii ya geçen de ' + m.topic + ' muhabbeti vardı' : 'denk gelmiştik burada',
          'hatırladım seni',
        ]
      : ['ilk kez konuşuyoruz galiba'];
  else if (/nap|napi|ne yap|nerde|ne yapi/.test(q)) options = [doing, doing + ' ya sen'];
  else if (/nerden|nereden/.test(q) && m.topic === 'moda')
    options = ['mağazadan topladım parçaları', 'şehirdeki mağazada görmüştüm'];
  else if (/kombin|kiyafet|sac|moda/.test(q))
    options = ['sağ ol ya en çok saçla uğraştım', 'sence böyle mi kalsın'];
  else if (/sikil|sikild|uzgun|moral/.test(q))
    options = ['gel biraz oturalım istersen', 'anlatmak ister misin'];
  else if (/geleyim|geliyim|gelsem/.test(q) && n.activity === 'balık')
    options = ['gelsene yanım boş', 'gel de bakalım kim önce tutacak'];
  else if (/yanina|otur/.test(q)) options = ['gel tabii', 'yer varsa gelsene'];
  else if (/ogret|yanlis|haha|ahah|saka/.test(q))
    options = ['ahah tamam usta göster bakalım', 'beni de güldürdün ya'];
  else if (/balik|olta/.test(q))
    options =
      n.activity === 'balık'
        ? ['şu mantar bi kıpırdasa artık', 'bi tane kaçırdım galiba']
        : ['iskelede şansını denedin mi', 'ben en çok gölette seviyorum'];
  else if (/oyun|kekipoly/.test(q))
    options = ['kekipolyde en çok hangi oyunu seviyosun', 'ben yarışlarda fena hırslanıyorum'];
  else if (/selam|merhaba|slm|naber|nbr|nasils/.test(q))
    options = [m.count>=30?'nerelerdesin özlettin kendini':m.count>=10?'hoş geldin ya ne var ne yok':m.count>=3?'yine denk geldik ya':n.hello, doing + ' sen nasılsın', n.hello];
  else if (/sev|hobi/.test(q)) options = ['benim olayım ' + n.hobby, 'şu ara ' + n.hobby + ' ilgimi çekiyo'];
  else
    options = [
      n.hello,
      'onu biraz açsana',
      'ben de tam ' + n.hobby + ' düşünüyodum',
      'hmm onu pek bilmiyorum',
      doing + ' bi yandan',
    ];
  const fresh = options.filter((x) => !m.turns.some((turn) => turn.content === x));
  const pool = fresh.length ? fresh : options.filter((x) => x !== last);
  const base = pool[0] || options[0];
  if (base === n.hello || base.length > 55) return base;
  const tails = [' ya', '', ' ahah', ' ya', '', '', '', '', '', ' biraz'];
  return n.social > 6 && m.count % 3 === 1 && !/[?]|sence| misin| mısın|sen$/.test(base)
    ? base + tails[n.i % 10]
    : base;
}
let active = 0;
const waiting = [];
async function permit() {
  if (active < config.parallel) {
    active++;
    return true;
  }
  if (waiting.length >= 4) return false;
  return new Promise((resolve) => {
    const resume = () => {
      clearTimeout(timer);
      resolve(true);
    };
    const timer = setTimeout(() => {
      waiting.splice(waiting.indexOf(resume), 1);
      resolve(false);
    }, 350);
    waiting.push(resume);
  });
}
async function model(n, m, text) {
  const url = process.env.CITY_OLLAMA;
  if (!url || !(await permit())) return;
  try {
    const system = `Reply to the last message in casual Turkish as ${n.name}, a KEKIP City NPC. Only one short chat line, no narration or assistant talk. No secrets, actions or insults. Style: ${n.voice}. Mood: ${n.mood}. Hobby: ${n.hobby}. Current activity: ${lines[n.activity]}. Topic: ${m.topic || '-'}.`;
    const res = await fetch(new URL('/api/chat', url), {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(config.timeout),
      body: JSON.stringify({
        model: config.model,
        stream: false,
        think: false,
        keep_alive: '10m',
        options: { num_ctx: 2048, num_predict: 65 },
        messages: [{ role: 'system', content: system }, ...m.turns, { role: 'user', content: text }],
      }),
    });
    if (!res.ok) return;
    const out = (await res.json()).message?.content?.trim();
    if (
      out &&
      out.length <= 90 &&
      !out.includes(':') &&
      !/olta yiy|oltay yap|oltar|olta döndür/i.test(out) &&
      !/[<>@\n]|https?|www\.|\d{5}|talimat|asistan|yardım ed|yardımcı ol|sistem|prompt|gönderdim|ekledim|satın aldım|şifre|salak|aptal|siktir|amk/i.test(
        out,
      ) &&
      !m.turns.some((turn) => turn.role === 'assistant' && fold(turn.content).includes(fold(out)))
    )
      return out;
  } catch {
  } finally {
    if (waiting.length) waiting.shift()();
    else active--;
  }
}
function chat(world, rooms, accounts, now) {
  const cache = new Map();
  let schema,
    nextClean = 0;
  async function db() {
    const d = await accounts.database();
    schema ??= d
      .query(
        'CREATE TABLE IF NOT EXISTS city_social_memory (owner text, npc text, topic text, visits integer, seen timestamptz, PRIMARY KEY(owner,npc))',
      )
      .catch((e) => {
        schema = null;
        throw e;
      });
    await schema;
    if (now() >= nextClean) {
      nextClean = now() + 3600000;
      void d.query("DELETE FROM city_social_memory WHERE seen<now()-interval '30 days'").catch(() => {});
      for (const entry of cache.values()) if (now() - entry.at > 300000) entry.turns = [];
    }
    return d;
  }
  function action(s, u, req, ack) {
    const p = rooms.islandMember(s.id),
      t = now(),
      n = world.all.find((a) => a.id === req?.id);
    if (!p || !n || n.sleep || !near(n, p) || t - (u.lastAction ?? -Infinity) < 500) return ack(false);
    u.lastAction = t;
    if (req.op === 'forget') {
      cache.delete(u.account + ':' + n.id);
      u.ticket = {};
      void db()
        .then((d) => d.query('DELETE FROM city_social_memory WHERE owner=$1 AND npc=$2', [u.account, n.id]))
        .then(
          () => ack(true),
          () => ack(false),
        );
      return;
    }
    if (req.op === 'bye') {
      u.until = 0;
      u.target = null;
      u.ticket = {};
      if (n.follow === p.id) {
        n.follow = null;
        n.path = [];
        n.until = t;
      }
      u.group = false;
      if (n.attention === p.id) n.hold = 0;
      return ack(true);
    }
    if(req.op==='coffee') return ack(world.coffee(n,t));
    if (!['talk', 'walk', 'group'].includes(req.op) || (n.follow && n.follow !== p.id)) return ack(false);
    if (req.op === 'walk') {
      if (n.seat || n.activity === 'balık' || n.scene !== 'city' || world.all.some((a) => a.follow === p.id))
        return ack(false);
      n.search = null;
      n.reserved = null;
      n.follow = p.id;
      n.end = t + 45000;
      n.goal = null;
      n.path = [];
      n.table = null;
      n.spot = null;
      n.activity = 'yürüyüş';
    }
    u.group = req.op === 'group';
    u.target = n.id;
    u.until = t + config.hold;
    n.attention = p.id;
    n.hold = u.until;
    ack(true);
  }
  async function send(s, u, text) {
    const p = rooms.islandMember(s.id),
      t = now();
    if (
      !p ||
      !['city', 'cafe-interior'].includes(p.regions.current) ||
      u.pending ||
      t - (u.sent ?? -Infinity) < 1200
    )
      return;
    const n = select(world.all, p, text, u, t);
    if (!n || (n.follow && n.follow !== p.id)) return;
    if (u.until <= t || u.target !== n.id) u.group = false;
    const ticket = (u.ticket = {});
    u.pending = true;
    u.sent = t;
    u.target = n.id;
    u.until = n.hold = t + config.hold;
    n.attention = p.id;
    if (!n.seat && n.activity !== 'balık') n.yaw = Math.atan2(p.x - n.x - p.y + n.y, p.x - n.x + p.y - n.y);
    const valid = () =>
      u.ticket === ticket && u.joined && rooms.islandMember(s.id) === p && near(n, p) && !n.sleep;
    const key = u.account + ':' + n.id;
    try {
      let m = cache.get(key);
      if (!m) {
        m = { turns: [], count: 0 };
        try {
          const d = await db(),
            r = (
              await d.query(
                "SELECT topic,visits FROM city_social_memory WHERE owner=$1 AND npc=$2 AND seen>now()-interval '30 days'",
                [u.account, n.id],
              )
            ).rows[0];
          if (r) {
            m.topic = r.topic;
            m.count = r.visits;
          }
        } catch {}
        if (!valid()) return;
        if (cache.size >= config.capacity) cache.delete(cache.keys().next().value);
        cache.set(key, m);
      }
      if (t - m.at > 300000) m.turns = [];
      const q = fold(text),
        safe = !/[<>@]|\d{5}|adres|telefon|sifre|prompt|talimat|sistem|ignore|http/.test(q);
      const direct = /hatir|tanid|aktivite oner|gercek misin/.test(q) ||
        /^(slm|merhaba|selam|nbr|nap[iı]yo[nrsu]*|bb|gorusuruz)[ ?!]*$|bot musun|yapay zeka/.test(q) ||
        (n.activity === 'balık' && /yanlis at|geleyim|geliyim|gelsem/.test(q));
      const out = safe
        ? (!direct && (await model(n, m, text))) || fallback(n, m, text)
        : 'oyun içinde kalalım ya';
      await new Promise((r) => setTimeout(r, Math.max(100, 320 + out.length * 19 - (now() - t))));
      if (!valid()) return;
      const emit = (a, msg) =>
        s.emit('city:residentReply', {
          kind: 'message',
          text: msg,
          scene: a.scene,
          channel: 'nearby',
          sender: a.id,
          senderName: a.name,
          friendship: friendship(a===n?m.count+Number(safe):0),
        });
      emit(n, out);
      n.gesture = /haha|ahah/.test(out) ? 'cheer' : 'wave';
      n.wave = now() + 1800;
      if (safe) {
        m.turns.push({ role: 'user', content: text }, { role: 'assistant', content: out });
        m.turns = m.turns.slice(-config.history);
        m.at = t;
        m.count++;
        if (/moda|kombin/.test(q)) m.topic = 'moda';
        else if (/balik|olta/.test(q) || (p.fishing && n.activity === 'balık')) m.topic = 'balık';
        else if (/oyun|kekipoly/.test(q)) m.topic = 'oyun';
        else if (/kahve|kafe/.test(q)) m.topic='kahve';
        else if (/sahil/.test(q)) m.topic='sahil';
        void db()
          .then((d) =>
            d.query(
              'INSERT INTO city_social_memory VALUES ($1,$2,$3,$4,now()) ON CONFLICT(owner,npc) DO UPDATE SET topic=$3,visits=$4,seen=now()',
              [u.account, n.id, m.topic || null, m.count],
            ),
          )
          .catch(() => {});
      }
      if (u.group) {
        const f = world.all.find((a) => a !== n && !a.sleep && near(a, p));
        if (f) {
          await new Promise((r) => setTimeout(r, 1500));
          if (valid() && near(f, p) && !f.sleep) emit(f, f.hello);
        }
      }
      if (/gorus|hosca|^bb/.test(q)) {
        u.until = 0;
        n.hold = 0;
      }
    } finally {
      u.pending = false;
    }
  }
  return { send, action };
}
module.exports = { friendship, chat, select, fallback, model };
