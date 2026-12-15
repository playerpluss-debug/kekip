// Presentation-only card information; prices and effects are server-owned.
const timings=['Sonraki zar','Sonraki zar','Rakibin sonraki zarı','Anında','İlk saldırı','Anında','İlk şans durağı','Sonraki zar','Rakip duraktan geçince','Anında'];
const categories=['Hareket','Hareket','Saldırı','Saldırı','Savunma','Saldırı','Şans','Hareket','Tuzak','Şans'];
export function cardDetails(id){return {timing:timings[id]??'',category:categories[id]??''};}
export function cardBlockReason(id,player){
 if(id===4&&player?.shield)return 'Kalkanın zaten aktif.';
 if(id===6&&player?.charm)return 'Şans tılsımın zaten aktif.';
 return '';
}
export function merchantQuote(player,item){
 const cash=player.cash,full=player.items.length>=3,missing=Math.max(0,item.price-cash);
 return {full,missing,remaining:Math.max(0,cash-item.price),canBuy:!full&&!missing};
}
