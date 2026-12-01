# 6.9 release candidate
Based on main 4a7bd0e69ffebfeba9984515611922589a245322. Production feature flag KEKIP_PARTY_MOTION_ENABLED defaults to off. No demo server or temporary guest endpoints in production. Four games: Arena, Late Answer, Microphone, Court. Game scenes are optional, gated by existing membership and phase. Run isolated Node/Socket.IO tests and browser checks before enabling. No actual deployment approved by this commit. Auction and Same Mind changes retained.

## 2.5D kozmetik uyumluluğu

Ürün kimlikleri ve sahne eşlemeleri [hareket kataloğunda](public/party-lab/catalog-561.js) tutulur. Aşağıdaki sayılar [Gece](gece-catalog.json) ve [Gölge](golge-catalog.json) mağaza listeleriyle [onaylı sandık ürünlerini](chest-collections.json) kapsar. Katalogdaki `approx` durumu, ürünün mevcut hareketli çizimlerle eşlendiğini belirtir.

| Kategori | Gece | Gölge |
| --- | ---: | ---: |
| Saç | 9 | 9 |
| Göz | 9 | 11 |
| Kaş | 6 | 8 |
| Yüz ifadesi | 6 | 8 |
| Üst giyim | 9 | 10 |
| Alt giyim | 8 | 9 |
| Ayakkabı | 8 | 9 |
| Gözlük | 0 | 2 |
| Küpe | 4 | 2 |
| Kolye | 0 | 4 |
| Bileklik | 3 | 3 |
| Mitik set | 1 | 1 |
| **Toplam** | **63** | **76** |

### Doğrulama kapsamı

- Chromium'da 139 ürün tek tek uygulandı. Her ürün önden bekleme ve arkadan koşma için boş olmayan bir kare üretti. Toplam 278 kare çalıştırıldı. Bu kontrol ürünün yüklenmesini ve çizilmesini doğrular. Her ürünün her pozda görsel eşdeğerliği ayrı inceleme gerektirir.
- İki temsilî mağaza kombini ve iki mitik set, dört yönde bekleme, yürüme, koşma ve oturma için ayrıca incelendi. Gece'nin sağ ve sol oturma kareleri özel çizimleri kullanır. Gece'nin ön ve arka oturuşu ile Gölge'nin oturuşu mevcut yaklaşık pozları kullanır.
- Alkış ve dans ile konsol, kürsü, mikrofon ve inceleme etkileşimleri temsilî ürünlerle sınandı. Fiziksel mobil cihazda görsel kontrol bekliyor.

### Renk ve geçici görünüm

- Gece için 11 gardırop saç rengi eşlenir. Platin, mevcut gümüş animasyon tonunu kullanır. Standart gözlerde mor, mavi, yeşil ve altın eşlenir.
- Gölge için 11 saç rengi, ayrı saç katmanı kullanan Undercut, Yana taranmış, Dalgalı ve Arkaya taranmış modellerde uygulanır. Gövdeye birleşik saç modelleri ve göz renkleri ürünün mevcut sahne paletini kullanır.
- Sandık renkleri ve mitik setler, ilgili ürünlerin kendi paletlerinden gelir. Eşlemesi bulunmayan renk seçiminde ürünün sahne görünümü kullanılır. Ürün eşlemesi bulunmadığında ortak adaptör desteklenen katmanlarla devam eder.

## Aşama 5 regresyon kaydı

Sınanan oyun sürümü `cd0dea1`. Yerel Chromium ve gerçek Socket.IO bağlantılarıyla Arena, Prime Time, Neon Live, Adalet Sarayı ve Kraliyet Galerisi masaüstü ve mobil emülasyonda açıldı. Klavye, mobil çoklu dokunma, üye olmayan hesabın katılımının reddedilmesi ve otomatik yeniden bağlantı doğrulandı. İki gardıropta filtreler, takı giyme ve çıkarma, mitik set isteği, kayıtlı kombin penceresi ve 2.5D prova test hesabı yanıtlarıyla sınandı.

| Yerel koşu | FPS | p95 kare süresi | İlk karakter çizimi | RTT |
| --- | ---: | ---: | ---: | ---: |
| Beş harita, iki Chromium oturumu | 58,2–60,0 | 16,7–16,8 ms | 3,16–4,38 sn | 9,0–78,7 ms |
| Arena, sekiz Chromium oturumu | 22,6 | 83,3 ms | 4,29 sn | 31,5 ms |
| Arena, iki Chromium ve altı Socket.IO istemcisi | 33,1 | 66,7 ms | 3,88 sn | 8,3 ms |

Her satır aynı geliştirme makinesindeki kısa bir örneği özetler. Sekiz Chromium koşusunda yeniden bağlantı yaklaşık 1,90 saniye sürdü. Örneklenen masaüstü sayfasının JavaScript heap değeri iki katılımcılı koşulda 122–123 MiB, sekiz Chromium koşulunda yaklaşık 86 MiB idi. Bu değer yalnızca örneklenen JavaScript heap ölçümünü kapsar. Fiziksel telefon ve kullanıcıların ayrı cihazlardan katıldığı sekiz oyunculu üretim odası ölçümü bekliyor.

Depodaki 234 Node testinin 233'ü geçti. Gizli Görev rövanş testi daha eski `891f23b` kopyasında da aynı noktada başarısız oldu. Oyun ve test dosyalarının içeriği iki sürümde eşleşiyor.

Render dağıtım kaydı `live` ve üretim hareket özelliği uç noktası `enabled: true` döndürdü. Oturumsuz sahne isteği giriş sayfasına yönlendirildi. Üretim hesabıyla oynanış ve gardırop kayıt doğrulaması açık.
