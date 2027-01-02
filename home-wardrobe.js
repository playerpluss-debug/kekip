'use strict';
// Account-scoped 3D wardrobe. Legacy sprite ownership is displayed but never
// silently converted into unrelated premium meshes or granted to another account.
const Wardrobe=require('./wardrobe');
const SCHEMA=`CREATE TABLE IF NOT EXISTS kekip_home_wardrobe(account_id text NOT NULL REFERENCES kekip_football_accounts(id) ON DELETE CASCADE,character text NOT NULL CHECK(character IN ('gece','golge')),look jsonb NOT NULL,updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(account_id,character))`;
const colors=['original','ivory','black','lavender','plum','sage','navy','rose','sand','denim'];
const hairStyles={gece:['bunsNatural','longNatural','ponyNatural','bobNatural'],golge:['naturalLayers','sideSweep','shortCurls']};
const faceStyles=Object.freeze({iris:Object.freeze(['default','sapphire','emerald','amber','amethyst','moonlight','hazel','chestnut','turquoise','graphite','rose']),shape:Object.freeze(['default','almond','round','lifted','softAlmond','open','gentleLift']),brow:Object.freeze(['default','soft','straight','arch','bold','natural','feather','softarch'])});
const hairColors=['original','black','espresso','chestnut','copper','honey','blonde','silver','plum','pink','blue'];
const slots=['top','bottom','shoes','earrings','clip','hat','glasses','skirt','neck'];
const collections={gece:['moonlight','orchid','match','opera','slalom','poppy','neon','rose','meadow'],golge:['guardian','eclipse','riviera','pulse','tundra','rally','street','aviator','harbor']};
const newSlots={eclipse:['top','bottom','shoes'],riviera:['top','bottom','shoes'],pulse:['top','bottom','shoes'],tundra:['top','bottom','shoes'],rally:['top','bottom','shoes'],orchid:['top','bottom','shoes'],match:['top','bottom','shoes'],opera:['top','bottom','shoes'],slalom:['top','bottom','shoes'],poppy:['top','bottom','shoes'],meadow:['top','bottom','shoes'],harbor:['top','bottom','shoes'],rose:['top','skirt','shoes','clip','earrings','neck'],aviator:['top','bottom','shoes','glasses','neck','gloves']};
for(const p of Object.values(require('./public/party-lab/runway'))){
 hairStyles[p.character].push(p.style);
 if(!collections[p.character].includes(p.collection))collections[p.character].push(p.collection);
 if(p.pin)newSlots[p.collection]=['top','bottom','shoes','clip',...(p.glasses?['glasses']:[])];
 if(p.coat){collections[p.character].push(p.collection+'Mantle');newSlots[p.collection+'Mantle']=['top']}
}
const legacySlots=['av_top','av_bottom','av_shoes','av_ear','av_wrist','av_glasses','av_neck'];
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
function checkCharacter(ch){if(!Object.hasOwn(collections,ch))fail('Karakter geçersiz.');return ch}
function defaults(){return {colors:{top:'original',bottom:'original',shoes:'original'},items:Object.fromEntries(slots.map(s=>[s,'none']))}}
function productAllowed(ch,slot,id){return collections[ch].includes(id)&&(Object.hasOwn(newSlots,id)?newSlots[id].includes(slot):slot!=='gloves'&&(!['earrings','clip'].includes(slot)||id!=='street')&&(slot!=='skirt'||id==='moonlight'))}
// Match the preview compatibility rule; preserve hair and remove incompatible headwear.
function normalizeHeadwear(items,hair='none'){
 const hat=items.hat,compatible=hat==='none'||hair==='none'||(hat==='moonlight'&&hair==='longNatural')||(hat==='neon'&&hair==='ponyNatural')||(['guardian','street'].includes(hat)&&hairStyles.golge.includes(hair));
 if(!compatible)items.hat='none';
 if(items.hat!=='none'&&items.clip!=='none')items.clip='none';
 return items;
}
function cleanLook(ch,value,owned){checkCharacter(ch);const result=defaults(),set=new Set(owned);
 if(!value||typeof value!=='object'||Object.keys(value).some(k=>!['colors','items','hair','face'].includes(k)))fail('Kombin geçersiz.');
 if(!value.colors||!value.items||Object.keys(value.colors).some(k=>!Object.hasOwn(result.colors,k))||Object.keys(value.items).some(k=>!slots.includes(k)&&k!=='gloves'))fail('Kategori geçersiz.');
 for(const slot of Object.keys(result.colors)){const id=value.colors[slot];if(!colors.includes(id))fail('Renk geçersiz.');result.colors[slot]=id}
 for(const slot of [...slots,...(Object.hasOwn(value.items,'gloves')?['gloves']:[])]){const id=value.items[slot];if(id==='none')continue;if(!productAllowed(ch,slot,id))fail('Bu parça bu karaktere uygun değil.');if(!set.has('avatar.'+ch+'.'+id+'.'+slot))fail('Bu 3D ürün envanterinde yok.',403);result.items[slot]=id}
 // Optional field: old outfits without hair remain unchanged. An explicit
 // bald selection is distinct from an old outfit with no hair preference.
 if(Object.hasOwn(value,'hair')){
  const hair=value.hair;
  if(!hair||typeof hair!=='object'||Array.isArray(hair)||Object.keys(hair).some(k=>!['style','color'].includes(k)))fail('Saç seçimi geçersiz.');
  if(hair.style==='none'&&hair.color==='original')result.hair={style:'none',color:'original'};
  else{
   if(!supportsHair(ch,hair.style)||!hairColors.includes(hair.color))fail('Saç seçimi geçersiz.');
   if(!set.has('avatar.'+ch+'.hair.'+hair.style))fail('Bu saç envanterinde yok.',403);
   result.hair={style:hair.style,color:hair.color};
  }
 }
 if(Object.hasOwn(value,'face'))result.face=cleanFace(ch,value.face,owned);
 normalizeHeadwear(result.items,result.hair?.style||'none');
 return result;
}
function cleanFace(ch,value,owned){checkCharacter(ch);if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==3)fail('Yüz seçimi geçersiz.');const result={},set=new Set(owned);for(const [slot,styles] of Object.entries(faceStyles)){const style=value[slot];if(!styles.includes(style))fail('Yüz seçimi geçersiz.');if(style!=='default'&&!set.has('avatar.'+ch+'.face.'+slot+'.'+style))fail('Bu yüz kozmetiği envanterinde yok.',403);result[slot]=style;}return result;}
async function inventory(db,a,ch){checkCharacter(ch);const q=await db.query('SELECT item_id FROM kekip_cosmetic_inventory WHERE account_id=$1',[a.id]),owned=q.rows.map(r=>r.item_id);return inventoryView(ch,owned)}
function inventoryView(ch,owned){const set=new Set(owned);return {owned:owned.filter(id=>id.startsWith('avatar.'+ch+'.')),legacy:Wardrobe.collection(ch).items.filter(i=>legacySlots.includes(i.slot)&&(i.starter||set.has(i.id))).map(i=>({id:i.id,name:i.name,slot:i.slot}))}}
async function read(db,a,ch){
 checkCharacter(ch);
 // One account-scoped snapshot, including when either relation has no rows.
 const {rows:[row]}=await db.query(`SELECT
  ARRAY(SELECT item_id FROM kekip_cosmetic_inventory WHERE account_id=$1) AS items,
  (SELECT look FROM kekip_home_wardrobe WHERE account_id=$1 AND character=$2) AS look`,[a.id,ch]);
 const inv=inventoryView(ch,row.items);
 let look=defaults();
 if(row.look)try{look=cleanLook(ch,row.look,inv.owned)}catch{}
 return {username:a.username,character:ch,...inv,look,saved:row.look!=null};
}
async function save(db,a,b){const ch=checkCharacter(b.character);if(b.username!==a.username)fail('Hesap değişti. Sayfayı yenile.',409);const inv=await inventory(db,a,ch),look=cleanLook(ch,b.look,inv.owned);await db.query(`INSERT INTO kekip_home_wardrobe(account_id,character,look) VALUES($1,$2,$3::jsonb) ON CONFLICT(account_id,character) DO UPDATE SET look=EXCLUDED.look,updated_at=now()`,[a.id,ch,JSON.stringify(look)]);return {username:a.username,character:ch,...inv,look}}
function supportsHair(ch,style){return Object.hasOwn(hairStyles,ch)&&hairStyles[ch].includes(style);}
module.exports={SCHEMA,defaults,cleanLook,read,save,supportsHair,cleanFace,faceStyles};
