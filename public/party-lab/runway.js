// Shared sales, fitting and wardrobe identifiers. Each cut starts from a fitted scalp.
(function (root) {
  const catalog = {};
  function add(character, collection, base, label, dye, cut, pin, color, shape) {
    const style = collection + 'Cut';
    catalog[collection] = { character, collection, base, label, dye, cut, pin, color, shape, style };
  }
  const g = (...args) => add('gece', ...args),
    b = (...args) => add('golge', ...args);
  g('lotus', 'longNatural', 'Nilüfer dalgası', 'plum', 'wave', 'Nilüfer tacı', 0xf6aace, 0);
  g('sprint', 'ponyNatural', 'Rüzgâr kuyruğu', 'copper', 'wind', 'Kanat klipsi', 0xb8fa40, 1);
  g('noir', 'bobNatural', 'Asimetrik küt', 'black', 'angle', 'Oniks tarak', 0xffce89, 2);
  g('orbit', 'bunsNatural', 'Yörünge topuzları', 'silver', 'lift', 'Satürn tokası', 0x68eeff, 3);
  g('marina', 'longNatural', 'Deniz köpüğü', 'honey', 'lob', 'Deniz yıldızı', 0xff7257, 4);
  b('dojo', 'naturalLayers', 'Samuray perçemi', 'black', 'ridge', 'Turna arması', 0xff624f, 1);
  b('circuit', 'shortCurls', 'Yüksek bukle', 'silver', 'lift', 'İyon rozeti', 0x7affe5, 3);
  b('denim', 'sideSweep', 'Dağınık dalga', 'chestnut', 'wind', 'Pirinç yıldız', 0xffc282, 4);
  b('regent', 'naturalLayers', 'Geri taralı', 'espresso', 'back', 'Hanedan iğnesi', 0xfede81, 2);
  b('grove', 'shortCurls', 'Serbest bukle', 'copper', 'wave', 'Defne dalı', 0xa3ee8c, 5);
  g('poppy', 'bobNatural', 'Kızıl kakül', 'copper', 'wave', 'Gelincik tokası', 0xff4242, 0);
  g('slalom', 'ponyNatural', 'Kısa kar kuyruğu', 'silver', 'lob', 'Kar pulu', 0xc5ffff, 4);
  g('opera', 'bunsNatural', 'İkiz düğüm', 'black', 'back', 'İnci tarağı', 0xffe6ba, 2);
  g('match', 'ponyNatural', 'Yandan kuyruk', 'chestnut', 'angle', 'Kort halkası', 0x55eba3, 3);
  g('orchid', 'longNatural', 'Orkide katları', 'pink', 'angle', 'Orkide dalı', 0xfaadfe, 5);
  g('meadow', 'bunsNatural', 'Dağınık topuzlar', 'honey', 'wave', 'Yonca', 0x86e3b1, 0);
  g('rose', 'longNatural', 'Gül buklesi', 'copper', 'wind');
  b('rally', 'sideSweep', 'Hız çizgisi', 'black', 'ridge', 'Damalı klips', 0xf74a37, 2);
  b('tundra', 'naturalLayers', 'Kuzey dalgası', 'silver', 'wave', 'Buz yıldızı', 0xaddefb, 4);
  b('pulse', 'shortCurls', 'Yana bukle', 'blue', 'angle', 'Ses halkası', 0xff78de, 3);
  b('riviera', 'sideSweep', 'Kıyı taraması', 'honey', 'back', 'Yelken pimi', 0x9aeeff, 1);
  b('eclipse', 'naturalLayers', 'Güneş perçemi', 'chestnut', 'lift', 'Güneş diski', 0xffb352, 3);
  b('harbor', 'shortCurls', 'Esintili bukle', 'espresso', 'wind', 'Zeytin dalı', 0x97c489, 5);
  b('aviator', 'sideSweep', 'Pilot perçemi', 'espresso', 'lift');
  // Stable shape codes belong to the pattern, independent of catalog order.
  for (const [id,ch,base,label,dye,pin,color,design,glasses,coat] of [
  ["koi", "gece", "bobNatural", "Yelpaze bob", "copper", "Sazan pulu", 16765842, 0, "Kedi gözü", "İpek yağmurluk"],
  ["moth", "gece", "bunsNatural", "Kanatlı çift düğüm", "plum", "Atlas anteni", 15314108, 1, null, "Kanatlı pelerin ceket"],
  ["peach", "gece", "longNatural", "Kırık uçlu lob", "honey", "Çay çiçeği", 16770495, 2, "Köşeli pilot", "Kürk yakalı mont"],
  ["kite", "gece", "ponyNatural", "Savrulan perçem", "blue", "Kâğıt elmas", 16761422, 3, null, "Paraşüt anorak"],
  ["lyre", "gece", "longNatural", "Ters dalga", "black", "Lir tarağı", 16764802, 4, "Yuvarlak tel", "Resital frakı"],
  ["wax", "golge", "naturalLayers", "Çatallı kret", "espresso", "Mum mührü", 16765851, 5, null, "Kruvaze deri"],
  ["bamboo", "golge", "shortCurls", "Dik bambu bukle", "black", "Bambu çubuğu", 15193252, 6, "Alçak vizör", "Bambu iş montu"],
  ["cassette", "golge", "sideSweep", "Kabartma dalga", "copper", "Karışık kaset", 6085341, 7, null, "Plakçı bomber"],
  ["frost", "golge", "naturalLayers", "Buz kırığı", "silver", "Kırağı iğnesi", 14876671, 8, "Yukarı kıvrım", "Kar keşif parkası"],
  ["ramen", "golge", "shortCurls", "Düğümlü bukle", "chestnut", "Erişte sarmalı", 16774098, 9, null, "Çift bağ haori"],
  ["siren", "gece", "longNatural", "Deniz tarağı", "blue", "Mercan dalı", 7405534, 10, "Aviator", "Denizci ceketi"],
  ["clover", "gece", "ponyNatural", "Kemerli kuyruk", "chestnut", "Kiraz çifti", 16771505, 11, null, "Kapitone yelek"],
  ["cipher", "gece", "bobNatural", "Eğik jilet", "silver", "Şifre çentiği", 16152133, 12, "Pırlanta", "Asimetrik biker"],
  ["sundae", "gece", "bunsNatural", "Halka topuz", "pink", "Gofret dilimi", 16773848, 13, null, "Pastel pelüş mont"],
  ["quill", "gece", "longNatural", "Mürekkep akışı", "plum", "Divit ucu", 12761599, 14, "Yarım ay", "Mürekkep pardösü"],
  ["crane", "golge", "sideSweep", "Sola yatık fırça", "black", "Kanca", 16640672, 15, null, "Liman robotu zırhı"],
  ["shark", "golge", "naturalLayers", "Sırt yüzgeci", "blue", "Köpekbalığı dişi", 8254207, 16, "Geniş kelebek", "Resif canavarı"],
  ["brass", "golge", "shortCurls", "Borazan bukle", "honey", "Rütbe şeridi", 16502890, 17, null, "Saray habercisi"],
  ["carbon", "golge", "sideSweep", "Basamak perçem", "silver", "Lastik izi", 15266663, 18, "Dar oval", "Pist androidi"],
  ["hazel", "golge", "shortCurls", "Kısa kozalak", "espresso", "Meşe palamudu", 16766619, 19, null, "Kozalak bekçisi"],
  ["prism", "gece", "bobNatural", "Elmas kesim", "pink", "Vitray üçgen", 16756458, 20, "Kalın kare", "Prizma büyücüsü"],
  ["bee", "gece", "bunsNatural", "Kovan düğümü", "honey", "Arı kanadı", 3745077, 21, null, "Bal şövalyesi"],
  ["ember", "gece", "ponyNatural", "Kıvılcım kuyruk", "copper", "Kor çubuğu", 16753750, 22, "Damla", "Kül perisi"],
  ["pearl", "gece", "bobNatural", "Yarım ay lob", "black", "İstiridye", 11490425, 23, null, "Sedef muhafızı"],
  ["cloud", "gece", "longNatural", "Kabaran yele", "silver", "Zarf kıvrımı", 16118527, 24, "Düz kaş", "Bulut kuryesi"],
  ["jack", "golge", "sideSweep", "Keskin ayrım", "plum", "Karo as", 16635565, 25, null, null],
  ["tide", "golge", "naturalLayers", "Kırılan dalga", "honey", "Sörf tahtası", 16753525, 26, "Elips", null],
  ["owl", "golge", "shortCurls", "Çift tepe", "plum", "Baykuş gözü", 16301933, 27, null, null],
  ["tram", "golge", "sideSweep", "Kavisli alın", "chestnut", "Bilet zımbası", 15974275, 28, "Kalkan", null],
  ["meteor", "golge", "naturalLayers", "Göktaşı izi", "black", "Kuyruklu yıldız", 8646114, 29, null, null]
]) {
    add(ch,id,base,label,dye,'nocturne',pin,color,design);
    Object.assign(catalog[id],{design,glasses,coat});
  }
  if (typeof module !== 'undefined') module.exports = catalog;
  root.KekipRunway = catalog;
})(globalThis);
