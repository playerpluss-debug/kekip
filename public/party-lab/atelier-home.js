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
  const api = { catalog, themes };
  if (typeof module !== 'undefined') module.exports = api;
  else root.AtelierHome = api;
})(globalThis);
