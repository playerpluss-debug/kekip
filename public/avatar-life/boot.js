'use strict';
(async()=>{
 const el=document.querySelector('#onlineStatus'), main=document.querySelector('main');main.inert=true;
 el.textContent='KEKIP hesabı doğrulanıyor…';
 try{
  const r=await fetch('/api/account/avatar',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:'{}'});
  if(r.status===401||r.status===403){location.replace('/welcome.html');return;}
  if(!r.ok)throw Error('Hesap bilgisi alınamadı.');const data=await r.json();const character=data.appearance?.character;
  if(!['gece','golge'].includes(character)){location.replace('/avatar.html');return;}
  if(!/^[a-z0-9_]{3,24}$/.test(data.username))throw Error('Hesap doğrulanamadı.');
  let productNames={};try{const catalog=await fetch('/api/account/wardrobe',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({character,username:data.username})});if(catalog.ok){const c=await catalog.json();if(c.username===data.username)productNames=Object.fromEntries((c.collection?.items||[]).map(i=>[i.id,i.name]));}}catch{}
  const registryResponse=await fetch('motion-packs.json',{cache:'no-store'});if(!registryResponse.ok)throw Error('Hareket paketleri alınamadı.');const registry=await registryResponse.json();MotionRegistry.validate(registry);MotionPacks.init(registry);
  window.lifeAccount=Object.freeze({username:data.username,character,appearance:data.appearance,projection:LifeWardrobe.project(data.appearance,registry),productNames});document.querySelector('#playerName').value=data.username;
  if(typeof io!=='function')throw Error('Oda bağlantısı yüklenemedi.');
  for(const f of ['gece.js','gece-part2.js','gece-part3.js','golge-part1.js','golge-part2.js','golge-part3.js','golge-part4.js','golge-part5.js','golge-part6.js','golge-part7.js','furniture-532.js','room.js','online.js','engine.js'])await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=f;s.onload=resolve;s.onerror=()=>reject(Error(f+' yüklenemedi.'));document.head.append(s);});
  main.inert=false;el.textContent='Oda oluştur veya kodla katıl.';
 }catch(e){el.textContent=e.message+' Sayfayı yenile.';}
})();
