# KEKIP CITY geliştirme durumu

## 19.0.1.1

- Taban: main, 97a95ffd393e44ad4e8997e6d7d511d1664ab9b4 (18.0.12.22).
- Teknik akış: city-world dünyayı oluşturur. city-regions dünya arayüzünü bölgeye göre yönlendirir. city.html Canvas, avatar ve giriş işleyicilerini kurar. city-art DOMContentLoaded sırasında çizimi devralır ve city-atmosphere zaman/ışık örneklerini kullanır. city-assets eski bina çizimlerine destek verir.
- Tarayıcı konsolunda `CityArt1501.assetDiagnostics()` istenen sprite dosyalarındaki yükleme hatalarını ve boyutu reddedilen cepheleri listeler. `selected` sprite adayını gösterir. `null` değeri hazır aday bulunmadığını belirtir. `CityArt1501.retryFailed()` yükleme hatası alan dosyaları yeniden sıraya alır.
- Node VM kontrolleri: sözdizimi, yükleme hatası, klasik cepheye dönüş, yeniden deneme, boyut farkı, zaman aşımı ve boş görsel.
- Kontrol noktası: Aşama 1 için 11 kalemin 1'i tamamlandı (%9). Aşamalara eşit ağırlıkla genel ilerleme %0,8.
- Sıradaki kontrol noktası: tarayıcıda yükleme ve kare süresi başlangıç ölçümleri, bellek ölçümü ve görsel regresyon temeli. Aday dalın birleştirilmesi için tarayıcı doğrulaması bekliyor.
