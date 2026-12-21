# KEKIP Islands · Paket 02 • Tarım

[Proje kaydı #107](https://github.com/playerpluss-debug/kekip/issues/107) · [Paket 01](KEKIP-ISLANDS-PACKAGE-01.md) · [Kabul edilen ada sürümü #109](https://github.com/playerpluss-debug/kekip/pull/109)

## Oyuncu akışı

Adanın dışına girişte hesap başına bir kez çapa, dolu sulama kabı ve toplam 38 tohum verilir. Kendi adanda ilk dört başarılı işlem öğreticiyi ilerletir. Atla seçimi kalıcıdır. Tarım çubuğunda araç seç, boş bir alana yaklaş, vurgulanan hücreyi E veya etkileşim düğmesiyle işle. Tek dokunuş hedefi sabitler. Kamera sürüklemek işlem yapmaz. Üç noktadan tohumu değiştir. Büyüteç bitkinin nemini ve kalan büyüme süresini gösterir. Gölet kıyısında sulama kabını seçip doldur. Sepet olgun ürünleri toplar. Çime döndürme yalnızca ada sahibinin boş tarla hücrelerinde çalışır.

## Katalog ve denge

Ortak kaynak `public/party-lab/city-farm.js`. Süreler gerçek dakikadır. Verim tek toplamada alınan adettir. İlk iki ürün kısa oturuma uygundur. Son dört ürünün ilk hasadı için iki sulama gerekir.

| Ürün | Kimlik | Başlangıç | İlk hasat | Bir sulama | Verim | Hasat sınırı |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Marul | lettuce | 6 | 2 | 10 | 1 | 1 |
| Buğday | wheat | 5 | 5 | 12 | 3 | 1 |
| Havuç | carrot | 4 | 9 | 15 | 2 | 1 |
| Soğan | onion | 3 | 15 | 18 | 2 | 1 |
| Patates | potato | 3 | 22 | 25 | 3 | 1 |
| Salatalık | cucumber | 3 | 32 | 36 | 2 | 3 |
| Domates | tomato | 3 | 45 | 50 | 3 | 3 |
| Çilek | strawberry | 3 | 60 | 65 | 3 | 3 |
| Mısır | corn | 2 | 80 | 45 | 2 | 1 |
| Ayçiçeği | sunflower | 2 | 110 | 60 | 2 | 1 |
| Karpuz | watermelon | 2 | 150 | 80 | 2 | 1 |
| Balkabağı | pumpkin | 2 | 210 | 110 | 2 | 1 |

- Kap 18 birim taşır. Kuru ekine su vermek bir birim harcar. Islak veya olgun ürüne tekrar su verilmez. Bitki kuruyunca bekler, ölmez.
- Sunucu nemli süreyi `age + max(0, min(now, until) - updated)` ile hesaplayıp ürün süresinde sınırlar. Ekim, filiz, genç, gelişmiş ve olgun aşamaları sırasıyla %0, %7, %34, %68 ve %100'de başlar. Aşama bu veriden türetilir. İstemcide sunucu saati ile performans saati arasındaki fark kullanılır. Sunucu istemciden zaman almaz.
- Çok hasatlı bitkiler ilk iki toplama sonrasında %38 gelişmiş ve kuru hale döner. Son toplamada toprak işlenmiş kalır. Ürünle birlikte ada sahibine bir tohum döner. Tüm tohumları tükenen hesap 24 saatte bir üç marul tohumu alabilir. Paket 04 bu desteği yeniden değerlendirebilir.
- Mevcut envanterde `farm_hoe` ve `farm_can` ekipmandır. `seed_<id>` tüketilebilir ekipman grubunda, `crop_<id>` malzemeler grubundadır. Aynı ürünlerin kayıtları mevcut yığın sorgusunda birleşir. Genel bakkal sebze paketi ve işlenmiş un bu tekil mahsullerden ayrıdır. Tarif, fiyat, balık, satış veya çanta kapasitesi değişmedi. Başlangıç araçları için satış ve tüketim yolu yoktur.

## Kayıt, erişim ve ağ

`city-islands.js` mevcut sahneyi, hesap ve ziyaret iznini denetler. `city-farm.js` veritabanı işlemini yönetir. Şema gerektiğinde tekrar çalıştırılabilir CREATE TABLE IF NOT EXISTS ile açılır. Ev kirasına bağlı kayıt yoktur.

- `kekip_islands.land.cells` içinde x,y anahtarıyla soil, rev, crop, planted, age, updated, until ve harvests saklanır. Zamanlar milisaniyedir. Geri alınmış hücrede rev kalır. Ada satırının kilidi altında sürüm artar. Eski istek aynı hücreyi yeniden değiştiremez. Konum, 1,85 birim erişim, araç, tohum, nem, olgunluk ve Paket 01'in 416 hücrelik uygunluk kuralı sunucuda denetlenir.
- `kekip_city_farmers` hesap anahtarıyla başlangıç teslimini, water, lesson ve next_seeds değerlerini tutar. Tohum düşümü ve hasat teslimi mevcut `kekip_city_inventory` tablosundadır. Ada, profil ve envanter aynı işlemde kaydedilir. Yarım işlem geri alınır.
- `kekip_city_farm_helpers` sahip ve arkadaş başına till, sow, water ve harvest izinlerinden seçilenleri tutar. Yönetim panosunda Ziyaretçiler sekmesinden ayrı ayrı açılır. Varsayılan kapalıdır. Güncel arkadaşlık, ziyaret ve çevrimdışı erişim kuralları sürer. Engelleme yardım yetkilerini siler. Tohum ve su yardım edenden düşer. Hasat her zaman ada sahibine gider.
- `city:islands` üzerinden farm, farmRights ve farmFriends işlemleri yürür. Okuma tam durum ve eldeki araçları verir. `city:farm` yalnız ilgili sahneye değişen hücreyi ve eylemi iletir. Envanter bildirimi ürün sahibine gider. Sürüm atlaması, yeniden bağlanma ve sekmeye dönüş güncel durumu alır. Bitki başına zamanlayıcı veya ağ sorgusu yoktur.

## Görseller ve sesler

Özgün SVG ikonlar, üç boyutlu çapa, sulama kabı, tohum kesesi, bitkiler ve oluklu toprak bu paket için kodla üretildi. Yeni haricî asset yoktur. Mevcut Three.js 0.170.0 (MIT), Gece ve Gölge iskeletleri ile City ses paketi kullanılır. `city-farm-tools.mjs` kol ve gövde pozlarını çizim sonrasında geri yükler. 2D yedek görünümünde eldeki aracı ikon temsil eder. `city-farm-view.mjs` aynı geometriyi 6×6 bölgelerde örnekler. Komşuluk, nem, aşama veya hücre değişince ilgili bölge yenilenir. Rüzgâr ortak shader kullanır. Ada derinlik geçişi korunur.

Onaylı Round10 eşlemeleri çapa için land.mud, çime dönüş için step.grass.run, ekim için activity.ingredient, sulama için cafe.pour, dolum için fish.splash, hasat için reward.special. Yalnız yerel başarılı eylemde mevcut ses motoruna düşük seviyede gönderilir. CDN dağıtımı değişmedi.

## Doğrulama

Geçici test ortamında PGlite etkinleştirilir. Oyuncunun kurulum yapması gerekmez.

```sh
KEKIP_ISLAND_PGLITE=1 node --test --test-concurrency=1 test/city-island*.js test/city-farm*.js test/city-motion*.js tests/city-motion-socket.test.cjs test/*home* test/city-inventory* test/city-production*
```

Paket 01'in 90 kontrolü, tarım, envanter ve üretim kontrolleri birlikte çalışır. Diskteki test veritabanını yeniden açma, kuru sürenin düşülmesi, tek teslim, çakışan ekim ve hasat, son hasat sınırı, envanter yığınları, yetki iptali, bağlantı yenileme ve sahneler arası olay ayrımı kapsanır. Testlerde uzun süreler yalnız geçici veritabanında geçmiş tarih verilerek sınanır. Üretim saatine müdahale eden komut yoktur.

Yerel Chromium, yazılımsal WebGL ve gerçek Socket.IO oturumlarında Gece ile masaüstünde E, Gölge ile 410×715 dokunmatik emülasyonda işlem düğmesi kullanıldı. İki hesap senaryosunda da marulun iki dakika büyümesi beklendi. Altı tohumdan biri ekildi. Hasat sonrasında beş eski tohum, bir dönen tohum ve bir marul envanterde doğrulandı. Gölet dolumu dokunmatik koşuda 17'den 18'e çıktı. İlk mobil denemede çanta çubuğu işlem düğmesini örtüyordu. Çubuk tek simgeye küçültüldü ve tekrar denemede tarım döngüsü tamamlandı.

Test sunucusunda hesap ve kozmetik servisleri geçici verilerle çalıştı. Tarla ve gölet konumlarına karakter test düzeneğinde taşındı. Hareketin kendisi için Paket 01 regresyonları kullanıldı. Yavaş yazılımsal çizimde City zaman zaman 2D karaktere geçti. İzole tarla çiziminde 416 olgun hücre kamera açısına göre 72 ve 233 çizim çağrısıyla, WebGL hata kodu sıfır olarak ölçüldü. Bu ölçüm fiziksel cihaz FPS değeri vermez. Gerçek telefon, canlı hesap, gerçek Render yeniden başlatması ve üretim CDN ses dengesi doğrulanmadı.

## Yayın ve devir

Manuel yayından sonra mevcut bir ada ve yeni bir hesapla ilk teslimi, iki cihazda yardım izinlerini, mobil yakınlaştırmayı ve ses seviyesini kontrol et. Veritabanının önceki sürümü tarımsal alanları okumaz. Geri dönüşte araziyi veya envanter kayıtlarını silme. Paket 03 için kullanıcı kabulünü bekle. Ekipman yükseltmeleri, XP, ustalık, pazar, otomasyon ve yeni tarifler bu pakette yoktur.
