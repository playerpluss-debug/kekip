'use strict';
const { randomUUID: uuid } = require('node:crypto');
const { ensureInventorySchema, grantInventoryItem } = require('./city-inventory');
const { ensureFishingSchema } = require('./city-fishing-book');
const { balance } = require('./city-professions');
const { crops } = require('./public/party-lab/city-farm');
const products = Object.assign(Object.create(null), require('./city-production-catalog').MATERIALS);
for (const c of Object.values(crops)) {
  const minutes = c.duration / 60000;
  products[c.seed] = {
    key: c.seed,
    name: c.name + ' tohumu',
    category: 'consumable',
    stackable: true,
    cost: 2 + Math.ceil(Math.sqrt(minutes) * c.limit),
  };
  products[c.key] = {
    key: c.key,
    name: c.name,
    category: 'material',
    stackable: true,
    bid: Math.max(1, Math.round(Math.sqrt(minutes) / c.yieldCount)),
  };
}
const schemas = new WeakMap();
async function migrate(db) {
  if (!schemas.has(db))
    schemas.set(
      db,
      (async () => {
        await ensureInventorySchema(db);
        await ensureFishingSchema(db);
        for (const f of (await import('./public/party-lab/avatar30-fish-catalog.mjs')).FISH_CATALOG)
          products[f.id] = { key: f.id, name: f.name, category: 'fish', stackable: false };
        for (const sql of [
          "CREATE TABLE IF NOT EXISTS city_orders(id uuid primary key,owner_id text not null,kind text not null,shop text,item text not null,grade int not null,qty int not null check(qty>=0),price int not null,fish jsonb,state text default 'open',posted timestamptz default now(),expires timestamptz default now()+interval '7 days')",
          "CREATE INDEX IF NOT EXISTS market_open ON city_orders(shop,kind,item,grade,price) WHERE state='open'",
          "CREATE INDEX IF NOT EXISTS market_owner ON city_orders(owner_id) WHERE state='open'",
          "CREATE INDEX IF NOT EXISTS market_deadline ON city_orders(expires) WHERE state='open'",
          'CREATE TABLE IF NOT EXISTS city_deals(id uuid primary key,actor text,peer text,action text,detail jsonb,created timestamptz default now())',
          'CREATE INDEX IF NOT EXISTS deals_actor ON city_deals(actor,created desc)',
          'CREATE INDEX IF NOT EXISTS deals_peer ON city_deals(peer,created desc)',
          "CREATE INDEX IF NOT EXISTS deals_prices ON city_deals((detail->>'item'),(detail->>'grade'),created DESC) WHERE action='fill'",
          'CREATE TABLE IF NOT EXISTS city_barters(id uuid primary key,a text,b text,data jsonb,expires timestamptz)',
          'CREATE TABLE IF NOT EXISTS city_trade_settings(player text primary key,muted boolean default false,seen timestamptz)',
        ])
          await db.query(sql);
      })().catch((e) => {
        schemas.delete(db);
        throw e;
      }),
    );
  return schemas.get(db);
}
class MarketError extends Error {}
function check(ok, msg = 'İşlem geçersiz veya teklif değişti. Listeyi yenile.') {
  if (!ok) throw new MarketError(msg);
}
function count(n, max = 999, min = 1) {
  check(Number.isSafeInteger(n) && n >= min && n <= max);
  return n;
}
function product(item, grade) {
  check(typeof item === 'string' && products[item]);
  count(grade, products[item].bid ? 3 : 0, 0);
  return products[item];
}
async function tx(db, work) {
  if (!db.connect) return db.transaction(work);
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const out = await work(c);
    await c.query('COMMIT');
    return out;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
function context(c) {
  const q = async (sql, ...args) => (await c.query(sql, args)).rows;
  async function lock(...ids) {
    const rows = await q(
      'SELECT id,username,blocked_at FROM kekip_football_accounts WHERE id=ANY($1::text[]) ORDER BY id FOR UPDATE',
      ids,
    );
    check(rows.length === ids.length);
    return rows;
  }
  async function money(user, n, id, label) {
    if (!n) return;
    if (n < 0) check((await balance(c, user)) >= -n, 'KC bakiyen yetersiz.');
    await q(
      "INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,'city_market',$2,$3,$4)",
      user,
      id,
      label,
      n,
    );
  }
  async function take(user, line) {
    const { item, grade, qty } = line,
      d = product(item, grade);
    let left = count(qty, d.stackable ? 999 : 1);
    if (!d.stackable) check(typeof line.fish?.id === 'string');
    const rows = await q(
      "SELECT id,quantity,metadata FROM kekip_city_inventory WHERE account_id=$1 AND item_key=$2 AND category=$3 AND coalesce(metadata->>'farmQuality','0')=$4 AND quantity>0 AND ($5::text IS NULL OR id=$5) ORDER BY acquired_at,id LIMIT $6 FOR UPDATE",
      user,
      item,
      d.category,
      String(grade),
      d.stackable ? null : line.fish?.id || '',
      left,
    );
    for (const row of rows) {
      const n = Math.min(row.quantity, left);
      if (!d.stackable) {
        const [fish] = await q(
          "SELECT id,weight_g,length_mm FROM kekip_city_fish_catches WHERE account_id=$1 AND 'fish:'||id=$2 AND species=$3 AND sold_at IS NULL FOR UPDATE",
          user,
          row.id,
          item,
        );
        check(fish);
        line.fish = { id: row.id, grams: fish.weight_g, mm: fish.length_mm };
      }
      await q('UPDATE kekip_city_inventory SET quantity=quantity-$2 WHERE id=$1', row.id, n);
      left -= n;
      if (!left) return;
    }
    check(false, 'Yeterli ürün yok.');
  }
  async function give(user, line) {
    const { item, grade, qty, fish } = line,
      d = product(item, grade);
    if (d.stackable)
      return grantInventoryItem(c, {
        id: 'market-' + uuid(),
        accountId: user,
        definition: d,
        quantity: qty,
        metadata: grade ? { name: d.name, farmQuality: grade } : { name: d.name },
        source: 'city_market',
      });
    const [row] = await q(
      'UPDATE kekip_city_inventory SET account_id=$1,quantity=1 WHERE id=$2 AND quantity=0 AND item_key=$3 RETURNING id',
      user,
      fish.id,
      item,
    );
    check(row);
    check(
      (
        await q(
          "UPDATE kekip_city_fish_catches SET angler=coalesce(angler,account_id),account_id=$1 WHERE 'fish:'||id=$2 AND sold_at IS NULL RETURNING id",
          user,
          fish.id,
        )
      ).length,
    );
  }
  async function log(id, actor, peer, action, detail) {
    await q(
      'INSERT INTO city_deals VALUES($1,$2,$3,$4,$5,now())',
      id,
      actor,
      peer,
      action,
      JSON.stringify(detail),
    );
  }
  async function refund(o, id, state) {
    if (o.kind === 'buy') await money(o.owner_id, o.price * o.qty, id, 'Alım emri iadesi');
    else await give(o.owner_id, o);
    await q('UPDATE city_orders SET state=$2 WHERE id=$1', o.id, state);
    await log(id, o.owner_id, null, state, o);
  }
  async function release(s, exchange) {
    for (const side of ['a', 'b']) {
      const target = exchange ? s[side === 'a' ? 'b' : 'a'] : s[side],
        offer = s.data[side];
      for (const line of offer.lines) await give(target, line);
      await money(target, offer.kc, 'trade-' + s.id, exchange ? 'Takas' : 'Takas iadesi');
    }
    await q('DELETE FROM city_barters WHERE id=$1', s.id);
  }
  return { q, lock, money, take, give, log, refund, release };
}
function create({ members, allowed }) {
  let active,
    last = 0;
  const present = (s) =>
    [s.a, s.b].every((u, i) =>
      members().some(
        (p) =>
          p.account === u &&
          p.id === s.data.sockets[i] &&
          p.regions.current === s.data.scene &&
          p.scope === 'public',
      ),
    );
  async function sweep(db = active) {
    if (!db || Date.now() - last < 4000) return;
    last = Date.now();
    await tx(db, async (c) => {
      const { q, lock, refund, release, log } = context(c);
      for (const o of await q(
        "SELECT * FROM city_orders WHERE state='open' AND expires<=now() ORDER BY expires LIMIT 30 FOR UPDATE SKIP LOCKED",
      )) {
        await lock(o.owner_id);
        await refund(o, uuid(), 'expired');
      }
      for (const s of await q(
        'SELECT *,expires<=now() AS overdue FROM city_barters FOR UPDATE SKIP LOCKED',
      )) {
        if (s.overdue || !present(s)) {
          await lock(s.a, s.b);
          await release(s, false);
          await log(uuid(), s.a, s.b, 'ended', s.data);
        }
      }
    });
  }
  async function handle(db, p, r) {
    await migrate(db);
    active = db;
    await sweep();
    check(!r.id || typeof r.id === 'string');
    check(!r.fish || typeof r.fish.id === 'string');
    const u = p.account,
      shop = p.visit?.owner || null,
      action = r.action,
      id = r.request;
    check(!p.visit?.cabin && p.scope === 'public' && (shop || p.regions.current === 'city'));
    const near = () => Math.hypot(p.x - (shop ? 18 : 14), p.y - (shop ? 22.3 : 19)) < 2.7;
    return tx(db, async (c) => {
      const { q, lock, money, take, give, log, refund, release } = context(c);
      if (shop) check(await allowed(c, p), 'Ada iznin değişti.');
      const visit = p.visit;
      const live = () =>
        check(
          p.visit === visit &&
            members().includes(p) &&
            (p.visit?.owner || null) === shop &&
            !p.visit?.cabin &&
            (shop || p.regions.current === 'city'),
        );
      live();
      if (action === 'view') {
        check(['sell', 'buy', 'mine', 'new', 'swap', 'npc', 'seed', 'history'].includes(r.tab));
        const [me] = await q(
          'SELECT username FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL',
          u,
        );
        check(me);
        const stock = await q(
          "SELECT item_key item,coalesce(metadata->>'farmQuality','0')::int grade,sum(quantity)::int qty,CASE WHEN category='fish' THEN jsonb_build_object('id',id,'grams',metadata->'weightG','mm',metadata->'lengthMm') END fish FROM kekip_city_inventory WHERE account_id=$1 AND quantity>0 AND item_key=ANY($2::text[]) GROUP BY 1,2,4",
          u,
          Object.keys(products),
        );
        const [swap] = await q(
          "SELECT s.id,a.username sender,b.username recipient,s.a=$1 first,data-'sockets' AS data,expires FROM city_barters s JOIN kekip_football_accounts a ON a.id=s.a JOIN kekip_football_accounts b ON b.id=s.b WHERE s.a=$1 OR s.b=$1",
          u,
        );
        const [setting] = await q('SELECT muted FROM city_trade_settings WHERE player=$1', u);
        const base = {
          swap,
          muted: !!setting?.muted,
          stock,
          shop: !!shop,
          own: !shop || shop === u,
          kc: await balance(c, u),
          name: me.username,
          products,
        };
        if (r.tab === 'history') {
          await q(
            'INSERT INTO city_trade_settings(player,seen) VALUES($1,now()) ON CONFLICT(player) DO UPDATE SET seen=excluded.seen',
            u,
          );
          base.history = await q(
            "SELECT action,detail-'sockets'-'owner_id'-'shop' detail, detail->>'shop' IS NOT NULL island,created,actor=$1 mine FROM city_deals WHERE (actor=$1 OR peer=$1) AND action NOT IN ('offer','invite','confirm','ready','edit','accept') ORDER BY created DESC LIMIT 21 OFFSET $2",
            u,
            count(r.page, 10000, 0) * 20,
          );
        } else if (['sell', 'buy', 'mine'].includes(r.tab)) {
          const keys = Object.values(products)
            .filter(
              (d) =>
                (!r.category || r.category === (d.bid ? 'crop' : d.cost ? 'seed' : d.category)) &&
                d.name.toLocaleLowerCase('tr').includes(
                  String(r.search || '')
                    .slice(0, 50)
                    .toLocaleLowerCase('tr'),
                ),
            )
            .map((d) => d.key);
          const sort = r.sort === 'low' ? 'price ASC,' : r.sort === 'high' ? 'price DESC,' : '';
          base.orders = await q(
            `SELECT o.id,a.username,owner_id=$1 mine,kind,item,grade,qty,price,fish,posted,expires FROM city_orders o JOIN kekip_football_accounts a ON a.id=owner_id WHERE state='open' AND expires>now() AND shop IS NOT DISTINCT FROM $2::text AND (($3='mine' AND owner_id=$1) OR kind=$3) AND item=ANY($4::text[]) AND ($5=-1 OR grade=$5) AND price BETWEEN $6 AND $7 ORDER BY ${sort} posted DESC,o.id LIMIT 21 OFFSET $8`,
            u,
            shop,
            r.tab,
            keys,
            count(r.grade, 3, -1),
            count(r.min, 100000, 0),
            count(r.max, 100000),
            count(r.page, 10000, 0) * 20,
          );
        }
        if (r.tab === 'new' && !r.item) {
          const first =
            r.type === 'buy' ? Object.values(products).find((x) => x.stackable)?.key : stock[0]?.item;
          r = { ...r, item: first, quality: r.type === 'buy' ? 0 : stock[0]?.grade };
        }
        if (r.item) {
          product(r.item, r.quality);
          const prices = await q(
            "SELECT price FROM (SELECT DISTINCT ON (least(actor,peer),greatest(actor,peer)) (detail->>'price')::int price,created FROM city_deals WHERE action='fill' AND created>now()-interval '30 days' AND detail->>'item'=$1 AND detail->>'grade'=$2 ORDER BY least(actor,peer),greatest(actor,peer),created DESC) pairs ORDER BY created DESC LIMIT 51",
            r.item,
            String(r.quality),
          );
          base.last = prices[0]?.price;
          if (prices.length >= 3)
            base.median = prices.map((x) => x.price).sort((a, b) => a - b)[Math.floor(prices.length / 2)];
        }
        return base;
      }
      check(typeof id === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id));
      check(!(await q('SELECT 1 FROM city_deals WHERE id=$1', id)).length, 'Bu işlem zaten kaydedildi.');
      if (action === 'mute') {
        await q(
          'INSERT INTO city_trade_settings(player,muted) VALUES($1,$2) ON CONFLICT(player) DO UPDATE SET muted=excluded.muted',
          u,
          r.value === true,
        );
        return {};
      }
      if (['invite', 'accept', 'offer', 'ready', 'confirm', 'end', 'edit'].includes(action)) {
        let s;
        if (action === 'invite') {
          check(near(), 'Takas başlatmak için tezgâha yaklaş.');
          const [other] = await q(
            'SELECT id FROM kekip_football_accounts WHERE username=$1',
            String(r.name).slice(0, 40),
          );
          const target = members().find(
            (x) => x.account === other?.id && x.scope === 'public' && x.regions.current === p.regions.current,
          );
          check(target && target.account !== u, 'Arkadaşın aynı bölgede olmalı.');
          s = {
            id: uuid(),
            a: u,
            b: target.account,
            data: {
              scene: p.regions.current,
              sockets: [p.id, target.id],
              rev: 0,
              accepted: false,
              a: { lines: [], kc: 0 },
              b: { lines: [], kc: 0 },
            },
          };
        } else
          [s] = await q(
            'SELECT * FROM city_barters WHERE id=$1 AND (a=$2 OR b=$2) AND expires>now() FOR UPDATE',
            r.id,
            u,
          );
        check(s && present(s) && s.data.rev === r.rev);
        const accounts = await lock(s.a, s.b),
          d = s.data,
          side = u === s.a ? 'a' : 'b',
          peer = side === 'a' ? s.b : s.a;
        live();
        check(d.sockets[side === 'a' ? 0 : 1] === p.id);
        if (action !== 'end') {
          check(accounts.every((a) => !a.blocked_at));
          if (shop)
            for (const member of members().filter((x) => x.account === peer)) {
              check(member.visit?.owner === shop && (await allowed(c, member)));
            }
          check(
            (
              await q(
                "SELECT 1 FROM kekip_friendships WHERE low_id=least($1::text,$2::text) AND high_id=greatest($1::text,$2::text) AND status='accepted' AND NOT EXISTS(SELECT 1 FROM kekip_island_visits WHERE status='blocked' AND ((owner=$1 AND guest=$2) OR (owner=$2 AND guest=$1)))",
                u,
                peer,
              )
            ).length,
            'Yalnızca izinli arkadaşlar takas yapabilir.',
          );
        }
        if (action === 'invite') {
          check(
            !(
              await q(
                "SELECT 1 FROM city_barters WHERE a IN ($1,$2) OR b IN ($1,$2) UNION ALL SELECT 1 FROM city_trade_settings WHERE player=$2 AND muted UNION ALL SELECT 1 FROM city_deals WHERE actor=$1 AND action='invite' AND created>now()-interval '20 seconds'",
                u,
                peer,
              )
            ).length,
            'Şu anda davet gönderilemiyor.',
          );
          await q(
            "INSERT INTO city_barters VALUES($1,$2,$3,$4,now()+interval '60 seconds')",
            s.id,
            u,
            peer,
            JSON.stringify(d),
          );
        } else if (action === 'end') await release(s, false);
        else {
          if (action === 'accept') {
            check(side === 'b' && !d.accepted);
            d.accepted = true;
          } else {
            check(d.accepted);
            const frozen = d.a.ready && d.b.ready;
            if (action === 'offer' || action === 'edit') {
              check(!frozen || action === 'edit');
              for (const part of [d.a, d.b]) part.ready = part.confirm = false;
              if (action === 'offer') {
                check(Array.isArray(r.lines) && r.lines.length <= 6);
                for (const line of d[side].lines) await give(u, line);
                const kc = count(r.kc, 1000000, 0);
                await money(u, d[side].kc - kc, id, 'Takas emaneti');
                const lines = [];
                for (const x of r.lines) {
                  const line = { item: x.item, qty: x.qty, grade: x.grade };
                  if (!product(x.item, x.grade).stackable) line.fish = { id: x.fish?.id };
                  await take(u, line);
                  lines.push(line);
                }
                d[side] = { lines, kc };
              }
            } else if (action === 'ready') {
              check(!frozen && (d.a.kc || d.b.kc || d.a.lines.length || d.b.lines.length));
              d[side].ready = true;
            } else {
              check(action === 'confirm' && frozen);
              d[side].confirm = true;
            }
          }
          d.rev++;
          if (d.a.confirm && d.b.confirm) {
            await release(s, true);
            await log(id, s.a, s.b, 'swap', { ...d, trade: s.id });
            check(present(s));
            return { notify: peer };
          }
          await q(
            "UPDATE city_barters SET data=$2,expires=now()+interval '3 minutes' WHERE id=$1",
            s.id,
            JSON.stringify(d),
          );
        }
        await log(id, u, peer, action, { ...d, trade: s.id });
        check(present(s));
        return { notify: peer };
      }
      check(near(), 'Tezgâha yaklaş.');
      if (['cancel', 'reprice', 'fill'].includes(action)) {
        const [o] = await q(
          "SELECT * FROM city_orders WHERE id=$1 AND shop IS NOT DISTINCT FROM $2::text AND state='open' AND expires>now() FOR UPDATE",
          r.id,
          shop,
        );
        check(o && o.price === r.expected);
        const owner = o.owner_id;
        if (action !== 'fill') {
          check(owner === u);
          await lock(u);
          if (action === 'cancel') await refund(o, id, 'cancel');
          else {
            check(o.kind === 'sell');
            count(r.price, 100000);
            await q('UPDATE city_orders SET price=$2 WHERE id=$1', o.id, r.price);
            await log(id, u, null, action, { ...o, newPrice: r.price });
          }
        } else {
          check(u !== owner && count(r.qty) <= o.qty);
          check((await lock(u, owner)).every((a) => !a.blocked_at));
          const sale = o.kind === 'sell',
            buyer = sale ? u : owner,
            seller = sale ? owner : u,
            total = o.price * r.qty;
          const line = { ...o, qty: r.qty };
          if (sale) await money(buyer, -total, id, 'Pazar alış');
          else await take(seller, line);
          await give(buyer, line);
          await money(seller, total, id, 'Pazar satış');
          await q(
            "UPDATE city_orders SET qty=qty-$2,state=CASE WHEN qty=$2 THEN 'filled' ELSE 'open' END WHERE id=$1",
            o.id,
            r.qty,
          );
          await log(id, buyer, seller, 'fill', line);
          live();
          check(near());
          return { notify: owner };
        }
      } else {
        const { item, grade, qty, price } = r,
          d = product(item, grade),
          line = { item, grade, qty, price };
        count(qty, d.stackable ? 999 : 1);
        check(!(await lock(u))[0].blocked_at);
        if (action === 'seed' || action === 'npc') {
          const seed = action === 'seed';
          line.price = seed ? d.cost : d.bid * (1 + grade);
          check(line.price && line.price === price);
          if (seed) await give(u, line);
          else {
            const [daily] = await q(
              "SELECT coalesce(sum((detail->>'qty')::int*(detail->>'price')::int),0) earned FROM city_deals WHERE actor=$1 AND action='npc' AND created>now()-interval '24 hours'",
              u,
            );
            check(Number(daily.earned) + price * qty <= 250, 'Son 24 saatte manav sınırı 250 KC.');
            await take(u, line);
          }
          await money(u, (seed ? -1 : 1) * price * qty, id, seed ? 'Tohum' : 'Manav');
        } else {
          check((!shop || shop === u) && (action === 'sell' || (!shop && action === 'buy' && d.stackable)));
          count(price, 100000);
          check(
            (await q("SELECT id FROM city_orders WHERE owner_id=$1 AND state='open' LIMIT 40", u)).length <
              40,
            'En fazla 40 açık ilan.',
          );
          if (action === 'buy') await money(u, -price * qty, id, 'Alım emaneti');
          else {
            if (!d.stackable) line.fish = { id: r.fish?.id };
            await take(u, line);
          }
          await q(
            'INSERT INTO city_orders(id,owner_id,kind,shop,item,grade,qty,price,fish) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
            id,
            u,
            action,
            shop,
            item,
            grade,
            qty,
            price,
            line.fish ? JSON.stringify(line.fish) : null,
          );
        }
        await log(id, u, null, action, line);
      }
      live();
      check(near());
      return {};
    });
  }
  async function summary(db, user) {
    await migrate(db);
    active = db;
    const { rows } = await db.query(
      "SELECT count(*)::int n FROM city_deals WHERE action='fill' AND (peer=$1 OR actor=$1) AND created>coalesce((SELECT seen FROM city_trade_settings WHERE player=$1),'-infinity'::timestamptz)",
      [user],
    );
    return rows[0].n;
  }
  async function display(db, owner) {
    await migrate(db);
    return (
      await db.query(
        "SELECT item FROM city_orders WHERE shop=$1 AND state='open' AND expires>now() ORDER BY posted DESC LIMIT 3",
        [owner],
      )
    ).rows.map((row) => row.item);
  }
  // Background cleanup remains available while player-facing commerce is disabled.
  async function cleanup(db) { if (!db) return; await migrate(db); await sweep(db); }
  return { handle, sweep, summary, display, cleanup };
}
module.exports = { create, MarketError };
