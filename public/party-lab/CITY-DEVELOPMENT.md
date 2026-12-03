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
