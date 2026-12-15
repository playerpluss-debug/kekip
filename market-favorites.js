'use strict';
const schema = `CREATE TABLE IF NOT EXISTS kekip_market_favorites (
 account_id text REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 item_id text NOT NULL, PRIMARY KEY(account_id,item_id))`;
const fail = (message, status) => {
  throw Object.assign(new Error(message), { status });
};
async function favorites(db, a, b) {
  if (Object.hasOwn(b, 'id')) {
    if (b.username !== a.username || typeof b.active !== 'boolean' || typeof b.id !== 'string')
      fail('Geçersiz istek.', 409);
    const valid = async () =>
      require('./home-furniture').CATALOG.some((p) => p.id === b.id) ||
      require('./public/party-lab/city-speech').products.some((p) => p.id === b.id) ||
      (await require('./city-fashion-shop').saleCatalog()).some((p) => !p.starter && p.id === b.id);
    if (b.active && !(await valid())) fail('Ürün bulunamadı.', 404);
    await db.query(
      b.active
        ? 'INSERT INTO kekip_market_favorites(account_id,item_id) VALUES($1,$2) ON CONFLICT DO NOTHING'
        : 'DELETE FROM kekip_market_favorites WHERE account_id=$1 AND item_id=$2',
      [a.id, b.id],
    );
  }
  const q = await db.query('SELECT item_id FROM kekip_market_favorites WHERE account_id=$1', [a.id]);
  return { username: a.username, ids: q.rows.map((r) => r.item_id) };
}
module.exports = { schema, favorites };
