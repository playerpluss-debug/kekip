'use strict';
const P = require('./public/party-lab/city-professions');
async function migrate(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS kekip_city_professions(
 account_id text REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 profession text NOT NULL, progress jsonb NOT NULL, PRIMARY KEY(account_id,profession))`);
}
async function lock(c, user, key) {
  const args = [user, key];
  await c.query(
    'INSERT INTO kekip_city_professions(account_id,profession,progress) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
    [...args, JSON.stringify(P.create(key))],
  );
  return (
    await c.query(
      'SELECT progress FROM kekip_city_professions WHERE account_id=$1 AND profession=$2 FOR UPDATE',
      args,
    )
  ).rows[0].progress;
}
async function save(c, user, key, progress) {
  await c.query('UPDATE kekip_city_professions SET progress=$3 WHERE account_id=$1 AND profession=$2', [
    user,
    key,
    JSON.stringify(progress),
  ]);
}
async function balance(c, user) {
  return Number(
    (
      await c.query('SELECT coalesce(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1', [
        user,
      ])
    ).rows[0].balance,
  );
}
async function upgrade(c, user, r, data, check) {
  const { job, inventory } = data,
    k = r.tool;
  check(
    typeof k === 'string' && Object.hasOwn(job.tools, k) && inventory[k] > 0 && data.owner,
    'Kendi adanda, sahip olduğun aracı geliştir.',
  );
  const next = P.tiers[job.tools[k] + 1];
  check(
    next && r.target === next.index && r.price === next.cost && r.confirm === true,
    'Yükseltme teklifini tekrar kontrol et.',
  );
  check(job.level >= next.level, 'Tarım seviyen henüz yeterli değil.');
  // Use the same wallet lock as the fishing shop.
  check(
    (
      await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE', [
        user,
      ])
    ).rows.length,
  );
  const funds = await balance(c, user);
  check(funds >= next.cost, 'Yeterli KC yok.');
  await c.query(
    "INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,'farm_upgrade',$2,$3,$4)",
    [user, k + '-' + next.index, next.name + ' · ' + (k === 'farm_can' ? 'Sulama kabı' : 'Çapa'), -next.cost],
  );
  // Carry the display tier with the existing inventory item outside the island too.
  const updated = await c.query(
    "UPDATE kekip_city_inventory SET metadata=jsonb_set(metadata,'{farmTier}',to_jsonb($3::int)) WHERE account_id=$1 AND item_key=$2 AND quantity>0 RETURNING id",
    [user, k, next.index],
  );
  check(updated.rows.length === 1, 'Ekipman kaydı değişti.');
  job.tools[k] = next.index;
  await save(c, user, 'farm', job);
  return { ...data, balance: funds - next.cost, upgraded: k };
}
module.exports = { lock, save, balance, migrate, upgrade };
