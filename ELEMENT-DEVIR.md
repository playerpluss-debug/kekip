# KEKIP • Element Tapınağı

İlk oynanabilir sürümün geliştirme dalı `element-temple`. Render yayını kullanıcıda. Oyun Merkezi kartı `/element/index.html` yolunu açar. Yerel modda A/D/W/E ile oklar ve Enter kullanılır. Çevrimiçi modda iki oturum açmış hesap gerekir. Oda sahibinin açtığı bölümler seçilebilir. Davet bağlantısını alan oyuncu Katıl'a basar. İki oyuncu da Hazırım'a bastıktan ve modeller yüklendikten sonra süre başlar.

## Kod ve kayıtlar

- `public/element/engine.js` 60 adımlık ortak simülasyonu, 30 rotayı, altı dünyayı, etkileşimleri, gizli yolu ve muhafız kurallarını içerir. Yeni bir mekanik için terrain, tick, hints, sahne ve test sürücüsünü birlikte güncelle.
- `element-live.js` sadece /element ad alanına bağlanır. İstemci hareket ve eylem gönderir. Sonucu sunucu hesaplar. Kopan oyuncu 15 dakika içinde aynı hesapla yeniden katılabilir. Etkin oda bellektedir, sunucu yeniden başlarsa son tamamlanmış bölümün kayıtları kalır.
- İlk çevrimiçi katılımda oluşturulan kekip_temple tablosu kişi ve ikili için en yüksek yıldızı, en kısa süreyi ve bulunan sırların birleşimini tutar. Yerel oyun temple-v1 anahtarını kullanır. Kupalar oyun içinde görünür. Ortak City bakiyesini ve mağazayı değiştirmez.
- `public/element/scene.mjs` mevcut Gece ve Gölge yükleyicisini, gardırop ve hareket modüllerini kullanır. Sahne modelleri prosedüreldir. Web Audio motifleri ve efektler özgündür. Yeni üçüncü taraf oyun varlığı veya paket eklenmedi.

## Doğrulama

`node --test test/element.test.cjs test/game-center-games.test.mjs` komutuyla 39 test geçti. 30 rota sadece tuş girdileriyle bitirildi. Socket.IO sınamasında iki istemci, geç yükleme, üçüncü oyuncunun reddi, yeniden bağlanma ve sonuç yazımı denendi. Hesap ve veritabanı için test karşılıkları kullanıldı. Kayıt sorguları ayrıca PGlite üzerinde sınandı. Chromium üzerinde yerel oyun ve iki ayrı çevrimiçi görünümle ilk sahne açıldı. Mobil görünüm 740 × 360 boyutunda emüle edildi. Altı muhafız sahnesi de görsel olarak incelendi.

## Sonraki kalite çalışması

Gerçek hesaplar, kayıtlı premium kombinler, gerçek mobil GPU ve yüksek gecikme henüz sınanmadı. Odalar ortak platform ve mekanizma ailelerini kullanıyor. Her bölümün özgün mimarisini, ara sahneleri, çevre seslerini ve özel tırmanma, tutunma ve kurtarma animasyonlarını geliştirmek gerekiyor. City için ayrı KA ve kozmetik ödülleri eklenmedi. Testlerde yerel kurulum veya canlı dağıtım gerekmiyor.
