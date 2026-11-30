'use strict';
(function(root){
const raw={gece:`hair_double|Çift topuz|hair
hair_pony|Yüksek at kuyruğu|hair
hair_wave|Dalgalı açık saç|hair
hair_bob|Tokalı bob|hair
hair_bun|Dağınık topuz|hair
hair_short|Kısa ve katlı saç|hair
eye_original|Orijinal altın göz|eye
eye_round|Sevimli yuvarlak göz|eye
eye_sharp|Keskin bakış|eye
eye_almond|Çekik göz|eye
eye_sleepy|Uykulu göz|eye
eye_star|Parlak yıldızlı göz|eye
brow_original|Orijinal kaş|brow
brow_thin|İnce kaş|brow
brow_thick|Kalın kaş|brow
brow_arched|Kavisli kaş|brow
brow_straight|Düz kaş|brow
brow_sharp|Keskin kaş|brow
mouth_original|Doğal gülümseme|expression
mouth_happy|Mutlu|expression
mouth_sad|Üzgün|expression
mouth_angry|Kızgın|expression
mouth_surprised|Şaşkın|expression
mouth_shy|Utangaç|expression
top_heart|Pembe kalpli tişört|top
top_hoodie|Siyah kuru kafalı hoodie|top
top_star|Beyaz yıldızlı sweatshirt|top
top_sport|Siyah sportif atlet|top
top_bomber|Pembe bomber ceket|top
top_esports|Mor detaylı e-spor ceketi|top
bottom_cargo|Zincirli mavi kargo pantolon|bottom
bottom_tactical|Siyah taktik kargo pantolon|bottom
bottom_denim|Yırtık kot şort|bottom
bottom_pleat|Siyah pileli etek|bottom
bottom_plaid|Mor ekoseli etek|bottom
bottom_sport|Sportif siyah şort|bottom
shoe_classic|Siyah-beyaz sneaker|shoes
shoe_purple|Mor detaylı sneaker|shoes
shoe_boots|Kalın tabanlı bot|shoes
shoe_pink|Pembe spor ayakkabı|shoes
shoe_casual|Siyah günlük ayakkabı|shoes
shoe_platform|Platform ayakkabı|shoes
ear_hoop|Altın halka küpe|ear
ear_star|Gümüş yıldız küpe|ear
wrist_cuff|Pembe bileklik|wrist
wrist_studs|Siyah metal detaylı bileklik|wrist
retro_hair_ribbon_braid|Kurdeleli Taç Örgüsü|hair
retro_eye_pixel|Piksel Bakış V2|eye
retro_top_arcade|Arcade Kulübü|top
retro_bottom_wrap|Ritim Eteği|bottom
retro_shoes_high|Disko Adımı|shoes
retro_ear_cassette|Mini Kaset|ear
retro_wrist_pixel|Piksel Bilekliği|wrist
chest_ay_orgusu|Ay Örgüsü|hair
chest_ay_isigi|Ay Işığı Gözleri|eye
chest_hilal_kupe|Hilal Küpe|ear
chest_gece_ipegi|Gece İpeği|hair
chest_gece_muhafizi|Gece Muhafızı|top
chest_hilal_dansi|Hilal Dansı|bottom
chest_tutulma_gozleri|Tutulma Gözleri|eye
chest_goksel_zirh|Göksel Zırh|top
chest_yildiz_muhafizi|Yıldız Muhafızı|shoes
chest_ay_tutulmasi_set|Ay Tutulması Seti|set`,golge:`hair_original|Orijinal dağınık saç|hair
hair_short|Modern kısa saç|hair
hair_undercut|Undercut|hair
hair_side|Yana taranmış katlı saç|hair
hair_wavy|Dalgalı saç|hair
hair_slick|Arkaya taranmış saç|hair
eyes_original|Orijinal anime göz|eye
eyes_sharp|Keskin bakış|eye
eyes_round|Yuvarlak göz|eye
eyes_almond|Badem göz|eye
eyes_relaxed|Rahat bakış|eye
eyes_star|Yıldızlı parıltılı göz|eye
eyes_sleepy|Uykulu göz|eye
eyes_cheerful|Neşeli bakış|eye
eyebrows_original|Orijinal kaş|brow
eyebrows_straight|Kalın ve düz kaş|brow
eyebrows_thin|İnce yay kaş|brow
eyebrows_angle|Sert / kızgın kaş|brow
eyebrows_slit|Çift çentikli kaş|brow
eyebrows_natural|Gür dağınık kaş|brow
eyebrows_short|Kısa kompakt kaş|brow
eyebrows_asym|Şüpheci asimetrik kaş|brow
expression_original|Doğal gülümseme|expression
expression_happy|Mutlu|expression
expression_confident|Kendinden emin|expression
expression_angry|Kızgın|expression
expression_surprised|Şaşkın|expression
expression_shy|Utangaç|expression
expression_sad|Üzgün|expression
expression_serious|Ciddi|expression
top_default|Temel tişört|top
top_tee|Oversize tişört|top
top_hoodie|Mor detaylı hoodie|top
top_denim|Kot ceket|top
top_bomber|Bomber ceket|top
top_plaid|Ekoseli gömlek|top
top_esports|E-spor ceketi|top
bottom_default|Temel şort|bottom
bottom_tech|Siyah tokalı techwear|bottom
bottom_ripped|Buz mavisi yırtık baggy denim|bottom
bottom_pleats|Krem pileli wide leg|bottom
bottom_parachute|Bordo paraşüt pantolon|bottom
bottom_layered|Katmanlı asimetrik streetwear şort|bottom
bottom_utility|Haki manşetli utility pantolon|bottom
shoes_default|Temel siyah sneaker|shoes
shoes_chunky|Krem-mor chunky sneaker|shoes
shoes_retro|Retro basketbol sneaker|shoes
shoes_boots|Siyah combat bot|shoes
shoes_runner|Turkuaz koşu ayakkabısı|shoes
shoes_skate|Kahve süet skate|shoes
shoes_tech|Mor neon tech sneaker|shoes
glasses_round|İnce metal çerçeve|glasses
glasses_shade|Mor vizör güneş gözlüğü|glasses
ear_hoop|Gümüş halka küpe|ear
ear_stud|Mor kristal küpe|ear
neck_chain|Gümüş zincir kolye|neck
neck_pendant|Altın yıldırım kolye|neck
wrist_leather|Siyah deri bileklik|wrist
wrist_beads|Mor taş bileklik|wrist
retro_hair_curtain|Neon Samurai|hair
retro_eye_scan|Altın Bakış|eye
retro_top_track|Analog Yarışçı|top
retro_bottom_panel|Frekans Pantolonu|bottom
retro_shoes_court|Analog Court|shoes
retro_neck_token|Jeton Kolye|neck
retro_wrist_watch|Frekans Saati|wrist
chest_kuzgun|Kuzgun|hair
chest_buzul_gozleri|Buzul Gözleri|eye
chest_obsidyen_kolye|Obsidyen Kolye|neck
chest_gece_firtinasi|Gece Fırtınası|hair
chest_golge_avcisi|Gölge Avcısı|top
chest_taktik_pantolon|Taktik Pantolon|bottom
chest_kizil_tutulma|Kızıl Tutulma Gözleri|eye
chest_karanlik_zirh|Karanlık Zırh|top
chest_obsidyen_botlar|Obsidyen Botlar|shoes
chest_karanlik_hukumdar_set|Karanlık Hükümdar Seti|set`};
// Snapshot of current wardrobe-bridge mappings; not exact store artwork.
const maps={gece:{hair_wave:{hairStyles:2},hair_bob:{hairStyles:1},hair_short:{hairStyles:1},eye_original:{eyeStyles:0},eye_star:{eyeStyles:1},brow_original:{browStyles:0},brow_thin:{browStyles:1},brow_thick:{browStyles:2},mouth_original:{faceMoods:0},mouth_happy:{faceMoods:1},bottom_cargo:{bottomStyles:2,shorts:2},bottom_sport:{bottomStyles:1},shoe_classic:{shoeStyles:0},shoe_boots:{shoeStyles:2},wrist_cuff:{braceletStyles:2},wrist_studs:{braceletStyles:1}},golge:{hair_short:{hair:'short'},retro_hair_curtain:{hair:'curtain'},eyes_original:{eye:false},eyebrows_original:{brow:false},expression_original:{},top_default:{top:false},bottom_default:{bottom:false},shoes_default:{shoe:false}}};
// New 5.6.2 candidates: real catalog IDs, intentionally approximate geometry.
const newGece={
 top_heart:{topStyles:3,topFit:0,sleeveCuts:0,shirts:0},
 top_hoodie:{outerStyles:1,outerColors:3,zipModes:1},
 top_star:{topStyles:4,topFit:2,sleeveCuts:2,shirts:0},
 top_bomber:{outerStyles:2,outerColors:4,zipModes:1},
 top_esports:{outerStyles:2,outerColors:5,zipModes:1},
 bottom_tactical:{bottomStyles:2,bottomFit:1,shorts:0},
 bottom_denim:{bottomStyles:0,bottomFit:0,legCuts:0,shorts:2}
};
Object.assign(maps.gece,newGece,{bottom_cargo:{bottomStyles:2,bottomFit:1,shorts:2},shoe_boots:{shoeStyles:2,shoeColors:1}});
const notes={top_heart:'Kalp deseni mevcut tişört maskesine eklendi; mağaza tabanı birebir değil.',top_hoodie:'Kömür renkli kapüşonlu ve kuru kafa deseni; hazır kapüşon kalıbı.',top_star:'Yeni yıldız deseni, beyaz sweatshirt kalıbı.',top_bomber:'Pembe ceket; özgün bomber kesimi eksik.',top_esports:'Mor şeritli koyu ceket; özgün logo eksik.',bottom_tactical:'Koyu bol kargo; tokalar eksik.',bottom_denim:'Mavi şort; yırtık ayrıntıları eksik.',bottom_cargo:'Bol pantolon kalıbı; zincir detayı eksik.',shoe_boots:'Koyu bot kalıbı.'};
const newGolge={top_tee:{top:'tee'},top_hoodie:{top:'hoodie'},top_denim:{top:'denim'},top_bomber:{top:'bomber'},top_plaid:{top:'plaid'},top_esports:{top:'esports'},retro_top_track:{top:'track'},bottom_tech:{bottom:'tech'},bottom_ripped:{bottom:'ripped'},bottom_pleats:{bottom:'pleats'},bottom_parachute:{bottom:'parachute'},bottom_layered:{bottom:'layered'},bottom_utility:{bottom:'utility'},retro_bottom_panel:{bottom:'panel'},shoes_chunky:{shoe:'chunky'},shoes_retro:{shoe:'retro'},shoes_boots:{shoe:'boots'},shoes_runner:{shoe:'runner'},shoes_skate:{shoe:'skate'},shoes_tech:{shoe:'tech'},retro_shoes_court:{shoe:'court'}};
Object.assign(maps.golge,newGolge);
// 5.6.4: use native per-frame head anchors and explicit approximations.
const head564={gece:{hair_double:{hairStyles:3},hair_pony:{hairStyles:4},hair_bun:{hairStyles:5},hair_short:{hairStyles:6},eye_sharp:{eyeStyles:2,eyeColors:0},retro_eye_pixel:{eyeStyles:3,eyeColors:3},chest_ay_isigi:{eyeStyles:1,eyeColors:1},chest_tutulma_gozleri:{eyeStyles:2,eyeColors:3},brow_arched:{browStyles:3},brow_straight:{browStyles:4},brow_sharp:{browStyles:5},mouth_sad:{faceMoods:4},mouth_angry:{faceMoods:2},mouth_surprised:{faceMoods:5},mouth_shy:{faceMoods:6},wrist_cuff:{braceletStyles:4},wrist_studs:{braceletStyles:5},retro_wrist_pixel:{braceletStyles:3}},golge:{hair_original:{hair:'raven'},chest_kuzgun:{hair:'raven'},retro_eye_scan:{eye:'scan'},chest_buzul_gozleri:{eye:'ice'},chest_kizil_tutulma:{eye:'crimson'},eyebrows_thin:{brow:'thin'},eyebrows_natural:{brow:'natural'},wrist_leather:{wristStyle:'leather'},wrist_beads:{wristStyle:'beads'},retro_wrist_watch:{wristStyle:'watch'}}};
for(const ch of Object.keys(head564))Object.assign(maps[ch],head564[ch]);
const headNotes={gece:{hair_double:'Yeni iki topuz silüeti, mevcut kare bağlantıları.',hair_pony:'Yeni at kuyruğu silüeti, mevcut kare bağlantıları.',hair_bun:'Yeni topuz silüeti, mevcut kare bağlantıları.',hair_short:'Kısa katlı yeni silüet.',eye_sharp:'Kedi bakışı çizimine yaklaşık eşleştirme.',retro_eye_pixel:'Kare piksel parıltısı.',chest_ay_isigi:'Yıldızlı mavi göz yaklaşık karşılığı.',chest_tutulma_gozleri:'Kehribar kedi bakışı yaklaşık karşılığı.',mouth_angry:'Kararlı ifade ile yaklaşık eşleştirme.',mouth_shy:'Hafif allıklı utangaç ifade.'},golge:{hair_original:'Mevcut Kuzgun çizimiyle yaklaşık eşleştirme.',chest_kuzgun:'Mevcut Kuzgun saç çizimi; mağaza görseli birebir değil.',retro_eye_scan:'Altın iris tonu; özgün tarama deseni yok.',chest_buzul_gozleri:'Buz mavisi iris maskesi.',chest_kizil_tutulma:'Kızıl iris maskesi.',eyebrows_thin:'Açık kaş tonu; özgün ince biçim yok.',eyebrows_natural:'Koyu kaş tonu; özgün biçim yok.',wrist_leather:'Bilek bağlantısı üzerinden yaklaşık deri bant; alkışta gizlenir.',wrist_beads:'Bilek bağlantısı üzerinden taşlı bant; alkışta gizlenir.',retro_wrist_watch:'Bilek bağlantısı üzerinden saat; alkışta gizlenir.'}};
// 5.6.5: approximate moving equivalents for chest products; complete sets are atomic.
const chest565={gece:{chest_ay_orgusu:{hairStyles:3,hairColors:3},chest_gece_ipegi:{hairStyles:2,hairColors:4},chest_gece_muhafizi:{outerStyles:2,outerColors:6,zipModes:1},chest_hilal_dansi:{bottomStyles:1,shorts:1},chest_goksel_zirh:{outerStyles:2,outerColors:7,zipModes:1},chest_yildiz_muhafizi:{shoeStyles:2,shoeColors:3},chest_ay_tutulmasi_set:{hairStyles:2,hairColors:3,eyeStyles:1,eyeColors:3,outerStyles:2,outerColors:8,zipModes:1,bottomStyles:1,shorts:1,shoeStyles:2,shoeColors:3,braceletStyles:1}},golge:{chest_gece_firtinasi:{hair:'curtain'},chest_golge_avcisi:{top:'hunter'},chest_taktik_pantolon:{bottom:'tactic'},chest_karanlik_zirh:{top:'armor'},chest_obsidyen_botlar:{shoe:'obsidian'},chest_karanlik_hukumdar_set:{hair:'raven',eye:'crimson',top:'mythic',bottom:'mythic',shoe:'mythic'}}};
for(const ch of Object.keys(chest565))Object.assign(maps[ch],chest565[ch]);
// 5.6.6: additional mask patterns and approximate independent attachments.
const store566={gece:{top_sport:{topStyles:5},bottom_pleat:{bottomStyles:3},bottom_plaid:{bottomStyles:4,shorts:1},shoe_purple:{shoeStyles:0,shoeColors:3},shoe_pink:{shoeStyles:0,shoeColors:4},shoe_casual:{shoeStyles:0,shoeColors:5},shoe_platform:{shoeStyles:2,shoeColors:5},ear_hoop:{ear566:'gold'},ear_star:{ear566:'star'},retro_top_arcade:{topStyles:6},retro_bottom_wrap:{bottomStyles:5,shorts:1},retro_shoes_high:{shoeStyles:1,shoeColors:6},retro_ear_cassette:{ear566:'cassette'},chest_hilal_kupe:{ear566:'crescent'}},golge:{eyes_star:{eye:'star'},glasses_round:{glasses566:'round'},glasses_shade:{glasses566:'shade'},ear_hoop:{ear566:'silver'},ear_stud:{ear566:'stud'},neck_chain:{neck566:'chain'},neck_pendant:{neck566:'pendant'},retro_neck_token:{neck566:'token'},chest_obsidyen_kolye:{neck566:'obsidian'}}};
for(const ch of Object.keys(store566))Object.assign(maps[ch],store566[ch]);
const head567={gece:{eye_round:{eyeStyles:4},eye_almond:{eyeStyles:5},eye_sleepy:{eyeStyles:6},retro_hair_ribbon_braid:{hairStyles:7}},golge:{hair_undercut:{hair:'none',hair567:'undercut'},hair_side:{hair:'none',hair567:'side'},hair_wavy:{hair:'none',hair567:'wavy'},hair_slick:{hair:'none',hair567:'slick'},eyes_sharp:{eye567:'sharp'},eyes_round:{eye567:'round'},eyes_almond:{eye567:'almond'},eyes_relaxed:{eye567:'relaxed'},eyes_sleepy:{eye567:'sleepy'},eyes_cheerful:{eye567:'cheerful'},eyebrows_straight:{brow567:'straight'},eyebrows_angle:{brow567:'angle'},eyebrows_slit:{brow567:'slit'},eyebrows_short:{brow567:'short'},eyebrows_asym:{brow567:'asym'},expression_happy:{expression567:'happy'},expression_confident:{expression567:'confident'},expression_angry:{expression567:'angry'},expression_surprised:{expression567:'surprised'},expression_shy:{expression567:'shy'},expression_sad:{expression567:'sad'},expression_serious:{expression567:'serious'}}};
for(const ch of Object.keys(head567))Object.assign(maps[ch],head567[ch]);
const catalog=Object.fromEntries(Object.entries(raw).map(([ch,s])=>[ch,s.split('\n').map(line=>{const [key,name,slot]=line.split('|');const patch=Object.hasOwn(maps[ch],key)?maps[ch][key]:null;return {id:ch+'_'+key,name,slot:'av_'+slot,source:key.startsWith('chest_')?'Sandık':key.startsWith('retro_')?'Neon Arcade':'Mağaza',status:patch?'approx':slot==='set'?'set':'missing',patch,rarity:key.startsWith('chest_')?(['rare','epic','legendary'][Math.floor(raw[ch].split('\n').filter(l=>l.startsWith('chest_')).findIndex(l=>l.startsWith(key+'|'))/3)]||'mythic'):null,note:Object.hasOwn(head567[ch],key)?"5.6.7 · Yaklaşık hareketli şekil; özgün mağaza çizimi değildir. Yüz görünmüyorsa çizilmez.":Object.hasOwn(store566[ch],key)?(Object.keys(store566[ch][key]).some(k=>k.endsWith("566"))?"Yaklaşık yüz/ense bağlantısı; arkada ve örtülme durumunda gizlenir; kolye yalnızca önden gösterilir.":key==="eyes_star"?"Parıltılı renk uyarlaması; özgün yıldız şekli eksik.":"Mevcut hareket maskesinde renk/desen; özgün kesim ve şekil eksik."):Object.hasOwn(chest565[ch],key)?(slot==='set'?'Tek parça giyilir; yaklaşık hareketli görünüm, özgün set çizimi eksik.':key==='chest_ay_orgusu'?'Ay gümüşü çift topuz; örgü çizimi eksik.':key==='chest_gece_firtinasi'?'Mevcut perde kesim silüeti; özgün saç şekli eksik.':key==='chest_hilal_dansi'?'Mor spor alt kalıbı; özgün etek kesimi eksik.':'Hareketli kalıp ve renk/desen uyarlaması; özgün çizim eksik.'):Object.hasOwn(head564[ch],key)?(headNotes[ch][key]||'Yeni yaklaşık baş/yüz veya aksesuar çizimi.'):ch==='gece'?notes[key]||'':Object.hasOwn(newGolge,key)?'Mevcut hareket silüetinde yaklaşık renk/desen; özgün kesim ve detaylar eksik.':'',newCandidate:Object.hasOwn(head567[ch],key)||Object.hasOwn(store566[ch],key)||Object.hasOwn(chest565[ch],key)||Object.hasOwn(head564[ch],key)||(ch==='gece'?Object.hasOwn(newGece,key):Object.hasOwn(newGolge,key)),version:Object.hasOwn(head567[ch],key)?"5.6.7":Object.hasOwn(store566[ch],key)?"5.6.6":Object.hasOwn(chest565[ch],key)?'5.6.5':Object.hasOwn(head564[ch],key)?'5.6.4':ch==='gece'?'5.6.2':'5.6.3'};})]));
function resolve(ch,selection){if(!Object.hasOwn(catalog,ch))throw Error('Karakter geçersiz');const patch={};const errors=[];if(Object.hasOwn(selection,'av_set')&&Object.keys(selection).length!==1)return {patch,errors:['Mitik set başka ürünle birleştirilemez']};for(const [slot,id] of Object.entries(selection)){const item=catalog[ch].find(i=>i.id===id&&i.slot===slot);if(!item||item.status!=='approx'){errors.push(id);continue;}Object.assign(patch,item.patch);}return {patch,errors};}
const api={catalog,resolve};if(typeof module==='object'&&module.exports)module.exports=api;else root.Catalog561=api;
})(globalThis);
