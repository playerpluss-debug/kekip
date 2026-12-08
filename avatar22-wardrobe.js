'use strict';
// Avatar 22 preview wardrobe: separate account-scoped storage, no legacy inventory changes.
const catalog=require('./public/party-lab/avatar-cosmetics-22');
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
function character(v){if(v!=='gece'&&v!=='golge')fail('Karakter geçersiz.');return v;}
function slot(v){if(!Number.isInteger(v)||v<1||v>5)fail('Kombin slotu geçersiz.');return v;}
function name(v){if(typeof v!=='string')fail('Kombin adı geçersiz.');const n=v.trim();if(!n||[...n].length>40||/[\x00-\x1f\x7f]/.test(n))fail('Kombin adı 1–40 karakter olmalı.');return n;}
function validate(ch,selection){
 character(ch);
 if(!selection||typeof selection!=='object'||Array.isArray(selection))fail('Kombin geçersiz.');
 const resolved=catalog.resolve(ch,selection);
 for(const [key,value] of Object.entries(selection)){
  if(!catalog.slots.includes(key)||typeof value!=='string'||resolved[key]?.id!==value)fail('Bu ürün veya kategori geçersiz.');
 }
 return Object.fromEntries(Object.entries(resolved).map(([key,item])=>[key,item.id]));
}
async function ensureSchema(db){
 await db.query(`CREATE TABLE IF NOT EXISTS kekip_avatar22_outfits (
 account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,
 character text NOT NULL CHECK(character IN ('gece','golge')),
 slot smallint NOT NULL CHECK(slot BETWEEN 0 AND 5),
 name text NOT NULL CHECK(char_length(name) BETWEEN 1 AND 40),
 selection jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(account_id,character,slot))`);
}
async function read(db,id,ch){
 character(ch);
 const q=await db.query('SELECT slot,name,selection,updated_at FROM kekip_avatar22_outfits WHERE account_id=$1 AND character=$2 ORDER BY slot',[id,ch]);
 const rows=q.rows.map(r=>({slot:r.slot,name:r.name,selection:Object.fromEntries(Object.entries(catalog.resolve(ch,r.selection)).map(([k,v])=>[k,v.id])),updatedAt:r.updated_at}));
 return {character:ch,active:rows.find(r=>r.slot===0)?.selection||{},slots:rows.filter(r=>r.slot>0)};
}
async function write(db,id,ch,index,label,selection){
 await db.query('INSERT INTO kekip_avatar22_outfits(account_id,character,slot,name,selection) VALUES($1,$2,$3,$4,$5::jsonb) ON CONFLICT(account_id,character,slot) DO UPDATE SET name=EXCLUDED.name,selection=EXCLUDED.selection,updated_at=now()',[id,ch,index,label,JSON.stringify(validate(ch,selection))]);
}
async function action(db,id,command,b){
 const ch=character(b.character);
 if(command==='avatar22-wardrobe')return read(db,id,ch);
 if(command==='avatar22-save')await write(db,id,ch,0,'Aktif',b.selection);
 else if(command==='avatar22-slot-save')await write(db,id,ch,slot(b.slot),name(b.name),b.selection);
 else if(command==='avatar22-slot-delete')await db.query('DELETE FROM kekip_avatar22_outfits WHERE account_id=$1 AND character=$2 AND slot=$3',[id,ch,slot(b.slot)]);
 else if(command==='avatar22-slot-equip'){
  const q=await db.query('SELECT selection FROM kekip_avatar22_outfits WHERE account_id=$1 AND character=$2 AND slot=$3',[id,ch,slot(b.slot)]);
  if(!q.rows.length)fail('Kombin bulunamadı.',404);
  // Saved looks can outlive a catalog revision; discard retired entries just as read() does.
  const current=Object.fromEntries(Object.entries(catalog.resolve(ch,q.rows[0].selection)).map(([key,item])=>[key,item.id]));
  await write(db,id,ch,0,'Aktif',current);
 }else fail('İşlem bulunamadı.',404);
 return read(db,id,ch);
}
module.exports={ensureSchema,read,action,validate};
