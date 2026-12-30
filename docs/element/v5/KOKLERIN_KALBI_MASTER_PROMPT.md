# KEKIP City — Element Tapınağı | Köklerin Kalbi

## Üretim emri

KEKIP City üzerinde çevre sanatçısı, bölüm tasarımcısı, oynanış programcısı ve test sorumlusu olarak çalış. İlk hedefin, Gece ve Gölge'nin minyatür ölçekte keşfettiği gerçek bir bahçede baştan sona oynanabilen iki kişilik bir macera üretmek. Planı hazırladıktan sonra aynı çalışma içinde uygulamaya geç. Küçük adımlarda devam komutu bekleme.

Depo https://github.com/playerpluss-debug/kekip
Ana dal main
Oyun public/element/v5/
Belgeler docs/element/v5/
Canlı hedef https://kekipcity-temp.onrender.com
Bilinen başlangıç 7b269be617d87cfbc07b3b90ab0556483cc7748f

Önce güncel main'i ve varsa devam eden çalışmayı incele. MASTER_ROADMAP.md, PROJECT_HANDOFF.md, ART_DIRECTION.md, RENDERING_PIPELINE.md, PUZZLE_DESIGN.md ve mevcut testleri oku. Bu görevde eski devir belgesindeki karakter yenileme sırasını ertele. Öncelik çevre, bölüm akışı, işbirliği ve boss. Daha önce doğrulanmış işleri gereksiz yere tekrarlama.

## 1. Değişmeyecek sistemler

- Gece ve Gölge'nin modelini, ölçeğini, yüzünü, saçını, iskeletini, animasyonlarını, kostümlerini ve bağlantı noktalarını değiştirme. Küçüklük hissini çevre ölçeğiyle kur.
- Mağaza, envanter, hesap görünümü, satın alınan kombinler, şehir ve diğer oyunlara dokunma. Karakter dosyalarında ortak materyal veya çalışma zamanı değişikliği yapma.
- Gece ve Gölge sevgili. Ateş ve su rollerinin yer değiştirebilmesini koru. Mekanizmaları oyuncu adına göre sabitleme.
- Yerel oyunda sürekli iki bağımsız kamera kullan. Yaklaşınca ekranları birleştirme. Çevrim içi oyunda mevcut kişisel kamera ve oda sözleşmesini koru.
- Kopuk Halat ve kayıtlı ilerlemeyi koru. Bahçeyi önce ayrı seçilebilir, tam oynanabilir bir bölüm olarak geliştir. Bölüm numarasını mevcut menü, sunucu doğrulaması ve kayıt anahtarlarını inceleyerek belirle. Eski kayıtların başka bir bölüme açılmasına izin verme.
- Ücretli araç, servis veya asset kullanma. Render deploy yapma. Gerçek bir engel yoksa teknik kararları bağımsız al.

## 2. Sanat yönetimi

Onaylanan Köklerin Kalbi görselini temel al. Görsel erişilebilir değilse şu tarifle ilerle. Sabah güneşinin yaprak aralarından süzüldüğü yaşlı bir bahçe, ortada kökleri dereyi yaran anıtsal bir ağaç, solda bambu su oluğu, sağda eski pirinç mercek, ortada karşı kıyıya kıvrılan yapraklı sarmaşık, ileride kesik kütük ve arkada cam sera. Mor yüksükotları, kırmızı gelincikler, yosun ve çiy damlaları ölçeği anlatsın. Bahçe gündelik bir yer gibi tanınsın. Macera hissi oyuncuların bu dünyaya göre küçüklüğünden doğsun.

It Takes Two'yu ölçek, çevresel anlatım, eşli mekanik çeşitliliği ve görsel okunabilirlik için kalite referansı al. Özgün coğrafya, nesneler, rota ve düşman tasarla. Neon portallar, havada asılı taşlar, büyülü saraylar, robot zırhlı hayvanlar, sebepsiz parlayan yüzeyler ve dekoratif dişli yığınları kullanma.

Görseli arka plan yapıp üstünde yürütme. Oyuncu kökün altından geçebilmeli, gövdenin arkasına dolaşabilmeli, üst rotadan başladığı yeri görebilmeli. Her iki kamerada da ön, orta ve uzak plan okunmalı. Sera çatısı ana yön işareti olsun.

## 3. Önce tek bir güçlü oynanış alanı üret

İlk olarak dere kıyısı, oluk, mercek, sarmaşık geçidi ve kütük arenasını tek kesintisiz üç boyutlu sahnede kur. Her iki rolün buraya ulaşmasını, bulmacayı çözmesini ve karşıya geçmesini sağla. Aynı oyun kamerasından ilk ve son sürüm kareleri al. Geometri, aydınlatma, yol okunabilirliği ve hareketli çevre birlikte ikna edici olana kadar bu alanı iyileştir. Sonra aşağıdaki rotayı tamamla. Kullanıcıdan ara onay bekleme.

## 4. Bölüm rotası

1. Devrik saksı. Seraya giden sulama hattı kopmuş. Kırık toprak kap, dökülmüş tohumlar ve ıslak toprakta sürüklenme izleri oyuncuyu dereye götürsün. Oyuncular güvenli bir alanda su yönlendirmeyi ve ısıyla balmumu yumuşatmayı ayrı ayrı öğrensin.
2. Çiy deresi. Gölge veya su rolündeki oyuncu bambu kanalı döndürerek bir karşı ağırlık kabını doldurur. Ateş rolündeki oyuncu merceğin balmumuyla kilitlenmiş yatağını gevşetir ve ışığı hedefe doğrultur. Su ağırlığı makarayı çeker, mandal açılır, önceden gerilmiş yapraklı dal karşı kıyıya uzanır. Görünür halat, menteşe ve ağırlıklar sebep-sonuç ilişkisini anlatsın.
3. Köklerin altı. Biri üst patikadan akışı değiştirirken diğeri alttaki mantar kaplı oyuktan geçer ve dönüş yolunu açar. Birbirlerini kök aralıklarından görebilsinler. Rolleri ikinci geçitte tersine çevir. Bekleyen oyuncuya etkin bir görev ver.
4. Fındık teleferiği. Ceviz kabuğu kabin, bahçe ipi ve tahta mandallarla kısa bir yükseliş tasarla. Oyuncular yük dağılımı ve frenlemeyle sallanmayı kontrol etsin. Yanlış zamanlama güvenli bir alt dala düşürsün. Partner halatı geri çekerek kurtarabilsin.
5. Yağmur baskını. Bahçe sulayıcısı çalışınca dev damlalar, eğilen yapraklar ve yükselen akıntı yeni bir rota oluştursun. Tehlikeyi önce gölge, ses veya yaprak hareketiyle haber ver. Güvenli cepler ve kısa alternatif patikalar ekle.
6. Kesik kütük. Geyik böceğiyle karşılaşma önceki mekanikleri birleştirsin. Sonrasında sera kapısı açılsın. İki oyuncu ağacın üzerinden birlikte geçtikleri rotayı görsün. Kısa bir Türkçe diyalogla bitir.

Her kesitte yön bulma, eylem, sonuç ve başarısızlık sonrası toparlanmayı tasarla. Aynı tuşa basılı tutarak art arda çözülen istasyonlar oluşturma. Başlıca eylemler yönlendirme, dengeleme, bırakma, zamanlama ve birlikte geçiş olsun. Ekrandaki açıklamaları kısa tut. Ana rota için dev görev çemberlerine ihtiyaç bırakma.

## 5. Boss — Kütüğün Bekçisi

Gerçek bir geyik böceğinin altı bacağını, eklemli gövdesini, antenlerini, kıskaçlarını ve koyu kestane kabuğunu incele. Kabukta açıya bağlı yeşil yansımalar, çamur ve ince çizikler kullan. Modeli yeni üret. Önceki boss'un rengini değiştirerek kullanma. Böcek yuvasını koruyor. Hedef onu incitmeden seraya giden yolu açmak.

- İlk evrede antenlerini geriye çeker, gövdesini alçaltır ve düz hücum eder. Oyuncular onu gevşek kabuk parçalarına yönlendirir. Çarpışma yeni siperler ve geçitler açar.
- İkinci evrede kıskaçlarıyla dalları kaldırır. Bir oyuncu oluğu çevirip karşı ağırlığı doldururken diğeri ısıyla reçineli kilidi çözer. Hatalı zamanlama mekanizmayı geri kurar. Savaş baştan başlamaz.
- Finalde biri böceği güvenli yola çekerken diğeri teleferik frenini bırakır. İki oyuncu birlikte dal köprüsünü indirip yuvaya giden geçidi açar. Böcek geri çekilir, oyuncular seraya ulaşır.
- Her saldırıda hazırlık, kaçınma penceresi, temas ve toparlanma ayrı olsun. Görsel saldırı ile gerçek çarpışma alanı eşleşsin. Ekran dışından uyarısız hasar verme. İki oyuncu aynı anda düşerse son güvenli evreyi geri yükle.

## 6. Çevre üretimi ve teknik kalite

- Ana ağacı düz silindirlerle kurma. Dallanan ve incelen kesitler, burulmuş kökler, kabuk yarıkları, oyuklar, kopuk dallar, liken ve gölgeye göre yosun kullan. Kayalar dere yönünde aşınmış, taş dipleri ıslak görünsün.
- Yakın yapraklarda orta damar, kenar kıvrımı, yırtık, böcek izi, kalınlık ve arkadan ışık geçirgenliği üret. Bitkileri nem, eğim ve ışığa göre kümelendir. Rüzgâr kökten uca gecikmeli yayılsın. Üzerine basılan yaprak ağırlıkla eğilip sönümlenerek geri gelsin.
- Suyu akış yönü, sığlık rengi, kırılma hissi, kıyı köpüğü, taş arkası girdapları ve damla halkalarıyla işle. Açılan kanal aşağıdaki su seviyesini gerçekten etkilesin. Ateş ıslak yüzeyi kurutsun, su sıcak parçaya değince kısa buhar çıksın. Etkileşimlerin sınırlarını açık tanımla.
- Ahşapta lif yönünü, pirinçte aşınmış kenarı, camda çevre yansımasını, ipte örgüyü ve toprakta farklı tane boylarını göster. Yakın plandaki ana nesneleri Blender veya özgün prosedürel geometriyle üret. Gerekirse GLB, LOD, doku atlası ve örnekli çizim kullan. Kaynak dosyalarını veya üretim betiklerini tekrar üretilebilir tut.
- Mevcut Three.js ve WebGL2 hattını incele. Güneş yönü tutarlı olsun. Soğuk dolgu, yumuşak temas gölgeleri, kontrollü sis ve sınırlı ışık huzmeleri kullan. Aşırı bloom, her yüzeyde parlaklık ve hareketi gizleyen alan derinliğinden kaçın.
- İki kameranın simülasyonu, gölge haritasını ve statik kaynakları paylaşmasını sağla. Bir kameranın görünürlük veya saydamlık kararı diğerine sızmasın. Kamera arkasına giren yaprakları o görünümde yumuşakça soldur. Dairesel kesik oluşturma.
- Sabit simülasyon adımı, mevcut sunucu otoritesi ve yeniden bağlanma düzenini koru. Görsel parçacıklar oyun durumunu belirlemesin. Hareketli platformlar oyuncuları taşısın. Kayıt, ölüm, rol değişimi ve bağlantı kopmasında puzzle ve boss durumları tutarlı kalsın.
- Yalnız ücretsiz ve ticari kullanıma uygun varlık kullan. Kaynak, üretici, lisans, atıf ve değişiklikleri ASSET_LICENSES.md içinde kaydet. Lisansı doğrulanamayan varlığı kullanma.

## 7. Üretim ve kalite kapıları

Önce mevcut testleri çalıştırıp başlangıç durumunu kaydet. Yeni bölüm için iki rol sırasını, tek oyuncunun ortak kilidi açamamasını, eşzamanlı etkileşimi, yarıda bırakmayı, tekrarı, düşmeyi, kurtarmayı, kayıt dönüşünü, boss evrelerini ve eski kayıtların uyumluluğunu test et.

Gerçek oyun girişinden tek klavyede iki oyuncuyla başlangıçtan seraya kadar kesintisiz geçiş yap. Ardından mümkünse iki ayrı istemciyle oda kurma, rol değişimi, kopma ve yeniden bağlanmayı dene. Test amacıyla konum atlanan sahneleri ayrıca belirt. Bu kareleri kesintisiz oynanış kanıtı olarak kullanma.

İlk görüş, dere, mercek, yaprak köprüsü, kök altı, teleferik, yağmur, üç boss evresi ve sera finalinden oyun içi kareler al. Hareketli bulmaca ve boss için ardışık kareler veya kısa kayıt incele. Her iki ekran yarısında rota, karakter, tehlike ve hedef aynı anda okunabiliyor mu kontrol et. Kaplama tekrarı, havada duran nesne, kamera çarpışması, karakteri örten etiket ve erişilemeyen kontrol noktalarını düzeltip tekrar dene.

Dengeli ve ekonomik profilleri en az 1280×720 ve 1920×1080 çözünürlükte karşılaştır. Donanım, tarayıcı, çözünürlük, ölçüm süresi, kare süresi, çizim çağrıları, üçgenler ve bellek sonuçlarını kaydet. 60 FPS hedeftir. Yazılımsal çizimden gerçek GPU performansı sonucu çıkarma. Uzun oturum ve tekrar yüklemede kaynakların serbest bırakıldığını kontrol et.

## 8. Teslim

Belgelerde önceki işlerin geçmişini koru. Yol haritası, sanat yönetimi, bulmaca tasarımı, teknik kararlar, lisanslar, kalite listesi, performans ve devir kaydını güncelle. Yalnız bu çalışmayla ilgili dosyaları GitHub'a kaydet. Geçici test araçlarını üretime ekleme. Doğrulanmış değişiklikleri mevcut çalışmaları koruyarak main'e aktar, commit ve dosya içeriklerini geri okuyup doğrula. Eksik veya eski kayıtları bozabilecek sürümü varsayılan başlangıç yapma. Render deploy kullanıcıya ait.

Büyük teslim raporunda oynanabilir rotayı, gerçek görüntüleri, test sonuçlarını, ölçülen maliyeti, açık kusurları, commit bağlantısını ve manuel dağıtım durumunu bildir. Konsept görselini oyun görüntüsü olarak sunma. Gerçek bir engel çıkarsa bağımsız işleri tamamla ve hangi doğrulamanın yapılamadığını açıkla.

İlk bahçe bölümü bu kriterleri karşılamadan atölye, sera içi, çatı katı veya başka dünyaların üretimine geçme. Şimdi güncel depoyu incele ve dere kıyısındaki ilk oynanabilir alanı kurmaya başla.
