// Only explicitly enabled experimental pairs can coexist in preview.
// Keep the chosen hairstyle; never hide or deform it silently.
export function canPreviewHeadwear(hat,hairId='none'){
 return !hat||hat==='none'||hairId==='none'||(hat==='moonlight'&&hairId==='longNatural')||(hat==='neon'&&hairId==='ponyNatural')||(['guardian','street'].includes(hat)&&['naturalLayers','sideSweep','curlsPreview03'].includes(hairId));
}
export function reconcileHeadwear(look,hairId='none'){
 const next={...look},removed=[];
 if(!canPreviewHeadwear(next.hat,hairId)){next.hat='none';removed.push('hat');}
 if(next.hat&&next.hat!=='none'&&next.clip&&next.clip!=='none'){next.clip='none';removed.push('clip');}
 return {look:next,removed};
}
export function headwearNotice(removed){
 if(removed.includes('hat'))return 'Şapka/taç çıkarıldı: bu saçla uyumu henüz doğrulanmadı. Saçın korundu.';
 if(removed.includes('clip'))return 'Baş aksesuarı ile toka çakışmasını önlemek için toka çıkarıldı.';
 return '';
}
