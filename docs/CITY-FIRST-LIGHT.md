# KEKIP City · İlk giriş
Dal city-first-light. Başlangıç eaf57c5. Render yayını kullanıcıda.
Mevcut yönetici onayı, kekip_football_sessions ve kekip_modular_avatars korunur. Şehir son kaydedilen karakteri okur.
Kapsam city-identity.js, accounts.js, public/welcome.html ve city-welcome modülleri. KEKIPOLY kapsam dışında.

## Yayın

- Mevcut DATABASE_URL ve yönetici ayarlarını koru. Yeni tablolar ilk veritabanı bağlantısında oluşturulur. Mevcut profiller topluca güncellenmez.
- Google Cloud'da web uygulaması için OAuth istemcisi oluştur. Dönüş adresini tam olarak `https://kekipcity.onrender.com/city/google/callback` yap. Yalnızca openid ve email istenir. Test modunda arkadaşlarını test kullanıcısı olarak ekle.
- Render ortamına `CITY_PUBLIC_URL=https://kekipcity.onrender.com`, `GOOGLE_CLIENT_ID` ve `GOOGLE_CLIENT_SECRET` ekle. Adresin sonunda eğik çizgi olmasın.
- Brevo'da göndericiyi doğrula, işlemsel e-postayı etkinleştir. Render'da `BREVO_API_KEY` ve `CITY_MAIL_FROM` kullan. Uygulama veritabanı günü başına en fazla 250 gönderim denemesi yapar. Kod aynı tarayıcıda 10 dakika ve 5 deneme için geçerli. Google'ın yönetmediği posta kutuları ilk bağlantıda bu kodu da gerektirir.
- Eksik sağlayıcıların düğmeleri gizlenir. Gizli değerleri GitHub'a yazma. Manuel yayın sonrası Google dönüşü, gerçek posta teslimi ve şifre sıfırlamayı ayrı bir deneme hesabıyla kontrol et.
- Eski üyeler giriş ekranından Hesabımı bağla seçeneğiyle adresini doğrulayıp mevcut kullanıcı adını ve şifresini girer. Kullanıcı adıyla kayıt hâlâ mümkün. Bağlı adresi bulunmayan hesaplarda kurtarma yönetici üzerinden devam eder.
- Onaylanan yeni oyuncu Gece veya Gölge seçer. İlk seçimde Gece için çift topuz, Gölge için doğal katlı saç ücretsiz eklenir. Önceden tamamlanmış hesaplara uygulanmaz. İlk giriş animasyonu şehir sayfasına geçmeden önce çalışır. Şehir rehberine dokunulmadı.
- Three.js 0.170.0 ve GLTFLoader esbuild ile yerel ESM paketi olarak derlendi. Fontlar Cinzel ve Nunito Sans. Lisanslar public/first-light içinde. Sabit önizlemeler aynı sahneden alındı. Arka plan bu ekran için üretildi. GLB dosyaları mevcut CDN yolunu kullanır.
- Kritik testler için CITY_TEST_DATABASE yalnızca boş, geçici bir PostgreSQL veritabanını göstermeli. `node --test test/city-first-light.test.js test/city-entry-http.test.js test/city-first-entry.test.js` komutu Google ve Brevo yanıtlarını taklit eder.
