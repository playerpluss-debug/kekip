# KEKIP ISLANDS / Paket 01

Takip [#107](https://github.com/playerpluss-debug/kekip/issues/107) · [Revizyon #109](https://github.com/playerpluss-debug/kekip/pull/109) · Dal `city-islands-package-01-revision`. **Paket 01 kullanıcı kabulü bekliyor.** Paket 02 başlamadı.

## Revizyonun oynanış akışı

1. Herkese açık City oturumunda (12, 17) merkezine yaklaş. E veya dokunma ile yolculuğu aç. Ev gerekmiyor. Kişisel evden geçişte sunucu kendi adanı ve aktif kirayı kontrol eder. Kira sona erdiğinde merkezden erişim sürer.
2. Dönüş portalı (20, 24) doğrudan şehre (13, 16.5) döndürür. Yönetim ve ziyaretçi işlemleri kulübe yanındaki panoda (18.5, 20.4) veya şehir merkezinde. Panel her zaman oyuncunun kendi adasını yönetir.
3. Kulübe kapısı (15, 20.65) ve içerideki eşik (20, 22.65) çift yönlüdür. Sunucu hedefi kendi konum kaydından seçer. `island:UUID:cabin` aynı ziyaret yetkisini ve kapasiteyi paylaşır. Görünür oyuncular ve yakın sohbet içerisi ile dışarısı arasında ayrılır.
4. İçeride City karakterleri, giriş sistemi, hareket, kamera ve ev ses rotası kullanılır. Küçük iç mekân ada çizicisinin ayrı grubudur. Kullanıcının kiralık ev yerleşimine yazmaz. Üretim, depo ve tarım eylemleri eklenmedi.

## Derinlik ve zemin

Eski sürüm 3D görüntünün üstüne 2D karakterleri ve kapıyı koşulsuz çiziyordu. Artık ayak noktası, 30° kamera ve zemin yüksekliği üzerinden konumlanan dokulu düzlemler aynı derinlik tamponunu sınar. Ayak altındaki gölge zemine katlanır. Opak yüzey arkasında kalan yerel karakter parçaları ikinci geçişte soluk görünür. Saydam kapıda kesişen alan yumuşatılır. Kamera yakınlaştırması City'den bağımsızdır. Büyük konum düzeltmeleri oyuncuyu ekran dışına taşımamalıdır.

`city-island-land.js` içindeki `resources` ağaç, kaya ve yabani otları tür ve koordinattan türetilen sabit kimliklerle tutar. Otlar geçilebilir. Çiçekler ve kısa çimler görseldir. Lamba, tabela, direk ve gövde sınırları ortaktır. Yürüme yüzeyi `floor`, arazi yüksekliği `elevation`, tam sayı merkezli birim hücreler `cell` ile sorgulanır. Revizyonda 416 düz hücre ayrıldı. Arazi verisi üretilmeden önce mevcut kayıtların üzerine yazılmadı. Gelecekte yerleşim verisi eklenirken kayıt sürümü ayrıca ele alınmalı.

## Revizyon kontrolleri

```sh
KEKIP_ISLAND_PGLITE=1 node --test --test-concurrency=1 test/city-island*.js test/city-motion*.js tests/city-motion-socket.test.cjs test/*home*
```

90 test geçti. İsteğe bağlı PGlite paketiyle geçici disk veritabanı kapatılıp yeniden açıldı. Kira bitimi, hesap kimliği, kapı mesafesi, hücre köşeleri ve engeller kontrol edildi. Üç gerçek Socket.IO istemcisi ile davet, ret, kabul, görünürlük, yakın sohbet, çevrimdışı ziyaret, yeniden bağlanma ve çıkarma denendi. Sekiz kişi için oda simülasyonu kullanıldı.

Yerel Chromium ve yazılımsal WebGL ile Gece ve Gölge, kulübenin dört tarafı, ağaç önü ve arkası, kaya, gölet, iskele ve portal incelendi. Konum karşılaştırmalarında oyuncu test sunucusunda seçilen noktalara taşındı. Klavye ve dokunma ile kulübeye giriş ve çıkış, pano ve 410 × 715 görünümde yakınlaştırma ile şehre dönüş sınandı. Evden gelen City isteği test kirasıyla denendi. Yerel çalışma kopyası bazı şehir görsellerini ve ilk koşularda balıkçılık varlıklarını içermiyordu.

Mobil yakınlaştırma sırasında WebGL2 doku boyutu hatası yakalandı. Boyut değişirken eski GPU depolaması serbest bırakılıyor. Sonraki izole sahne kontrolünde iki test işaretiyle altı ardışık yakınlaştırma adımında WebGL hata kodu sıfırdı. Yoğun yazılımsal WebGL yükünde bir City açılışı 60 saniyeyi aştı ve mevcut uyumluluk karakterine geçti. Diğer koşularda iki karakter de 3D yüklendi.

Canlı veritabanı, gerçek kiralık evden uçtan uca geçiş, fiziksel mobil performans, sekiz fiziksel cihaz ve müzik geçişlerinin işitsel kontrolü yayın sonrasında doğrulanmalı. Render yayını yapılmadı.

## Kayıt ve yetki

- `city-islands.js` mevcut accounts.database() havuzunu kullanır. İlk merkez isteği tabloları idempotent kurar. Yeni ve eski hesaplar aynı INSERT ON CONFLICT yolundan ücretsiz kayıt alır. İsim verilene kadar ada özel ve ziyarete kapalıdır. Ev, kira, KC ve envanter bağı yoktur.
- PostgreSQL'de `kekip_islands` sahibi hesap PK, herkese gösterilen kimlik ayrı UUID, ad, erişim, çevrimdışı izin, sürüm, zamanlar ve JSONB land taşır. `kekip_island_visits` sahip ve misafir çiftine göre bekleyen, kabul edilmiş ve engellenmiş kayıt tutar. Davet geri alınana kadar geçerlidir. Erişim anında arkadaşlık tekrar kontrol edilir. Engelleme genel izinden önceliklidir.
- `permits` ziyaretçi için yalnızca visit işlemine izin verir. Sonraki paketlerde her yazma işlemi için kullanıcıyı oturumdan çöz, yetkiyi ve arazi sürümünü işlem içinde kontrol et. Sunucu zamanını kullan. Geçici bellek kayıtlarının hiçbiri mülkiyet kaynağı değildir.

## Yolculuk

- `public/party-lab/home-studio.html` portalı mobilya kaydının dışında, erişilebilir boş noktada oluşturur. E veya dokunma mevcut kayıt/çıkış yoluyla City'yi açar. islandHome sadece kendi adasına yönelik arayüz niyetidir.
- Şehirde (12,17) çim alanı ve harita işareti. Adada (20,24) dönüş kapısı. `city-islands.js` istemcisi menü, animasyon ve WebGL yaşam döngüsünü, `city-island-view.mjs` izdüşümü ve özgün instanced modelleri yönetir. Yeni üçüncü taraf varlık yok. Mevcut Three.js 0.170.0 (MIT), City karakterleri ve onaylı orman, gölet, adım ve ödül sesleri kullanılır.
- `city-motion.js`, `city-motion-core.js`, `city-regions-1601.js` ve `city-motion-client.js` mevcut /city-motion bağlantısında island:UUID sahnesini kullanır. Yakın sohbet ve oyuncu kareleri sahneye özeldir. Genel ve özel sohbet korunur. Yeniden bağlanmada 60 saniyelik aynı oturum kaydı tekrar yetkilendirilir. Sunucu yeniden başlarsa konum şehirde başlar.
- Tek süreçte izin ve giriş işlemleri sıralıdır. `CITY_ISLAND_CAPACITY` varsayılan 8, ortak şehir oturumu üst sınırı toplam 24. Çevrimiçi ölçütü City bağlantısıdır. Boş adaların simülasyonu yoktur. Çoklu sunucu öncesinde dağıtık kapasite ve oturum takibi gerekir.
- `city-island-land.js` iki tarafta aynı kıyı, iskele, gölet, kulübe ve engelleri hesaplar. Hücre bilgisi cell(x,y) üzerinden türetilir. tide-v1 temelinin üzerine land.cells, objects ve expansions için seyrek değişiklikler eklenebilir. Var olan yerleşimleri değiştirmeden yeni sürüm tanımla.

## İlk sürümde yapılan kontroller

40 hedefli kontrol ve kısmen aynı testleri içeren 71 ev kontrolü geçti. İlk GitHub koşusunda ada modülü olmadan çalışan kapı testlerinde eksik global bulundu ve düzeltildi. Tekrar koşulacak ana dosya `test/city-islands.test.js`. Geçici test ortamında @electric-sql/pglite erişilebilirken KEKIP_ISLAND_PGLITE=1 ile disk veritabanını kapatıp açma ve geçiş tekrarı da çalışır. Üretim verisi kullanılmaz. Ayrıca yerel Socket.IO üzerinde iki istemci ile seyahat, yeniden bağlanma ve çıkarma denendi. Chromium yazılımsal WebGL ile genel ada, masaüstü ve mobil kadraj, adlandırma, E ve dönüş incelendi. 410 × 715 dokunma emülasyonunda yakınlaştırma, joystick girdisi ve ada menüsünden şehre dönüş doğrulandı.

Yerel hesap verisiyle Gece ve saç/kıyafet seçili Gölge 3D olarak adada çizildi. Ev sahnesinde boş konum seçimi, portala yürüyüş ve E ile City dönüş URL'si denendi. Ev ve City adımları ayrı tarayıcı koşularında sınandı. Yazılımsal WebGL bazı denemelerde zaman aşımına ve mevcut uyumluluk karakterine düştü. Modeli önce hazırlayıp çizim temposunu sınırlayarak görüntü doğrulandı. Bu ölçümler fiziksel cihaz FPS testi değildir. Sekiz katılımcı oda simülasyonunda doğrulandı. Düşük bellekte mevcut iki yakın 3D karakter sınırı korunur, diğerleri City uyumluluk görünümünü kullanır.

Yayın öncesi gerçek hesaplarla evden geçiş, sekiz cihazda kare süresi ve üretim veritabanındaki kayıtlar yeniden kontrol edilmeli. Render yayını kullanıcıya aittir.
