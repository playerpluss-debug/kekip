'use strict';
const Farm = require('./city-farm');
const Land = require('./public/party-lab/city-island-land');
class TravelError extends Error {}
function check(ok, message = 'Bu adaya giriş iznin yok.') {
  if (!ok) throw new TravelError(message);
}
function clean(value) {
  const name = typeof value === 'string' ? value.normalize('NFC').trim().replace(/ +/g, ' ') : '';
  check(
    /^[A-Za-zÇĞİÖŞÜçğıöşü0-9][A-Za-zÇĞİÖŞÜçğıöşü0-9 '’-]{1,22}[A-Za-zÇĞİÖŞÜçğıöşü0-9]$/u.test(name) &&
      /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(name),
    '3–24 karakter kullan. Harf, rakam, boşluk, kesme ve tire geçerli.',
  );
  return name;
}
async function migrate(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS kekip_islands (
 owner text PRIMARY KEY REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(), name text,
 mode text NOT NULL DEFAULT 'private' CHECK(mode IN ('private','invite','friends','public')),
 offline boolean NOT NULL DEFAULT false, version integer NOT NULL DEFAULT 1,
 land jsonb NOT NULL DEFAULT '{"layout":"tide-v1","cells":{},"objects":[],"expansions":[]}',
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
  await db.query(`CREATE TABLE IF NOT EXISTS kekip_island_visits(
 owner text REFERENCES kekip_islands(owner) ON DELETE CASCADE,
 guest text REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 status text NOT NULL CHECK(status IN ('pending','accepted','blocked')),
 issued timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(owner,guest),CHECK(owner<>guest))`);
  await Farm.migrateHelpers(db);
  await db.query('CREATE INDEX IF NOT EXISTS island_guest_idx ON kekip_island_visits(guest,owner)');
}
const relation = ` FROM kekip_islands i JOIN kekip_football_accounts a ON a.id=i.owner
 LEFT JOIN kekip_island_visits v ON v.owner=i.owner AND v.guest=$1
 LEFT JOIN kekip_friendships f ON f.low_id=least(i.owner,$1) AND f.high_id=greatest(i.owner,$1) AND f.status='accepted' `;
const fields = `SELECT i.id,i.owner,i.name,i.mode,i.offline,a.username,v.status,f.status IS NOT NULL AS friend `;
function permits(row, user, online, action = 'visit') {
  if (!row) return false;
  if (row.owner === user) return true;
  if (
    action !== 'visit' ||
    !row.name ||
    row.mode === 'private' ||
    row.status === 'blocked' ||
    (!row.offline && !online)
  )
    return false;
  return row.mode === 'public' || (row.friend && (row.mode === 'friends' || row.status === 'accepted'));
}
function create({ database, rooms, cityAccessEnabled = true, capacity = Number(process.env.CITY_ISLAND_CAPACITY) || 8 }) {
  const cap = Math.max(1, Math.min(24, Math.floor(capacity)));
  let ready,
    cleanupInFlight,
    queue = Promise.resolve();
  function serial(task) {
    const p = queue.then(task);
    queue = p.catch(() => {});
    return p;
  }
  const all = () => rooms.islandMembers();
  const online = (owner) => all().some((p) => p.account === owner);
  function enforce(owner, guest) {
    for (const p of all())
      if (p.visit?.owner === owner && p.account !== owner && (!guest || guest === p.account))
        rooms.travel(p.id, null);
  }
  function departed(owner) {
    for (const p of all())
      if (p.visit?.owner === owner && !p.visit.offline && p.account !== owner && !online(owner))
        rooms.travel(p.id, null);
  }
  async function connection() {
    const db = await database();
    await (ready ??= migrate(db).catch((e) => {
      ready = null;
      throw e;
    }));
    return db;
  }
  async function access(db, user, id) {
    check(typeof id === 'string' && id.length === 36 && Land.isScene('island:' + id));
    return (await db.query(fields + relation + ' WHERE i.id=$2', [user, id])).rows[0];
  }
  const Commerce = require('./city-commerce');
  const market = Commerce.create({members: all, allowed: async (db,p) =>
    permits(await access(db,p.account,p.visit.id),p.account,online(p.visit.owner))});
  function updateStall(db,owner){
    market.display(db,owner).then(items=>{
      for(const member of all()) if(member.visit?.owner===owner) member.marketNotice?.({items});
    }).catch(()=>{});
  }
  async function handle(id, r, restore = null) {
    const p = rooms.islandMember(id);
    check(p && p.scope === 'public', 'Herkese açık şehir oturumuna katıl.');
    const user = p.account,
      op = r?.op;
    // Feature disabled in production: deny every operation before any data access,
    // including forged home requests, reconnect restoration, listings and invites.
    if (!cityAccessEnabled) check(false, 'Bu işlem kullanılamıyor.');
    if (['enter', 'exit', 'back'].includes(op)) {
      check(p.visit && Land.target(p, !!p.visit.cabin)?.id === op, 'Kapıya biraz daha yaklaş.');
      p.farmTool = '';
      if (op === 'back') check(rooms.travel(id, null));
      else
        check(
          rooms.travel(id, { ...p.visit, cabin: op === 'enter' }, op === 'enter' ? Land.exit : Land.entry),
        );
      return {};
    }
    const db = await connection();
    const query = async (sql, ...params) => (await db.query(sql, params)).rows;
    if (op === 'market') {
      const result = await market.handle(db,p,r);
      if (r.action !== 'view') {
        const recipients = new Set([user, result.notify]);
        for(const member of all()) if(recipients.has(member.account))
          member.marketNotice?.(member.account === user ? 'refresh' : r.action);
        if(p.visit && ['sell','cancel','fill'].includes(r.action)) updateStall(db,p.visit.owner);
        delete result.notify;
      }
      return result;
    }
    if (op === 'farm') {
      const visit = p.visit,
        scene = p.regions.current;
      const validate = () =>
        check(
          visit && !visit.cabin && p.visit === visit && rooms.islandMember(id) === p && r.scene === scene,
          'Ada oturumu değişti.',
        );
      validate();
      if (visit.owner !== user) check(permits(await access(db, user, visit.id), user, online(visit.owner)));
      const peers = () => all().filter((q) => q.regions.current === scene);
      const result = await Farm.operate(db, p, r, check, validate, () =>
        Object.fromEntries(peers().map((q) => [q.id, q.farmTool || ''])),
      );
      p.farmRanks = result.job.tools;
      if (r.kind === 'read') result.ranks = Object.fromEntries(peers().map((q) => [q.id, q.farmRanks || {}]));
      if (result.upgraded) {
        result.tool = p.farmTool || '';
      }
      if (result.tool !== undefined) {
        p.farmTool = result.tool;
        if (r.kind !== 'equip' && !result.upgraded) p.nextFarm = Date.now() + 540;
        const event = {
          scene,
          actor: id,
          kind: result.upgraded ? 'equip' : r.kind,
          ranks: p.farmRanks,
          extra: result.extra,
          tool: result.tool,
          delta: result.delta,
          version: result.version,
          now: result.now,
          reward: result.reward,
        };
        if (result.delta) {
          event.x = r.x;
          event.y = r.y;
        }
        for (const q of peers()) if (q !== p) q.sendFarm?.(event);
        if (result.reward)
          for (const q of all())
            if (q.account === visit.owner && q !== p) q.sendFarm?.({ kind: 'inventory' });
      }
      return result;
    }
    if (op === 'farmRights') {
      const guest = await Farm.setRights(db, user, r, check);
      for (const q of all())
        if (q.account === guest && q.visit?.owner === user)
          q.sendFarm?.({ kind: 'rights', scene: q.regions.current });
      return {};
    }
    if (op === 'farmFriends') return { friends: await Farm.list(db, user) };
    // Provision lazily for both old and new accounts, never touch leases or balances.
    await query('INSERT INTO kekip_islands(owner) VALUES($1) ON CONFLICT(owner) DO NOTHING', user);
    const [mine] = await query('SELECT id,name,mode,offline FROM kekip_islands WHERE owner=$1', user);
    check(rooms.islandMember(id) === p);
    if (op === 'go') {
      check(r.id === undefined || typeof r.id === 'string');
      const own = !r.id || r.id === mine.id;
      const row = own ? { ...mine, owner: user } : await access(db, user, r.id);
      check(row?.name && permits(row, user, online(row.owner)));
      const home =
        own &&
        r.home === true &&
        (
          await query(
            'SELECT 1 FROM kekip_city_house_leases WHERE tenant_id=$1 AND ends_at>clock_timestamp() LIMIT 1',
            user,
          )
        ).length > 0;
      check(
        rooms.islandMember(id) === p &&
          !p.visit &&
          p.regions.current === 'city' &&
          !p.fishing &&
          !p.seat &&
          (home || restore || Land.near(p, Land.hub)),
        'Ada Yolculuk Merkezi’ne yaklaş.',
      );
      const group = all().filter((q) => q.visit?.id === row.id);
      check(group.length < cap, 'Ada dolu.');
      const cabin = !!restore?.visit?.cabin;
      const spawn =
        restore && (cabin ? Land.insideFree : Land.free)(restore.x, restore.y)
          ? { x: restore.x, y: restore.y }
          : Array.from({ length: cap }, (_, i) => ({
              x: 21 + (i % 4) * 0.76,
              y: 24 + Math.floor(i / 4) * 0.76,
            })).find(
              (s) => Land.free(s.x, s.y) && group.every((q) => Math.hypot(s.x - q.x, s.y - q.y) > 0.6),
            ) || Land.arrival;
      p.farmTool = '';
      check(
        rooms.travel(
          id,
          { id: row.id, owner: row.owner, offline: row.offline, cabin },
          cabin && !Land.insideFree(spawn.x, spawn.y) ? Land.exit : spawn,
        ),
      );
      if(p.marketNotice) updateStall(db,row.owner);
      return {};
    }
    if (op === 'save') {
      check(['private', 'invite', 'friends', 'public'].includes(r.mode) && typeof r.offline === 'boolean');
      await query(
        'UPDATE kekip_islands SET name=$2,mode=$3,offline=$4,updated_at=now() WHERE owner=$1',
        user,
        clean(r.name),
        r.mode,
        r.offline,
      );
      if (mine.mode !== r.mode) {
        for (const q of all())
          if (q.visit?.owner === user && q.account !== user) {
            const row = await access(db, q.account, mine.id);
            if (!permits(row, q.account, online(user))) rooms.travel(q.id, null);
          }
      }
      for (const q of all()) if (q.visit?.owner === user) q.visit.offline = r.offline;
      if (!r.offline) departed(user);
      return {};
    }
    if (op === 'cancel') {
      check(typeof r.username === 'string' && r.username.length <= 64);
      await query(
        "DELETE FROM kekip_island_visits WHERE owner=$1 AND guest=(SELECT id FROM kekip_football_accounts WHERE username=$2) AND status='pending'",
        user,
        r.username,
      );
      return {};
    }
    if (op === 'accept' || op === 'decline') {
      const row = await access(db, user, r.id);
      check(row?.status === 'pending' && row.friend && row.mode !== 'private', 'Davet artık geçerli değil.');
      await query(
        op === 'accept'
          ? "UPDATE kekip_island_visits SET status='accepted' WHERE owner=$1 AND guest=$2 AND status='pending'"
          : 'DELETE FROM kekip_island_visits WHERE owner=$1 AND guest=$2',
        row.owner,
        user,
      );
      return {};
    }
    if (['invite', 'kick', 'revoke', 'allow'].includes(op)) {
      check(typeof r.username === 'string' && r.username.length <= 64);
      const [a] = await query('SELECT id FROM kekip_football_accounts WHERE username=$1', r.username);
      check(a && a.id !== user);
      if (op === 'allow')
        await query(
          "DELETE FROM kekip_island_visits WHERE owner=$1 AND guest=$2 AND status='blocked'",
          user,
          a.id,
        );
      else {
        if (op === 'invite') {
          check(mine.name && mine.mode !== 'private', 'Önce adanı davetlilere aç.');
          check(
            (
              await query(
                "SELECT 1 FROM kekip_friendships WHERE low_id=least($1::text,$2::text) AND high_id=greatest($1::text,$2::text) AND status='accepted'",
                user,
                a.id,
              )
            ).length,
          );
        }
        await query(
          `INSERT INTO kekip_island_visits(owner,guest,status) VALUES($1,$2,$3)
    ON CONFLICT(owner,guest) DO UPDATE SET status=excluded.status,issued=now()`,
          user,
          a.id,
          op === 'invite' ? 'pending' : 'blocked',
        );
        enforce(user, a.id);
        if (op !== 'invite')
          await query('DELETE FROM kekip_city_farm_helpers WHERE owner=$1 AND guest=$2', user, a.id);
      }
      return {};
    }
    check(op === 'list');
    const page = Number.isSafeInteger(r.page) ? Math.max(0, Math.min(r.page, 100000)) : 0;
    const rows = await query(
      fields +
        relation +
        `WHERE i.owner<>$1 AND i.name IS NOT NULL AND i.mode<>'private'
  AND v.status IS DISTINCT FROM 'blocked' AND (i.mode='public' OR (f.status IS NOT NULL AND (i.mode='friends' OR v.status IS NOT NULL)))
  ORDER BY (v.status='pending') DESC NULLS LAST, f.status NULLS LAST,i.id LIMIT 13 OFFSET $2`,
      user,
      page * 12,
    );
    const contacts = await query(
      `SELECT a.username,v.status,f.status IS NOT NULL AS friend FROM kekip_football_accounts a
  LEFT JOIN kekip_friendships f ON f.low_id=least(a.id,$1) AND f.high_id=greatest(a.id,$1) AND f.status='accepted'
  LEFT JOIN kekip_island_visits v ON v.owner=$1 AND v.guest=a.id WHERE a.id<>$1 AND (f.status IS NOT NULL OR v.status IS NOT NULL) ORDER BY a.username`,
      user,
    );
    return {
      mine,
      contacts,
      more: rows.length > 12,
      visitors: all()
        .filter((q) => q.visit?.owner === user && q !== p)
        .map((q) => q.name),
      destinations: rows.slice(0, 12).map((row) => ({
        id: row.id,
        name: row.name,
        username: row.username,
        mode: row.mode,
        pending: row.status === 'pending' && row.friend,
        available: permits(row, user, online(row.owner)),
      })),
    };
  }
  function bind(s, session) {
    if (!cityAccessEnabled) {
      // Keep stale clients from hanging without exposing any feature name or data.
      s.on('city:islands', (_request, ack) => {
        if (typeof ack === 'function' && session.joined) ack({ error: 'Bu işlem kullanılamıyor.' });
      });
      return;
    }
    s.on('city:join', () => queueMicrotask(() => {
      const member = rooms.islandMember(s.id);
      if(member?.scope!=='public')return;
      member.marketNotice = action => s.emit('city:market',action);
      connection().then(db=>market.summary(db,member.account)).then(n=>{
        if(n && rooms.islandMember(s.id)===member) member.marketNotice({sales:n});
      }).catch(()=>{});
    }));
    let busy = false,
      last = 0;
    s.on('city:islands', async (r, ack) => {
      if (typeof ack !== 'function' || !session.joined) return;
      if (busy || Date.now() - last < 80) return ack({ error: 'Lütfen biraz bekle.' });
      busy = true;
      last = Date.now();
      try {
        const member = rooms.islandMember(s.id);
        if (member && !member.sendFarm) member.sendFarm = (event) => s.emit('city:farm', event);
        if(member) member.marketNotice = action => s.emit('city:market',action);
        ack(r?.op === 'market' ? await handle(s.id,r) : await serial(() => handle(s.id, r)));
      } catch (e) {
        ack({ error: e instanceof TravelError || e instanceof Commerce.MarketError ? e.message : 'Ada kaydı açılamadı. Tekrar dene.' });
      } finally {
        busy = false;
      }
    });
  }
  // Only active guests need friendship revalidation.
  function audit() {
    if (!cityAccessEnabled) {
      // Existing order escrow can expire/refund normally without reopening the market.
      if (!cleanupInFlight) cleanupInFlight = Promise.resolve().then(database)
        .then(db => market.cleanup(db)).catch(() => {}).finally(() => { cleanupInFlight = null; });
      return serial(async () => {
        for (const member of all()) if (member.visit) rooms.travel(member.id, null);
      });
    }
    void market.sweep().catch(() => {});
    return serial(async () => {
      const guests = all().filter((p) => p.visit && p.visit.owner !== p.account);
      if (!guests.length) return;
      for (const p of guests) {
        const visit = p.visit;
        if (!visit) continue;
        try {
          const row = await access(await connection(), p.account, visit.id);
          if (permits(row, p.account, online(visit.owner))) continue;
        } catch {}
        if (p.visit === visit) rooms.travel(p.id, null);
      }
    });
  }
  return { bind, departed, audit, handle: (id, r, restore) => serial(() => handle(id, r, restore)) };
}
module.exports = { create, migrate, clean, permits };
