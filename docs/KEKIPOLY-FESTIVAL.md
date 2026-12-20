# KEKIPOLY Festival · devir

Kullanıcının seçimiyle 7 mevcut ve 12 yeni oyun aktif. Refleks, Hedef Boyu ve Tam Zamanında emekli kalıyor. Üretim ve antrenman aynı 19 oyunu sunuyor.

Çılgın Nakliyat, Bomba Bende Değil!, Market Yağması, Yıkım Ekibi, Tavuk Soygunu, Trafik Terörü, Manyetik Felaket, Son Kabin, Kontrolsüz Roketler, Soygun Sonrası, Kumanda Kimde? ve Canavarı Uyandırma tur döngüsüne bağlandı.

- public/party-lab/festival.js 50 ms sunucu adımı, oyun kuralları, girdi doğrulaması ve sıralamayı içerir. Yıkım katları satır maskeleriyle aktarılır. İstemcinin puan ya da konum bildirmesine izin verilmez.
- festival-hall.mjs kamera, kontroller, arayüz, bot ve aktörleri yönetir. festival-art.mjs özgün prosedürel sahneleri çizer. Yeni harici asset yok. Mevcut Gece, Gölge, gardırop ve onaylı ses kataloğu kullanılır.
- arena-world-sync.js ve arena-world-turns.js sonuçları mevcut ödül akışına bağlar. Sunucu sıralaması aynı tur için yalnız bir kez işlenir.
- 125 hedefli test geçti. Node test komutu aşağıda. Yerel Chromium ve WebGL ile tüm yeni salonlar, dokunmatik giriş, sonuç geçişleri ve gerçek modeller denendi. Tavuk Soygunu iki tarayıcı sayfasıyla, kayıtlı renk kombinleriyle ve hazır ekranıyla kontrol edildi. Socket.IO maçları hızlandırılmış sunucu saati kullandı.

```sh
node --test test/{arena-world-eight-game-loop,arena-world-live,crown-network,crown-race,festival,kekipoly-active-games,kekipoly-field}.test.cjs test/crown-audio.test.mjs
```

Sonraki saha kontrolünde fiziksel telefonlarda kare hızını, gerçek ağ gecikmesini, ses dengesini ve insan gruplarıyla süreleri ölç. Özellikle iki kişilik eleme oyunları erken bitebilir. Canlı Render yayını kullanıcıda.
