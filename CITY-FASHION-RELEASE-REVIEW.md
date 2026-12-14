# KEKIP City — 3D moda mağazası yayın kontrolü

14 Aralık 2026 — Onay bekleyen yayın adayı. Bu belge hiçbir fiyatı veya satış bayrağını değiştirmez.

## Teknik doğrulama
- 38 ürün: Gece 21, Gölge 17. 7 saç, 31 koleksiyon parçası.
- Mağaza: 38 statik ürün görseli, seçilebilir 3D önizleme, mobil yerleşim, boş kategori gizleme, eski karakter karesini temizleme.
- Hesap gardırobu: sahiplik, renk, kayıt, evden şehre yeniden yükleme; şapka/saç/toka uyumu.
- Satın alma: sunucu fiyatı, bakiye, işlem kilidi, idempotent sahiplik ve geri alma; simüle edilmiş işlemler.
- Çok oyunculu: sunucu doğrulamalı 3D kombin ve revision, gerçek soket ve uzak aktör testleri. Mevcut iki uzak 3D aktör sınırı korunur.
- Son mağaza tarayıcı kontrolü: [run 138](https://github.com/playerpluss-debug/kekip/actions/runs/49255243618) başarılı. Önceki uzak kombin kontrolü: [run 134](https://github.com/playerpluss-debug/kekip/actions/runs/49252435126) başarılı. Bunlar canlı Render / gerçek hesap alışverişi doğrulaması değildir.

## Görsel karar
- Katalogda visualApproved=true: Gölge Kısa Kıvırcık ve Doğal Katmanlı (2 ürün).
- Diğer 36 üründe görsel onay bayrağı açık değildir. Test başarısı görsel onay değildir.
- Hilal Toka, Turkuaz Toka ve Muhafız Rozeti yeniden modellendi; üç yeni katalog görseli aktarıldı. [Toka kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49256888830) başarılı.
- [Son koleksiyon kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49258579748) başarılı: 31 koleksiyon ürünü, 44 gerçek görüntü, üç alternatif toka kombini, sıfır tarayıcı/shader hatası. Onaylı saç geometrileri değişmedi.
- Ay Işığı ve Sokak Efsanesi görsel olarak daha bütünlüklü; Neon Diva'da neon detaylarının belirginliği ve Gece Muhafızı zırhının hacmi kullanıcı değerlendirmesine açık.
- Aynı commit'teki genel oyun QA ev modülü sözdizimi hatası nedeniyle başarısız oldu. Son ev güncellemesinde ilgili sözdizimi hatası görünmüyor; genel QA tekrar doğrulanmadan canlı yayın hazır kabul edilmez.
- Ürün görselleri: public/party-lab/city-art/fashion-thumbnails/.
- Üç toka dışında koleksiyon geometrileri korunmuştur. Görsel onay ve fiyat bayrakları değiştirilmemiştir.

## Fiyat önerisi (onaylanmadı)
Kaynak: city-fashion-price-proposal.json. Ay Işığı 1.480 KC, Neon Diva 1.180 KC, Gece Muhafızı 1.400 KC, Sokak Efsanesi 1.000 KC (ürünler tek tek alındığında). Saçlar 120–180 KC. Temel kıyafet renkleri ve saç boyaları ayrı ücretli ürün yapılmayacak.

## Yayın sırası
1. Kullanıcı manuel Render deploy ile önizleme adayını inceler; satışlar kapalı kalır.
2. Ürün görsel onaylarını ve gerekirse değişiklik listesini kaydeder. Fiyatları ayrıca onaylar.
3. Onaylı ürünlerin fiyat ve satış bayrakları ayrı değişiklikte işlenir. Gece saçının eski ek sunucu kilidi, onaylı kalıcı gardırop desteğiyle uyumlu biçimde ayrıca gözden geçirilir.
4. Satış açmadan önce canlı hesapla alım, gardırop ve çok oyunculu görünüm kontrollü olarak doğrulanır; gerçek KC işlemi açık kullanıcı onayı gerektirir.
5. Kullanıcının ayrı satış açılışı kararı ve manuel deploy.

Mevcut durum: üretim fiyatları null, satış bayrakları false. KEKIP_CITY_FASHION_SALES_ENABLED etkinleştirilmemiştir. Bu belge onay veya deploy talimatı değildir.
