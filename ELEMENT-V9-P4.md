# Kopuk Halat · P4 | Şamandıra Ustası

P3’ün tekneye binişinden Cam Mağara’ya kadar uzanır. Beşinci bölümdeki Gelgit Bekçisi ayrı kalır. Gece ve Gölge, ilk sahnedeki iki kısa çekişle birbirlerine verdikleri sözü tamamlar.

## Oynanış ve kabul turu

- On iki geçitte 3 ve 7’de isteğe bağlı altın rota, 6 ve 9’da yan rüzgâr var. Altıncı geçitten sonra dümen el değiştirir. Rüzgârın yönünü dikiş, flama ve köpükten okuyun. Üç dalgada ayrı ayrı tutunun.
- Şelalede dümen kancanın gölgesinden çıkar, yelken hız sağlar. İkisinden birini eksik bırakın. Sadece kanca tekrarlanır. İki hatadan sonra süre uzar.
- Tekne girdaba girince görevleri element belirler. Ateş freni yüzde 32–76 aralığında tutarken Su çarkı önce sola sonra sağa çevirir. Aşırı ısınmada tamamlanan ilk yarı korunur.
- İki oyuncu da dalgaya tutunur. Kaçırınca yalnız dalga tekrarlanır. Ardından dümen ışığın yatay konumunu, yelken yüksekliğini ayarlar. Birlikte 54 adım hizalayın. Hiza kaybı dolumu azaltır.
- İki kısa çekiş için F ve L ile iki kez birlikte basıp bırakın. Çevrimiçi her oyuncu kendi F tuşunu kullanır. Dokunmatik düzende Çek düğmesi görünür. Tuşu basılı tutmak ikinci çekişi üretmez. Şelale açılır, fener yanar ve Cam Mağara başlar.

## Karar ve doğrulama

Eski üç hizalama ile kurtarmayı aynı otomatik pilotla karşılaştırdık. Kontrollü testte son geçitten çıkışa kadar 466 ve 721 simülasyon adımı ölçüldü. Kurtarmayı seçtik. İlk iki hizalamanın yerine kaçış ve ters çark geldi. Son hizalama korundu. Süreler insan oyuncunun temposunu ölçmez.

Seçili testleri Bash ile çalıştırın.

```sh
node --test test/element-{animation-v6,dock-v7,footing-v8,gallery-v9,grip-v7,keeper-v9,launch-v7,lifeline-v8,look-v6,motion-v6,sluice-v9,tide-v7,v5-online,voyage-v8,winch-v9,wish-v8}.test.cjs
```

Yerel Socket.IO turunda kanca, fren, dalga ve çekiş sırasında ikinci istemci tekrar bağlandı. Her iki element dağılımında hata ve kurtarma, madalya sayısı, tek seferlik geçiş denetlendi. Chromium’da 960×500 ve düşük efektli 820×390 görünüm varsayılan karakterlerle incelendi. Gerçek iki oyuncuyla tempo, fiziksel telefon ve hesap gardırobu ayrıca denenmeli.
