# KEKIPOLY · Beş salon / stabilizasyon · 17 Aralık 2026

- Kullanıcı kararı: Refleks, Hedef Boyu ve Tam Zamanında artık aktif değil. Renk Farkı, Şans Butonları, Cam Geçit, Denge Savaşı, Buz Pistinde İtişme korunur. Yeni özgün 3D oyunlar yalnız mevcut deneyim stabil hale geldikten sonra. Ayrıntılı plan: KEKIPOLY-YOL-HARITASI.md.
- Canlı sunucu havuzu beşli karışık torba kullanır; 5/10/15 tur için her oyun eşit görülür, torba sınırında arka arkaya tekrar yoktur. Antrenmanda eski URL seçime döner, doğrudan train çağrısı da reddedilir. Eski motorlar ve izole QA geriye dönük korunur; diğer Arena oyunları değişmez.
- Canlı hazırlık 90 saniye sonunda çevrimiçi oyuncu varsa otomatik 3 saniyelik geri sayımı başlatır. Tamamen çevrimdışı odalar eski yaşam süresi politikasıyla korunur. Başlangıç/WebGL hatası görünür kurtarma seçenekleri taşır.
- 33 hedefli test: 30 geçti, 3 isteğe bağlı Three.js testi atlandı. 2/4/6/8 koltuk 5 ve 8 motorlu iki döngüyü simüle etti; ödüller tek kez dağıtıldı. Gerçek Socket.IO ve Chromium burada bağımlılık eksikliği nedeniyle çalıştırılmadı; güncel GitHub Actions ile tamamlanacak. Render deploy yapılmaz.

# KEKIPOLY · Rota ve temas · 17 Aralık 2026

Başlangıç `2824c250`, çalışma dalı `kekipoly/rota-temas`, ilk kayıt `39f2cea0`. Başlangıçta incelenen 157 uzak dal arasında 6e011c58, 805db1bd, 6a21b3e9, c5a5c55b, 942fbfea ve 2824c250 yalnız main üzerinde, bu sırayla art arda yer alıyordu. Gelgit yamasını yeniden uygulama. Yayın kullanıcıya ait.

## Oyun ve sunum

- arena-world-crown.js, mevcut hasar kararlarının sonucunu arrival.contacts içinde yürüyüş sırasıyla verir. Her kayıtta durak, tür, engelleme, hasar, doğuş ve tuzağa özgü KA kaybı var. Can, kalkan, mağaza ve para hesapları aynı. Tahta geçişleri üzerindeki temaslar varışta kesinleşir. İstemci bunları varış anında asıl duraklarında gösterir. Eski paketlerde toplu değişim kullanılır.
- crown-route-choice.mjs, seçilmiş yürüyüş bölümünü ve teklif edilen yolu birlikte değerlendirir. Bir kalkan ve bir tuzak sınırı, geçit çıkışı, geçilmiş taç, ölüm riski, tamamlanabilir kavşak görevi ve kapı ödülünü gösterir. İlerideki kavşaklarda ana yol varsayılır. Önizleme, rastgele durak kazancını veya gelecek zarları tahmin etmez.
- arena-world-occlusion.mjs izlenen koltuklar için iki yükseklikte ışın kullanır. crown-combat.mjs harita işaretlerinin ölçeğini aktif karaktere göre seçer. crown-workshop.mjs uçuş yayını 14 parçalık ortak iz ile örnekler. crown-headlands.mjs kıyı köpüğünü mevcut malzemede üretir. crown-hall-action.mjs sekiz salonun tepki desenlerini 96 örnek sınırında ayırır. Yeni model, ses veya paket yok.
- Sıralama şeridi çevrimdışı oyuncunun canını korur. Hazırlık durumu için sabit satır payı ayrıldı. scripts/arena-world-live-browser.cjs görselin başlığın üzerinde olmasını zorlayan eski kontrol yerine altı bölgenin kesişimini iki ekran boyutunda denetler.
- Tüccar altı bölgeden beş ürün seçiyor. Stok iki tur sabit, son yuvada üst sınıf olasılığı %35. 18 kartın fiyatı, menzili ve karşı hamleleri, 44 durak, 11 özel geçiş, mini oyun ödülleri ve geri dönüş bonusları korunuyor. Mevcut hazırlık kuralı 90 saniyeden sonra çevrimiçi tek hazır oyuncuyla ilerler. Hiç kimse hazır değilse bekler.

## Doğrulama ve sonraki çalışma

- Bu sürümde 260 test geçti. test/crown-tide.test.mjs sekiz yeni senaryo içeriyor. 2/4/6/8 koltuklu simülasyonlar sekiz gerçek motoru ikişer kez döndürdü. Ağ aktarımı taklit edildi. Değişen JS dosyaları node --check ve git diff --check kontrollerinden geçti.
- Bulut ortamındaki testlerde three modülü, Node çözümleme kancasıyla depodaki public/first-light/three-170.mjs dosyasına yönlendirildi. Üretim import haritası değişmedi. Socket.IO gerektiren test/arena-world-live.test.cjs, test/crown-network.test.cjs ve test/kekipoly-network.test.cjs çalıştırılamadı. Chromium çalıştırıcısının ikili dosyası eksikti. Yerel bağımlılık kurulmadı.
- Sonraki kontrolde önce GitHub Actions sonuçlarına ve kekipoly-browser-verification görüntülerine bak. Başarılı koşuları tekrarlama. WebGL ile gerçek Gece ve Gölge ayak dönüşleri, sekiz kişilik podyum, portreler, mobil yatay hazırlık, savaşta bina saydamlığı ve zayıf ağda yeniden bağlanma öncelikli. Referans görsellerinde eylemin çevresindeki boşluk ve saldırının yönü belirgin. KEKIPOLY için kamera hareketi ve kalabalık sahnelerde hedeflerin okunabilirliği henüz insanlı maçla karşılaştırılmadı. Dengeyi değiştirmeden önce uzun maçlarda taç erişim süresi, eşya dağılımı ve geri dönüş oranını ölç.

# KEKIPOLY · Arena Atölyesi · 17 Aralık 2026

- Sekiz salonun dış arka planı için orijinal düşük maliyetli degrade doku, nötr dolgu/kenar ışığı ve oyuncu yere basma gölgesi. Dört hassas bulmaca salonu hareket eden dekor, yeni ışık uyarısı veya ipucu içermez.
- Refleks, Renk Farkı, Hedef Boyu, Tam Zamanında ve Şans Butonları kamerası ekranın gerçek panel sınırlarını ölçer. Dar ekranda alttan, kısa yatay ekranda yandan kontrol alanı; renk seçenekleri 3x3 sıralı kalır. Dört sabit bulmaca salonu uygun FPS ile daha net piksel oranına çıkabilir. Diğer kalite seçenekleri korunur.
- Cam Geçit: Sol / Orta / Sağ tuşları (1/2/3), cama doğrudan dokunma ve durağan Boşluk ile en yakın sütuna destekli atlama; hareketli Boşluk mevcut manuel atlama. Sonraki sırayı ve zaman tamponunu sunucu doğrular; gizli güvenli yol, çarpışma, 150 sn ve ödüller değişmedi.
- 87 hedefli test geçti (sekiz minigame motoru, kamera sınırları, Three.js sahne üretimi ve temizleme, giriş doğrulaması). Yerel Chromium ikili dosyası eksik olduğu için gerçek tarayıcı ekran görüntüsü alınamadı; canlı deploy, fiziksel telefon ve gerçek modellerle görünüm doğrulanmadı. Yeni bağımlılık, ücretli servis, dış görsel ve Render deploy yok.

# KEKIPOLY · Canlı Karakter Performansı · 17 Aralık 2026

- Mevcut karakterlerin iskeletine özgün üç eksenli ek animasyonlar bağlandı. Zar, hız, donma, konum değiştirme, hırsızlık, tılsım, tuzak, kutu, savunma, içme, geri dönüş ve zafer farklı pozlarla okunur. Yaylı Çizme mevcut özel tekme hareketini korur. Animasyon katmanları ters sırayla temizlenir.
- İstemci önceki sunucu duraklarını tutar; ışınlanma, yeniden doğuş ve geri savrulma görsel temas anına kadar bekler. İkincil çarpışma gecikmesi korunur. Gerçek sunucu HP/KA farklarıyla darbe, blok, donma ve şifa etiketleri üretilir; hasar vermeyen kartlar sahte hasar efekti üretmez.
- Kamera yakındaki iki oyuncuyu aynı aks üzerinde, uzak oyuncuları temas anında yakınlaştırarak gösterir. Manuel kamera ve azaltılmış hareket tercihleri korunur. Podyumda kazanan ve kaybeden için ayrı hareketler yer alır.
- 39 hedefli test başarılı; bunların arasında mevcut Three.js motoruyla sentetik kemik animasyonu, temas zamanı, kamera, dükkân, kontrat ve ekonomi var. Gerçek modellerle canlı ekran görüntüsü ve fiziksel cihaz testi yapılmadı. Yeni asset ve bağımlılık yok. Render manuel kullanıcıda.

# KEKIPOLY · Sade Harita ve Gezgin Tüccarlar · 17 Aralık 2026

- Altı tüccarın bölgesel eşya havuzu ve beş tekliflik ortak sunucu stoku vardır. İki yaygın, iki nadir ve bir değişken teklif (yüzde 35 destansı); iki turda bir yenilenir. İstemci yalnızca stoku gösterir, sunucu stok dışı veya tekrar alımı engeller. Tam çanta değiştirme ve fiyatlar korunur.
- Yollardan daha uzakta ve daha seyrek bitkiler, daha az parlak yol çizgisi, bağlama göre gök geçitleri, en fazla üç çakışmayan yakın durak etiketi. En fazla 18 yaprak kümesi hareket eder; mevcut azaltılmış hareket ayarını izler. Yol grafiği ve duraklar korunur.
- Tüccar, can, kontrat ve ekonomi testleri 22/22 geçti. Tarayıcı test senaryosu güncellendi; bu ortamda yeni görsel sahne ve gerçek çok oyunculu maç çalıştırılmadı. Render yayını kullanıcıya ait.

# KEKIPOLY · Gelgit · 17 Aralık 2026

Ay Atölyesi üzerinde geliştirildi. Teslim öncesinde main üzerindeki fa0a5c71 değişiklikleri korundu. Render yayını kullanıcıya ait. Yeni bağımlılık, harici görsel, ses dosyası veya model yok. Yeni çevre geometrisi, eşya detayları ve sentezlenmiş sesler proje için üretildi.

- crown-headlands.mjs dış arazi halkasını denize kadar uzatır. Kıyı bitkileri mevcut 340 kümelik bütçeyi yol çevresiyle paylaşır. Durak grafiği, rota süresi ve yetkili sunucu konumları değişmedi.
- arena-world-sync.js içindeki halls tablosu motoru, kabul edilen komutları, bildirim biçimini ve sonuç işlemini eşleştirir. Özel soru görüntülerini her koltuk için ayrı üret. Yeni motor için turns içindeki sonuç doğrulamasını, istemcide lazyHall bağlantısını, tanıtım ve kontrol bilgilerini ekle. Sahne parçalarını crown-hall-sets.mjs üzerinden mevcut tamponlarla paylaş. Motor değişirse scripts/kekipoly-practice-build.cjs ile yerel alıştırmayı da derle.
- Sunucu testi sekiz oyunu 2, 4, 6 ve 8 koltukla ikişer kez döndürür. Hızlandırılmış süre sonları kullanır. Tarayıcı testlerinde gerçek modeller, iki ekran oranı, mağazada üç boyut ve sekiz kişilik podyum kontrol edildi. Fiziksel telefon, uzun maç dengesi ve gerçek ağ gecikmesi ayrıca ölçülmeli.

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

# KEKIPOLY · Sahne Arayüzü · 17 Aralık 2026
- Hazırlık sahnesinde görsel, başlık, ödül, oyuncular, geri sayım ve hazır düğmesi ayrı grid bölgelerinde. Görsel üretilemezse simge gösterilir; dar ve yatay ekran için ayrı düzen var.
- Hazır isteği sunucu durumu onaylanana kadar kilitli; hata mesajı sayaç tarafından ezilmez. Eşya seçimi katalog kimliği değil yuva indeksini kullanır, hedef menzili sunucu listesinden doğrulanır.
- HUD salonlara girildiğinde gizlenir. Oyuncu şeridi kaydırma konumunu korur; telefonlarda yatay kaydırılabilir. Portre yoksa numara yerine özgün siluet kullanılır.
- Tur ödülleri koltuk kimliği ile doğru sonuçla eşleştirilir; gerçek sıra, KA ve varsa bonus, kişisel ödül özeti ve portre görünür. Sunucu oyun ve ekonomi sistemi değiştirilmedi.
- Odaklı 37 test başarılı (HUD, rota, saat, tüccar, can, ekonomi, salon ve ödül eşlemesi). Bu ortamda tarayıcı görsel doğrulaması ve tam canlı maç yapılmadı. Geniş testte race testi yerel eksik modül nedeniyle çalıştırılamadı. Render deploy yapılmadı.

# KEKIPOLY · Temas Koreografisi · 17 Aralık 2026
- Saldırı sonucu görünümü önceki ve sonraki yetkili oyuncu verilerinden çıkarılır: kalkan tüketimi, kırılma, gerçek can/KA değişimi, buz, konum değişimi, yeniden doğuş ve tuzak hasarı. Sunucu dengesi ve efektlerin oynanış kuralları değişmedi.
- crown-contact-fx.mjs üç sabit InstancedMesh ile farklı temas profilleri sunar: koruma halkaları, kalkan kırığı, buz parçaları, çift konum portalı, gerçek KA transferi, patlama, alan halkası, savrulma, tuzak, doğuş ve şifa. Efektlerin tamamı istemci sunumudur. Gizli/hall durumunda kapanır; azaltılmış harekette sabit ve seyrek görünür.
- Temas saati 744 ms, ikinci Yaylı Çizme hedefi yaklaşık 917 ms; sesli ve yazılı bildirimler ikinci hedefi erken açıklamaz. Başarılı takas ve para transferi doğrulanmamışsa hedef efekti yoktur. Yeni kalkan kırılma, alan darbesi, tuzak sendeleme ve kalkanla tuzak durdurma pozları mevcut Gece/Gölge rig hareketlerine eklenir.
- 39 odaklı otomatik test başarılı; yeni efekt havuzu gerçek Three.js veri yapısı ile sınanmıştır. Gerçek tarayıcı/WebGL görsel kalite ve insanlı maç testi yapılmadı. Ücretli araç, yeni dış varlık veya Render deploy kullanılmadı.
