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
