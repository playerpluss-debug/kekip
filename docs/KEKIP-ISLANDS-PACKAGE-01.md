# KEKIP ISLANDS / Paket 01

Takip [#107](https://github.com/playerpluss-debug/kekip/issues/107) · Dal `city-islands-package-01`. Paket 02 başlamadı.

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

## Doğrulama

40 hedefli kontrol ve kısmen aynı testleri içeren 71 ev kontrolü geçti. İlk GitHub koşusunda ada modülü olmadan çalışan kapı testlerinde eksik global bulundu ve düzeltildi. Tekrar koşulacak ana dosya `test/city-islands.test.js`. Geçici test ortamında @electric-sql/pglite erişilebilirken KEKIP_ISLAND_PGLITE=1 ile disk veritabanını kapatıp açma ve geçiş tekrarı da çalışır. Üretim verisi kullanılmaz. Ayrıca yerel Socket.IO üzerinde iki istemci ile seyahat, yeniden bağlanma ve çıkarma denendi. Chromium yazılımsal WebGL ile genel ada, masaüstü ve mobil kadraj, adlandırma, E ve dönüş incelendi. 410 × 715 dokunma emülasyonunda yakınlaştırma, joystick girdisi ve ada menüsünden şehre dönüş doğrulandı.

Yerel hesap verisiyle Gece ve saç/kıyafet seçili Gölge 3D olarak adada çizildi. Ev sahnesinde boş konum seçimi, portala yürüyüş ve E ile City dönüş URL'si denendi. Ev ve City adımları ayrı tarayıcı koşularında sınandı. Yazılımsal WebGL bazı denemelerde zaman aşımına ve mevcut uyumluluk karakterine düştü. Modeli önce hazırlayıp çizim temposunu sınırlayarak görüntü doğrulandı. Bu ölçümler fiziksel cihaz FPS testi değildir. Sekiz katılımcı oda simülasyonunda doğrulandı. Düşük bellekte mevcut iki yakın 3D karakter sınırı korunur, diğerleri City uyumluluk görünümünü kullanır.

Yayın öncesi gerçek hesaplarla evden geçiş, sekiz cihazda kare süresi ve üretim veritabanındaki kayıtlar yeniden kontrol edilmeli. Render yayını kullanıcıya aittir.
