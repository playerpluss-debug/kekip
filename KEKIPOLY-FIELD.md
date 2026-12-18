# KEKIPOLY saha oyunları
Taban a33edceb9599fabacba3aae412babc5f7fc061aa. Dal kekipoly-fishing-monster-v1.
Ortak sabit adımlı simülasyon, mevcut arena-world-sync kayıt sistemi ve lazyHall yaşam döngüsü. Canlıya çıkmadan önce ağ, görsel ve ekonomi kontrollerini doğrula.

## Dalın kapsamı
- 105 sn Balıkçı Kapışması. WASD, Boşluk ile atış ve sarma, Q ile yem veya iptal, E ile itme. Puan yalnızca kovada kaydedilir.
- Dev Canavar. Her oyuncuya aynı süre, toplam 110–116 sn. Dev sırasıyla Boşluk, Q, E, R, F kullanır. Kaçanlar Boşluk, Q, E kullanır. Kopan devin rolünü geçici olarak sunucu yönetir.
- arena-world-preview.html?practice=fishing ve ?practice=monster aynı motoru yerel botla çalıştırır. Ödül yolu completeField üzerinden nextRound ve race.settle kullanır.
- Sahne ve ses kayıtları public/party-lab/kekipoly-field-assets.json içinde.
- Yerel doğrulama için node --test test/kekipoly*.test.cjs test/arena-world-eight-game-loop.test.cjs test/crown-race.test.cjs kullanıldı. Gerçek taşıma için test/crown-network.test.cjs, görsel denetim için scripts/kekipoly-halls.cjs ve scripts/arena-world-live-browser.cjs gerekli.
- Render bağlantısında kekipcity-temp bulunmadı. Yanlış servisi açmayın. Gerçek ağ, tarayıcı ve oynanış dengesi onaylanmadan yayımlamayın.
