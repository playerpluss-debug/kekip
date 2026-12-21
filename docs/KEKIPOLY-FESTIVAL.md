# KEKIPOLY Festival · devir

Kullanıcının seçimiyle 7 mevcut ve 12 yeni oyun aktif. Refleks, Hedef Boyu ve Tam Zamanında emekli kalıyor. Üretim ve antrenman aynı 19 oyunu sunuyor.

Çılgın Nakliyat, Bomba Bende Değil!, Market Yağması, Yıkım Ekibi, Tavuk Soygunu, Trafik Terörü, Manyetik Felaket, Son Kabin, Kontrolsüz Roketler, Soygun Sonrası, Kumanda Kimde? ve Canavarı Uyandırma tur döngüsüne bağlandı.

- public/party-lab/festival.js 50 ms sunucu adımı, oyun kuralları, girdi doğrulaması ve sıralamayı içerir. Yıkım katları satır maskeleriyle aktarılır. İstemcinin puan ya da konum bildirmesine izin verilmez.
- festival-hall.mjs kamera, kontroller, arayüz, bot ve aktörleri yönetir. festival-art.mjs özgün prosedürel sahneleri çizer. arcade-art.mjs sahneye göre yerel model paketlerini açar. [Kaynaklar ve lisanslar](KEKIPOLY-ARCADE-ASSETS.md) dosyasında 14 kit belgelenmiştir. Mevcut Gece, Gölge, gardırop ve onaylı ses kataloğu kullanılır.
- arena-world-sync.js ve arena-world-turns.js sonuçları mevcut ödül akışına bağlar. Sunucu sıralaması aynı tur için yalnız bir kez işlenir.
-  Node test komutu aşağıda. Yerel Chromium ve WebGL ile tüm yeni salonlar, dokunmatik giriş, sonuç geçişleri ve gerçek modeller denendi. Tavuk Soygunu iki tarayıcı sayfasıyla, kayıtlı renk kombinleriyle ve hazır ekranıyla kontrol edildi. Socket.IO maçları hızlandırılmış sunucu saati kullandı.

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

## Güncel oyun kuralları

- Market siparişleri kişiye özeldir. Tavuk Soygunu 4, 6 ve 8 kişide iki takımla, diğer sayılarda kişisel kümeslerle oynanır.
- Trafik Terörü 252 metredir. Işığın 2,4 birim yakınında E, öndeki iki şeride girişi 5,2 saniye durdurur. İçerideki araçlar çıkmaya devam eder. Kişisel bekleme 6,5 saniyedir.
- Manyetik Felaket 10 dalga sürer. Uyarıdan sonra çekim başlar. Zilde yıldızın alanındaki hareketli oyuncular puan alır.
- Son Kabin her turda bir oyuncu eler. Kapılar 5,4 saniyede açılır ve 11,4 saniyede kapanır. Sunucu yeşil kapıları en yakın oyunculara atar. Her oyuncu yalnız bir yer kazanabilir. İki kişilik final tek kapı içindir.
- Kontrolsüz Roketler 70 saniye sürer. Turboyla önden çarpan puan alır. İki roket aynı anda birbirine saldırırsa ikisi de seker.
- Kumanda değişimleri yalnızca bağlı koltuklar arasında yapılır.
- Canavarı Uyandırma 60–72 saniye sürer. Tek oyuncu ejderhanın yanında yaklaşık 10 saniye koşarak onu uyandırabilir. Toplam gürültü her adımda sınırlıdır. Kovalamaca en fazla 16,5 saniye sürer. Erken uyanırsa ejderha tekrar uykuya döner ve maç devam eder. Süre bittiğinde yalnızca arabaya taşınmış kristaller sayılır.

## Doğrulama

Yerel Chromium ile 19 oyun antrenmanda incelendi. Yeni 12 oyunda sekiz basit karakterle 390 × 844 ve 848 × 480 görünümü, dikey durumda dokunmatik giriş denendi. Ayrı oturumlarda gerçek Gece ve Gölge modelleri kullanıldı. Bunlar fiziksel telefon, gerçek ağ ve arkadaş grubuyla oynanış ölçümü değildir.
