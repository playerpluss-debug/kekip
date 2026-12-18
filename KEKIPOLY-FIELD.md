# KEKIPOLY saha oyunları
Taban a33edceb9599fabacba3aae412babc5f7fc061aa. Dal kekipoly-fishing-monster-v1.
Ortak sabit adımlı simülasyon, mevcut arena-world-sync kayıt sistemi ve lazyHall yaşam döngüsü. Canlıya çıkmadan önce ağ, görsel ve ekonomi kontrollerini doğrula.

## Dalın kapsamı
- 90 sn Balıkçı Kapışması. WASD ile hareket et, fareyle nişan al ve sol tıkla at. Mobilde joystick, dokunarak nişan ve OLTA AT. Otomatik çekiş, rakipler, bomba ve son 10 saniyede dev balık.
- Dev Canavar. Her oyuncuya aynı süre, toplam 110–116 sn. Dev sırasıyla Boşluk, Q, E, R, F kullanır. Kaçanlar Boşluk, Q, E kullanır. Kopan devin rolünü geçici olarak sunucu yönetir.
- arena-world-preview.html?practice=fishing ve ?practice=monster aynı motoru yerel botla çalıştırır. Ödül yolu completeField üzerinden nextRound ve race.settle kullanır.
- Sahne ve ses kayıtları public/party-lab/kekipoly-field-assets.json içinde.
- Yerel doğrulama için node --test test/kekipoly*.test.cjs test/arena-world-eight-game-loop.test.cjs test/crown-race.test.cjs kullanıldı. Gerçek taşıma için test/crown-network.test.cjs, görsel denetim için scripts/kekipoly-halls.cjs ve scripts/arena-world-live-browser.cjs gerekli.
- Render bağlantısında kekipcity-temp bulunmadı. Yanlış servisi açmayın. Gerçek ağ, tarayıcı ve oynanış dengesi onaylanmadan yayımlamayın.

## PR 95 kontrol notu
308baaed çalıştırmasında 7 salonun masaüstü ve mobil WebGL testi, final podyumu ve iki tarayıcılı canlı lobi geçti. 2/3/4/6/8 istemcili localhost Socket.IO testleri geçti. 1076 testten 1074 geçti, biri atlandı, test/city-house-deeds.test.js başarısız. a33edceb tabanındaki world, deeds ve personal-home dosyalarıyla aynı tabela hatası tekrarlandı. Ayrı Mini updates QA çalıştırmasında cityHubDialog zaman aşımı görüldü.
İlk görüntülerden sonra iskele önündeki kayalar uzaklaştırıldı, su parlaması azaltıldı, takip kamerası genişletildi. Botun ilk kristalde durması düzeltildi. Yerel pratik, klavye, dokunma ve ses istekleri tarayıcı testine eklendi. En son sonuçlar için PR kontrollerini kullanın.
