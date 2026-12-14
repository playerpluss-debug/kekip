/* City social life: single stationary tutorial guide, no quests, purchases or rewards. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityNPCs=api;})(globalThis,()=>{
 'use strict';
 const topics=[
  {
    "id": "welcome",
    "icon": "✦",
    "label": "İlk adımlar",
    "sub": "Şehre hoş geldin",
    "title": "Kendi şehir hikâyeni başlat",
    "intro": "KEKIP City, arkadaşlarınla buluşabileceğin ve kendi tarzını oluşturabileceğin ortak bir şehir. Ne yapmak istediğini sen seçersin.",
    "steps": [
      [
        "Şehri keşfet",
        "Sokakları, göleti, sahili ve açık alanları dolaş."
      ],
      [
        "Mekânları tanı",
        "Bir kapıya yaklaşınca ekranda etkileşim seçeneği belirir."
      ],
      [
        "Arkadaşlarınla buluş",
        "Çevrimiçi şehirde diğer oyuncuları görebilir ve sohbet edebilirsin."
      ]
    ],
    "tip": "Bir şeyi merak ettiğinde tekrar yanıma gelebilirsin."
  },
  {
    "id": "controls",
    "icon": "↔",
    "label": "Kontroller",
    "sub": "Yürü, koş, etkileş",
    "title": "Şehirde hareket et",
    "intro": "Karakterini klavyeden veya ekrandaki mobil kontrollerden yönet. Yaklaşmadan etkileşime giremezsin.",
    "keys": [
      [
        "W A S D / ↑ ↓ ← →",
        "Hareket"
      ],
      [
        "E",
        "Etkileşim"
      ],
      [
        "Space",
        "Zıplama (desteklenen karakter modu)"
      ],
      [
        "Enter",
        "Sohbet (çevrimiçi)"
      ]
    ],
    "steps": [
      [
        "Koşma",
        "Shift tuşunu basılı tutarak koş; bıraktığında yürümeye dön."
      ],
      [
        "Mobilde",
        "Yön kontrolüyle yürü; ekrandaki etkileşim seçeneğini kullan. Koşma ve zıplama için klavye gerekir."
      ]
    ],
    "tip": "Bir panel açıkken karakter hareketi durur."
  },
  {
    "id": "map",
    "icon": "⌖",
    "label": "Harita",
    "sub": "Yolunu kolayca bul",
    "title": "Bir hedef seç, yolu izle",
    "intro": "Mini haritadan bulunduğun bölgeyi takip et. Büyük şehir haritasını açarak önemli mekânları seçebilirsin.",
    "steps": [
      [
        "Haritayı aç",
        "Mini haritanın yanındaki genişletme düğmesine dokun."
      ],
      [
        "Bir mekân seç",
        "Listeden hedefi seç ve Rotayı göster düğmesine bas."
      ],
      [
        "Güzergâhı izle",
        "Mini haritadaki çizgiyi takip et. Hedefe ulaşınca rota kapanır."
      ]
    ],
    "tip": "Rota yalnızca yol gösterir; karakterini sen kontrol edersin."
  },
  {
    "id": "chat",
    "icon": "◌",
    "label": "Sohbet",
    "sub": "Yakın, genel ve özel",
    "title": "Arkadaşlarınla konuş",
    "intro": "Çevrimiçi şehirde Enter tuşuyla ya da Sohbet düğmesiyle mesaj panelini aç.",
    "steps": [
      [
        "Yakın",
        "Yakınındaki oyuncular mesajını görür; karakterinin üzerinde baloncuk çıkar."
      ],
      [
        "Genel",
        "Aynı şehir oturumundaki oyuncularla, farklı mekânlarda olsan bile konuş."
      ],
      [
        "Özel",
        "Alıcıyı seçip yalnızca o oyuncuya mesaj gönder."
      ]
    ],
    "tip": "Mesaj geçmişi oturumla sınırlıdır; özel bilgilerini paylaşma."
  },
  {
    "id": "friends",
    "icon": "♡",
    "label": "Arkadaşlar",
    "sub": "Yeni dostlar edin",
    "title": "Arkadaş listeni oluştur",
    "intro": "Arkadaşlar paneli mevcut KEKIP hesabındaki arkadaşlık sistemini kullanır.",
    "steps": [
      [
        "Oyuncu ara",
        "Kullanıcı adını girerek oyuncuyu bul."
      ],
      [
        "İstek gönder",
        "Ekle düğmesine bas. Karşı taraf kabul edince arkadaş olursunuz."
      ],
      [
        "İstekleri yönet",
        "Gelen istekleri kabul et veya reddet; listenden arkadaşlarını yönet."
      ]
    ],
    "tip": "Çevrimiçi durum bilgisi oyuncuların gizlilik ayarlarına bağlıdır."
  },
  {
    "id": "emotes",
    "icon": "☺",
    "label": "Sosyal hareketler",
    "sub": "Duygularını göster",
    "title": "Kelimeler olmadan selamlaş",
    "intro": "Çevrimiçi şehirde desteklenen 3D karakterlerle sosyal hareketler yapabilirsin.",
    "steps": [
      [
        "Hareket menüsünü aç",
        "Z tuşuyla hareket çarkını aç. Mobilde oyun alanına iki parmakla kısa dokun."
      ],
      [
        "Bir hareket seç",
        "El salla, alkışla, sevin veya dans et."
      ],
      [
        "Yürümeye devam et",
        "Hareket etmeye başladığında sosyal animasyon sona erer."
      ]
    ],
    "tip": "Bir aktivite sırasında sosyal hareket başlatılamayabilir."
  },
  {
    "id": "fish",
    "icon": "≈",
    "label": "Balıkçılık",
    "sub": "Olta ve ekipman",
    "title": "Gölette ve sahilde balık tut",
    "intro": "Uygun su kıyısına yaklaştığında balıkçılık etkileşimi görünür.",
    "steps": [
      [
        "Hazırlan",
        "Balıkçı dükkânından olta ve yem seçeneklerine bak."
      ],
      [
        "Olta at",
        "Su kıyısındaki etkileşim seçeneğini kullan ve ekrandaki balıkçılık yönergelerini izle."
      ],
      [
        "Balıklarını değerlendir",
        "Envanterindeki balıkları incele; balıkçı dükkânında satış seçeneklerine bak."
      ]
    ],
    "tip": "Balık tutarken mini oyundaki göstergeleri dikkatle takip et."
  },
  {
    "id": "home",
    "icon": "⌂",
    "label": "Ev ve tarz",
    "sub": "Evini ve avatarını kişiselleştir",
    "title": "Şehri kendi tarzınla yaşa",
    "intro": "Sahipsiz bir evin tapusundan haftalık kiralama yapabilir, evini dekore edebilir ve gardırobunu kullanabilirsin.",
    "steps": [
      [
        "Ev kirala",
        "Sahipsiz konutun tapusuna tıkla veya girişinde E tuşuna bas. Ücreti ve 7 günlük kiralama koşullarını incele."
      ],
      [
        "Gardırobu kullan",
        "Sahip olduğun ürünlerden kombinini oluştur."
      ],
      [
        "Mağazaya uğra",
        "Şehir mağazasına kapısından girerek mevcut ürünleri incele."
      ]
    ],
    "tip": "Kiran bitince kaydedilmiş dekorasyonun arşivde kalır. Aynı evi tekrar kiraladığında düzenin geri gelir."
  }
];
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
  const style=el('style');style.textContent=`
  #cityNpcDialog{width:min(860px,calc(100vw - 24px));max-height:calc(100dvh - 24px);box-sizing:border-box;padding:0;border:1px solid #b49bd963;border-radius:22px;background:#20192e;color:#f7f1ff;font:14px system-ui;box-shadow:0 24px 100px #0b0715b3;overflow:auto;color-scheme:dark}
  #cityNpcDialog::backdrop{background:#100a21b5;backdrop-filter:blur(4px)}
  #cityNpcDialog *{box-sizing:border-box} #cityNpcDialog button{font:inherit;cursor:pointer;color:inherit;text-align:left;background:none;border:0}
  #cityNpcDialog button:focus-visible{outline:2px solid #d8c1ff;outline-offset:2px}
  #cityNpcDialog .guide-head{display:flex;align-items:center;gap:14px;padding:21px 24px;background:radial-gradient(ellipse at 85% 0%,#7851af66,transparent 66%),linear-gradient(135deg,#39284e,#241b36);border-bottom:1px solid #c1a2ed26}
  #cityNpcDialog .guide-avatar{flex:0 0 48px;height:48px;border-radius:15px;background:linear-gradient(145deg,#bc9ef6,#6d44ad);color:white;display:grid;place-items:center;font-size:26px;box-shadow:0 6px 18px #160e2a50}
  #cityNpcDialog .guide-headcopy{flex:1;min-width:0}#cityNpcDialog .guide-overline{font-size:10px;font-weight:750;color:#d3baff;letter-spacing:1.5px;margin:0 0 4px}
  #cityNpcDialog h2,#cityNpcDialog h3,#cityNpcDialog p{margin:0}#cityNpcDialog h2{font-size:23px;letter-spacing:-.5px}#cityNpcDialog .guide-subtitle{font-size:12px;color:#c9b9db;margin-top:4px}
  #cityNpcDialog #cityNpcClose{width:36px;height:36px;border:1px solid #c9b1f644;border-radius:10px;font-size:23px;text-align:center;background:#291e3b80}
  #cityNpcDialog .guide-body{display:grid;grid-template-columns:226px minmax(0,1fr);min-height:440px}
  #cityNpcDialog .guide-nav{background:#241b34;padding:15px 12px;display:grid;gap:4px;align-content:start;border-right:1px solid #c9b1f61b}
  #cityNpcDialog .guide-navtitle{padding:2px 10px 8px;font-size:10px;letter-spacing:1px;color:#c2acd9;font-weight:700}
  #cityNpcDialog .guide-tab{min-width:0;display:flex;gap:10px;align-items:center;border:1px solid transparent;border-radius:11px;min-height:48px;padding:7px 9px;transition:background .14s}
  #cityNpcDialog .guide-tab:hover{background:#49345b}
  #cityNpcDialog .guide-tab[aria-pressed=true]{background:#463264;border-color:#bb9aed70;box-shadow:inset 3px 0 #c5a3ff}
  #cityNpcDialog .guide-icon{flex:0 0 30px;height:30px;background:#3a2a50;border-radius:9px;display:grid;place-items:center;color:#dac5fc;font-size:19px;font-weight:600}
  #cityNpcDialog .guide-tab[aria-pressed=true] .guide-icon{background:#805ab8;color:#fff}
  #cityNpcDialog .guide-tabtext{min-width:0;display:flex;flex-direction:column;gap:2px}
  #cityNpcDialog .guide-tabtext strong{font-size:13px;font-weight:650;line-height:1.2}
  #cityNpcDialog .guide-tabtext small{font-size:10px;line-height:1.2;color:#c8b7db}
  #cityNpcDialog .guide-content{padding:24px 26px;display:flex;flex-direction:column;gap:15px;min-width:0;background:radial-gradient(ellipse at 100% 0%,#47305f44,transparent 65%)}
  #cityNpcDialog .guide-topicline{display:flex;align-items:center;gap:8px;color:#d4b9fd;font-size:10px;letter-spacing:1.15px;font-weight:750;text-transform:uppercase}
  #cityNpcDialog h3{font-size:24px;line-height:1.15;letter-spacing:-.6px}
  #cityNpcDialog .guide-intro{color:#d8cce6;line-height:1.65;font-size:13px}
  #cityNpcDialog .guide-steps{display:grid;gap:8px}
  #cityNpcDialog .guide-step{display:flex;align-items:flex-start;gap:11px;padding:10px 12px;border:1px solid #c1a2ed23;border-radius:12px;background:#30243f99}
  #cityNpcDialog .guide-num{display:grid;place-items:center;flex:0 0 26px;height:26px;border-radius:8px;background:#63468b;color:#f4eaff;font-weight:750;font-size:12px}
  #cityNpcDialog .guide-step strong{display:block;font-size:13px;margin-bottom:3px;color:#f5eeff}
  #cityNpcDialog .guide-step p{font-size:12px;color:#cbbbdc;line-height:1.45}
  #cityNpcDialog .guide-keys{display:grid;grid-template-columns:1fr 1fr;gap:7px}
  #cityNpcDialog .guide-key{padding:8px 10px;border:1px solid #c1a2ed28;border-radius:9px;background:#2a203a;display:flex;flex-direction:column;gap:5px}
  #cityNpcDialog kbd{font:600 12px system-ui;color:#e3ceff}#cityNpcDialog .guide-key small{font-size:11px;color:#cbbbdc}
  #cityNpcDialog .guide-tip{border-left:3px solid #b99aee;border-radius:0 9px 9px 0;background:#3b2b5066;padding:11px 12px;display:flex;gap:8px;color:#e0d1f1;font-size:12px;line-height:1.5}
  #cityNpcDialog .guide-tip b{color:#d4b9fd}
  #cityNpcDialog .guide-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 24px;border-top:1px solid #c9b1f620;background:#271e37}
  #cityNpcDialog .guide-count{font-size:11px;color:#c9b8dc}
  #cityNpcDialog .guide-actions{display:flex;gap:8px}#cityNpcDialog .guide-action{padding:10px 14px;border:1px solid #c9b1f644;border-radius:9px;background:#392b4d;font-size:12px;font-weight:650;text-align:center}
  #cityNpcDialog .guide-action.primary{background:#7952b8;border-color:#a180d6}#cityNpcDialog .guide-action:disabled{opacity:.4;cursor:default}
  @media(max-width:620px){#cityNpcDialog{width:calc(100vw - 16px);max-height:calc(100dvh - 16px);border-radius:16px}.guide-head{padding:14px!important}#cityNpcDialog .guide-avatar{flex-basis:40px;height:40px;font-size:22px}#cityNpcDialog h2{font-size:19px}#cityNpcDialog .guide-subtitle{font-size:11px}#cityNpcDialog .guide-body{grid-template-columns:1fr;min-height:0}#cityNpcDialog .guide-nav{grid-template-columns:repeat(4,minmax(0,1fr));padding:9px;gap:5px;border-right:0;border-bottom:1px solid #c9b1f620}#cityNpcDialog .guide-navtitle{grid-column:1/-1;padding:0 4px 3px}#cityNpcDialog .guide-tab{padding:5px 3px;gap:4px;flex-direction:column;text-align:center;min-height:51px;justify-content:center}#cityNpcDialog .guide-icon{flex-basis:22px;width:24px;height:22px;font-size:14px;border-radius:6px}#cityNpcDialog .guide-tabtext strong{font-size:10px}#cityNpcDialog .guide-tabtext small{display:none}#cityNpcDialog .guide-content{padding:15px;gap:11px}#cityNpcDialog h3{font-size:20px}#cityNpcDialog .guide-foot{padding:10px 13px}#cityNpcDialog .guide-step{padding:8px 10px}}
  @media(prefers-reduced-motion:reduce){#cityNpcDialog *{transition:none!important}}
  `;doc.head.append(style);
  const dialog=el('dialog');dialog.id='cityNpcDialog';dialog.setAttribute('aria-labelledby','cityNpcName');
  const header=el('div',undefined,'guide-head'),avatar=el('div','✦','guide-avatar');avatar.setAttribute('aria-hidden','true');
  const headcopy=el('div',undefined,'guide-headcopy'),heading=el('h2','Şehir Rehberi');heading.id='cityNpcName';
  headcopy.append(el('p','KEKIP CITY / REHBER','guide-overline'),heading,el('p','Şehirde ihtiyacın olan her şey burada.','guide-subtitle'));
  const close=el('button','×');close.id='cityNpcClose';close.type='button';close.setAttribute('aria-label','Rehberi kapat');close.onclick=()=>dialog.close();header.append(avatar,headcopy,close);
  const body=el('div',undefined,'guide-body'),options=el('nav',undefined,'guide-nav');options.id='cityNpcOptions';options.setAttribute('aria-label','Rehber konuları');
  const content=el('section',undefined,'guide-content');content.setAttribute('aria-live','polite');body.append(options,content);
  const footer=el('div',undefined,'guide-foot'),count=el('span',undefined,'guide-count'),actions=el('div',undefined,'guide-actions');
  const back=el('button','Önceki','guide-action'),next=el('button','Sonraki','guide-action primary');back.type=next.type='button';actions.append(back,next);footer.append(count,actions);
  dialog.append(header,body,footer);doc.body.append(dialog);
  dialog.addEventListener('keydown',e=>e.stopPropagation());dialog.addEventListener('keyup',e=>e.stopPropagation());dialog.addEventListener('close',stopMovement);
  let index=0;const buttons=[];
  function select(i){
   index=Math.max(0,Math.min(topics.length-1,i));const topic=topics[index];buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)));
   const topicline=el('div',String(index+1).padStart(2,'0')+' / '+topic.label,'guide-topicline');
   const title=el('h3',topic.title),intro=el('p',topic.intro,'guide-intro');content.replaceChildren(topicline,title,intro);
   if(topic.keys){const keys=el('div',undefined,'guide-keys');for(const [key,label] of topic.keys){const cell=el('div',undefined,'guide-key');cell.append(el('kbd',key),el('small',label));keys.append(cell);}content.append(keys);}
   const steps=el('div',undefined,'guide-steps');topic.steps.forEach(([label,text],j)=>{const step=el('div',undefined,'guide-step'),copy=el('div');copy.append(el('strong',label),el('p',text));step.append(el('span',String(j+1),'guide-num'),copy);steps.append(step);});content.append(steps);
   const tip=el('div',undefined,'guide-tip');tip.append(el('b','İpucu'),el('span',topic.tip));content.append(tip);
   count.textContent=(index+1)+' / '+topics.length+' konu';back.disabled=index===0;next.textContent=index===topics.length-1?'Şehre dön':'Sonraki';
  }
  options.append(el('div','KONU BAŞLIKLARI','guide-navtitle'));
  topics.forEach((t,i)=>{const b=el('button',undefined,'guide-tab');b.type='button';const icon=el('span',t.icon,'guide-icon'),copy=el('span',undefined,'guide-tabtext');icon.setAttribute('aria-hidden','true');copy.append(el('strong',t.label),el('small',t.sub));b.append(icon,copy);b.onclick=()=>select(i);buttons.push(b);options.append(b);});
  back.onclick=()=>select(index-1);next.onclick=()=>index===topics.length-1?dialog.close():select(index+1);
  function open(target){const s=target?.site;if(!s||!sites.includes(s)||dialog.open||doc.querySelector('dialog[open]'))return false;stopMovement();select(0);dialog.showModal();return true;}
  select(0);return {open,get active(){return dialog.open;}};
 }
 function drawMarker(g,x,y,zoom,name){
  g.save();g.textAlign='center';g.textBaseline='middle';g.font='600 12px system-ui';const w=Math.max(76,g.measureText(name).width+20),top=y-55*zoom;
  g.fillStyle='#281e3aee';g.strokeStyle='#c9b1f6';g.lineWidth=1;g.beginPath();g.roundRect(x-w/2,top-15,w,30,9);g.fill();g.stroke();
  g.fillStyle='#f5eeff';g.fillText(name,x,top);g.beginPath();g.moveTo(x-5,top+15);g.lineTo(x,top+22);g.lineTo(x+5,top+15);g.fillStyle='#c9b1f6';g.fill();g.restore();
 }
 return {list,nearby,create,sites,drawMarker};
});
