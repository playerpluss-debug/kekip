# KEKIP Arena 1.0 — Kapalı beta yayın kontrolü

Kapsam sabit: Refleks, Renk Farkı, Hedef Boyu, Tam Zamanında, Şans Butonları, Cam Geçit, Denge Savaşı, Buz Pistinde İtişme. Dokuzuncu oyun eklenmeyecek.

## Yayın öncesi
- [x] 16 tur / sekiz motorun ikişer çalışması, KA ödülleri ve final.
- [x] Lobi, iki ayrı Socket.IO odası, yetkisiz erişim engeli, yeniden bağlanma.
- [x] Mülk, ev, villa, malikâne, kira, takas, final değerleme.
- [x] Son tamamlanan ortak sunucu kontrolü: 22/22, [49300509333](https://github.com/playerpluss-debug/kekip/actions/runs/49300509333).
- [ ] Güncel gerçek Chromium lobi → harita → mobil ekonomi → takas → ilk mini oyun testi: [49301686602](https://github.com/playerpluss-debug/kekip/actions/runs/49301686602). Yayın öncesi son başarılı sürüm ve varsa hatalar kontrol edilmeli.
- [ ] GitHub main dalındaki diğer geliştirmelerle uyum ve Render'ın yayınlanacak commit'i kontrol edilmeli.
- [ ] Kullanıcı manuel Render deploy yapar; otomatik deploy ayarına dokunulmaz.

## İlk arkadaş grubu testi (2–4 kişi önerilir)
Giriş: https://kekipgames.onrender.com/party-lab/arena-world-lobby.html
Bu adres yeni kod yayınlandıktan sonra kullanılabilir. Geçerli KEKIP hesabı ve tamamlanmış avatar kurulumu gerekir. Arena varsayılan olarak açıktır; KEKIP_ARENA_WORLD_ENABLED=false ile kapatılabilir.

1. Farklı hesaplar ve tercihen bir mobil, bir masaüstü cihaz: oda oluştur, daveti paylaş, Gece/Gölge seç, hazır ol ve başlat.
2. Her oyuncu sırayla zar atsın; başkasının turunda zar atılamasın. Harita, kamera, durak ve isimler doğru görünsün.
3. Mülk satın al, kira öde, mümkünse bir takas yap. Bölge tamamlanırsa yapı geliştir.
4. Sekiz oyunun tamamına gir; kontrol, animasyon, süre, sıralama, ödül ve ana haritaya dönüşü incele.
5. Bir oyuncu bağlantısını kısa süre kesip tekrar bağlansın. Koltuğu korunmalı. Çevrimdışı tur toleransı 45 saniye; ardından sunucu zar ve mülk aşamasını kendi tamamlar.
6. Maç sonu sıralamasını ve KA/mülk/yapı toplamlarını kontrol et.

İlk deneme için 12 tur tercih edilebilir: ilk sekiz turda tüm oyunlar görülür. 16 turda her oyun iki kez çalışır.

## Hata kaydı
- Oda kodu (yalnızca test grubuyla paylaş), tur, oyun adı, cihaz/tarayıcı.
- Yapılan işlem, beklenen sonuç, gerçekleşen sonuç.
- Ekran görüntüsü veya kısa kayıt; oturum anahtarı veya parola paylaşılmamalı.
- Öncelik: P0 maç açılmıyor/kilitleniyor; P1 yanlış sonuç/ödül/bağlantı; P2 arayüz, animasyon ve denge.

## Bilinen beta sınırları
- Maçlar process-local bellekte; Render yeniden başlatılırsa veya servis uykuya geçip işlem kapanırsa maç silinebilir.
- KA maç ekonomisine özeldir; hesap KC bakiyesi değişmez.
- Oda kapasitesi 2–8. İlk insanlı maç ve gerçek cihaz FPS ölçümü henüz yapılmadı.
- Yeni özellikler yerine beta engelleri düzeltilir. Şehir oyun merkezi entegrasyonu ayrı bir iş olarak kalır.
