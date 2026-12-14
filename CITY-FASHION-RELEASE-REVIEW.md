# KEKIP City — 3D moda mağazası yayın kontrolü

14 Aralık 2026 — Koleksiyon görselleri onaylı, dengeli fiyatları belirlenmiş yayın adayı. Satışlar kapalı. Bu belge hiçbir fiyatı veya satış bayrağını değiştirmez.

## Teknik doğrulama
- 38 ürün: Gece 21, Gölge 17. 7 saç, 31 koleksiyon parçası.
- Mağaza: 38 statik ürün görseli, seçilebilir 3D önizleme, mobil yerleşim, boş kategori gizleme, eski karakter karesini temizleme.
- Hesap gardırobu: sahiplik, renk, kayıt, evden şehre yeniden yükleme; şapka/saç/toka uyumu.
- Satın alma: sunucu fiyatı, bakiye, işlem kilidi, idempotent sahiplik ve geri alma; simüle edilmiş işlemler.
- Çok oyunculu: sunucu doğrulamalı 3D kombin ve revision, gerçek soket ve uzak aktör testleri. Mevcut iki uzak 3D aktör sınırı korunur.
- Son mağaza tarayıcı kontrolü: [run 138](https://github.com/playerpluss-debug/kekip/actions/runs/49255243618) başarılı. Önceki uzak kombin kontrolü: [run 134](https://github.com/playerpluss-debug/kekip/actions/runs/49252435126) başarılı. Bunlar canlı Render / gerçek hesap alışverişi doğrulaması değildir.

- [Fiyatlandırma kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49262581463) başarılı. [Son saç ve mağaza kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49264406175) başarılı: 9 sunucu testi, 0 hata, tarayıcı mağaza regresyonu başarılı. Gerçek hesap veya gerçek KC işlemi yapılmadı.

## Görsel karar
- Kullanıcı dört koleksiyonu açıkça görsel olarak onayladı (31 ürün). Önceden onaylı Gölge Kısa Kıvırcık ve Doğal Katmanlı ile toplam 33 görsel onaylı ürün.
- Kalan 5 saçın görsel onayı bekliyor; test başarısı görsel onay değildir.
- Hilal Toka, Turkuaz Toka ve Muhafız Rozeti yeniden modellendi; üç yeni katalog görseli aktarıldı. [Toka kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49256888830) başarılı.
- [Son koleksiyon kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49258579748) başarılı: 31 koleksiyon ürünü, 44 gerçek görüntü, üç alternatif toka kombini, sıfır tarayıcı/shader hatası. Onaylı saç geometrileri değişmedi.
- Ay Işığı ve Sokak Efsanesi görsel olarak daha bütünlüklü; Neon Diva'da neon detaylarının belirginliği ve Gece Muhafızı zırhının hacmi kullanıcı değerlendirmesine açık.
- Önceki ev modülü kaynaklı genel QA hatası giderildi; [fiyatlandırma sonrası genel QA](https://github.com/playerpluss-debug/kekip/actions/runs/49262581390) başarılı.
- Ürün görselleri: public/party-lab/city-art/fashion-thumbnails/.
- Üç toka dışında koleksiyon geometrileri korunmuştur. 31 koleksiyon ürününe görsel onay işlendi; satış bayrakları false.

## Belirlenen fiyatlar (satış açılışı onaylanmadı)
Kullanıcı fiyatların dengeli belirlenmesini istedi. Kaynak: city-fashion-price-proposal.json ve katalog FASHION_PRICES. Ay Işığı 1.490 KC, Neon Diva 1.200 KC, Gece Muhafızı 1.420 KC, Sokak Efsanesi 1.000 KC (tüm ürünler ayrı ayrı alındığında, alternatif parçalar dahil). Saçlar 120–180 KC. Giriş ödülü 10 KC ve maç günlük kazanım sınırı 100 KC dikkate alındı. Temel kıyafet renkleri ve saç boyaları ayrı ücretli ürün yapılmayacak.

## Yayın sırası
1. Kullanıcı manuel Render deploy ile önizleme adayını inceler; satışlar kapalı kalır.
2. Kalan beş saçın görsel onayı ayrı alınır. Dört koleksiyonun onayı ve 38 fiyat kaydedildi.
3. Satış bayrakları ancak ayrı satış onayıyla değiştirilebilir. Gece saçının eski ek sunucu kilidi, gerçek gardırop stil desteğiyle değiştirildi; yedi saçın simüle edilmiş satın alma, kayıt, tekrar okuma ve çift ödeme engeli testleri geçti.
4. Satış açmadan önce canlı hesapla alım, gardırop ve çok oyunculu görünüm kontrollü olarak doğrulanır; gerçek KC işlemi açık kullanıcı onayı gerektirir.
5. Kullanıcının ayrı satış açılışı kararı ve manuel deploy.

Mevcut durum: 38 ürünün fiyatı yapılandırıldı, 33 görsel onaylı; tüm satış bayrakları false. KEKIP_CITY_FASHION_SALES_ENABLED değiştirilmedi. Bu belge onay veya deploy talimatı değildir.
