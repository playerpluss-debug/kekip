# KEKIP Arena — 3D strateji ve parti oyunu

Durum: 13 Aralık 2026. Kullanıcı genel tasarım raporunu onayladı. Ayrıntılı kurallar, ekonomi değerleri, harita ve ödüller ilgili aşamada ayrıca onaylanacak. Eski Arena mini oyunlarının geliştirilmesi durduruldu; mevcut City içi sekiz kişilik lobi korunacak. Manuel Render deploy yalnızca kullanıcı tarafından yapılır.

## Vizyon ve zorunlu kapsam
- Feather Party / Pummel Party tarzı ana 3D harita ve tur sonunda mini oyun; Monopoly benzeri mülk grupları, kira ve bina geliştirme. Özgün KEKIP tasarımı; diğer oyunların görsel varlıkları kopyalanmaz.
- City içinde aynı sayfa, aynı karakter hesabı ve kombinler; 2–8 oyuncu, sekiz sabit lobi alanı, yeşil Hazırım, oda sahibi, davet, eş zamanlı başlangıç.
- Bir tur = tüm katılımcıların sırayla zar atması, yürüyüş/koşuyla duraklara ilerlemesi, durak etkileşimi; ardından herkes bir mini oyun oynar, ödüller dağıtılır, haritaya dönülür.
- Zar sonucu, sıra, konum, mülk, ödül ve sonuçlar sunucu otoritesinde; görsel zar animasyonu gerçek sonucu gösterir. Bağlantı kopması, tekrar katılım ve mobil/masaüstü dengesi gözetilir.
- İlk dört mini oyun sırası azalan değerli oyun içi avantajlar kazanır. Maç ekonomisini City'deki KC'den ayrı tutma önerisi; ödeme avantajı yok.

## Harita — ilk aşama
Dört ayrı görsel konsept: (1) Büyülü Krallık: mor ormanlar, şato, göl, köprü; (2) Dünya Adaları: farklı iklimli bağlantılı adalar; (3) KEKIP Metropolü: modern şehir, sahil, park, lüks bölgeler; (4) Fantastik Dünya: modern ve fantastik bölgelerin karışımı. Kullanıcı birini seçer. Kare Monopoly tahtası yerine okunaklı, hacimli minyatür dünya, izometrik/kamera takip görünümü; birbirinden ayrılan duraklar ve yollar, kavşaklar, köprüler, tüneller ve olası kestirmeler. 3D modelleme/görsel kalite öncelikli; dekor oyun rotasını gizlememeli.

Öneri: 8 grup x 3 şehir = 24 satın alınabilir şehir, 18 özel durak, toplam 42. Bu sayılar kesinleşmedi.
- Lavanta Vadisi (mor çiçekli evler), Zümrüt Ormanı (ahşap yapılar), Altın Sahil (liman ve palmiyeler), Kristal Dağları (kar/buz), Gün Batımı Kasabası (sıcak tonlar), Neon Metropol (modern), Ay Işığı Krallığı (şato/gece), Kraliyet Bölgesi (altın saray).
- Özel durak önerileri: başlangıç/tur geliri, gelir, mağaza, şans, hazine, ulaşım, güvenli bölge.
- Haritanın bütünü ve aktif oyuncuya odaklanan kamera. Karakterler gerçek City Gece/Gölge modelleri, kayıtlı kombinleri ve mevcut Mixamo hareketleriyle.

## Ekonomi ve kurallar (öneri; ayrıca onay gerektirir)
- Mülk alımı, sahiplik bayrağı, kira; aynı renk/bölgedeki 3 şehir tamamlandığında inşaat açılır.
- Arsa → Ev → Villa → Malikâne; görsel bina değişimi ve inşaat animasyonu; dengeli geliştirme, satış, ticaret, açık artırma seçenekleri araştırılacak.
- Deneme değerleri: satın alma 150, temel kira 15, tamamlanan bölge kirası 30; ev 100/kira 45, villa 200/kira 80, malikâne 350/kira 130. Değerler uygulama kuralı değildir.
- Başlangıç parası herkes için eşit. Maç uzunluğu, fiyatlar, sıra süresi, kira, takas, iflas ve denge koşulları ayrı onaya sunulacak.
- Kazanma seçenekleri: servet, bölge hâkimiyeti veya Kraliyet Taçları (önerilen: bölge/inşaat/başarı tacı; eşitlikte servet). Kesin karar yok.

## Zar ve hareket
3D mor-altın zar, atış/dönme/sekme/sonuç; seçili karakteri takip eden kamera. Sunucu sonucu, adım adım hareket; yürüyüş/koşu, kavşakta seçim, doğal durma, satın almada sevinç, kirada üzüntü. Mevcut City karakter altyapısı tekrar kullanılacak.

## Mini oyunlar
İlk: Refleks Testi. 8 oyuncu için gerçek 3D yarışma salonu, her karakter önünde fiziksel buton, ortak ekran kırmızı (bekle), sarı (hazırlan), yeşil (bas). Masaüstü E, mobil dokunmatik buton; karakter vurma animasyonu. Hıza göre sıralama, erken basma cezası ve çok deneme önerileri ayrıca onaylanır. Ağ gecikmesi/adil ölçüm testleri gerekli.
Sonraki mevcut oyunlar: Renk Farkı, Hedef Boyu, Bardak Altında, Tam Zamanında, Sayı Hafızası, Renk Çatışması, Değişen Şeyi Bul, Hedef Avı. Her biri özgün 3D sahneye taşınacak; daha sonra yeni parkur/yarış vb. düşünülebilir. Eski 2D oyunun davranış kodu referans olarak korunur.

## Ödüller (öneri)
İlk dört sıra için 80/60/40/20 maç parası örneği. Altın Zar (iki sonuçtan büyük olan), İkinci Şans (yeniden at), Kira Kalkanı, İnşaat Kuponu, Hız Bonusu, Kestirme, Gelir Bonusu. Kazananın sürekli büyüyen avantajı dengelenecek; ödüller ayrıca onaylanacak.

## Ücretsiz asset adayları
KayKit City Builder Bits, KayKit Board Game Bits, Quaternius Ultimate Stylized Nature, Kenney City Kit Suburban, Quaternius Medieval Village. İndirmeden önce lisans/ücretsiz sürüm ve uyumluluk doğrulanır; gerekirse renk, doku ve ölçek uyarlanır. Ücretli araç/asset yok. Bu belge assetlerin indirildiğini iddia etmez.

## Geliştirme sırası ve ilerleme
1. [x] Dört referans üretildi; kullanıcı 1. referansı (Büyülü Krallık) seçti.
2. [ ] Ücretsiz 3D asset adayları aktarılmaya başlandı; nihai seçim bekleniyor.
3. [ ] Gerçek 3D harita: ilk blockout kodlandı, görsel doğrulama ve çevre kalitesi çalışmaları bekliyor.
4. [ ] Gece/Gölge, kombin ve hareket entegrasyonu.
5. [ ] Zar ve sıra sistemi; sunucu senkronizasyonu.
6. [ ] Şehir ekonomisi ve inşaat (önce araştırma ve onay).
7. [ ] İlk 3D Refleks Testi.
8. [ ] Ödüller ve ana haritaya aktarım (önce onay).
9. [ ] Tam oyun döngüsü, kazanma koşulu (önce onay).
10. [ ] Diğer 3D mini oyunlar.
11. [ ] Denge, performans, 8 oyuncu ve mobil testleri.
Her aşamanın tamamlanma durumu burada güncellenir. Mevcut City, mağaza, karakter ve lobi altyapısı bozulmaz. Yeni oyun ayrı geliştirme modülünde hazırlanır; kullanıcı onayı ve test sonrasında mevcut Arena'nın yerini alır. Canlı deploy yapılmaz.

## Aşama 1–2 ilerleme kaydı
- Dört konsept görseli üretildi; kesin harita seçimi bekleniyor. Henüz gerçek 3D sahne veya harita kuralları oluşturulmadı.
- İlk asset adayları `public/party-lab/arena-world-assets/` altında izole olarak depoya aktarıldı. Her pakette özgün CC0 lisansı, sabit kaynak commit'ine bağlantı veren manifest, glTF, bin ve doku dosyaları bulunuyor.
- Medieval: `building_home_A_blue.gltf`, `building_bridge_A.gltf`. City: `building_A_withoutBase.gltf`, `streetlight.gltf`. Bunlar görsel kalite testine tabi adaylardır, kesin asset seçimi değildir.
- Diğer doğrulanmış CC0 adayları: https://quaternius.com/packs/stylizednaturemegakit.html (doğa), https://quaternius.com/packs/medievalvillagemegakit.html (fantastik evler), https://quaternius.com/packs/downtowncitymegakit.html (modern şehir), https://kaylousberg.itch.io/board-game-bits (zar/oyun nesneleri), https://kenney.nl/assets/city-kit-suburban (konut). Bunlar henüz içe aktarılmadı.
- Sonraki aşama: kullanıcının seçtiği konsept üzerinden gerçek 3D harita taslağı; yol/durak grafiği, arsa alanları, asset ölçek/palet uyumu. Görsel doğrulama ve kesin harita seçimi olmadan ekonomi veya canlı oyun değiştirilmez.

## Büyülü Krallık — Blockout 01
- Kullanıcı 1. konsepti seçti. İlk yerleşim: 44 duraklı tek kapalı rota, 24 mülk, 20 özel durak (başlangıç dahil), 8 grup x 3 mülk. Önceki 42 durak önerisi yerine bu taslak kullanılıyor; nihai oyun dengesi değildir.
- Gruplar: Lavanta Sokakları, Gül Bahçeleri, Ay Gölü Evleri, Büyülü Orman Mahallesi, Kristal Geçit, Şafak Tepeleri, Kraliyet Caddesi, Yıldız Avlusu.
- `public/party-lab/arena-world-layout.mjs`: durak kimlikleri, sonraki durak, yaklaşık eşit mesafeli kapalı rota, grup renkleri ve yükseltme için ayrılmış arsa koordinatları.
- `arena-world-preview.html` + `arena-world-preview.mjs`: ayrı Three.js prototipi; ada, göl, şato, merkez köşk, dekoratif köprüler, ağaçlar, lambalar, renkli duraklar, arsa alanları, döndürülebilen kamera, durak seçme ve geçici işaretçinin sonraki durağa hareket testi. KayKit ev/köprü adayları yüklenir. Mevcut City/Arena akışı değiştirilmedi.
- `test/arena-world-layout.test.mjs`: 44 duraklı kapalı zincir ve 24 arsa için veri testleri. Henüz canlı tarayıcıda doğrulanmadı; karakter yerine geçici işaretçi kullanılıyor. Gece/Gölge, gerçek zar, ekonomi, sunucu oyun durumu ve mini oyunlar sonraki aşamalardır.
- Prototip adresi (manuel deploy sonrası): https://kekipcity.onrender.com/party-lab/arena-world-preview.html . Bu sadece geliştirme önizlemesidir, nihai oyun City içinde kalacaktır.

## Büyülü Krallık — Environment 02
- 1. referansın mor çiçekli ağaç, katmanlı kayalık, şelale, sıcak pencere ve kraliyet kapısı detayları için `arena-world-scenery.mjs` eklendi. 44 durak, 24 arsa ve 8 grup değişmedi.
- Prosedürel 3D çevre: 3 şelale ve akan çizgiler, göl yüzeyi dalga/ışıltı shader'ı, nilüferler, kraliyet başlangıç kapısı, çiçek kümeleri, 62 farklı konumda çam/çiçekli ağaç ve 8 bölge dekoru (kristal anıtı veya bölge rengine uygun kulübe). InstancedMesh ile tekrar eden geometriler toplandı.
- Şato merdiveni ve sıcak pencere detayları, altın kenarlı duraklar ve önden genel bakış kamerası. Dekor adayları önceden ayrılan arsalardan uzak tutulur; dekoratif köprüler rota değildir.
- Veri ve kod sözdizimi kontrolü yapılıyor; sahnenin gerçek WebGL görüntüsü, su shader'ı ve asset görsel uyumu henüz doğrulanmadı. Nihai sanat kalitesi değildir. Mevcut lobi ve eski Arena, ekonomi, zar, karakterler değişmedi; manuel deploy yapılmadı.

## Büyülü Krallık — Architecture 03
- `arena-world-architecture.mjs`: ortak geometri/malzeme kullanan ev, villa, malikâne modelleri; sekiz bölge için ayrı renk paleti ve mimari detaylar. 24 bölge/seviye kombinasyonu görsel olarak üretilebilir. Arsa seviyesi boş kalır.
- Sekiz bölge dekoru güncellendi: Ay Gölü feneri, Şafak Tepeleri dönen yel değirmeni, Kristal Geçit kristal oluşumu, kraliyet/yıldız kuleli malikâneleri, gül bahçesi villası, lavanta ve orman evleri. Bunlar dekor; satın alınabilir arsalarla karıştırılmaz.
- Göl köprüleri daha ince taş dilimleri, eğimli geçiş, kıvrımlı korkuluklar ve destek ayaklarıyla yenilendi. Ana rota veya durak koordinatları değişmedi.
- Önizlemede bir mülk durağı seçildiğinde Arsa/Ev/Villa/Malikâne seçicisi açılır; yalnızca seçilen arsaya geçici model koyar. Oyun ekonomisi, fiyatlar ve kalıcı satın alma işlemi yoktur.
- Kontrol: JavaScript sözdizimi ve sahte Three.js nesneleriyle 8 bölge × 4 görsel seviye, 8 dekor konumu ve 44/24 durak/arsa sayıları doğrulandı. Gerçek WebGL render, boyut/ışık/malzeme görünümü henüz doğrulanmadı. Deploy yapılmadı. Sonraki öncelik gerçek sahne görünümü, çevre kompozisyonu ve eksik sanat kalitesi.

## Büyülü Krallık — Terrain 04
- `arena-world-terrain.mjs`: 12 temalı çiçek bahçesi, beş dekoratif arazi yükseltisi (ikisi Kristal Geçit kayalıkları), göl kıyısı taşları; instancing ile tekrar eden detaylar. Ağaçların ve dekorların yeni alanlarla çakışmasını engelleyen yerleşim filtresi. 62 ağaç ve sekiz bölge simgesi korunur.
- Daha sıcak yönlü ışık, açık lavanta atmosferi ve render istatistikleri. Ana yol, 44 durak, 24 arsa ve sekiz grup değişmedi. Görsel modeller ekonomi kuralı değildir.
- Veri ve sahte Three.js nesneleriyle yerleşim kontrolü: 12 bahçe, 5 yükselti, 2 kristal yükseltisi, 62 ağaç, 8 bölge. Kod sözdizimi başarılı. Gerçek tarayıcı testi için `scripts/arena-world-browser.cjs` ve `.github/workflows/arena-world-qa.yml` eklendi; masaüstü/mobil ekran görüntüsü, WebGL çizimi, asset yüklemesi, durak hareketi ve yapı seçicisi kontrol edilecek. Sonuç henüz doğrulanmadı.
- Manuel deploy yok. Karakter aşamasından önce gerçek sahne görünümü doğrulanacak; mevcut Arena ve City lobisi değişmedi.

## Büyülü Krallık — Art 05
- Terrain 04 gerçek Chromium WebGL testleri 1440×900 ve 390×844 boyutlarında başarılı: 44 durak, 24 arsa, 8 bölge, 12 bahçe, 5 yükselti, 2 kristal yükseltisi, iki KayKit asseti hatasız yüklendi; hareket ve dört yapı seviyesi kontrolü geçti. Kaynak: https://github.com/playerpluss-debug/kekip/actions/runs/49166876141 .
- Masaüstü ekran görüntüsü incelendi: ilk gerçek harita düz oval, seyrek, şato küçük ve arsalar sade; referansa henüz yakın değil. Görsel düzeltme önceliği belirlendi.
- Art 05: şato yüksekliği %45 artırıldı, iki kule ve süsler eklendi; merkez köşk büyütüldü; ada kayalık derinliği, şelale uzunluğu, daha koyu ve dalgalı zemin dokusu, daha koyu deniz, durak sembolleri, arsa kenar süsleri, daha hacimli ve daha yoğun mor ağaçlar, kamera ve ışık güncellendi. 44 durak ve arsa koordinatları değişmedi.
- Art 05 için gerçek tarayıcı testi yeniden tetiklendi; sonuç ve yeni görsel henüz incelenmedi. Gece/Gölge, zar, oyun ekonomisi ve lobi değiştirilmedi. Render deploy yapılmadı.

## Büyülü Krallık — Settlements 06
- Art 05 masaüstü ve mobil Chromium testleri başarılı: https://github.com/playerpluss-debug/kekip/actions/runs/49167275517 . Gerçek masaüstü ekran görüntüsü incelendi; boş mülk platformları, basit göl köşkü ve düz oval kompozisyon hâlâ referansın gerisindeydi.
- 24 mülke bölgeye özgü dekoratif sahipsiz şehir cephesi eklendi; yapı önizlemesi ilgili cepheyi gizler, sıfır seviyesine veya başka durağa dönünce geri getirir. Ortak geometri/malzeme ile instanced çizim kullanılır. Başlangıçtaki dekorlar satın alınmış ev anlamına gelmez. 44 durak, 24 arsa ve sekiz grup korunur.
- Ev çatı/yan pencere detayları, kubbeli göl köşkü, şato kemerli girişi, yeni su ve kıyı efektleri; kamera ve görsel çerçeve güncellendi. Gerçek kıvrımlı yol düzeni hâlâ sonraki sanat çalışmasıdır; rota değiştirilmedi.
- Settlements 06 için tarayıcı testi 24 şehir cephesi ve önizlemede gizleme/geri getirmeyi de kontrol eder; sonuç henüz doğrulanmadı. City'nin ayrı authenticated-games (city) işi Art 05 ile aynı commit'te başarısız, neden/ilişki doğrulanmadı. Bu aşamada mevcut City ve Arena oyununa müdahale edilmedi; deploy yok.

## Büyülü Krallık — Route 07
- Settlements 06 masaüstü ve mobil WebGL testi başarılı: https://github.com/playerpluss-debug/kekip/actions/runs/49167910179 .
- Daha doğal kıvrımlı kapalı rota seçildi; 44 durak kimliği, sırası, 24 mülk ve 8 grup değişmedi. Koordinatlar yeniden hesaplandı. Yeni yol uzunluğu 154.37 dünya birimi, komşu durak mesafeleri yaklaşık 3.49–3.51. Adaylar arsa çakışması, kara sınırı, göl, şato ve çevre yerleşimi açısından değerlendirildi. Seçilen adayda 12 bahçe, beş yükselti, sekiz bölge dekoru korundu (sahte sahne kontrolü).
- Hareket işaretçisi artık düz çizgi yerine yol eğrisini takip eder; 44→1 dönüşü dahil varış noktaları hesapla doğrulandı. Yol taş bordürü, arsa bağlantıları ve lamba hizaları güncellendi.
- Arsa sınırları, rota mesafesi, arsa ayrımı ve hareket interpolasyonu için otomatik veri testleri eklendi. Route 07 gerçek WebGL testi ve görsel karşılaştırması henüz sonuçlanmadı. Karakter, zar, ekonomi, mini oyun ve canlı lobi değiştirilmedi. Manuel deploy yok.

## Büyülü Krallık — Specials 08
- Route 07 masaüstü/mobil WebGL ve rota veri testleri başarılı: https://github.com/playerpluss-debug/kekip/actions/runs/49168232205 .
- `arena-world-specials.mjs`: başlangıç kapısı dışında 19 özel durağın tamamına dokuz türde 3D yol kenarı dekoru: şans kristali, gelir çeşmesi, köprü simgesi, hazine sandığı, pazar tezgâhı, dinlenme bankı, harç/tuzak levhası, taç bonusu ve büyülü kapı. Kristal/çeşme/portal görsel animasyonları ve türlere göre durak renkleri.
- Yerleşimde arsa, yol, göl, şato, bölge yapısı ve bahçe sınırları hesaba katıldı; yeni dekorlara yer açmak için ağaç sayısı 73 oldu. 44 durak, 24 mülk, 8 bölge, 12 bahçe, 5 yükselti ve 3 şelale korunur. Özel durak dekoru herhangi bir kural, bonus veya geçiş yetkisi sağlamaz.
- Sahte Three.js nesneleriyle 19 dekor, 9 tür ve 8 bölge doğrulandı. Gerçek Chromium kontrolü 19 dekor/9 türü de kapsayacak şekilde güncellendi; Specials 08 sonucu henüz doğrulanmadı. Render deploy yok. Bir sonraki adım: gerçek bütünsel harita görünümü ve kullanıcı görsel onayı; ardından mevcut Gece/Gölge karakter ve animasyon altyapısı.

## Büyülü Krallık — Royal 09
- Specials 08 gerçek Chromium masaüstü (1440×900) ve mobil (390×844) testleri geçti: https://github.com/playerpluss-debug/kekip/actions/runs/49168597062 . Ekran görüntüleri incelendi; 44 durak, 24 şehir cephesi, 19 özel dekor, 8 bölge, 12 bahçe ve 2 asset yüklemesi doğrulandı. Görsel kalite referansın gerisinde; mobil genel görünüm yanlardan kırpılıyordu.
- Şato 1.2 birim yükseltilerek teras, taş korkuluklar, merdivenler ve kraliyet bayraklarıyla desteklendi. Zemin dokusundaki düzenli desen azaltıldı. Rota koordinatları ve ekonomi değişmedi.
- Önizleme sabit tekrar eden mesh'leri ortak geometri/malzeme ve dünya dönüşümlerine göre InstancedMesh ile gruplar; tıklanabilir duraklar, şeffaflık ve hareketli nesneler hariç. Specials 08 ilk karede 1699/1655 çizim çağrısı ölçülmüştü; Royal 09 gerçek ölçümü henüz yok. Fiziksel mobil cihaz FPS testi yapılmadı.
- Mobil genel görünüm daha geniş kadrajlı; Durağa odaklan düğmesi ile seçilen durak ve hareket işaretçisi takip edilir. Teste kamera ve batching kontrolleri eklendi. Royal 09 sonucu henüz doğrulanmadı. Harita görsel onayı sonrası gerçek Gece/Gölge entegrasyonu; ekonomi kuralları ayrıca onaylanacak. Mevcut City/lobi değişmedi, deploy yok.

## Büyülü Krallık — Avatar 10
- Royal 09 masaüstü/mobil WebGL testleri başarılı: https://github.com/playerpluss-debug/kekip/actions/runs/49169195388 . İlk karede 786 çizim çağrısı ve 984 tekrar eden mesh çağrısının birleştirilmesi raporlandı (fiziksel telefon FPS ölçümü değil). Harita görsel onayı kullanıcıda kalır.
- Ayrı önizleme için `arena-world-actor.mjs` eklendi: mevcut Gece/Gölge GLB yükleyicileri, Gece doğal Face Core, hesap gardırop okuma, yerel saç/yüz, mevcut Mixamo yürüyüş/koşu modülleri; başarısız isteğe bağlı eklentiler uyarı verir. Yeni model tasarlanmadı. Hesap görünümüne yazma işlemi yapılmaz.
- Önizleme karakter seçicisi, yürüyüş/koşu seçimi, rota eğrisi boyunca hareket ve kamera takibi. Bir yerel karakter yüklenir; varsayılan geçici işaretçi, istenirse Gece veya Gölge seçilir. Maç, zar veya ağ senkronizasyonu henüz yoktur. Yeni görsel karakter ve kombin doğrulaması henüz yapılmadı; otomatik gerçek model testi masaüstünde iki modeli ve hareketleri deneyecek, hesap gardırobu testte örnektir.
- Mevcut City/lobi/oyun değiştirilmedi. Deploy yok. Harita görsel onayı, karakter kalitesi ve hareket doğrulaması sonrası 3D zar prototipine geçilir.

## Büyülü Krallık — Dice 11
- Avatar 10 (49169587685): mobil harita başarılı; masaüstünde Gece modeli, Face Core ve Mixamo yürüyüş/koşu yüklenmiş, fakat kısa süreli koşu durumu beklenirken test zaman aşımına girmiş. Gölge bu çalıştırmada doğrulanmadı. Harekete ilk çizim karesinde başlama ve tamamlanan hareket geçmişi eklendi; yeni QA her iki aktörün gerçek hareket geçişini kontrol eder.
- `arena-world-dice.mjs`: mor-altın yuvarlatılmış 3D zar, karşılıklı yüzleri toplam 7, dönen ve sekerek duran animasyon, sonuçla eşleşen üst yüz, sonuç gösterimi ve 1–6 durak boyunca sırayla rota hareketi. Deneme sonucu yerel crypto ile üretilir; gerçek maçta sunucu sonucu belirleyecek. Atış/hareket boyunca tekrar giriş engellenir.
- 44 başlangıç noktası × 6 sonuç = 264 rota kombinasyonu ve sözdizimi kontrolü geçti. Yeni Chromium testinde iki karakterin yürüyüş/koşusu, zar üst yüzü ve kesin varış durağı kontrol edilecek. Gerçek görüntü, Gölge ve Dice 11 tarayıcı sonucu henüz doğrulanmadı. Şehir ekonomisi, gerçek sıra sistemi, mini oyunlar ve mevcut lobi değiştirilmedi. Deploy yok.

## Büyülü Krallık — Turn Core 12
- `arena-world-turns.js`: izole sunucu tarafı maç motoru, 2–8 doğrulanmış oyuncu ve sabit koltuk, 44 duraklı rota, sunucu rastgele zarı ve kesin yol, sunucu saatine bağlı zar/hareket zamanları, eş zamanlı durum özeti ve revizyon. İstemciden zar sonucu, konum veya bitiş onayı kabul edilmez; sıra ve maç kimliği ile eski/tekrarlı istek reddedilir.
- Her katılımcı bir hamle tamamladığında mini oyun bekleme aşamasına geçilir. Yeni tur yalnızca ileride bağlanacak güvenilir mini oyun servisinin tamamlanma bildirimi ile açılır. Koltuk sırasıyla başlama yalnızca teknik prototip kararıdır; nihai başlangıç sırası, kopma zaman sınırı ve otomatik pas kuralları onay bekler. Bağlantı durumu değişse bile hareket sonucu korunur; aktif çevrimdışı oyuncu için henüz otomatik pas yoktur.
- `test/arena-world-turns.test.mjs`: 2/4/8 oyuncu, yetkisiz ve mükerrer atışlar, rota dönüşü, bağlantı kopması/geri dönme, geçersiz koltuk/rota ve mini oyun kapısı. Beş test senaryosu izole JS çalıştırmasında geçti; gerçek Node CI işine dahil edildi, CI sonucu henüz doğrulanmadı.
- Henüz canlı Socket.IO bağlantısı, lobi başlangıcı ve istemci çoklu karakter senkronizasyonu bağlanmadı. Dice 11 tarayıcı çalıştırması 49170033229 henüz sonuçlanmadı. Ekonomi, ödüller, mevcut Arena ve City değişmedi. Render deploy yok.

## Büyülü Krallık — Sync 13
- Dice 11 + Turn Core 12 gerçek CI başarılı: https://github.com/playerpluss-debug/kekip/actions/runs/49170435193 . 10 Node testi geçti, masaüstünde Gece ve Gölge yürüyüş/koşu geçişleri ve yerel zar doğru üst yüz/varış, mobilde harita ve zar doğrulandı. Canlı hesap kombinleri henüz doğrulanmadı.
- `arena-world-sync.js`: ayrı test Socket.IO taşıma katmanı; güvenilir önceden tanımlı maç/koltuk yetkilendirmesi, sunucu zamanlı ortak durum, tekrar bağlanmada koltuğun korunması, eski bağlantının kapatılması ve sıra motoru. Üretim server.js veya mevcut Arena lobisine kayıt yapılmadı.
- `arena-world-sync.mjs`: izole önizlemede sync=1 modu; renkli koltuk işaretçileri, ortak zaman çizelgesinden rota animasyonu ve zar, sıra göstergesi ve yalnız aktif oyuncuya açık zar düğmesi. Yerel serbest hareket kapatılır. Gerçek çoklu avatar yüklemeleri sonraki aşama; varsayılan tek oyunculu önizleme korunur.
- Sahte socket testi iki oyuncunun aynı hareket verisi, yetkisiz atış reddi, yeniden bağlanma, yeni sıra ve mini oyun bekleme aşaması için geçti. Gerçek iki bağımsız Chromium istemcisi testi eklendi (test sunucusunda geçici rastgele koltuk tokenları); sonuç henüz doğrulanmadı. Ekonomi, ödül, mini oyun kuralları ve canlı lobi değişmedi. Render deploy yok.

## Büyülü Krallık — Multiplayer Avatar 14
- Sync 13 iki tarayıcı CI çalıştırması 49171243331 yeni commit'ler nedeniyle iptal edildi; gerçek ağ testini tamamlanmış kabul etmiyoruz. Önceki Dice 11 + Turn Core 12 başarılı sonucu korunur.
- `arena-world-sync.js`: güvenilir maç kurucusundan koltuk bazlı görünüm kopyası (character, saved, look, preview) alır, her istemciye aynı kadroyu gönderir. İstemci kendi/başka oyuncunun görünümünü ağ üzerinden değiştiremez. Üretim hesap verisini alan lobi bağlantısı henüz yapılmadı.
- `arena-world-actor.mjs`: çok oyunculu aktörlerde yalnız açıkça sağlanan maç görünümü kullanılır; uzak oyuncu bu tarayıcının yerel saç/yüz/gardırop verisini okumaz. `arena-world-sync.mjs`: her koltuğa gerçek Gece/Gölge, sıralı yükleme, hareket/idle, numaralı baş üstü işareti, aynı duraktaki oyunculara dairesel konum ayrımı, hata halinde geçici renkli işaretçi, sayfa kapanışında kaynak temizliği. 2–8 koltuk altyapısı var; sekiz gerçek modelin eş zamanlı performansı doğrulanmadı.
- Sözdizimi ve sahte socket testleri (görünüm kopyasının dışarıdan değişmemesi, iki istemciye aynı kadro, yeniden bağlanınca görünüm/konum korunması) geçti. İki gerçek tarayıcı testi Gece/Gölge'yi aynı sahnede, örnek kayıtlı gardıroplarla yükleyecek; sonuç henüz doğrulanmadı. Kullanıcının gerçek kayıtlı kombinleri, özel saç/aksesuarlar ve canlı lobi bağlantısı bekliyor. Ekonomi ve mini oyunlar değişmedi; deploy yok.

## Büyülü Krallık — Formation 15
- Sabit koltuk dizilimi: 2–8 oyuncu, deterministik yerleşim, merkezler arası en az 0.90 dünya birimi; sekiz oyuncuda yarıçap yaklaşık 1.176. Gerçek model/aksesuar sınırları görsel test bekler.
- Bekleyen aktörlere 2–4 kişide yaklaşık 15 Hz, 5–8 kişide yaklaşık 10 Hz poz güncelleme bütçesi; hareket ve mod geçişleri her çizim karesinde güncellenir. Başarısız modelin her durum mesajında yeniden yüklenmesi engellendi. FPS garantisi değildir.
- Yeni koltuk ve poz planı birim testleri eklendi; 2–8 dizilim mesafe hesabı izole JS ile doğrulandı. Ana QA'da devam eden çalıştırmayı iptal etme kapatıldı. Ayrı eight-avatar stress QA tek Chromium sahnesinde 8 gerçek model (4 Gece, 4 Gölge), yerleşim, yazılımsal render FPS örneği ve ilk oyuncunun zar sonrası varışını ölçer. Sekiz ayrı bağlantı veya fiziksel telefon testi değildir.
- Formation 15 commit d6992165052011eb696f506b674f266b31ab9b01; 8-avatar QA commit 505fb2f4710da34dbfa3d8743fc1a81ac1ecde95. Gerçek sahne ve önceki çok oyunculu test sonuçları henüz doğrulanmadı. Canlı lobi, ekonomi, ödüller ve deploy değişmedi.

## Ekonomi E01 — onay bekliyor
- Taslak: [arena-world-economy-proposal.md](arena-world-economy-proposal.md), commit 518748221f5f4412a46e48a069dee8ce3c57ba93. Hasbro/Feather Party/Pummel Party referansları, 16 tur/600 KA önerisi, bölge bazlı fiyatlar, kira/yükseltme/takas/mini oyun ödülü ve maç sonu puanı. 45.000 rota örneği; finansal denge testi değildir. Hiçbir ekonomi kuralı etkinleştirilmedi.
- Formation 15 sekiz-model testi 49172259020 ekran görüntüsü adımına kadar ulaştı: 8 gerçek model, koltuk aralıkları ve poz güncellemeleri kontrolleri geçti; ekran görüntüsü 30 saniyede alınamadığı için test başarısız. Zar sonrası varış ve FPS raporu bu çalıştırmada tamamlanmadı. 7de2aa037b58a87587e8a4ba1181e68819af9bd3 test düzeltmesi: ölçümü önce sakla, varışı önce doğrula, ekran görüntüsü ayrı raporlansın. Yeni test sonucu bekleniyor. Canlı lobi/deploy yok.

## Economy Core 16 — E01 uygulama pilotu
- Kullanıcının E01 onay talebine verdiği "tamam devam et" yanıtı taslağı geliştirmeye başlama onayı olarak yorumlandı. Canlı oyuna dağıtım/onay yapılmadı.
- Formation 15 ana QA 49172210328 başarılı: 12 Node testi, masaüstü/mobil önizleme, iki bağımsız tarayıcıda ortak zar/rota, yeniden bağlantı ve mini oyun aşaması doğrulandı. Eight-avatar QA 49172553162 başarılı: 8 gerçek avatar, mesafe, varış 3, ekran görüntüsü alındı. SwiftShader yazılımsal render yaklaşık 0.396 FPS (4 kare, 7583 ms); fiziksel cihaz FPS değil, performans optimizasyonu hâlâ gerekli.
- `arena-world-economy.js`: maç içi 600 KA, 24 şehir fiyatı, satın alma, kira, üçlü bölge, dengeli ev/villa/malikâne, banka satışları, iki taraflı gönüllü atomik takas, bakiye koruması, özel duraklar, tam tur +100, ilk dört mini oyun ödülü, son puan ve eşitlikler. KC veya hesap verisi yok.
- `arena-world-turns.js`: varsayılan kapalı economyEnabled seçeneği, property-action aşaması, yetkili oyuncu işlemleri, turun bitiminde kira, güvenilir mini oyun sıralamasına bağlı ödül ve 12/16/20 tur sonunda maç sıralaması. İstemci durumunda hesap ID yerine koltuk kullanılır. Mevcut sabit sıra korundu; rastgele başlangıç ve dönüşümlü sıra sonraki iş. Otomatik pas, canlı lobi, ekonomik ağ işlemleri ve arayüz henüz bağlanmadı.
- 8 ekonomi + 5 önceki sıra testi izole JS çalıştırmasında başarılı; gerçek Node/CI için iş akışına dahil edildi. Fiyat dengesi, kötüye kullanım ve gerçek oyuncu testi ayrıca gerekli. Ekonomi varsayılan kapalı, mevcut Arena/City değişmedi, deploy yok.

## Economy UI 17
- Economy Core 16 ana QA 49173319505 başarılı. Yeni paket: maç içi KA bakiyeleri, aktif koltuk vurgusu, durak/mülk sekmeleri, satın alma, kira ödeyip turu bitirme, kendi mülklerinde geliştirme ve banka satışı. Sunucu üzerinden board:property-action; istemci yalnız işlem talebi gönderir. Takas arayüzü sonraki paket, motor mevcut.
- arena-world-property-view.mjs: oyuncu renginde sınır/ bayrak, sunucu mülk seviyesine göre ev/villa/malikâne ve eski cephenin geri yüklenmesi. Normal tek oyunculu önizleme korunur; ekonomi paneli sadece ekonomi açık test maçında görünür.
- İlk toplu kayıt başarısız oldu, dosyalar kontrol edilerek ayrı commitlerle kaydedildi. Economy UI QA 49174317607: masaüstü ve mobil iki istemcide satın alma, ortak sahiplik ve kira bakiyeleri kontrol edilecek; sonuç bekliyor. Yapı dönüşümleri henüz gerçek tarayıcıda doğrulanmadı. Canlı lobi/deploy yok.

## Trade 18 — Takas ve bölge yönetimi
- Economy UI 17 gerçek masaüstü/mobil QA 49174317607 başarılı: 8 ekonomi birim testi, satın alma, ortak mülk sahipliği ve kira ödemesi doğrulandı.
- Takas sekmesi: çevrimiçi oyuncu seçimi, iki tarafın geliştirilmemiş şehirleri ve KA tutarları, karşı tarafa açık alacak/verecek özeti, kabul/ret, gönderilmiş teklif durumu. Sunucu teklifin geçerliliğini ve sahipliği yeniden kontrol eder. Tur sonunda teklif kapanır. Mevcut fiyatlar değişmedi.
- Mülkler sekmesine sekiz bölgenin 0/3–3/3 ilerleme göstergeleri eklendi. Sunucudan gelen seviye artışı 750 ms görsel büyüme animasyonu ile gösterilir; ilk durum/reconnect ve tekrar snapshot animasyonu yeniden başlatmaz. Satış eski cepheyi geri getirir. Sahte Three.js ile üç kademe, yinelenen snapshot ve satış kontrolleri geçti; gerçek yapı animasyonu görsel doğrulaması bekliyor.
- Güvenilir servis için publish metodu; tarayıcıdan mini oyun bitirme çağrısı yok. Genişletilmiş iki istemcili takas/ret/kabul/bölge testi 49174676636 devam ediyor. Canlı lobi, City, KC değişmedi. Deploy yok. Sıradaki: 3D Refleks Testi ve sunucu kontrollü mini oyun döngüsü.

## Reflex 19 — İlk 3D mini oyun pilotu
- Trade 18 gerçek QA 49174676636 başarılı: satın alma/kira, takas reddi ve kabulü, ortak mülk sahipliği ve bölge göstergeleri. Yapı animasyonları önceki simülasyon kapsamında kaldı.
- arena-world-reflex.js: sunucu kontrollü kırmızı 1800 ms, sarı rastgele 1400–3600 ms, yeşil 2500 ms test penceresi; tek giriş, erken basma ve sürenin dolması ayrı durum, sonuçta sunucu alım süresi ve sıralama. İstemciye gelecek yeşil zamanı veya istemci zaman damgası gönderilmez. Bunlar pilot değerlerdir; erken basma cezası, eşitlik ve tekrar sayısı nihai onay bekler. Ağ gecikmesine karşı adalet doğrulanmadı.
- arena-world-reflex.mjs: 8 fiziksel butonlu mor 3D salon, büyük renk ekranı, mevcut karakter/piyon gruplarının tekrar kullanılması, E ve dokunmatik giriş, basılan butonun aşağı inmesi, sonuç paneli. Karakterin fiziksel el vurma animasyonu henüz yok. Aynı WebGL renderer ile ayrı sahne; salon bitince gruplar haritaya geri aktarılabilir. Gerçek salon görüntüsü henüz incelenmedi.
- İzole transport reflexEnabled seçeneği ile minigame-pending aşamasında açılır. Üç sunucu senaryosu JS simülasyonunda başarılı; deterministik test saatiyle iki gerçek tarayıcı testi ve Node QA eklendi. Sonuçtan otomatik ödül dağıtımı ve sonraki tura geçiş henüz bağlı değil; güvenilir servis entegrasyonu sonraki aşama. Canlı City/Arena değişmedi; deploy yok.

## Reflex 20 — Rastgele şaşırtmacalar
- Kullanıcı sabit kırmızı/bekle, sarı/hazırlan, yeşil/bas akışını reddetti. Yeşil tek geçerli hedef sinyali; mesajındaki ikinci yeşil ifadesi kırmızı olarak yorumlandı (aksi halde hedef ve tuzak görsel olarak ayırt edilemez). Kırmızı/sarı ve sönük ekran tamamen şaşırtmaca, hiçbirinin hazırlık anlamı yok.
- Sunucu birbirinden bağımsız hedef zamanı (pilot 2–8 sn) ve rastgele renk değişimleri (350–1000 ms aralık); aynı renk tekrar edebilir, yeşil herhangi bir renkten sonra gelebilir. Gelecek hedef zamanı istemciye verilmez. Yeşilin ardından 2500 ms yanıt penceresi, önceki tek deneme kuralı geçici olarak korundu. Ekranda sabit 'Yeşil yanınca bas' metni dışında renk aşaması yönlendirmesi yok.
- 4 güncel sunucu testi izole JS ortamında başarılı; ters renk sırası, kırmızı/sarı/sönük sonrası yeşil, zaman gizliliği, yanlış giriş ve 8 koltuk. Yeni tarayıcı CI henüz sonuçlanmadı. Final erken basma cezası, süreler ve tekrar sayısı onay bekler. Deploy yok.

## Reflex 22 — Üç turlu toplam süre
- Kullanıcı talebi: Refleks mini oyunu tam üç tur, kazanan en düşük toplam ms. Her tur bağımsız rastgele şaşırtmaca ve yeşil, 1200 ms tur arası. Önceki turun sonucu yeni tur girişini engellemez; eski tur paketleri reddedilir.
- Pilot ceza: yanlış basma veya kaçırılan yeşil 2500 ms, tüm üç turun toplamına dahil; en az bir geçerli tepki olanlar ödül sırasına girebilir, üçü de geçersizse ödül yok. Eşit toplamda koltuk sırası geçici tie-break. Ceza ve eşitlik tercihi kullanıcıya bildirilecek. Nihai sıralama yalnız toplam ms ile artan sırada; sunucu üç kaydın toplamını yeniden doğrular. Ödül yalnız üçüncü turun sonunda.
- Refleks ekranı 1/3–3/3, birikimli ms, sonuçta üç ölçüm ve toplam. Yeni altı izole sunucu testi başarılı; masaüstü/mobil üç tur QA güncellendi, sonuç doğrulanmadı. Önceki Loop 21 CI 49177608442 başarılı. Deploy yok.

## Reflex Hall 23 — Görsel düzen ve giriş sürekliliği
- Reflex 22 QA 49178454336 başarılı: 6 Node testi ve masaüstü/mobil tarayıcıda üç tur, toplam ms, ceza, bir kez ödül ve haritaya dönüş. Önceki Loop 21 gerçek sonuç ekranı incelendi; üst panel ekranı örtüyordu ve istasyonlar basitti.
- Yeni salon: aydınlatmadan bağımsız ortak renk ekranı, KEKIP Refleks tabelası, çerçeve, numaralı renkli konsollar, zemin çizimlerini instancing ile birleştirme, harita dekor güncellemesini salonda durdurma. Mobil portre kamera yeniden ayarlandı. Yeni üst HUD kompakt, E/dokunmatik giriş düğmesi alt bölgede ve rastgele sinyal değişirken aynı DOM düğmesi korunur. Sonuç ekranında üç ölçüm ve toplam tek satırda. Üç tur/ceza/ödül kuralları değiştirilmedi.
- Yeni QA düğme kimliği ve mobil yerleşimi kontrol eder, yeşil sinyal anında masaüstü/mobil ekran görüntüsü kaydeder. Son test sonucu, yeni görsel inceleme ve gerçek avatar el animasyonu henüz doğrulanmadı. Canlı lobi/City/deploy değişmedi.

## Color 24 — Renk Farkı 3D pilotu
- Reflex Hall 23 QA 49179341350 başarılı. Refleks üç tur ve toplam ms kuralları korunur.
- Eski Arena Color Core 2.3.2 mantığı doğrudan arena-games.js üzerinden yeniden kullanılır: 3×3, OKLab açıklık farkı, sRGB PNG atlası, 2 sn hazırlık, 4 sn cevap, 120 ms minimum, doğru 95+0–5 hız puanı, yanlış/erken/boş 0. Tek bulmaca, eski renk oyunu kuralı. Ayrı cevap konumu özet öncesi paylaşılmaz; piksel analiziyle otomasyon engellenemez. Aktif renk bulmacası için erişilebilir alternatif henüz yok.
- arena-world-color.mjs: 3D ortak salon, 8 istasyon, mevcut oyuncu grupları, unlit ortak PNG panel, kişisel 9 seçim alanı, klavye 1–9, fare/dokunma, sonuç işaretleri ve sunucu son tarihine bağlı görsel sayaç. Test modunda colorEnabled ile etkinleştirilir; iki mini oyun açıkken varsayılan dönüşümlü sıra (Refleks/Renk Farkı), bu kalıcı oyun seçme kuralı değildir. Eşit puan eşit sıra, ödül dağıtımında geçici koltuk tie-break. Geçerli ilk dört ödül, ana haritaya dönüş. Mevcut canlı Arena değişmedi.
- Üç izole senaryo başarılı; yeni Node ve iki tarayıcılı QA eklendi, gerçek görsel ve avatar animasyonu doğrulanmadı. Yeni olay board:color-choose. Veri migrasyonu/env değişikliği/deploy yok.

## Mobile Halls 25 — Mobil salon kameraları
- Kullanıcının gösterdiği Reflex 23 gerçek mobil ekranında 390×844 portrede yeşil ekran sis içinde kayboluyor; önceki kamera z≈61, fog 25–70, yatay sahne aşırı küçülüyor. Refleks salonundan sis kaldırıldı.
- Ortak arena-world-hall-camera.mjs: portrede ortografik kamera, oynanabilir ekran/istasyon sınırlarından ölçek, HUD üst/alt boşluklarına göre merkezleme. Refleks istasyonları mobilde 2×4, masaüstünde 4×2; Renk Farkı seçim alanının üstünde 3D sahne. Yatay kamera eski formülünü koruyor. Kamera düzeni ekran oranı değişince geri alınır. Oyun kuralları değişmedi.
- Renk Farkı 24 QA 49180162532 başarılı: 3 Node testi, ortak PNG, masaüstü klavye ve mobil seçim, ödül ve dönüş. Mobile Halls 25 dört farklı güvenli kamera çerçevesi matematik testi izole JS ortamında başarılı; gerçek tarayıcı testine yeşil ekran piksel alanı ve HUD dışında kalma kontrolü eklendi. Yeni gerçek ekran görüntüsü/gerçek avatar kontrolü henüz doğrulanmadı. Deploy yok.

## Royal Halls 26 — Ortak salon modeli ve gerçek avatar QA
- Mobile Halls 25 gerçek QA: Reflex 49249534326, Color 49249534310 başarılı. Mobil yeşil ekran genişliği 325 px, alan %10,99; 10 Reflex/kamera ve 3 Color Node testi başarılı. Gerçek görüntülerde sis ve aşırı uzak kamera sorunu giderildi.
- İki salona ortak arena-world-hall-style.mjs: yuvarlatılmış düşük poligonlu konsol gövdesi, metal görünümlü altın kenar, mor duvar sütunları, nötr dekor, paylaşılan geometri/materyal ve dispose. Sinyal renkleri, mobil kamera ve oyun kuralları değişmedi. Görsel kalite henüz yeni ekran görüntüleriyle onaylanmadı.
- Gerçek Gece/Gölge test akışı: güvenilir görünüm bilgisi ile iki model tek tarayıcıda yüklenir, Refleks 3 tur, haritaya dönüş, Renk Farkı ve tekrar dönüş; her salonda masaüstü/mobil gerçek görüntü, avatar sayısı, bakiyeler ve JS hataları kontrol edilir. Yeni iş akışı arena-world-hall-avatars-qa.yml. Test sonucu bekleniyor. 8 gerçek avatar salon performansı ve elin fiziksel butonla temas kalitesi bu testin kapsamı dışında.
- Canlı City/Arena ve hesap KC değişmedi. Deploy yok.

## Hall Scale 27 — Karakter ve konsol oranları
- Royal Halls 26 QA 49251100625 başarılı. Tek tarayıcıda Gece ve Gölge iki salonu portre/yatay modda tamamladı, ana haritaya dönüp ödül aldı. Gerçek dört görüntü incelendi. Refleks karakterleri konsola göre küçük, oyuncu durumları bitişik; Renk Farkı 3D ortak ekranda kare sınırları okunaklı değil. Test görüntüsündeki 0.0 sn sahte saat/screenshot gecikmesi kaynaklı; gerçek süre adaleti bu testle ölçülmedi.
- Hall 27: ortak geçici avatar fitting modülü, 1.9 birim hedef yükseklik (0.85–1.8 çarpan), etiket boyutu/konumu ve haritaya dönüşte ölçeğin tam geri yüklenmesi. Refleks düğmesi karaktere yaklaştırıldı, durum paneli ayrı çipler halinde; renk ekranına dört ince bölücü eklenerek 9 kare ayrıldı. Aktif renk verisi, süreler, ödüller ve portre kamera değişmedi.
- İki izole fitting testi başarılı; gerçek avatar QA yeni yükseklik ve HUD kontrolleriyle güncellendi. Yeni Hall 27 görseli ve fiziksel el temasının kalitesi henüz doğrulanmadı. Canlı lobi değişmedi, deploy yok.

## Hall Finish 28 — Son kamera ve animasyon düzenlemesi
- Hall Scale 27 QA 49251958847 başarılı: iki ölçek testi, iki gerçek avatarla iki mini oyun ve portre/yatay ekran görüntüleri. Görüntüler incelendi: mobil refleks ve renk kareleri okunaklı; Renk Farkı masaüstünde sağ seçim paneli son iki istasyonun önüne geliyor. Test saatinin dondurulması nedeniyle sayaç görüntüde 0.0 sn olabilir; gerçek süre ölçümü değildir.
- Hall 28: Renk Farkı masaüstünde sağ seçim panelinin dışında kalan güvenli alan için kamera çerçevesi, 5 izole çerçeve testi başarılı. Refleks el uzatma animasyonu düşük FPS'de tek karede atlanmasın diye görsel ilerleme kare başına en fazla 100 ms; oyun süresi etkilenmez. Gerçek avatar testine el uzatmanın çalıştığı kontrolü eklendi; fiziksel temas ve yeni Hall 28 ekran görüntüsü henüz doğrulanmadı. Hall 27 gerçek görüntüleri kullanıcıya sunuldu. Deploy yok.

## Color Race 29 — On bireysel soru
- Kullanıcı talebi: 10 soru/oyuncu, aynı zorluk ve farklı soru, önce doğru sayısı azalan, eşitse toplam süre artan sıralama. Her ordinalde aynı OKLab renk çifti kullanılır, farklı karenin konumu koltuklar arasında tekrarsız karıştırılır. Renk çiftleri ordinal boyunca değişir. Algısal eşitlik cihaz/konum farkları nedeniyle garanti edilemez; renk kontrastı eşit tutulur.
- Her oyuncu bağımsız ilerler, başkasının seçimi/paleti yayınlanmaz. 2 sn ortak hazırlık ve 4 sn/soru korunur; süre dolması ve 120 ms altı giriş 4000 ms olarak yazılır. Yanlış geçerli cevap gerçek geçen süreyi alır. Sıralama yalnız bütün oyuncular 10 soruyu tamamlayınca açılır. Eşit doğru ve süre aynı sıra; ödül için geçici koltuk tie-break, sıfır doğru ödülsüz. Sunucu her kaydı ve toplamı doğrular, soru numarası ile gecikmiş tekrarlanan giriş reddedilir. Görsel piksel analizi tamamen engellenemez.
- Yeni HUD: 10 ilerleme işareti, kişisel panel, diğer oyuncuların yalnız tamamladığı soru sayısı, sonuçta doğru sayısı/toplam sn ve kişisel cevap özeti. Ortak 3D ekran yerel oyuncunun bulmacasını gösterir. Refleks kuralları korunur. 5 izole sunucu senaryosu başarılı; iki tarayıcı ve gerçek avatar testleri on soru akışına uyarlanmış, yeni CI sonucu henüz doğrulanmadı. Deploy yok.

## Length 30 — 3D Hedef Boyu
- Color Race 29 QA 49254100660 başarılı: 5 Node testi, 10 özel soru, masaüstü klavye/mobil seçim, doğruluk öncelikli sıralama ve haritaya dönüş.
- Hedef Boyu eski Length Core 2.3'ün kurallarıyla: 2 sn hazırlık, 2 sn hedef gösterimi, 5 sn dört seçenekten birini seçme, 120 ms altı erken giriş, doğru 95+0–5 hız puanı. Şimdilik bir soru; Renk Farkı 10 soru kuralı genelleştirilmedi. Hedef ve seçenekler aynı PNG ölçeği; ayrı fazlarda gönderilir. Sonuçta doğru ve yanlış çerçeve, eşit puan eşit sıra, ödül için geçici koltuk tie-break. Piksel analizi tamamen engellenemez.
- Ortak 3D salon stili, portre/yatay güvenli kamera, geçici avatar fitting; 1–4 tuşları ve mobil seçim, KA ödülü ve haritaya dönüş. lengthEnabled izole serviste üçüncü oyunu açar. Yeni olay board:length-choose. Canlı Arena değişmedi.
- 3 sunucu senaryosu izole JS ortamında başarılı. Yeni Node ve masaüstü/mobil QA ile hedef/seçenek eşit ölçek kontrolü ve ekran görüntüsü eklendi; gerçek test ve görüntü henüz doğrulanmadı. Deploy yok.
