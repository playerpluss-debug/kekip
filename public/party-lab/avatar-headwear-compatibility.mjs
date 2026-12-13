// Conservative preview compatibility until each hair/headwear pair has passed visual QA.
// Keep the chosen hairstyle; never hide or deform it silently.
export function reconcileHeadwear(look,hairId='none'){
 const next={...look},removed=[];
 if(hairId!=='none'&&next.hat&&next.hat!=='none'){next.hat='none';removed.push('hat');}
 if(next.hat&&next.hat!=='none'&&next.clip&&next.clip!=='none'){next.clip='none';removed.push('clip');}
 return {look:next,removed};
}
export function headwearNotice(removed){
 if(removed.includes('hat'))return 'Şapka/taç çıkarıldı: bu saçla uyumu henüz doğrulanmadı. Saçın korundu.';
 if(removed.includes('clip'))return 'Baş aksesuarı ile toka çakışmasını önlemek için toka çıkarıldı.';
 return '';
}
