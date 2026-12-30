# Kopuk Halat · Tek bölüm sürümü

Taban `7aecfc39`. Tek giriş `/element/v5/`, sahne 12. Mod 7 ile Gece ateş, mod 8 ile Gölge ateş olarak başlar. Önceki kayıt anahtarları ve tarihsel sahne simülasyonları korunur. Seçilebilirlik denetimi hem oyun girişinde hem de sunucuda uygulanır. Şelaleden sonra bölüm sonuç ekranı gelir. Tamamlama işareti tarayıcıda kullanıcı adına göre saklanır.

## Yerel Chromium görüntüleri

| Ana menü | İki hazır oyuncu |
| --- | --- |
| ![Ana menü](main.jpg) | ![Lobi](lobby.jpg) |

[Telefon genişliği](mobile.jpg) · [Kart için oyun kamerası](../../../../public/element/v5/halat.jpg)

| Önce | Sonra |
| --- | --- |
| ![İskele](once.jpg) | ![İskele](sonra.jpg) |
| ![Hareket](once-hareket.jpg) | ![Hareket](sonra-hareket.jpg) |

Aynı başlangıç konumu ve klavye girdileri kullanıldı. Yazılım tabanlı çizim nedeniyle kareler tam eşzamanlı değil. [Çevrim içi Gölge kamerası](client0.jpg) görüntüsünde gecikme uyarısı görülüyor. [Gece kamerası](client1.jpg) diğer istemciye aittir.

## Manuel kontrol

1. İki ayrı City hesabıyla oyunu açın. İki kullanıcı da aynı sunucu sürecine bağlanmalı. Lobi durumu bellekte tutuluyor.
2. İlk kullanıcı lobi oluştursun. Diğer oyuncu kopyalanan 10 karakterli kodla katılsın. Takas isteğini kabul edin, iki tarafta hazır olun ve ev sahibiyle başlatın.
3. Ateş sağ freni, Su sol kovayı kullanır. Susuz ısıtmayı sürdürünce fren sıkışır. Suyu akıtarak soğutun ve birlikte tekrar yüklenin. Ardından omuz atışı, piston, galeri ve tekne rotasını geçin.
4. Bağlantıyı kısa süre kesin. 90 saniye içinde aynı hesapla dönün. Lobiye dönüş ikilinin koşusunu sıfırlar, odadan çıkış odayı kapatır.
5. Yerel modda Gece için WASD, Boşluk, F ve Gölge için oklar, sağ Shift, L kullanın. İki element dağılımını ve envanterinizdeki kıyafetleri kontrol edin.

## Kaynaklar

Yaprak ağı mevcut roots-mesh.mjs içinden alındı. Damar dokusu ve kök geometrisi banks.mjs içinde oluşturulur. Ortak rüzgâr örnekleri ile hareket eder. Bölüm kartı yerel oyun görüntüsüdür. Mevcut ses kataloğundan CC0 kayıtlar kullanıldı.

- [Robin Lamb · click_1](https://opengameart.org/content/ui-sound-effects-button-clicks-user-feedback-notifications)
- [TinyWorlds · wood01](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud)
- [BigSoundBank · Forest 3](https://bigsoundbank.com/forest-3-s2715.html)

Lisans kayıtları [mevcut manifestte](../../../../public/party-lab/kekipoly-audio/manifest.json) yer alır. Yeni dış varlık indirilmedi.
