// Presentation-only card information; prices and effects are server-owned.
const timings=['Sonraki zar','Sonraki zar','Rakibin sonraki zarı','Anında','İlk saldırı','Anında','İlk şans durağı','Sonraki zar','Rakip duraktan geçince','Anında'];
const categories=['Hareket','Hareket','Saldırı','Saldırı','Savunma','Saldırı','Şans','Hareket','Tuzak','Şans'];
timings.push('Rakip seç','İlk geçişte','Zardan önce','Rakip seç','Alan etkisi','Zardan önce');
categories.push('Saldırı','Tuzak','Şifa','Saldırı','Saldırı','Hareket');
timings.push('Rakip seç','Zardan önce');categories.push('Saldırı','Savunma');
export function cardDetails(id){return {timing:timings[id]??'',category:categories[id]??''};}
export function cardBlockReason(id,player){
 if(id===12&&player?.hp>=100)return 'Canın zaten tam.';
 if(id===15&&!player?.origin)return 'Önce bir kez zar at.';
 if(player?.targets?.[id]?.length===0)return 'Menzilde korumasız rakip yok.';
 if((id===4||id===17)&&player?.shield)return 'Kalkanın zaten aktif.';
 if(id===6&&player?.charm)return 'Şans tılsımın zaten aktif.';
 return '';
}
export function merchantQuote(player,item){
 const cash=player.cash,full=player.items.length>=3,missing=Math.max(0,item.price-cash);
 return {full,missing,remaining:Math.max(0,cash-item.price),canBuy:!full&&!missing};
}
