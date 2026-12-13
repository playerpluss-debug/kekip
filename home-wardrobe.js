'use strict';
// Account-scoped 3D wardrobe. Legacy sprite ownership is displayed but never
// silently converted into unrelated premium meshes or granted to another account.
const Wardrobe=require('./wardrobe');
const SCHEMA=`CREATE TABLE IF NOT EXISTS kekip_home_wardrobe(account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,character text NOT NULL CHECK(character IN ('gece','golge')),look jsonb NOT NULL,updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(account_id,character))`;
const colors=['original','ivory','black','lavender','plum','sage','navy','rose','sand','denim'];
const slots=['top','bottom','shoes','earrings','clip','hat','glasses','skirt','neck'];
const collections={gece:['moonlight','neon'],golge:['guardian','street']};
const legacySlots=['av_top','av_bottom','av_shoes','av_ear','av_wrist','av_glasses','av_neck'];
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
function checkCharacter(ch){if(!Object.hasOwn(collections,ch))fail('Karakter geçersiz.');return ch}
function defaults(){return {colors:{top:'original',bottom:'original',shoes:'original'},items:Object.fromEntries(slots.map(s=>[s,'none']))}}
function productAllowed(ch,slot,id){return collections[ch].includes(id)&&(!['earrings','clip'].includes(slot)||id!=='street')&&(slot!=='skirt'||id==='moonlight')}
function cleanLook(ch,value,owned){checkCharacter(ch);const result=defaults(),set=new Set(owned);
 if(!value||typeof value!=='object'||Object.keys(value).some(k=>!['colors','items'].includes(k)))fail('Kombin geçersiz.');
 if(!value.colors||!value.items||Object.keys(value.colors).some(k=>!Object.hasOwn(result.colors,k))||Object.keys(value.items).some(k=>!slots.includes(k)))fail('Kategori geçersiz.');
 for(const slot of Object.keys(result.colors)){const id=value.colors[slot];if(!colors.includes(id))fail('Renk geçersiz.');result.colors[slot]=id}
 for(const slot of slots){const id=value.items[slot];if(id==='none')continue;if(!productAllowed(ch,slot,id))fail('Bu parça bu karaktere uygun değil.');if(!set.has('avatar.'+ch+'.'+id+'.'+slot))fail('Bu 3D ürün envanterinde yok.',403);result.items[slot]=id}
 return result;
}
async function inventory(db,a,ch){checkCharacter(ch);const q=await db.query('SELECT item_id FROM kekip_cosmetic_inventory WHERE account_id=$1',[a.id]),owned=q.rows.map(r=>r.item_id);const set=new Set(owned);return {owned:owned.filter(id=>id.startsWith('avatar.'+ch+'.')),legacy:Wardrobe.collection(ch).items.filter(i=>legacySlots.includes(i.slot)&&(i.starter||set.has(i.id))).map(i=>({id:i.id,name:i.name,slot:i.slot}))}}
async function read(db,a,ch){const inv=await inventory(db,a,ch);const q=await db.query('SELECT look FROM kekip_home_wardrobe WHERE account_id=$1 AND character=$2',[a.id,ch]);let look=defaults();try{if(q.rows[0])look=cleanLook(ch,q.rows[0].look,inv.owned)}catch{}return {username:a.username,character:ch,...inv,look,saved:!!q.rows[0]}}
async function save(db,a,b){const ch=checkCharacter(b.character);if(b.username!==a.username)fail('Hesap değişti. Sayfayı yenile.',409);const inv=await inventory(db,a,ch),look=cleanLook(ch,b.look,inv.owned);await db.query(`INSERT INTO kekip_home_wardrobe(account_id,character,look) VALUES($1,$2,$3::jsonb) ON CONFLICT(account_id,character) DO UPDATE SET look=EXCLUDED.look,updated_at=now()`,[a.id,ch,JSON.stringify(look)]);return {username:a.username,character:ch,...inv,look}}
module.exports={SCHEMA,defaults,cleanLook,read,save};
