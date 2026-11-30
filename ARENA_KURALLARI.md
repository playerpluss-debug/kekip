# KEKIP Arena kuralları

Bu belge yeni Arena mini oyunları için geliştirme sözleşmesidir. **Zorunlu kurallar** yeni işleri tarif eder. **Mevcut uygulama** inceleme anındaki davranışı ve farkları belgeler.

## Zorunlu kurallar

### Sunucu otoritesi ve zamanlama

- Sunucu tur içeriğini ve doğru cevabı üretir, fazları yönetir, girdileri doğrular ve puanı hesaplar. İstemciye oyun için gerekli gösterim verisini gönder. Gizli cevap, cevabı yeniden üreten seed veya gizli üretici istemciye aktarılmaz. Tur/maç sonu açıklaması gerekiyorsa cevap, ilgili sunucu fazı kapandıktan sonra yayınlanır.
- Cevap süresini sunucunun saatiyle ve olayın sunucuya ulaştığı anda ölç. İstemciden gelen zaman damgası, tepki süresi veya saat ofseti kabul ya da puan için kullanılmaz. Faz başlangıç zamanı, faz süresi ve cevap penceresinin bitişi sunucudan gelir. İstemci bunlarla sadece gösterimi senkronlar.
- Ağ toleransı küçük, sabit ve tüm oyuncular için aynı olmalı. Onaylanan toleransı faz/cevap protokolüne ve sınır testlerine yaz. Etkin son kabul anına ulaşıldığında ve sonrasında gelen cevapları yok say. İstemci bildirimi veya bağlantı gecikmesi pencereyi uzatmaz.

### Hile önleme ve puan

- Varsayılan kural hesap başına turda tek geçerli cevap. Çok girdili bir oyun gerekirse faz başına izin verilen eylemleri ve sınırlarını tasarımda açıkça tanımla.
- Aktif soketi, oda üyeliğini, tur numarasını, fazı ve daha önceki cevabı doğrula. Payload alanlarını, tiplerini, sayısal aralıklarını, uzunluk ve toplam boyutunu sınırla. Olaylara hız sınırı uygula.
- İnsan için imkânsız süreleri oyun tasarımında ölçülebilir bir alt eşikle tanımla. Bu girdileri reddet ve sınırlı logla. Oturum çerezi ve gizli cevap loga yazılmaz.
- Tüm oyuncular aynı tur içeriğini ortak sunucu takviminde görür. Doğruluk ana puandır. Hız bonusu ikincildir ve doğru cevaplar arasında uygulanır. Eşit zaman ve puan için tur ile maç beraberliği kurallarını tasarımda açıkça yaz. Paylaşılan puan hattına uyan oyunlar mevcut sıralama kuralını devralabilir.

### Bağlantı ve ödüller

- Kopup dönen hesabı mevcut tur/faza, son tarihe ve daha önce kaydedilmiş cevabına göre senkronla. Yeniden bağlantı ikinci cevap, ikinci koltuk veya yeniden başlayan süre sağlamaz. Aynı hesabın iki sekmeden katılımında mevcut koltuk kurallarını uygula.
- Ayrılma ve kopma süresinin dolması oyuncunun yenilgiden kaçmasına veya başka oyuncuların kazanılmış sonucunu silmesine izin vermemeli. Hükmen sonuç ve ödül uygunluğu tasarımda tanımlanıp test edilir.
- XP, KC, görev, rozet ve maç kartı yalnızca doğrulanmış sunucu sonuçlarından türetilir. Sonuç paketinde istemciden alınan skor kullanılmaz. Arena mini oyunları mevcut `arena` maç kaydına katılır. Normal kayıt yolunu, İstanbul saatine göre günlük maç KC tavanını ve tekrar denemede aynı maç kimliğiyle idempotent kaydı koru.

### Arayüz, performans ve telif

- Mevcut mor Arena temasını ve bileşen dilini kullan. Metinler Türkçe, yerleşim mobil öncelikli, dokunma hedefleri en az 44 × 44 CSS piksel olmalı. Oyun fare olmadan klavyeyle oynanabilmeli.
- `aria-live` ile anlamlı süre eşiklerini, fazı ve sonucu duyur. Her animasyon karesini duyurma. `prefers-reduced-motion` için sade bir gösterim sun. Renkteki fark tek ipucu olmasın. Desen, şekil veya simge gibi renk körü dostu ek ipucu ekle.
- Ek kütüphane ekleme. Animasyonlarda yalnızca `transform` ve `opacity` kullan. Sekme gizlenince görsel zamanlayıcıları ve animasyon döngülerini durdur. Sekme açılınca mevcut sunucu fazından devam et.
- Şekiller, ikonlar ve metinler özgün olmalı. Başka oyun veya markalardan görsel kopyalama.

### Test ve rapor

- Saf üretim, faz geçişi, doğrulama ve puan fonksiyonlarını `node:test` ile test et. En az iki oyuncuyla sahte soket simülasyonu kur. Başlatma yetkisi, aynı içerik, süre sınırı/tolerans, imkânsız süre, ikinci cevap, hız sınırı, beraberlik, kopma/geri dönme, ayrılma ve çift sekmeyi doğrula.
- Her fazdaki `arena:state` ve `arena:action` ACK verisini inceleyen regresyon testi ekle. Cevap anahtarı, seed ve gizli üretim verisi yayınlanmamalı. İstemci paketinde gizli üretici bulunmamalı. Kayıt uygunsa tekrar denemenin ödülü çoğaltmadığını ve günlük tavanın korunduğunu doğrula.
- Masaüstü ve mobilde klavye, dokunma, azaltılmış hareket, gizli sekmeden dönüş ve konsolu kontrol et. Her görev sonunda değişen dosyaları, yeni olayları, migrasyonları, ortam değişkenlerini, test sonuçlarını, bilinen sınırları ve tamamlanamayan işleri raporla.

## Mevcut uygulama

### Dosya haritası ve akış

| Dosya | Sorumluluk |
| --- | --- |
| [arena-games.js](arena-games.js) | `gameOptions` ve ondan türeyen `gameModes`, karıştırma ve maç listesi, özel tur verisi üretimi, faz ilerletme, güvenli gösterim amaçlı oyuncu görünümü, cevap işleme ve puan. |
| [arena.js](arena.js) | Socket.IO `/arena`, oturum ve üyelik, oda sahibi, maç/tur döngüsü, eşitlik ve sonuç kaydı kuyruğu. Odalar ve kuyruk süreç belleğinde. |
| [server.js](server.js) | Arena bağlama, ortak açık oda keşfi, parti rezervasyonu, hesap/oturum iptali ve ayrı lobi ses bağlantısı. |
| [public/arena.html](public/arena.html), [public/arena-client.js](public/arena-client.js), [public/arena.css](public/arena.css) | Lobi, sunucudan gelen oyun seçici, tur görünümleri, giriş, istemci saat ofseti, sonuç ve stiller. Maç kartı bildirimi [public/match-cards.js](public/match-cards.js) ile birleşir. |
| [accounts.js](accounts.js), [match-cards.js](match-cards.js), [public/stats.html](public/stats.html) | Sonuç, ekonomi ve hesap ilerlemesi, maç kartları, tüm zamanlar ve dönemsel liderlik tablosu. |

Mevcut kayıt `reflex`, `color`, `length`, `cups`, `timing` oyunlarını içerir. Oda sahibi lobide sunucunun sunduğu listeden en az bir oyun seçer. Normal yeni odada hepsi seçilidir. Maç için 2–8 oyuncu vardır ve başlatırken tüm koltuklar çevrimiçi olmalıdır. Tur sayısı varsayılan 6, oyun seçimi değişince `max(6, seçili oyun sayısı)`. `buildPlaylist` seçili oyunları karıştırarak turlara dağıtır, sonra tur listesini karıştırır.

Oda akışı `lobby → round → summary → sonraki round veya final → lobby`. `attachArena` 40 ms aralıkla `update` çalıştırır. Cevap penceresinin bitiminde veya pencere en az 200 ms açık kaldıktan sonra tüm koltuklar cevapladıysa `settleRound` çalışır. Tur özeti 3,5 saniye, maç sonu 9 saniye gösterilir. Tüm mevcut oyunlar kendi puanlama kurallarını kullanır. Tam Zamanında puanı hedefe mutlak uzaklığa göre hesaplanır. Aynı ölçüm aynı puanı, aynı maç toplamı aynı sırayı alır. Birincilik paylaşılıyorsa tek kazanan kaydedilmez.

### Socket.IO sözleşmesi

| Yön | Olay | Görev |
| --- | --- | --- |
| İstemci → `/arena` | `arena:create`, `arena:join`, `arena:resume` | Görünürlükle oda açma, kodla katılma, hesabın koltuğunu geri alma. |
| İstemci → `/arena` | `arena:games`, `arena:start` | Oda sahibinin lobide oyun seçmesi ve maçı başlatması. |
| İstemci → `/arena` | `arena:action`, `arena:leave` | Aktif tur girdisi (`round`, oyuna göre `choice`, Refleks için `signal` (yeşil öncesi null veya yeşil sinyalde yayınlanan tur belirteci)), odadan ayrılma. |
| `/arena` → istemci | `arena:state`, `arena:card` | Oyuncuya özel anlık oda/faz durumu, kaydedilen maç kartı için `matchId`. |
| Socket.IO yaşam döngüsü | `connect`, `connect_error`, `disconnect` | Yeniden bağlantıda davetle katılma veya `resume`, bağlantı durumu. |
| Ayrı yüzeyler | Ana namespace `listPublicRooms`, `/lobby-voice`, parti servisi | Oda dizini, lobiye yetkili ses bağlantısı ve özel parti koltuğu rezervasyonu. |

İstemci komutları ACK kullanır. Arena nesne tipi kontrolü ve soket başına 15 olay/s sınırı uygular. Socket.IO ortak mesaj tavanı 64 KiB. Aktif koltuk hesap kimliğiyle eşlenir ve başka bağlı soket aynı koltuğu alamaz. Kopunca 90 saniye koltuk korunur ve maç saati işler. `resume` aynı tur görünümünü ve varsa kendi cevabını yayınlar. Manuel ayrılma/süre aşımı koltuğu kaldırır, ev sahipliği aktarılabilir. Aktif maçta iki oyuncunun altına düşülürse sonuç iptal edilir. Bu mevcut davranış, yeni oyunlar için zorunlu hükmen yenilgi kuralını tek başına sağlamaz. Süreç yeniden başlarsa Arena odaları ve bekleyen kayıt kuyruğu geri yüklenmez.

### Referans faz akışı — Bardak Altında

1. `openRound` sunucuda beş bardaktan topun başladığı konumu ve on hareketi üretir. Son bardak `round.odd` olarak sunucuda saklanır.
2. `prepare` 2 saniye sonra `preview` olur. Önizlemede 800 ms boyunca topun başlangıç konumu gösterilir.
3. `mix` fazı 300 ms kapatma, sunucunun zamanlanmış on hareketi ve 180 ms bitiş aralığından oluşur. Hareketler yalnızca oynanmış ve en fazla 900 ms içinde başlayacak hareketlerden oluşan artan bir önek olarak yayınlanır; kapatma sonrasında başlangıç konumu gönderilmez. İstemci `coverStartsAt` ve `mixStartsAt` üzerinden hareketi çizer; karıştırma boyunca tek bir monoton animasyon saati kullanır. Hareket akışı güncellemeleri oyuncu arayüzünü tekrar çizmez. 900 ms ön tampon gecikmeye tolerans sağlar ancak bağlantı kopmalarını garantiyle önleyemez.
4. `lit` başlayınca oyuncu beş bardaktan birini seçer. Sunucu, cevap penceresini 3 saniye olarak uygular ve oyuncunun ilk geçerli seçimini alır.
5. `summary` aşamasında sunucu doğru bardağı ve tur puanlarını yayınlar. Doğru cevap 95 temel puan ve kalan cevap süresine göre yuvarlanan 0–5 hız bonusu alır; yanlış veya boş cevap 0 puandır. Eşit puanlar eşit kabul edilir. Sunucu istemci tepki süresini kabul etmez. Aşamalı yayın gelecekteki hareketleri erkenden açıklamaz ancak izlenen hareketlerden otomatik çözüm üretimini tamamen önleyemez.

### Kayıt, XP, KC, görevler ve liderlik

- `finish` iptal edilmemiş maçlarda en az dört `hit` yapan en az iki oyuncu varsa, uygun oyuncular için `{complete, win, score, rounds, modes}` üretir. Burada `rounds` doğru/isabetli tur sayısıdır. Kuyruk `recordGameResults('arena', matchId, rows, null, true)` çağırır. Hatalar 5 saniye arayla, en çok 5 dakika boyunca yeniden denenir.
- `recordGameResults` hesapları işlem içinde kilitler. `kekip_game_results` anahtarı `(game, match_id, account_id)` ve `ON CONFLICT DO NOTHING` sayesinde yalnızca ilk kayıt ödül üretir. Tamamlanmış Arena maçı için 5 KC, ortak günlük maç tavanı 100 KC ve uygun maç kartı uygulanır.
- `accountProgress` tamamlanmış Arena maçı başına 20 XP, galibiyet başına ek 10 XP verir. Arena sonuçları mevcut görev sorgusunun oyun listesinde ve doğrudan maç sayan genel rozetlerin sayaçlarında yer almıyor. Arena XP’si genel seviyeyi yükseltebildiği için seviye rozetlerini dolaylı etkileyebilir.
- `leaderboardStats` ve dönemsel toplama tamamlanmış Arena maçları ve galibiyetleri okur. `public/stats.html` Arena maç/galibiyet metriklerini ve genel XP’yi gösterir. Yeni mini oyun varsayılan olarak ortak Arena istatistiğine katılır.

### Mevcut yardımcılar ve bilinen farklar

- Faz zamanlayıcısı `arena.js/update` ve `arena-games.js/advanceRound`. Tur girişinde ve özette `publish` ile server saatli durum gönderilir.
- Rastgelelik üretimde `node:crypto.randomInt`. `attachArena` ve oyun fonksiyonları dışarıdan `random` kabul eder. Testte deterministik işlev enjekte edilebilir. Üretimde ortak bir seed’li jeneratör bulunmuyor. Şimdilik gereken mekanizma doğrudan sunucu rastgeleliği ve deterministik test enjeksiyonu.
- Puan ve cevap yardımcıları `registerPress`, `settleRound`, maç sıralaması `finish`. Yalnızca yeni tasarım mevcut puan hattıyla karşılanamıyorsa oyun başına küçük bir genişletme düşün.
- Refleks Core 2.0: 2 saniye hazırlık, 1,4–5,5 saniye gizli bekleme, en fazla iki adet 260 ms kırmızı/sarı sahte sinyal, 1,5 saniye cevap süresi. Yeşil sinyal ve özel tur belirteci birlikte açılır. İstemci süre bildirmez; sunucu alım anını ölçer. Null sinyal veya geçerli belirteçle 80 ms altı erken tepki sayılır. Puan en fazla 100: 80–20 temel performans puanı (200 ms ve altı 80, 1500 ms sınırında 20, arası doğrusal yuvarlama) + en hızlı geçerli tepkiye göre 0–20 bonus (500 ms farkta sıfır, arası doğrusal yuvarlama). Eşit tepki eşit puan alır. Erken/boş 0. Dereceler S ≤250, A ≤350, B ≤500, C ≤750, D >750 ms; bunlar oyun içi eşiklerdir, klinik ölçüm değildir. Ağ gecikmesi ölçüme dahildir; otomasyonu tamamen önlemez.
- Mevcut genel `startsAt` ve `endsAt` ile oyuna özgü alanlar tüm hazırlık/önizleme fazlarını aynı biçimde tarif etmez. Yeni oyun kendi zaman bilgisini açıkça eklemeli. Şu an istemcide 100 ms çizim döngüsü ve gerektiğinde animasyon karesi var. Yeni oyun görünürlük durdurmasını açıkça uygulamalı.

## Yeni mini oyun ekleme sırası

1. Önce faz tablosunu, açık/gizli alanları, kabul penceresini, ağ toleransını, minimum süreyi, skor eşitliğini ve hükmen sonucu yaz. Belirsiz oyun kararları için onay al.
2. `arena-games.js/gameOptions` içine sabit oyun kimliği ve Türkçe etiketi ekle. Oyun sayısı varsayılan tur sayısını geçiyorsa `arena.js` içindeki normal ve parti oda varsayılanlarıyla `arena:games` hesabını birlikte kontrol et.
3. `arena-games.js` içinde `openRound` ve `advanceRound` aşamalarını tanımla. `visibleRound` ve `visiblePress` içine faza göre izin verilen alanları açıkça ekle. `registerPress` ile mevcut `arena:action` sözleşmesini kullan, gerekiyorsa yalnız o oyuna özel giriş alanını doğrula. Puanı `settleRound` hattından geçir. `arena.js/state` özet ifşasını ancak cevap kapanınca ve tasarım gerektiriyorsa ekle.
4. `public/arena.html` içinde semantik oyun alanını, `public/arena-client.js` içinde çizimi, klavye/dokunma girdisini ve faz senkronunu, `public/arena.css` içinde gerekli responsive ve hareket stillerini ekle. Değişen CSS/JS bağlantılarına uygun önbellek sürümü uygula. Oyun seçici etiketi mevcut sunucu kaydından gelir.
5. Ortak `recordGameResults('arena', …)` yolunu kullan. Yeni mini oyun ayrı oyun türü, tablo, ortam değişkeni veya olay gerektirmezse ekleme. Yeni görev/rozet ya da mini oyuna özel liderlik metriği istenirse bunu ayrı, onaylı bir veri sözleşmesi olarak ele al.
6. Saf fonksiyonlar için örneğin `tests/arena-games.test.js`, namespace simülasyonu için `tests/arena.test.js` ekle veya varsa genişlet. Sahte saat, rastgelelik ve soketlerle maç, sonuç kaydı ve faz başına bilgi sızıntısını sınat. Mevcut `tests/mini-updates-qa.cjs` lobi ve arayüz duman kontrollerini genişletmek için kullanılabilir.

Bu inceleme için migrasyon, yeni Socket.IO olayı, ortam değişkeni veya yeni yardımcı gerekmiyor.

## Sayı Hafızası uygulama sözleşmesi

- Sayı Hafızası seçilirse oyun üç kez oynanır. Cevap süresi her tur 10 saniyedir. İlk sayı 7 hanelidir ve sonraki iki oyunda 8 ve 9 haneye çıkar. Lobide süre ve tur ayarı yoktur. Karma maçta seçilen her diğer oyuna en az bir tur ayrılır.
- Hazırlık 2 saniye. Sayı gösterimi her tur 3 saniye. Sunucu aynı sayıyı `preview` fazında gönderir. `lit` fazında yalnızca süre bilgisi ve oyuncunun cevap alındı işareti gider. Sayı ve oyuncu cevapları yalnızca kapanmış turun 3,5 saniyelik özetinde açıklanır.
- `arena:action` sayıyı `answer` alanında tam uzunlukta ASCII rakam dizisi olarak alır. Baştaki sıfırlar anlamlıdır. En erken kabul zamanı cevap başlangıcından `120 × hane` ms sonradır. Görünen süre sonuna 100 ms sabit ağ toleransı eklenir ve bu etkin sınırda cevap reddedilir. Toleransta hız bonusu yoktur.
- Tur başına en fazla 100 puan. Doğru yerdeki hanelerin oranı 95 temel puan üzerinden aşağı yuvarlanır. Tam doğru cevap, en erken geçerli cevap zamanı ile görünen süre sonu arasındaki kalan süre oranına göre 0–5 hız bonusu alır (en yakın tam sayıya yuvarlanır). Kısmi cevap hız bonusu almaz. Eşit maç toplamları aynı sırayı paylaşır.
- Sayı Hafızası içeren maçtan ayrılma veya koltuk süresinin dolması hükmen mağlubiyet kaydı bırakır. Ayrılan oyuncuya maç ödülü verilmez. Sadece Sayı Hafızası oynanırsa üç, karma maçta dört isabetli tur barajına erişmiş en az iki katılımcı varsa kalan uygun oyuncular mevcut Arena kayıt yolundan ödül alabilir.

### Renk Farkı — Color Core 2.0

Uzman modu: 3×3 panel, 9 kare, 2 saniye hazırlık ve 4 saniye tek seçim penceresi. Sunucu dinamik OKLab renkleri oluşturup sRGB'ye çevirir; 0,045–0,055 açıklık farkı hedeflenir (Core 2.3.1, oyuncu geri bildirimi sonrası görünürlük düzeltmesi). Ekran ayarı ve renk algısı nedeniyle gerçek zorluk değişebilir. Sekiz renk aynı, biri farklıdır. Hazırlıkta palet gönderilmez; doğru konum özetten önce ayrı bir alan olarak gönderilmez. Renklerden cevabı programlı çıkarmak mümkündür, bu mekanizma tam hile koruması değildir. İstemciden süre kabul edilmez. Doğru cevap 95 + kalan süreye göre yuvarlanan 0–5 hız bonusu, yanlış/boş 0 puan. Sonuçta doğru ve yanlış seçim simgelerle belirtilir; renk algısına dayalı aktif bulmaca için ayrı erişilebilir mod henüz yoktur.

Color Core 2.1: Aktif fazda dokuz renk kodu yerine tek, kayıpsız 24×24 sRGB PNG atlası gönderilir. İstemci dokuz kareyi aynı atlasın bölgeleriyle gösterir; sonuçta da aynı atlas korunur. 120 ms altı cevap tur hakkını tüketir ve 0 puan alır. Bu eşik insan tepkisi için kesin bir bilimsel sınır değil, oyun içi kuraldır. Görsel piksel analizi veya gecikmeli bot hâlâ mümkündür. Core 2.3.2 itibarıyla 4 saniyelik pencere kullanılır; 95+5 puanlama korunur.

### Hedef Boyu — Length Core 2.0

3B görünümlü, aynı SVG ölçeğinde dört seçenek; 2 saniye hazırlık, 2 saniye örnek, 5 saniye tek seçim. Hedef 48–72 ölçek birimi; seçenek farkları ± yönünde -5, -3, 0, +4 birim. Hedef aktif fazda gösterilmez, sonuçta aynı ölçekte tekrar gösterilir. Aktif cevap onayı doğru/yanlış bilgisini içermez. Dinamik fark üretimi, 95+5 puanlama ve ek hile koruması 2.1 aşamasına bırakılmıştır.

Length Core 2.1: Dört uzunluk artan sırada 3–5 rastgele birim aralıklarla üretilir. Hedef bu dört değer arasından bağımsız seçilir ve seçenekler karıştırılır. Hedef ile cevaplar ayrı kayıpsız PNG olarak yalnızca ilgili fazda gönderilir; ham sayısal ölçüler istemciye gönderilmez. Aynı 300×42 piksel ölçeği kullanılır. Piksel analiziyle cevap bulma hâlâ mümkündür. İstemciden süre kabul edilmez; 120 ms altı seçim hakkını tüketir ve 0 puan alır. Doğru cevap 95 + yuvarlanan 0–5 hız bonusu, yanlış/boş 0. 2 saniye gösterim ve 5 saniye cevap korunur.

Length Core 2.2: Hazırlık, örnek, cevap fazı ve cevap kaydı için kısa tarafsız sesler; doğru/yanlış/erken/boş sonuç sesleri yalnızca özet fazında. Sonuçta hedefin ve doğru seçeneğin çerçevesi yeşil, yanlış seçimin çerçevesi kırmızı; puan kartı görünür. Animasyonlar çubuk uzunluklarını değiştirmez, azaltılmış hareket ayarına uyar. Kurallar değişmez.

Length Core 2.3: Mobilde en az 44 px dokunma yüksekliği, hedef/seçenek için aynı genişlik ve oran, ilk birincil dokunmada gönderim, klavye tıklaması desteği, animasyon karesinde süre çubuğu, dört düğmenin fazlar arasında yeniden kullanılabilmesi. Sunucu kuralları ve süreleri değişmez.

### Tam Zamanında — Timing Core 2.0

Hedef 3–8 saniye, hazırlık ve hedef gösterimi ayrı ayrı 2 saniye, cevap penceresi 10 saniye. Hedef yalnızca gösterim fazında iletilir; aktif fazda arayüzden kaldırılır. Kronometre ilk 750 ms görünür, sonra metni silinir; aktif fazda başka süre göstergesi veya ritmik ipucu yoktur. Cevap onayı süre/hata bilgisi içermez; sonuçta hedef ve gerçek süre açıklanır. Şimdilik mevcut sıralama puanlaması korunur. Hedef ve başlangıç zamanını programlı kaydetmek hâlâ mümkündür.

Timing Core 2.1: Mutlak hata 0–50 ms 100 puan (S); 100 ms 95 (A), 250 ms 80 (B), 500 ms 60 (C), 1000 ms 30 (D), 2000 ms ve üzeri 0 (F). Ara değerler doğrusal hesaplanıp yuvarlanır; 2000 ms altı geçerli durdurmaya en az 1 puan verilir. D derecesi 501–1999 ms aralığını kapsar. Hata 2000 ms ve üzeri yanlış sayılır, ödül uygunluğunda isabet değildir; ölçülen sapma yine sonuçta ve en az sapma istatistiğinde gösterilir. Cevap paketi yalnız tur numarası içerir. Sunucu kendi monoton zamanından ölçer; tek geçerli cevap ve 10 saniye sınırı korunur. Ağ gecikmesi ölçüme dahildir ve programlı zamanlama tamamen önlenemez.

Timing Core 2.2: Hazırlık, hedef gösterimi, başlangıç ve kayıt için tek seferlik kısa sesler. Hedef anında veya kronometre kaybolurken ritmik/görsel ipucu yoktur. Özet fazında S–F derecesi, puan, işaretli erken/geç sapma ve ±2 saniye ölçekli gösterge görünür; uç değerlerde işaret sınırda kalır, gerçek sapma metinde korunur. Sonuç animasyonları azaltılmış hareket tercihini destekler. Puanlama ve süreler değişmez.

Timing Core 2.3: Mobilde kompakt kronometre, dar/yatay ekran sonuç yerleşimi, ilk birincil dokunma ve Enter/boşluk tuşu ile tek gönderim; tekrar tuşları yok sayılır. Yerel kronometre göstergesi performance.now ile monoton ilerler, yeni sunucu durumu göstergede geri sarma oluşturmaz. 750 ms sonunda veya sekme gizlenince kapatılan kronometre aynı turda yeniden açılmaz. Bu yalnızca gösterimi etkiler, sunucu puanı ve süreleri değişmez.

### Memory Core 2.0

Neon hane kartları, hazırlık ve gösterim çubuğu, hane sayacı ve oyun içi sayısal klavye (0–9, temizle, son haneyi sil, açık gönderim). Fiziksel klavye ve baştaki sıfırlar desteklenir. Girdi yalnız aktif cevap fazında kabul edilir; gösterilen sayı kartları faz bitince DOM'dan kaldırılır. Mevcut 7/8/9 hane, 3 saniye gösterim, 10 saniye cevap ve puanlama korunur. Sonuç kartları ve ek hile önlemleri sonraki aşamalardadır.

Memory Core 2.1: Uzman 7–9 haneli sayılarda en fazla iki tekrar, aynı rakam en fazla iki kez, bitişik eşit hane, artan/azalan üçlü ve ABAB örüntüsü yoktur. İlk hane 0 olabilir. Aday seçimi sınırlı ve sunucu tarafında rastgeledir. Cevap yalnız mevcut maçın `matchToken` değeri ve tur numarasıyla kabul edilir; ASCII dışı karakterler (satır sonu dahil) reddedilir. Gönder düğmesi sunucunun en erken kabul anına kadar kilitlidir. Süreler, ağ toleransı ve puanlama korunur. Gösterim sırasında sayı istemciye erişilebilir metin olarak iletildiğinden otomatik okuma tamamen engellenemez.

Memory Core 2.2: Hazırlık, gösterim, cevap başlangıcı ve kayıt için kısa tarafsız sesler. Tur özetinde doğru sayı, kişisel puan, doğru hane sayısı ve her oyuncunun konuma göre yeşil/kırmızı/boş haneleri görünür. Tam doğru, kısmi doğru ve başarısız sonuçlara ayrı sesler verilir. Sonuç animasyonları azaltılmış hareket tercihine uyar. Oyun sırasında doğru/yanlış ipucu verilmez; sunucu süreleri ve puanlama değişmez.

Memory Core 2.3: 7–9 hane tek satırda, dar ekran ve yatay yerleşim, en az 44 px tuş hedefi, birincil dokunmada tek giriş ve klavye/erişilebilir tıklama desteği. Dokunmatik ekranda otomatik sistem klavyesi odağı verilmez. Hane kartları yeniden kullanılır; süre çubukları animasyon karesinde güncellenir, süre dolunca örnek sayı kaldırılır ve aynı turda geri gelmez. Yerel gösterim monoton tahmin kullanır; sunucu kabul zamanı ve puanlama değişmez. Sonuçlarda kendi cevap satırı ilk sıradadır ve diğer oyuncular kaydırılabilir.

### Arena ortak kalite kontrolü

Altı mini oyun seçildiğinde sekiz tur oynanır: Sayı Hafızası üç, diğer oyunların her biri bir tur. Yeni varsayılan mini oyunlar eklendiğinde lobi ve parti tur sayısı ortak matchRoundCount işlevinden hesaplanır. Arena bağımsız GitHub Actions kontrolü, her main güncellemesi ve pull request için motor/oda testlerini Node.js 22 ile çalıştırır. Ödül kayıtları testte sahte hesap servisiyle doğrulanır; canlı veritabanı ve cihaz testi ayrı doğrulama gerektirir.

### Renk Çatışması — Color Conflict Core 2.0

Arena turu beş eşzamanlı sorudan oluşur. 2 saniye hazırlık; 3,5/3/3/2,5/2 saniye cevap ve sorular arasında 350 ms ara. İlk iki soruda 4, sonraki üçünde 6 seçenek; şekil, kelime ve yazı rengi birbirinden farklı, üç kuralın her biri en az bir kez gelir. Daire, kare, üçgen ve altıgen rastgele seçilir. Doğru 19 puan, ilk yarıda doğruya 1 hız puanı; 120 ms altı seçim sıfır puan ve tek hak tüketir. Beş soru en fazla 100 puan; en az üç doğru Arena ödül uygunluğu için bir isabetli tur sayılır. Sunucu süre, maç kimliği ve soru numarasını doğrular; cevap doğruluğu özet öncesi bildirilmez. Görsel veriler istemciye iletildiği için otomasyon tamamen engellenemez. Yeni oyun varsayılan listeye dahil; tüm yedi oyun seçilirse 9 Arena turu.

Color Conflict Core 2.1: Beş soruda üç kural dengeli dağılır (2/2/1), art arda aynı kural gelmez; dört şeklin tamamı görülür ve ardışık şekiller farklıdır. Renk paleti kırmızı/turuncu/sarı ve mavi/mor ayrımı için güncellendi. Her aktif soruda yalnız o soruya ait questionToken yayımlanır; eski veya eksik token, maç ve soru kimliği uyuşmazlığı reddedilir. Süre sonunda şekil, kelime ve renk seçenekleri DOM'dan temizlenir; yeniden bağlantı verilmiş cevabı sıfırlamaz. Süre ve puanlama değişmedi. Aktif sorunun verileri istemcide okunabilir; otomasyon bütünüyle önlenemez.

Color Conflict Core 2.2: Tur sonunda soru bazlı kural, seçilen ve doğru renk, durum ve puan; en uzun doğru seri ve kusursuz 5/5 animasyonu. Hazırlık/soru/kayıt sesleri tarafsız, sonuç sesleri performansa göre farklıdır. Azaltılmış hareket tercihi desteklenir. Sonuç inceleme süresi yalnız Renk Çatışması için 6 saniye; aktif soru süreleri ve puanlama aynı.

Color Conflict Core 2.3: Dört ve altı renk seçenekleri aynı iki satır yüksekliğini kullanır; sorular arası boşlukta panel yerleşimi korunur. 44 px asgari dokunma alanı, yatay ekran için yan yana düzen, süre sonunda gizleme ve yalnız birincil dokunmada seçim. Süre ve puanlama değişmez. Yedi oyunlu dokuz turluk karma maç, toplam puan ve tekil ödül kaydı regresyon testi eklendi.

Color Conflict 2.3.1: SVG görünürlüğü HTML hidden özelliğiyle değil gerçek hidden niteliğiyle yönetilir. Renk seçenekleri ortak tema arka planlarından izole edilir. Chromium üzerinde gerçek HTML/CSS ve istemciyi kullanan, sahte socket verileriyle 5 sorunun görünürlüğünü masaüstü ve mobil ölçülerde denetleyen regresyon testi eklendi.

Color Conflict 2.3.2: Oyuncu testi geri bildirimiyle her soruya 500 ms eklendi (3,5 / 3 / 3 / 2,5 / 2 saniye). Kelime anlamı komutu “KELİME NE DİYOR?”, mürekkep rengi komutu “HARFLER NE RENK?” olarak ayrıldı. Şekil komutu, seçenek sayısı, 19+1 puanlama formülü ve 350 ms ara korunur.

Yeni lobi varsayılanı: Sayı Hafızası dahil katalogdaki yedi mini oyunun tümü seçili açılır (9 tur). Normal ve parti odaları aynı varsayılanı kullanır. Oda sahibi oyunları yine seçip çıkarabilir; Sayı Hafızası çıkarılırsa altı oyun ve altı tur kalır.

### Değişen Şeyi Bul — Change Detect Core 2.0

40 farklı özgün SVG nesnesinden dokuz benzersiz nesne. 2 sn hazırlık, 4 sn ilk görüntü, 500 ms boş geçiş, 4 sn ikinci görüntü; yalnız bir nesne başka bir nesneyle değişir. Doğru seçim 95+5 hız puanı, yanlış/120 ms altı/boş 0. Sunucu tek cevap, maç ve tur tokenı ile süreyi doğrular. Cevap öncesi yalnız aktif ekran yayımlanır; sonuçta iki nesne ve doğru konum açıklanır. Aktif ekranları kaydeden otomasyon engellenemez. Yeni lobiler sekiz oyun seçili, 10 tur. Renk/yön/boyut/detay değişimleri 2.1 aşamasına bırakıldı.

Change Detect Core 2.1: Beş değişim türü eşit olasılıklı. Dokuz karttan yalnız bir kartın tek özelliği değişir. Altı renk, asimetrik nesnelerde 90° yön adımları, iki boyut (73% ve 95%) ve yuvarlak/elmas köşe işareti kullanılır. Değişim türü önceden açıklanmaz. Süreler ve puan aynı. Tarayıcı regresyonuna beş türün tek kartı değiştirdiği kontroller eklendi.

Change Detect Core 2.2: Tur sonunda değişen nesnenin önce/sonra görseli, değişim türü ve özelliği, toplam/hız puanı, tepki süresi ve yanlış seçimin konumu gösterilir. Seçim işareti tarafsız, sonuç sesleri performansa bağlıdır; doğru kart animasyonu ve azaltılmış hareket desteği eklendi. Yalnız Change Detect sonuç süresi 5 saniye; aktif süreler ve puanlama değişmedi. Masaüstü/mobil tarayıcı regresyonuna sonuç kartı ve benzersiz SVG gradyan kimlikleri eklendi.

Change Detect Core 2.3: Sabit dokuz kart geometrisi, 44 px asgari dokunma hedefleri, kompakt 320 px ve yatay mobil düzeni, tekil DOM temizliği ve süresi dolan/tekrar eden cevap kontrolü. Sekiz oyunlu 10 turluk karma maç ve yeniden bağlanma regresyonları; tarayıcı testleri 1280, 390, 320 ve yatay 844 px ölçülerinde kart boyutlarını da doğrular. Oyun süreleri ve puanlama korunur.

Change Detect Core 2.3.1: Oyuncu geri bildirimi üzerine 3×3 dokuz nesne yerine 3×2 altı nesne kullanılır. Beş değişim türü, tek doğru nesne, hazırlık/görüntü/cevap süreleri ve puanlama aynı kalır. Sunucu yalnız 0–5 arası seçimleri kabul eder; tarayıcı ve motor testleri yeni düzeni kapsar.

Change Detect Core 2.3.2: Oyuncu geri bildirimiyle boyut değişimi ve rastgele küçük/büyük nesne ölçeği kaldırıldı. Tüm nesneler sabit %95 ölçekli; nesne, renk, yön, detay değişimleri eşit olasılıkla seçilir. Altı kart, süreler ve puanlama korunur.

Change Detect Core 2.3.3: Köşe işaretleri (elmas/yuvarlak) ve detay değişimi tamamen kaldırıldı. Nesne, renk ve yön değişimleri eşit olasılıkla seçilir; altı nesne, sabit ölçek, süre ve puanlama korunur.

### Hedef Avı — Target Hunt Core 2.0

2 sn hazırlık, 5 dalga (1800/1700/1600/1500/1400 ms), aralarda 300 ms. Her dalgada 3×3 alanda bir yeşil hedef ve iki kırmızı tuzak; hedef konumu üst üste aynı olmaz. Dalga başına tek seçim; doğru 19+1 hız puanı, tuzak/boş/120 ms altı sıfır. En az üç doğru ödül uygunluğu için isabetli tur sayılır. Sunucu maç/dalga kimliği ve süreyi doğrular. Hedef koordinatları görsel veri olarak istemciye gönderilir; otomasyon tamamen engellenemez. Tüm dokuz oyun varsayılan seçili, 11 tur.

Target Hunt Core 2.1: İlk iki dalga sabit; son üç dalgadan rastgele seçilen iki dalgada hedef pencerenin ortasında bir kez boş bir kareye geçer, tuzaklar sabit kalır. Hareket sunucuda gerçekleşir ve yeni konum için token yenilenir; önceki cevap korunur, eski token reddedilir. Yeni konum 120 ms erken cevap eşiğine tabidir. Dalga süreleri, 3×3 düzen ve puanlama değişmedi. Yeni konum önceden gönderilmez.

Target Hunt Core 2.2: Sunucu cevabı yalnız ilgili oyuncuya isabet/tuzak/erken bilgisiyle döndürür. Beş dalga ilerleme göstergesi, seçim animasyonu, tekil ses geri bildirimi ve sonuçta dalga başına puan/tepki süresi eklenir. Sonuç ekranı 6 saniye; aktif süreler ve puanlama korunur.

Target Hunt Core 2.3: Yeniden bağlanmada önceki dalgaların oyuncuya özel sonuçları sunucudan geri yüklenir; seçim kilidi korunur. Sabit 44 px asgari dokunma hedefi, dar ekran ve yatay düzen iyileştirildi. Dokuz oyunlu 11 turluk karma maç ve yeniden bağlanma regresyonları; dört ekran ölçüsünde hedef hareketi, dokunma alanı, isabet ve sonuç görünümü tarayıcı testi eklendi. Oyun süreleri ve puanlama aynı.

Target Hunt Core 3.0: Eski 3×3 beş dalga sistemi kaldırıldı. 15 saniyelik serbest neon hedef yarışı; her oyuncu aynı sunucu üretimli hedef dizisini kendi hızında ilerletir. Her dört hedeften birinde tuzak; isabet 3 puan, 5+ kombo 4 puan, tuzak komboyu sıfırlar. Arena puanı 100 ile sınırlı; isabet sayısı ayrı tutulur. Sunucu tek kullanımlık hedef tokenı ve 120 ms alt sınırla doğrular. Koordinatları okuyan otomasyon tamamen engellenemez. Canlı rakip skorları ve sonuç istatistikleri eklenir.

Target Rush 3.1: normalize edilmiş hedef yarıçapı üzerinden dış halka 2, iyi isabet 3, merkez (%28 yarıçap) 4 puan; 400 ms ve altı +1, 5+ kombo +1. Sunucu gelen koordinatların sonlu ve birim daire içinde olduğunu doğrular, puanı kendisi hesaplar; istemci koordinatlarının fiziksel dokunuştan geldiği kesin doğrulanamaz. Klavye erişimi dış halka puanı kullanır. Hedef doğuşu, nabız, isabet halkası, parçacıklar, kayan puan ve kombo/puan animasyonları eklendi. 100 puan sınırı korunur.

Target Rush 3.1.1: pointerdown anında hedef ve tuzaklar kaldırılır, yerel isabet halkası/parçacık/ses oynatılır. Puan yalnız sunucu onayıyla güncellenir; aynı token yeni durum gelene kadar kilitlidir. Sunucu reddederse hedef yeniden gösterilir. Yeni hedefin konumu sunucu paketine bağlı kalır; ağ gecikmesi tamamen ortadan kalkmaz.

Target Rush 3.1.2: Aktif oyun alanındaki boş tıklama mevcut hedefi tüketir, 0 puan getirir, yanlış ve boş atış sayacını artırır, komboyu sıfırlar. Yeşil dairenin dışı da boş atıştır. Önceki puanlar korunur. Tek token yalnız bir kez işlenir. Hazırlık, ağ onayı bekleme ve bitişte atış kabul edilmez.

Arena Stats Core 1.0: Existing eligible match and forfeit result JSON now includes statsVersion:1 and server-derived modeRounds (game, round number, outcome, points, applicable reaction/error times, counts and sub-question results). Existing reward eligibility, XP/KC, match schema and ranking remain unchanged. Historical results without modeRounds are not reconstructed. Detailed stats are not yet displayed; non-rewarded completed matches need a separate recording path in the next stage.

Arena Stats Core 1.1: Fully settled non-cancelled matches persist metrics for non-rewarded participants with complete:false, statsOnly:true and finished:true. Existing reward eligibility, KC/XP, cards, leaderboard and incomplete/forfeit behavior remain unchanged. Historical results are not backfilled.

Arena Stats 1.2: Authenticated arena-stats endpoint aggregates up to 500 latest records, with 20 recent matches, explicit sample scope and per-mode accuracy, points, timing and combo metrics. Legacy records contribute to match counts but not inferred round metrics. No reward changes.

Arena Daily 1.0: Three deterministic rotating mode challenges per Istanbul day; 1/2/3 successful rounds from finished, non-forfeit persisted matches. Rewards 5/8/12 KC and 10/15/20 XP; existing mission claims and coin ledger ensure atomic single claim. No UI yet.

Arena Premium 1.0: Decorative match/round intro uses the existing server prepare deadline (2 seconds). It is hidden at deadline or any non-prepare phase, does not intercept pointer events, add time or change scoring. Reduced motion supported.

Arena Premium 1.1: Live rank badges use tied competition ranks. On round-to-summary transition only, compare previous and server-confirmed score/rank, show points and upward rank movement, animate roster reorder (reduced motion respected). No scoring or timing changes.

Arena Premium 1.2: Settled personal performance ribbon for all nine modes, elite styling for server-issued S reflex/timing grades, perfect conflict rounds and hunt combo >=10; hunt milestones animate the existing instruction label at confirmed increments of five. No active input overlays or score changes. Reduced motion supported.

Arena Premium 1.3: Avatar podium for non-forfeit players in ranks 1–3, includes all tied players, hides on cancelled matches, uses existing authenticated portrait renderer and fallback initials. Gold crown and staggered reveal; reduced motion supported. Existing result list, reward cards, return deadline and scoring unchanged.

Arena Premium 1.4: Post-match summary shows personal rank/score/successful settled rounds/round accuracy and available timing records. Match star is explicitly most successful rounds among non-forfeit players, shared if tied and omitted on cancelled/zero-success matches. No new rewards or game-state/timing changes.

Arena QA 1.0: Prevent undefined reaction times for successful rounds without a response time (including Hedef Avı), reset roster cache on leave, and anchor daily reset countdown to database time plus client monotonic elapsed time with a bounded retry interval. No scoring or economy changes.

Arena QA 1.1: Compact mobile task/stat controls, sticky dialog header, short landscape layout and podium widths. Regression fixture for normal podium and eight-way tie. Active minigame geometry unchanged.
