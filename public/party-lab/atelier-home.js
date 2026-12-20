// Shared product definitions for the shop, room and KC ledger.
(function (root) {
  const themes = {
    dune: ['Kum Avlusu',0x95442f,0xffdfad,0x36aaa0,0xe78646],
    fjord: ['Fiyort',0x30464c,0xe4ede8,0xe1b073,0x568788],
    shell: ['Sedef',0x87576e,0xffefe5,0xedb071,0xf7a8ad],
    lunar: ['Ay Üssü',0x202641,0xc1cded,0x64f8ff,0x7765ed],
    jazz: ['Plak Odası',0x47272b,0xe3a948,0xffdb95,0x217469],
    ivory: ['Art Deco', 0x292136, 0xffecd5, 0xe2ae59, 0x844261],
    cedar: ['Sedir Evi', 0x804631, 0xf9d2a1, 0x87a465, 0xb95639],
    signal: ['Sinyal', 0x232345, 0x5954ac, 0x4ff6ed, 0xf366b9],
    fable: ['Peri Korusu', 0x404b55, 0xa8cfba, 0xffcd89, 0x946ac3],
  };
  const kinds = [
    ['sofa', 'Kanepe', 'Oturma', 220],
    ['chair', 'Sandalye', 'Oturma', 90],
    ['table', 'Yemek masası', 'Çalışma', 150],
    ['bed', 'Yatak', 'Yatak odası', 260],
    ['closet', 'Gardırop', 'Depolama', 195],
    ['books', 'Kitaplık', 'Depolama', 155],
    ['tv', 'TV ünitesi', 'Depolama', 205],
    ['rug', 'Halı', 'Halı', 85],
    ['light', 'Lambader', 'Aydınlatma', 125],
    ['plant', 'Saksı', 'Bitki', 60],
    ['art', 'Duvar panosu', 'Dekor', 80],
    ['kitchen', 'Mutfak tezgâhı', 'Mutfak', 245],
    ['curtain', 'Perde', 'Dekor', 95],
    ['clock', 'Sarkaçlı saat', 'Dekor', 105],
    ['side', 'Komodin', 'Yatak odası', 105],
    ['fridge', 'Buzdolabı', 'Mutfak', 175],
  ];
  const catalog = Object.entries(themes).flatMap(([key, [name]]) =>
    (["dune","fjord","shell","lunar","jazz"].includes(key)?kinds.filter(([k])=>!["tv","curtain","clock","side","fridge"].includes(k)):kinds).map(([kind, label, category, price]) => [key + '-' + kind, name + ' · ' + label, key, category, price]),
  );
  const districts = {"reef": ["Mercan Oteli", 2116449, 8445389, 16762485, 15757684],
    "paper": ["Kâğıt Avlu", 6897458, 15982764, 14129238, 11553337],
    "vault": ["Kuzgun Şatosu", 3417151, 9455202, 15185528, 6506391],
    "cosmo": ["Yıldız Limanı", 2500931, 11452393, 9431789, 7362753],
    "jam": ["Reçel Evi", 8932150, 16764847, 16504455, 11485790],
    "forge": ["Bakır Atölye", 4339778, 11775394, 15963479, 4419962],
    "moss": ["Eğrelti Serası", 3756097, 11458184, 16573844, 4231032],
    "beat": ["Jeton Pasajı", 2696523, 6868186, 16042310, 15357326],
    "film": ["Sinema Sokağı", 4204089, 14174548, 16764025, 3301495],
    "mist": ["Bulut İskelesi", 5261692, 15063295, 16305030, 9672427]};
  const pieces = {"reef": ["Resif sediri", "İnci yatağı", "Lagün akvaryum masa", "Midye koltuk", "Denizanası", "Fener balığı", "Kıyı basamak rafı", "Sonar kulesi", "Yosun bahçesi", "Mercan yelpazesi", "Gelgit halkaları", "İnci havuzu", "Mercan heykeli", "Su barı", "Kıyı bankı", "Dalgıç sehpa", "Dalgıç pufu", "Batık sandık", "Dalış telsizi", "Resif palmiyesi", "Dalga flaması", "Limonata arabası"],
    "paper": ["Origami divan", "Shoji yatak", "Çay seremonisi", "Katlı tabure", "Pirinç fener", "Gün batımı", "Asma kat rafı", "Kâğıt radyosu", "Çam bonsai", "Kızıl dağ", "Tatami yolu", "Taş çeşme", "Geçit kapısı", "Çay istasyonu", "Çay sediri", "Katlanır servis", "Zen minderi", "Sürgülü sandık", "Kuş sesi radyosu", "Kızıl akçaağaç", "Bambu paravan", "Pirinç arabası"],
    "vault": ["Kemerli taht", "Kontes karyola", "Katedral masa", "Kuzgun iskemle", "Sivri vitray", "Üçlü şamdan", "Mahzen nişleri", "Gotik org", "Gece sarmaşığı", "Gül pencere", "Mühür kilimi", "Kor şöminesi", "Ametist kulesi", "İksir tezgâhı", "Manastır sırası", "Şömine sehpası", null, null, "Müzik kutusu", null, "Saray sancağı", "Baharat arabası"],
    "cosmo": ["Kapsül kanepe", "Yörünge kapsülü", "Uydu sehpa", "Ay modülü", "Halka gezegen", "Takımyıldız", "Yerçekimsiz raf", "Yer kontrolü", "Ay kaktüsü", "Tutulma diski", "Kozmik girdap", "Yörünge maketi", "Ay aracı", "Kapsül mutfak", "Gözlem bankı", "Küre sehpa", null, null, "Anten istasyonu", null, "Ay evreleri", "Uzay kumanyası"],
    "jam": ["Çilekli pasta", "Bisküvi yatak", "Makaron sehpa", "Meyveli puf", "Kiraz sarkıt", "Mantar şapka", "Kavanoz rafı", "Kurabiye pikap", "Yaban mersini", "Çilek kreması", "Lokum kilim", "Pasta vitrini", "Şeker ağacı", "Fırın köşesi", "Kek dilimi", "Makaron tepsisi", null, null, "Şeker tartısı", null, "Pastane tabelası", "Tatlı arabası"],
    "forge": ["Boru şase kanepe", "Perçinli yatak", "Makas masa", "Atölye taburesi", "Çalışma kolu", "Filaman kafesi", "Çelik çapraz raf", "Bant kayıt", "Kılıç çiçeği", "Dişli pano", "Şantiye izi", "Buhar kazanı", "Atölye vinci", "Bakır davlumbaz", null, null, null, null, null, null, null, null],
    "moss": ["Yaprak kanepe", "Sarmaşık gölgelik", "Kütük masa", "Yonca koltuk", "Tomurcuk", "Nilüfer", "Fidanlık rafı", "Sera sensörü", "Deve tabanı", "Botanik baskı", "Yaprak izi", "Cam bahçe", "Çağlayan", "Hasat tezgâhı", null, null, null, null, null, null, null, null],
    "beat": ["Piksel bank", "Oyun kabini yatak", "Jeton masası", "Joystick koltuk", "Piksel alev", "Skor çubuğu", "Blok raf", "Arcade kabini", "Kare sukulent", "Uzay istilası", "Piksel izi", "Jeton kulesi", "Ödül pençesi", "Soda otomatı", null, null, null, null, null, null, null, null],
    "film": ["Salon locası", "Perde yatak", "Makara masa", "Yönetmen koltuğu", "Set spotu", "Galaya giriş", "Film arşivi", "Ev sineması", "Salon palmiyesi", "Klaket", "Kırmızı halı", "Film kamerası", "Minyatür kent", "Patlamış mısır", null, null, null, null, null, null, null, null],
    "mist": ["Kümülüs kanepe", "Bulut yatak", "Sis adası", "Yağmur pufu", "Şimşek", "Ay balonu", "Gökyüzü rafı", "Rüya vericisi", "Pamuk çiçeği", "Gökkuşağı", "Bulut kümesi", "Düş kapısı", "Sıcak hava balonu", "Bulut kahvesi", null, null, null, null, null, null, null, null]};
  const forms = ["sofa", "bed", "table", "chair", "light", "twin", "shelf", "tech", "plant", "art", "rug", "relic", "model", "kitchen", "bench", "side", "stool", "cabinet", "console", "tree", "banner", "bar"];
  const categories = ["Oturma", "Yatak odası", "Çalışma", "Oturma", "Aydınlatma", "Aydınlatma", "Depolama", "Çalışma", "Bitki", "Dekor", "Halı", "Dekor", "Dekor", "Mutfak", "Oturma", "Çalışma", "Oturma", "Depolama", "Çalışma", "Bitki", "Dekor", "Mutfak"];
  const prices = [210, 255, 145, 95, 110, 120, 155, 220, 60, 85, 80, 150, 135, 230, 175, 85, 65, 145, 130, 75, 95, 155];
  Object.assign(themes,districts);
  const models = {};
  Object.entries(pieces).forEach(([key,labels],theme)=>{
    labels.forEach((label,i)=>{
      if(!label)return;
      const kind=forms[i];
      const id=key+'-'+(kind==='twin'?'twin-light':kind);
      models[id]={theme,kind};
      catalog.push([id,label,key,categories[i],prices[i]+5*(theme%4)]);
    });
  });
  const api = { catalog, themes, models, districts };
  if (typeof module !== 'undefined') module.exports = api;
  root.AtelierHome = api;
})(globalThis);
