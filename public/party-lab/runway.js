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
  if (typeof module !== 'undefined') module.exports = catalog;
  root.KekipRunway = catalog;
})(globalThis);
