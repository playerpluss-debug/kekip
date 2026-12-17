# KEKIPOLY · Ay Atölyesi · 17 Aralık 2026

Başlangıç sürümü `fed50f9e` (Gece Karnavalı). Hedef dal `main`. Yayını kullanıcı Render üzerinden manuel başlatacak. Veri tabanı değişikliği, yeni bağımlılık, harici model ya da ücretli servis yok. City ev tapusu testleri ve City ses sistemi kapsam dışında.

## Oyun akışı

- Sunucu durak, tur, ekonomi, ödül ve isabet kararlarını vermeye devam eder. Yaylı Çizme bir ana ve en fazla bir ikincil hedefi etkiler. Var olan 16 ve 8 hasar korunur. İlk temas 744 ms, ikincisi yaklaşık 919 ms. İstemcideki savrulma, takla ve toparlanma kök konumuna yazılmaz.
- Cam Geçit, dokunarak seçilen bir sonraki panelde birbirinden ayrı iniş noktaları ayırır. Seçimde gizli rota kullanılmaz. Yanlış cam hâlâ kırılır. Kenardan ayrılma toleransı 125 ms, girdi tamponu 200 ms. Denge'de merkez dışı inişler eğime katkıda bulunur. Buz'da sert temas zamanı ve yaklaşma hızı tepkiyi belirler. Hedef Boyu doğru seçimleri yalnız sonuçta paylaşır.
- `public/party-lab/crown-workshop.mjs` 18 eşyanın renkli geometrilerini gerektiğinde oluşturur, bilek veya ayak bileğinden başlatır. Mağaza görsellerini aynı WebGL bağlamında birer kez çizer. Yeni öğe olursa katalog, kart görseli, hareket, ses ve model eşlemesini birlikte güncelle.
- `crown-stunts.mjs` Gece ve Gölge rigleri için özgün anahtar kareler içerir. `arena-world-actor.mjs` katmanları bir sonraki kareden önce geri alır. Mevcut yürüyüş ve koşu klipleri korunur. `crown-marvels.mjs` altı yapı alanını ve mevcut tehlike duraklarındaki düzenekleri yönetir. `crown-constellation.mjs` kabloları oyuncunun izlediği eğri üzerinden geçirir.
- Önceki GitHub Actions işi 153905422339, Refleks kol hareketini geçmiş ve Renk Farkı girişinde durmuştu. İki ekran görüntüsü sırasında donan test saati ile tarayıcıdaki dört saniyelik geri sayım ayrışabiliyordu. Test artık her girişten önce aynı sunucu anını yayımlayıp geçerli soruyu bekliyor. 45 saniyelik sınır ve yeşil alanın 180 pikseli aşması koşulu korunuyor.

## Yerel doğrulama

`node --test test/crown-*.test.* test/arena-world-*.test.*` ile 224 test geçti. 2, 4, 6 ve 8 istemcili Socket.IO senaryoları ve aynı cama atlayan sekiz oyuncu dahil. Mobil Refleks sinyali 275 piksel ölçüldü. Chromium ile masaüstü, telefon oranı, altı bölge, tüccar, gerçek rigler, salonlar ve final incelendi. `scripts/kekipoly-halls.cjs` iki modelin ayak hizasını ve pozdan çıkışı, ayrıca gerçek sonuç panelini ve temsili ekran sınırlarını sınar. `scripts/arena-world-live-browser.cjs` 18 mağaza modelini üç ekran boyutunda denetler.

Fiziksel telefon, gerçek internet gecikmesi, tüm kayıtlı kıyafetler, kulaklıkla ses dengesi ve uzun süreli insanlı oyun dengesi ayrıca değerlendirilmeli. Tarayıcıda yazılımsal WebGL kullanıldı. Bu kontroller manuel yayını veya GitHub Actions sonucunu doğrulamaz.
