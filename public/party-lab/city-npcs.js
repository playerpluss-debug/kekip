/* City social life: single stationary tutorial guide, no quests, purchases or rewards. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityNPCs=api;})(globalThis,()=>{
 'use strict';
 const topics=[
 {id:'welcome',icon:'rocket',label:'Başlangıç',title:'Şehirde ilk adımların',intro:'Kendi hikâyeni başlat. Bu dört özellik şehre alışmanı kolaylaştıracak.',cards:[
 ['wheel','Hareket ve ifadeler','Z tuşuyla hareket çarkını aç; el salla, alkışla veya dans et. Mobilde iki parmakla kısa dokun.','Z'],
 ['deed','Ev kiralama','Sahipsiz konutun tapusuna tıkla. 7 günlük kira koşullarını ve KC ücretini incele.','7 GÜN'],
 ['room','Evi dekore etme','Kiraladığın evde mobilyaları yerleştir, duvarları ve zemini kendi tarzına göre düzenle.'],
 ['closet','Gardırop ve tarz','Gardırobunda sahip olduğun kıyafetleri, saçları ve aksesuarları seç; kombinini kaydet.']
 ],tip:'İstediğin zaman yanıma gelerek bu rehberi tekrar açabilirsin.'},
 {id:'home',icon:'home',label:'Ev ve Tarz',title:'Şehrin içinde kendi alanın',intro:'Evini, kombinini ve yaşam alanını kişiselleştir.',cards:[
 ['deed','Tapu ve sahiplik','Boş evin tapusundan 7 günlüğüne kirala. Aynı anda yalnızca bir aktif evin olabilir.','7 GÜN'],
 ['room','Dekorasyon atölyesi','Evin içindeki düzenleme araçlarıyla mobilya taşı, döndür ve kaplamaları değiştir. Kaydetmeyi unutma.'],
 ['closet','Gardırop ve mağaza','Gardıropta envanterindeki ürünleri kullan. Yeni ürünler için şehir mağazasını ziyaret et.'],
 ['clock','Kira yönetimi','Kalan süreyi evindeki kira panelinden takip et. Kiranı uzatabilir veya evi bırakabilirsin.']
 ],tip:'Kiran biterse kaydedilmiş dekorasyon arşivde kalır. Aynı evi yeniden kiraladığında düzenin geri gelir; farklı kiracı temiz evle başlar.'},
 {id:'social',icon:'people',label:'Sosyallik',title:'Arkadaşlarınla şehri paylaş',intro:'Çevrimiçi şehirde tanış, konuş ve birlikte vakit geçir.',cards:[
 ['chat','Yakın sohbet','Enter ile sohbeti aç. Yakın mesajların çevrendeki oyunculara görünür; konuşma baloncukları da çıkar.','ENTER'],
 ['people','Arkadaşlar','Arkadaşlar panelinde kullanıcı adıyla ara, istek gönder veya gelen istekleri yönet.'],
 ['mail','Genel ve özel sohbet','Genel kanal şehir oturumuna ulaşır. Özel mesaj için alıcıyı seç; kişisel bilgilerini paylaşma.'],
 ['wheel','Sosyal hareketler','Z ile çarkı aç, bir hareket seç. Yürümeye başlayınca animasyon sona erer.','Z']
 ],tip:'Sosyal hareketler çevrimiçi, desteklenen karakter modunda kullanılabilir; bazı aktiviteler sırasında kapalıdır.'},
 {id:'tips',icon:'bulb',label:'Şehir İpuçları',title:'Şehri rahatça keşfet',intro:'Kontrolleri öğren, yolunu bul ve şehirdeki etkinlikleri keşfet.',cards:[
 ['keys','Hareket kontrolleri','WASD veya yön tuşlarıyla yürü. Shift koşar, Space zıplatır (desteklenen modda). Mobilde yön kontrolünü kullan.','WASD'],
 ['map','Harita ve rota','Mini haritayı genişlet, hedefini seç ve Rotayı göster düğmesine dokun. Çizgiyi kendin takip et.'],
 ['fish','Balıkçılık','Balıkçıdan olta ve yem al. Gölet veya deniz kıyısında olta at; mini oyundaki göstergeleri izle.'],
 ['door','Mekânlara giriş','Kapıya yaklaş, E ile etkileş. Balıkçıda balıklarını satabilir, mağazada ürünleri inceleyebilirsin.','E']
 ],tip:'Bir panel açıkken karakterin hareketi durur. Mobilde ekrandaki etkileşim düğmesini kullan.'}
 ];
 const iconPaths={
 rocket:'<path d="M23 29c4-10 13-17 25-17 0 12-7 21-17 25l-8-8Z"/><circle cx="38" cy="22" r="4"/><path d="m23 29-10 2-3 10 13-4m8 0-2 11-10 3 4-14M17 44l-7 7"/>',
 home:'<path d="m9 29 23-18 23 18M15 26v25h34V26M26 51V36h12v15"/>',
 people:'<circle cx="32" cy="20" r="8"/><path d="M17 50v-5a15 15 0 0 1 30 0v5M13 18a6 6 0 1 0 0 12m38-12a6 6 0 1 1 0 12M7 47v-5a10 10 0 0 1 9-10m41 15v-5a10 10 0 0 0-9-10"/>',
 bulb:'<path d="M23 44c0-7-10-10-10-23a19 19 0 1 1 38 0c0 13-10 16-10 23ZM24 50h16m-12 6h8M32 5V1M7 14 2 10m55 4 5-4"/>',
 wheel:'<circle cx="32" cy="32" r="27" fill="#7447a4" fill-opacity=".35"/><path d="M32 5v13m0 28v13M5 32h13m28 0h13M13 13l9 9m20 20 9 9m0-38-9 9M22 42l-9 9" stroke="#c2a3ee" stroke-opacity=".7"/><circle cx="32" cy="32" r="13" fill="#cfa7fc"/><path d="M28 29h.1m8 0h.1m-9 7q5 5 10 0" stroke="#4c2d72"/><path d="m30 10 2 3 2-3m-23 21 3-2 1 4m35-3 3 2-3 2m-18 15 2 3 2-3"/>',
 deed:'<path d="M16 9v47m32-47v47" stroke="#e5b88f" stroke-width="5"/><rect x="11" y="14" width="43" height="30" rx="4" fill="#d6ad87" stroke="#f2cfae"/><rect x="15" y="18" width="35" height="22" rx="2" fill="#fff0d4" stroke="#b68b77"/><path d="m23 30 9-8 9 8m-15-2v8h12v-8" stroke="#8b5571"/><path d="M9 56h48" stroke="#9c78c4"/>',
 room:'<path d="M7 47h50v9H7z" fill="#9d7dc5"/><rect x="15" y="27" width="36" height="22" rx="7" fill="#ad8bd2"/><rect x="10" y="35" width="45" height="14" rx="5" fill="#7954a1"/><path d="M18 50v4m29-4v4M8 24V8h13l4 12H4Zm47 4V7m-6 3 6-3 5 3" stroke="#f4d4a4"/><rect x="31" y="10" width="17" height="10" rx="2" fill="#d5a9f5"/><path d="M32 33v9" stroke="#d9bdeb"/>',
 closet:'<rect x="12" y="5" width="40" height="54" rx="5" fill="#67468b"/><path d="M17 15h30v30H17zm0 34h30v6H17zm15-34v5m0 0-10 6h20l-10-6" stroke="#f0cfad"/><path d="m27 26-6 5 4 6 3-2v9h8v-9l3 2 4-6-6-5Z" fill="#c49aee" stroke="#e9cdfc"/>',
 clock:'<circle cx="32" cy="33" r="23" fill="#734c9a"/><path d="M32 18v16l11 6M25 6h14" stroke="#f5d7a6"/>',
 chat:'<path d="M7 10h40a9 9 0 0 1 9 9v20a9 9 0 0 1-9 9H22L9 57V47a9 9 0 0 1-5-8V19a9 9 0 0 1 3-9Z" fill="#8156b0"/><path d="M17 24h25M17 33h18" stroke="#f2ddff"/>',
 mail:'<rect x="6" y="15" width="52" height="36" rx="6" fill="#845ab3"/><path d="m8 19 24 19 24-19" stroke="#f0d6ff"/><path d="m8 47 17-15m31 15L39 32" stroke="#bfa1e9"/>',
 keys:'<g fill="#724e9c"><rect x="23" y="8" width="18" height="18" rx="4"/><rect x="3" y="28" width="18" height="18" rx="4"/><rect x="23" y="28" width="18" height="18" rx="4"/><rect x="43" y="28" width="18" height="18" rx="4"/></g><path d="m28 13 2 8 2-4 2 4 2-8M8 41l4-8 4 8m-7-3h6m14-3h6l-6 6h6m13-6h3a4 4 0 0 1 0 8h-3Z" stroke="#f3dcff" stroke-width="1.7"/>',
 map:'<path d="m6 15 17-7 18 8 17-8v42l-17 8-18-8-17 8Z" fill="#7955a0"/><path d="M23 8v42m18-34v42M10 42l11-11 12 7 15-16" stroke="#e8c5f2" stroke-dasharray="3 4"/><circle cx="48" cy="21" r="5" fill="#ffe1ad"/>',
 fish:'<path d="M7 36q16-25 36-6l12-10v27L43 37Q23 56 7 36Z" fill="#a7c4d6" stroke="#e1d8f5"/><circle cx="18" cy="34" r="2" fill="#4c396a"/><path d="M4 54q7-5 14 0t14 0 14 0 14 0M30 7q20 0 20 15" stroke="#a9c8e7"/>',
 door:'<path d="M14 56V9h37v47M19 56V15l26 5v36Z" fill="#986fb7"/><path d="M34 38h3M9 56h47" stroke="#f3d3a6"/>'
 };
 function illustration(doc,kind,small=false){const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','#e9d7fc');svg.setAttribute('stroke-width',small?'3.5':'2.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.innerHTML=iconPaths[kind]||iconPaths.bulb;return svg}
 const sites=[{id:'welcome',name:'Şehir Rehberi',character:'city-guide',x:14.5,y:16.5,yaw:Math.PI/4,topics}];
 let revision=null,worldRef=null,actors=[];
 function list(world){
  if(!world||world.sceneId!=='city')return [];
  if(world!==worldRef||revision!==world.spatialRevision){worldRef=world;revision=world.spatialRevision;actors=sites.filter(s=>world.free(s.x,s.y)).map(s=>({id:'@npc:'+s.id,kind:'remoteActor',npc:true,x:s.x,y:s.y,site:s,state:{id:'@npc:'+s.id,name:s.name,character:s.character,mode:'idle',avatar22:{angle:s.yaw}},motion22:{angle:s.yaw,phase:0,mode:'idle',dir:'front'}}));}
  return actors;
 }
 function nearby(world,p){
  let best=null,distance=1.45;
  for(const a of list(world)){const d=Math.hypot(p.x-a.x,p.y-a.y);if(d<=distance){best=a;distance=d;}}
  return best?{id:best.id,kind:'socialNpc',action:'npcTalk',entry:{x:best.x,y:best.y},site:best.site}:null;
 }
 function create({doc=document,stopMovement=()=>{}}={}){
  const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(text,cls)=>{const n=el('button',text,cls);n.type='button';return n;};
  const style=el('style');style.textContent=`
  #cityNpcDialog{width:min(1000px,calc(100vw - 32px));max-height:calc(100dvh - 28px);box-sizing:border-box;margin:auto;padding:0;overflow:auto;scrollbar-width:thin;scrollbar-color:#aa82db #342344;border:1px solid #cda6f9a0;border-radius:26px;background:radial-gradient(ellipse at 85% 0%,#63438f 0%,transparent 45%),linear-gradient(145deg,#38254f,#251a38 65%,#402859);color:#faf3ff;font:14px system-ui,sans-serif;box-shadow:0 0 0 3px #af86e51f,0 0 35px #b681ec33,0 30px 90px #0c0818b8;color-scheme:dark}
  #cityNpcDialog::backdrop{background:#130c24a8;backdrop-filter:blur(3px)}
  #cityNpcDialog *{box-sizing:border-box}#cityNpcDialog button{font:inherit;cursor:pointer;color:inherit;border:0;margin:0}#cityNpcDialog button:focus-visible{outline:2px solid #f7d9ff;outline-offset:3px}#cityNpcDialog button:disabled{opacity:.42;cursor:default}#cityNpcDialog h2,#cityNpcDialog h3,#cityNpcDialog p{margin:0}
  #cityNpcDialog .guide-head{display:flex;align-items:center;position:relative;gap:24px;min-height:126px;padding:18px 25px 18px 22px;overflow:hidden;background:radial-gradient(ellipse at 15% 50%,#aa73df36,transparent 46%),linear-gradient(115deg,#38264f80,#6c489b40);border-bottom:1px solid #c9a4fa25}
  #cityNpcDialog .guide-skyline{position:absolute;right:0;bottom:0;width:240px;height:108px;opacity:.19;pointer-events:none;color:#d7a6ff}
  #cityNpcDialog .guide-avatar{position:relative;flex:0 0 96px;height:96px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 50% 32%,#b78ce6,#583878 70%);border:2px solid #ddbdffa8;box-shadow:0 0 24px #b787f34d,inset 0 0 17px #edc4ff36;overflow:hidden}
  #cityNpcDialog .guide-avatar>svg{width:52px;height:52px;opacity:.8}#cityNpcDialog .guide-avatar canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}#cityNpcDialog .guide-avatar canvas[hidden]{display:none}
  #cityNpcDialog .guide-headcopy{position:relative;flex:1;min-width:0}#cityNpcDialog .guide-overline{font-size:10px;font-weight:750;color:#d5b6f5;letter-spacing:1.7px;margin-bottom:5px}
  #cityNpcDialog h2{font-size:clamp(24px,3vw,36px);line-height:1.12;font-weight:760;letter-spacing:-1.2px;text-shadow:0 2px 16px #d4a9fc40}#cityNpcDialog .guide-subtitle{margin-top:7px;font-size:14px;line-height:1.4;color:#e2d2ee}
  #cityNpcDialog #cityNpcClose{position:relative;align-self:flex-start;display:grid;place-items:center;flex:0 0 36px;width:36px;height:36px;font-size:25px;line-height:1;border-radius:50%;background:#3a265ba6;border:1px solid #d4b2f47a;box-shadow:inset 0 1px 0 #f3d8ff20}
  #cityNpcDialog .guide-body{padding:14px 22px 0}
  #cityNpcDialog .guide-nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
  #cityNpcDialog .guide-tab{position:relative;display:flex;align-items:center;justify-content:center;gap:9px;min-height:50px;padding:10px 8px;border:1px solid #bf9ce84d;border-radius:12px;background:linear-gradient(160deg,#6a4b8d,#493461);box-shadow:inset 0 1px 0 #edd6ff20,0 3px 8px #160c2926;font-size:13px;font-weight:680;text-align:center;transition:background .15s,border-color .15s,box-shadow .15s}
  #cityNpcDialog .guide-tab svg{width:23px;height:23px;flex:0 0 23px}#cityNpcDialog .guide-tab:hover{background:#7b52a0}#cityNpcDialog .guide-tab[aria-pressed=true]{background:linear-gradient(145deg,#b579e4,#8050bf);border-color:#e1c2ff;box-shadow:0 0 15px #b67aeb50,inset 0 1px 2px #f9ddff5e}#cityNpcDialog .guide-tab[aria-pressed=true]:after{content:'';position:absolute;bottom:-4px;left:calc(50% - 3px);width:6px;height:6px;background:#e5c3ff;transform:rotate(45deg);box-shadow:0 0 8px #e6b8ff}
  #cityNpcDialog .guide-content{padding:16px 0 14px;min-width:0}#cityNpcDialog .guide-topicline{color:#d5b5f4;font-size:10px;font-weight:750;letter-spacing:1.15px;text-transform:uppercase}#cityNpcDialog h3{font-size:20px;font-weight:730;letter-spacing:-.45px;line-height:1.2;margin-top:4px}
  #cityNpcDialog .guide-intro{font-size:12px;line-height:1.5;color:#dcd0e8;margin-top:4px;margin-bottom:13px}
  #cityNpcDialog .guide-steps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  #cityNpcDialog .guide-step{min-width:0;display:grid;grid-template-columns:88px minmax(0,1fr);align-items:center;gap:14px;min-height:113px;padding:12px 14px 12px 10px;border:1px solid #c8a4ee66;border-radius:16px;background:radial-gradient(ellipse at 0% 50%,#ab76d92b,transparent 60%),linear-gradient(135deg,#674b84a8,#49345e99);box-shadow:inset 0 1px 0 #f0d8ff20,0 4px 12px #160d2826}
  #cityNpcDialog .guide-illustration{position:relative;display:grid;place-items:center;height:82px;border-radius:12px;background:radial-gradient(ellipse,#b18adb26,transparent 72%)}#cityNpcDialog .guide-illustration svg{width:75px;height:75px;filter:drop-shadow(0 4px 3px #24133465)}#cityNpcDialog .guide-illustration kbd{position:absolute;right:-3px;bottom:-1px;padding:3px 6px;border:1px solid #d3b1f3a6;border-radius:6px;background:#513473;color:#fff3ff;font:700 10px system-ui;box-shadow:0 2px 4px #24133470}
  #cityNpcDialog .guide-step strong{display:block;font-size:15px;font-weight:730;letter-spacing:-.15px;margin-bottom:5px}#cityNpcDialog .guide-step p{font-size:12px;line-height:1.48;color:#e8dcf3;overflow-wrap:anywhere}
  #cityNpcDialog .guide-tip{display:flex;align-items:flex-start;gap:8px;margin-top:12px;padding:10px 12px;border-radius:11px;background:#322241a3;border:1px solid #cda5ed29;color:#e1d2ef;font-size:11.5px;line-height:1.45}#cityNpcDialog .guide-tip b{color:#e6bf89;white-space:nowrap}
  #cityNpcDialog .guide-foot{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 22px 16px;border-top:1px solid #c9a8eb30;background:linear-gradient(135deg,#3e2b55,#42295d);z-index:2;box-shadow:0 -4px 12px #21132f30}
  #cityNpcDialog .guide-progress{display:flex;align-items:center;gap:11px;min-width:0}#cityNpcDialog .guide-count{font-size:12px;font-weight:700;color:#e4cfef;white-space:nowrap}#cityNpcDialog .guide-dots{display:flex;align-items:center;gap:7px}#cityNpcDialog .guide-dot{width:8px;height:8px;display:block;background:#806498;border-radius:50%;border:1px solid #cba5ee65}#cityNpcDialog .guide-dot.active{background:#f4dfff;box-shadow:0 0 9px #dbb3ff}#cityNpcDialog .guide-actions{display:flex;align-items:center;gap:8px}
  #cityNpcDialog .guide-action{display:grid;place-items:center;min-height:42px;padding:9px 17px;border-radius:22px;background:#70548e;border:1px solid #caace97a;box-shadow:inset 0 1px 0 #f6dcff22;font-size:13px;font-weight:700;white-space:nowrap}#cityNpcDialog .guide-action.primary{background:linear-gradient(145deg,#c48af3,#9158cc);border-color:#efd0ff;box-shadow:0 0 17px #b27be552,inset 0 1px 2px #fff3ff55;color:#fff}
  @media(max-width:640px){#cityNpcDialog{width:calc(100vw - 16px);max-height:calc(100dvh - 16px);border-radius:18px}#cityNpcDialog .guide-head{padding:12px;min-height:84px;gap:11px}#cityNpcDialog .guide-avatar{flex-basis:64px;height:64px}#cityNpcDialog .guide-avatar>svg{width:36px;height:36px}#cityNpcDialog h2{font-size:23px;letter-spacing:-.6px}#cityNpcDialog .guide-subtitle{font-size:11px;margin-top:4px}#cityNpcDialog .guide-overline{font-size:9px;letter-spacing:1px;margin-bottom:3px}#cityNpcDialog #cityNpcClose{flex-basis:32px;width:32px;height:32px;font-size:21px}#cityNpcDialog .guide-body{padding:10px 10px 0}#cityNpcDialog .guide-nav{gap:5px}#cityNpcDialog .guide-tab{flex-direction:column;min-height:57px;padding:5px 3px;gap:4px;font-size:10px;border-radius:9px}#cityNpcDialog .guide-tab svg{width:20px;height:20px;flex-basis:20px}#cityNpcDialog .guide-content{padding:12px 0 9px}#cityNpcDialog h3{font-size:17px}#cityNpcDialog .guide-intro{font-size:11px;margin-bottom:8px}#cityNpcDialog .guide-steps{grid-template-columns:1fr;gap:7px}#cityNpcDialog .guide-step{grid-template-columns:57px minmax(0,1fr);min-height:75px;gap:10px;padding:7px 9px}#cityNpcDialog .guide-illustration{height:57px}#cityNpcDialog .guide-illustration svg{width:54px;height:54px}#cityNpcDialog .guide-step strong{font-size:13px;margin-bottom:3px}#cityNpcDialog .guide-step p{font-size:11px;line-height:1.4}#cityNpcDialog .guide-tip{font-size:10.5px;margin-top:7px;padding:7px 9px}#cityNpcDialog .guide-foot{padding:9px 10px;gap:6px}#cityNpcDialog .guide-progress{gap:6px}#cityNpcDialog .guide-dots{gap:4px}#cityNpcDialog .guide-dot{width:6px;height:6px}#cityNpcDialog .guide-count{font-size:10px}#cityNpcDialog .guide-actions{gap:5px}#cityNpcDialog .guide-action{min-height:38px;font-size:11px;padding:7px 11px}}
  @media(max-width:350px){#cityNpcDialog .guide-dots{display:none}#cityNpcDialog .guide-action{padding:7px 9px}}@media(prefers-reduced-motion:reduce){#cityNpcDialog *{transition:none!important}}
  `;doc.head.append(style);
  const dialog=el('dialog');dialog.id='cityNpcDialog';dialog.setAttribute('aria-labelledby','cityNpcName');
  const header=el('div',undefined,'guide-head'),avatar=el('div',undefined,'guide-avatar');avatar.setAttribute('aria-hidden','true');avatar.append(illustration(doc,'bulb'));
  const portrait=el('canvas');portrait.width=portrait.height=192;portrait.hidden=true;avatar.append(portrait);
  const skyline=el('div',undefined,'guide-skyline');skyline.setAttribute('aria-hidden','true');skyline.innerHTML='<svg viewBox="0 0 240 108" fill="currentColor"><path d="M0 108V81h20V67h14v41h10V45h10V28h4v17h10v63h10V76h19v32h9V40h14V24h7V9h4v15h7v16h14v68h8V61h20v47h8V36h11V22h5v14h11v72h10V69h15v39Z"/></svg>';header.append(skyline);
  const headcopy=el('div',undefined,'guide-headcopy'),heading=el('h2','Şehir Rehberi');heading.id='cityNpcName';
  headcopy.append(el('p','KEKIP CITY / REHBER','guide-overline'),heading,el('p','KEKIP City’ye hoş geldin! Şehre alışman için buradayım.','guide-subtitle'));
  const close=button('×');close.id='cityNpcClose';close.setAttribute('aria-label','Rehberi kapat');close.onclick=()=>dialog.close();header.append(avatar,headcopy,close);
  const body=el('div',undefined,'guide-body'),options=el('nav',undefined,'guide-nav');options.id='cityNpcOptions';options.setAttribute('aria-label','Rehber konuları');
  const panel=el('section',undefined,'guide-content');panel.id='cityNpcContent';panel.setAttribute('aria-live','polite');body.append(options,panel);
  const footer=el('div',undefined,'guide-foot'),progress=el('div',undefined,'guide-progress'),count=el('span',undefined,'guide-count'),dots=el('div',undefined,'guide-dots'),actions=el('div',undefined,'guide-actions');dots.setAttribute('aria-hidden','true');progress.append(count,dots);
  const back=button('←','guide-action');back.setAttribute('aria-label','Önceki sekme');const done=button('✓ Anladım','guide-action'),next=button('Sonraki →','guide-action primary');actions.append(back,done,next);footer.append(progress,actions);
  dialog.append(header,body,footer);doc.body.append(dialog);
  dialog.addEventListener('keydown',e=>e.stopPropagation());dialog.addEventListener('keyup',e=>e.stopPropagation());dialog.addEventListener('close',stopMovement);
  let index=0;const buttons=[],indicators=[];
  function select(i){
   index=Math.max(0,Math.min(topics.length-1,i));const topic=topics[index];buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)));indicators.forEach((dot,j)=>dot.classList.toggle('active',j===index));
   const topicline=el('div',String(index+1).padStart(2,'0')+' / '+topic.label,'guide-topicline');
   panel.replaceChildren(topicline,el('h3',topic.title),el('p',topic.intro,'guide-intro'));
   const cards=el('div',undefined,'guide-steps');
   topic.cards.forEach(([kind,label,text,key])=>{const card=el('article',undefined,'guide-step'),art=el('div',undefined,'guide-illustration'),copy=el('div');art.append(illustration(doc,kind));if(key)art.append(el('kbd',key));copy.append(el('strong',label),el('p',text));card.append(art,copy);cards.append(card)});panel.append(cards);
   const tip=el('div',undefined,'guide-tip');tip.append(el('b','İpucu'),el('span',topic.tip));panel.append(tip);
   count.textContent=(index+1)+' / '+topics.length;back.disabled=index===0;next.textContent=index===topics.length-1?'Şehre dön':'Sonraki →';dialog.scrollTop=0;
  }
  topics.forEach((t,i)=>{const b=button(undefined,'guide-tab');b.setAttribute('aria-controls',panel.id);b.append(illustration(doc,t.icon,true),el('span',t.label));b.onclick=()=>select(i);buttons.push(b);options.append(b);const dot=el('span',undefined,'guide-dot');indicators.push(dot);dots.append(dot)});
  back.onclick=()=>select(index-1);done.onclick=()=>dialog.close();next.onclick=()=>index===topics.length-1?dialog.close():select(index+1);
  function open(target){const s=target?.site;if(!s||!sites.includes(s)||dialog.open||doc.querySelector('dialog[open]'))return false;stopMovement();select(0);dialog.showModal();const model=globalThis.CityGuideModel;if(model){const paint=()=>{if(model.drawPortrait?.(portrait)){portrait.hidden=false;avatar.querySelector('svg').style.display='none'}};paint();if(portrait.hidden)Promise.resolve(model.prepare()).then(paint).catch(()=>{});}return true;}
  select(0);return {open,get active(){return dialog.open;}};
 }
 function drawMarker(g,x,y,zoom,name){
  g.save();g.textAlign='center';g.textBaseline='middle';g.font='600 12px system-ui';const w=Math.max(76,g.measureText(name).width+20),top=y-55*zoom;
  g.fillStyle='#281e3aee';g.strokeStyle='#c9b1f6';g.lineWidth=1;g.beginPath();g.roundRect(x-w/2,top-15,w,30,9);g.fill();g.stroke();
  g.fillStyle='#f5eeff';g.fillText(name,x,top);g.beginPath();g.moveTo(x-5,top+15);g.lineTo(x,top+22);g.lineTo(x+5,top+15);g.fillStyle='#c9b1f6';g.fill();g.restore();
 }
 return {list,nearby,create,sites,topics,drawMarker};
});
