# KEKIP Islands · Paket 04 · Ticaret

[İlerleme ve doğrulama](https://github.com/playerpluss-debug/kekip/issues/107) · [Tarım ve meslekler](KEKIP-ISLANDS-PACKAGE-03.md)

## Oyuncu akışı

Şehirde Ada Yolculuk Merkezi'nin yakınındaki mor tenteli pazar (14, 19), adada ise yönetim tabelasının yanındaki satış tezgâhı (18, 22.3) kullanılır. E veya dokunmatik tezgâh düğmesi aynı pencereyi açar. Şehirde satış ve alım emirleri, adada sadece ev sahibinin satışları bulunur. İlanlarım ekranından iptal ve satış fiyatı değişikliği yapılır. Tohum ve Manav sekmeleri şehirde ve kendi adanda açılır. Ekipman ile tarım izinleri devredilmez. Çevrimdışı satış için adada çevrimdışı ziyarete de izin verilmelidir.

Takas sekmesinden aynı bölgede bulunan bir arkadaşın kullanıcı adıyla davet gönderilir. İstekleri kapatmak gelen yeni davetleri engeller. Davet 60 saniyede düşer. İki taraf da kabulden sonra en çok altı satır ve 1.000.000 KC ekleyebilir. Her oyuncu teklifini kaydeder, hazır olur ve taraflar kilitlenen içeriği ayrı ayrı onaylar. Düzenleme iki onayı da siler. Pencereyi kapatmak tekliften vazgeçme anlamına gelmez. İptal düğmesi, üç dakika hareketsizlik, oturumun kaybı veya bölge değişimi iadeyi sağlar.

## Sunucu ve veri

- city-islands.js kimliği bağlı soketten, sahneyi ve konumu şehir simülasyonundan alır. city-commerce.js mevcut PostgreSQL havuzuyla çalışır. Şema ilk bağlantıda tamamlanır. Sunucu hesabı tablo, indeks ve sütun oluşturabilmelidir.
- city_orders ilan miktarı ve fiyatı ile emanetin kaynağıdır. Satışta çantadaki kayıtlar kilitlenip azaltılır. Alımda KC mevcut kekip_coin_ledger defterinden düşülür. İşlemde karşı tarafa doğrudan ödeme yapılır. Kısmi teslimatta sadece kalan miktar iade edilebilir. Eşleştirme elle yapılır. Güncel fiyat beklenen fiyattan farklıysa işlem reddedilir. Hesap başına toplam 40 ilan, ilan başına 1–999 adet ve birim başına 1–100.000 KC, 7 gün süre, komisyon yok.
- city_barters iki teklifin emanetini, bağlı oturumları, revizyonu ve son tarihi saklar. Karşılıklı onayla teslimatlar tek işlemde tamamlanır. city_trade_settings istek tercihini ve geçmişin son açılma zamanını saklar. city_deals tekil UUID ile başarılı geçişi kaydeder. Yinelenen yazımların çakışması tüm işlemi geri alır. Takas ödemeleri defterde trade- öneki ve takas kimliğiyle bulunur. Hatalı denemeler ekonomik hareket oluşturmaz.
- İlan veya takas satırı FOR UPDATE ile, tarafların hesapları sabit kimlik sırasıyla kilitlenir. Envanterden çıkışta miktar ve kalite eşleştirilir. Oyuncu adına ücret, fiyat istatistiği veya bakiye istemciden alınmaz. Kişisel geçmiş ve teklifler katılımcılara özeldir.
- Süresi dolmuş ilanlar listeden hemen çıkar. Ortak denetim 5 saniyelik mevcut şehir döngüsünde en fazla 30 iade işler. Yeniden başlatmada ilk kamu oturumu ve ilk pazar sorgusu denetimi etkinleştirir. Aktif takasın bağlı olduğu soketler tek City sunucusunda izlenir. Birden çok Render örneğine geçişten önce oturum sahipliği ortaklaştırılmalıdır.
- Balık, özgün envanter kimliğiyle tek tek satılır. Balık defterinde angler ilk yakalayanı, account_id güncel sahibi tutar. Eski kayıtlarda angler boşsa ilk sahip account_id kabul edilir. Uzunluk, ağırlık ve yakalama tarihi korunur. Balıklar için tür bazlı kör alım emri yok. Malzeme ve tarım yığınları iade veya teslimde yeni lot kimliği alır. Ürün anahtarı, miktar ve kalite korunur.
- Pazar 20 ilan gösterir. Bir sonraki sayfa için tek ek satır okunur. Fiyat geçmişi son 30 günde her alıcı-satıcı çiftinin son gerçek işleminden oluşur. En yeni 51 çift kullanılır. Üç ayrı çift yoksa medyan gösterilmez. Bu yaklaşım çoklu hesap manipülasyonunu tamamen önleyemez.

## Denge

Yeni KC kaynağı sadece manavdır. Oyuncu başına kayan 24 saatte 250 KC sınırı vardır. Tohum satışı KC harcatır. Bakkal malzemeleri yalnızca oyuncular arasında el değiştirir. Balıkçı, kasap, kafeterya, kira ve ekipman tarifeleri korunur. Ücretsiz 38 tohum ve mevcut kurtarma tohumu sistemi aynı kalır.

Tohum fiyatı 2 + yukarı yuvarlanmış (dakikanın karekökü × hasat sınırı). Manav birim fiyatı en az 1 KC olmak üzere dakikanın karekökünün hasat miktarına bölünüp yuvarlanmasıyla hesaplanır. Kalite çarpanları 1, 2, 3, 4. Normal marul iki dakikada 1 KC, normal domates ilk 45 dakikada 6 KC, üç hasatta 18 KC, normal balkabağı 210 dakikada 14 KC değerinde. 416 marulun tek hasadı bile günlük manav sınırını aşar. Fazla üretim için oyuncu siparişleri önemlidir. Tohumlar manava satılamaz. Çiftlik büyümesi, uzmanlık, su ve hasat miktarı bu pakette değişmez. Gerçek oyuncu fiyatları ve KC üretimi yayın sonrası izlenmelidir.

## Görseller ve sonraki paket

Tezgâhlar projede çizilen Canvas ve Three.js geometrilerini kullanır. Mahsul ve tohum ikonları CityFarm içinden gelir. Mevcut ödül sesi ve CDN korunur. Yeni harici asset, lisans veya çalışma zamanı bağımlılığı yok. Yeni meslek ürünleri için products listesine güvenilir tanım ekleyin. Bireysel özellik taşıyan yeni ürünler için yığın aktarımı kullanmadan önce özel teslimat ve iade kodu yazın. Paket 05 kullanıcı kabulünü bekler.

## Kontrol

Geçici QA ortamında @electric-sql/pglite ile aşağıdaki komut çalıştırılır.

```sh
KEKIP_ISLAND_PGLITE=1 node --test --test-concurrency=1 test/city-island*.js test/city-farm*.js test/city-motion*.js tests/city-motion-socket.test.cjs test/*home* test/city-inventory* test/city-production* test/city-commerce.test.js test/city-fishing-regression.test.js test/city-market-weekend.test.js test/city-spatial-regression.test.js
```

Yerel Chromium kontrolünde iki Socket.IO istemcisi, gerçek ada servisi, Gece ve Gölge oturumları ve ayrı masaüstü ile dokunmatik ekran boyutları kullanıldı. QA sayfası konumları ve hasat saatini ayarladı. Ticaret ekranlarında ada satışı, şehir satışı, alım emri, karşılıklı eşya ve KC takası ile geçmiş denendi. Tam şehir sahnesinin katmanları, fiziksel telefon, canlı PostgreSQL yükü ve Render yayını bu denemenin kapsamı dışındadır.
