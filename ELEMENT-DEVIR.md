# KEKIP • Element Tapınağı V2

Oyun Merkezi kartı /element/index.html yolunu açar. Altı dünyada ikişer macera vardır. İkinci maceralar muhafız karşılaşmasıyla biter. Render yayını kullanıcıya aittir.

## Birlikte oynama

Yerel modda birinci oyuncu A ve D ile yürür, W ile zıplar, Q ile ateş eder, E ile mekanizmayı tutar. İkinci oyuncu sol ve sağ oklarla yürür, yukarı okla zıplar, aşağı okla atış yapar ve Enter ile tutar. Ayrı yollara çıkınca yerel kamera bölünür.

Çevrimiçi modda iki ayrı hesap gerekir. Oda sahibinin ilerlemesi bölüm seçimini belirler. Davetli bağlantıyı açıp Katıl'ı seçer. İki oyuncu da hazır olup yükleme tamamlandığında oyun başlar. Her cihaz kendi oyuncusunu takip eder.

## Simülasyon ve kayıtlar

- public/element/engine.js saniyede 60 adım ilerler. Rota veya mekanik değiştiğinde ipuçlarını, sahneyi ve test sürücüsünü birlikte kontrol et.
- element-live.js /element ad alanında girdileri işler ve sonucu sunucuda hesaplar. Aynı hesapla yeniden bağlanılabilir. Etkin odalar bellektedir. Hareketsiz odalar 15 dakika sonra temizlenir. Sunucu yeniden başladığında tamamlanan çevrimiçi bölümlerin veritabanı kayıtları korunur.
- kekip_temple tablosunda 0–29 eski sürüme, 100–111 yeni sürüme aittir. Eski ilerleme dünya başına iki bölüme eşlenir. Açılan yollar korunurken süre, yıldız ve sırlar yeni rotalarda tekrar kazanılır. Yerel kayıt ilk geçişte temple-v1 verisini okur ve temple-v2 anahtarına yazar.
- public/element/scene.mjs mevcut Gece ve Gölge modellerini kullanır. Hareketler mevcut animasyonlara eklenen prosedürel pozlarla desteklenir. public/element/tides.mjs akışkan yüzeylerini ve parçacıkları çizer. Ses kaynakları ve lisansları public/element/credits.md içinde listelenir.

## Kontroller

`node --test test/element.test.cjs test/game-center-games.test.mjs` komutuyla 26 test geçti. Girdi sürücüsü 12 rotayı tamamladı. Yalnızca sağa yürüyüp güçleri basılı tutmak hiçbir rotayı tamamlamadı. İki istemcili bağlantı testinde hesap ve kayıt hizmetleri taklit edildi.

Chromium'da klavye ve dokunmatik emülasyonuyla oda, hazır olma ve atış akışları kontrol edildi. Gerçek telefonlarda performans, üretim ağı gecikmesi ve iki insan oyuncuyla zorluk dengesi ayrıca değerlendirilmelidir.
