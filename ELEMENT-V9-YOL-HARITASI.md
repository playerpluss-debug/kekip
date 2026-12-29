# Element Tapınağı | Kopuk Halat • V9 üretim planı ve uygulama talimatı

29 Aralık 2026 · Başlangıç 2a3132b · Durum **planlandı**. Bu belgenin tamamı geliştirme ajanına tek görev metni olarak verilebilir. İlk uygulama çağrısında P1'i uçtan uca tamamla. Sonraki çağrılarda önce son paket kanıtını ve güncel dalı kontrol et, ilk eksik paketten sürdür.

## Yol ağacı

```mermaid
flowchart TD
 A[P1 İskele ve çift] --> B[P2 Savak ve kazan]
 B --> C[P3 Fener ve kaçış]
 C --> D[P4 Fırtına ve final]
 D --> E[P5 İlk bölüm kabulü]
 E -->|Eksik| F[İlgili paketi düzelt ve tekrar ölç]
 F --> E
 E -->|Geçti| G[Cam Mağara]
 G --> H[Çam Boğazı]
 H --> I[Kırık Mühür]
 I --> J[Gelgit Bekçisi]
 J --> K[Gün Doğumu]
```

Her paket oynanabilir bir teslimdir. Harita, ses, animasyon, iki oyunculu kurallar ve testler aynı pakette ilerler. Sonraki bölgelerin çalışan bağlantılarını açık tut. P5 geçilmeden başka bölüme kapsam ekleme.

## Başlangıç denetimi

- Rapordaki dcc85d9 üzerine iki commit var. #136 hedefi element-v6-04 idi. main 0110cb3 ile yeni uç arasında 52 commit ve sıfır gerilik vardı. Başlangıç kodu main'e ileri sarıldı. Eski devirdeki dal yönergelerini güncel sanma. Bildirilen 213 test geçmiş sonuçtur. İlk iş güncel tabanı çalıştırıp gerçek komut ve sonucu kaydet.
- public/element/v5/story.mjs eski akışları da taşır. Kopuk Halat iç kimliği 12, tide.mjs ile başlar. Yeni kuralları yalnız bu kimliğe bağla. 13 ve sonraki kayıtları, önceki kampanyaları, şehir hesaplarını, mağazayı ve diğer oyunları koru. Bölüm dizisini yeniden numaralama.
- keys.mjs yerelde iki görünüm, çevrim içinde koltuğa özel görünüm üretir. Mesafeye bağlı birleşme ekleme. Varsayılan P1/P2 hareket WASD/oklar, kamera Q-E/virgül-nokta, ortala R/Enter, zıpla Space/sağ Shift, atıl C/K, etkileşim F/L, değişim T/P. İpuçlarını etkin tuş eşlemesinden üret. touch.mjs aynı basma, tutma ve bırakma niyetlerini versin. Odak veya dokunma kaybında takılı giriş bırakma.
- lifeline.mjs suya girişte <8, bağlı çekişte <=8 kullanıyor. Aşamaları ayrı ayrı 4,99/5/5,01/7,99/8/8,01 ile ölç. Tasarım hedefi 5 dahil elle, 8 dahil simit. Mevcut farkı testle doğrulamadan tüm menzilleri değiştirme. İki kişi birden düşerse güvenli ortak dönüş sağla.

## Hikâye ve mekân

Gece ve Gölge sevgili. İlk randevularında birbirlerine söz verdikleri iskeleye yıldönümlerinde dönerler. O gece iki kez çektikleri fener ipi artık kopuktur. Gece hemen tamir etmek ister, Gölge karanlıktan gelen iki kısa çan sesini fark eder. Birlikte verdikleri işarete denizin altında biri cevap vermektedir. Gece acele ettiğinde yardım istemeyi, Gölge şakaya sığındığında korkusunu söylemeyi öğrenir. İsim, bakış, kıyafet ve konuşma koltuğa bağlı kalsın. Element değişince kişilik değişmesin.

İlk kamera kopmuş liflerden sönen kuleye yükselsin, oyuncu hareket edince kontrol hemen devralsın. Gece “İki kere çekince ışık yanardı.” Gölge “Üçüncüde elimi tutmuştun.” Kurtarışta “Bırakmadın.” / “Saymayı bıraktım sadece.” Finalde aynı iki vuruşa mağaradan üçüncü ses gelir. Dilek feneri yakıldıysa sudaki yansıması iki eski baş harfi gösterir. Etkinliği kaçıran da ana ipucunu görür. Bir kere izlenen repliği ölümde tekrarlama. Altyazıya konuşmacı ekle, tehlike uyarısına öncelik ver.

Rota için ilk deneme hedefi 18–25 dakika. Ölçüm yeni oyuncu çiftleriyle yapılacak. Süreyi yavaş yürüyüş veya uzun beklemeyle doldurma. İskelede kuleden yön al, soldaki kayıkhaneden aşağı su kanalına, sağdaki ağ merdiveninden yukarı vincin sırtına ayrıl. Köprüde birleş, fenerin iç ve dış galerilerine tekrar ayrıl. Çöküşle alt rıhtıma dön. Açık denizde geniş ufuktan dar şelale boğazına gir. Her dönüşten önce bir sonraki hedef en az bir görüşte görünsün.

## P1 • İlk randevu iskelesi ve fiziksel temas

**Teslim** Açılıştan karşı kıyıdaki kazana kadar bitmiş sanat kalitesinde oynanabilir örnek. İlk karşılaştırma için mevcut iki kameradan aynı konum, saat, çözünürlük ve grafik ayarında görüntü ve hareket kaydı al.

1. pier-art, coast, dusk ve wharf içinde yakın planda lifleri açılmış örgü halat, aşınmış koçboynuzu, yamalı yelken, tuzlu metal, ıslak tahta ve yosun çizgisi üret. Arka planda kırık mendirek ve dönüşümlü kule ışığı kullan. Tahta ekleri basış yönünü, rüzgârda yatan ağlar atlayış yönünü anlatsın. Silindir ve küpleri çarpışma vekili olarak tut. Görünür ana nesnelerde özgün profil, bağlantı, kullanım izi ve malzeme geçişi iste.
2. İlk ortak iş bir ağ vincini boşaltmak. Su oluğa akış verince ağırlık kovası iner, Ateş reçineli fren pabucunu yumuşatır. İki koşul örtüştüğünde bom döner ve fırlatma alanı açılır. Yanlış sırada kova yavaşça boşalır, fren gıcırdar. Oyuncu ters taraftan dolanıp yeniden deneyebilir. Tek başına bırakılan kol çözümü kilitlemesin. Bom dönerken altındaki oyuncuyu sıkıştırma. Kova seviyesi, fren sıcaklığı ve bom açısı ortak simülasyondan gelsin.
3. launch ve lifeline akışını koru. Taşıyan diz kırıp ağırlığı alır, taşınan inişi seçer. Elin omuzdan ayrıldığı anda atış başlar. Havada bağ gerilir, inişte dizler yük alır. Kısa düşüşte simit suya çarpar, yüzücü yaklaşır ve yakalar, partner geriye yaslanıp çeker. Boş halat sarkar, yükte doğrulur. Başarıda kısa göz teması, kaçırmada kesintisiz yüzme olsun.
4. Yan yol olarak kayıkhanede iki kişilik çan taklidi kur. Biri üç kısa vuruş kaydeder, diğeri tekrarlar, roller döner. Hata yalnız diziyi sıfırlar. İkisi de ayrılınca kapanır. Ödül eski bir fotoğraf ve özel replik. wish etkinliğinin tekneye taşınan ödülünü koru.

**Kabul** İki rol dağılımıyla vinçten köprü girişine ulaş. Yarım bırakma, kol değişimi, düşüş, simidi erken/geç yakalama, kopup dönme ve yan yolu atlamayı dene. Omuz, el ve ayak temasını iki açıdan ağır çekimde incele. Nesne içinden geçen kol, kayan sabit ayak veya görüntüden kaybolan oyuncu varsa düzelt. Bu kesit sanat ve performans referansıdır.

## P2 • İki katlı savak, kazan ve köprü

**Teslim** Mevcut basınç ve iki kilidi üç boyutlu bir akış bulmacasına bağla. Önce güvenli bir yan boruda kuralı göster. Alt kanaldaki oyuncu suyun yolunu görür, üstteki oyuncu tahliye çıkışını ve kilidin dişini görür.

| Etki | Dünyada sonuç | Hata ve telafi |
|---|---|---|
| Ateş tut → bakır genleşir | Sıkışmış vana açılır, metal tıklar ve pim yükselir | Fazla ısıda sigorta buhar salar, akışı kesip soğut |
| Su tut → çark döner | Kanat kovaları dolar, üst platform yükselir | Fazla debi taşma oluğundan görünür, vanayı kıs |
| Sıcak yüzey + su → buhar | Piston köprü yarısını iter, düdük incelir | Erken soğutma basıncı düşürür, ilk mandal korunur |
| Buhar + soğuk cam → yoğuşma | Gizli kanal izi belirir, damlalar doğru kola akar | İz silinirse yeniden üretilebilir |

Ateş önce üst vanayı serbest bırakır. Su alt kanalı seçip partnerini kaldırır. Üst oyuncu karşı ağırlığı ray boyunca iterek aşağıya basamak indirir. İkinci kilitte Su basıncı dengelerken Ateş işaret hizasında mandala basar. Alternatif olarak ikisi yan tahliyeyi açıp daha uzun ama geniş zaman aralıklı yolu kurabilir. İtmede gövde eğimi ve hız yüke bağlı olsun. Ray sınırı ve temas kaybında kutuyu durdur. Oyuncuyu platformun konum farkı kadar taşı.

**Kabul** Her iki çözümü, ters sıra, aşırı ısı, taşma, yarıda ayrılma ve ilk kilitten dönüşü test et. Aynı tuşu sürekli tutarak bütün zincir geçilemesin. İpucu ilk hatada sonucu, tekrarda eksik nedeni göstersin. Sessiz ve renk ayrımı olmadan pim, çark ve buhar yönü okunabilsin.

## P3 • Fenerin iki yüzü ve çöken galeri

**Teslim** optics, relay ve dock üzerinden ışık bulmacasını mekânsal bir iş birliğine dönüştür. İç galerideki oyuncu merceği döndürürken dışarıdaki, ışığın kırıldığı yüzeyi görür. İçerideki kol dış merdiveni de döndürür. Dışarıdaki Su ile camı temizleyince içeride hedef gölgesi görünür. Ateş çerçeveyi kurutup açıyı sabitler. Oyuncular yatay köprüde yer değiştirir. Halka, üçgen, yıldız dizisini kabartma ve farklı seslerle sürdür.

Son ışığı gönderdikten sonra iki oyuncu ayrı yıldızlara koşar. Erken varan tutarak partnerine mevcut 1,5 saniyelik desteği verir. İki hatadan sonra yardımı koru. Başarıda kulenin ışığı sisin içindeki kurtarma teknesini ortaya çıkarır. İlk iki çan vuruşu burada duyulur.

Çıkışta döşeme önce çatlar, toz döker, sonra düşer. Üstteki oyuncu brandayı açarak diğerine iniş sağlar. Aşağıdaki halatı gerdirip partnerine dönüş salıncağı kurar. Salınım düzlemi ankraj ve kalkış yönünden türesin. Bırakmada teğetsel hız korunsun, üst hız sınırlansın. Kaçıran alt ağa düşer. Ortak çekişle tekneyi getir. Tahta kırılma zamanı ve ankraj durumunu sunucu belirlesin, küçük kırıntılar yerel olsun.

**Kabul** Her iki oyuncu önce varabilsin. Merdiven hareketinde sıkışma, çift tetikleme, gecikmeli bırakma ve kamera duvar geçişini dene. Galeride düşüş ışık bulmacasını tekrarlatmasın. Sabit kamera ve düşük efektte çatlak uyarısı görünür kalsın.

## P4 • Açık deniz ve Şamandıra Ustası

**Teslim** sailing, passage, deck-fx ve final kristallerini tek dramatik akışta birleştir. İlk dört geçit öğretir, ortadaki dört rol devrini sınar, son dört daha önce görülen tehlikeleri birleştirir. 3 ve 7'de altın rota, 6 ve 9'da yan rüzgâr, altıncıdan sonra rol değişimi, üç dalga, koruma ve geçit bazlı yardım korunur. Rüzgârı önce yelken dikişi ve köpükten göster. Dümen kolu dönüşe dirensin, yelken gevşeyince kumaş katlansın. Dar kemerle büyük dalganın çelişkili talimatlarını üst üste bindirme.

**Önerilen bölüm boss'u** Şelalede kopuk halatlara dolanmış dev bir liman otomatı. Beşinci bölümdeki Gelgit Bekçisi ayrı kalır. Amaç otomatı serbest bırakmak. Önce mevcut kristal finaliyle karşılaştırmalı prototip yap.

1. Kanca havaya kalkar, gölgesi vuracağı şeridi gösterir. Dümen güvenli hatta girer, yelken hız ayarlar. Kaçış ilk kristali açar. Çarpışmada yalnız saldırıyı tekrarla.
2. Otomat makarayı sarar. Ateş paslı fren halkasını gevşetir, Su ters çarkı döndürür. Bu sırada tekne güvenli girdapta otomatik döner. Aynı oyuncuya eşzamanlı dümen ve nişan yükleme. Kısa buhar püskürmesi ikinci kristali açar.
3. Serbest kalan kol dalga yaratır. İkisi tutunur, ardından dümen yatay ve yelken dikey ışığı hizalar. Üçüncü kristalde iki kısa halat çekişiyle ilk sahnedeki söz tamamlanır. Otomat şelaleyi kaldırır, fotoğraftaki fener mağarada yeniden yanar.

**Kabul** Her evrede hata, kurtarma, yeniden bağlanma ve tekrar deneme yap. Ödül iki kez verilmesin, Cam Mağara yalnız bir kez açılsın. Karşılaşma sadece bekleme veya aynı girişleri tekrarlama ekliyorsa kısalt. Oyun testinde iki oyuncuya anlamlı karar vermiyorsa kristal finalini koru ve kararı kaydet.

## Ortak üretim sözleşmesi

### Hareket ve sanat

- Blender'da karakter boyu, kemik adları, yerel eksenler ve tutacak noktalarını sabitle. Gece ve Gölge'nin tanınan yüz, saç ve kıyafetlerini koru. GLB dışa aktarımından sonra gerçek oyun yükleyicisiyle doğrula. Önce siluet ve ana pozlar, sonra ara pozlar, saç ve kumaşın gecikmeli hareketi, göz kırpma ve ağırlık aktarımı.
- motion, footing, grip ve look akışını ölç. Hız ve yöne göre yürüme/koşma kliplerini aynı basış fazında karıştır. Fren, ters dönüş, sıçrama hazırlığı, havada uzama, sert/yumuşak iniş ve toparlanma ayrı pozlar alsın. Hareket mesafesini simülasyon belirlesin. Kök hareketini iki kez uygulama.
- Temel pozdan sonra bel ve bakış, ardından zemin normali ve ayak sabitleme, son olarak tutamağa sınırlı el IK uygula. Erişim dışındaysa gövdeyi yaklaştır veya tutuşu bırak. Dirsek ters dönmesin. İkili animasyonlar ortak başlangıç zamanı ve yük temas noktası kullansın. Ağ düzeltmesinde tüm klibi yeniden başlatma.
- Kaynaklar [Three.js AnimationAction](https://threejs.org/docs/pages/AnimationAction.html), [CCDIKSolver](https://threejs.org/docs/pages/CCDIKSolver.html). Yerel Three sürümü ve iskelet uyumunu küçük örnekte kontrol et. [Poly Haven](https://polyhaven.com/license) üzerinden uygun ücretsiz varlıkları tek tek doğrula. Blender ve Krita ile özgün üretimi tercih et. Kaynak URL, üretici, lisans, tarih, değişiklik, atıf ve dağıtım iznini varlık listesine yaz. Belirsiz lisanslı içeriği depoya alma.
- İskelede kehribar karşı ışık, savakta soğuk gölge ve sıcak bakır, kulede keskin ışık dilimleri, açık denizde giderek solan ufuk kullan. Ateşte kor ve ısı izi, suda temas köpüğü, buharda akış yönüne açılan hacim hissi ver. Efekt yoğunluğunu görüş başına sınırla. Karanlıkta ve küçük ekranda hedefi siluetle ayır.

### Simülasyon ve ağ

- Yeni dosya önerileri public/element/v5 altında winch.mjs, sluice.mjs, gallery.mjs, keeper.mjs ve ilgili sahne modülleri. Önce mevcut eşdeğeri ara. tideTick üzerinden yalnız etkin bölgeyi ilerlet. Görsel modüllerde oyun kuralı çalıştırma. Her etkileşim için uygunluk, başlatma, tutma, kesme, başarı, güvenli dönüş ve tek seferlik olay tanımla.
- element-v5-live.js ve online.mjs üzerinden aynı zaman adımını ve giriş biçimini koru. İstemci niyet yollar. Sunucu mesafe, rol, sıra ve kilitleri doğrular. Isı, debi, basınç ve gerilimi sınırlı sayısal durumlarla modelle. Görsel akışkan ve ip parçacıkları sonucu belirlemesin. Etkileşimde kurtarma öncelikli olsun. Aynı basış iki nesneyi tetiklemesin.
- Bölge, evre, başlama adımı, sahip, kilitler ve tamamlanan ödülleri anlık duruma dahil et. Olayları oda, deneme ve sıra kimliğiyle tekilleştir. Eski kayıtta eksik alanlara güvenli varsayılan ver. Yeni ara kontrol noktalarını önce oturum içinde tut. Kalıcı biçim değişirse sürümlü okuma ve geri dönüş testi ekle. Yeniden bağlanmada eski sesi veya ödülü oynatma.

### Kamera, arayüz ve ses

Her görünüm için omuz hedefinden kameraya hacimli engel testi uygula. Engel yaklaşınca mesafeyi hızlı azalt, açılınca yavaş uzat. Bir görünümün saydamlaştırması diğerini etkilemesin. Sinematikte iki oyuncunun atlama tercihini işle. Titreme kapalı ve hareket azaltılmış seçenekleri destekle. Etkileşimde tek eylem, partner durumu ve acil uyarıya öncelik ver. Mobilde iki parmakla hareket ve etkileşim, yatay dar ekran, güvenli kenarlar ve yeniden boyutlandırmayı kontrol et. Kontrolcüde iki ayrı cihazın koltuk atamasını değerlendir.

Web Audio içinde yüzey adımları, gerilen halat, su altı filtresi, metal sürtünmesi ve mağara yankısını olaylara bağla. Ortak cihazda aynı sesi iki kez çalma. Özgün müzik için kıyıda sade tema, bulmacada hafif ritim, kaçışta ek vurmalılar ve finalde sakin dönüş planla. Konuşmada müziği kıs. Müzik, efekt ve konuşma seviyeleri bağımsız olsun. Ücretli hizmet kullanma. Seslendirme eksikse altyazı ve beden diliyle sahneyi anlaşılır tut.

## P5 • Kabul, düzeltme ve bölüm standardı

Aşağıdakiler hedef değerlerdir. Ölçülmeyen satırı açık bırak.

| Deneme | Kabul ve kanıt |
|---|---|
| Otomasyon | Mevcut Element testleri ve yeni paket testleri geçer. tide-pilot ile normal, yardım, alternatif rota, başarısızlık ve kurtarma kayıtları alınır. Bot süresi insan süresi yerine kullanılmaz. |
| Gerçek çiftler | En az üç yeni çiftle yönlendirmesiz ilk tur. İkisi de partnerinin neyi değiştirdiğini anlatabilir. Aynı noktada iki çift takılırsa çevresel ipucunu değiştir ve yeni oyuncuyla tekrarla. |
| Tempo | Bölge süreleri, hata, boş bekleme ve rol başına kararları kaydet. 15 saniyeyi aşan zorunlu pasif beklemeyi incele. Yeni içerik ihtiyacını gerçek oynanışa göre belirle. |
| Ağ | İki ayrı istemci, iki oda, koltuk değişimi, 80/180/300 ms gidiş dönüş, değişken gecikme, kesinti ve geri katılım. Ortak kilit, ödül ve bölüm sonu aynı kalır. Odalar birbirini etkilemez. |
| Görsel | İskele, omuz, simit, kazan, kule, çöküş, dalga ve final için aynı açılı önce/sonra görüntüleri ve hareket kaydı. Kayma, kırpılma, ani poz, okunmaz hedef ve boş arka planı ayrı değerlendir. |
| Performans | Referans cihazı ve çözünürlüğü yaz. Masaüstü 1080p iki görünümde hedef 60 FPS, düşük ayarlı fiziksel telefonda 30 FPS. Isınma sonrası p95 kare süresi hedefi 20/40 ms. CPU, GPU, çizim çağrısı, yükleme boyutu ve ağ trafiğini başlangıçla karşılaştır. |
| Dayanıklılık | 30 dakika oturum ve 10 yeniden başlatmada dinleyici, ses, geometri ve doku sayısı sürekli büyümez. Eski kayıt, şehirden giriş/çıkış ve sonraki bölüm geçişi çalışır. |

Darboğazda önce ölç. GPU için uzakta LOD, tekrarlı nesnelerde instancing, gölge ve yansıma bütçesi kullan. CPU için etkin olmayan alanları uyut, parçacıkları havuzla. Bölge çıkışında paylaşılan kaynakların son kullanıcısını kontrol et. Düşük ayar tehlike işaretini silmesin. Hata varsa sabit giriş kaydıyla yeniden üret, en küçük düzeltmeyi yap, ilgili testi ve tam akışı tekrar çalıştır. Kayıt kaybı, ilerleme kilidi, senkron ayrışması ve görünmeyen zorunlu hedef kabulü durdurur.

## Sonraki bölümlere aktarım

P5 kanıtlarını kamera, temas, ışık, iki rolün katkısı, erişilebilirlik, ses ve performans için referans olarak sakla. Her bölüm aynı test tablosundan geçsin. Cam Mağara'da yankı ve kırılma, Çam Boğazı'nda rüzgâr ve esneyen dallar, Kırık Mühür'de farklı zamanlarda çalışan düzenekler, Gelgit Bekçisi'nde öğrenilen becerilerin birleşimi, Gün Doğumu'nda çiftin seçimlerinin karşılığı işlensin. Boss ancak yeni bir ortak karar getiriyorsa kullan.

## Çalışma düzeni

Güncel main ve aktif geliştirme dalını karşılaştır. Önce tamamlanmış işleri bul. Paket başına geliştirme dalı ve izlenebilir commit kullan. Tekrarlı araştırma, gereksiz büyük indirme ve aynı testi sebepsiz çalıştırmaktan kaçın. Küçük adımları içeride takip et. Paket sonunda tek raporda oynanabilir değişiklik, commit/PR, test komutları, ölçüm, görsel kanıt, açık risk ve sıradaki paketi ver. Zaman baskısıyla kabul maddesi atlama. Bu plan gelecekteki main birleşimleri veya Render yayını için otomatik talimat vermez. Manuel yayın hedefi https://kekipcity-temp.onrender.com.
