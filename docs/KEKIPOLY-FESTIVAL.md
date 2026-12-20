# KEKIPOLY Festival · devir

Kullanıcının seçimiyle 7 mevcut ve 12 yeni oyun aktif. Refleks, Hedef Boyu ve Tam Zamanında emekli kalıyor. Üretim ve antrenman aynı 19 oyunu sunuyor.

Çılgın Nakliyat, Bomba Bende Değil!, Market Yağması, Yıkım Ekibi, Tavuk Soygunu, Trafik Terörü, Manyetik Felaket, Son Kabin, Kontrolsüz Roketler, Soygun Sonrası, Kumanda Kimde? ve Canavarı Uyandırma tur döngüsüne bağlandı.

- public/party-lab/festival.js 50 ms sunucu adımı, oyun kuralları, girdi doğrulaması ve sıralamayı içerir. Yıkım katları satır maskeleriyle aktarılır. İstemcinin puan ya da konum bildirmesine izin verilmez.
- festival-hall.mjs kamera, kontroller, arayüz, bot ve aktörleri yönetir. festival-art.mjs özgün prosedürel sahneleri çizer. Yeni harici asset yok. Mevcut Gece, Gölge, gardırop ve onaylı ses kataloğu kullanılır.
- arena-world-sync.js ve arena-world-turns.js sonuçları mevcut ödül akışına bağlar. Sunucu sıralaması aynı tur için yalnız bir kez işlenir.
- 161 hedefli test geçti. Node test komutu aşağıda. Yerel Chromium ve WebGL ile tüm yeni salonlar, dokunmatik giriş, sonuç geçişleri ve gerçek modeller denendi. Tavuk Soygunu iki tarayıcı sayfasıyla, kayıtlı renk kombinleriyle ve hazır ekranıyla kontrol edildi. Socket.IO maçları hızlandırılmış sunucu saati kullandı.

```sh
node --test test/{arena-world-eight-game-loop,arena-world-live,crown-network,crown-race,festival,festival-studio,kekipoly-active-games,kekipoly-field}.test.cjs test/crown-audio.test.mjs
```

Sonraki saha kontrolünde fiziksel telefonlarda kare hızını, gerçek ağ gecikmesini, ses dengesini ve insan gruplarıyla süreleri ölç. Özellikle iki kişilik eleme oyunları erken bitebilir. Canlı Render yayını kullanıcıda.

## Yeni salonlar için kabul ölçütleri

- Hazırlık kartında tek hedef, eylem tuşları ve sahneyi göster. Oyun sırasında kişisel hedefi, doğru teslim noktasını, süreyi ve tehditleri küçük ekranda okunur tut. Tehlikeleri hem animasyonla hem sesle önceden bildir.
- 60–120 saniyelik turlar hedefle. İlk saniyelerde ölüm yerine toparlanmaya izin ver. İki kişilik maçta ilk hatanın sonucu, sekiz kişilik maçta alan ve stok paylaşımı ayrıca denenmeli.
- Her salonun kendine özgü çevresi, malzemeleri ve tanınabilir nesneleri olsun. festival-models.mjs içindeki ortak çizim grupları, yüzey dokuları ve tutuş noktaları yeniden kullanılabilir. El aksesuarı için aktörün sağ bileğini örnekle. Elden ele geçişleri sunucu olayına bağla. Kamerada görüşü kapatan ön planı, engellerin görsel sınırlarını ve darbe anını kontrol et.
- Sunucu simülasyonunda 50 ms adımı koru. Oyuncudan yalnızca komut al. Farklı koltuk dizilimlerini, bağlantı kesilmesini, AFK durumunu, tekrar bağlanmayı ve tek ödül dağıtımını sınamadan havuza oyun ekleme. Yeni sesleri ortak miksere bağla. Salon kapanınca geçici pozları, sesleri, dokuları ve geometriyi bırak.
- Gerçek gardırop modelleriyle masaüstü ve yatay ekranı, ayrıca dikey dokunmatik görünümü kontrol et. İnceleme sırasında tehlike, taşıma ve sonuç anlarını da izle. Tarayıcı otomasyonu, fiziksel telefon ve arkadaş grubuyla oynanış testlerini ayrı kaydet.

## İkinci sürüm

Kişisel market siparişleri ve takım kümesleri sunucuda belirlenir. 4, 6 ve 8 kişilik çiftlik maçlarında iki eşit takım, diğer sayılarda kişisel kümes vardır. Manyetik Felaket 85 saniyelik puan oyunudur. Son Kabin altı dalga sürer. Trafik 252 metre ve araçlar ağda sıkıştırılmış dizilerle gönderilir. Kumanda değişimleri yalnızca bağlı koltuklar arasında yapılır. Sessiz yürüyüş canavarın uyanmasını geciktirir. En geç 76. saniyede kovalamaca başlar.

36 yeni otomatik kontrol eklendi. Yerel Chromium oturumları otomasyonla yürütüldü. 390 × 844 ve 848 × 480 kontrollerinde sekiz basit test karakteri kullanıldı. Gerçek Gece ve Gölge modelleri ayrı WebGL oturumlarında denendi. Görsel incelemede roket kulelerinin kapattığı alan ve mağara girişindeki görüş düzeltildi. İnsan grubuyla eğlence ve denge, fiziksel telefon performansı, canlı ağ ve işitsel kalite henüz doğrulanmadı.
