# KEKIP CITY geliştirme durumu

## 19.0.1.1

- Taban: main, 97a95ffd393e44ad4e8997e6d7d511d1664ab9b4 (18.0.12.22).
- Teknik akış: city-world dünyayı oluşturur. city-regions dünya arayüzünü bölgeye göre yönlendirir. city.html Canvas, avatar ve giriş işleyicilerini kurar. city-art DOMContentLoaded sırasında çizimi devralır ve city-atmosphere zaman/ışık örneklerini kullanır. city-assets eski bina çizimlerine destek verir.
- Tarayıcı konsolunda `CityArt1501.assetDiagnostics()` istenen sprite dosyalarındaki yükleme hatalarını ve boyutu reddedilen cepheleri listeler. `selected` sprite adayını gösterir. `null` değeri hazır aday bulunmadığını belirtir. `CityArt1501.retryFailed()` yükleme hatası alan dosyaları yeniden sıraya alır.
- Node VM kontrolleri: sözdizimi, yükleme hatası, klasik cepheye dönüş, yeniden deneme, boyut farkı, zaman aşımı ve boş görsel.
- Kontrol noktası: Aşama 1 için 11 kalemin 1'i tamamlandı (%9). Aşamalara eşit ağırlıkla genel ilerleme %0,8.
- Sıradaki kontrol noktası: tarayıcıda yükleme ve kare süresi başlangıç ölçümleri, bellek ölçümü ve görsel regresyon temeli. Aday dalın birleştirilmesi için tarayıcı doğrulaması bekliyor.

## 19.0.1.2

- 3 Aralık 2026, canlı 18.0.12.22, uygulama içi tarayıcı, 319 × 942 CSS piksel. Alışveriş Sokağı'nda karakter sabitken yaklaşık 550 ms arayla sekiz gösterge okuması: 165, 165, 165, 165, 159, 159, 161, 165 FPS. Ayarlar 31/31 görsel gösterdi. Bu örnek kısa bir sahne gözlemidir.
- `scripts/city-browser-profile.js` içeriğini şehir açıkken geliştirici konsolunda çalıştır. Sekmeyi ve sahneyi beş saniye sabit tut. JSON çıktısında kare aralığı, motor çizim süresi, navigasyon ve desteklenen tarayıcılarda JS heap ayrı raporlanır. Tekrarlarda aynı cihaz, görünüm, kalite ve önbellek koşullarını kaydet.
- Node VM kontrolleri geçti: kare örneklemesi, navigasyon, bellek desteği olmayan tarayıcı, arka plana alınan sekme ve dinleyici temizliği. Gerçek tarayıcıda FPS göstergesi okundu ve şehir görünümü incelendi. Konsol örnekleyicisinin tarayıcı çıktısı, bellek ve yükleme başlangıç değerleri ile otomatik görsel referanslar bekliyor.
- Kontrol noktası: Aşama 1 %9, genel %0,8. Performans ölçümü kalemi kısmen tamamlandı. Aday dal ve canlı sürüm ayrı. Sıradaki iş aynı sahnede aday sürüm ile canlı sürümün tarayıcı ölçümünü ve görsel karşılaştırmasını almak.

## 19.0.1.3

- Bir nesne aynı dizi içinde taşındığında `world.rebuildSpatial()` çarpışma ve etkileşim indekslerini günceller. Motorun görünürlük indeksi artık aynı yeniden kurma sayacını izler ve eski konumu kullanmayı bırakır.
- `node --test test/city-spatial-regression.test.js` geçti (3/3). Testler 2:1 izdüşümü, taşınan nesnenin çarpışması ve görünürlüğü, karakterin önüne ve arkasına geçen nesnenin katman sırasını doğrular.
- Sürüm ve betik önbellek anahtarları 19.0.1.3'e güncellendi. Aday dalda tarayıcı ölçümü, otomatik görsel karşılaştırma ve animasyon testleri bekliyor.
- Kontrol noktası: Aşama 1'de 11 iş kaleminden 2'si tamamlandı (%18). Aşamalara eşit ağırlık verildiğinde genel ilerleme %1,5.

## 19.0.1.4

- 3 Aralık 2026, yerel Chromium Headless 159, DPR 1. Sabit gündüz başlangıç sahnesinde 18.0.12.22 ile 19.0.1.3 aynı görsellerle karşılaştırıldı. İki ekran boyutunda sayfa hatası ve motor görsel yükleme hatası: 0.
- 1280 × 800, taban → aday: 20,53 → 20,93 FPS, p95 kare aralığı 50,1 → 50,0 ms, yükleme 1540 → 1778 ms, ölçüm sonu JS heap 212 → 188 MB. RGB kanallarından en az birinde 28 birimi aşan fark görülen piksel oranı %0,044.
- 390 × 844, taban → aday: 45,25 → 47,44 FPS, p95 33,3 → 16,8 ms, yükleme 1291 → 1270 ms, ölçüm sonu JS heap 188 → 188 MB. Aynı piksel farkı ölçütüyle fark %0,017. Tek kısa yerel ölçüm, üretim performansı veya bellek sızıntısı testi sayılmaz.
- Tarayıcı kontrolü: Playwright ve Chromium kurulu ortamda `node tests/city-browser.cjs <çıktı-dizini> [taban-commit]`. Taban commit yerel Git geçmişinde bulunmalı. İsteğe bağlı `CITY_PLAYWRIGHT_MODULE` ve `CITY_CHROMIUM_PATH` dışarıdan sağlanan araçların yolunu alır. Test mevcut betikleri ve görselleri yerel olarak sunar, ölçüm JSON'u ve dört PNG üretir.
- Aşama 1: 11 işten 4'ü tamamlandı (%36). Aşamalara eşit ağırlıkla genel ilerleme %3,0. Aday dal Render'a dağıtılmadı. Sıradaki iş çizim fonksiyonlarının çakışmalarını ve güvenli modül sınırlarını mevcut testlerle incelemek.

## 19.0.1.5

- Katman sıralaması ve önbelleği `city-scene-order.js` dosyasına taşındı. Tarayıcı betiği motor öncesinde yüklenir. CommonJS ve mevcut motor API'si aynı işlevleri kullanır. Bölge geçişi önbelleği temizlemeye devam eder.
- Çizim entegrasyonu incelendi. Premium kurulum `city.html` içindeki çizim işlevlerini bilinçli olarak devralıyor ve nesne, zemin ve çiçek çiziminde eski işlevleri gerektiğinde çağırıyor. Aynı isimli iki `status` işlevi ayrı kapsamda. Biri sprite, diğeri ortam sesi durumu.
- Node 3/3 ve Chromium 2/2 geçti. Chromium karşılaştırması 18.0.12.22 tabanına karşı 1280 × 800 ve 390 × 844 ölçülerinde sabit gündüz sahnesiyle sınırlı. Piksel oranları: 1280 %0,018, 390 %0,011.
- Aşama 1: 11 işten 5'i tamamlandı (%45). Genel ilerleme %3,8. Aday dal Render'a dağıtılmadı. Sırada çizim kesişimlerinin ve kullanılmayan kodun çağrı bazında incelemesi ile animasyon senaryolarının tamamlanması var.

## 19.0.1.6

- Ortak Node testlerine su animasyonu döngüsü, rüzgârın kumaş ve bitki hareketine etkisi, azaltılmış hareket ve kesintisiz gündüz/gece ışık geçişi eklendi.
- Atmosfer motorunda okunmayan `last` değişkeni kaldırıldı. Zamanın geriye gitmesini önleyen `lastT` korunuyor. Önceki ve yeni motor altı ışık modunu kapsayan 280 zaman örneğinde aynı çıktı verdi.
- Node 6/6, Chromium 2/2. Tarayıcı kıyaslaması taban sürümün atmosfer betiğini de kullanıyor. 1280 × 800 ve 390 × 844 sabit gündüz sahnelerinde piksel farkı sırasıyla %0,007 ve %0,027. Animasyon doğrulaması Node işlev testleriyle sınırlı.
- Aşama 1: 11 işten 6'sı tamamlandı (%55). Genel ilerleme %4,5. Aday dal Render'a dağıtılmadı. Sıradaki iş görsel yükleme, yeniden deneme ve kaynak sürümleme zincirini incelemek.
## 19.0.1.7

- Manifestte SHA-256 özeti bulunan 32 klasik cephe, özetini URL sürümü olarak kullanıyor. Manifest ve ayrı arcade V2 akışı mevcut yükleme sırasını koruyor.
- Görsel kaynağı başına tek kuyruk kaydı ve dört eşzamanlı yükleme sınırı korunuyor. HTTP yeniden denemesi sabit kaynak anahtarına bağlı yeni URL kullanıyor. Başarısızlık ve toparlanma aynı kaynak kimliğiyle izleniyor.
- Node 6/6, Chromium 2/2. İki ekran boyutunda manifestli cephe isteklerinde sürüm anahtarı ve yapay 503 sonrası toparlanma doğrulandı. İki eşzamanlı yükleme, tek yeniden deneme isteği kullandı. Sabit gündüz sahnesinde piksel farkı 1280 × 800'de %0,030, 390 × 844'te %0,010.
- Aşama 1: 11 işten 8'i tamamlandı (%73). Genel ilerleme %6,1. Aday dal Render'a dağıtılmadı. Sırada kalan çizim çakışmalarının ve tekrar eden kodun çağrı bazında incelemesi var.
## 19.0.1.8

- `city.html`, eski ve premium çizim için tek kare zamanlayıcısına sahip. Sekme gizlendiğinde bekleyen kare iptal edilir. Sekme görünür olduğunda zaman farkı sıfırlanır ve bekleyen kare varsa ikinci bir istek açılmaz.
- Çizim çağrıları incelendi. Eski ve premium çiziciler kendi devam karelerini kaydediyordu. Görünürlük dinleyicisi de her görünürlük bildirimi için yeni kare kaydedebiliyordu. Görsel yedek işlevleri bu zamanlayıcı değişiminin dışında kaldı.
- Node 6/6, Chromium 2/2. Yapay görünürlük değişiminde dört gizli kare boyunca sıfır çizim, arka arkaya üç görünürlük bildirimi sonrasında dört karede dört ayrı çizim. Sabit gündüz sahnesinde piksel farkı masaüstünde %0,009, dar ekranda %0,021.
- Aşama 1: 11 işten 10'u tamamlandı (%91). Genel ilerleme %7,6. Aday dal Render'a dağıtılmadı. Kalan iş şehir motorunun bağımlılık ve çalışma sırasını tamamlayıp Aşama 1 kapanışında doğrulamak.

## Aşama 1 kapanışı · 19.0.1.9

Tarayıcıda bağımlılık ve çalışma sırası:

1. Katalog, kıyafet ve aksesuar çekirdekleri görünüm verisini sağlar. Kozmetik standardı bunları avatar arayüzüne bağlar. Hareket deposu ve hareket dosyaları avatarın animasyonlarını sağlar.
2. `city-world-1301.js` dünya verisi, 2:1 izdüşüm, hareket ve çarpışma indeksini oluşturur. `city-regions-1601.js` aktif bölgenin dünya arayüzünü sunar ve geçitleri doğrular.
3. `city-assets-1306.js` eski bina görsellerini, `city-atmosphere-1608.js` saat ve aydınlatma örneklerini, `city-scene-order.js` katman sırasını ve sıralama önbelleğini sağlar.
4. `city.html` Canvas, kamera, giriş ve ilk avatar yüklemesini kurar. `city-art-1501.js`, DOM hazır olduğunda dünyayı bağlar, premium çiziciyi kurar ve sprite isteklerini başlatır. Kare istekleri HTML'deki tek zamanlayıcıdan gelir.
5. Her karede hareket ve varsa bölge geçişi işlenir. Ardından kamera, mekânsal görünürlük, zemin ve katman sırası hesaplanır. Karakter, atmosfer ve HUD aynı kare içinde çizilir. Bölge değişince ilgili çizim önbellekleri temizlenir.

- Tam Node paketi 299/299 geçti. Mevcut soket testi için `socket.io-client@4` yerel ortamda `--no-save` ile kuruldu.
- Chromium 2/2. Başlatma sırası, şehir bölgesi, premium çizici ve Gece → Gölge geçişi doğrulandı. Sabit gündüz referansına göre piksel farkı %0,003 (1280 × 800) ve %0,022 (390 × 844).
- Aşama 1: 11/11 (%100). Genel ilerleme %8,3. Aday dal canlıya alınmadı. Sonraki kontrol noktası 19.0.2 altında bina görsellerinin netlik, taban, ölçek ve dört yön denetimi.

## 19.0.2.1

- Chromium'da 41 bina WebP dosyası açıldı: 32 yönlü cephe, 8 yedek bina ve Oyun Merkezi güney V2. Cephelerin 32/32 doğal boyutu manifestle eşleşti. Temas sayfaları şeffaf zeminde görsel olarak incelendi.
- 14 yerleşik binanın cephe yönü parsel cephesiyle eşleşiyor. Otomatik test, yerleşik cephelerin parsel izdüşümüne sığdığını ve kaynak en/boy oranını koruduğunu da doğruluyor. Kapı ve merdiven ölçeği, fiziksel taban hizası ve SVG seçenekleri ayrı inceleme bekliyor.
- Yakınlaştırma 1 ve DPR 1 için klasik kaynak genişliğinin üzerine çıkanlar: Mağaza 1,16× (525 → 611 px), Oyun Merkezi 1,28× (515 → 659 px), Belediye 1,13× (540 → 613 px). Oyun Merkezi güney V2 kaynağı 880 × 814 ve ayrı destekleniyor. Bu oranlar kaynak çözünürlüğü göstergesidir.
- Tam Node paketi 302/302. 3 yeni bina testi manifest dosya özetlerini, yerleşik cephe ölçeğini ve Oyun Merkezi V2/yedek yönünü kapsıyor. Çalışma zamanındaki çizimler bu alt sürümde değişmedi.
- Aşama 2: 14 işten 2'si tamamlandı (%14). Genel ilerleme %9,5. Aday dal Render'a dağıtılmadı. Sırada yüksek DPR'de Mağaza ve Belediye netliği ile parsel sınırı ve bina tabanının oyun içi karşılaştırması var.

## 19.0.2.2

- Mağaza ve Belediye yerel Chromium'da 1100 × 750 CSS piksel, 1,02 yakınlaştırma ve DPR 1/2 ile incelendi. Canvas arka tamponu her iki DPR'yi doğru uyguladı. Yumuşatma açık, Chromium kalite ayarı `low`. DPR 2'de yatay kaynak pikseli büyütme oranı Mağaza'da 2,27–2,51, Belediye'de 1,90–2,78. Kaynak çözünürlüğü yüksek DPR'deki netliği sınırlıyor.
- İnceleme görüntülerinde sarı parsel, pembe çarpışmanın geometrik tabanı, turkuaz cephe modelinin ön tabanı. Her iki bina için çarpışma tabanının izdüşüm genişliği 624 birim. Cephe modeli Mağaza'da 599,04 (%96), Belediye'de 586,56 (%94). Bu ölçüm oyuncu yarıçapı ve merdiven temas noktası denetiminin yerine geçmez.
- `architectureStatus()`, yaklaşık `groundWidth` ile perspektif modelinin `projectedGroundWidth` değerini ayrı sunuyor. Belediye'nin eski tahmini 611,52 idi. Çizim ve çarpışma geometrisi değiştirilmedi.
- Şehir Node testleri 10/10. Her iki bina ve DPR için dört tarayıcı gözlemi tamamlandı. Aşama 2: 14 işten 3'ü tamamlandı (%21). Genel ilerleme %10,1. Aday dal Render'a dağıtılmadı. Sırada taban, merdiven ve giriş hizasını diğer bina ailelerine genişletmek var.

## 19.0.2.3

- DPR 1 Chromium'da 14 bina oyun içinde görüntülendi. Sarı parseli, pembe geometrik çarpışma tabanını, turkuaz cephe tabanını ve turuncu giriş yaklaşımını gösterir. Mevcut giriş noktaları gerçek hareket kurallarıyla yürünebilir zemine bağlanıyor. Atölye dört adım içeriyor; diğer kapı noktaları doğrudan yaya zemini üzerinde.
- Tercih edilen cephelerin kalibre edilmiş üç taban noktası 14/14 binada geometrik çarpışma tabanı içinde. Oyun Merkezi güney V2 kaynağı tarayıcı görüntüsünde kullanıldı. Eski güney yedeğinin tek düzlemli dönüşümünde bir köşe Y yönünde 0,94 karo dışarı çıkıyor. Yedek model için yeni hizalama ve görsel regresyon doğrulaması bekliyor.
- Kapı, pencere ve merdivenlerin karakter ölçeği, bütün cephelerde ayrı görsel ölçüm gerektiriyor. Bu alt sürümde oyun çizimleri ve yerleşim değişmedi.
- Şehir Node testleri 12/12. Aşama 2: 14 işten 5'i tamamlandı (%36). Genel ilerleme %11,3. Aday dal Render'a dağıtılmadı. Sırada kapı ve merdiven ölçeği ile Oyun Merkezi yedeğinin taban uyumu var.

## 19.0.2.4

- Oyun Merkezi güney klasik yedeğinin üç taban noktası dünya koordinatlarında çarpışma alanına sığdırıldı. Tek parçalı çizim ve mevcut oranlar korunuyor. Model yaklaşık %9 eşit ölçeklendi. Taban genişliği 645,12 → 586,46 birim. V2 ve fiziksel çarpışma alanı değişmedi.
- Yerel Chromium'da V2 isteği 404 ile engellendi ve eski/yeni klasik yedek aynı görüşte doğrulandı. V2 açık kontrolü de kaydedildi. Girişteki Gece karakteri kapı ve merdiven karşılaştırması için görüntülendi. Bu tek bina görüntüsü, tüm aileler için ölçek denetiminin yerine geçmez.
- Şehir Node testleri 13/13. Yeni test eski dönüşümde taban sınırında başarısız oldu ve düzeltmeden sonra geçti.
- Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Aday dal Render'a dağıtılmadı. Sırada kapı, pencere ve merdiven ölçümlerini diğer bina ailelerine genişletmek var.

## 19.0.2.5

- Gece, aynı ölçekle 14 bina girişinde görüntülendi. Şeffaf karakter karesinde görünür yükseklik yaklaşık 85 CSS px (yakınlaştırma 0,8364 ve DPR 1). Sekiz girişte karakter ve görünür cephe doğrudan kıyaslanabiliyor. Kuzey ve batıya bakan diğer altı girişte karakter, sabit izometrik kameradan bina arkasında kalıyor. Kapı/pencere/merdiven ölçülerini standartlaştırma kalemi açık.
- Oyun Merkezi V2 varlık kontrolü başarılı olup görsel yüklemesi başarısız olduğunda, klasik cephe çizilirken giriş döşemesi de çiziliyor. Yerel Chromium testi HEAD 200 ve görsel GET 503 ile durumu üretti ve döşemenin gerçek Canvas çağrısını doğruladı.
- Şehir Node testleri 13/13. İki Chromium görünümü ve ek klasik cephe hata senaryosu geçti. Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Aday dal Render'a dağıtılmadı.
- Sırada görünür ön cephelerin kapı ve pencere sınırlarını ölçmek ve arka girişler için kaynak görselden ayrı ölçüm almak var.

## 19.0.2.6

- 14 yerleşik cephenin kaynak görseli cetvelle incelendi. Dokuz görünür kapıda, seçili yakınlaştırmada (0,8364) Gece'nin yaklaşık 84,66 CSS px yüksekliğiyle karşılaştırma yapıldı. Görünür konut kapıları 0,90–0,94×, ticaret ve kamu kapıları 1,02–1,47×. Beş kuzey/batı konut görselinde kapı çizilmemiş; bu cephelere kapı yüksekliği atanmadı.
- Merdivenlerde görünen izdüşüm aralığı kaydedildi. Bu aralık perspektif derinliğini de içerir. 70 pencere ışık maskesinin ölçüleri alındı. Maskeler pencerenin tamamını temsil etmiyor.
- Şehir Node testleri 14/14. Yeni test pencere maskelerinin kaynak WebP sınırına ve tek projeksiyon düzlemine sığmasını doğruluyor. Çalışma zamanı bu alt sürümde değişmedi.
- Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Aday dal Render'a dağıtılmadı. Sırada konut ön cephelerinde kapı ölçeğini küçük bir görsel denemeyle doğrulamak ve kapısız arka cepheleri giriş planıyla karşılaştırmak var.

## 19.0.2.7

- House1 doğu cephesinde kapı ölçeği denendi. 0,9792 yakınlaştırmada mevcut açıklık yaklaşık 90,81 CSS px, Gece 99,11 px. Eşik sabitken 1,10× karakter yüksekliği (109,02 px) için sundurma altında yaklaşık 0,70 px kalıyor. Görsel ölçüm yaklaşık olduğundan bu büyütme uygulanmadı.
- Kapısız kuzey/batı cephesi seçilen beş konutun görünür doğu/güney yol bağlantıları tarandı. House2 için doğu girişi seçildi; kapılı `house-blue-east.webp` yaya yoluna açılıyor. Aynı Chromium kadrajındaki önce/sonra görselleri doğrulandı. Bina ve çevre nesnelerinin dünya verileri, peyzaj ve diğer parseller karşılaştırmada aynı kaldı.
- Şehir Node testleri 15/15. Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Aday dal Render'a dağıtılmadı. Sırada kalan konutların cephe/yol bağlantılarını tek tek görsel olarak değerlendirmek ve dar sundurmalı kapılar için kaynak çizim seçeneklerini incelemek var.

## 19.0.2.8

- House3, House5, House6 ve House8'in giriş seçenekleri 8 Chromium kareyle karşılaştırıldı. House5 ve House6 mevcut kapılı doğu cephelerini seçiyor ve kapılar hemen yanı başındaki yaya zeminine bağlanıyor. Bina konumu ve geometrik çarpışma tabanı aynı. House5 parselinde otomatik yerleşim bir posta kutusu ve dört peyzaj yatağı ekledi; diğer parseller ve nesneler aynı kaldı.
- House3'ün doğusunda uygun bağlantı bulunamadı, güney yaklaşımı engelli. House8'de güney yaya zemini uygun ancak mevcut mavi güney görselinin taban düzeltmesi ve pencere maskeleri eksik. İki ev mevcut cephe yönünü koruyor.
- Şehir Node testleri 15/15. Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Aday dal Render'a dağıtılmadı. Sırada mavi güney cepheyi kalibre ederek House8 için görsel deneme yapmak var.

## 19.0.2.9

- Mevcut 548 × 621 mavi güney cepheye üç taban noktası ve dört pencere/iki fener maskesi eklendi. House8'in kapılı güney cephesi mevcut yaya yoluna açılıyor. Çizilen taban genişliği 436,8 birim ve üç ölçüm noktası çarpışma tabanının içinde.
- Chromium'da kuzey/güney önce-sonra ve güney gece çekimi doğrulandı. Bina konumu ve fiziksel taban değişmedi. House8 parselinde otomatik yerleşim bir posta kutusu ve bir peyzaj yatağı ekledi.
- Şehir Node testleri 16/16. Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Aday dal Render'a dağıtılmadı. Kalan konut yönü sorunu House3'ün batı parseli. Sırada House3 için mevcut yaya yoluna uygun çözüm ve dar kapılarda kaynak çizim seçeneği var.

## 19.0.2.10

- House3 kapılı kırmızı doğu cephesini kullanıyor. Bir karo genişliğinde beş karoluk yeni yaya yolu, doğu kapısını bloğun kuzeyindeki mevcut kaldırıma bağlıyor. Node ve Chromium hareket kontrolleri doğu kapısından kuzey kaldırımına kesintisiz ilerliyor.
- Önce/sonra Chromium görüntüleri incelendi. Bina konumu, çarpışma alanı ve diğer parseller aynı kaldı. Otomatik yerleşim House3'e bağlı bir posta kutusu ve beş çiçekliği yeniden konumlandırdı.
- Şehir Node testleri 17/17. Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Dar konut kapıları için kaynak görsel düzeltmeleri bekliyor. Sıradaki iş mevcut vektör ve raster seçeneklerinin karakter ölçeğini, cephe karakterini ve sundurma boşluğunu karşılaştırmak. Aday dal Render'a dağıtılmadı.

## 19.0.2.11

- House1 doğu, House4 doğu ve House7 güney cepheleri mevcut WebP ve eşleşen SVG ile aynı Chromium görüşünde, aynı karakter ve 0,918 yakınlaştırmayla karşılaştırıldı. Üç SVG'nin metadata taban genişliği 480 ve yönü parsel ile aynı. SVG'ler yalnızca yerel doğrulama oturumunda kayıt değiştirilerek görüntülendi.
- SVG seçenekleri düz çatı/duvar grafikleri ve ayrı mimari oranlar taşıyor. Üçünde de görünür kapı Gece'den kısa ve WebP'deki dar açıklık sorununa çözüm sunmuyor. Mevcut onaylı WebP çizimleri oyunda korunuyor. Kapı eşiği, sundurma ve merdivenleri birlikte uyarlayan kaynak çizim gerekiyor.
- Şehir Node testleri 18/18. Yeni test SVG kaynak boyutu, parsel yönü ve metadata taban genişliğini doğruluyor. Çalışma zamanı değişmedi.
- Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Render dağıtımı yapılmadı. Sırada onaylı WebP'lerde şeffaf kenar ve kesim denetimi, ayrıca yeni konut çizimi gerektiren kapı/merdiven noktalarının kaydı var.

## 19.0.2.12

- Chromium'da 41 bina WebP'si şeffaf kenar ve kesim bakımından tarandı. Açık ve koyu zeminde belirgin beyaz saçak görülmedi. Belediye yedeğinde eşik ölçütünü karşılayan bir açık renk kenar pikseli vardı. Çizimde görünür bir saçak oluşturmadı.
- Klasik Oyun Merkezi görselleri yeniden kesim adayları. En uzun bitişik opak sınır kuzeyde 88 px, batıda 31 px, doğuda 23 px, güneyde 17 px. Güney V2 opak sınır teması göstermedi. Eski Mağaza yedeğinde iki piksellik tepe teması var. Sınır teması tek başına eksik çizimi kanıtlamaz. Mevcut kaynakların pikselleri değiştirilmedi.
- Kaynak çizim sırası: klasik Oyun Merkezi kuzey/batı için kesilmemiş kaynak; yüksek DPR için Mağaza ve Belediye güney; dar konut kapıları için kırmızı doğu/güney ile mavi doğu çiziminde kapı, sundurma ve merdivenin birlikte uyarlanması. Diğer yönlerde yeni kapı ölçümü tamamlanmalı.
- Tekrarlanabilir denetim: Playwright ve Chromium ile `node scripts/city-asset-edge-audit.cjs <çıktı-dizini>`. Denetim 41 dosyada çalıştı. Araç JSON ve açık/koyu zemin karşılaştırmaları üretir. Eşik değerleri bir inceleme işareti olarak raporlanır.
- Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Render dağıtımı yapılmadı. Sırada dört yönlü Oyun Merkezi için mevcut kaynak seçeneklerini incelemek ve kesilmemiş kaynak varsa ilk yedek cepheyi doğrulamak var.

## 19.0.2.13

- Dört klasik Oyun Merkezi WebP dosyasının SHA-256 özeti, ilk facade manifest commit'i 500ba1ae728ddbe3453551ffa1ed7d27c48b20ee ile eşleşiyor. İlk eklemede ayrı kesilmemiş ana kaynak bulunmadı. Güney V2 daha büyük ve farklı cephe yönündeki klasik dosyaların yerine kullanılamıyor. Genel `games.webp` yedeği de yönlü kuzey çizimiyle aynı kaynak değil.
- Dört yönün klasik WebP ve mevcut Art Deco SVG seçenekleri Chromium'da aynı kadrajda çizildi. SVG geometrik tasarımı, mevcut neon Oyun Merkezi'nin mimarisini ve görsel ayrıntılarını taşımadığından çalışma zamanında seçilmedi. Kuzey/batı için kesilmemiş eşdeğer kaynak hâlâ gerekli.
- Şehir Node testleri 19/19. Yeni test dört yönün kendi WebP/SVG seçeneklerini ve V2'nin güneyle sınırlı kalmasını doğruluyor. Çalışma zamanı bu adımda değişmedi.
- Aşama 2: 14 işten 6'sı tamamlandı (%43). Genel ilerleme %11,9. Render dağıtımı yapılmadı. Sırada konut çeşitliliği için mevcut onaylı görsellerin, bahçe ve mimari seçeneklerle kullanımını değerlendirmek var.

## 19.0.2.14

- House6, House4'ten farklı bir cephe görünümü için onaylı mavi güney görselini kullanıyor. Güney kapısı mevcut yaya yoluna açılıyor. Bina ve çevre nesnelerinin konumu, çarpışma alanı ve diğer parseller aynı kaldı.
- Sekiz konutun mevcut taş ve kenar renkleri korunarak dört eşik deseni kullanıldı. Romb, haç, çerçeveli karo ve uzun baklava örnekleri gerçek Chromium görüntüsünde incelendi. Desenler mevcut eşik taşlarının üstünde çiziliyor.
- Şehir Node testleri 20/20. House6 doğu/güney karşılaştırması ve dört desenin yakın görünümü doğrulandı. Aşama 2: 14 işten 7'si tamamlandı (%50). Genel ilerleme %12,5. Aday dal Render'a dağıtılmadı. Sırada cephelerin 2:1 perspektifi ve aşırı esneme denetiminin tüm bina ailelerinde tamamlanması var.

## 19.0.2.15

- Tercih edilen 14 yerleşik cephede taban kenarı eğimleri +0,5 ve −0,5. İki çizim düzlemi tabandan çatıya ortak sınırda birleşiyor. Ölçümler Oyun Merkezi'nin varsayılan V2 cephesini içeriyor; eski güney yedeği tek düzlemli ve ayrı test ediliyor.
- Belediye'de iki cephenin yatay ölçekleri aynı kaldı. Ortak dikey ölçek geometrik ortalamayla dengelendi. En büyük yatay/dikey ölçek farkı 1,248× → 1,208×. Üç ölçüm noktası, 586,56 birim taban genişliği ve fiziksel çarpışma alanı korunuyor. Önce/sonra Chromium görüntüleri incelendi.
- Şehir Node testleri 22/22. Aşama 2: 14 işten 8'i tamamlandı (%57). Genel ilerleme %13,1. Render dağıtımı yapılmadı. Sırada kalan bina görsellerinde kaynak çözünürlüğü ve yeni konut çizimi gerektiren öğeleri ele almak var.

## 19.0.2.16

- Beş görünüm profili için 14 yerleşik cephe ve Oyun Merkezi klasik yedeğinin kaynak pikseli büyütmesi ölçüldü. Varsayılan masaüstü yakınlaştırması ve DPR 2'de en yüksek yerel büyütme: Belediye 2,867×, Mağaza 2,780×, klasik Oyun Merkezi yedeği 2,744×, Kütüphane 2,399×. Varsayılan Oyun Merkezi V2 1,756×.
- DPR 2 için yaklaşık kaynak hedefleri, aynı kırpım ve oran varsayımıyla: Belediye güney 1548 × 1652, Mağaza güney 1460 × 1616, Kütüphane güney 1418 × 1308. Bunlar yüksek çözünürlüklü çizim hedefleri; mevcut dosyaların yeniden örneklenmesiyle yeni ayrıntı oluşmaz.
- Konut kaynak çizimi listesi: kırmızı doğu ve güney, mavi doğu kapılarında kapı kemeri/sundurma/eşik/merdiven birlikte ele alınmalı. Mavi güney için House6 ve House8 ölçeğinde kapı boşluğu ayrı ölçülmeli. Oyun Merkezi kuzey ve batı için kesilmemiş kaynak bulunamadı.
- Denetim komutu: `node scripts/city-facade-resolution-audit.cjs`. Canvas DPR 2 ve mevcut cephe seçimi Kütüphane, Kafe ve House6'da Chromium ile doğrulandı. Şehir Node testleri 22/22. Çalışma zamanı değişmedi.
- Aşama 2: 14 işten 8'i tamamlandı (%57). Genel ilerleme %13,1. Render dağıtımı yapılmadı. Sırada Kütüphane çatısındaki iki düzlem birleşimini yüksek DPR'de incelemek ve güvenli bir düzeltme varsa test etmek var.

## 19.0.2.17

- Kütüphane güney cephe çatı sırtı kaynak WebP ve Chromium DPR 2 çıktısında karşılaştırıldı. Açık renkli sırt kiremitleri kaynak çizime ait ve korunuyor. Düzlemler arası geçiş eski 225 kaynak pikseli sınırı yerine kornişin üstündeki 284 piksele kadar kademeli uygulanıyor. Cephe duvarı, kaynak görsel ve 541,44 birim taban genişliği aynı kaldı.
- Şehir Node testleri 23/23. Yeni test geçişin alt kiremit sırasına ulaştığını ve korniş ile taban bölgesinde sıfırlandığını doğruluyor. Chromium DPR 2 öncesi/sonrası görüntüleri incelendi.
- Aşama 2: 14 işten 8'i tamamlandı (%57). Genel ilerleme %13,1. Render dağıtımı yapılmadı. Sırada kalan özgün bina kaynaklarını ve uygulamaya hazır dış mekân işlerini kontrol etmek var.

## 19.0.3.1

- Kaynak çizim gerektiren Aşama 2 işleri (8/14) açık. Yol ağı çalışması bağımsız ilerliyor.
- Park terasının önündeki sekiz döşeli hücre, doğu-batı yaya yolundan bir sıra ahşap zeminle ayrılıyordu. İki hücrelik park taşı bağlantısı eklendi. Aynı dünya veri kaynağı yeni döşemeyi yaya yolu olarak tanıyor.
- Dört komşulu serbest yol hücresi merkezleri iki bağlı kümeden (4549 + 8) bir kümeye (4559) geçti. Chromium önce/sonra görünümü ve hareket testi doğrulandı. Nesne, peyzaj ve parsel verileri aynı kaldı.
- Şehir Node testleri 24/24. Aşama 3: 15 işten 1'i tamamlandı (%7). Genel ilerleme %13,7. Render dağıtımı yapılmadı. Sırada ana yollar, mahalle yolları ve yaya yollarını genişlik ve kavşak davranışına göre incelemek var.

## 19.0.3.2

- Yol planı dikdörtgenlerinin kısa kenarı sayıldı: 23 taşıt/yol bölümü, 1–4 karo; yaya yolları 8 bölüm, 1–2 karo. Bir karo genişlikli yol kaydı meydan çevresindeki kenar parçası. Gerçek kesitler birleşimlerde dikdörtgenlerin üst üste binmesiyle değişiyor.
- Park (23,30) ve konut (26,38) bağlantılarında kaldırıma dik olarak gelen yaya yolu önünde iç bordür açıldı. Yola paralel yürüyüş şeridinde bordür korunuyor. Yol sınıfı, çarpışma ve nesne yerleşimi değiştirilmedi.
- Şehir Node testleri 25/25. İki kavşak Chromium DPR 2 öncesi/sonrası ile doğrulandı. Aşama 3: 15 işten 2'si tamamlandı (%13). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %14,2. Render dağıtımı yapılmadı. Sırada yol hiyerarşisini ana rota, mahalle bağlantısı, meydan kenarı ve yaya yolu olarak netleştirmek var.

## 19.0.3.3

- Dünya verisi ana yol, mahalle bağlantısı, meydan kenarı, kıyı yolu, yürüyüş yolu ve kaldırım işlevlerini `roadRoleAt(x,y)` ile sunuyor. Mini harita bu rolleri ayrı renklerle gösteriyor.
- Tüm 16.384 hücre merkezinde önce/sonra yüzey, yürüyüş sınıfı ve çarpışma sonucu aynıydı. Nesne, peyzaj ve parsel verileri de aynı kaldı. Chromium mini haritasında altı rolün rengi doğrulandı.
- Şehir Node testleri 26/26. Aşama 3: 15 işten 3'ü tamamlandı (%20). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %14,8. Render dağıtımı yapılmadı. Sırada genişlikleri rol bazında karşılaştırmak ve gerçek darboğazları tespit etmek var.

## 19.0.3.4

- Planlanan kesit genişlikleri: ana yollar 2–4 karo, mahalle yolları 2 karo, meydan kenar parçaları 1–4 karo, özel yürüyüş yolları çoğunlukla 1–2 karo. Birleşimlerde gerçek kesit bu ölçülerden daha geniş olabilir.
- Döşeli ve serbest hücre merkezleri, komşuya gerçek hareketle geçilebildiğinde bağlandı. Ana yollarda ağ ayıran tek hücre bulunmadı. Parkın batı yaklaşımında dört hücreden birinin kapanması 12–15 hücreyi ayırabiliyordu. Dört döşeme hücresi eklendi ve bu dört dar nokta kalktı. Ağ 4559 → 4563 bağlı hücre. House3'ün tek bina kolu ayrı bir dar geçit olarak kalıyor.
- Batı park bankı otomatik yerleşimde 0,5 karo geri çekildi ve oturma noktası erişilebilir kaldı. Diğer nesne ve parseller değişmedi. İki yürünebilir sıra ve önce/sonra görünüm Chromium'da doğrulandı. Şehir Node testleri 27/27.
- Aşama 3: 15 işten 4'ü tamamlandı (%27). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %15,3. Render dağıtımı yapılmadı. Sırada kavşak biçimlerini ve zemin geçişlerini görünür saha örnekleriyle incelemek var.

## 19.0.3.5

- Kavşak çizicisi dik açıyla birleşen yol parçalarını ortak kenar üzerinden de tanıyor. Birleşimin iki yanında gerçek taş döşeme bulunması gerekiyor. Önceden tanınan üst üste binen kavşak kuralları korunuyor.
- Park bağlantısının iki ucunda mevcut kavşak taşı çiziliyor. Dünya yüzeyi, su sınırı, yürünebilirlik ve çarpışma değişmedi. İki uç Chromium DPR 2 öncesi/sonrası görüntülerinde incelendi. Şehir Node testleri 28/28.
- Aşama 3: 15 işten 5'i tamamlandı (%33). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %15,9. Render dağıtımı yapılmadı. Sırada park taşı, ahşap teras ve çim arasındaki zemin geçişleri var.

## 19.0.3.6

- Park taşının ahşaba ve çime bakan kenarları artık ayrı. Ahşap birleşiminde ince sıcak tonlu derz, çim birleşiminde yarı saydam ve kesintili yumuşak kenar var. Çizim mevcut karo önbelleğine işleniyor. Yol genişliği, dünya yüzeyi ve çarpışma değişmedi.
- Teras ve çim örnekleri Chromium DPR 2 öncesi/sonrası görüntülerinde doğrulandı. Şehir Node testleri 29/29.
- Aşama 3: 15 işten 6'sı tamamlandı (%40). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %16,4. Render dağıtımı yapılmadı. Sırada yol ve kaldırım üzerindeki dekorların gerçek geçiş alanıyla çakışmalarını denetlemek var.

## 19.0.3.7

- 168 nesnenin çarpışma ayak izi ve 20 mevcut etkileşim noktası kontrol edildi. İşaretli yürüyüş alanına değen tek nesne, yürünmesi amaçlanan gölet iskelesi. Bank, lamba, çiçeklik ve diğer dekorların katı tabanı yolu kapatmıyor. Bütün mevcut etkileşim noktaları serbest.
- Yerleşim raporu artık bankların son yönlendirme adımından sonraki konumu gösteriyor. Önceki raporda bazı banklarda ara konumlar kalmıştı. Gerçek nesneler, parseller ve peyzaj bu adımda değişmedi.
- Chromium'da batı park bankında oturma ve gölet iskelesinde balık tutma başlatılıp bitirildi. Şehir Node testleri 31/31. Aşama 3: 15 işten 7'si tamamlandı (%47). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %17,0. Render dağıtımı yapılmadı. Sırada bölgelerin zemin karakteri ve harita kenarındaki düz boşluklar var.

## 19.0.3.8

- Sınır dışındaki tek renk alan, mevcut çim veya su dokusuyla çiziliyor. Desen ilk kullanımda önbelleğe alınıyor ve dünya sınırı dışına kırpılıyor. Dünya içinde yeni zemin döşemesi, nesne veya geçilebilir hücre eklenmedi.
- Chromium'da kuzey kara kenarı ve kıyı önce/sonra incelendi. Aynı 20 × 20 örneklerde tek renk yerine sırasıyla 267 ve 192 farklı RGB değeri ölçüldü. Örnekler yürünebilir alanın dışında. Tarayıcı testine iki örnek eklendi.
- Şehir Node testleri 31/31. Chromium karşılaştırması iki ekran boyutu ve kenar kontrolleriyle geçti. Aşama 3: 15 işten 8'i tamamlandı (%53). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %17,5. Render dağıtımı yapılmadı. Sırada mahalle, ticaret ve kültür bölgelerindeki zemin karakterini geliştirmek var.

## 19.0.3.9

- Ticaretin yerel taş ve kaldırımında hafif leylak, kültür bölgesinde soğuk kireçtaşı, konut mahallesinde sıcak taş tonları kullanılıyor. Ana akslarda ortak taş paleti, kıyı ve parkta mevcut ayrı paletler korunuyor.
- Üç bölge Chromium DPR 2 öncesi/sonrası görüntülerinde incelendi. Değişiklik mevcut taş dokusu ve önbelleği kullanıyor. Yol sınıfı, yüzey kimliği ve çarpışma aynı kaldı. Şehir Node testleri 32/32.
- Aşama 3: 15 işten 9'u tamamlandı (%60). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %18,1. Render dağıtımı yapılmadı. Sırada büyük boş alanları değerlendirip gelişim rezervlerini koruyan bir yerleşim düzeltmesi seçmek var.

## 19.0.3.10

- House3 doğu girişindeki çıkmaz yaya yolu dört karo uzatılarak güney kaldırımına bağlandı. Geçiş kuzey ve güney kaldırımları arasında iki uçlu ve rezervlerin dışında. Serbest döşeli hücre ağı 4563 → 4567. House3 kolundaki tek hücreli kopma noktaları kalktı.
- Bina, nesne ve parsel verileri aynı kaldı. Otomatik yerleşim yalnızca House3'e bağlı dört çiçekliği yeniden konumlandırdı. Chromium önce/sonra ve kesintisiz yaya geçişi doğrulandı. Şehir Node testleri 33/33.
- Aşama 3: 15 işten 10'u tamamlandı (%67). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %18,7. Render dağıtımı yapılmadı. Sırada yol işlevlerine göre standart kesitleri ve mevcut istisnaları incelemek var.

## 19.0.3.11

- Standart kesit kaldırım hariç yerel sokaklarda 2 karo, ana akslarda 2–4 karo. Meydan çevresindeki 1–4 karo, çeşme ve girişlere göre mevcut sınırlarını koruyor. Kuzey kıyısı bağlantısında promenada geçmeden önce dört kesit 1 karoya daralıyor.
- Kumsalda döşemesi bulunmayan 15 kesit üç yol tanımından çıkarıldı. 16.384 hücrede yüzey, yol rolü, geçilebilirlik ve çizim profili aynı kaldı. Nesneler ve kavşaklar karşılaştırıldı.
- Şehir Node testleri 34/34. Masaüstü ve mobil Chromium kontrolleri geçti. Aşama 3: 15 işten 11'i tamamlandı (%73). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %19,2. Render dağıtımı yapılmadı. Sırada meydan ve kıyı geçişlerinde görsel döşeme ile yürünebilir alanın uyumunu incelemek var.

## 19.0.3.12

- İç gölet iskelesinin su üzerindeki tahta döşemesinde yürünebiliyor. Oyuncu yarıçapı iskele kenarlarında korunuyor. Gölet çarpışması yalnızca iskele döşemesi içinde gevşetildi. Kıyı iskelesi, açık su ve meydan çeşmesinin sınırları korundu.
- 0,05 karo aralıklı karşılaştırmada serbest hâle gelen 600 örneğin tamamı iç iskele sınırında. Chromium önce/sonra geçişi ve balık tutma noktasının erişimini doğruladı. Şehir Node testleri 35/35.
- Aşama 3: 15 işten 12'si tamamlandı (%80). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %19,8. Render dağıtımı yapılmadı. Sırada bina girişlerinin kaldırımlar ve ana akslarla bağlantısını toplu doğrulamak var.

## 19.0.3.13

- 14 bina cephesi ticaret ana aksından başlayarak kesintisiz yaya ağı üzerinden doğrulandı. Test, ağdaki komşu karoları ve kapı yaklaşımlarını gerçek hareket ve çarpışma kurallarıyla iki yönde geçiyor. Dükkan ve oyun merkezinin aktif etkileşim noktalarını da denetliyor.
- Haritada düzenleme gerekmedi. Şehir Node testleri 36/36. Aşama 3: 15 işten 13'ü tamamlandı (%87). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %20,3. Render dağıtımı yapılmadı. Sırada otomatik yerleşimin yol çalışmaları sırasında ilgisiz nesneleri oynatma riskini denetlemek var.

## 19.0.3.14

- Aşama 3 öncesi yerleşimle 168 nesne, 60 bitki yatağı, parseller ve sekiz konut giriş döşemesi karşılaştırıldı. Parkta genişletilen yola taşan batı meydan bankı yarım karo kaymış; House3 bağlantısı dört çiçek yatağını yeniden sıralamış. Bunlar dışında yerleşim farkı bulunmadı.
- 23 sabit anıt ve etkileşimli nesnenin kabul edilen konumu, erişim noktası ve etkileşim kimliği regresyon testinde denetleniyor. Bu sürümde harita düzenlenmedi. Şehir Node testleri 37/37.
- Aşama 3: 15 işten 14'ü tamamlandı (%93). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %20,9. Render dağıtımı yapılmadı. Sırada yol ağının bütününü ve korunan sınırları birlikte doğrulamak var.

## 19.0.3.15

- 4.567 işaretli yaya karosunun tamamı gerçek hareket kurallarıyla iki yönlü tek ağa bağlanıyor. Döşemeler yol işleviyle uyumlu, deniz ve gelişim rezervlerinin dışında. İki planlı güney çıkışı pasif. Parktaki tek dar uç bir terminal karosuna hizmet ediyor ve geçiş güzergâhını bölmüyor. Harita düzenlenmedi.
- Şehir Node testleri 37/37. Masaüstü ve mobil Chromium kontrolleri geçti. Depo genelinde 329/330 test geçti. Yerel Socket.IO testi bu oturumda WebSocket bağlantı hatası verdi.
- Aşama 3 tamamlandı (15/15). Aşama 2 kaynak işleri açık (8/14). Genel ilerleme %21,4. Render dağıtımı yapılmadı. Sırada Aşama 4 kapsamında merkez meydanı yerleşimi var.

## 19.0.4.1

- Meydanın kuzey girişinde iki bank çeşme ekseninin iki yanına yerleştirildi. Saat güneybatı köşesine, mevcut saksı güneydoğu köşesine taşındı. Çeşme, yollar ve meydan dışındaki nesneler korundu. Bank girişleri kuzey döşemesinden erişilebilir.
- Chromium önce/sonra karşılaştırmasında merkez yaklaşımı artık bankta kesilmiyor. Şehir Node testleri 38/38. Aşama 4: 14 işten 1'i tamamlandı. Genel ilerleme %22,0. Render dağıtımı yapılmadı. Sırada çeşme tasarımı var.

## 19.0.4.2

- Çeşme sekizgen taş hazne, derzli açık renk bordür, ikinci bir su kasesi ve daha küçük mor kristalle yeniden çizildi. Taban mevcut çarpışma alanı üzerinden hesaplanıyor. Çeşmenin konumu ve kuzey yaklaşımı korundu.
- Chromium önce/sonra görünümü ve giriş geçişi doğrulandı. Şehir Node testleri 38/38. Aşama 4: 14 işten 2'si tamamlandı. Genel ilerleme %22,6. Render dağıtımı yapılmadı. Sırada suyun kademeler arasındaki akışı, köpük ve dalgalar var.

## 19.0.4.3

- Üst kaseden üç su akışı alt hazneye dökülüyor; temas noktalarında köpük ve su yüzeyine kırpılan halkalar çiziliyor. Azaltılmış hareket tercihinde damlalar kaldırılıyor ve halkalar sabitleniyor. Çeşme ve yürüyüş sınırı aynı.
- Chromium'da önce/sonra ve azaltılmış hareket görünümü kontrol edildi. Şehir Node testleri 39/39. Aşama 4: 14 işten 3'ü tamamlandı. Genel ilerleme %23,2. Render dağıtımı yapılmadı. Sırada meydan taşlarının deseni ve renkleri var.

## 19.0.4.4

- Meydana şaşırtmalı açık taş döşeme, dört yönde açıklıklı mor ve pirinç bordür ve çeşmeyi çevreleyen sekizgen kakma eklendi. Çizim mevcut meydan karo önbelleğini kullanıyor. Yürüyüş ağı ve meydan nesneleri aynı.
- Chromium masaüstü önce/sonra ve mobil görünümü ile çeşmeye yaklaşım doğrulandı. Şehir Node testleri 39/39. Aşama 4: 14 işten 4'ü tamamlandı. Genel ilerleme %23,8. Render dağıtımı yapılmadı. Sırada meydan saatinin görüşünü, zaman bağlantısını ve kent mobilyalarıyla açıklığını doğrulamak var.

## 19.0.4.5

- Meydan saatinde rakam ve ana işaretlerin kontrastı artırıldı. Akrep koyu, yelkovan pirinç tonunda; gece kadranda sıcak aydınlık var. Saatin güneybatıdaki yeri ve oyun içi saat kaynağı korundu.
- Chromium masaüstü, mobil ve 00:00 gece kadrajı kontrol edildi. Kesirli saat ve gece yarısı akrep/yelkovan açıları test edildi. Şehir Node testleri 40/40. Aşama 4: 14 işten 5'i tamamlandı. Genel ilerleme %24,4. Render dağıtımı yapılmadı. Sırada meydan peyzajı var.

## 19.0.4.6

- Çeşmenin iki yanındaki saksılar açık taş çerçeveli alçak çiçeklikler olarak çizildi. Küçük çiçek ve yapraklar mevcut rüzgâr ve azaltılmış hareket ayarına uyuyor. Çiçekliklerin konumu ve çarpışma alanı korundu.
- Chromium önce/sonra yakın planda saat görüşü ve kuzey yaklaşımı doğrulandı. Her iki çiçeklik de işaretli yaya ağının dışında. Şehir Node testleri 40/40. Aşama 4: 14 işten 6'sı tamamlandı. Genel ilerleme %25,0. Render dağıtımı yapılmadı. Sırada karşılıklı oturma düzeni var.

## 19.0.4.7

- Kuzey meydanındaki iki bank birbirine bakıyor. Banklara yer açmak için yanlarındaki iki lamba .75 karo güneye alındı. Meydan saati, çiçeklikler ve yaya ağı korundu.
- Chromium'da kuzey yaklaşımı ile iki bankta oturma ve kalkma çalıştı. Şehir Node testleri 40/40. Aşama 4: 14 işten 7'si tamamlandı. Genel ilerleme %25,6. Render dağıtımı yapılmadı. Sırada meydana özgü KEKIP ayrıntıları var.

## 19.0.4.8

- Kuzey meydan girişine mor taş ve pirinç kenarlı KEKIP kakması eklendi. Harfler düz taş şeritleri olarak çiziliyor ve mevcut zemin karo önbelleğine giriyor. Konum, lambaların arkasında kaybolmaması için tarayıcı önizlemesinde ayarlandı.
- Masaüstü önce/sonra ve mobil Chromium görünümleri ile çeşme yaklaşımı doğrulandı. Şehir Node testleri 40/40. Aşama 4: 14 işten 8'i tamamlandı. Genel ilerleme %26,2. Render dağıtımı yapılmadı. Sırada meydanın gündüz ve gece atmosferi var.

## 19.0.4.9

- Gündüz çeşme suyunda yumuşak yansıma var. Gece su ve çeşme çevresi serin tonla, KEKIP kakması sıcak tonla aydınlanıyor. Yerel ışıklar oyun saatinin gece değerine bağlı ve yalnızca ekrana yakınken çiziliyor.
- Chromium'da aynı kadrajda 12:00 gündüz ve 00:00 gece doğrulandı. Gece örneklerinde çeşme ve kakma aydınlandı; meydan dışındaki örnek aynı kaldı. Şehir Node testleri 40/40. Aşama 4: 14 işten 9'u tamamlandı. Genel ilerleme %26,8. Render dağıtımı yapılmadı. Sırada meydan mobilyalarının görüş ve geçiş açıklığı var.

## 19.0.4.10

- Çeşme yanındaki iki çift kollu lamba, mevcut tek kollu modelle değiştirildi. Saatin kadranı ve bankların çevresi daha açık görünüyor. Lamba, saat ve bankların konumu ve çarpışma alanı aynı; iki lamba tabanı da işaretli yaya ağının dışında.
- Chromium'da masaüstü önce/sonra, gece ve mobil görünüm ile çeşme yaklaşımı kontrol edildi. Şehir Node testleri 41/41. Aşama 4: 14 işten 10'u tamamlandı. Genel ilerleme %27,4. Render dağıtımı yapılmadı. Sırada çeşmenin meydan ölçeği ve çevresindeki dolaşımın ölçümü var.

## 19.0.4.11

- 13 × 8 karoluk meydanda çeşme tabanı 2,6 × 2,6 karo. Çeşme konumu ve ölçüsü artık tek tanımdan alınıyor. 16.384 karo merkezinde yüzey, yaya sınıfı ve çarpışma; ayrıca nesne ve parsel verileri karşılaştırıldı. Harita ölçüleri aynı.
- Çeşmenin dört yanındaki dolaşım ve kuzey yaklaşımı üç paralel çizgide, iki yönde doğrulandı. Chromium'da çevre turu ve iki bank etkileşimi çalıştı. Şehir Node testleri 42/42. Aşama 4: 14 işten 11'i tamamlandı. Genel ilerleme %28,0. Render dağıtımı yapılmadı. Sırada meydan girişlerinin ve bitişik bağlantıların toplu kontrolü var.

## 19.0.4.12

- Meydan bordürü, kuzey ve güneyde ana yolun dört karoluk genişliğine göre açılıyor. Doğu ve batı açıklıkları kafe kaldırımı ile doğu ara sokağının mevcut bağlantılarına hizalandı. Açık renk taş şerit bu iki girişi birleştiriyor. Çarpışma ve nesne yerleşimleri aynı.
- Dört giriş, gerçek hareket kurallarıyla iki yönde test edildi. Chromium'da masaüstü önce/sonra ve mobil görünüm ile yan geçişler doğrulandı. Şehir Node testleri 43/43. Aşama 4: 14 işten 12'si tamamlandı. Genel ilerleme %28,6. Render dağıtımı yapılmadı. Sırada meydanın etkileşimleri ve gün döngüsü birlikte doğrulanacak.

## 19.0.4.13

- Kalıcı Playwright senaryosu, gündüz batı bankına oturmayı, ara ışık seviyesinden geçerek gece yarısına gelmeyi, oturuşun korunmasını ve gece doğu bankına oturup kalkmayı birlikte doğruluyor. Oyun dosyaları aynı.
- Eski meydanla karşılaştırmada yeni meydanın projeksiyonu eşikten çıkarıldı. Tüm görüntü farkı raporlanıyor ve meydan dışındaki fark için önceki tam kare %3 piksel bütçesi korunuyor. Tam Chromium senaryoları masaüstü ve mobilde, şehir Node testleri 43/43 geçti.
- Aşama 4: 14 işten 13'ü tamamlandı. Genel ilerleme %29,2. Render dağıtımı yapılmadı. Sırada merkez meydanı aşamasının son kabul kontrolü var.

## 19.0.4.14

- Merkez meydanı kabul senaryosu masaüstü fare ve 390 × 844 mobil dokunma ile çalışıyor. Dört giriş, iki bankta oturma ve kalkma, oturuş sırasında gündüzden geceye geçiş ve 00:00 saat göstergesi aynı oturumda doğrulandı. Oyun dosyaları aynı.
- Tam Chromium paketi ve şehir Node testleri 43/43 geçti. Aşama 4 tamamlandı (14/14). Aşama 2 görsel kaynak işleri açık (8/14). Genel ilerleme %29,8. Render dağıtımı yapılmadı. Sırada Aşama 5 kapsamında KEKIP PAZAR'ın onaylı cephesi, ölçeği ve giriş bağlantısı var.

## 19.0.5.1

- Onaylı KEKIP PAZAR cephelerinin kaynak oranı korundu. Çizimdeki dikey esneme yatay ölçeğe göre en çok %10. Doğu cephesinde fark %27,1'den %10'a indi. Dört yönün kaynak dosyası, zemin ankrajı ve çarpışma alanı korundu.
- Chromium dört kaynak görseli açtı ve doğu cephesini önce/sonra doğruladı. Doğu ana yolundan eşik önüne yürünüyor. Görselde eşik ile kısa taş döşeme arasındaki çim aralığı açık iş olarak kaydedildi. Şehir Node testleri 44/44.
- Aşama 5: 21 işten 1'i tamamlandı. Genel ilerleme %30,2. Render dağıtımı yapılmadı. Sırada pazar eşiğinin doğu kaldırımıyla kesintisiz görsel bağlantısı var.

## 19.0.5.2

- Doğu cephe çizimi, görseldeki kapı eşiği bina sınırına oturacak şekilde hizalandı. Eşikle kaldırım arasındaki çim boşluğu kalktı; bağlantı taşı kaldırım paletine uyarlandı. Kaynak resim, bina ve yol çarpışmaları korundu.
- Chromium'da önce/sonra görünümü, dört yön kaynağı ve doğu ana yolundan eşiğe yaklaşım doğrulandı. Şehir Node testleri 45/45. Aşama 5: 21 işten 2'si tamamlandı. Genel ilerleme %30,6. Render dağıtımı yapılmadı. Sırada açık alışveriş alanı ve göletle arasındaki açıklık var.

## 19.0.5.3

- Doğu kapısıyla ana yol arasına 1,5 × 3 karoluk şaşırtmalı taş avlu eklendi. Döşeme göletin kuzey sınırından 2,5 karo önce bitiyor. Pazarın ve göletin konumu, yaya ağı ve çarpışma verileri aynı.
- Avludan yola gidiş dönüş, doğu kaldırımında kesintisiz geçiş ve gölet açıklığı test edildi. Chromium önce/sonra görünümü doğrulandı. Şehir Node testleri 46/46. Aşama 5: 21 işten 3'ü tamamlandı. Genel ilerleme %31,0. Render dağıtımı yapılmadı. Sırada yaya geçişi açık kalacak şekilde dış tezgâh ve kasa yerleşimi var.

## 19.0.5.4

- Pazarın güneyindeki boş cebe meyve tezgâhı, kasa ve sepet eklendi. Üç nesne pazar girişine, avlu döşemesine veya doğu kaldırımı ile gölet arasındaki geçişe taşmıyor. Onaylı cephe çizimi aynı.
- Chromium önce/sonra görünümü ve doğu kapısına yaklaşım doğrulandı. Çarpışma ve gölet geçişi şehir regresyon testinde denetlendi. Şehir Node testleri 47/47. Aşama 5: 21 işten 4'ü tamamlandı. Genel ilerleme %31,4. Render dağıtımı yapılmadı. Sırada pazarın tente, bayrak ve sarmaşıklarının doğal hareketi var.

## 19.0.5.5

- Onaylı doğu pazar cephesindeki iki tente, çatı bayrağı ve iki sarmaşık bölgesi mevcut rüzgâr sistemine bağlandı. Hareket cepheyle aynı izdüşümü kullanıyor. Kaynak görsel, konum ve diğer üç yönün çizimi aynı.
- Chromium Canvas kontrolünde rüzgârda üç kumaş ile iki yaprak bölgesi çizildi; azaltılmış harekette ek hareket çizimi sıfır. Şehir Node testleri 48/48. Aşama 5: 21 işten 5'i tamamlandı. Genel ilerleme %31,7. Render dağıtımı yapılmadı. Sırada pazar fenerleri ve pencerelerinin gece aydınlatması var.

## 19.0.5.6

- Onaylı doğu pazar cephesinde üç pencere ve iki fener mevcut cephe ışığı sistemine bağlandı. Fenerler avlu zeminine de sıcak ışık yayıyor. Diğer yönlerin kaynak çizimleri ve çarpışma verileri aynı.
- Chromium'da aynı kadrajda öğle ve gece yarısı karşılaştırıldı. Canvas doğrulamasında beş ışık bölgesi ve iki ışık kaynağı çizildi. Şehir Node testleri 49/49. Aşama 5: 21 işten 6'sı tamamlandı. Genel ilerleme %32,1. Render dağıtımı yapılmadı. Sırada pazarın açık ve kapalı saat görünümü var.

## 19.0.5.7

- Pazar için oyun içi 08:00–20:00 çalışma saatleri tanımlandı. Doğu girişindeki kepenk kapalı saatlerde görünür, pencere ışıkları söner. Dış fenerler gece ışığına bağlı kalır. Kepenk görsel bir katmandır; çarpışma, dış tezgâh ve diğer yönlerin kaynakları aynı.
- Chromium'da 12:00 açık ve 00:00 kapalı görünüm aynı açıdan doğrulandı. Şehir Node testleri 50/50. Aşama 5: 21 işten 7'si tamamlandı. Genel ilerleme %32,5. Render dağıtımı yapılmadı. Sırada pazarın komşu bina ve göletle görsel ölçeği var.

## 19.0.5.8

- Pazarın çizim genişliği 460,8'den 412,8 piksele indirildi (%10,4). Karşısındaki atölye ile daha dengeli görünürken güney kaidesi ile gölet bordürü arasında ölçülen açıklık yaklaşık 0,29 karo oldu. Doğu eşiği, bina çarpışması, avlu ve komşu yapılar aynı.
- Chromium'da önce/sonra çizim, dört yön kaynağı ve doğu yolundan yaklaşım doğrulandı. Şehir Node testleri 51/51. Aşama 5: 21 işten 8'i tamamlandı. Genel ilerleme %33,0. Render dağıtımı yapılmadı. Sırada dört cephe için son geometri kontrolü var.

## 19.0.5.9

- Kalıcı Chromium senaryosu test oturumunda pazarı dört yöne çeviriyor. Doğru WebP kaynağının yüklendiği, kaynak ölçüleri, en çok %10 dikey esneme ve zemin ankrajı denetleniyor. Doğu cephesinde kapı eşiği ve ana yoldan yaklaşım da doğrulandı. Oyun dosyaları ve haritadaki doğu yönü aynı.
- Üç alternatif yön mevcut çizimlerin yaklaşık izdüşümünü kullanıyor. Geçici kuzey önizlemesinde kaide gölet bordürüne yakın görünüyor. Tam Chromium paketi ve şehir Node testleri 51/51 geçti. Aşama 5: 21 işten 9'u tamamlandı. Genel ilerleme %33,3. Render dağıtımı yapılmadı. Sırada kafe terasının yerleşimi var.

## 19.0.5.10

- Ahşap kafe terası binaya doğru bir karo uzatıldı. Çimde kalan masa, mevcut masayla aynı ahşap terasa alındı. Park patikası terastan kesintisiz geçiyor. Diğer nesnelerin ve bitki yataklarının konumu aynı.
- Chromium önce/sonra ile park geçişi doğrulandı. İki masa ahşap üstünde ve işaretli yaya ağının dışında. Şehir Node testleri 52/52. Aşama 5: 21 işten 10'u tamamlandı. Genel ilerleme %33,7. Render dağıtımı yapılmadı. Sırada teras mobilyası ve şemsiyelerin perspektifi var.

## 19.0.5.11

- Kafe masalarının sekizgen tablası ve şemsiye dilimleri terasla aynı dünya izdüşümünde çiziliyor. Sandalye oturağı ve sırtlığı masa ve karakter ölçeğine göre ayarlandı. Konumlar ve çarpışma alanları aynı.
- Chromium önce/sonra ve terastan park yoluna geçiş doğrulandı. Şehir Node testleri 52/52. Aşama 5: 21 işten 11'i tamamlandı. Genel ilerleme %34,1. Render dağıtımı yapılmadı. Sırada teras çevresindeki büyük gölgeliğin tasarımı var.

## 19.0.5.12

- Kafe terası yanındaki park gölgeliği, mahyalı kumaş çatı, çizgili saçak, ahşap kiriş ve taş ayaklarla yeniden çizildi. Kumaşın kenarı mevcut rüzgâr ve azaltılmış hareket ayarını kullanıyor. Gölgelik tabanı ve çarpışma aynı.
- Chromium önce/sonra görünümü ve terastan park yoluna geçiş doğrulandı. Şehir Node testleri 52/52. Aşama 5: 21 işten 12'si tamamlandı. Genel ilerleme %34,5. Render dağıtımı yapılmadı. Sırada teras zemininden kafe eşiğine bağlantı var.

## 19.0.5.13

- Kafenin terasa bakan kapısının altına ahşap döşemeye değen taş sahanlık çizildi. Kapı eşiğiyle teras arasındaki çim şerit kapandı. Kuzey giriş planı ve bina çarpışması aynı; bağlantı dış mekânda.
- Chromium önce/sonra görünümü doğrulandı. Park patikasından eşik önüne yürüyüş ve dönüş şehir testinde geçti. Şehir Node testleri 53/53. Aşama 5: 21 işten 13'ü tamamlandı. Genel ilerleme %34,9. Render dağıtımı yapılmadı. Sırada masaların üzerindeki servis ve bitki ayrıntıları var.

## 19.0.5.14

- Terastaki iki masaya porselen tabak ve kulplu kahve fincanları ile küçük çiçek vazoları çizildi. Buhar ve hafif yaprak hareketi mevcut efektlerden geliyor. Dünya nesneleri ve yürünebilir alan aynı.
- Chromium yakın plan önce/sonra ve park yolu geçişi doğrulandı. Şehir Node testleri 53/53. Aşama 5: 21 işten 14'ü tamamlandı. Genel ilerleme %35,3. Render dağıtımı yapılmadı. Sırada şemsiyelerin ve tentelerin rüzgâr hareketi var.

## 19.0.5.15

- Kafe şemsiyelerinin sekiz kumaş dilimi ve saçak kenarları rüzgârda farklı hareket ediyor. Direk ve tepe sabit. Onaylı cephe tentesinin mevcut kumaş maskesi de aynı rüzgâr ve azaltılmış hareket ayarlarına uyuyor.
- Chromium'da şemsiye hareketi ve cephe tentesi maskesi rüzgârlı ve azaltılmış hareket ayarlarında doğrulandı. Şehir Node testleri 54/54. Aşama 5: 21 işten 15'i tamamlandı. Genel ilerleme %35,7. Render dağıtımı yapılmadı. Sırada sıcak akşam teras aydınlatması var.

## 19.0.5.16

- Kafe masalarına küçük fenerler eklendi. Gece iki masa ve arka kapının taş sahanlığı sıcak ışık alıyor. Masaların ışığı mevcut gece aydınlatma katmanına dahil ve ekran dışında çizilmiyor.
- Chromium'da aynı kadrajda 12:00, 00:00 önce ve 00:00 sonra görünümleri ile park yolu kontrol edildi. Şehir Node testleri 54/54. Aşama 5: 21 işten 16'sı tamamlandı. Genel ilerleme %36,1. Render dağıtımı yapılmadı. Sırada teras sandalyelerinin oturma etkileşimi var.

## 19.0.5.17

- Her teras masasının park yoluna bakan bir sandalyesine oturma etkileşimi eklendi. Oyuncu açık taraftan Otur düğmesini kullanıyor ve Bitir ile kalkıyor. Masa ve sandalye çizim noktaları ortak yerleşimden geliyor. Ek çarpışma oluşturulmadı.
- İki sandalyede oturup kalkma Chromium'da fare ve dokunmayla doğrulandı. Şehir Node testleri 55/55. Aşama 5: 21 işten 17'si tamamlandı. Genel ilerleme %36,5. Render dağıtımı yapılmadı. Sırada kafe terası etkileşimlerinin kalıcı tarayıcı testi var.

## 19.0.5.18

- Tam Chromium paketine, park yaklaşımından iki kafe sandalyesine gitme, oturma, kalkma ve park yoluna dönme senaryosu eklendi. Masaüstü fare ve 390 × 844 mobil dokunma oturumlarında çalışıyor. Oyun dosyaları aynı.
- Tam Chromium paketi ve şehir Node testleri 55/55 geçti. Aşama 5: 21 işten 18'i tamamlandı. Genel ilerleme %36,9. Render dağıtımı yapılmadı. Sırada pazar ve kafe çevresinin ortak gündüz-gece kontrolü var.

## 19.0.5.19

- Kalıcı Chromium senaryosu gündüz pazardan kafenin arka eşiğine, gece aynı rotadan pazara dönüyor. 12:00 açık pazar, 00:00 kapalı pazar ve kafe terası aydınlatması aynı oturumda kontrol edildi.
- Arka kapının önünden yanlışlıkla sandalye seçilmesi engellendi. Sandalyeye yaklaşınca doğru etiket gösteriliyor. Tam Chromium paketi ve şehir Node testleri 55/55 geçti. Aşama 5: 21 işten 19'u tamamlandı. Genel ilerleme %37,3. Render dağıtımı yapılmadı. Sırada pazarın kuzey cephe önizlemesinde gölet bordürü açıklığı var.

## 19.0.5.20

- Kuzeye bakan pazar önizlemesinin çizimi 0,68 karo kuzeye alındı. Kaidenin gölete yakın ucunda ölçülen bordür açıklığı çeyrek karoyu geçiyor. Doğu eşiği, haritanın aktif doğu yönü ve çarpışma verisi aynı.
- Dört cephe Chromium senaryosu geçti. Şehir Node testleri 56/56. Aşama 5: 21 işten 20'si tamamlandı. Genel ilerleme %37,7. Render dağıtımı yapılmadı. Sırada Pazar ve kafe aşamasının son kabulü var.

## 19.0.5.21

- Son kabul koşusunda pazarın dört cephesi, kuzey kaidesinin gölet açıklığı, 12:00 açık ve 00:00 kapalı görünüm, kafe terası ışığı ve iki sandalyenin fare/dokunma etkileşimi geçti. Pazar ve kafe arasındaki güzergâh iki yönde açık.
- Aşama başıyla karşılaştırmada 4.567 işaretli yaya karosu ve parseller aynı. Tam Chromium paketi ve şehir Node testleri 56/56 geçti. Aşama 5 tamamlandı (21/21). Aşama 2 görsel kaynak işleri açık (8/14). Genel ilerleme %38,1. Render dağıtımı yapılmadı. Sırada Aşama 6 kapsamında ağaç çeşitliliği ve doğal çevre var.

## 19.0.6.1

- Başlangıç sayımında 39 ağacın 23'ü aynı yeşil türü kullanıyordu. Kuzey ticaret sırasındaki altı ağaç onaylı yeşil ve altın türler arasında dönüşümlü. Üç ağaç tür değiştirdi; konum, boyut ve parseller aynı. 16.384 karo merkezinde geçilebilirlik farkı yok.
- Chromium önce/sonra görünümü ve tür sırası doğrulandı. Şehir Node testleri 57/57. Aşama 6: 22 işten 1'i tamamlandı. Genel ilerleme %38,5. Render dağıtımı yapılmadı. Sırada yaş ve taç boyutu çeşitliliği var.

## 19.0.6.2

- Kuzey konut sırasındaki üç yeşil ağaç küçük, büyük ve orta taç boyutuna ayrıldı. Mevcut konumlar ve türler korundu. 16.384 karo merkezinde geçilebilirlik farkı yok. Çiçek yatakları aynı.
- Chromium önce/sonra ve büyüklük sınıfları doğrulandı. Şehir Node testleri 58/58. Aşama 6: 22 işten 2'si tamamlandı. Genel ilerleme %38,9. Render dağıtımı yapılmadı. Sırada boğucu sıralar yerine doğal ağaç kümeleri var.

## 19.0.6.3

- Güney konut sınırındaki sekiz ağaç, farklı boylarda yeşil ve akçaağaç türlerinden üç koru hâlinde yeniden yerleştirildi. Planlı iki çıkışın yaklaşımı ve gelişim rezervleri açık. Diğer nesneler ve çiçek yatakları aynı.
- Chromium önce/sonra ve yol açıklığı doğrulandı. Şehir Node testleri 59/59. Aşama 6: 22 işten 3'ü tamamlandı. Genel ilerleme %39,2. Render dağıtımı yapılmadı. Sırada ağaç diplerinin toprak, kök ve yaprak ayrıntıları var.

## 19.0.6.4

- Görünür ağaçların dibine toprak, ince kök izleri ve türüne göre yaprak döküntüsü çizildi. Ayrıntı yalnızca çevresinde çim bulunan ağaçlarda ve zemin katmanında uygulanıyor. Dünya nesneleri ve geçilebilir alan aynı.
- Chromium'da güney korusunun yakın plan önce/sonra görünümü incelendi. Şehir Node testleri 59/59. Aşama 6: 22 işten 4'ü tamamlandı. Genel ilerleme %39,6. Render dağıtımı yapılmadı. Sırada ağaç yapraklarının rüzgâr hareketi var.

## 19.0.6.5

- Ağaç çiziminde türe göre belirlenen üst taç bölümü rüzgârla hafifçe esniyor. Gövdenin altı ve kökler özgün izdüşümde. Azaltılmış hareket tüm ağacı sabit çiziyor. Çarpışma verisi aynı.
- Chromium Canvas karşılaştırmasında yeşil ağaç tacında 52.549 piksel değişti; alt gövde ve azaltılmış hareket karşılaştırmasında fark sıfır. Şehir Node testleri 60/60. Aşama 6: 22 işten 5'i tamamlandı. Genel ilerleme %40,0. Render dağıtımı yapılmadı. Sırada düşen yaprak ve taç yaprakçıkları var.

## 19.0.6.6

- Yapraklar ve taç yaprakları türüne özgü biçim ve hızla ağaç tacından süzülüp zemine yaklaşmadan kayboluyor. Mevcut parçacık bütçesi ve görüş alanı kısıtı korundu. Azaltılmış harekette bu parçacıklar çizilmiyor.
- Chromium'da rüzgâr ve azaltılmış hareket altında iki parçacık türü doğrulandı. Şehir Node testleri 61/61. Aşama 6: 22 işten 6'sı tamamlandı. Genel ilerleme %40,4. Render dağıtımı yapılmadı. Sırada doğal çalı ve çiçek kümeleri var.

## 19.0.6.7

- Batı parkındaki iki patika arasına altı alçak çalı ve çiçek yatağından oluşan iki küme eklendi. Önceki 60 bitki yatağının kimliği ve konumu aynı. Yeni çiçeklikler çim üstünde ve yaya ağının dışında.
- Chromium önce/sonra ile geçişleri doğruladı. Şehir Node testleri 62/62. Aşama 6: 22 işten 7'si tamamlandı. Genel ilerleme %40,7. Render dağıtımı yapılmadı. Sırada çimin aşırı doygun yeşilini azaltmak var.

## 19.0.6.8

- Çim dokusunun doygunluk ve parlaklığı yalnızca zemin karosu önbelleğe alınırken düşürülüyor. Örnek karoda ortalama RGB renk açıklığı %24,0 azaldı; parlaklık kontrastının %95'i korundu. Taş döşeme karosu piksel karşılaştırmasında aynı kaldı.
- Park önce/sonra görünümü, tam masaüstü ve mobil Chromium paketi ve şehir Node testleri 62/62 geçti. Aşama 6: 22 işten 8'i tamamlandı. Genel ilerleme %41,1. Render dağıtımı yapılmadı. Sırada açık ve koyu çim tonları arasında doğal geçişler var.

## 19.0.6.9

- Çim karoları dünya konumuna göre dokuz yakın parlaklık tonunu kullanıyor. Ton farkı mevcut karo önbelleğini kullanıyor ve komşu karolarda en fazla bir basamak. Koyu ve açık örneklerin ortalama parlaklık farkı 8,4/255.
- Chromium yakın plan ve tam masaüstü/mobil paketi ile şehir Node testleri 63/63 geçti. Aşama 6: 22 işten 9'u tamamlandı. Genel ilerleme %41,5. Render dağıtımı yapılmadı. Sırada tekrarlanan doku hissini azaltmak var.

## 19.0.6.10

- Seçili çim karolarına üç önbellekli, hafif doku deseni eklendi. Dağılım dünya koordinatına bağlı ve taban dokunun üç karoluk tekrarından bağımsız. Ayrıntılar karo içlerinde kalıyor ve kar örtüsü belirginleştiğinde çizilmiyor.
- Chromium güney korusunda 29 çim karosunda ayrıntı seçildiğini ve temel açık/koyu tonların aynı kaldığını doğruladı. Şehir Node testleri 64/64. Aşama 6: 22 işten 10'u tamamlandı. Genel ilerleme %41,9. Render dağıtımı yapılmadı. Sırada kısa çim, uzun çim ve toprak geçişleri var.

## 19.0.6.11

- Açık çim alanlarına uzun çim demetleri ve yumuşak kenarlı toprak lekeleri eklendi. Bu ayrıntılar, dört komşusu da çim olan karolarda mevcut önbellekli doku katmanını kullanıyor. Yüzey türü ve yaya ağı aynı.
- Chromium'da güney korusu önce/sonra karşılaştırıldı; örnekte altı uzun çim ve bir toprak karosu tespit edildi. Şehir Node testleri 65/65. Aşama 6: 22 işten 11'i tamamlandı. Genel ilerleme %42,3. Render dağıtımı yapılmadı. Sırada çimde hafif rüzgâr dalgalanması var.

## 19.0.6.12

- Görünür uzun çim demetleri rüzgârda beş önbellekli eğim arasında değişiyor. Kısa çim ve toprak sabit. Kare başına en çok 20 demet hareketli; mobil ve orta kalite daha düşük bütçe kullanıyor. Düşük kalite ve azaltılmış hareket animasyonu kapatıyor.
- Chromium rüzgâr örneğinde bütçe içinde üç hareketli demet çizildi; azaltılmış harekette sayı sıfır. Şehir Node testleri 66/66. Aşama 6: 22 işten 12'si tamamlandı. Genel ilerleme %42,6. Render dağıtımı yapılmadı. Sırada çimle kaldırım ve bina arasındaki zemin geçişleri var.

## 19.0.6.13

- Çimin kaldırım, patika ve bina tabanına değen tarafına dar bir toprak tonu geçişi eklendi. Geçiş yönüne göre önbelleklenen katman çim karosunun içinde kalıyor. Yürüyüş yüzeyi ve yerleşim aynı.
- Chromium'da park kenarı, bitişik kaldırım ve konut tabanı örnekleri doğrulandı. Şehir Node testleri 67/67. Aşama 6: 22 işten 13'ü tamamlandı. Genel ilerleme %43,0. Render dağıtımı yapılmadı. Sırada çimin yağmur ve kar altındaki görünümü var.

## 19.0.6.14

- Islak çim zeytin tonunda koyulaşıyor. Kar çim dokusunun mevcut piksellerine göre birikiyor ve ince zemin ayrıntılarını kademeli olarak örtüyor. Harita dışındaki çim de hava durumuyla aynı tona uyarlanıyor. Çarpışma ve taş zemin hava efektleri aynı.
- Chromium'da kuru, yağmurlu ve karlı görüntü aynı kadrajda doğrulandı. Örnek çim karosunun ortalama parlaklığı sırasıyla 112,0, 96,8 ve 180,0/255. Şehir Node testleri 67/67. Aşama 6: 22 işten 14'ü tamamlandı. Genel ilerleme %43,4. Render dağıtımı yapılmadı. Sırada çim rüzgârının grafik kalite ayarlarıyla kalıcı tarayıcı doğrulaması var.

## 19.0.6.15

- Kalıcı Chromium senaryosu rüzgârlı havada masaüstü ve mobil yüksek, orta ve düşük grafik kalite sınırlarını denetliyor. Azaltılmış harekette, yüksek kalite seçiliyken de çim hareketi sıfır.
- Eski görsel referansa göre çimdeki değişim ayrı ölçülüyor. Meydan ve çim dışındaki alanlar için tam kare %3 piksel eşiği korunuyor. Tam Chromium paketi geçti. Şehir Node testleri 67/67. Aşama 6: 22 işten 15'i tamamlandı. Genel ilerleme %43,8. Render dağıtımı yapılmadı. Sırada ağaçların bina girişleri ve görüş çizgileri üzerindeki etkisi var.

## 19.0.6.16

- Ağaç yerleşimi yürüyüş alanının yanında izometrik görünümde kapının önünde kalan taç alanını da denetliyor. Görüşü kesen konut mahallesi akçaağacı yerleşimden çıkarıldı. Kural ana peyzaj ve bahçe ağaçlarına uygulanıyor.
- Haritadaki 38 ağaç giriş görüşü denetiminden geçti. Tam Chromium paketi ve 68 şehir testi geçti. Aşama 6: 22 işten 16'sı tamamlandı. Genel ilerleme %44,2. Render dağıtımı yapılmadı.

## 19.0.6.17

- Yeni Şehir Mahallesi kenarındaki dört ağaç altın ve yeşil türler arasında dönüşümlü. İki ağaç tür değiştirdi. Ağaçların konum ve boyutları aynı. 16.384 karo merkezinde geçilebilirlik farkı görülmedi.
- Masaüstü ve mobil Chromium'da iki türün görselleri ve sıralaması doğrulandı. Tam Chromium paketi ve 68 şehir testi geçti. Aşama 6: 22 işten 17'si tamamlandı. Genel ilerleme %44,5. Render dağıtımı yapılmadı.

## 19.0.6.18

- Yeni Şehir Mahallesi kenarındaki dört ağaç orta, büyük, küçük ve orta boy sırasını kullanıyor. Türler ve konumlar aynı. 16.384 karo merkezinde geçilebilirlik farkı yok. Bina girişlerinin görüş denetimi geçti.
- Masaüstü ve mobil Chromium'da taç ölçekleri doğrulandı. Tam Chromium paketi ve 68 şehir testi geçti. Aşama 6: 22 işten 18'i tamamlandı. Genel ilerleme %44,9. Render dağıtımı yapılmadı.

## 19.0.6.19

- Yeni Şehir Mahallesi kenarındaki dört ağaç iki küçük kümeye ayrıldı. İki ağacın konumu değişti ve kümeler arasındaki geçiş açık kaldı. 262.144 örnek noktasında geçilebilirlik farkı yalnızca ağaç ayak izlerinin çevresindeki 104 çim noktasında görüldü. Yaya yolları ve bina girişlerinin görüşü açık.
- Masaüstü ve mobil Chromium'da ağaç yerleşimi ve görselleri doğrulandı. Tam Chromium paketi ve 68 şehir testi geçti. Aşama 6: 22 işten 19'u tamamlandı. Genel ilerleme %45,3. Render dağıtımı yapılmadı.

## 19.0.6.20

- Çim alanların içindeki 15 karoya alçak, üç yapraklı bitki kümeleri eklendi. Bitkiler çevresi çim olan karolarda mevcut doku katmanının tek bir önbellekli desenini kullanıyor. Yürüyüş yüzeyi ve çim rüzgârı aynı.
- Masaüstü ve mobil Chromium'da desenin dokuz yaprakla bir kez üretildiği doğrulandı. Tam Chromium paketi ve 68 şehir testi geçti. Aşama 6: 22 işten 20'si tamamlandı. Genel ilerleme %45,7. Render dağıtımı yapılmadı.

## 19.0.6.21

- Çim üzerindeki ağaçların köklerine yumuşak kenarlı temas gölgesi eklendi. Tek bir önbellekli doku, ağaç tabanının boyutuna ve kamera yakınlığına göre ölçekleniyor.
- Chromium'da gölge dokusunun bir kez üretildiği ve gündüz ile gece tekrar kullanıldığı doğrulandı. Tam Chromium paketi ve 68 şehir testi geçti. Aşama 6: 22 işten 21'i tamamlandı. Genel ilerleme %46,0. Render dağıtımı yapılmadı.

## 19.0.6.22

- Güney korusu için kalıcı masaüstü ve mobil Chromium senaryosu eklendi. Test öğlen ve gece gölgelerin çizildiğini, gölge dokusunun yalnızca bir kez üretildiğini doğruluyor ve dört ekran görüntüsü kaydediyor.
- Tam Chromium paketi ve 68 şehir testi geçti. Aşama 6: 22 işten 22'si tamamlandı. Genel ilerleme %46,4. Render dağıtımı yapılmadı. Aşama 7 yol yönüne göre sokak lambalarının yönlendirilmesiyle başlayacak.

## 19.0.7.1

- Tek kollu sokak lambaları, en yakın belirgin yol tarafı mevcut görselin tersinde kaldığında aynalanıyor. Meydandaki tek kollu çift içeriye bakıyor. Gövde görseli, sönük cam, ampul koordinatı ve zemin ışığı birlikte yön değiştiriyor. Çift kollu tasarım, kaideler ve yükseklikler aynı.
- Dokuz lamba aynalı yönü kullanıyor. Masaüstü ve mobil Chromium'da meydan çifti gündüz ve gece doğrulandı. Tam Chromium paketi ve 69 şehir testi geçti. Aşama 7 başladı. Render dağıtımı yapılmadı. Sırada dört yönlü lamba görsellerinin değerlendirilmesi var.

## 19.0.7.2

- Tek kollu botanik ve klasik lamba görselleri dört yol yönü için mevcut çizimden türetilen izdüşümler kullanıyor. Kuzey ve batı yönlerinde genişlik %18 daralıyor. Kaide konumu ve yükseklik aynı. Ampul, cam ve zemin ışığı izdüşümü izliyor.
- Dört yön geometri testinde doğrulandı. Haritadaki doğu ve batı meydan örnekleri masaüstü ve mobil Chromium'da gündüz ve gece kontrol edildi. Tam Chromium paketi ve 70 şehir testi geçti. Render dağıtımı yapılmadı.

## 19.0.7.3

- Kültür Mahallesi'ndeki iki çift kollu lambanın tipi yerleşim verisinde açıkça belirtildi. KEKIP Meydanı'ndaki tek kollu model ve Kültür Mahallesi'ndeki çift kollu model, bölgenin varsayılan stilinden bağımsız olarak ayrı çizimlerini ve ampul sayılarını koruyor.
- Masaüstü ve mobil Chromium'da iki tasarımın da çizildiği doğrulandı. Tam Chromium paketi ve 71 şehir testi geçti. Render dağıtımı yapılmadı. Sırada lamba yüksekliğinin yakınlaştırma ve farklı görsellerle doğrulanması var.

## 19.0.7.4

- Kalıcı test klasik ve botanik tek ve çift kollu WebP dosyalarının boyutlarını okuyup üç yakınlaştırma düzeyinde lamba yüksekliğini ve kaidenin yatay hizasını doğruluyor. Tek kollu model 164,0663, çift kollu model 162,2178 birim yüksekliğini koruyor.
- Masaüstü ve mobilde oyun içi yakınlaştırma düğmeleriyle dört görsel ölçüldü. Tam Chromium paketi ve 72 şehir testi geçti. Render dağıtımı yapılmadı. Sırada lambaların yol ve kaldırım kenarlarına yerleşimi var.

## 19.0.7.5

- Doğu parkındaki lamba kaldırımın dış kenarına taşındı. Yakındaki kiraz ağacının önceki konumu açıkça tanımlandı. Yerleşim karşılaştırmasında yalnızca lamba konum değiştirdi.
- 262.144 nokta karşılaştırıldı ve tüm yaya yolları önceki geçilebilirliğini korudu. Masaüstü ve mobil Chromium'da kaldırım geçişi doğrulandı. Tam Chromium paketi ve 73 şehir testi geçti. Render dağıtımı yapılmadı.

## 19.0.7.6

- Sahil yürüyüş yolundaki üç lamba sekiz karo arayla hizalandı. Ortadaki lamba aynı konumda kaldı. Yalnızca uçlardaki iki lamba birer karo taşındı. Saksılar ve diğer donatılar yerinde kaldı.
- 262.144 noktalık karşılaştırmada yaya yollarının geçilebilirliği korundu. Masaüstü ve mobil Chromium'da sahil geçişi doğrulandı. Tam Chromium paketi ve 74 şehir testi geçti. Render dağıtımı yapılmadı.

## 19.0.7.7

- Kalıcı harita testi 23 lamba kaidesinin diğer nesnelerle yerleşim açıklığını ve etkileşim noktalarına mesafesini denetliyor. Banklar, meydan saati ve saksılar da kapsanıyor. Mevcut yerleşim denetimi geçti.
- Tam masaüstü ve mobil Chromium paketi ile 75 şehir testi geçti. Render dağıtımı yapılmadı. Sırada lamba kaidelerinin zemine oturuşu var.

## 19.0.7.8

- Klasik ve botanik tek ve çift kollu lambaların kaidesi, WebP üzerinde ölçülen son opak piksel satırına göre zemine hizalandı. Onaylı yükseklikler ve yatay merkezler korundu. Kalıcı test üç yakınlaştırma düzeyinde dikey teması doğruluyor.
- Chromium piksel denetiminde dört görselin kaidesi de zemin koordinatına oturdu. Tam kare görsel karşılaştırmada lamba bölgeleri ayrıca raporlanıyor ve sahnenin geri kalanında %3 eşiği korunuyor. Tam Chromium paketi ve 75 şehir testi geçti. Render dağıtımı yapılmadı. Sırada ampul koordinatları var.

## 19.0.7.9

- Klasik ve botanik tek ve çift kollu lamba çizimlerindeki altı ışık merkezi, cam içindeki parlak piksellerden ölçülerek kalibre edildi. Aynalama ve perspektif dönüşümleri bu koordinatlara da uygulanıyor.
- Masaüstü ve mobil Chromium'da meydan lambaları gündüz ve gece doğrulandı. Tam Chromium paketi ve 76 şehir testi geçti. Aşama 7'de 26 işten 9'u tamamlandı. Genel ilerleme yaklaşık %49,3. Render dağıtımı yapılmadı. Sırada lambaların gündüz sönük ve gece doğal görünmesi var.

## 19.0.7.10

- Sokak lambalarının camı gündüz daha nötr ve sönük görünüyor. Alacakaranlıkta cam katmanı yumuşak bir eğriyle azalıyor ve gece ampul camı görünür hâle geliyor. Sıcak ışığın zemin yayılımı ve hava durumuna tepkisi korundu.
- Masaüstü ve mobil Chromium'da gündüz, ara geçiş ve tam gece cam çizimleri doğrulandı. Tam Chromium paketi ve 76 şehir testi geçti. Aşama 7'de 26 işten 10'u tamamlandı. Genel ilerleme yaklaşık %49,6. Render dağıtımı yapılmadı. Sırada botanik lambalardaki bitki ve sarmaşık hareketi var.

## 19.0.7.11

- Tek ve çift kollu botanik lambaların sarmaşık yaprakları rüzgârda hafifçe hareket ediyor. Hareket önbellekli yaprak parçalarıyla sınırlı. Direk, cam, kaide ve ışık koordinatları sabit. Düşük kalite ve azaltılmış hareket animasyonu kapatıyor.
- Masaüstü ve mobil Chromium'da iki modelin yaprak hareketi, önbellek kullanımı ve azaltılmış harekette durması doğrulandı. Tam Chromium paketi ve 76 şehir testi geçti. Aşama 7'de 26 işten 11'i tamamlandı. Genel ilerleme yaklaşık %50. Render dağıtımı yapılmadı. Sırada sıcak ışık sisteminin korunmasının doğrulanması var.

## 19.0.7.12

- Sıcak lamba ışığının ampul, çevre ve zemin katmanlarını koruduğunu denetleyen kalıcı test eklendi. Açık gündüzde ışık kaynakları kapalı. Sis, zemindeki ışık yarıçapını %18 genişletiyor ve ampul merkezini değiştirmiyor.
- Masaüstü ve mobil Chromium'da açık öğlen ve sisli gece ışıkları doğrulandı. Tam Chromium paketi ve 77 şehir testi geçti. Aşama 7'de 26 işten 12'si tamamlandı. Genel ilerleme yaklaşık %50,3. Render dağıtımı yapılmadı. Sırada banklar ve diğer şehir mobilyaları var.

## 19.0.7.13

- Yönlü bankların oturak ve sırtlık çıtalarına malzemeye uygun kenar ve bağlantı ayrıntıları, metal kolçaklarına ince yansımalar eklendi. Park, meydan, sahil ve konut paletleri ayrı kaldı. Oturma koordinatları ve çizim katmanları korundu.
- Dört yönün oturma ve kalkma etkileşimi masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 77 şehir testi geçti. Aşama 7'de 26 işten 13'ü tamamlandı. Genel ilerleme yaklaşık %50,6. Render dağıtımı yapılmadı. Sırada çardaklar var.

## 19.0.7.14

- Park ve bahçe çardakları, oyun dosyalarındaki ayrıntılı çatı, ahşap dikme, taş kaide ve bitkilerden oluşan çardak çizimini kullanıyor. Çizim her çardağın mevcut taban ölçüsüne göre ölçekleniyor ve yüklenirken önceki çizim devrede kalıyor. Yerleşim ve yaya ağı aynı.
- İki çardak boyutu masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 14'ü tamamlandı. Genel ilerleme yaklaşık %50,9. Render dağıtımı yapılmadı. Sırada bahçe kemerleri var.

## 19.0.7.15

- Park ve bahçe kemerleri taş, sarmaşık ve çiçek ayrıntılarını içeren mevcut kemer çizimini kullanıyor. İki boyut kendi taban ölçüsüne göre ölçekleniyor. Görsel yüklenirken önceki çizim devrede kalıyor. Kemerlerin konumu ve geçilebilir alan aynı.
- İki kemer boyutu masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 15'i tamamlandı. Genel ilerleme yaklaşık %51,2. Render dağıtımı yapılmadı. Sırada saksılar ve çiçeklikler var.

## 19.0.7.16

- Meydanın iki çiçekliği mevcut ayrıntılı saksı görselini sabit çizim olarak kullanıyor. Diğer saksılara kaide ve üst kenar ayrıntıları eklendi. Sahil saksıları daha serin taş renkleri kullanıyor. Park ve sahildeki çiçek hareketi sürüyor. Yerleşim ve yaya ağı aynı.
- Meydan, park ve sahil saksıları masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 16'sı tamamlandı. Genel ilerleme yaklaşık %51,6. Render dağıtımı yapılmadı. Sırada çöp kutuları var.

## 19.0.7.17

- Beş çöp kutusu mevcut ayrıntılı metal gövde çizimini kullanıyor. Görsel taban ölçüsüne göre ölçekleniyor ve temas gölgesi korunuyor. Görsel yüklenirken eski çizim devrede kalıyor. Yerleşim aynı.
- Sokak ve Kültür Mahallesi örnekleri masaüstü ve mobil Chromium'da doğrulandı. Beş kutu da yaya alanı denetimini geçti. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 17'si tamamlandı. Genel ilerleme yaklaşık %51,9. Render dağıtımı yapılmadı. Sırada yön tabelaları var.

## 19.0.7.18

- Yedi yön tabelasının Türkçe etiketleri daha büyük yazı ve koyu, metne göre genişleyen pano kullanıyor. Oklar meydan, gölet, kafe, sahil, konutlar ve iskele hedeflerinin ekrandaki yönünü gösteriyor. Tabela ve bayrak hareketi ile yerleşim korundu.
- Yedi etiketin pano genişliği ve ok çizimi masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 18'i tamamlandı. Genel ilerleme yaklaşık %52,2. Render dağıtımı yapılmadı. Sırada bisikletler ve bisiklet parkları var.

## 19.0.7.19

- Üç bisiklet ve kafe önündeki park demiri, mevcut ayrıntılı bisiklet ve park demiri çizimlerini kullanıyor. Görseller taban ölçülerine göre ölçekleniyor. Konumlar, temas gölgeleri ve yaya ağı korundu.
- Bisiklet, park demiri ve kafe girişine yaklaşım masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 19'u tamamlandı. Genel ilerleme yaklaşık %52,5. Render dağıtımı yapılmadı. Sırada posta kutuları var.

## 19.0.7.20

- Beş konut posta kutusuna kavisli kapak, belirgin posta yuvası ve alçak kaide eklendi. Bayrak, evin renk paleti ve yerleşim konumu korundu.
- Beş konutun giriş yaklaşımı açık. İki posta kutusu örneği masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 20'si tamamlandı. Genel ilerleme yaklaşık %52,8. Render dağıtımı yapılmadı. Sırada bahçe çitleri var.

## 19.0.7.21

- Altı bahçe çitine taş tabanlar, üst direk başlıkları, ray kenarları ve evin cephesine uyumlu gölge renkleri eklendi. İki çit yönü, çit tabanları ve yaklaşım konumları korundu.
- Altı konut girişinin açıklığı ve iki çit yönü masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 21'i tamamlandı. Genel ilerleme yaklaşık %53,2. Render dağıtımı yapılmadı. Sırada duyuru panoları var.

## 19.0.7.22

- Kültür Mahallesi duyuru panosu ayrıntılı çerçeve, asılı kâğıt, bitki ve taş kaide çizimini kullanıyor. Görsel mevcut tabana göre ölçekleniyor. Temas gölgesi ve pano konumu korundu.
- Masaüstü ve mobil Chromium'da pano çizimi ve yaya açıklığı doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 22'si tamamlandı. Genel ilerleme yaklaşık %53,5. Render dağıtımı yapılmadı. Sırada kafe mobilyaları var.

## 19.0.7.23

- Kafe sandalyelerine renkli minderler ve sırtlık ayrıntıları, masalara ince kenar çizgisi, şemsiyelere kumaş biyesi eklendi. Ayrı çizim katmanları, oturma noktaları ve şemsiye hareketi korundu.
- Masaüstü ve mobil Chromium'da kafe sandalyelerine oturma ve kalkma doğrulandı. Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 23'ü tamamlandı. Genel ilerleme yaklaşık %53,8. Render dağıtımı yapılmadı.

## 19.0.7.24

- Dört yönlü bankların kalıcı Chromium senaryosu eklendi. Test oturma noktasının bank yönüne göre belirlenmesini, kolçakların derinlik sırasını ve sırtlığın ön katman seçimini denetliyor. Masaüstünde tıklama ve mobilde dokunmayla oturma ve kalkma deneniyor.
- Tam Chromium paketi ve 78 şehir testi geçti. Aşama 7'de 26 işten 24'ü tamamlandı. Genel ilerleme yaklaşık %54,1. Render dağıtımı yapılmadı. Sırada karşılıklı oturma alanları var.

## 19.0.7.25

- Botanik Bahçesi'nde birbirine bakan iki bankın yaklaşımı, ana patikaya bağlanan iki döşeme karosuyla birleştirildi. Güney bankı döşemenin önünü açmak için yarım karo geriye taşındı. Diğer nesnelerin konumu aynı.
- Kalıcı dünya testi bankların yönünü ve iki bank arasındaki yürüyüşü doğruluyor. İki bankta oturma ve kalkma masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 79 şehir testi geçti. Aşama 7'de 26 işten 25'i tamamlandı. Genel ilerleme yaklaşık %54,4. Render dağıtımı yapılmadı.

## 19.0.7.26

- Kalıcı masaüstü ve mobil Chromium senaryosu çardak, kemer, çiçeklik, çöp kutusu, bisiklet, bisiklet parkı ve duyuru panosunun ayrıntılı çizimlerini doğruluyor. Test görsellerin oranını, taban ölçeğini ve nesnelerin yaya ağı dışında kaldığını denetliyor.
- Tam Chromium paketi ve 79 şehir testi geçti. Aşama 7 tamamlandı (26/26). Genel ilerleme yaklaşık %54,8. Render dağıtımı yapılmadı. Aşama 8 göletin doğal kıyı formuyla başlayacak.

## 19.0.8.1

- Göletin dikdörtgen su alanı düzensiz kıyı çizgisiyle değiştirildi. Su çizimi, yansımaların su denetimi, oyuncu sınırı ve mini harita aynı kıyıyı kullanıyor. İskele konumu ve balık tutma etkileşimi korundu.
- Masaüstü ve mobilde kıyı çizimi ile iskeleden balık tutma doğrulandı. Görsel karşılaştırma kareleri aynı öğlen ışığında ve arayüz katmanı kapalı alınıyor. Gölet alanındaki fark ayrı raporlanıyor ve sahnenin geri kalanında %3 eşiği korunuyor. Tam Chromium paketi ve 80 şehir testi geçti. Aşama 8'de 26 işten 1'i tamamlandı. Genel ilerleme yaklaşık %55,1. Render dağıtımı yapılmadı.

## 19.0.8.2

- Göletin kıyı dönüşleri yumuşatıldı. En keskin dönüş yaklaşık 46 dereceden 27 dereceye indi. Su çizimi, mini harita ve oyuncu sınırı aynı kıyı hattını kullanıyor. İskeleye uzanan batı kıyısı hizası korundu.
- Masaüstü ve mobilde yeni kıyı çizimi ve iskeleden balık tutma doğrulandı. Tam Chromium paketi ve 80 şehir testi geçti. Aşama 8'de 26 işten 2'si tamamlandı. Genel ilerleme yaklaşık %55,4. Render dağıtımı yapılmadı. Sırada kıyı taşları ve bitkileri var.

## 19.0.8.3

- Göletin kıyısına dokuz taş ve bitki kümesi yerleştirildi. Sazlık, papatya, mavi ve pembe çalılar farklı ölçülerde kullanılıyor. Önbellekli yerleşim, suyu, yaya ağını ve iskele yaklaşımını açık tutuyor.
- Dört bitki görseli ve iskelede balık tutma masaüstü ve mobilde doğrulandı. Tam Chromium paketi ve 81 şehir testi geçti. Aşama 8'de 26 işten 3'ü tamamlandı. Genel ilerleme yaklaşık %55,7. Render dağıtımı yapılmadı. Sırada gölet yüzeyindeki sakin su hareketi var.

## 19.0.8.4

- Gölet yüzeyindeki düz çizgiler, yavaşça sürüklenen ve parlaklığı yumuşakça değişen kavisli dalgacıklarla değiştirildi. Dalgacıklar kıyı içinde çiziliyor. Grafik kalite sınırları korundu, azaltılmış harekette dalgacıklar sabit kalıyor.
- Masaüstü ve mobil Chromium'da hareket ve azaltılmış hareket doğrulandı. Tam Chromium paketi ve 82 şehir testi geçti. Aşama 8'de 26 işten 4'ü tamamlandı. Genel ilerleme yaklaşık %56,0. Render dağıtımı yapılmadı. Sırada nilüfer çeşitliliği var.

## 19.0.8.5

- Sekiz nilüfer farklı boyutlarda, küçük kümeler ve tekil örnekler hâlinde yerleştirildi. Rüzgârda farklı ritimlerle salınıyorlar. Azaltılmış harekette konumları sabit. Sürüklenme alanları kıyı ve iskele dışında kalıyor.
- Farklı boyutlar ve iskeleden balık tutma masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 83 şehir testi geçti. Aşama 8'de 26 işten 5'i tamamlandı. Genel ilerleme yaklaşık %56,4. Render dağıtımı yapılmadı. Sırada suyun derinlik ve renk geçişleri var.

## 19.0.8.6

- Göletin kıyısında açık yeşil, merkezinde daha koyu mavi su tonu kullanılıyor. Önbellekli derinlik katmanı kıyı çizgisini izliyor. Mevcut su dokusu, dalgacıklar ve nilüferler görünür kalıyor.
- Sığ ve derin tonlar ile iskeleden balık tutma masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 83 şehir testi geçti. Aşama 8'de 26 işten 6'sı tamamlandı. Genel ilerleme yaklaşık %56,7. Render dağıtımı yapılmadı. Sırada su yansımaları var.

## 19.0.8.7

- Göletteki lamba yansımaları gerçek kıyı halkasından başlıyor. Yakın ağaçların yeşil yansıma şeritleri eklendi. Şeritler su içinde kalıyor, iskeleye taşmıyor. Ağaç yansımaları mevcut çizim bütçesinin en fazla üçte birini kullanıyor.
- Gündüz ağaç, gece lamba yansımaları ve balık tutma masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 84 şehir testi geçti. Aşama 8'de 26 işten 7'si tamamlandı. Genel ilerleme yaklaşık %57,0. Render dağıtımı yapılmadı. Sırada gölet çevresindeki yürüyüş alanları var.

## 19.0.8.8

- Batı park patikası ile gölet iskelesi arasındaki iki çim karosu mevcut park döşemesiyle tamamlandı. Harita nesnelerinin ve iskelenin konumu aynı.
- Parktan iskeleye yürüyüş ve balık tutma masaüstü ile mobil Chromium'da doğrulandı. Tam Chromium paketi ve 85 şehir testi geçti. Aşama 8'de 26 işten 8'i tamamlandı. Genel ilerleme yaklaşık %57,3. Render dağıtımı yapılmadı. Sırada şelalenin göletle görsel olarak bütünleşmesi var.

## 19.0.8.9

- Şelalenin çıkışındaki turkuaz su tonu yumuşak bir geçişle gölete yayılıyor. Geçiş mevcut önbellekli derinlik katmanına işlendi ve kıyı sınırında kesiliyor. Şelale, iskele ve kıyı konumları korundu.
- Geçişin bir kez üretildiği ve balık tutmanın çalıştığı masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 85 şehir testi geçti. Aşama 8'de 26 işten 9'u tamamlandı. Genel ilerleme yaklaşık %57,6. Render dağıtımı yapılmadı. Sırada şelalenin kayalık çevresi var.

## 19.0.8.10

- Şelalenin iki yanına farklı yüksekliğe sahip beş su kenarı kayası eklendi. Kaya yüzleri ve gölgeleri, ana şelale çizimini kıyıyla birleştiriyor. Tabanlar gölet suyunda kalıyor ve iskele yaklaşımına taşmıyor.
- Kaya çizimleri ve balık tutma masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 86 şehir testi geçti. Aşama 8'de 26 işten 10'u tamamlandı. Genel ilerleme yaklaşık %58,0. Render dağıtımı yapılmadı. Sırada şelalenin sürekli su akışı var.

## 19.0.8.11

- Şelalenin üç kolunda akış çizgileri suyun aşağı doğru hızlanmasını izliyor. Çizgiler farklı aralıklarla belirip uçlarda soluyor. Azaltılmış hareket açıkken çizim sabit kalıyor.
- Hızlanma ve solma kalıcı testte denetleniyor. Masaüstü ve mobil Chromium'da akışın çizildiği ve azaltılmış harekette durduğu doğrulandı. Tam Chromium paketi ve 87 şehir testi geçti. Aşama 8'de 26 işten 11'i tamamlandı. Genel ilerleme yaklaşık %58,3. Render dağıtımı yapılmadı. Sırada dökülme noktasındaki köpük ve serpinti var.

## 19.0.8.12

- Şelalenin döküldüğü noktaya yayılan üç dalga halkası, dipte köpük ve kısa süreli su serpintisi eklendi. Parçacıklar düşüş noktasına yakın kalıp soluyor. Azaltılmış hareket açıkken hareketli efektler kapalı.
- Masaüstü ve mobil Chromium'da köpük, dalga ve azaltılmış hareket denetlendi. Tam Chromium paketi ve 88 şehir testi geçti. Aşama 8'de 26 işten 12'si tamamlandı. Genel ilerleme yaklaşık %58,6. Render dağıtımı yapılmadı. Sırada şelale animasyonlarının tekrar hissini azaltmak var.

## 19.0.8.13

- Şelale akışı, serpinti ve dalga halkaları farklı sürelerde yenileniyor. Yavaş faz kayması aynı görüntünün her nominal döngüde tekrarlanmasını azaltıyor. Dalga halkaları görünür hâle gelirken ve kaybolurken yumuşakça soluyor.
- Döngü farkları kalıcı testte, köpük ve halka çizimleri ile azaltılmış hareket masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 88 şehir testi geçti. Aşama 8'de 26 işten 13'ü tamamlandı. Genel ilerleme yaklaşık %58,9. Render dağıtımı yapılmadı. Sırada deniz dalgaları ve kıyı köpüğü var.

## 19.0.8.14

- Düz kıyı köpüğü şeritleri farklı uzunluk ve kıvrımlara sahip dalga çizgilerine dönüştürüldü. Şeritler su içinde kalıyor ve iskeleye taşmıyor. Mevcut grafik kalite sınırları korundu. Azaltılmış harekette köpük sabit.
- Masaüstü ve mobil Chromium'da kıyı hareketi ve azaltılmış hareket doğrulandı. Tam Chromium paketi ve 89 şehir testi geçti. Aşama 8'de 26 işten 14'ü tamamlandı. Genel ilerleme yaklaşık %59,2. Render dağıtımı yapılmadı. Sırada denizin rüzgâra tepkisi var.

## 19.0.8.15

- Deniz dalgaları ve yüzey parıltıları rüzgâr güçlendikçe hız ve genlik kazanıyor. Rüzgâr etkisi yumuşakça değişiyor ve dalga konumu hava değişiminde sıçramıyor. Azaltılmış hareket açıkken dalgalar mevcut konumlarında sabitleniyor.
- Açık havadan rüzgârlı havaya geçiş ve azaltılmış hareket masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 90 şehir testi geçti. Aşama 8'de 26 işten 15'i tamamlandı. Genel ilerleme yaklaşık %59,6. Render dağıtımı yapılmadı. Sırada su ile kara arasındaki sert renk geçişi var.

## 19.0.8.16

- Islak kumla sığ su arasına yumuşak renk geçişi eklendi. Düz ve basamaklı kıyılar, yönlerine göre önbelleklenen dokuları kullanıyor. İskele ve yaya yüzeylerine geçiş dokusu uygulanmıyor.
- Düz sahil, güneydeki basamaklı kıyı ve sahil iskelesine erişim masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 90 şehir testi geçti. Aşama 8'de 26 işten 16'sı tamamlandı. Genel ilerleme yaklaşık %59,9. Render dağıtımı yapılmadı. Sırada kum, taş ve ıslak kıyı ayrıntıları var.

## 19.0.8.17

- Islak kum koyulaştı ve suyun bıraktığı ince izler eklendi. Kuru ve ıslak kumdaki yuvarlak taşlar farklı boyut ve tonlarda. Ayrıntılar mevcut kıyı karosu önbelleğinde ve kum sınırı içinde çiziliyor.
- Kuru kum, ıslak kum, taşlar ve sahil iskelesi erişimi masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 90 şehir testi geçti. Aşama 8'de 26 işten 17'si tamamlandı. Genel ilerleme yaklaşık %60,2. Render dağıtımı yapılmadı. Sırada balık tutma iskeleleri var.

## 19.0.8.18

- Gölet ve sahil iskelelerinin döşemelerine ahşap yan yüz, farklı tahta tonları, damar çizgileri ve bağlantı başları eklendi. Islak ve karlı döşeme tonları, balık tutma işareti ve yürünebilir alan korundu.
- Her iki iskelede döşeme ve balık tutma masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 90 şehir testi geçti. Aşama 8'de 26 işten 18'i tamamlandı. Genel ilerleme yaklaşık %60,5. Render dağıtımı yapılmadı. Sırada iskele korkulukları ve çizim katmanları var.

## 19.0.8.19

- Gölet ve sahil iskelesi korkuluklarına direk tabanları, vurgulu başlıklar ve iki tonlu halatlar eklendi. Korkuluklar döşemeden ayrı derinlik katmanlarında çiziliyor. Yürünebilir alan ve balık tutma noktaları aynı.
- Kalıcı test arka ve ön korkulukların karaktere göre çizim sırasını doğruluyor. Her iki iskele masaüstü ve mobilde kontrol edildi. Tam Chromium paketi ve 91 şehir testi geçti. Aşama 8'de 26 işten 19'u tamamlandı. Genel ilerleme yaklaşık %60,9. Render dağıtımı yapılmadı. Sırada tekne çizimleri var.

## 19.0.8.20

- Sahildeki iki yelkenli ve bir kürekli teknenin gövde, güverte ve donanım ayrıntıları yenilendi. Farklı renk ve donanım çizimleri önbellekleniyor. Teknelerin konumları, ölçekleri ve mevcut sallanması korundu.
- Yelkenli ve kürekli çizimler masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 91 şehir testi geçti. Aşama 8'de 26 işten 20'si tamamlandı. Genel ilerleme yaklaşık %61,2. Render dağıtımı yapılmadı. Sırada tekne ölçekleri var.

## 19.0.8.21

- Kürekli tekne ve iki yelkenli farklı gövde ölçüleri kullanıyor. Ekrandaki tekne ölçeği haritadaki en ve boydan hesaplanıyor. Kıyı ve iskeleye göre konumlar aynı.
- Üç tekne ölçeği masaüstü ve mobil Chromium'da doğrulandı. Dalga hareketinde gövde alanları açık suda kalıyor. Tam Chromium paketi ve 92 şehir testi geçti. Aşama 8'de 26 işten 21'i tamamlandı. Genel ilerleme yaklaşık %61,5. Render dağıtımı yapılmadı.

## 19.0.8.22

- Tekne çizimi yatay ve dikey ölçekleri ayrı hesaplıyor. Aynı izdüşüm genişliğindeki dar ve geniş tekneler farklı siluetler kullanıyor. Mevcut tekne konumları aynı.
- Üç teknenin iki eksendeki çizim ölçeği masaüstü ve mobil Chromium'da doğrulandı. Tam Chromium paketi ve 93 şehir testi geçti. Aşama 8'de 26 işten 22'si tamamlandı. Genel ilerleme yaklaşık %61,8. Render dağıtımı yapılmadı. Sırada tekne sallanması ve su izleri var.

## 19.0.8.23

- Tekneler deniz dalgalarının fazını izleyerek sallanıyor. Gövde çevresine kısa su izleri eklendi. İzler kıyıya ve iskeleye taşmıyor. Azaltılmış harekette sallanma ve su izleri duruyor.
- Masaüstü ve mobil Chromium ile 94 şehir testi geçti. Aşama 8'de 26 işten 23'ü tamamlandı. Genel ilerleme yaklaşık %62,1. Render dağıtımı yapılmadı. Sırada deniz feneri var.

## 19.0.8.24

- Deniz fenerinin kulesine taş derzleri, pencere ve galeri korkuluğu eklendi. Kule çizimi bir kez üretilip önbellekten çiziliyor. Harita konumu ve fener ışığının bağlantı noktası korundu.
- Masaüstü ve mobil Chromium paketi ile 94 şehir testi geçti. Aşama 8'de 26 işten 24'ü tamamlandı. Genel ilerleme yaklaşık %62,5. Render dağıtımı yapılmadı. Sırada fenerin kıyı konumu var.

## 19.0.8.25

- Deniz feneri suya 0,35 karo yaklaştırıldı. Kule kıyı çizgisinden 1,15 karo içeride, yürüyüş yolunun dışında duruyor. Diğer nesnelerin konumu korundu.
- Sahil geçişi masaüstü ve mobilde doğrulandı. Tam Chromium paketi ve 95 şehir testi geçti. Aşama 8'de 26 işten 25'i tamamlandı. Genel ilerleme yaklaşık %62,8. Render dağıtımı yapılmadı. Sırada döner ışık ve deniz yansıması var.

## 19.0.8.26

- Deniz feneri geceleri dönen bir huzme çiziyor. Sıcak su yansıması huzmenin yönünü izliyor ve iskeleye taşmıyor. Azaltılmış harekette huzme denize dönük sabit kalıyor.
- Masaüstü ve mobil Chromium paketi ile 96 şehir testi geçti. Aşama 8 tamamlandı (26/26). Genel ilerleme yaklaşık %63,1. Render dağıtımı yapılmadı. Sırada gece atmosferi ve aydınlatma var.

## 19.0.9.1

- Gece ortam tonunda serin gölgeler korunuyor. Alacakaranlıkta kırmızı ve yeşil kanalları daha yumuşak azalıyor. Sis ortamı açarken yoğun bulut örtüsü mavi tonu bastırıyor. Yerel sıcak aydınlatma aynı.
- Tam masaüstü ve mobil Chromium paketi ile 97 şehir testi geçti. Aşama 9 başladı. Render dağıtımı yapılmadı.

## 19.0.9.2

- Gölet çevresine suya bağlı, serin renkli bir gece ortam ışığı eklendi. Işık kıyıya doğru yumuşakça soluyor ve siste zayıflıyor. Sokak lambalarının sıcak ışığı korunuyor. Serin ışık dokusu önbellekten kullanılıyor.
- Göletin gece görünümü ve balık tutma masaüstü ve mobilde doğrulandı. Tam Chromium paketi ve 97 şehir testi geçti. Render dağıtımı yapılmadı.

## 19.0.9.3

- Sokak lambalarının sıcak ışığı, merkezden dış kenara doğru eğimi yumuşayan bir dağılımla gece ortam tonuna karışıyor. Mevcut ışık erişimi, renk ve önbellek korunuyor.
- İki kalite seviyesinde ve masaüstü ile mobil genişliklerinde ışık şiddetinin kademeli olarak azaldığı, dış kenarın da ortam tonuyla birleştiği ölçüldü. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.4

- Sokak lambalarının sarı ve amber ışık dağılımında güç yükseldikçe parlaklık artışı yumuşatıldı. Zemin ve çevre ışığı ile ampul çevresinin parlaklığı ayrı eğrilerle dengeleniyor.
- Beş güç düzeyinde piksel ölçümleri masaüstü ve mobilde doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.5

- Gece koyulaştıkça çim dokusunun doygunluğu ve parlaklığı azaltılıyor. Gün ışığındaki çim tonu korunuyor. Gece tonu mevcut doku önbelleğinde dört kademede saklanıyor.
- Lamba altında üç gece seviyesi masaüstü ve mobilde piksel ölçümleriyle karşılaştırıldı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.6

- Sokak lambalarının dış halesi daraltıldı ve parlaklığı azaltıldı. Ampul merkezi sıcak altın tonuyla karıştırılıyor, böylece ampul parlaması daha kontrollü kalıyor.
- Üst üste gelen ampul merkezleri ve hale geçişi masaüstü ve mobilde piksel ölçümleriyle doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.7

- Sokak lambası menzilindeki ağaç ve çiçek tarhlarına sıcak bir ışık eklendi. Vurgu en güçlü kaynağın yönüne kayıyor ve kaynaktan uzaklaştıkça azalıyor. Görünen bitki vurgularının sayısı kalite seviyesine bağlı.
- Yön, menzil, üst üste gelen ışıklar ve kalite sınırları doğrulandı. Ağaç ve çiçek tarhları masaüstü ve mobilde kontrol edildi. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.8

- Karakter karesine en güçlü sokak lambasının yönünden gelen, mesafeye göre azalan sıcak ışık eklendi. Işık yalnızca avatarın görünür piksellerine uygulanıyor ve üst bölümden aşağıya doğru yumuşuyor.
- Yön, menzil ve gündüz/gece geçişi masaüstü ve mobilde kontrol edildi. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.9

- Avatarın saç, yüz ve kıyafet bölgelerine ton ve yoğunluğu farklı üç yumuşak lamba ışığı eklendi. Bölgeler ortak avatar karesinin konumlarına dayanıyor ve kaynağın yönüne doğru kayıyor. Etki görünür avatar pikselleriyle sınırlı.
- Üç bölgenin gece devreye girdiği masaüstü ve mobilde doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.10

- Karakterin aydınlanan tarafı, kapsama alanları kesişen sokak lambaları arasında kademeli olarak değişiyor. Işık yönü yakın kaynakların gücüne göre harmanlanıyor. Parlaklık en güçlü kaynağın seviyesinde tutuluyor.
- İki lamba arasındaki yedi konum, tek lamba ve menzil dışındaki karakter örneği doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.11

- Karakterin saç, yüz ve kıyafet ışıkları merkeze ve gölge sınırına yaklaştıkça daha yavaş değişen bir eğriyle çiziliyor. Lamba menzilinin kenarındaki zayıf ışık sıfıra kadar azalmaya devam ediyor.
- Yüz ışığı eğrisindeki dokuz örnek masaüstü ve mobilde doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.12

- Ayaktaki karakterin gölgesi lambadan uzağa uzanıyor ve mesafeye göre biçim değiştiriyor. İki güçlü lamba etkili olduğunda iki gölge katkısı ortak koyuluk sınırı içinde çiziliyor.
- Gölge yönü, uzunluğu, menzil sönümü ve koyuluk sınırı doğrulandı. Gündüz ve gece davranışı masaüstü ve mobilde kontrol edildi. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.13

- Birbirinin kapsama alanına giren sokak lambalarının sıcak gece ışığı, örtüşme oranına ve komşu lambanın gücüne göre azaltılıyor. Aynı lambanın zemin ve hacim katkıları birlikte dengeleniyor.
- Tek kaynak, ayrık kaynaklar ve tamamen çakışan iki kaynak masaüstü ve mobilde piksel ölçümleriyle karşılaştırıldı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.14

- Cephe fenerlerinin zemine yayılan ışığı, ilgili cephenin izdüşümündeki taban çizgisiyle sınırlandı. Sınır hem doğrudan zemin ışığında hem gece ışık haritasında kullanılıyor.
- İki cephe eğimi masaüstü ve mobilde piksel ölçümleriyle karşılaştırıldı. Ön taraftaki aydınlatma korunurken arka tarafta gece ortam tonu korundu. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.15

- Banklar, saksılar, çöp kutuları ve bisikletler mevcut sokak ışığına bağlandı. Gece vurgusu en güçlü lambanın tarafında beliriyor, mesafeyle azalıyor ve kalite düzeyine göre sınırlanıyor.
- Bank, saksı ve çöp kutusu harita üzerinde, bisiklet ışığı kontrollü bir örnekte doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.16

- Cephe fenerlerinin görsele işlenmiş parlak camı gündüz mat bir cam tonuna dönüyor. Camın rengi, mevcut gece ve hava durumu talebine bağlı olarak sıcak ışığa geçiyor. Metal çerçeve gündüz cam düzeltmesinin dışında kalıyor.
- Pazar cephesi gündüz, alacakaranlık ve gece değerlerinde masaüstü ve mobilde piksel ölçümleriyle doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.17

- Vektör ve boyalı cephelerdeki pencere, vitrin ve cam kapı ışıkları aynı işletme saatlerini ve açılış/kapanış geçişlerini kullanıyor. İşletme kapandığında cam aydınlatması sönüyor.
- Yedi işletmenin saatleri, gece yarısını geçen oyun merkezi vardiyası ve kapalıyken sis davranışı doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.18

- Gün doğumu, altın saat ve gün batımı sonrası için 06.15, 18.15 ve 20.15 ara ışık değerleri eklendi. Ortam rengi, lamba şiddeti ve gölgeler bu değerlere kademeli olarak geçiyor.
- Dokuz saat örneği masaüstü ve mobilde piksel ölçümleriyle karşılaştırıldı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.19

- Gölet ve denizdeki gece yansımaları ilgili sokak lambasının rengine ve parlaklığına bağlandı. Su üzerindeki kırılma rüzgârla artıyor. Hareket azaltma ayarında yansıma sabit kalıyor.
- Islak yol parıltısının merkezi, lambanın ışık merkezine en yakın uygun döşemeye yerleşiyor. İki gölet ve üç deniz kaynağı ile yol yüzeyi seçimi doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.9.20

- Bina gölgeleri zemindeki bina izinden güneşin ters yönüne uzanıyor. Ağaç ve karakter gölgeleri güneş konumuna göre dönüp uzuyor. Gölgeler yakınlaştırma oranına uyuyor.
- Sabah, öğle, akşam ve yakınlaştırma senaryoları doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.1

- Aşama 10 başladı. Cephe tenteleri ve tente saçakları rüzgâr yokken duruyor, rüzgâr arttıkça kumaşın serbest kenarı hareket ediyor. Boyalı tenteler ve kumaş panoları eğimli bağlantı çizgileri boyunca sabitleniyor.
- 13 kumaş parçasının bağlantı çizgisi, rüzgâr tepkisi ve hareket azaltma ayarı doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.2

- Belediye ve yön tabelası bayrakları aynı rüzgâr modelini kullanıyor. Direğe bağlı kenar sabit, dalgalanma serbest uca doğru artıyor. Tabela bayrağının süs çizgisi kumaşla beraber hareket ediyor.
- İki bayrak tipinde bağlantı uçları, rüzgârsız durum ve hareket azaltma ayarı doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.3

- Pazarın doğu cephesindeki otomatik kepenk, açılırken çıta aralıklarını koruyarak üst kasanın arkasına kayıyor. Hareket kapı açıklığının içinde çiziliyor ve çalışma saatlerine bağlı.
- Kapalı, yarı açık ve açık durumlar masaüstü ve mobilde piksel ölçümleriyle doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.4

- Pazarın doğu girişindeki cam kapı panelleri, işletme açıkken karakterin yaklaşmasıyla yana kayıyor ve karakter uzaklaşınca yavaşça kapanıyor. Animasyon kapı açıklığıyla sınırlı ve hareket azaltma ayarında anlık geçiş kullanıyor.
- Yaklaşma ve uzaklaşma ara pozları masaüstü ve mobilde doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.5

- Konut ve işletme bacalarındaki duman bacaya yakınken dar ve yoğun, yükseldikçe daha geniş ve seyrek çiziliyor. Duman parçalarının belirmesi ve dağılması yumuşatıldı. Mevcut duman dokuları yeniden kullanılıyor.
- İki baca tipinde altı yükselme noktası doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.6

- Konut ve işletme bacalarının dumanı zamanla değişen ortak yatay rüzgâr yönünü izliyor. Sakin havada duman dik yükseliyor. Rüzgâr arttıkça dumanın yatay sapması artıyor ve baca ağzı sabit kalıyor.
- Yön değişimi, rüzgâr kuvveti ve sakin hava doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.7

- Konut perdelerinin alt kenarı rüzgârla hafifçe salınıyor. Cephe ve lamba sarmaşıklarının üst kenarı sabit kalırken yaprak uçları hareket ediyor.
- Perde hareketi, sarmaşık bağlantısı ve hareket azaltma ayarı doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.8

- Yol döşemesi, kaldırım taşı, meydan, park yolu ve ahşap teras yüzeylerinin ıslaklık geçişi altı adıma çıkarıldı. Yüzeyler yağmur başlarken kademeli olarak koyulaşıyor ve yağmur durduğunda daha yavaş kuruyor. Mevcut doku önbelleği kullanılıyor.
- Islanma, kuruma ve doku önbelleği masaüstü ve mobilde doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.9

- Uygun yol döşemelerinde sabit konumlu küçük su birikintileri oluşuyor. Islaklık arttıkça belirginleşiyor ve kar örtüsünde zayıflıyor. Yakındaki lambaların yansıması birikinti sınırları içinde çiziliyor.
- Kuru ve yağmurlu durum ile dengeli grafik ayarında birikinti yansıması masaüstü ve mobilde doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.10

- Yağmur damlaları çatı tahliye noktaları ve tente kenarlarından aralıklı olarak çıkıyor. Düşerken hızlanıyor, uzuyor ve rüzgârla hafifçe yana kayıyor. Hareket azaltma ayarında animasyon kapalı.
- Düşüş eğrisi, damla aralıkları ve tente çıkış noktaları doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.11

- Yağmurda gölet ve deniz yüzeylerinde büyüyüp solan halkalar oluşuyor. Su sınırı denetimi halkaları kıyı ve iskele dışında tutuyor. Hareket azaltma ayarında animasyon kapalı.
- Gölet ve deniz dağılımı, su sınırları, animasyon evresi ve hareket azaltma doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.12

- Kar birikimi zemin malzemesine göre değişiyor. Çim ve park yolları daha fazla kar tutarken sert döşeme ve ahşapta örtü daha ince kalıyor. Desteklenen çatılarda kar yoğunluğu yüzeyin eğimine göre değişiyor ve çatı sınırlarına uyuyor.
- Zemin ve çatı kar seviyeleri masaüstü ve mobilde piksel ölçümleriyle doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.13

- Sis ekranın üstündeki uzak görünümde daha yoğun, yakın zeminde daha hafif görünüyor. Sis rengi gündüz açık, gece koyu maviye yakın bir tona geçiyor.
- Dört ekran yüksekliğinde gündüz, gece, hafif sis ve açık hava masaüstü ve mobilde piksel ölçümleriyle karşılaştırıldı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.14

- Duman, tente ve yaprak uçları, ağaç tepeleri, yağış ve bayrakların yatay rüzgâr tepkisi ortak bir yönü izliyor. Yağış parçacıkları yön değişiminde aynı konumdan ilerlemeyi sürdürüyor. Bayrak bağlantıları sabit.
- Farklı zamanlarda yön değişimi, yağış sürüklenmesi ve bağlantı noktaları doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.15

- Yağmur ve kar parçacıklarının yatay hareketi kareler arasında birikiyor. Hava modu veya rüzgâr şiddeti değiştiğinde önceki konum korunuyor. Yağış yoğunluğu değişirken en son parçacık kademeli olarak belirip soluyor.
- Yarıda kesilen hava geçişi, parçacık konumu ve kısmi görünürlük doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.10.16

- Ortam sesi rüzgâr, yağmur ve su için ayrı ses katmanlarına ayrıldı. Gölet daha hafif, deniz kıyısı daha belirgin duyuluyor. Sis ve kar ortamı yumuşatıyor, karanlık ve yoğun hava kuş seslerini azaltıyor.
- Ses katmanlarının geçişi, sekme görünürlüğü ve kullanıcı tarafından açılıp kapatılması doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.1

- Aşama 11 başladı. Gece ve Gölge için dört yönlü yürüme ve koşma, kullanılan şehir çizim yolunda dört animasyon evresiyle kontrol edildi. Kalıcı Chromium regresyon testi doğru yön ve hareket kipinin iletildiğini, karelerin boş olmadığını ve animasyon boyunca değiştiğini denetliyor.
- Masaüstü ve mobil Chromium paketi ile 97 şehir testi geçti. Render dağıtımı yapılmadı.

## 19.0.11.2

- Gece ve Gölge için adım evresi kare süresi yerine zeminde kat edilen mesafeyle ilerliyor. Tam hızdaki yürüme ve koşma ritmi korunuyor, kısmi harekette adımlar yavaşlıyor. Duvar hareketi engellediğinde karakter bekleme animasyonuna dönüyor.
- Kalıcı Chromium testi tam ve yarı yürüme, koşma ve duvar engelini iki avatar için doğruluyor. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.3

- Karakter animasyonu yenileme aralığı grafik kalitesine ve hareket kipine bağlandı. Düşük kalitede hareket için 80 ms korunuyor. Dengeli ve yüksek kalitede yürüyüş ve koşu kareleri daha sık, bekleme kareleri daha seyrek yenileniyor. Yön veya hareket kipi değişince kare hemen çiziliyor.
- İki avatarın kalite seviyelerine göre kare yenilemesi ve yön değişimi masaüstü ve mobilde doğrulandı. 97 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.4

- Avatar yükleme veya çizim hatasından sonra seçili karakter için doğrudan yeniden deneme düğmesi eklendi. Karakter değişirken son çalışan avatar, yeni avatar hazır olana kadar görünür kalıyor. Geciken eski yüklemeler son seçimin üzerine yazamıyor.
- Yükleme ve çizim hataları, hızlı seçim değişimi ve mobilde düğmenin erişilebilirliği doğrulandı. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.5

- Gece ve Gölge’nin zemin hizası karaktere, yöne ve hareket kipine göre kalibre edildi. Sabit temas yüksekliği koşudaki havada kalma karelerini koruyor.
- Kalıcı Chromium testi iki avatarın dört yönlü yürüme ve koşma karelerinde ayakların temas çizgisine yaklaşmasını denetliyor. 97 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.6

- Karakter bina, ağaç, bank ve benzer nesnelerin köşelerinden geçerken çizim sırası kameraya göre en yakın ön kenardan hesaplanıyor. Katman önbelleği güncel nesnelerle çalışıyor.
- Dükkân, ağaç ve meydan bankı geçişleri masaüstü ve mobilde doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.7

- Gece’nin mevcut yan oturma karesi korunuyor. Şehirde daha önce ayakta çizilen Gölge, artık ortak PartyPose661 oturma yaklaşımını kullanıyor. Yaklaşım çizilmiş avatar ve kozmetik katmanlarına uygulanıyor.
- Her iki avatarın bank ve kafe koltuğu pozları masaüstü ve mobilde doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.8

- Kalıcı Chromium testi, Gece ve Gölge’nin seçili saç, üst giysi ve ayakkabılarının dört yönlü yürüme ve koşma karelerinde korunmasını denetliyor. Gece’nin küpesi ve Gölge’nin görünür yüze göre çizilen gözlüğü ayrı piksel karşılaştırmalarıyla doğrulanıyor.
- Karakteri yeniden deneme düğmesi, ayarlar açıkken Karakter bölümünde erişilebilir kalır.
- 98 şehir testi ve masaüstü ile mobil tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.9

- Şehir, mevcut oturumun kayıtlı avatar görünümünü hesap uç noktasından okuyor. Desteklenen kombin parçaları ortak görünüm dönüştürücüsüyle uygulanıyor. Oturum veya görünüm yoksa varsayılan avatar açılıyor ve geç gelen yanıt son karakter seçimini değiştirmiyor.
- Kayıtlı kombin, desteklenmeyen parça, oturum kapalı durumu ve geciken yanıt masaüstü ve mobilde simüle edilmiş hesap yanıtlarıyla doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.10

- Bank, kafe sandalyesi ve balık tutma etkileşimleri kendi başlatma ve bitirme etiketlerini kullanıyor. Çardakların yürünebilir yaklaşımına dinlenme etkileşimi eklendi. Aynı etkileşim metinleri şehir çizicisi ve yedek çizim yolunda kullanılıyor.
- Dört etkinliğin başlatılması ve bitirilmesi masaüstü ve mobilde doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.11

- Bank, kafe sandalyesi, çardak ve iskele etkileşimleri başlarken karakter çarpışma denetiminden geçen yaklaşım noktasına hizalanıyor. Kafe sandalyesi masaya, balık tutma oltanın hedef noktasına göre yön alıyor. İskeledeki olta hedefi iki çizim yolunda da aynı.
- Dört etkileşim için konum, yön ve çıkış masaüstü ve mobilde doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.12

- Etkileşim düğmesi yalnızca uygun mesafedeki ulaşılabilir hedeflerde gösteriliyor. Düğme ve klavye kısayolu şehir ve ormanda aynı yaklaşım denetimini kullanıyor. Başlamış etkinliklerin bitirme düğmesi erişilebilir kalıyor.
- Engelli yaklaşım, klavye kısayolu ve etkinlikten çıkış masaüstü ve mobilde doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.13

- Pazarın doğu kapısına yürünebilir bir giriş noktası eklendi. Pazar açıkken etkileşim karakteri kapıya hizalıyor. Kapalıyken mevcut çalışma saatleri gösteriliyor. İç mekân geçişi eklenmedi.
- Giriş mesafesi, yönü, açık ve kapalı durumlar masaüstü ve mobilde doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.14

- Mini harita daha büyük ve daha yüksek çözünürlükte çiziliyor. Ana yollar, kıyı ve su farklı tonlarla gösteriliyor. Oyuncu işareti kontrastlı bir halka kullanıyor ve bölge oranı korunuyor.
- Yol ve su renkleri, oyuncu işareti, farklı bölge oranları ve harita düğmesi masaüstü ve mobilde doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.15

- Mini haritaya önemli binalar ve bölgeler için simgeler eklendi. Binalar kare, bölgeler yuvarlak işaret kullanıyor. Birbirine çok yakın simgeler ayrıştırılıyor ve oyuncu işareti üst katmanda kalıyor.
- Pazar ve gölet dahil simgelerin görünürlüğü ve aralıkları masaüstü ve mobilde doğrulandı. 98 şehir testi ve tam Chromium paketi geçti. Render dağıtımı yapılmadı.

## 19.0.11.16

- Added a large city map that uses the same layout and markers as the minimap. The dialog lists named landmarks and highlights the selected location.
- Verified desktop and mobile map interactions, including Escape and return focus. All 98 city Node tests and the full Chromium regression suite passed locally.

## 19.0.11.17

- Added an arrow to the player marker on both city maps. It uses the avatar's current facing and retains that direction when the player stops.
- Passed all 98 city Node tests and the focused desktop and mobile Chromium map checks.

## 19.0.11.18

- Mobil joystick merkezine ölü bölge eklendi. Dokunuş sona erdiğinde, iptal edildiğinde, sayfa odağı kaybettiğinde veya büyük harita açıldığında hareket girdisi sıfırlanır.
- Koş düğmesi etkin durumu görsel ve erişilebilir olarak bildirir. Koşma ve etkileşim düğmeleri 52 CSS piksel yüksekliğe çıkarıldı.
- 98 şehir testi ile Chromium dokunmatik kontrol, şehir etkileşimi ve harita kontrolleri geçti.

## 19.0.11.19

- Şehir ayarları Görünüm, Ses ve Karakter gruplarına ayrıldı. Aydınlatma ve grafik kalitesi ayrı etiketlendi.
- Panel kısa ekranlarda kaydırılabilir. Kapat düğmesi ve Escape odağı Ayarlar düğmesine döndürür.
- 98 şehir testi, kısa mobil ve masaüstü ayar kontrolleri ve Chromium regresyon paketi geçti.

## 19.0.11.20

- Normal ayarlarda FPS ve görsel yükleme teşhisleri gösterilmez. Geliştirici görünümü `/party-lab/city.html?cityDebug=1` adresinde Ayarlar → Geliştirici teşhisleri yoluyla açılır.
- Teşhis bölümünde FPS, görsel yükleme durumu ve hata varsa görselleri yeniden yükleme düğmesi bulunur. Oyuncuya yönelik avatar kurtarma akışı kendi yerinde kalır.
- 98 şehir testi ve normal/geliştirici görünümleri için Chromium ayar kontrolleri geçti.

## 19.0.11.21 — Çok oyunculu altyapı incelemesi

Şehir için entegrasyon noktası mevcut Socket.IO hareket servisi ve oda çekirdeğidir. Bu adım mimari inceleme ve doğrulama kaydıdır.

| Alan | Mevcut altyapı | Şehir için entegrasyon |
| --- | --- | --- |
| Hesap, oda ve bağlantı yaşam döngüsü | `party-motion.js` hesap oturumunu ve gardırop görünümünü yükler. `party-motion-core.js` oda üyeliğini, yinelenen hesap bağlantısını, hareketsizlik süresini ve ayrılmayı yönetir. | İlk denemeyi mevcut parti üyeliğiyle sınırla. Şehir sahnesini mevcut servis yapılandırmasına ekle. Oyuncu kimliğini, görünen adını ve görünümünü sunucu oturumundan al. |
| Hareket ve bölge geçişi | Sunucu 50 ms aralıklarla oda durumunu yayımlar. İstemci sıralı girdi gönderir. `motion-wire-806.js`, `motion-prediction-802.js` ve `motion-smooth-693.js` sırasıyla paketleme, uzlaştırma ve görüntü yumuşatmasını sağlar. | Sunucudaki şehir hareketi `city-world-1301.js` içindeki karo tabanlı `free` ve `move` kurallarını kullanmalı. Parti motorunun dikdörtgen sahne koordinatlarını şehre doğrudan aktarma. Girdi yönünü tek yerde izometrik ekran yönünden dünya yönüne çevir. Şehir ve orman geçişini oyuncu başına sunucuda doğrula. Mevcut `CityRegions1601` örneği tek bir etkin bölge tuttuğu için ortak oda durumu olarak paylaşılmamalı. Bölge değişiminde eski konum tahminini temizle ve yeni bölgenin tam durumuyla başla. |
| Adlar, avatarlar ve çizim | Oda paketinde kimlik, ad, görünüm, konum, yön ve animasyon bilgileri bulunur. | Uzak oyuncuların çiziminde `PartyAvatar600` ve şehir sahnesinin nesne/karakter sıralamasını kullan. Oyuncu ayrıldığında görünüm kaynaklarını serbest bırak. |
| Oturma, balık tutma, emote ve sohbet | `motion:social` emote ve nesne etkileşimlerini oda içinde doğrular. `party.js` parti sohbetini ve mesaj hız sınırını yönetir. | Şehir etkileşimlerinde hedefi, yaklaşma noktasını ve koltuk doluluğunu sunucuda doğrula. Yakınlık sohbetinde teslim alacak kişileri sunucu, güncel bölge ve mesafeye göre seçmeli. Mevcut parti sohbeti oda genelindedir. |
| Ortak zaman ve hava | Şehir saati ve hava geçişleri şu anda istemcide çalışır. | Ortak saat başlangıcını, hava türünü ve geçiş zamanını oda durumu ile gönder. Yerel ışık ayarını görüntü tercihi olarak tut. Pazar saatleri gibi oynanışı etkileyen kararları ortak saatten hesapla. |

İlk entegrasyonun kabul ölçütü, aynı partideki iki test hesabının birbirini aynı bölgede görmesi, hareketin çarpışmalarla tutarlı olması, ayrılan oyuncunun kaldırılması ve farklı odaların birbirlerinin durumunu almamasıdır. Oturma doluluğu, balık tutma, yakınlık sohbeti ve ortak hava bundan sonra aynı oda modeline eklenebilir.

Yerel kontrollerde 98 şehir testi ve 11 parti/motor/oda testi geçti. Mevcut gerçek Socket.IO testi bu ortamda bağlantı kuramadı. Aynı süreçteki bir HTTP döngü bağlantısı da `127.0.0.1` için `EACCES` verdi. Gerçek soket doğrulaması, yerel TCP bağlantısına izin verilen ortamda açık.

## 19.0.12.1

- Görünür nesne ve çiçeklik sorguları sayısal hücre anahtarları ve kareler arasında yeniden kullanılan sonuç dizileri kullanır. Boş hücre için geçici dizi oluşturulmaz. Görünürlük payları ve çizim sırası korunur.
- İki ekran genişliği, beş yakınlaştırma seviyesi ve 100 kamera konumundan oluşan 1.000 sorguda nesne kimlikleri, sıralama ve ziyaret sayıları önceki sorguyla eşleşti. 99 şehir testi ve tam Chromium regresyon paketi geçti.

## 19.0.12.2

- Parsel yaklaşım yolları, sahne görünürlük indeksine eklendi. Kamera dışındaki girişler için binalar veya cephe görselleri kare başına taranmaz. Önceki 420 birim görünürlük payı ve parsel sırası korunur.
- 390 × 760 görünümde ve 0,72 yakınlaştırmada meydan kamerası 14 girişten 3 adayı inceler. İki giriş çizim sınırına girer. Uzak harita köşesinde aday sayısı sıfırdır.
- 100 şehir testi ve tam Chromium regresyon paketi geçti.

## 19.0.12.3

- Parsel yaklaşım yollarının eşik, şerit ve derz geometrisi sahne indeksinde saklanır. Kafe eşiği aynı önbellekten gündüz çizimi ve gece aydınlatması için kullanılır.
- Sahnenin mekânsal revizyonu değiştiğinde geometri yenilenir. Cephe görsellerinin hazır olma koşulları çizim sırasında değerlendirilir.
- 101 şehir testi ve tam Chromium regresyon paketi geçti.

## 19.0.12.4

- Büyük harita, oyuncunun konumu veya yönü, seçili yer ya da bölge değiştiğinde yeniden çizilir. Aynı yer yeniden seçildiğinde çizim tekrarlanmaz. Yer seçiminde yalnızca önceki ve yeni düğmenin durumu güncellenir.
- 101 şehir testi ve 390/1080 piksel genişliklerde Chromium harita kontrolleri geçti. Mini harita güncellenirken sabit büyük haritanın yeniden çizilmediği, konum ve yön değişiklikleri ile yeni yer seçimlerinin çizimi tetiklediği doğrulandı.

## 19.0.12.5

- Otomatik grafik kalitesi, 30 geçerli karelik alışma süresinden sonra art arda sekiz ağır karede bir kademe düşer. Ağır kare, 40 ms veya daha uzun kare aralığı ya da en az 24 ms çizim süresi olarak ölçülür. Geçersiz ve 250 ms üzerindeki aralıklar hızlı düşüş serisini keser.
- Önceki yavaş ortalama ve kademeli toparlanma kuralları ile elle seçilen grafik kalitesi korunur. 103 şehir testi ve tam Chromium regresyon paketi geçti.

## 19.0.12.6

- Birincil işaretçisi dokunmatik olan cihazlarda otomatik kalite en fazla Dengeli olur. Tarayıcı en fazla 2 GB bellek veya en fazla dört mantıksal işlemci bildirirse sınır Düşük olur. Kapasite bilgisi yoksa Dengeli üst sınırı kullanılır.
- Masaüstünde otomatik Yüksek seviyesi ve elle seçilen tüm seviyeler kullanılabilir. Otomatik toparlanma cihazın sınırını aşmaz.
- 104 şehir testi, mobil ve masaüstü kalite profilleri ve tam Chromium regresyon paketi geçti.

## 19.0.12.7 — Bellek ve bölge geçişi stres testi

- Tekrarlanabilir Chromium denetimi için `CITY_BROWSER_SOAK_CYCLES` değişkenini ayarla ve `node tests/city-browser.cjs <çıktı-klasörü>` çalıştır. Bu kip şehir–orman kapılarını, büyük haritayı ve yer seçimini tekrarlar. Her dört çevrimde zorunlu çöp toplamadan sonra JavaScript heap, DOM, olay dinleyicisi ve sahne önbelleği ölçümlerini `soak-measurements.json` dosyasına kaydeder.
- 390 × 760 mobil emülasyonda ana koşu 259 saniye sürdü. 128 çevrim, 256 gerçek bölge geçişi ve 256 harita açılışı tamamlandı. JavaScript heap 56,44–59,57 MiB aralığında kaldı ve 59,13 MiB ile tamamlandı. Belge ve olay dinleyicisi sayaçları sırasıyla 6 ve 333 olarak sabit kaldı. Yüklü görsel sayısı 41 ve örneklenen zemin profili sayısı 702 idi.
- Tarayıcı hedefindeki toplam DOM düğümü 2047’den 2283’e çıktı. Artışın büyük bölümü 52–56. çevrimlerde gerçekleşti ve sonraki örneklerde değer yaklaşık 2280–2283 aralığında kaldı. 123 saniyelik takip koşusunda hedef sayacı yeniden yükselirken ana belgeye bağlı düğüm sayısı tüm ölçümlerde 154 kaldı. Ayrışmanın kaynağı belirlenmedi.
- 104 şehir testi geçti. Ölçümler tek bir yerel Chromium mobil emülasyonuna aittir. GPU belleği ve fiziksel telefon ölçümleri kapsam dışındadır.

## 19.0.12.8 — Ekran ve yakınlaştırma doğrulaması

- Chromium’da 320 × 568 ve 390 × 844 telefon, 667 × 320 yatay telefon, 768 × 1024 tablet ve 1440 × 900 masaüstü profilleri sınandı. Cihaz piksel oranları 1, 2 ve 3 olarak örneklendi.
- Her profilde yakınlaştırma çarpanının 0,65–1,60 aralığında sınırlandığı, izometrik izdüşümün ve tuval piksel genişliğinin ölçekle eşleştiği doğrulandı. Yataydan dikeye geçişte etkin 0,80 çarpanı korundu. Yakınlaştırma, koşma, dokunmatik joystick ve büyük harita kontrolleri sınanan ekranlara sığdı.
- 104 şehir testi ve beş Chromium profili geçti. Ekran matrisi tarayıcı regresyon paketine eklendi.

## 19.0.12.9 — Işık ve hava doğrulaması

- 390 × 760 dokunmatik emülasyonda ve 1080 × 760 masaüstü Chromium’da açık gündüz, açık gece, gece yağmur, gece kar ve gece sis ayarları sınandı.
- Açık gecede sahnenin gündüzden koyu olduğu piksel örnekleriyle doğrulandı. Yağmur çizgileri, kar parçacıkları ve sis katmanının tuvale çizildiği test edildi. Ekran görüntüleri hava geçişi tamamlandıktan sonra alındı.
- Oyuncu her koşulda klavye girdisiyle ilerledi ve yürünebilir zeminde kaldı. 10 tarayıcı senaryosu ve 104 şehir testi geçti.

## 19.0.12.10 — Oyuncu akışı doğrulaması

- Masaüstünde klavye, 390 × 760 mobil emülasyonda dokunmatik joystick ve düğmeler kullanıldı. Her iki akış yürüyüş ve koşu animasyonlarıyla hareketi, banka oturup kalkmayı ve iskelede balık tutmayı başlatıp bitirmeyi doğruladı.
- Şehirden ormana ve ormandan şehre kapıya yürünerek geçildi. Varış konumları geçitlerin hedefleriyle uyumluydu. Büyük harita ormanda şehirdeki pazar işaretini gizledi ve şehre dönüldüğünde yeniden gösterdi.
- 104 şehir testi ve iki uçtan uca Chromium oyuncu akışı geçti. Oyuncu akışları tarayıcı regresyon paketine eklendi.

## 19.0.12.11 — Bina girişleri ve cephe doğrulaması

- Chromium’da 14 ana bina için yaya yolundan kapıya ulaşılabildiği ve binanın katı taban alanına girilemediği doğrulandı. Her kapının ekrana gerçekten çizildiği eşik dolgusu üzerinden sınandı. Eşik izometrik çizgilerinin eğimleri 0,5 ve −0,5, cephe yönü de parsel yönüyle uyumluydu.
- Ayrı pazar girişinde etkileşim ve dört cephe yönü sınandı. Oyun Merkezi’nin yeni görseli yüklenemediğinde klasik cepheyle giriş döşemesi doğrulandı.
- 104 şehir testi ve hedefli Chromium bina, pazar ve klasik cephe kontrolleri geçti. Bina girişleri kontrolü tarayıcı regresyon paketine eklendi.

## 19.0.12.12 — Diğer KEKIP oyunları regresyonu

- GitHub karşılaştırmasında ana dal `97a95ffd393e44ad4e8997e6d7d511d1664ab9b4` ile aday `300cd303a6d6b842d75ddc7bd9e809683cca6c02` arasında 13 dosya değişti. Farklar şehir kodu, şehir araçları, şehir testleri ve bu kayıtta yer alır. Oyun sunucuları, oyun istemcileri, ortak hareket modülleri ve dağıtım yapılandırmaları değişiklik listesinde yer almaz.
- Arena, Açık Artırma, Aynı Kafadayız, Gizli Görev, Geç Cevap, Mahkeme, Mikrofon Sende ve hareketli oyun istemcisi dahil 200 hedefli oyun testi geçti.
- Tüm yerel Node paketinde 397 testten 396’sı geçti. Gerçek Socket.IO taşıma testi, bu ortamın daha önce doğrulanan yerel TCP erişim engeli nedeniyle `websocket error` verdi. Bu koşu dış ağda veya canlı oyun odasında gerçek katılımı doğrulamaz.
- Şehir için tam Chromium regresyon paketi, son eklenen ekran, hava, oyuncu akışı ve bina girişi kontrolleri dahil olmak üzere geçti.

## 19.0.12.13 — GitHub ve Render dağıtım durumu

- 4 Aralık 2026’da kontrol edilen GitHub aday dalı `city-19.0.1.1`, `0f789f52d1a5250f25ea03aa8ec2b63b2a515041` commit’indeydi. `main` ucu `97a95ffd393e44ad4e8997f6d7d511d1664ab9b4` idi. Aday commit için GitHub birleşik durum kaydı veya push iş akışı bulunmadı. Yerel test sonuçları 19.0.12.12 kaydında yer alır.
- Render `kekipgames` hizmeti `main` dalına bağlı. Canlı dağıtım `dep-dc8nm4vb6p0c73eu7kj0` ve kaynak commit `97a95ffd393e44ad4e8997f6d7d511d1664ab9b4` (18.0.12.22). Son dağıtım listesindeki diğer kayıtlar devre dışı. Ayrı test hizmeti `party-motion-670-test` dalına bağlı.
- Tarayıcıda [sağlık uç noktası](https://kekipgames.onrender.com/health) başarı yanıtı verdi ve [canlı şehir sayfası](https://kekipgames.onrender.com/party-lab/city.html) açıldı. Bu kontrol salt okunurdu. Dağıtım veya birleştirme yapılmadı.

## 19.0.12.14 — Gerçek Socket.IO taşıma doğrulaması

- Yerel TCP erişimi sağlandıktan sonra `node --test` koşusu 397/397 geçti. Önceki koşuda ortamın TCP erişim engeline takılan `tests/party-motion-socket.test.js` de geçti.
- Test, geçici `127.0.0.1` sunucusunda gerçek WebSocket taşımasıyla yetkisiz bağlantının reddedildiğini, iki test hesabının aynı odada buluştuğunu, hareketin diğer hesaba ulaştığını, farklı odaların yalıtıldığını ve üyelik kaldırıldığında bağlantı durumunun güncellendiğini doğruladı.
- Bu test mevcut parti hareket servisini kapsar ve yerel test hesapları kullanır. Şehir çok oyunculu entegrasyonu, canlı dağıtım ve fiziksel cihaz ölçümü bu koşunun kapsamında değildir.

## 19.0.12.15

- Görünür cephelerin yükleme kuyruğunda kalibre edilmiş ana görsele öncelik verilir. Klasik ve temel yedekler, görüntü hazır olduğunda kullanılmaya devam eder. Yükleme eşzamanlılığı ve bekleyen isteklerin zamanla öncelik kazanması korunur.
- Dört yükleme yuvası doluyken yakın ve uzak cephelerin dağıtım sırası doğrulandı. 105 şehir testi ve tam Chromium regresyon paketi geçti.

## 19.0.12.16

- Geliştirici teşhislerinde boyutu beklenen değerlerle uyuşmayan cephe görselleri yeniden denenebilir. Hatalı sürüm yenilenirken hazır yedek cephe kullanılmaya devam eder. Başka bir kayıt tarafından geçerli biçimde kullanılan ortak görsel yeniden yüklenmez.
- Chromium’da yanlış boyutlu cephe, tekrar sırasında yedek çizim, düzeltilmiş cepheye geçiş ve aynı anda ikinci istek açılmaması doğrulandı. Mevcut HTTP hata kurtarma kontrolü ve 105 şehir testi geçti.

## 19.0.12.17

- Katman grafiği kurulurken nesne taban sınırları ve yanal konumları nesne başına bir kez hesaplanır. Karakterin sınırı, yanal konumu ve derinliği sıralama önbelleği karşılaştırmasında yeniden kullanılır.
- Altı kamera konumu ve 600 karakter konumunda önceki ve yeni katman sıralaması birebir eşleşti. Bu örnekte sınır hesaplaması sayısı 204.560’tan 21.884’e düştü. 105 şehir testi ve tam Chromium regresyon paketi geçti.

## 19.0.12.18

- Islaklık ve kar için çim dokusu üretilirken renk dizileri piksel başına oluşturulmaz. Islaklık tonu doku varyantı başına hazırlanır ve kar rengi paylaşılır. Mevcut doku başına dört varyant sınırı korunur.
- Dört ıslaklık ve yedi kar adımından oluşan 28 çim varyantının RGBA çıktısı önceki sürümle bayt bayt eşleşti. Doku yeniden kullanımı ve beşinci varyantta önbellekten çıkarma doğrulandı. 105 şehir testi ve masaüstü ile mobil Chromium ışık/hava matrisi geçti.

## 19.0.12.19 — Tekrarlı performans karşılaştırması

- `CITY_BROWSER_PROFILE_REPEATS=3` ile `node tests/city-browser.cjs <çıktı-klasörü>` komutu tekrarlanabilir karşılaştırma kipini çalıştırır. Başsız Chromium 159.0.8154.6, piksel oranı 1, aynı kamera konumu, açık hava, öğle ışığı, Dengeli kalite ve yükleme sonrası 5 saniyelik örnekler kullanıldı. Her profil ve sürüm üç kez çalıştırıldı. Çizilen kare sayısı, tarayıcının animasyon geri çağrılarından ayrı kaydedildi.
- Referans, canlı commit `97a95ffd393e44ad4e8997e6d7d511d1664ab9b4` yerel kopyasıdır. Aday çizim sürümü 19.0.12.18’dir. Medyanlar:

| Profil | Referans çizim FPS | Aday çizim FPS | p95 kare aralığı, referans → aday | Çizim işi EMA, referans → aday |
| --- | ---: | ---: | ---: | ---: |
| Masaüstü 1280 × 800 | 40,07 | 35,56 | 33,4 → 33,4 ms | 4,59 → 5,27 ms |
| Dokunmatik 390 × 844 | 59,80 | 58,01 | 16,7 → 16,8 ms | 3,96 → 4,54 ms |

- Masaüstü çizim hızı bu ortamda referanstan yaklaşık %11 düşük ve 60 FPS hedefinin altında kaldı. Mobil emülasyon 30–60 FPS aralığına girdi. Bu örnekler fiziksel cihaz performansı veya internet üzerinden yükleme ölçümü değildir. 105 şehir testi ve 12 performans koşusu tamamlandı.

## 19.0.12.20 — Masaüstü CPU profili ve ekran dışı zemin

- Açık öğle sahnesinde 1280 × 800 ve Dengeli kalitede sürüm başına iki Chromium CPU profili örneklendi. Canlı referanstan güncel adaya geçildiğinde örneklenen `drawImage` süresi çizilen kare başına yaklaşık 1,63 ms’den 2,09 ms’ye çıktı. Zemin çizimindeki pay 1,22 ms’den 1,52 ms’ye yükseldi. Profillerde JavaScript işlevine atfedilemeyen tarayıcı süresi de arttı. Tek bir neden saptanmadı.
- Çizim motoru aynı zemin izdüşümünü yeniden kullanır ve tamamen ekran dışında kalan zemin dokularını ve üst dokularını tuvale kopyalamaz. Eşleştirilmiş testte 20 animasyon geri çağrısı başına doku boyutundaki kopyalar 14.060’tan 11.960’a düştü. Tamamen ekran dışı kopya sayısı 2.240’tan 140’a indi.
- Önceki ve yeni adayın aynı oturumdaki üçer koşusunda masaüstü medyanı sırasıyla 33,38 ve 33,29 FPS idi. Ölçülebilir FPS artışı görülmedi. Canlı referansla tekrar karşılaştırmada medyanlar masaüstünde 39,07 → 33,78, mobil emülasyonda 60,00 → 59,40 FPS idi.
- 105 şehir testi ile Chromium harita kenarı ve masaüstü/mobil ışık-hava kontrolleri geçti. Masaüstü performans farkı bu ortamda açık.

## 19.0.12.21 — Chromium kare sunum izi

- Performans karşılaştırmasına isteğe bağlı iz kaydı eklendi. `CITY_BROWSER_PROFILE_REPEATS=2` ve `CITY_BROWSER_TRACE=1` ile çalıştırıldığında her örnek için Chrome DevTools veya Perfetto’da açılabilen bir `.trace.json` dosyası üretilir. İzsiz çalıştırma varsayılandır.
- 1280 × 800, Dengeli kalite ve açık öğle sahnesinde sürüm başına iki beş saniyelik iz alındı. Ana iş parçacığı beklenirken atlanan kareler referansta 103–104, adayda 131–136 oldu. Animasyon geri çağrılarındaki toplam iz süresi, çizilen kare başına 4,80–4,82 ms’den 5,69–5,89 ms’ye çıktı. Kompozitörün sunum başına çizim ve takas süresi 1,35–1,37 ms’den 1,45–1,58 ms’ye çıktı.
- İzde `SoftwareRenderer::DoDrawQuad` görüldü. Bu koşu başsız Chromium’un yazılım kompozitörünü ölçtü. Fiziksel GPU darboğazı veya donanım hızlandırmalı oturum performansı belirlenmedi.
- Yeni iz seçeneği masaüstü ve mobil emülasyonda dört çıktı üreterek doğrulandı. 105 şehir testi geçti.

## 19.0.12.22 — Donanım hızlandırmalı performans doğrulaması

- `CITY_BROWSER_GPU=1` ve `CITY_BROWSER_PROFILE_REPEATS=3` ile mevcut performans komutu, donanım hızlandırmalı kipte yeniden çalıştırılabilir. Ölçüm, Canvas 2D ve GPU kompozitörü etkin değilse hata verir. Renderer ve rasterleştirme durumu JSON raporuna yazılır.
- Aynı Windows sisteminde varsayılan başsız Chromium SwiftShader kullanırken bu kip NVIDIA GeForce RTX 3070 ve Direct3D11 kullandı. Canvas 2D, kompozitör ve rasterleştirme etkin olarak raporlandı.
- Açık öğle sahnesi, sabit kamera, Dengeli kalite ve piksel oranı 1 ile 12 beş saniyelik koşu gerçekleştirildi. Referans ve adayın tüm koşuları hem 1280 × 800 hem 390 × 844 görünümde 60,00 çizim FPS verdi. Masaüstü p95 kare aralığı iki sürümde de 16,7 ms medyandaydı. Masaüstü çizim işi son EMA medyanı referansta 4,10 ms ve adayda 4,62 ms idi.
- 105 şehir testi geçti. Bu ölçüm tek bir donanım hızlandırmalı masaüstü sistemi ve sabit sahneye aittir. 390 × 844 profil fiziksel telefon yerine aynı GPU’daki mobil emülasyondur. Önceki yazılım kompozitörü ölçümleri ayrı değerlendirilir.

## 19.0.12.23 — Gece yağmurunda hareketli kamera

- `CITY_BROWSER_PROFILE_MOVING=1` performans ölçümünde gece ve yağmuru seçer, zemin ıslandıktan sonra normal hareket yoluyla ana caddede yürüme başlatır ve kat edilen mesafeyi kaydeder. Önceki sabit gündüz senaryosu varsayılan olarak devam eder.
- RTX 3070, Dengeli kalite, DPR 1 ve beş saniyelik örneklerle sürüm ve görünüm başına üçer koşu yapıldı. Aday her koşuda yavaşlama veya çarpışma nedeniyle rotada takılmadan 16,45–17,56 karo ilerledi. Sonuçlar:

| Profil | Referans medyan çizim FPS | Aday medyan çizim FPS | Aday aralığı | p95 kare aralığı, referans → aday |
| --- | ---: | ---: | ---: | ---: |
| Masaüstü 1280 × 800 | 59,20 | 58,81 | 54,42–59,21 | 16,7 → 16,8 ms |
| Mobil emülasyon 390 × 844 | 59,01 | 59,01 | 58,81–59,01 | 16,8 → 16,8 ms |

- Masaüstünde çizim işi son EMA medyanı 4,04 → 6,06 ms oldu. Sabit sahnede ölçülen 60 FPS, bu hareketli senaryoda her koşuda korunmadı. Mobil profil aynı masaüstü GPU’sunda emüle edildi.
- 105 şehir testi, 12 hareketli performans koşusu ve varsayılan sabit senaryoda dört doğrulama koşusu geçti.

## 19.0.12.24 — Islak zemindeki su birikintileri

- Yol birikintilerinin geometrisi ilk ıslak çizimde mevcut zemin önbelleğine alınır. Dolgu ve kenar renkleri, ıslaklık değişene kadar kareler arasında paylaşılır. Lamba yansımaları aynı kare ıslaklık değerini kullanır.
- Altı hava durumu ve 200 karo örneğiyle oluşturulan çizim komutları önceki sürümle birebir eşleşti. Geometri hesaplaması sayısı 800’den 200’e düştü.
- RTX 3070, 1280 × 800, Dengeli kalite ve hareketli gece yağmuru senaryosunda önceki adayla eşleştirilmiş üçer koşuda medyan çizim hızı 58,81 → 59,01 FPS, çizim işi son EMA medyanı 5,95 → 5,60 ms oldu. FPS farkı 0,20 ile küçük kaldı.
- 105 şehir testi ve Chromium ışık-hava matrisi geçti.

## 19.0.12.24 — Yayın öncesi son regresyon

- Test edilen aday commit `051c09ba39f4564565c911f098458aeb9c70b4de` idi. Yerel çalışma kopyasındaki şehir çalışma zamanı, tarayıcı çalıştırıcısı ve Node şehir testleri, satır sonları normalleştirilerek aday kopyayla karşılaştırıldı. Adayın iki görsel denetim aracı GitHub’dan alınan aynı commit sürümleriyle ayrıca çalıştırıldı.
- Tam Node paketi 398/398 geçti. Yerel gerçek Socket.IO taşıma testi dahildir. Tam Chromium şehir regresyonu geçti.
- Fiziksel telefon adımı bekliyor. Bu oturumda erişilebilir test telefonu görülmedi. Mobil Chromium emülasyonu ve önceki donanım hızlandırmalı ölçümler ayrı kayıtlardır.
- Bu kayıt aday dalda tutulur. Canlıya dağıtım ve dal birleştirme yapılmadı.

- Fiziksel iPhone Safari testi kullanıcının isteğiyle ertelendi. Adayın yerel ağ önizlemesinde karakter ve büyük harita Chromium üzerinden doğrulandı. Fiziksel cihaz sonucu bulunmuyor. Geçici önizleme dinleyicisi kapalı ve canlı dağıtım yapılmadı.

## 19.0.12.24 — Canlı yayın

- Kullanıcı, fiziksel iPhone testi ertelenmişken canlı dağıtımı onayladı. [PR #36](https://github.com/playerpluss-debug/kekip/pull/36) ile `city-19.0.1.1` adayının test edilmiş çalışma zamanı `main` dalına alındı. Yayın commit’i `f08dcd3c64928499c19ae0b11032150cd2a041fd`.
- Render `kekipgames` otomatik dağıtımı `dep-dc9cg4ec6qcc73e1k4g0` 4 Aralık 2026 saat 17.03’te (TRT) canlı duruma geçti. Sağlık uç noktası başarı yanıtı verdi. Canlı şehirde büyük harita açıldı ve Gölet seçimi doğrulandı.
