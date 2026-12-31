## Kopuk Halat • Teknik inceleme

Temel sürüm 0558a1d. Yalnızca ilk bölüm. Main birleştirmesi ve deploy yapılmadı.

### Oynanış

- İskelede iki oyuncu 72 adım içinde karşılıklı selam verince ortak kıvılcım ve rozet açılır. Hareket kesilmez.
- Dengeli vinç kaldırışı piston taşmasına karşı tek kullanımlık koruma sağlar. Ateş fazla basıncı boşaltabilir. Fren, mandal ve inişte ileri komutu kamera dönüşünden bağımsızdır.
- Alıcı karosunda beş adımlık erken basış toleransı var. Karodan çıkınca iptal olur. Galeride kırılan parçalar, dalga köpüğü ve kanca kaçış şamandıraları eklendi.
- İki kaçırılan çekişten sonra ortak süre 54 adımdan 72’ye çıkar. İki oyuncu da gereklidir. Eşe bakış, yüz tepkileri, tekne dönüşünde ağırlık aktarımı ve rozetler genişletildi.
- Mevcut horizon.jpg ile dört metinli, atlanabilir 24 saniyelik sonsöz eklendi. Hareket azaltma veya altyazı gizleme açıksa sonuç ekranı doğrudan açılır.

### Ses ve kaynaklar

OpenAI Sound ile proje için üretilmiş bağımsız 18 enstrümantal parça, 850 saniye, 11.916.476 bayt. score/6.mp3 ile 23.mp3 arasında, soundings.mjs içindeki titles sırasıyla süreler 60, 60, 15, 90, 60, 60, 60, 45, 10, 90, 45, 60, 15, 90, 30, 20, 30 ve 10 saniye. Zafer tek çalım. Diğerleri sahne boyunca döngüde. Geçiş 1,2 saniye. Önbellek iki müzik kaydıyla sınırlı.

deck/0.mp3 ile 11.mp3 arasında OpenAI Sound ile üretilen 24 saniyelik kayıttan 12 adet 1,98 saniyelik efekt kesiti, 343.248 bayt. Olay eşlemesi deckEvents içinde. MP3 112 kb/sn. CC0 beyan edilmedi. Önceki harici kaynakların lisansları yeniden teyit edilmedi. 30 dosya FFmpeg ile çözüldü ve Git nesne kimlikleri karşılaştırıldı.

### Doğrulama

- node --test test/element*.test.cjs kapsamında 290 mevcut ve ayrıca 8 yeni test başarılı. 14 yerel Socket.IO testi dahil. Piston, galeri ve Usta aşamalarında yeniden bağlantı denendi. Belgede geçen 354 eski testin 64’ü doğrulanamadı.
- node test/element-scene-audit.mjs ile iki element dağılımı ve iki kalite düzeyinde 6194 sahne örneği. Ana dalın 2064. adımında 1280 kapasiteli grupta 1284 nesne vardı. Kapasite 1600 oldu. Denetimde taşma veya geçersiz kamera matrisi görülmedi. Test işlemcide çalışır, piksel üretmez.

### Yayın öncesi açık işler

Canlı temp menüsü açıldı. Aynı klavye denemesinde WebGL 2 uyarısı alındı. Canlı commit doğrulanamadı. Yerel Chromium çalıştırıcısının hedefi eksikti. Fiziksel klavye, iki gerçek cihaz, mobil, FPS, bellek, yükleme, uzun oturum, ses miksajı ve döngüler doğrulanmadı. Görüntü galerisi ve sesli video eksik. Tam çevre ve materyal yenilemesi, yeni tekne fiziği, kapsamlı boss tasarımı ve 3B sinematik tamamlanmadı. Yayın önerilmiyor.

## Önceki sürüm arşivi

# Kopuk Halat · Seyir defteri

## İçerik

Yalnızca ilk bölüm. Aynı klavyede iki kamera, çevrim içi oda, karakterler ve mağaza iskeletleri korunur. Çiftin bölüm sonunda yaptığı çekişler sekiz simülasyon adımı içinde eşleşirse ritim rozeti verilir. Frenin çalışma aralığı 32–76, altın bant 41–67. Bu bantta doğru yönde 65 ilerleme adımı bir buhar rezervi kazandırır. Aşırı ısınma sayacı sıfırlar. Rozetler sonuç ekranına aittir, hesaba ürün yazılmaz.

## Kaynaklar

- score/0.mp3 … 5.mp3, OpenAI Sound ile bu bölüm için üretilen 120 saniyelik enstrümantal kayıt. 20 saniyelik altı kesit, giriş ve çıkış yumuşatması, MP3 80 kb/s. Durum ve kesit eşlemesi soundings.mjs içinde. Aynı kayıtlar farklı hızlarda çalar.
- foley/0.mp3 … 11.mp3, OpenAI Sound ile bu bölüm için üretilen 24 saniyelik efekt dizisi. Yaklaşık iki saniyelik yumuşatılmış kesitler. Üretim çıktıları için ayrıca bir CC0 lisansı beyan edilmiyor.
- soundings.mjs içindeki bank ve effects, mevcut KEKIPOLY kayıtlarının dosya, kaynak, sanatçı, lisans ve olay eşlemesini içerir. CC0 kayıtlar proje manifestine göre seçildi. Zorunlu atıf yok. Orijinal dosyalar korunur, ses seviyesi ve hız oynatma anında uygulanır. Kaynak siteler tek tek tekrar doğrulanmadı.
- horizon.jpg, yerel WebGL oyun çekimi. Yeni sahne nesneleri çalışma anında oluşturulur. Yeni harici model veya doku yok. Önceki karakter ve doku hakları ayrıca denetlenmedi.

## Doğrulama

Proje kökünden node --test test/element*.test.cjs ile senaryo ve ağ testleri çalışır. test/element-audio-browser.mjs tarayıcı regresyon testi için geçici bir yerel sunucuda test/ ve public/ dizinleri ile /party-lab/ yolunu public/party-lab/ altına eşleyin. Boş test sayfasında mix bölümü, score, contrast ve still girişleri, bir label içinde select bulunmalı. Kullanıcı etkileşiminden sonra verifyAudio() çalıştırın. Testi üretimde sunmayın.

Yayın öncesi gerçek hesaplarla iki cihaz, mobil, fiziksel GPU, ses dengesi, döngü geçişleri ve lisans denetimi gerekli. Render dağıtımı yapılmadı.
