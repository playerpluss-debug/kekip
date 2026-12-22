'use strict';
const { randomUUID } = require('node:crypto');
const { ensureInventorySchema, grantInventoryItem } = require('./city-inventory');
const L = require('./public/party-lab/city-island-land');
const P = require('./public/party-lab/city-professions'),
  Jobs = require('./city-professions');
const { randomInt } = require('node:crypto');
const { crops, tools, rights, status, capacity, besidePond } = require('./public/party-lab/city-farm');
const types = Object.values(crops),
  actions = Object.keys(rights);
const definitions = Object.fromEntries([
  ...Object.entries(tools).map(([key, name]) => [
    key,
    { key, name, category: 'equipment', stackable: false },
  ]),
  ...types.flatMap((c) => [
    [c.seed, { key: c.seed, name: c.name + ' tohumu', category: 'consumable', stackable: true }],
    [c.key, { key: c.key, name: c.name, category: 'material', stackable: true }],
  ]),
]);
async function migrateHelpers(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS kekip_city_farm_helpers(
 owner text REFERENCES kekip_islands(owner) ON DELETE CASCADE,
 guest text REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 rights jsonb NOT NULL DEFAULT '[]',PRIMARY KEY(owner,guest))`);
}
const schemas = new WeakMap();
function migrate(db) {
  if (!schemas.has(db))
    schemas.set(
      db,
      (async () => {
        await ensureInventorySchema(db);
        await Jobs.migrate(db);
        await db.query(`CREATE TABLE IF NOT EXISTS kekip_city_farmers(
 account_id text PRIMARY KEY REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 water int NOT NULL CHECK(water>=0),lesson int NOT NULL DEFAULT 0,next_seeds bigint NOT NULL DEFAULT 0)`);
      })().catch((e) => {
        schemas.delete(db);
        throw e;
      }),
    );
  return schemas.get(db);
}
async function transaction(db, work) {
  if (typeof db.connect !== 'function') return db.transaction(work);
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const result = await work(c);
    await c.query('COMMIT');
    return result;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
async function grant(c, accountId, key, quantity = 1, grade = 0) {
  const definition = definitions[key];
  await grantInventoryItem(c, {
    accountId,
    id: 'farm-' + randomUUID(),
    definition,
    quantity,
    metadata: grade ? { name: definition.name, farmQuality: grade } : { name: definition.name },
    source: 'island_farm',
  });
}
async function stock(c, user) {
  const r = await c.query(
    'SELECT item_key, sum(quantity)::int AS count FROM kekip_city_inventory WHERE account_id=$1 AND quantity>0 AND item_key=ANY($2::text[]) GROUP BY item_key',
    [user, [...Object.keys(tools), ...types.map((t) => t.seed)]],
  );
  return Object.fromEntries(r.rows.map((o) => [o.item_key, o.count]));
}
async function privileges(db, owner, user) {
  if (owner === user) return [...actions, 'restore'];
  return (
    (
      await db.query(
        `SELECT h.rights FROM kekip_city_farm_helpers h JOIN kekip_friendships f ON f.low_id=least(h.owner,h.guest) AND f.high_id=greatest(h.owner,h.guest) AND f.status='accepted' WHERE h.owner=$1 AND h.guest=$2`,
        [owner, user],
      )
    ).rows[0]?.rights || []
  );
}
async function list(db, user) {
  return (
    await db.query(
      'SELECT a.username,h.rights FROM kekip_city_farm_helpers h JOIN kekip_football_accounts a ON a.id=h.guest WHERE h.owner=$1',
      [user],
    )
  ).rows;
}
async function setRights(db, user, r, check) {
  check(
    typeof r.username === 'string' &&
      Array.isArray(r.rights) &&
      r.rights.length <= 4 &&
      r.rights.every((a) => actions.includes(a)),
  );
  const result = await db.query(
    `INSERT INTO kekip_city_farm_helpers(owner,guest,rights)
 SELECT $1,a.id,$3::jsonb FROM kekip_football_accounts a JOIN kekip_friendships f ON f.low_id=least($1::text,a.id) AND f.high_id=greatest($1::text,a.id) AND f.status='accepted' WHERE a.username=$2 AND a.id<>$1 AND NOT EXISTS (SELECT 1 FROM kekip_island_visits v WHERE v.owner=$1 AND v.guest=a.id AND v.status='blocked')
 ON CONFLICT(owner,guest) DO UPDATE SET rights=excluded.rights RETURNING guest`,
    [user, r.username, JSON.stringify([...new Set(r.rights)])],
  );
  check(result.rows.length, 'Arkadaşlık gerekli.');
  return result.rows[0].guest;
}
async function operate(db, p, r, check, validate, peers) {
  check(
    typeof r.kind === 'string' &&
      [...actions, 'restore', 'fill', 'supply', 'skip', 'read', 'equip', 'upgrade'].includes(r.kind),
  );
  if (r.kind === 'sow') check(typeof r.crop === 'string' && Object.hasOwn(crops, r.crop));
  if (r.kind === 'equip') check(typeof r.tool === 'string');
  await migrate(db);
  validate();
  const user = p.account,
    { owner, id } = p.visit;
  return transaction(db, async (c) => {
    const island = (
      await c.query('SELECT land,version FROM kekip_islands WHERE owner=$1 AND id=$2 FOR UPDATE', [owner, id])
    ).rows[0];
    check(island);
    const fresh = (
      await c.query(
        'INSERT INTO kekip_city_farmers(account_id,water) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING account_id',
        [user, capacity],
      )
    ).rows.length;
    if (fresh) {
      for (const key of Object.keys(tools)) await grant(c, user, key);
      for (const crop of types) await grant(c, user, crop.seed, crop.start);
    }
    const profile = (await c.query('SELECT * FROM kekip_city_farmers WHERE account_id=$1 FOR UPDATE', [user]))
      .rows[0];
    const job = await Jobs.lock(c, user, 'farm'),
      tank = P.tiers[job.tools.farm_can].capacity;
    const allowed = await privileges(c, owner, user),
      inventory = await stock(c, user),
      now = Date.now(),
      kind = r.kind;
    const cells = (island.land.cells ??= {}),
      version = island.version;
    const data = {
      now,
      version,
      allowed,
      owner: user === owner,
      inventory,
      water: profile.water,
      lesson: profile.lesson,
      nextSeeds: Number(profile.next_seeds),
      fresh: !!fresh,
      job,
    };
    validate();
    if (kind === 'read') return { ...data, cells, balance: await Jobs.balance(c, user), equipped: peers() };
    if (kind === 'upgrade') {
      const upgraded = await Jobs.upgrade(c, user, r, data, check);
      validate();
      return upgraded;
    }
    if (kind === 'skip') {
      await c.query('UPDATE kekip_city_farmers SET lesson=4 WHERE account_id=$1', [user]);
      return { ...data, lesson: 4 };
    }
    if (kind === 'supply') {
      check(
        now >= data.nextSeeds && !types.some((t) => inventory[t.seed]),
        'Yedek paket için tohumların bitmeli.',
      );
      data.nextSeeds = now + 86400000;
      await c.query('UPDATE kekip_city_farmers SET next_seeds=$2 WHERE account_id=$1', [
        user,
        data.nextSeeds,
      ]);
      await grant(c, user, crops.lettuce.seed, 3);
      inventory.seed_lettuce = 3;
      return data;
    }
    check(!p.jump && !p.emote && !p.seat && !p.fishing, 'Önce hareketi tamamla.');
    if (kind === 'equip') {
      check(r.tool === '' || Object.hasOwn(inventory, r.tool));
      return { ...data, tool: r.tool };
    }
    check(now >= (p.nextFarm || 0), 'Hareketi tamamla.');
    const tool =
      kind === 'water' || kind === 'fill'
        ? 'farm_can'
        : kind === 'restore' || kind === 'till'
          ? 'farm_hoe'
          : kind === 'sow' && Object.hasOwn(crops, r.crop)
            ? crops[r.crop].seed
            : '';
    check(!tool || inventory[tool] > 0, 'Ekipman veya tohum gerekli.');
    const { x, y } = r;
    let delta = null;
    const reach = P.reach(job, kind),
      mode = r.mode ?? 0;
    check(
      Number.isInteger(mode) &&
        mode >= 0 &&
        (mode === 0 || (['till', 'water'].includes(kind) && mode <= job.tools[tool])),
      'Bu alan modu açık değil.',
    );
    const changes = [];
    if (kind === 'fill') {
      check(besidePond(L, p) && profile.water < tank, 'Gölet kıyısına yaklaş veya dolu kabı kullan.');
      data.water = tank;
    } else {
      check(allowed.includes(kind), 'Bu işlem için iznin yok.');
      check(
        Number.isInteger(x) &&
          Number.isInteger(y) &&
          x >= 0 &&
          x <= 40 &&
          y >= 0 &&
          y <= 40 &&
          L.cell(x, y).tillable &&
          Math.hypot(x - p.x, y - p.y) <= reach,
        'Uygun bir hücreye yaklaş.',
      );
      const key = x + ',' + y,
        old = cells[key],
        crop = old?.crop && crops[old.crop],
        state = status(old, now);
      check(r.rev === (old?.rev ?? 0), 'Hücre değişti, tekrar seç.');
      let cell = { ...old };
      let credit = 1,
        final = false;
      if (kind === 'till' || kind === 'water') {
        if (mode)
          check(r.version === version && r.direction === P.direction(p, x, y), 'Alan değişti, yeniden seç.');
        credit = 0;
        for (const point of P.area(p, x, y, mode, kind, job)) {
          const k = point.x + ',' + point.y,
            prior = cells[k],
            st = status(prior, now);
          if (!point.close || !L.cell(point.x, point.y).tillable) continue;
          let next;
          if (kind === 'till') {
            if (prior?.soil) continue;
            if (!prior?.spent) credit++;
            next = { soil: true };
          } else {
            if (!st || st.ready || st.wet) continue;
            const dry = prior.until > 0 && now - prior.until > 300000;
            next = {
              ...prior,
              age: st.age,
              updated: now,
              until: now + Math.round(crops[prior.crop].wet * P.moisture(job)),
              cared: !dry && prior.cared !== false,
            };
            credit++;
          }
          changes.push({ key: k, cell: next });
        }
        check(changes[0]?.key === key, 'Hedef hücre uygun değil.');
        if (kind === 'water') {
          const units = P.cost(job, changes.length);
          check(data.water >= units, 'Su yetersiz. Küçük alan seç veya gölete git.');
          data.water -= units;
        }
        cell = changes[0].cell;
      }
      if (kind === 'restore') {
        check(old?.soil && !crop, 'Yalnız boş toprağı düzeltebilirsin.');
        cell = { spent: true };
      }
      if (kind === 'sow') {
        check(old?.soil && !crop && tool, 'İşlenmiş boş toprak ve tohum gerekli.');
        const spent = await c.query(
          `UPDATE kekip_city_inventory SET quantity=quantity-1 WHERE id=(SELECT id FROM kekip_city_inventory WHERE account_id=$1 AND item_key=$2 AND category='consumable' AND quantity>0 ORDER BY acquired_at,id LIMIT 1 FOR UPDATE) AND quantity>0 RETURNING id`,
          [user, tool],
        );
        check(spent.rows.length, 'Tohum kalmadı.');
        inventory[tool]--;
        cell = { soil: true, crop: r.crop, planted: now, age: 0, updated: now, until: 0, harvests: 0 };
      }
      if (kind === 'harvest') {
        check(state?.ready, 'Ürün henüz olgunlaşmadı.');
        const grade = P.quality(job, crop.id, !!cell.cared, randomInt(100));
        await grant(c, owner, crop.key, crop.yieldCount, grade);
        data.reward = { id: crop.id, grade, count: crop.yieldCount };
        if (++cell.harvests >= crop.limit) {
          final = true;
          await grant(c, owner, crop.seed);
          if (owner === user) inventory[crop.seed] = (inventory[crop.seed] || 0) + 1;
          cell = { soil: true };
        } else
          Object.assign(cell, { updated: now, cared: true, age: Math.floor(crop.duration * 0.38), until: 0 });
      }
      if (!changes.length) changes.push({ key, cell });
      for (const d of changes) {
        d.cell.rev = version + 1;
        cells[d.key] = d.cell;
      }
      delta = changes[0];
      data.gain = P.reward(job, kind, credit, crop, final);
      if (kind !== 'restore') await Jobs.save(c, user, 'farm', job);
      data.version = cell.rev;
      await c.query(
        "UPDATE kekip_islands SET land=jsonb_set(land,'{cells}',$2::jsonb),version=version+1,updated_at=clock_timestamp() WHERE owner=$1",
        [owner, JSON.stringify(cells)],
      );
      if (owner === user && actions[data.lesson] === kind) data.lesson++;
    }
    await c.query('UPDATE kekip_city_farmers SET water=$2,lesson=$3 WHERE account_id=$1', [
      user,
      data.water,
      data.lesson,
    ]);
    validate();
    check(kind === 'fill' ? besidePond(L, p) : Math.hypot(x - p.x, y - p.y) <= reach, 'Hedef uzaklaştı.');
    return { ...data, delta, tool, extra: changes.slice(1) };
  });
}
module.exports = { migrateHelpers, operate, list, setRights, migrate, definitions };
