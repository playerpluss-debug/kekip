# KEKIPOLY · 16 Aralık 2026

GitHub main a23e047 üzerinden hazırlandı. Render yayını kullanıcıda. City mağazası, hesaplar ve ses dağıtımı değişmedi.

## Uygulananlar

- arena-world-crown.js, arena-world-turns.js, arena-world-sync.js, crown-routes.cjs ve crown-vitality.cjs sunucu kurallarını taşır. 44 durak, 7 yeni tek yönlü hat, bir zarda birden fazla kavşak, 60 sn karar ve kopunca en fazla 4,5 sn kavşak beklemesi. Süre dolduğunda kalan adımlar ana yoldan gider. Koşullu geçişler yürüyüş sayacına dahil edilmez.
- 100 can, limanda yeniden doğuş, en çok 15 KA ceza, sonraki turun sonuna kadar koruma. Turda iki doğrudan isabet girişimi, oyuncu başına iki tuzak, üç tur ömür. Kart sayısı 16. Saldırı menzili kalıcı yolların iki yönlü adım uzaklığıdır. Ödüller sunucuda hesaplanır.
- public/party-lab altındaki arena-world, crown ve kekipoly modüllerinde geçiş, kamera, 8 salonun dekoru, portreler, savaş, tüccar ve podyum güncellendi. Dosya listesi bu değişikliğin GitHub karşılaştırmasındadır. İstemci giriş sürümü festival1.

## Doğrulama ve devam

- node --test test/crown-*.test.* test/arena-world-*.test.* ile 214/214 geçti. Socket.IO üzerinden 2, 4, 6, 8 istemci ve ayrıca yeni kurallarla 8 istemci 10 tur sınandı.
- scripts/arena-world-live-browser.cjs iki Chromium oturumunda lobi, harita, takip, rota, kopma, hazırlık ve ilk mini oyun girişini geçti. Tüccar 320, 390, 1100 px genişlikte sınandı. Ayrı WebGL sahne denemelerinde sekiz oyun ve iki karakterli sonuç ekranı incelendi. Bunlar fiziksel cihaz veya sekiz kişilik görsel kabul değildir.
- Sırada fiziksel telefonlarda dokunmatik kontrol, gecikmeli ağda çoklu kavşak ve saldırı takibi, farklı kombinlerde sekiz kişilik final, ses ve uzun maç dengesi var. Gerçek oyuncularda özellikle hasar, ödül ve hareket sürelerini değerlendir. Sunucu yeniden başlatılınca aktif maçlar kalıcı depodan geri yüklenmez.
