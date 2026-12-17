'use strict';
// City 3D fashion: owner-approved release, with an explicit environment kill switch.
// The per-product allowlist and server-side validations still fail closed.
const SOURCE='cosmetic';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const enabled=()=> (process.env.KEKIP_CITY_FASHION_SALES_ENABLED ?? 'true')==='true';
const character=ch=>{if(!['gece','golge'].includes(ch))fail('Karakter geçersiz.');return ch};
let catalogPromise;
function catalog(){
 return catalogPromise??=import('./public/party-lab/avatar-premium-catalog.mjs').then(m=>m.COSMETIC_PRODUCTS).catch(e=>{catalogPromise=null;throw e});
}
// Catalog metadata remains preview-only. The explicit release allowlist supplies authoritative server prices.
const release=require('./city-fashion-price-proposal.json');
const isFace=p=>typeof p?.id==='string'&&p.id.includes('.face.');
const faceSupported=p=>['gece','golge'].includes(p?.character)&&Object.hasOwn(require('./home-wardrobe').faceStyles,p.slot)&&require('./home-wardrobe').faceStyles[p.slot].includes(p.style)&&p.style!=='default'&&!p.starter&&p.id==='avatar.'+p.character+'.face.'+p.slot+'.'+p.style;
async function saleCatalog(){const [fashion,{FACE_PRODUCTS}]=await Promise.all([catalog(),import('./public/party-lab/avatar-face-catalog.mjs')]);return [...fashion,...FACE_PRODUCTS].map(p=>{const prices=isFace(p)?release.facePrices:release.prices,price=Object.hasOwn(prices||{},p.id)?prices[p.id]:null;const allowed=release.salesEnabled===true&&!p.starter&&p.visualApproved===true&&Number.isSafeInteger(price)&&price>0;return {...p,priceKC:allowed?price:p.priceKC,saleEnabled:allowed};});}
// Every hairstyle must be supported by account wardrobe persistence.
// Visual approval, per-item sale flag and global gate remain mandatory.
function canSell(p,gate){
 return gate===true&&p?.saleEnabled===true&&p.visualApproved===true&&Number.isSafeInteger(p.priceKC)&&p.priceKC>0&&(!isFace(p)||faceSupported(p))&&(p.slot!=='hair'||(p.id==='avatar.'+p.character+'.hair.'+p.style&&require('./home-wardrobe').supportsHair(p.character,p.style)));
}
function publicProduct(p,gate){
 return {id:p.id,character:p.character,label:p.label,collection:p.collection,slot:p.slot,style:p.style,priceKC:Number.isSafeInteger(p.priceKC)&&p.priceKC>0?p.priceKC:null,saleEnabled:canSell(p,gate),visualApproved:p.visualApproved===true};
}
async function balance(db,id){
 const q=await db.query('SELECT COALESCE(sum(amount),0) AS balance FROM kekip_coin_ledger WHERE account_id=$1',[id]);
 return Number(q.rows[0].balance);
}
async function list(db,a,ch,{saleEnabled=enabled(),products}={}){
 character(ch);
 const items=(products??await saleCatalog()).filter(p=>p.character===ch);
 const q=await db.query('SELECT item_id FROM kekip_cosmetic_inventory WHERE account_id=$1',[a.id]);
 const ids=new Set(items.filter(p=>!isFace(p)).map(p=>p.id));
 const faceIds=new Set(Object.entries(require('./home-wardrobe').faceStyles).flatMap(([slot,styles])=>styles.filter(style=>style!=='default').map(style=>'avatar.'+ch+'.face.'+slot+'.'+style)));
 return {faceOwned:q.rows.map(r=>r.item_id).filter(id=>faceIds.has(id)),username:a.username,character:ch,saleEnabled:saleEnabled&&items.some(p=>canSell(p,true)),catalog:items.filter(p=>!isFace(p)).map(p=>publicProduct(p,saleEnabled)),faceCatalog:items.filter(p=>isFace(p)).map(p=>({...publicProduct(p,saleEnabled),starter:p.starter===true})),owned:q.rows.map(r=>r.item_id).filter(id=>ids.has(id)),balance:await balance(db,a.id)};
}
async function buy(db,a,b,{saleEnabled=enabled(),reauthorize,products}={}){
 if(!saleEnabled)fail('Moda satışları henüz açılmadı.',409);
 if(!b||b.username!==a.username)fail('Hesap değişti. Sayfayı yenile.',409);
 const ch=character(b.character),items=products??await saleCatalog();
 const cart=Object.hasOwn(b,'items')?b.items:[b];
 if(!Array.isArray(cart)||!cart.length||cart.length>14)fail('Geçersiz sepet.');
 const slots=new Set();
 const order=cart.map(row=>{
  const p=items.find(p=>p.id===row?.id&&p.character===ch);
  if(!p)fail('Ürün bu karaktere ait değil veya bulunamadı.',404);
  if(!canSell(p,saleEnabled))fail('Bu ürün satışta değil.',409);
  if(row.expectedPrice!==p.priceKC)fail('Fiyat değişti. Mağazayı yenile.',409);
  if(slots.has(p.slot))fail('Tekrarlanan kategori.',409);
  slots.add(p.slot);
  return p;
 });
 if(typeof reauthorize!=='function')fail('Oturum doğrulaması gerekli.',403);
 const c=await db.connect();
 try{
  await c.query('BEGIN');
  const lock=await c.query('SELECT id FROM kekip_football_accounts WHERE id=$1 AND blocked_at IS NULL FOR UPDATE',[a.id]);
  if(!lock.rows.length)fail('Hesap erişimi kapalı.',403);
  const current=await reauthorize(c);
  if(current?.id!==a.id||current.username!==a.username)fail('Oturum değişti.',409);
  let total=0;
  for(const p of order){
   const owned=await c.query('SELECT 1 FROM kekip_cosmetic_inventory WHERE account_id=$1 AND item_id=$2',[a.id,p.id]);
   if(owned.rows.length){
    if(order.length>1)fail('Envanter değişti. Kombini tekrar kontrol et.',409);
    const result=await list(c,a,ch,{saleEnabled,products:items});await c.query('COMMIT');return {...result,alreadyOwned:true};
   }
   total+=p.priceKC;
  }
  if(await balance(c,a.id)<total)fail('Yeterli KC yok.',409);
  for(const p of order){
   await c.query('INSERT INTO kekip_cosmetic_inventory(account_id,item_id) VALUES($1,$2)',[a.id,p.id]);
   await c.query('INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES($1,$2,$3,$4,$5)',[a.id,SOURCE,p.id,'Moda · '+p.label,-p.priceKC]);
  }
  const result=await list(c,a,ch,{saleEnabled,products:items});
  await c.query('COMMIT');return {...result,alreadyOwned:false};
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}
module.exports={catalog,saleCatalog,canSell,enabled,list,buy};
