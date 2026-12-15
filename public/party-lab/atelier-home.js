// Shared product definitions for the shop, room and KC ledger.
(function (root) {
  const themes = {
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
    kinds.map(([kind, label, category, price]) => [key + '-' + kind, name + ' · ' + label, key, category, price]),
  );
  const api = { catalog, themes };
  if (typeof module !== 'undefined') module.exports = api;
  else root.AtelierHome = api;
})(globalThis);
