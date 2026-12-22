# KEKIP Islands · Paket 03 · Tarım mesleği

Takip [#107](https://github.com/playerpluss-debug/kekip/issues/107). [Paket 02](KEKIP-ISLANDS-PACKAGE-02.md) tarla, ürün, araç ve izin sözleşmesi korunur.

## Oyuncu akışı

Adada Tarım çubuğunu açıp yıldızlı seviye düğmesine dokun. Ustalık sekmesi bir sonraki avantajı, Mahsuller sekmesi 12 ürünün uzmanlığını ve iyi bakımdaki toplam kalite şansını gösterir. Kendi adanda Tezgâh sekmesinden çapa veya kabı seç, modelleri karşılaştır ve fiyatı onayla. Tezgâh taşınabilir. Ek bina, tamir veya henüz üretilmeyen malzeme gerekmez.

Yeni kademe satın alınınca en geniş desen seçilir. Aracı elde tutarken alan düğmesine dokunarak küçük desenlere dön. Yeni ada oturumu güvenli tekli seçimle başlar. İlk hedefe göre yön değişir. Uygun hücre sayısı ve su bedeli önceden gösterilir. Kapasite artışı su eklemez. Gölet kabı yeni sınıra kadar doldurur.

| Kademe | Seviye | Toplam XP | Araç başına KC | En geniş alan | Su |
|---|---:|---:|---:|---:|---:|
| Başlangıç | 1 | 0 | 0 | 1×1 | 18 |
| Bakır | 3 | 40 | 20 | 1×2 | 26 |
| Demir | 9 | 276 | 55 | 1×3 | 36 |
| Çelik | 20 | 1295 | 110 | 2×2 | 48 |
| Altın | 38 | 5272 | 220 | 3×3 | 66 |
| Ay Ustası | 65 | 19135 | 420 | 3×4 | 90 |

Fiyatlar her geçiş içindir. İki aracı bitirmek 1650 KC tutar. İlk kademe mevcut balık satışlarıyla erişilebilir, üst kademeler uzun vadeli KC harcaması sağlar. Kullanım maliyeti veya miktar çarpanı yok. Bunlar ilk denge değerleri. Canlı geçiş süresi ölçülmedi.

## İlerleme

- Ortak katalog public/party-lab/city-professions.js içinde. Her yeni meslek kendi anahtarını, eşiklerini, araçlarını ve ustalıklarını tanımlar. create ve addXP ortak, reward ve etkinlik kuralları tarıma özgü. Diğer mesleklerin puanlarından bağımsızdır.
- n seviyesinden sonrakine geçmek için aşağı yuvarlanan 14 + 4n + n²/9 XP gerekir. Seviye 100 sınırı 57640 XP. Ustalık sayaçları devam eder.
- Her hücrede ilk çapa 1 XP. Çime çevirince spent işareti tekrar puan almayı önler. Başarılı ekim 2, gerçekten sulanan bitki başına 2 XP. Hasat başına 9 + aşağı yuvarlanan 2√(büyüme dakikası), son hasatta ayrıca 5 ve o türün ilk hasadında ayrıca 6 XP. Doldurma ve başarısız istekler puan vermez.
- Toprak, Su ve Hasat eşikleri 5, 20 ve 60 başarılı birim. Toprak çapa ve ekimi sayar, her kademede çapa erişimi 0,1 artar. Su her kademede nem süresine %5 ekler. Seviye 15 ile aynı işlemdeki her 5 geçerli hücre için 1 su düşülür. 12 kuru bitkinin bedeli 10 sudur.
- Normalden yüksek kalite olasılığı yüzde olarak 8 + seviye/5 aşağı yuvarlanmış + Hasat kademesi × 3 + Bahçe kademesi × 2 + ürün yıldızı × 3 + iyi bakıma 4. Bahçe 3, 6 ve 12 farklı türde, ürün yıldızları aynı türün 3, 12 ve 36. hasadında açılır. Yeniden sulamada önceki nem bitişi 5 dakikadan fazla aşılmışsa bakım bonusu o hasatta kaybolur.
- Sunucu hasat öncesi p olasılığından Üstün için floor(p/4), Mükemmel için min(5, floor(p/12)) yüzde puan ayırır. Kalan p Kaliteli, diğerleri Normal. En iyi dağılım sırayla Normal %44, Kaliteli %38, Üstün %14, Mükemmel %4. Bir hasat grubuna tek kura uygulanır. Adet ve geri verilen tohum değişmez.

## Kayıt ve eş zamanlılık

city-professions.js ilk tarım erişiminde kekip_city_professions tablosunu açar. Hesap ve meslek anahtarına ait progress JSONB alanı xp, level, skills, crops ve tools saklar. Eski tarım kayıtlarında doğrulanabilir işlem geçmişi bulunmadığı için seviye 1 ve 0 XP ile başlanır. Başlangıç seti mevcut çiftçilere yeniden verilmez. Arazi ve bitki zamanları dönüştürülmez.

city-farm.js ada, çiftçi ve meslek kayıtlarını işlem içinde kilitler. Sunucu atanmış adayı, arkadaşlığı, izni, aracı, hedef uzaklığını ve hücre revizyonunu doğrular. Çoklu işlemde ada sürümü ve yön de eşleşmelidir. İlk hücre uygun olmalı. Desendeki engeller ve uygun olmayan hücreler atlanır. Su eksikse işlem tümüyle reddedilir. İzinli yardımcı kendi tohumunu ve suyunu harcar, XP ve uzmanlık yardımcıya, ürün ve son tohum ada sahibine gider. city-islands.js aynı adaya hücre değişimlerini ve görünür araç kademelerini yollar. KC ve kişisel meslek dökümü paylaşılmaz.

Yükseltmede hesap kilidi, güncel bakiye, onay, sıradaki kademe, seviye ve fiyat kontrol edilir. Aynı işlemde kekip_coin_ledger kaynağı farm_upgrade ve araç-kademe kimliğiyle bir kez borç yazılır. Mevcut ekipman kimliği korunur. metadata.farmTier envanter görünümünü taşır. Yetkili kademe meslek kaydındadır. Normal ürün eski metadata ile birleşir. Diğer yığınlar metadata.farmQuality 1–3 ile ayrılır. Gelecek ticaret ve tarifler miktarı ilgili yığından düşmeli ve kaliteyi korumalıdır. Bu paket satış fiyatını değiştirmez.

## Görseller ve ses

Özgün prosedürel Three.js (mevcut r170, MIT) model parçaları city-farm-tools.mjs içinde. Kademeye göre başlık, dişler, karşı ağırlık, gövde, ağızlık ve süslemeler değişir. city-farm-preview.mjs aynı modellerden istek üzerine görüntü üretir. Mevcut Gece ve Gölge rigleri, Paket 02 hareketleri, SVG ikonlar ve City ses bankası kullanılır. Geniş kullanımda hareket ve ağızlıktan hücrelere su izleri city-farm-view.mjs ile eşlenir. WebGL kullanılamadığında SVG araç simgesi kullanılır. Yeni harici kaynak, ücretli servis veya bağımlılık yok.

## Doğrulama ve devir

Yerel Node ve PGlite koşusunda 103/103 geçti, atlanan yok. Önceki 101 testin yanında iki yeni sınır testi var. Veritabanı ve gerçek Socket.IO senaryoları eski profil, yeniden açma, yarışan satın almalar, tekrarlı hasat ve sulama, fiyat, izin, XP, kademe, hücre grubu ve dışarıya olay sızmaması kontrolleriyle genişletildi.

```sh
KEKIP_ISLAND_PGLITE=1 node --test --test-concurrency=1 test/city-island*.js test/city-farm*.js test/city-motion*.js tests/city-motion-socket.test.cjs test/*home* test/city-inventory* test/city-production*
```

Tarayıcı incelemesi yerel Chromium ve SwiftShader ile Gece masaüstü ve Gölge dokunmatik görünümünde, test hesabı ve ileri seviye kayıt kullanılarak yapıldı. Tezgâh, mahsuller, ustalıklar ve elde araç görünümleri kontrol edildi. Yazılımsal çizim yavaşlığından dolayı bazı denemelerde 3D yükleme süresi uzatıldı, arka plan kareleri önbelleğe alındı. Bu ayarlar QA ortamına özel. Fiziksel cihaz, üretim veritabanı, canlı performans ve Render yayını doğrulanmadı. Son kontrol sonuçları ve PR için #107 kaydına bakın.

Manuel yayından sonra eski bir hesapta ürünleri ve suyu kontrol edin. İlk 40 XP ve 20 KC ile Bakır aracı açın, iki hücreyi seçip işleyin, tekli moda dönün. İzinli arkadaşla değişimi ve yeniden girişte kademe ve KC kaydını kontrol edin. Kullanıcı kabulünden sonra Paket 04 dükkân, pazar ve güvenli takas kapsamına geçebilir.
