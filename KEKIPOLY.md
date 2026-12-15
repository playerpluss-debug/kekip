# KEKIPOLY 2.0 · Taç Yarışı

## KEKIPOLY 3.2 · Rota inceleme ve gezgin tüccar — teknik kabul · 15 Aralık 2026

- [x] `v82`: gerçek taç durakları, yürüyüş grafiğinden adım sayısı (isteğe bağlı ücretli geçişler hariç), her iki zar rotasının tamamı, dar ışıklı rota çizgileri ve 3B yön işaretleri. Serbest orbit/zoom, taç ve yollar/rotalara yaklaş; sunucu otoriteli seçim, varsayılan yol ve süre korunur. `b38f00a` eksik DOM montajını düzeltti; portre kamera sınırları ve çıkışta normal kamera ayarları geri yüklenir.
- [x] Mor-altın tüccar, on özgün katmanlı SVG kabartma simge (3B görünüm, harici model değil), kart seçimi ve satın alma. `529e3b7` küçük ekran satır çakışmasını giderdi; gerektiğinde panel içi kaydırma. Fiyat, kapasite ve sunucu satın alma kuralları değişmedi.
- [x] [894/894 otomatik test](https://github.com/playerpluss-debug/kekip/actions/runs/49573303274); bu sonuç son CSS ve simge refinements öncesindedir. [Nihai hedefli Chromium](https://github.com/playerpluss-debug/kekip/actions/runs/49574408700) başarılı, aday `6182b17`: gerçek katalog ile 10 kart, 1100×760 / 390×844 / 320×568, satın alma/bitirme istemci komutları, canlı iki oyunculu tahta dönüşleri, rota ve mini oyun girişi. [Ekran görüntüleri](https://github.com/playerpluss-debug/kekip/actions/runs/49574408700/artifacts/16897825815) incelendi: taç ve güzergâhlar görünür, küçük ekranda tüccar kontrolleri çakışmıyor. Tüccar görsel fixture'ı arka plan sahnesi yerine düz zeminde; gerçek cihaz/oyuncu kabulü bekliyor.
- [x] Yeni medya dosyası yok; CDN dalı ve sürüm listesi değişmedi. Render deploy yapılmadı. Kullanıcı manuel deneme yayınına hazır; gerçek oynanışta rota kamera mesafesi, taç işareti ve tüccar görsel kabulü kullanıcıda.


## KEKIPOLY 3.1 · Aşama 7 — Teknik kabul tamamlandı · 15 Aralık 2026

- [x] [889/889 tam test ve Chromium birleşik kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49553054847); [7 ayrıntılı mini oyun ve canlı tahta](https://github.com/playerpluss-debug/kekip/actions/runs/49553054675); [Renk Farkı 10 soru/iki istemci/ödül dönüşü](https://github.com/playerpluss-debug/kekip/actions/runs/49554512737). Sekiz mini oyunun ayrıntılı senaryoları başarılı. `00bcd9b` üretim adayı sonrasında yalnız test, dokümantasyon ve CDN doğrulama iş akışı değişti.
- [x] [Sabit CDN tarayıcı kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49555772484) başarılı: 1402 manifest girdisi, 33986 bayt örnek WebP ve 19260448 bayt Gölge GLB; SHA-256, CORS, immutable önbellek, görsel decode/canvas piksel erişimi, 19 mesh/10 skinned mesh/498588 üçgen ve iki kamera karesi. GLB materyallerinde texture sayısı 0; test tüm karakter kombinlerini, Gece modelini veya canlı Render yönlendirmesini doğrulamaz. CDN sürümü `5c08d287` korundu, yeni medya yok.
- [x] Render servis durumu salt okunur kontrol edildi: Free, main, autoDeploy=no/off, canlı eski commit `68b58d6`. Render deploy veya ortam değişkeni değişikliği yapılmadı.
- [ ] Kullanıcı kabulü: gerçek cihazlarda 2–8 arkadaşla oynanış, görsel kalite, gerçek kombin/karakterler ve CDN yönlendirme doğrulaması. Mobil salonlarda boş alanlar var; Pummel Party kalite eşdeğerliği henüz kabul edilmiş değil. Mevcut aday manuel deneme yayınına teknik olarak hazır; yayın kararı yalnız kullanıcıda. CDN bayrakları kullanıcı onayı olmadan değiştirilmeyecek.


## KEKIPOLY 3.1 · Aşama 7 — Sekiz oyun doğrulandı; CDN kapısı · 15 Aralık 2026

- [x] [Birleşik aday](https://github.com/playerpluss-debug/kekip/actions/runs/49553054847): 889/889 otomatik test; sekiz salon masaüstü/mobil ilk kare, final podyumu, canlı iki cihazlı lobi/tahta/HUD başarılı.
- [x] [Ayrıntılı aday](https://github.com/playerpluss-debug/kekip/actions/runs/49553054675): yedi mini oyun ve canlı tahta başarılı; Renk Farkı'nın dondurulmuş test saati düzeltmesi `ae7bbd3` yalnız test dosyasını değiştirdi. [Hedefli renk doğrulaması](https://github.com/playerpluss-debug/kekip/actions/runs/49554512737) başarılı: 5/5 birim test, iki istemcide on soru, klavye/dokunma, sıralama ve haritaya dönüş. Böylece 8/8 ayrıntılı oyun senaryosu başarılı.
- [x] Chromium görüntülerinin görsel incelemesi: [masaüstü/mobil ve tahta ekran görüntüleri](https://github.com/playerpluss-debug/kekip/actions/runs/49553054847/artifacts/16885629206) incelendi. Dünya içi rota seçimi ve büyük sayaç görünür; salon kimlikleri ayrışmış. Dikey mobil salonlarda boş alan kalıyor; masaüstü/mobil ilk kareler gerçek oyuncu avatarları yerine test geometrisi kullanabiliyor. Pummel Party kalite eşdeğerliği veya gerçek cihaz kabulü iddia edilmez.
- [ ] CDN: mevcut `5c08d287` sabit dağıtımı için tek hedefli çapraz kaynak tarayıcı kontrolü eklendi (`scripts/kekipoly-cdn-browser.cjs`, `.github/workflows/kekipoly-cdn-browser.yml`, `ac8454a`). Manifest eşleşmesi, görsel SHA-256/decode/canvas, immutable başlık, Gölge GLB SHA-256/rig ve iki WebGL kamera karesi. Render'dan indirme yapılmaz. Sonuç henüz doğrulanmadı; gerçek canlı yönlendirme ve iki avatar/tekstil kombinleri ayrıca kabul gerektirir.
- [ ] Manuel Render yayını yalnız kullanıcıda; CDN dalı, manifest ve mevcut medya değişmedi. Ücretli hizmet veya kullanıcı cihazında kurulum yok.


## KEKIPOLY 3.1 · Aşama 7 — Düzeltme adayının doğrulanması · 15 Aralık 2026

- [x] `00bcd9b` adayı: [KEKIPOLY verification](https://github.com/playerpluss-debug/kekip/actions/runs/49553054847) iki işte başarılı; 889/889 otomatik test, sıfır hata/atlama. Sekiz salonun masaüstü/mobil ilk kareleri, sekiz oyunculu final podyumu ve iki istemcili canlı lobi/tahta/HUD/ilk mini oyun girişi başarılı.
- [x] [Ayrıntılı doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49553054675): 105/105 hedefli test, Refleks üç tur/ödül/haritaya dönüş ve canlı tahta senaryosu başarılı. Mobil yeşil sinyal 326 px genişlikte görünür. Sis düzeltmesinin Refleks tarayıcı kontrolü geçti.
- [ ] Aynı adayın kalan ayrıntılı tarayıcı işleri bu kayıt sırasında sürüyordu. Eski adayın Tam Zamanında, Şans Butonları, Cam Geçit, Denge Savaşı ve Buz Pistinde İtişme senaryoları geçmişti; bunlar güncel adayın tamamlanmış sonucu değildir.
- [ ] [Chromium ekran görüntüleri](https://github.com/playerpluss-debug/kekip/actions/runs/49553054847/artifacts/16885629206) oluşturuldu; insan gözüyle inceleme ve gerçek cihaz/oyuncu kabulü henüz yapılmadı. CDN tarayıcı CORS/GLB kapısı açık. Yeni medya dosyası, CDN sürümü veya Render yayını değişmedi. Testler tamamlanmadan yayın önerilmez.


## KEKIPOLY 3.1 · Aşama 6 — Ortak atmosfer ve performans · 15 Aralık 2026

- [x] Refleks, Renk Farkı, Hedef Boyu ve Tam Zamanında için sabit dekor ışığı; ritmik hareket ve atmosfer parçacığı yok. Diğer dört salonda salona özgü ışık, en fazla 28 çevre parçacığı ve yaklaşık 15 Hz dekor güncellemesi. Azaltılmış hareket ilk kareden itibaren sabit. Ortak geometri grupları için sınır küresi hesaplanır; yeni salon renk paletleri korunur.
- [x] Salona özgü düşük seviyeli prosedürel ortam sesleri, mevcut müzik ve efekt mikseri. Tam Zamanında aktif fazı sessiz kalır, Refleks ve Tam Zamanında ritmik müzik çalmaz. Ses dosyası indirilmez.
- [x] Cam Geçit, Denge Savaşı ve Buz Pistinde İtişme dokunmatik joystick hareketleri mevcut 90 ms gönderim aralığıyla sınırlanır. İlk dokunma, bırakma ve kritik zıplama/itme eylemleri geciktirilmez. Sunucu kuralları değişmedi. Gerçek bant genişliği tasarrufu henüz ölçülmedi.
- [x] Yeni atmosfer ve ses profili regresyonları. Sekiz salonun Chromium kontrolü artık canlı HUD sınıfları ve CSS ile ekran sınırlarını da denetler. `v78`, üretim girişi `f00ec17`; birleşik doğrulama adayı `d1b8d28`.
- [x] CDN: yeni medya dosyası yok. Doğrulanmış Cloudflare dağıtımı ve `infra/cdn-assets` dalı değiştirilmedi. Render yayınlanmadı.
- [ ] Aşama 7: tüm yeni salonlar/atmosfer için birleşik test sonuçları, hata düzeltmeleri, gerçek oynanış/görsel kabul, CDN tarayıcı kapısı ve manuel Render yayınına hazırlık. Önceki 871/871 sonucu yeni salon paketini kapsamıyor.


## KEKIPOLY 3.1 · Aşama 5 — Buz Pistinde İtişme / Donmuş Amfitiyatro · 15 Aralık 2026

- [x] Buz çevresine karla kaplı teraslar, buz sivrileri, soğuk aydınlatma; üç instanced mimari grup. Mevcut fizik, pist yarıçapı, daralma, 75 saniyelik yarış, çarpışma ve itme kuralları korunur.
- [x] Pist daraldıkça merkezde yaklaşan kamera; sabit hareket eksenleri, mobil/masaüstü kadrajı. Kenar uyarısı, kalan buz alanı, eleme ve hız göstergeleri, belirgin itme hazır/bekleme durumu; alt köşelerde joystick/koş/zıpla/it. Sürekli opak yarış paneli kaldırıldı. Büyük sayaç korunur.
- [x] Daralma sırasında buz parçaları, doğrulanmış temas ile boş itme için farklı süreli efekt, mevcut kol uzatma ve kayma animasyonları. Yeniden kullanılan sınırlı parçacık havuzları. Azaltılmış hareket tercihinde yeni yoğun efektler kullanılmaz.
- [x] Kamera, sunucu itme süresi ve temas efekt sınırı testleri eklendi. `v77`, giriş commit'i `877ae9b`, test `fe961a6`. Sekiz mini oyunun 3.1 tasarım kodları hazır; yeni toplu doğrulama ve insan gözüyle görsel kabul bekliyor.
- [x] CDN: yeni medya dosyası eklenmedi. `infra/cdn-assets` ve doğrulanmış manifest değişmedi; ekstra Cloudflare yayını tetiklenmedi. Yeni görseller prosedürel geometri/CSS; ücretli hizmet yok.
- [ ] Aşama 6: ışık/ses/atmosfer ve bant genişliği/performans iyileştirmeleri. Aşama 7: birleşik doğrulama, gerçek oyun/görsel kabul ve yalnız kullanıcının manuel Render yayını. City değişmedi.


## KEKIPOLY 3.1 · Aşama 5 — Denge Savaşı / Denge Makinesi · 15 Aralık 2026

- [x] Platformun eğimiyle birlikte hareket eden pirinç kenar parçaları, mekanik alt gövde ve sabit taşıyıcılar; üç instanced grup. Mevcut eğim uyarısı, kayma izi, düşüşün dünya koordinatlarına ayrılması ve final aşaması korunur. Fizik, çarpışma, süre ve sunucu otoritesi değişmedi.
- [x] Kamera tüm platformu merkeze alır; ekran oranına göre mesafe, sabit hareket yönleri ve portre kadrajı. Sağ opak yarış paneli kaldırıldı. Üst kenarda hayatta kalanlar, eğim/kayma göstergesi; alt köşelerde joystick ve koş/zıpla. Büyük ortak sayaç korunur.
- [x] Kamera mesafesi, eğim uyarısı ve düşüş yaşı için regresyon testleri eklendi. `v76`, giriş commit'i `bfde7fb`, test `92f5d11`. Yedi mini oyunun yeni tasarım kodları hazır; yeni toplu doğrulama ve görsel kabul henüz yapılmadı.
- [x] CDN çalışma kuralı: [docs/CDN-ROLLOUT.md](docs/CDN-ROLLOUT.md) esas alınır. Bu paket yalnız kod/CSS/prosedürel geometri; yeni medya dosyası yok, doğrulanmış CDN manifesti ve `infra/cdn-assets` dalı değiştirilmedi. Yeni medya eklenirse CDN dalı, sürüm listesi ve değişmez Pages yayını doğrulanacak. Cloudflare otomatik, Render yalnız kullanıcı tarafından manuel yayınlanır.
- [ ] Sırada Buz Pistinde İtişme; ardından ışık/ses/atmosfer, toplu doğrulama ve manuel yayın. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 5 — Cam Geçit / Uçurum Köprüsü · 15 Aralık 2026

- [x] Soğuk mavi çelik paleti, derin uçurum tabanı ve köprü altında çapraz taşıyıcılar. Yeni viyadük çevresi tek instanced grup; 3×8 cam koordinatları, fizik, çarpışma ve 150 saniyelik yarış değişmedi.
- [x] Her yeni kırılmada 24 farklı cam parçası, en fazla 144 parçalık tekrar kullanılan havuz ve 1.6 saniyelik sınırlı düşüş/solma. Yalnız sunucunun açıkladığı kırılmalar tetikler. Azaltılmış hareket tercihinde parçacıklar kapalı; mevcut kırılma, yeniden doğma ve ses mekanikleri korunur.
- [x] Karaktere daha yakın takip kamerası, ilerideki camları gösteren bakış hedefi ve düşme sırasında daha belirgin dikey takip. Bitiren oyuncunun izleyici kamerası korunur. Üst kenarda ilerleme/durum, alt köşelerde joystick ve koş/zıpla; opak yarış paneli kaldırıldı. Ortak büyük sayaç korunur.
- [x] Cam parçalarının yaşam süresi ve düşüş eğrisi regresyon testi eklendi. `v75`, giriş commit'i `e1c0445`, test `68bbd5d`. Altı mini oyunun tasarım kodları hazır; güncel toplu doğrulama ve görsel kabul henüz yapılmadı.
- [ ] Sırada Denge Savaşı ve Buz Pistinde İtişme. Ardından ışık/ses/atmosfer, bütünleşik doğrulama ve manuel yayın. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 5 — Şans Butonları / Şans Kasası · 15 Aralık 2026

- [x] Şans Kasası: mürdüm/bordo taş zemin, pirinç detaylı beş eş sütun, yan galeriler, kasalı arka duvar ve taşıyıcı mimari. Tek instanced çevre grubu. Seçim öncesi sütunlar aynı geometri ve malzemededir; gizli tuzak bilgisi görsel katmana aktarılmaz.
- [x] Yakındaki kullanılabilir sütunun tepesine doğrudan 3D tıklama/dokunma; yalnız sunucunun mevcut mesafe ve sıra kurallarına uygun en yakın sütun kabul edilir. Farklı veya uzaktaki sütuna tıklama başka bir sütunu tetiklemez. WASD, joystick, E ve mevcut BAS kontrolü korunur.
- [x] Sonuç açıklandıktan sonra 18 parçalık yeniden kullanılan efekt havuzu; güvenli seçimde yeşil, tuzakta sıcak kırmızı/turuncu parçacıklar, mevcut el uzatma ve iki kollu tepki animasyonlarıyla birlikte. Düşük hareket tercihinde yeni parçacıklar kapalı. Tekrar bağlantıda eski olaylar yeniden oynatılmaz.
- [x] Küçük durum HUD'u, daha belirgin seçim sonucu, mobil alt kontrol yerleşimi ve önceki ortak 30 sn animasyonlu sayaç korunur. Yeni mesafe/eşleşme ve efekt zaman sınırı regresyon testleri eklendi.
- [x] `v74`, giriş commit'i `647ac08`, test `703acaa`. İlk beş mini oyunun yeni tasarım kodları hazır; yeni toplu doğrulama ve insan gözüyle görsel kabul henüz yapılmadı.
- [ ] Sırada Cam Geçit, Denge Savaşı, Buz Pistinde İtişme; sonra ışık/ses/atmosfer ve nihai doğrulama. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 5 — Tam Zamanında / Zaman Odası · 15 Aralık 2026

- [x] Tam Zamanında: sıcak bronz ve koyu taş paleti, ağır kaideler, statik aydınlatma detayları ve taşıyıcı mimari. Tek instanced mimari grup, mevcut sekiz istasyon ve ekran geometrisi korunur.
- [x] Aktif süre tahmininde doğrudan 3D sahne tıklaması/dokunması, mevcut BAS ve Boşluk kontrolüyle aynı sunucu hamlesine bağlandı. Bağlantı, aktif faz, tek cevap ve bekleyen istek kontrolleri korunur.
- [x] Sade HUD ve hedef süreyi ön izleme sırasında öne çıkaran büyük rakam; aktif fazda sayaç, geçiş animasyonu veya ritmik dekor ipucu yok. Önceki sabit dekor zamanı ve yalnız yerel cevap sonrası el hareketi korunur. Sonuç karşılaştırması mevcut haliyle erişilebilir.
- [x] Yeni sahne girdisinin aktif faz ve istek kilidi için regresyon testi eklendi. `v73`, üretim giriş kaydı `d614e29`, test `a50ff30`. İlk dört mini oyunun yeni tasarım kodları hazır; yeni toplu test ve görsel kabul henüz yapılmadı.
- [ ] Sırada Şans Butonları, Cam Geçit, Denge Savaşı, Buz Pistinde İtişme. Ardından ışık/ses/atmosfer ve nihai doğrulama. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 5 — Hedef Boyu / Ölçüm Atölyesi · 15 Aralık 2026

- [x] Hedef Boyu: mavi-gri atölye zemini, pirinç detaylar, taşıyıcı kirişler ve ölçüm atölyesi çevresi; tek instanced mimari grup. Ekran ve sekiz istasyon koordinatları korunur; dekor soru hakkında ipucu vermez.
- [x] Dört seçenek 3D ekran üzerinde raycast ile seçilebilir. UV eşlemesi mevcut 600×336 mantıksal tuvaldeki 450×63 seçenek satırlarının aynısını kullanır; boşluk, başlık ve ekran kenarları geçerli seçim değildir. Görsel yüklenmeden dünya seçimi yapılmaz. Klavye ve yardımcı dokunmatik seçenekler korunur. Hedef ve seçeneklerin 1.5× çizim ölçeği, 2 sn inceleme ve 5 sn karar, üç tur ve sunucu otoritesi değişmez.
- [x] Hedef Boyu bilgi alanı sadeleştirildi. Mobilde büyük sayaç açıkken Renk Farkı ve Hedef Boyu yardımcı kontrollerinin ekranın altına sabitlenmesi düzenlendi. Görsel sonuç ekranları ve erişilebilir alternatifler korunuyor.
- [x] UV satır eşlemesi, satır boşlukları ve geçersiz tıklamalar için regresyon testi eklendi. `v72`; giriş commit'i `d0ab85e`, test `ef2c871`. İlk üç mini oyunun yeni tasarım kodları hazır; henüz yeni toplu doğrulama ve görsel kabul yapılmadı. Önceki 871/871 doğrulaması bu değişiklikleri içermez.
- [ ] Sırada Tam Zamanında, Şans Butonları, Cam Geçit, Denge Savaşı, Buz Pistinde İtişme. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 5 — Renk Farkı / Prizma Galerisi · 15 Aralık 2026

- [x] Önceki `078f11c` HUD, mağaza ve hazırlık adayının [birleşik doğrulaması](https://github.com/playerpluss-debug/kekip/actions/runs/49544989122) iki işte de başarılı: 871/871 Node, sıfır hata/atlama, sekiz salon ve final masaüstü/mobil, iki istemci lobi/tahta/kavşak/hazırlık. [Görüntüler](https://github.com/playerpluss-debug/kekip/actions/runs/49544989122/artifacts/16881677464); yeni salon tasarımlarını içermez.
- [x] Renk Farkı: turkuaz ve çelik tonlu Prizma Galerisi, mimari sütunlar, farklı zemin ve ekran çerçevesi. Tek instance grubuyla yakın çevre; soru görseli unlit materyalde aynen korunuyor. Dokuz kareye doğrudan 3D ekran üzerinde raycast ve UV eşleme ile seçim yapılabilir; alternatif klavye ve küçültülmüş dokunmatik tuşlar korunur. Büyük ortak sayaç korunur. 4 saniyelik soru süresi, soru/cevap otoritesi, tekrar istek kilidi değişmez.
- [x] Dokuz UV hücresi ve sınır durumları için regresyon testi eklendi. `v71`; son giriş kaydı `d0f831f`, test `817fe72`. Yeni Refleks ve Renk Farkı kodları henüz toplu test veya görsel kabulden geçmedi; gereksiz CI tetiklenmedi.
- [ ] Sırada Hedef Boyu, ardından Tam Zamanında, Şans Butonları, Cam Geçit, Denge Savaşı, Buz Pistinde İtişme. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 5 — Refleks arenası · 15 Aralık 2026

- [x] Önceki canlı HUD/mağaza/hazırlık adayı `078f11c`: [birleşik doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49544989122) Node 871/871, sıfır hata ve atlama; Chromium son kontrolde devam ediyordu. Bir önceki HUD Chromium testi başarılıydı. Bu sonuç son Refleks değişikliklerini içermez.
- [x] Refleks 3.1: koyu çelik-mavi zemin, bakır tonlu çerçeveler, basamaklı tribünler, taşıyıcı direk ve üst kirişleri ile ayrı yarışma stüdyosu kimliği. Çevre ekleri tek instanced grup; ekran, sekiz istasyon ve oyuncu konumları korunur. Dekor ışıkları sabit ve nötr; yalnız sunucunun açık sinyali yeşil/kırmızı/sarı durumunu gösterir.
- [x] Kalıcı üst bilgi kutusu yerine şeffaf oyun HUD'u, küçük oyuncu durum göstergeleri ve arena tarzında BAS kontrolü. E/Boşluk ve mevcut düğme yanında 3D sahneye dokunma/tıklama da aynı yetkili hamleyi gönderir; erken basma cezası ve sunucu zamanlaması değişmez. Bağlantı/oyuncu durumu ve tekrar istek kilidi korunur. Sonuç ekranı kalır.
- [x] `v70`, son üretim commit'i `d9dfa2a`. Refleks yeni görünümü ve doğrudan sahne girdisi henüz güncel Chromium senaryosu veya insan gözüyle doğrulanmadı. Yeni CI tetiklenmedi; mini oyun paketleri biriktirilip hedefli ve toplu doğrulama yapılacak.
- [ ] Mini oyun sırası: Renk Farkı, Hedef Boyu, Tam Zamanında, Şans Butonları, Cam Geçit, Denge Savaşı, Buz Pistinde İtişme. Sonrasında ışık/ses/atmosfer ve nihai doğrulama. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 4 — Oyun HUD'u, ilk dönüşüm · 15 Aralık 2026

- [x] Canlı dallanan haritanın sürekli sağ ekonomi paneli kaldırıldı. Taç, KA, tur, aktif oyuncu, diğer oyuncular ve taç hedefleri sahne kenarlarında küçük HUD göstergeleri olarak yer alır. Eski sıralama, görev ve yol rehberi yalnız Rehber düğmesiyle açılır; sıra/faz değişince kapanır. Klasik pilot ve final ekranı korunur.
- [x] Üç hızlı eşya yuvası; kart seçildiğinde yalnız gerekli hedef/mesafe/kullan/iptal eylemleri görünür. Sayı tuşları ve dokunma desteklenir. Boşluk ile zar, tur sahibinin mevcut zar düğmesini kullanır. Durak, geçiş, taç ve düello seçenekleri yalnız geçerli fazda bağlamsal HUD'da açılır. Sunucu komutları ve ekonomi kuralları değişmedi.
- [x] Gereksiz başlık/durak çerçeveleri ve kullanılmayan zar düğmesi gizlendi. Mobilde eşya yuvaları altta solda, zar sağda; büyük geri sayım korunur. Yol ayrımı, mağaza ve mini oyun geçişinde HUD gizlenir; bağlantı kaybında eski hamleler kapatılır.
- [x] Canlı tarayıcı testi güncellendi: mobil HUD ekran sınırları, yuva/zar ayrımı, rehber aç/kapat, eşya seç/iptal ve mevcut çok oyunculu akış. [Birleşik doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49544346271) adayı `8d12465`; son iki HUD saf mantık testi `3712d91` bu koşuya dahil değil, sonraki birleşik doğrulamaya alınır.
- [ ] Yeni HUD ve son olay koreografisinin test sonucu/görsel kabulü açık. Mağaza, mini oyun hazırlık ve sekiz salonun mevcut etkileşim panellerinin daha oyun odaklı tasarımı sonraki paketler. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 3 — Kart ve taç koreografisi · 15 Aralık 2026

- [x] Önceki kamera ve bölgesel çevre adayı `dc602bc`, [birleşik doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49542602691): 867/867 Node, sıfır hata ve atlama; sekiz salon, final, iki istemci ve yeni kamera kadrajı Chromium testleri başarılı. [Ekran görüntüleri](https://github.com/playerpluss-debug/kekip/actions/runs/49542602691/artifacts/16880572839); bu notta görüntülerin insan gözüyle kabulü yapılmadı.
- [x] On avantaj kartı için mevcut el uzatma ve 3D eşya efektlerine farklı görsel gövde hareketi eklendi: sıçrama, eğilme ve geri tepme. Hedef oyuncu gecikmeli tepki verir; kalkan engellemesi farklı poz alır. Karakterin iç görsel katmanıyla sınırlı; sunucu konumu, çarpışma ve oyun süresi değişmez. Taç kazanımında mevcut sevinme hareketine küçük yükselme eklendi.
- [x] Olay kamerası, eşya ve taç efektleriyle aynı yeni sunucu olayına bağlandı. 1.2 saniyelik kart ve 1.8 saniyelik taç çekimi; yakın hedefle çift kadraj, uzak hedefte kullanana odaklanma, kazanan karakteri gösteren yakın plan. Manuel kamera ve azaltılmış hareket korunur, bağlantı kopması/oyun geçişinde çekim iptal edilir, eski olay yeniden oynatılmaz. Oyun hamlesi animasyon için bekletilmez.
- [x] İki yeni saf mantık regresyon testi: olay süresi/çift kadraj ve on farklı gövde hareketinin sınırları. `v67`, son üretim kaydı `11072aa`. Bu son koreografi paketi henüz yeni birleşik testten veya gerçek karakterli görsel kabulden geçmedi.
- [ ] Aşama 4: kalıcı ekonomi/karar panellerini oyun tarzı HUD, hızlı eşya yuvaları ve bağlamsal eylemlere taşımak. Sonrasında sekiz mini oyun, ışık/ses ve toplu doğrulama. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 3 — Oyun kamerası ve hareket · 15 Aralık 2026

- [x] Önceki `d5db855` harita/sayaç adayı [birleşik doğrulamada](https://github.com/playerpluss-debug/kekip/actions/runs/49541253063) 865/865 Node ve masaüstü/mobil Chromium iki istemci, sekiz salon, final sahnesi testlerini geçti. [Ekran görüntüleri](https://github.com/playerpluss-debug/kekip/actions/runs/49541253063/artifacts/16880705845) mevcut; bu notta yeni görüntülerin insan gözüyle incelemesi yapılmadı.
- [x] `crown-camera.mjs` ile canlı dallanan tahta için zar, normal sıra, hareket, kavşak ve durak ayrı kadraj profilleri; ekran oranı/FOV'a göre mutlak kamera mesafesi, karakter yüksekliği, sonraki durak yönünde ön izleme, zaman tabanlı yumuşak takip. Azaltılmış hareket modunda interpolasyon yok. Elle genel görünüm/oyuncuya odaklanma korunur; klasik pilot takip davranışı korunur.
- [x] Dünya içi yön seçicisi kamerayı yönetirken arka plandaki takip uygulanmaz. Seçim kapanınca mevcut takip tekrar çalışır. Koşu klibi hızı artık sabit 5.4 yerine sunucu yol örneklerinden türetilen görsel hızla eşleştirilir; oyun zamanlaması ve hareket otoritesi değişmedi.
- [x] Kamera profili ve interpolasyon için iki yeni regresyon testi; gerçek iki istemci senaryosunda masaüstü/mobil takip mesafesi ve yeni görüntüler için kontrol eklendi. Aday `dc602bc`; son bölgesel bahçeler de aynı adaya dahil.
- [ ] Güncel test sonucu, karakter animasyonlarının görsel kabulü, kart/taç sahnelerinin kamera değerlendirmesi. Sonra kalıcı panellerin bağlamsal oyun HUD'una dönüşümü. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 2 — Yakın çevre kimliği · 15 Aralık 2026

- [x] [Önceki harita/sayaç doğrulaması](https://github.com/playerpluss-debug/kekip/actions/runs/49541253063) Node işi: 865/865 geçti, sıfır hata/atlama. Chromium işi son kontrolde devam ediyordu; sonuç henüz bu nota alınmadı.
- [x] `biomes-11`: canlı dallanan haritada mevcut korumalı bahçe parselleri altı farklı yakın çevre kompozisyonuna çevrildi. Korsan Sahili palmiye/yük, Büyülü Orman mor ağaç/mantar, Buz Vadisi katmanlı karlı çam/kristal, Kraliyet düzenli topiary/çiçek, Volkan bazalt/kor, Tapınak kırık sütun/yosun. Yalnız mevcut parsellerde, paylaşımlı geometriler ve instance gruplarıyla; yeni yürüyüş engeli veya sunucu rota değişikliği yok. Klasik pilot bahçe davranışı korunuyor.
- [x] Bölge bazında bahçe sayısı ve parsel başına en fazla 16 instance bütçesi için regresyon kontrolü eklendi. Son kod paketi v65; son bahçe değişiklikleri önceki 865 test sonucuna dahil değil. Yeni testleri bir sonraki birleşik doğrulamada çalıştır; gereksiz CI tekrarı yapılmadı.
- [ ] Güncel 3.1 sahnesinin gerçek ekran görüntüsüyle harita kabulü; ardından kamera/karakter ve panellerin kaldırılması. Büyük animasyonlu sayaç şartı korunur. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Aşama 2 — Bölgesel siluet ve yol yüzeyleri · 15 Aralık 2026

- [x] [Önceki doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49540606938): 865 testten 864 geçti; tek hata klasik pilotun eski 2816 üçgen bütçesini beklemesiydi. Sekiz salon ve final Chromium testi geçti. Canlı tarayıcı adımı test betiğindeki `clock` değişken gölgelemesi nedeniyle durdu; oyun davranışı bu adımda doğrulanmadı.
- [x] Klasik pilot 5 radyal sıra/2816 üçgen olarak korundu; canlı 3.1 haritası 9 sıra/5632 üçgen kullanır. Canlı geometri bütçesine ve yeni siluet instance sınırına regresyon kontrolü eklendi; önceki rezervasyon ve koridor testleri korunuyor.
- [x] Altı bölge için kıyı ötesinde farklı renk ve yükseklik profiline sahip kayalık siluetler: en fazla 30 kayalık ve 30 üst katman, iki instanced çizim grubu. Yürüyüş örneklerine mesafe kontrolü var; harita koordinatları veya sunucu rotası değişmedi. `biomes-10`.
- [x] Ana yol artık tek mor şerit yerine altı bölgeye göre renk geçişli, ince yüzey dokusu ve derz görünümü olan tek malzeme kullanır. Ek harici asset, doku indirmesi veya fizik değişikliği yok. Klasik pilot malzemesi değişmedi.
- [x] Tarayıcı testindeki `clockBounds` isim çakışması giderildi; ekrandaki sayaç sınırları ve kavşak kontrolleri korunuyor. [Yeni birleşik doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49541253063), aday `d5db855`, başladı; henüz sonuç ve görsel kabul yok.
- [ ] Aşama 2: güncel harita görüntüsünün değerlendirilmesi, bölgeye özel yakın çevre/kompozisyon iyileştirmeleri ve okunabilirlik. Ardından kamera, karakterler ve kalıcı panellerin bağlamsal HUD'a dönüşümü. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Harita başlangıcı, büyük süre göstergesi ve panel azaltma · 15 Aralık 2026

Kullanıcının ek kabul şartları: süreler büyük, animasyonlu, oyun tarzı HUD olarak gösterilir; kalıcı web panelleri yerine sahne içi etkileşim ve bağlamsal kararlar kullanılır. Bu şartlar tüm 3.1 aşamalarına uygulanır.

- [x] İlk rota paketinin `6583b4f` sürümündeki [birleşik test](https://github.com/playerpluss-debug/kekip/actions/runs/49539129510) başarılı: 858/858 Node, salonlar ve iki istemci Chromium. Sonraki rota etiketi ve yeni regresyon testleri bu çalıştırmaya dahil değildi.
- [x] Aşama 2 başlangıcı: altı bölge için iç arazi yükseklik üst sınırları 1.4/2.45/3.5/1.25/3/2.05, dış şerit 9 radyal sıra, gerçek yol örnekleri ve rezervasyonlar korunarak dış rölyef; landmark ve mahalle yapılarının dikey siluetleri %28/%22 güçlendirildi. Bu sınırlar gerçek sahnede ölçülmüş yükseklikler değildir. Durak kimlikleri, güzergâh, sunucu grafiği değişmedi. `biomes-09`.
- [x] Ortak `crown-game-clock.mjs`: büyük rakam, azalan alt şerit, saniye değişimi animasyonu, son 5 saniye uyarı rengi, düşük hareket desteği. Zar/rota/alışveriş/karar/düello, mini oyun hazırlığı ve sunucunun açıkça yayınladığı mini oyun süreleri kullanılır. Refleks sinyali ve Tam Zamanında aktif süresi gizli kalır; bağlantı kopunca saat saklanır.
- [x] Masaüstü ve mobilde ekonomi bilgisi varsayılan küçük kapsül; gerekli karar anında detay açılır. Başlık ve alt bilgi çerçeveleri sadeleştirildi; ortak saat varken mini oyunların tekrarlanan sayaçları gizlenir. Hazırlık sayacı mevcut kart içine alındı. Kalıcı panellerin tamamen bağlamsal oyun HUD'una dönüştürülmesi henüz bitmedi.
- [x] Dört saat regresyon testi eklendi; rölyef üst sınır testi güncellendi. Canlı tarayıcı testi kavşak saatinin görünürlüğünü, ekran sınırlarını ve pozitif değerini kontrol eder, iki istemci için kavşak görüntülerini kaydeder. `c555f35` doğrulama adayı. Sonuçlar ve görsel kabul henüz açık.
- [ ] Sonraki adımlar: harita bölgelerinin kompozisyonu ve çevre yoğunluğu, oyun kamerası/karakterler, tüm kalan panel ve kararların dünya içi HUD'a taşınması, sekiz salonun birbirinden ayrışması, ışık/ses ve nihai kabul. City ve Render yayını değişmedi.


## KEKIPOLY 3.1 · Büyük oyun deneyimi dönüşümü — 15 Aralık 2026

Kullanıcı canlı oynanışta sağ panelden yön seçiminin tarayıcı uygulaması hissi verdiğini ve bireysel karar sürelerinin kısa olduğunu bildirdi. 3.0 teknik altyapısı korunarak özgün 3D parti oyunu sunumu hedeflenir; Pummel Party'nin birebir kopyası yapılmaz. Paketler main dalında birikir; Render manuel kalır, City korunur.

1. **Dünya içi yön seçimi ve karar süreleri** — ilk kod paketi kaydedildi, doğrulama açık.
2. **Harita ve bölge kompozisyonu** — doğal yükselti, geniş ve okunaklı alternatif yollar, güçlü yer işaretleri, çevre bütünlüğü; rota grafiği ile sunucu senkronu korunur.
3. **Oyun kamerası ve karakterler** — daha yakın, olay odaklı çekimler, masaüstü/mobil kadraj, beden hareketleri ve kart etkileşimleri.
4. **Oyun HUD'u** — kalıcı sağ panel yerine bağlamsal kararlar; zar, eşya, taç, oyuncu sıralaması ve mağazanın oyun içi sunumu.
5. **Sekiz mini oyun** — ayrı arena kimlikleri, daha güçlü çevre, animasyon, rekabet ve okunabilirlik; onaysız yeni oyun eklenmez, mevcut zaman temelli kurallar korunur.
6. **Ses, ışık ve performans** — atmosfer, geçiş ve olay efektleri, ücretsiz kaynaklar, tek renderer ve mobil kalite dengesi.
7. **Birleşik doğrulama, gerçek oynanış kabulü ve manuel yayın** — değişen kod için hedefli testler, son aday için toplu doğrulama. Her küçük değişiklikte yayına çıkılmaz.

### 3.1 ilk paket
- [x] Canlı dallanan haritada sağ panelin rota ön seçimi ve yol ayrımı düğmeleri kaldırıldı. Sunucunun açık olan seçim penceresinde oyuncunun önündeki iki yol parçası renkli şerit ve ok ile işaretlenir. Kamera kavşağı kadraja alır; yalnız aktif oyuncu tıklama/dokunma, 1/2 tuşu veya dünya konumuna bağlı erişilebilir düğmeler ile seçim yapabilir. Hedef durak, taç, görev ve tuzak bilgileri korunur. Tek seçim, yetki, süre ve yol sunucuda doğrulanır; seçilmezse ana yol. Klasik pilot paneli korunur.
- [x] Canlı maç karar süreleri: zar hazırlığı 30→60 sn, yön 5→20 sn, seçimli durak 20→45 sn, dükkân 35→60 sn, düello 7.5→20 sn, Şans Butonları 15→30 sn. Otomatik boş durak 3.2 sn, çevrimdışı kısa grace ve mevcut süreye karşı mini oyun mekanikleri korunur. İzole test varsayılanları değişmez.
- [x] Canlı iki istemci tarayıcı senaryosunda kavşak atlamak yerine iki dünya seçiminin görünürlüğü, seyircinin seçememesi, tıklama ve sunucu rota eşleşmesi doğrulanacak. Üç hedefli yeni regresyon testi eklendi. [Otomatik koşu](https://github.com/playerpluss-debug/kekip/actions/runs/49539129510) daha önceki `6583b4f` commit'inde tetiklendi; son bilgi etiketi ve yeni birim testler o koşuya dahil değil. Henüz görsel veya işlevsel başarı iddiası yok.
- [ ] Mobil ok/etiket konumu, kadraj, uzun seçim süresi, kamera geri dönüşü, ikinci kavşak ve gecikmeli bağlantı kabulü. Diğer 3.1 maddeleri açık. Sırada harita ve HUD tasarımının bütünleşik düzeni.


## KEKIPOLY 3.0 · Aşama 18–19 — Doğrulanmış test yayını adayı · 15 Aralık 2026

- [x] Tek aday commit: `382270c631c6064cc3ae1a706dc462d19add0400`. [Altıncı birleşik doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49532951719) iki işi de geçti: 858/858 Node testi, sıfır hata/atlama; sekiz salon masaüstü/mobil WebGL, sekiz koltuklu final fixture, canlı iki istemcili lobi (320×568 sohbet dahil), açılış, zar/sıra, ekonomi paneli, sohbet, yeniden bağlantı ve ilk mini oyuna geçiş. 2×5, 4×10, 6×15, 8×10 hızlandırılmış tam ağ maçları da aynı adayda geçti.
- [x] Aday ile güncel main arasında yalnız KEKIPOLY.md değişmişti; üretim kodu aynı. Render ayarları ve canlı sürüm salt okunur olarak kontrol edildi. Önceki canlı commit: `50f62adc868371c4a20780288cc1b17bf3669a60`.
- [x] [21 gerçek Chromium ekran görüntüsü](https://github.com/playerpluss-debug/kekip/actions/runs/49532951719/artifacts/16875686738) indirildi ve incelendi: 16 salon, 2 final fixture, 3 canlı lobi/harita. Mobil finalde sonuç paneliyle podyum çakışması görülmedi; lobi sekiz koltuğu görünür. Masaüstü genel haritada altı bölge ve alternatif yollar seçilebiliyor.
- [ ] Görsel kabul: harita bazı bölgelerde seyrek ve alçak poligonlu, dört sabit salon birbirine benzer, mobil genel görünümde harita küçük ve uzun isimler lobi kartlarında kısalıyor. Salon görüntüleri karakter olmadan hazırlık fazında; finalde temsili kapsül karakterler var, gerçek Gece/Gölge kostüm ve koreografi kanıtı değil. Bu nedenle Pummel Party düzeyinde kalite veya tüm 19 aşamanın eksiksiz tamamlandığı iddia edilmez.
- [ ] Fiziksel cihazda normal süreli gerçek oyunculu maç, sesleri dinleme, tüm sekiz mini oyunun canlı etkileşimi ve önceki harita/karakter/eşya görsel kabulü; Astra'nın Avatar30 pilotu da ayrı açık. Tam üretim kabulü bekler.
- [x] Kontrollü kullanıcı test yayını için seçilecek commit ve geri dönüş sürümü belirlendi. Kullanıcı dilerse Render > kekipcity > Manual Deploy > Deploy a specific commit ile yukarıdaki aday commit'i yayınlar. Kritik sorunlarda önceki canlı commit'e döner. Ücretli hizmet, otomatik deploy, yerel kullanıcı kurulumu yok. Asistan deploy başlatmadı.


## KEKIPOLY 3.0 · Aşama 19 hazırlığı — Yayın kapısı henüz açık değil · 15 Aralık 2026

- [x] [Altıncı doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49532951719), aday `382270c`: 858/858 Node testi, sıfır hata/atlama; sekiz salon ve final podyumu masaüstü/mobil Chromium adımı yeniden başarılı. İki istemci canlı senaryosu son kontrolde devam ediyor.
- [x] Render salt okunur denetimi: kekipcity, ücretsiz hizmet, main dalı, otomatik deploy kapalı, build `npm install`, start `npm start`. Canlı sürüm `50f62adc868371c4a20780288cc1b17bf3669a60`; son başarılı manuel deploy 15 Aralık 2026. [Render paneli](https://dashboard.render.com/web/srv-dcf73mdg1s2s739lldn0).
- [x] Canlı sürüm ile `6ecfcbf` arasında 132 commit, 57 dosya; paket manifesti, kilit dosyası ve veritabanı şeması değişmiyor. Astra'nın daha önce yaptığı Avatar30 pilot dosyası değişikliği de bu farkta mevcut. Devralma sonrasındaki geliştirmeler City üretim dosyalarını değiştirmedi. Pilotun gerçek tarayıcı kabulü ayrı açık.
- [ ] Yayın kapısı: güncel iki istemci tarayıcı sonucu, aday commit'in son değişikliklerle eşleşmesi, görsel/işitsel kalite ve fiziksel cihaz kabulü. Bu kayıt bir yayın onayı değildir.
- [ ] Kullanıcının onayından sonra Render > kekipcity > Manual Deploy > Deploy a specific commit yoluyla yalnızca doğrulanmış aday commit seçilir. Canlıda hesap/City giriş, Oyun Merkezi, lobi, zar ve mini oyun geçişi kontrol edilir. Kritik regresyonda önceki canlı commit'e manuel dönüş yapılır; çalışan maçların yeniden başlatma nedeniyle kesilebileceği dikkate alınır. Veritabanı geri yüklemesi veya ortam değişkeni değiştirme yapılmaz.
- Render ayarları değiştirilmedi, deploy başlatılmadı.


## KEKIPOLY 3.0 · Aşama 18 — Mobil lobi düzeltmesi · 15 Aralık 2026

- [x] [Beşinci doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49532642083): 858/858 Node testi, sıfır hata ve atlama; sekiz salon ve sekiz koltuklu final podyumu masaüstü/mobil Chromium WebGL testini geçti. [20 ekran görüntüsü](https://github.com/playerpluss-debug/kekip/actions/runs/49532642083/artifacts/16875471377) kaydedildi; insan gözüyle görsel kabul yapılmadı.
- [ ] Canlı iki istemci testi 320×568 lobi sohbeti açıldığında formun x=-138 piksel konumuna taşması nedeniyle durdu; tahta ve yeniden bağlantı adımlarına ulaşılmadı.
- [x] Mobil sohbet açılır kutusu artık dar özet öğesine değil tüm kontrol satırına bağlanıyor. Sonradan yüklenen inline grid kuralına karşı mobil seçici güçlendirildi. Form ve gönderme düğmesi satırın içine sığacak biçimde ayarlandı; CSS v61. Mevcut test sınırları değiştirilmedi.
- [ ] Yeni doğrulama `382270c` tetiklendi. Güncel canlı tarayıcı sonucu henüz alınmadı. City, ekonomi ve Render yayını değişmedi.


## KEKIPOLY 3.0 · Aşama 18 — Tarayıcı doğrulaması, ikinci tur · 15 Aralık 2026

- [x] [Dördüncü doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49532108366): Node/sözdizimi işi yeniden 858/858, sıfır hata ve atlama. Güncel 2×5, 4×10, 6×15 ve 8×10 hızlandırılmış yerel ağ tam maç testleri de geçti.
- [x] Ubuntu 24.04 üzerinde Chromium kuruldu; sekiz salonun masaüstü/mobil WebGL çizimi ve masaüstü sekiz koltuklu final fixture başarılı. Mobil final fixture sonuç paneliyle çakışma kontrolünde başarısız oldu; sonraki canlı maç adımı çalışmadı. [17 ekran görüntüsü](https://github.com/playerpluss-debug/kekip/actions/runs/49532108366/artifacts/16876885160) kaydedildi; insan gözüyle kabul yapılmadı.
- [x] Mobil fixture panelinde önceki temel CSS'ten devralınan top:110px açıkça top:auto ile sıfırlandı. Panel çakışma kontrolü kaldırılmadı; başarısızlık çıktısına ölçülen koordinatlar eklendi. Üretim kodu değişmedi.
- [ ] [Beşinci doğrulama](https://github.com/playerpluss-debug/kekip/actions/runs/49532642083), `6440031`: düzeltilen fixture ve canlı iki istemci senaryosu. Canlı senaryo artık kurulum başarılıysa salon adımı hata alsa da çalışır. Sonuç bekleniyor. Manuel yayın onayı verilmedi; City ve Render değişmedi.


## KEKIPOLY 3.0 · Aşama 18 — Toplu doğrulama, ilk tur · 15 Aralık 2026

- [x] Astra 6.3 son kaydı `3775d61` ile performans paketi `2a1a28b` karşılaştırıldı: 105 commit, 35 değişen dosya; City üretim dosyası yok. Zarın durak değişkeni ve taç işaretçisi gerçek kaynakta mevcut.
- [x] GitHub'ın herkese açık depo için standart ücretsiz çalıştırıcısında, yalnızca kendi YAML dosyası değiştiğinde veya manuel tetiklenince çalışan, deploy yapmayan `KEKIPOLY verification` iş akışı eklendi. İlk [koşu](https://github.com/playerpluss-debug/kekip/actions/runs/49531309002): sözdizimi ve bağımlılık kurulumu başarılı, 850 test: 834 geçti, 5 hata, 11 atlama. Ses test taklidi eksikleri ve test-only Three.js eksikliği saptandı.
- [x] Ses test taklitleri yeni ana kazanç, erişilebilirlik, sessiz ve bağlantı duraklatma kontrollerine uyumlu hale getirildi. Üretim bağımlılıklarını değiştirmeden CI'ya tarayıcıyla aynı sabit Three.js sürümü eklendi. [İkinci koşu](https://github.com/playerpluss-debug/kekip/actions/runs/49531554073): 858 test, 856 geçti, 2 hata, sıfır atlama. Yeni ekonomi, relief, ses, performans ve avatar optimizasyon testleri geçti. İki hata eski harita-içi final sahnesi beklentisine ait.
- [x] Refleks'te eski deneme onaylarının yeni denemeyi açması engellendi. Finalde kazanan isim plakası yalnızca çizim süresince saklanır ve geri yüklenir; final testleri yeni gerçek Three.js podyumunda taç görünürlüğü, 2/8 eşit kazanan, kamera, azaltılmış hareket, karakter üst öğesi ve konum geri yükleme üzerinden çalışacak şekilde güncellendi. Tarayıcı final fixture'ı sonuç paneli alanını da kontrol eder; mobil otomatik çözünürlük kabulü 0.75–1 aralığıdır.
- [x] [Üçüncü koşunun](https://github.com/playerpluss-debug/kekip/actions/runs/49531876199) `f863b6f` Node/sözdizimi işi başarılı: 858/858 geçti, sıfır hata, sıfır atlama. Tarayıcı işi oyun açılmadan Ubuntu 26.04 ve Playwright 1.55 uyumsuzluğunda durdu; tarayıcı testi geçmedi.
- [ ] [Dördüncü koşu](https://github.com/playerpluss-debug/kekip/actions/runs/49532108366) `a414a3b`: tarayıcı çalıştırıcısı Ubuntu 24.04 olarak sabitlendi. Sekiz salon, final fixture ve iki istemci lobi/zar/sohbet/yeniden bağlantı/ilk mini oyun senaryolarının güncel sonucu bekleniyor. Üretim kodu üçüncü koşuya göre değişmedi.
- [ ] Gerçek fiziksel cihaz, normal oyun sürelerinde tüm mini oyunların oynanması, 2–8 kişilik tam maç, görüntü ve ses kullanıcı kabulü, önceki harita/karakter/eşya açık maddeleri. Render deploy yok; 19. aşamaya onay verilmedi.


## KEKIPOLY 3.0 · Aşama 17 — Performans optimizasyonu · 15 Aralık 2026

- [x] Otomatik grafik modunda sürekli yavaş karelerde çözünürlük 0.125 adımla düşürülür, yeterince uzun süre hızlı karelerde tekrar artırılır. Alt sınır 0.75 (cihaz üst sınırı daha düşükse o değer); manuel yüksek/tasarruf tercihleri değişmedi. Gölge uyarlaması korunuyor.
- [x] Değişmeyen ekonomi HUD'u sunucu heartbeat/snapshot tekrarlarında baştan oluşturulmaz. Gerçek ekonomi, rota, seçim, tur, oyuncu konumu değişiklikleri ve panel aç/kapat eylemi yeniden çizim tetikler. Harici dükkân gizleme önbelleği geçersiz kılar.
- [x] Salon önizleme çizimi GPU kare kapısına taşındı. Mini oyun ve final sırasında görünmeyen tahta efektlerinin kare başı güncellemesi atlanır. Gizli sekmede çizim atlanır; WebGL context loss durumunda yeni GPU işi başlatılmaz. Mevcut karakter geometri optimizasyonları ve sunucu fiziği korunuyor.
- [x] arenaWorldAudit.performance alanı yaklaşık FPS, GPU bekleme nedeniyle atlanan kareler, ortalama CPU kare süresi, piksel oranı, gölge durumu ve renderer geometri/doku sayılarını kaydeder. Bu değerler henüz gerçek cihazdan ölçülmedi.
- [x] Saf çözünürlük hesabında 9, HUD imzasında 7 kontrol başarılı; test/crown-adaptive-performance.test.mjs dosyasına üç regresyon testi eklendi. Tam Node test paketi ve gerçek tarayıcı/cihaz ölçümleri henüz çalıştırılmadı.
- [ ] 18. aşama: birikmiş değişikliklerin toplu sözdizimi/entegrasyon ve mümkün olan otomatik testleri, gerçek maç ve görsel kabul kontrolleri. 19. aşama: doğrulanmış manuel yayın hazırlığı. City ve Render yayını değişmedi.


## KEKIPOLY 3.0 · Aşama 16 — Ekonomi ve oyun dengesi · 15 Aralık 2026

- [x] Mevcut 5/10/15 tur fiyatları (60/65/80 KA), başlangıç bakiyeleri (60/50/50 KA), on eşya fiyatı, bölge ödülleri ve mini oyun ödülleri incelendi. Henüz gerçek maç sonuçları olmadığından fiyatlar ve mevcut ödül eğrisi korunuyor. Sekiz kişilik normal ödüller 40/30/25/20/15/10/5/3, final kaosunda %50 artış ve yuvarlama korunuyor.
- [x] Beş turluk maçlarda, güvenli adaylar arasından 4–10 yürüyüş adımı içinde ödeme gücü olan bir oyuncunun ulaşabileceği taç konumlarına öncelik veriliyor. Böyle aday yoksa önceki kısa maç adaylarına dönülür. Konum rastgeleliği, boş durak şartı ve oyuncunun hemen önünde taç doğmaması kontrolleri korunuyor. Bu değişiklik kısa maçta erişilebilir satın alma fırsatı hedefler; tacın mutlaka alınacağını garanti etmez ve varlıklı oyunculara avantaj etkisi gerçek maçta gözlenmelidir.
- [x] Kalkan tarafından engellenen ama envanterden harcanan avantaj kartı artık eşya kullanım istatistiğine sayılıyor; isabet ve KA transferi gerçekleşmiyor. Ödül hesabı dışa aktarılan saf yardımcıya taşındı, geçerli oyuncu/sıra kombinasyonlarındaki değerler değiştirilmedi.
- [x] 2–8 kişilik normal/kaos ödülleri için 70 sayısal kontrol, kısa maç taç adayları için 7 senaryo kontrolü başarılı. Dört regresyon testi (gerçek modül çağrıları, rota adayları, ödüller ve kalkan) test/crown-economy-regression.test.cjs dosyasına eklendi; henüz çalıştırılmadı.
- [ ] Tam ekonomi simülasyonu, gerçek 2–8 kişilik 5/10/15 tur maçları, taçsız maç oranı, lider avantajı, kart satın alma tercihleri, yeniden bağlantı ve tam test paketi doğrulaması açık. City ekonomisine ve Render yayınına dokunulmadı.
- [ ] Sırada 17. aşama: performans ve kaynak kullanımı; ardından toplu test ve manuel yayın hazırlığı. Önceki görsel kabul maddeleri açık kalır.


## KEKIPOLY 3.0 · Aşama 15 — Final ve ödül töreni · 15 Aralık 2026

- [x] Maç sonu için dünya haritasından ayrı kraliyet podyumu eklendi. Tek WebGL renderer, sekiz ayrı platform, sunucunun sıralamasına bağlı altın taçlar, 64 parçacıklı instanced kutlama ve mevcut karakterlerin geçici sahneye alınması. Render tamamlandığında karakterlerin önceki konumu, dönüşü, üst öğesi ve görünürlüğü geri yüklenir.
- [x] Ortak şampiyonlar dahil tüm katılımcılar sıralamaya göre dizilir. Mobil ve masaüstünde sonuç paneli için ayrılan alan üzerinden kamera kadrajı hesaplanır. Azaltılmış hareket tercihinde final dansı, kamera hareketi ve konfeti kapalı.
- [x] Final sonuç kartında kendi sıra/taç/KA/galibiyet bilgileri ve tüm oyuncuların unvanları, görevleri ve eşya kullanımları düzenlendi. Sıralama kuralı sunucu compare fonksiyonuyla doğrulandı (taç, KA, mini oyun galibiyeti; eşitlikte ortak sıra). Rövanş lobisi ve oyun merkezi bağlantıları korunuyor.
- [x] 2–8 katılımcı, bütün olası şampiyon sayıları ve beş ekran oranıyla 175 yerleşim hesabı kontrol edildi; platform merkezlerinin çakışmaması ve sayısal sınırlar doğrulandı. Bu, gerçek kamera/rig görüntüsü veya tam proje testi değildir. Modül sürümleri güncellendi; ekonomi ve sunucu değişmedi.
- [ ] Tarayıcıda gerçek karakter yüksekliği, ön/arka sıra görünürlüğü, uzun isimler ve ortak şampiyonluk, mobil sonuç paneli, tekrar bağlanma ve finalden lobiye dönüş testleri bekliyor. Render deploy yok.
- [ ] Sırada 16. aşama: ekonomi ve oyun dengesi; ardından performans, toplu test ve manuel yayına hazırlık.


## KEKIPOLY 3.0 · Aşama 14 — Müzik ve ses efektleri · 15 Aralık 2026

- [x] Mevcut özgün altı bölge müzikleri, salon temaları, ortam sesleri ve efekt motifleri korunarak ortak ses miksajına tepe sesleri azaltan dinamik kompresör, ana kazanç ve eşzamanlı ses kaynağı sınırı eklendi. Müzik, ortam ve efekt ses seviyeleri ayrı kalır.
- [x] Salonlarda üst çubuk gizlendiğinde ortak ses ayarları açılabilir sohbet paneline taşınıyor. Ana sessize alma, arka plan sekmesi ve bağlantı kaybı durumlarında ses üretimi sınırlandırıldı; Cam Geçit, Denge ve Buz Pisti efektleri ana sessize alma durumuna uyuyor.
- [x] Tam Zamanında aktif fazında ritmik müzik, ortam ve efektler susturuluyor; canlı sayaç veya zaman ölçme ipucu eklenmedi. Tur değerlendirmesine dönüldüğünde kayıtlı ses tercihleri geri uygulanır.
- [x] Yeniden bağlantıda ilk maç durumundaki eski taç/ödül/sıra olayları ve zar sesleri başlangıç kabul ediliyor; yeni olay sesleri korunuyor. Şans, Denge ve Buz Pisti final/elenme seslerindeki çift oynatma azaltıldı.
- [ ] Gerçek Web Audio ve tarayıcı testi, ses dengesi dinleme kontrolü, mobil otomatik oynatma izni, sahne geçişleri ve yeniden bağlantı doğrulaması yapılmadı. Bu aşamada yeni dış ses dosyası veya ücretli varlık kullanılmadı. Render deploy yok.
- [ ] Sırada 15. aşama: final ve ödül töreninin mevcut kodu, sıralama/ödül açıklığı, kamera ve görsel kabul; ardından ekonomi, performans, genel testler, manuel yayın hazırlığı.


## KEKIPOLY 3.0 · Aşama 13 — Lobi ve oyun arayüzleri · 15 Aralık 2026

- [x] Sekiz karakterli mevcut lobi korunarak yeşil hazır düğmesi, hazır ilerleme çubuğu, oyuncu kartları, oda sahibi ve kendi koltuğu daha belirgin hale getirildi. Dar ekranlarda davet kodu ve kontrol alanları düzenlendi.
- [x] Lobi sohbeti yeni mesaj bildiriminin yanlış DOM öğesini kullanması düzeltildi. Davet kodu ve bağlantısı ayrıştırma, eski bağlantının komut onaylarını yok sayma, çevrimdışıyken mevcut koltukları soluk ve eylemleri kilitli gösterme eklendi. Yeniden bağlanınca güncel oda durumuna dönülür. Altı davet kodu örneği saf JS ile doğrulandı.
- [x] Mini oyun hazırlığında eski turdan kalan hazır onayları ayıklandı, başlama kesinleştiğinde düğme kilitleniyor, küçük ekranlar için hazırlık kartı sıkıştırıldı. Sohbet mini oyunlarda da açılabilir; mevcut sohbet sunucu sözleşmesi değişmedi.
- [ ] Gerçek tarayıcı/cihazda sekiz portre, sohbetin oyun paneli ile çakışmaması, yeniden bağlantı ve hazır ekranı, küçük ekran klavyesi, kaydırmasız yerleşim ve tam maç testleri bekliyor. Sunucu/City değişmedi, Render deploy yok.
- [ ] Sırada 14. aşama: müzik ve ses efektleri, ardından final töreni, ekonomi, performans ve toplu doğrulama.


## KEKIPOLY 3.0 · Mini oyun revizyonu 8/8 — Şans Butonları · 15 Aralık 2026

- [x] Buton basışı sunucu onayı gelene kadar kilitli; başarılı istekte yeni faz beklenir. Sıraya ve erişim mesafesine göre seçim göstergesi, 15 saniyelik süre çubuğu, yalnızca sunucu sonucu geldikten sonra güvenli/elenme renkli halkaları.
- [x] Faz geçmişi değişebilir istemci stats nesnesinden bağımsız tutuluyor. Yalnızca yeni açığa çıkan sonuç için ses, el erişimi ve tepki animasyonu; yeniden bağlantıda eski olay tekrarlanmıyor.
- [x] Finaldeki 36 parçacık tek InstancedMesh ile çiziliyor; azaltılmış hareket tercihi korunuyor. Yakın buton ve faz geçişi yardımcı fonksiyonlarında 37 JS kontrolü yapıldı. Sunucu tuzağı, rastgele seçim, hareket kuralları, eleme, süre, City ve ekonomi değiştirilmedi.
- [ ] Sekiz mini oyunun tamamında kod revizyonu yapıldı; bu nihai oynanabilirlik onayı değil. Gerçek tarayıcı, normal hareket, mobil, 2–8 oyuncu, sonuç animasyonları ve tam maç testleri açık.
- [ ] Sırada genel proje doğrulaması: 13–19. aşamalarda lobi/HUD, ses, final, ekonomi/tempo, performans, test ve manuel yayına hazırlık; önceki harita, karakter ve eşya görsel kabul maddeleri korunuyor. Render deploy yok.


## KEKIPOLY 3.0 · Mini oyun revizyonu 7/8 — Tam Zamanında · 15 Aralık 2026

- [x] Salondaki ritmik dekor animasyonu sabitlendi; aktif oyunda zamanı ölçmek için kullanılabilecek periyodik görsel ipucu kaldırıldı. Canlı sayaç veya rakibin basışını bildiren hareket eklenmedi.
- [x] Hamle gönderilirken buton kilitleniyor; eski tur veya bağlantı onayı yeni hamleyi etkilemez. Yeniden bağlantıda eski basış animasyonu oynatılmaz. Bağlantı kaybında hedef süre ekrandan gizlenir.
- [x] Yalnızca tur değerlendirmesi ve finalde hedef süre ile gerçekleşen süreyi aynı ölçekte gösteren karşılaştırma çubukları eklendi; erken/geç/tam isabet ve ceza bilgisi korunuyor.
- [x] Karşılaştırma hesabında 24 JS kontrolü yapıldı. Modül sürümleri yenilendi. Üç tur, mevcut hedef aralıkları, on saniye cevap penceresi, sunucu zamanlaması ve ödül kuralları değişmedi.
- [ ] Gerçek tarayıcıda ritmik ipucu yokluğu, sonuç çubukları, mobil giriş, gecikme adaleti, 2–8 oyunculu ve tam proje testleri bekliyor. Render deploy yok.
- [ ] Sırada Şans Butonları; ardından genel doğrulama.


## KEKIPOLY 3.0 · Mini oyun revizyonu 6/8 — Hedef Boyu · 15 Aralık 2026

- [x] Hedef ve seçenek görselleri sunucu tarafından bildirilen süre dolduğunda istemcide gizleniyor; gecikmiş snapshot ekstra inceleme süresi vermiyor. Bağlantı kesilince eski görsel kaldırılıyor. Mevcut hedef ve seçenek ölçeği korundu.
- [x] Seçim gönderim kilidi, eski istek onaylarının yeni turu etkilememesi, istasyonların cevaplanma ışığı ve yalnızca yeni cevaplarda el erişim animasyonu. Yeniden bağlantıda geçmiş cevaplar hareketi yeniden tetiklemez. Süre çubuğu faz süresine göre ayarlanıyor.
- [x] İki saf yardımcı fonksiyonda 32 JS kontrolü yapıldı. Modül sürümleri yenilendi. Üç tur, iki saniye hedef gösterimi, beş saniye cevap penceresi, sunucu sıralaması, City ve ekonomi korunuyor.
- [ ] Gerçek tarayıcıda hedef ve seçenek piksel ölçeği, süre sonu gizleme, bağlantı, mobil ekran, 2–8 oyuncu ve tam proje testleri bekliyor. Render deploy yok.
- [ ] Sırada Tam Zamanında ve Şans Butonları.


## KEKIPOLY 3.0 · Mini oyun revizyonu 5/8 — Renk Farkı · 15 Aralık 2026

- [x] Seçim gönderildikten sonra yeni soru gelene kadar giriş kilidi; gecikmiş onay yeni sorunun düğmelerini açmıyor. Yalnızca sunucunun kabul ettiği yerel seçimde el/kol basış hareketi, diğer oyuncularda tarafsız ilerleme ışığı. Zaman aşımı doğru seçim gibi gösterilmez.
- [x] Dört saniyelik sunucu penceresine bağlı süre çubuğu; rakip ilerlemesi değişmedikçe liste yeniden oluşturulmaz. Bağlantı kopunca eski renk sorusu gizlenir. Ekran dokusu yükleme hatasında sonraki snapshot ile yeniden denenebilir.
- [x] Sonuçlarda soru bazında seçim ve doğru kare bilgisi erişilebilir açıklama olarak ekleniyor; maç sırasında doğru cevap açıklanmıyor. Mevcut PNG renkleri, ışıklandırmadan bağımsız görüntü, süre, on soru ve sunucu sıralaması korundu.
- [x] İki saf yardımcı fonksiyon için 24 JS kontrolü gerçekleştirildi. Modül sürümleri yenilendi. City ve sunucu kodu değişmedi.
- [ ] Gerçek tarayıcıda renk eşitliği, mobil ekran, gecikmiş onay, dokunma, 2–8 oyuncu, performans ve tam proje testleri bekliyor. Render deploy yok.
- [ ] Sırada Hedef Boyu, Tam Zamanında, Şans Butonları.


## KEKIPOLY 3.0 · Mini oyun revizyonu 4/8 — Refleks · 15 Aralık 2026

- [x] 3D sinyal ekranına renk yanında okunabilir işaret ve metin eklendi; BAS yalnızca sunucu yeşil fazı yayınladığında görünür. İstemci gelecekteki sinyali tahmin etmez.
- [x] Her oyuncunun istasyonunda isabet, erken basış ve süre dolumu için bağımsız buton/halka renkleri. Yumuşak basılı tutma ve bırakma animasyonu ortak el erişim sistemiyle eşleşiyor. Anlık deneme süresi ve toplam süre ayrı gösteriliyor.
- [x] Yeniden bağlantıda önceki yanıtlar yeni basış animasyonu oluşturmaz; bağlantı kesilince ekran bekleme durumuna geçer. İstemci modül sürümleri yenilendi.
- [x] Saf sinyal ve animasyon hesaplarında 36 kontrol yapıldı. Sunucunun üç denemesi, rastgele sinyal zamanlaması, ceza, sıralama ve ödül kuralları değiştirilmedi.
- [ ] Tarayıcıda ekran okunabilirliği, gerçek el/buton teması, mobil giriş ve gecikme adaleti, çok oyunculu ve tam proje testleri bekliyor. Render deploy yok.
- [ ] Sırada Renk Farkı, Hedef Boyu, Tam Zamanında, Şans Butonları.


## KEKIPOLY 3.0 · Mini oyun revizyonu 3/8 — Buz Pistinde İtişme · 15 Aralık 2026

- [x] Sunucu tarafından doğrulanan isabet, boşa itişten farklı altın renkli temas halkası ve kar sıçraması ile ayrılıyor. Buz kırıkları ve kar parçacıkları iki InstancedMesh havuzuna taşındı; önceki 136 ayrı parçacık mesh'i kaldırıldı.
- [x] Oyuncunun mevcut konumu ve dışa doğru hızı üzerinden kişisel kenar tehlike göstergesi ve uyarı halkası eklendi. Bu yalnızca görsel risk tahminidir; çarpışma veya eleme kararı değildir. Kayma çizgileri hıza göre uzuyor.
- [x] Düşüş süresi sunucunun eleme zamanından hesaplanıyor. Bağlantı kesilince efekt/ses temizliği ve yeniden bağlantıda itiş geçmişinin yeni olay gibi oynatılmaması için başlangıç durumu eşleştirildi.
- [x] Kenar riski hesabında 45 sayısal kontrol yapıldı. Modül sürümleri güncellendi; 75 saniye, daralma, 3 saniyelik itiş bekleme süresi, sunucu fiziği ve ödüller değişmedi.
- [ ] Gerçek cihazda isabet, buz parçalarının görsel sıralaması, mobil performans, yeniden bağlanma, 2–8 kişilik maç ve tam proje testleri bekliyor. Render deploy yok.
- [ ] Sırada Refleks, Renk Farkı, Hedef Boyu, Tam Zamanında, Şans Butonları.


## KEKIPOLY 3.0 · Mini oyun revizyonu 2/8 — Denge Savaşı · 15 Aralık 2026

- [x] Platformun çevresine sunucudan gelen eğime göre renk değiştiren 24 alçak tehlike işareti eklendi; tek instanced mesh, eğim anlamlı değiştiğinde renk güncellemesi. Tehlikeli yönü görsel olarak okuma kolaylaşır.
- [x] Kayma izleri kayma şiddetine göre uzuyor. Düşüş animasyonu sunucu eleme zamanına bağlı; platformdan ayrılan karakter dünya koordinatında aşağıya ve az miktarda dışa ilerliyor. Azaltılmış hareket tercihi ve kopan bağlantıda ses temizliği korundu.
- [x] Yeni saf yardımcı hesaplar için 101 JS sayısal kontrol yapıldı (96 eğim örneği, 5 düşüş zamanı). İstemci sürümleri yenilendi; 75 saniyelik süre, fizik, çarpışma, ödül ve City değişmedi.
- [ ] Gerçek cihazda eğim göstergeleri, kamera, düşüş, kayma ve 2–8 kişilik oyun kabulü yapılmadı. Tam proje testi çalıştırılmadı.
- [ ] Sırada Buz Pistinde İtişme ve diğer beş mini oyun. Render deploy yok.


## KEKIPOLY 3.0 · Mini oyun revizyonu 1/8 — Cam Geçit · 15 Aralık 2026

- [x] Cam kırılması yalnızca sunucuda yeni kırılan cam için tetikleniyor. Kısa çatlak çizgileri, 16 farklı açılı parça, yerçekimli düşüş ve küçülerek kaybolma eklendi. 96 ayrı parça mesh yerine tek InstancedMesh ve 96 parçalık sabit havuz; azaltılmış hareket tercihinde kırılma efektleri kapalı.
- [x] Düşüş kamerası, yarış bitirildikten sonraki seyirci takibi ve köprü altında iki instanced dekor grubu geliştirildi. Bağlantı kopunca eski efekt ve sesler temizleniyor; geri dönünce mevcut cam durumu başlangıç kabul ediliyor.
- [x] Ana tahta modül sürümleri yenilendi. 3×8 düzen, 150 saniye, hareket girdisi, cam çarpışmaları, fizik, ödüller ve sunucu kodu değiştirilmedi.
- [ ] Gerçek Chromium görüntüsü, cam parçalarının şeffaflık sıralaması, düşüş/seyirci kamerası, dokunmatik kontrol, 2–8 oyunculu fizik ve performans kabulü yapılmadı. Tam proje testi çalıştırılmadı. Bu kayıt geliştirme adımıdır, nihai kalite onayı değildir.
- [ ] Sırada Denge Savaşı ve Buz Pistinde İtişme, sonra Refleks, Renk Farkı, Hedef Boyu, Tam Zamanında ve Şans Butonları. Render deploy yok.


## KEKIPOLY 3.0 · Zar ve taç koreografisi · 15 Aralık 2026

- [x] Sunucunun mevcut zar zamanlamasıyla ilk 760 ms içinde Gece/Gölge için kısa hazırlık ve sağ kol bırakma hareketi; mevcut rig reach çözücüsü ve azaltılmış hareket desteği kullanılıyor. Zar fiziği, sonuç, oyuncu konumu ve süreler değişmedi.
- [x] Taç kazanımı artık gerçek sunucu taç sayısı artışına ve yeni seri numarasına göre sahibine bağlanıyor. Yeniden bağlanmada eski ödül oynatılmıyor. Kısa cheer hareketi, başa göre konumlanan taç yükselmesi, hedef halkasının hafif animasyonu ve mevcut kamera/efektler korunuyor.
- [x] Yeni iki saf yardımcı fonksiyonda 30 JS aritmetik ve olay senaryosu kontrol edildi. Modül önbellek sürümleri güncellendi. City, sunucu, ekonomi ve kayıtlı karakterler değiştirilmedi.
- [ ] Tam proje testi ve gerçek tarayıcı/cihaz görüntüsü çalıştırılmadı. Zarın elle görsel teması, taç sahnesi, kamera, gerçek oyuncu rigleri ve performans kabulü açık. Önceki açık maddeler korunuyor.
- [ ] Sonraki büyük çalışma: sekiz mini oyunun revizyonu; özellikle Cam Geçit, Denge Savaşı, Buz Pistinde İtişme. Render deploy yok.


## KEKIPOLY 3.0 · Kart ve karakter koreografileri · 15 Aralık 2026

- [x] On avantaj kartının her biri için farklı sağ el/kol hedef yüksekliği, mesafesi, yönü ve yumuşak geçiş profili eklendi. Gece/Gölge ortak rigindeki mevcut reach çözücüsü kullanılıyor; hedefli üç kartta rakip de tepki veriyor. Azaltılmış hareket, yürüyüş, salon ve final animasyonları korunuyor.
- [x] Kart modeli ve karakter hareketi aynı istemci olay başlangıcını kullanıyor. Yeniden bağlanma, eski snapshot, tekrar eden seri ve sonraki turda kart koreografisi başlatılmıyor. Kalkanla engellenen saldırıda hedefte kalkan halkaları, roket kartında yükselen model eklendi. İstemci efekt geçmişi değiştirilebilir stats nesnesinden bağımsız tutuluyor.
- [x] Yeni modüllerin önbellek sürümü güncellendi. Fiyat, eşya sayısı, hedef seçimi, ödül, sunucu yetkisi, City ve karakter assetleri değişmedi.
- [ ] Rig hareketlerinin gerçek Gece/Gölge görüntüsünde el konumu, kart ile temas, hedefe bakış, kalkan, tüm on kart ve düşük FPS davranışı doğrulanacak. Tam vücut özgün koreografi ve roket üzerinde sürüş henüz tamamlanmadı. Bu oturumda tarayıcı/Node proje testleri çalıştırılmadı.
- [ ] Sonraki iş: zar/taç ve kart koreografilerinin kalan detayları, ardından sekiz mini oyun revizyonu. Arazi ve geçitlerin görsel kabulü, gerçek cihaz, tam maç ve Avatar30 kontrolü açık. Render deploy yok.


## KEKIPOLY 3.0 · Bölgesel geçit görünümü · 15 Aralık 2026

- [x] Kraliyet vapuru (#3), peri patikası (#11), buz kaydırağı (#16), saray tüneli (#24), lav köprüsü (#30) ve antik kapı (#40) için birbirinden ayrılan, durak kenarında alçak 3D işaret modelleri eklendi. Hedef bölgenin rengi sunucu snapshot'ından alınır; kapalı lav geçidinde çerçeve kalır, aktif halka ve ışık işaretleri gizlenir. Azaltılmış hareket desteklenir.
- [x] Altı görsel başlangıç kimliği sunucunun altı geçit kimliğiyle eşleşiyor. İstemci modül sürümleri arazi, geçit ve yönetmen güncellemelerini yükleyecek şekilde yenilendi. Sunucu, City, ekonomi, duraklar ve hareket grafı değiştirilmedi.
- [ ] Fiziksel yeni tünel/nehir rotası oluşturulmadı; bu paket var olan isteğe bağlı geçitlerin görsel ayrımıdır. Gerçek tarayıcıda durak kenarı açıklığı, kapalı/açık durum, kamera ve mobil performans kontrolü bekliyor. GitHub doğrudan klonlama DNS hatası nedeniyle çalışmadı; test koşusu yapılmadı. Render deploy yok.
- [ ] Sırada eşya ve karakter koreografileri, ardından mini oyun etkileşimleri; arazi/bağlantı görsel kabulü ve tam maç doğrulaması hâlâ açık.


## KEKIPOLY 3.0 · İç arazi kabartıları · 15 Aralık 2026

- [x] İç adaya altı bölgenin farklı yükseklik profillerini ve yumuşak renk geçişlerini kullanan tek statik arazi katmanı eklendi. Göl, köprü, kale, tören alanı, yürüyüş koridorları ve ayrılmış parseller korunuyor. Oyun kuralları ve City değişmedi.
- [x] 6.625 köşe / 12.672 üçgen; tek ek mesh, yeni doku veya kare başına animasyon yok. Koridor uzaklığı bir kez hesaplanıyor ve yüzey normalleri yukarı bakıyor.
- [x] İlk yükseklik formülü için 636 aritmetik kontrol yapıldı. Mevcut rota/parsel hesabının ayrı JS rekonstrüksiyonunda 47 parsel, 189 köşe 0,15 birim üzerinde ve yaklaşık 1,04 birim en yüksek kabartı ölçüldü. Bu, gerçek Three.js render testi değildir.
- [ ] test/crown-relief.test.mjs eklendi; repo klonlaması DNS erişimi olmadığı için çalıştırılamadı. Tarayıcı görüntüsünde doğal arazi görünümü, sahne performansı ve ek tünel/su bağlantıları hâlâ açık. Deploy yapılmadı.
- [ ] Sonraki iş: doğal araziyi görsel olarak derinleştirme ve bölgesel geçitler; ardından karakter/eşya koreografileri ve mini oyunlar.


## KEKIPOLY 3.0 · Devir ve mini oyun podyumu · 15 Aralık 2026

- [x] Astra'nın son kayıtlı açılış/performans paketi 3775d61d esas alındı. Önceki City ve oyun çalışmaları korunuyor.
- [x] a26efab3: Bir, iki ve üç sıralı oyuncu için ekran oranına duyarlı podyum yerleşimi, portrede derinlikli düzen, kamera mesafesi hesabı, basamak işaretleri, sahne zemini, ek kenar ışığı ve 48 parçacıklı yeniden kullanılan konfeti grubu. Azaltılmış hareket tercihinde konfeti ve sıçrama kapalı. Sunucu, ödül, maç süresi ve City değişmedi.
- [x] Kamera yerleşimi formülü için 7 ekran oranı × 3 oyuncu sayısı, 21 aritmetik sınır/çakışma kontrolü başarılı (tarayıcı testi değildir).
- [ ] Yeni podyumun gerçek Three.js görüntüsü, fiziksel mobil cihaz, gerçek maç, oyuncu pozları ve GPU performansı doğrulanacak. Bu oturumda yerel repo klonlama ağ erişimi başarısız olduğundan Node/Chromium proje testleri çalıştırılmadı.
- [ ] Kalan öncelik: doğal iç arazi ve kesintisiz bağlantılar; eşya/karakter koreografileri; sekiz salonun oyun fiziği ve etkileşimleri; ses/arayüz/tören kabulü; 2–8 oyunculu tam maç, Avatar30 bağımsız kabulü ve nihai birleşik doğrulama. Önceki üç 3.0 kontrol listesi geçerlidir.
- [ ] Render yayını yapılmadı; nihai manuel deploy onayı verilmedi.


## KEKIPOLY 3.0 · Açılış ve mobil eşitleme · 15 Aralık 2026

- [x] Sunucu her durum iletisine sıra numarası ekliyor. İstemci eski yanıtları eliyor ve açılış geçişi gecikirse güncel durumu tekrar istiyor. Oyun kilidini yalnızca sunucu açıyor.
- [x] Yükleme bildirimi çizim döngüsünden ayrıldı. Maç bağlantısında WebSocket öncelikli, polling yedek taşıma olarak kullanılabiliyor. GPU çizim kuyruğu sınırlandı. Otomatik mobil ayarında gölgeler performansa göre açılıyor.
- [x] Gece ve Gölge için lobi ve tahta çiziminde sadeleştirilmiş üçgen indisleri kullanılıyor. GLB dosyaları ve City değişmedi. Seçilen yoğun parçalarda üçgen sayısı yaklaşık %90 azaldı. Dosya boyutu aynı. Kaynak [meshoptimizer 0.23.0](https://www.npmjs.com/package/meshoptimizer/v/0.23.0), [MIT lisansı](public/party-lab/meshoptimizer/LICENSE.md). WebAssembly yoksa özgün model kullanılıyor.
- [x] 62 hedefli test geçti. Yerel Chromium'da iki oturum, masaüstü ve mobil dokunmatik görünüm, azaltılmış hareket, yazılımsal WebGL ve hızlandırılmış sunucu saatiyle açılış, kamera, sohbet, iki hamle, tekrar bağlanma, hazır olma ve ilk mini oyuna giriş geçti. Portreler ayrıca incelendi.
- [ ] Standart ekran görüntülü test zaman aşımına uğradı. Başarılı tanı koşusunda sayfa ekran görüntüleri alınmadı. Zorunlu bağlantı kesme öncesinde ayrıca bir ping zaman aşımı yaşandı ve istemci döndü. Normal hareketle fiziksel telefon, tam maç ve uzun süreli bağlantı hâlâ doğrulanmalı. Render yayını yapılmadı.

## KEKIPOLY 3.0 · Rotalar ve görevler · 15 Aralık 2026

- [x] #8, #15, #22, #29 ayrımları bir sonraki kavşağa kadar uzuyor. Dört yükseltilmiş köprünün yürüyüş eğrisi ve destekleri ortak örneklerden çiziliyor. Toplam 44 oynanabilir durak korunuyor.
- [x] Altı bölgede ikişer yürüyüş görevi var. Bir bölge için maç başına tek ödül veriliyor. İlerleme sunucuda tutuluyor. Tercih ekranında ödül ve rakip tuzakları görünüyor.
- [x] Kısa maçlarda 4–10 adım aralığına öncelik verildi. Yeni ağda iki oyuncu, beş tur, 60 KA için 100 yapay maçta taçsız bitiş sayısı bu ayarla 23'ten 15'e indi.
- [x] Buz geçişi, saray muhafızları, hedef oyuncu kamerası, görev ve geçit sesleri, yavaş cihazlarda portre çizim bütçesi ve otomatik gölge ayarı.
- [x] Yerel ağ ve birim kontrolleri geçti. Köprüler Chromium genel harita görünümünde incelendi. Lobi testinde iki tarayıcı oda kurdu, katıldı ve hazır oldu.
- [ ] Canlı tarayıcı testinde lobi ekran görüntüsü 90 saniyede alınamadı. Ekran görüntüsü almayan azaltılmış hareket denemesinde masaüstü ilk zara geçti, mobil açılış 30 saniyede kapanmadı. Son gölge ayarıyla cihaz performansı ve tam maç tekrar doğrulanmalı.
- [ ] Önceki listede yer alan geniş arazi, kesintisiz bölge bağlantıları, karakter koreografileri, fizik, Avatar30 ve gerçek cihaz kabul testleri sürüyor. Render yayını yapılmadı.

## KEKIPOLY 3.0 · 15 Aralık 2026 · Geliştirme kontrol listesi

- [x] 44 durağı ve yedi ayrımı koruyan isteğe bağlı altı bağlantı, değişken orman hedefi, tek turlarda açık lav köprüsü ve sunucuda ücret kontrolü.
- [x] Taç seçiminde erişim, bölge, satın alabilecek oyuncuların mesafesi ve kısa maç filtresi. scripts/crown-balance.cjs artık dallı haritayı kullanıyor. İki kişi, beş tur ve 60 KA için aynı başlangıç tohumu ile 100'er yapay maçta taçsız maç sayısı 50'den 15'e indi. İnsan oyuncu dengesi ayrıca değerlendirilecek.
- [x] Kıyı kabartıları, geçit halkaları, kamera takibi, KA geri bildirimi, kart modelleri, mini oyun podyumu ve salon etkileşimleri. Mevcut geometriler ve özgün kod kullanıldı.
- [x] Avatar30 çiziminde salt okunur karaktere konuşma konumu yazılması düzeltildi. Tarayıcı kontrolü bu noktayı geçti, yön ekran görüntüsünde zaman aşımı sürdü.
- [x] Birleşik 171 test geçti. Chromium ile ana harita ve sekiz boş salon önizlemesi incelendi. Ağ testleri hızlandırılmış yerel istemcilerle çalıştı.
- [ ] Uzun yürünebilir alternatif yollar, köprü ve tünellerin kesintisiz geometrisi, bölge görevleri, doğal iç arazi ve su geçişleri.
- [ ] Kartların tam karakter koreografisi, eşya hedef kamerası, daha kapsamlı bölgesel sesler, karakter kontrollü seçimler ve mini oyun fizik ayarlarının gerçek oyuncularla değerlendirilmesi.
- [ ] Dolu lobide ve sekiz salonda gerçek masaüstü ve mobil maç, yeniden bağlanma, cihaz performansı, görsel kabul, Avatar30 kontrolünün tamamı. Yayın bekliyor.

14 Aralık 2026 · Entegrasyon paketi. Görsel kabul ve yayın bekliyor.

[Klasik Kekipoly arşivi](https://github.com/playerpluss-debug/kekip/tree/archive/kekipoly-classic-50c590d) önceki ağacı 50c590de98a58b2de9aa38cabba1aade15b414e7 sürümünde korur. Geri dönüşte bu paketle değişen oyun dosyalarını seçerek geri alın. City ana dalını geçmişe taşımayın. Yeni canlı maçlar mülk ekonomisini yüklemez. Eski birim testleri için klasik yol korunur. Veri tabanı geçişi veya KC işlemi yok.

## KEKIPOLY 2.1 · Gerçek oyuncu geri bildirimi

33. paket canlıda denendi. Yeni sıra: (1) gerçek ayrılan yollar ve taç dağılımı, (2) binalar/ağaçlar/animasyonlar ve sarı noktaların temizliği, (3) durak tanıtımları, (4) avantaj kartı dükkânı, (5) Cam Geçit hitbox ve sıçrama, (6) sekiz salonun okunabilirliği ve 3D sahneleri, (7) müzik ve ortam sesleri, (8) kaydırmasız lobi, (9) bütünleşik kabul. 34. paket birinci aşamanın altyapısı: 44 durak korunur; yedi gerçek ayrımın ana ve yan kolunda farklı oynanabilir duraklar, eşit sayıda zar adımı ve ortak birleşme noktaları bulunur. Sunucu geçişleri graf üzerinden hesaplar; 5 saniyelik seçimde gerçek iki yol gösterilir. Taç üretiminde %85 uzak konum havuzu (mümkünse herkesten en az 7 hareket adımı), %15 tüm boş konum havuzu; yeterli uzak yer yoksa en uzak çeyreğin eşikleri kullanılır. Yeni oyun odaları bu grafı kullanır; eski izole önizleme/test yolu korunur. Sarı kestirme noktaları canlı haritadan çıkarıldı; fiziksel yan yollar eklendi. Görsel yol/çevre kabulü ve yeni testler henüz bekliyor. Diğer sekiz aşama bu pakette uygulanmadı; City/KC değişmedi, deploy yok.

**35. paket / Aşama 2:** 34. paketin [canlı tarayıcı](https://github.com/playerpluss-debug/kekip/actions/runs/49421865796) ve [tam maç](https://github.com/playerpluss-debug/kekip/actions/runs/49421865652) doğrulamaları geçti. Masaüstü/mobil ekran görüntülerinde gerçek ayrılan yollar doğrulandı, dekor hâlâ seyrek ve su üstünde küçük sarı noktalar görüldü. Yeni bölgesel ev/atölye/şale yapıları için yürüyüş koridorlarına ve mevcut yapılara çakışmayan deterministik parseller ayrıldı, ağaçlar büyütüldü, çatı/pencere/kapı detayları, dalgalanan bayrak ve baca dumanı eklendi. Bağımsız ortam noktaları, gölet üzerindeki küçük diskler ve lav kıvılcımları canlı Crown sahnesinde kaldırıldı. Yeni çevrenin tarayıcı ve görsel doğrulaması bekliyor; 3. aşamaya geçilmedi. Render deploy yok.

**36. paket / Aşama 3:** 35. paket canlı tarayıcı ve sekiz salon kontrolleri başarılı; yeni mahallelerin gerçek masaüstü/mobil görüntüsü incelendi. 36. pakette sunucu her hareket sonunda durak türünü, durak numarasını, portal hedefini, gerçek KA farkını, kazanılan eşyayı, düelloyu ve taç teklifini tek bir olay olarak bildirir. Sekiz durak için modern, 4,2 saniyelik, ekranı ve tıklamaları engellemeyen bilgi kartı eklendi; aynı snapshot tekrar animasyon başlatmaz. Mobil/masaüstü düzeni ve azaltılmış hareket tercihi desteklenir. Yeni kartın tarayıcı kabulü bekliyor. Render deploy yok.

**37. paket / Aşama 4:** [36. paket tarayıcı ve salon doğrulaması](https://github.com/playerpluss-debug/kekip/actions/runs/49424367394) başarılı. Aktif oyuncu dükkâna geldiğinde on avantaj kartının resimli kataloğu otomatik açılır; kartın adı, nadirliği, avantajı, bedeli ve satın alınabilirliği görünür. Bakiye ve envanter sayısı ile sunucu süresi gösterilir; tek satın alma kuralı, varsa taç alımı ve sırayı bitirme korunur. Okuma için satın alma hakkı olan dükkân duraklarının süre sınırı 35 saniyeye çıkarıldı (diğer durak süreleri değişmedi). Yeni ekranın doğrulaması bekliyor. Render deploy yok.

**38. paket / Aşama 5:** 37. paket birim ve tam maç testleri geçti; tarayıcı kabulü henüz tamamlanmamıştı. Cam Geçit'in görünen 1,96 birimlik çerçevesinde ayak temasına 0,18 iniş ve 0,075 destek toleransı verildi. Başarılı kenar inişi gerçek çerçeve içine yerleşir; yanlış cam, geniş boşluk ve sıra atlama kuralları korunur. Yerden yürüyüş/koşu hızı değişmedi; havadaki kontrollü hareket ve sıçrama süresi artırıldı, iki uç sütun arasındaki çapraz yol koşmadan da ulaşılabilir oldu. 32 çapraz iniş, bitiş, kenar ve boşluk senaryosu sunucu simülasyonunda kontrol edildi; gerçek tarayıcı ve dokunmatik kontrol kabulü bekliyor. Render deploy yok.

**39. paket / Aşama 6:** [38. paket Cam Geçit klavye/dokunmatik ve sunucu testleri](https://github.com/playerpluss-debug/kekip/actions/runs/49426370704) başarılı. Beş salondaki 3D yazı dokuları, mantıksal boyutlar ve soru görselleri değiştirilmeden iki kat yoğunlukla çiziliyor; mipmap ve anizotropik örnekleme eklendi. Sekiz salonun DOM yazı stili ortak netleştirme aldı. Her salona oyun alanı dışında ayrı mimari arka plan, sütun, kemer, kaplama ve bölgeye özgü dekor eklendi; donanım instancing kullanıldı, oynanış fiziği ve kamera değişmedi. Mobil tahta çözünürlüğü ve performans seçeneği korundu. Yeni sahnelerin görsel doğrulaması bekliyor. Render deploy yok.

**40. paket / Aşama 7:** 39. paketin salon tarayıcı doğrulaması henüz sürüyor. Müzik altyapısı özgün dört ölçülü armonik düzenlere dönüştürüldü: altı bölge, sekiz mini oyun, final kaosu ve maç sonu için ayrı düzenler. Bas, akor, melodik ses, yumuşak üst harmonik, eko ve ritmik vuruş katmanları; filtrelenmiş doğal ortam dokusu. Ücretli örnek veya harici müzik yok. Ortak ses bağlamı, ayrı ses düzeyleri, sessize alma, sekme görünürlüğü ve efektler korunuyor. Bölge geçişlerinde eski armoni durur. İşitsel kullanıcı kabulü ve CI bekliyor. Render deploy yok.

**41. paket / Aşama 8:** Lobi sabit ekran yüksekliği içinde yeniden düzenlendi. Sekiz portre esnek iki sıra ve dört sütunda, davet kodu ve hazır durumu üstte, karakter ve maç kontrolleri altta. Sohbet paneli açılınca sayfayı uzatmayan bir açılır kutu. Küçük ekran ve yatay ekran kuralları eklendi; 320×568, 390×844 ve masaüstünde giriş ve oda kontrollerinin görünür kalması için tarayıcı testi genişletildi. Lobi de 40. paketin müzik sürümüne geçirildi. 39. paketin eski birleşik tarayıcı çalışması iptal edilmiş; yeni birleşik doğrulama bekliyor. Render deploy yok.

**42. paket / Aşama 9:** 41. paketin release QA başarılı; sekiz salonun masaüstü ve mobil WebGL çıktıları oluşturuldu ve masaüstü görselleri incelendi. 320×568 giriş ekranı sınır testi başarısız olduğundan küçük ekranda yazı, kart aralığı ve başlık düzeni sıkılaştırıldı. Test, geçici animasyon/resize kareleri yerine gerçek yerleşimi doğrular ve başarısızlıkta koordinatları raporlar; sınır koşulları kaldırılmadı. Bağımsız Party Motion city testinde Avatar30 pilot hazır olma zaman aşımı ayrıca görüldü (KEKIPOLY değişiklikleriyle ilişki kanıtlanmadı); şehir kaynaklarına müdahale edilmedi. Birleşik kabul henüz bekliyor. Render deploy yok.

**43. paket / Nihai doğrulama:** [42. paket canlı lobi, yeniden bağlanma ve sekiz salon](https://github.com/playerpluss-debug/kekip/actions/runs/49429123334) ve [44 maç/ağ/ekonomi testi](https://github.com/playerpluss-debug/kekip/actions/runs/49429123320) başarılı. 39. paketin sekiz ayrı mini oyun tarayıcı senaryosu da başarılı. Ancak eski izole senkronizasyon senaryosunda bir istemci yeniden bağlanırken diğer istemcinin çevrimiçi alanı eski revizyonda kalmıştı. Test artık kopuşu, ardından iki istemcinin yeni çevrimiçi revizyonu almasını ve sunucu durumunu zorunlu olarak doğruluyor; oyuncu eşitliği kontrolü korunuyor. Ses testleri yayın kapısına eklendi. Avatar30 şehir pilotu bağımsız zaman aşımı nedeniyle genel şehir kabulü açık; şehir kodu değiştirilmedi. Render deploy yok.

## Nihai ürün yol haritası · 15 Aralık 2026

Teknik referans: [22. paket, 10/10 iş ve 43/43 birim/ağ testi](https://github.com/playerpluss-debug/kekip/actions/runs/49398478332). Bu referans görsel kabul veya gerçek cihaz testi değildir. Eski 13 aşama korunur; aşağıdaki sıra kalan ürün işlerini birleştirir. Yalnızca kabul ölçütü doğrulanınca tamamlandı işaretlenir.

| Sıra | İş | Durum / kabul |
|---|---|---|
| 1 | Ana harita: altı bölge | **Başlandı.** Birleşik arazi, özgün yer işaretleri; sahil, orman, buz, krallık, volkan, tapınak ayrı görsel denetim. Yol ve kamera güvenliği. |
| 2 | Çevre ve atmosfer | **Başlandı.** Su, lav, bayrak, rüzgâr, kar, ışık, portal; düşük maliyetli animasyon ve bölge geçişleri. |
| 3 | Karakter, zar, taç ve eşya | **Başlandı.** Giriş, gerçek kombinler, zar, satın alma ve eşya efektlerinin görsel kontrolü. |
| 4 | Lobi, arayüz, sekiz salon | **Başlandı.** Masaüstü/mobil okunabilirlik, 8 karakter, sohbet ve salonların özgün görsel revizyonu. |
| 5 | Ses | **Başlandı.** Bölgesel ambiyans, oyun ve eşya efektleri; müzik/ortam/efekt ayarı, dinleme kabulü. |
| 6 | Final Kaosu ve tören | **Başlandı.** Podyum, kazanan, unvanlar, taçlar, sonuç ve rövanş; görsel/işitsel kabul. |
| 7 | Nihai bütünleşik kabul | **Başlandı.** Oyun Merkezi giriş/dönüş, gerçek 2–8 oyuncu, 5/10/15 tur, cihaz, performans, lisans, manuel yayın kontrol listesi. |

**Harita paketi 1 (paket 23):** Canlı Taç Yarışı'nda eski sekiz mülk bölgesinin binaları, arazi dekoru ve ekstra ev yüklemesi ayrıldı; ortak ada, su, köprüler, kale ve göl korundu. Yeni kesintisiz altı renkli arazi kuşağı ve her bölgeye bir özgün prosedürel yer işareti eklendi: kavisli gövde ve hareketli yelkenli, büyülü ağaç, buzul, kraliyet rotundası, lav krateri, tapınak portalı. Yapı konumları gerçek rota örneklerine karşı ayrıldı; eski Crown dekor diskleri canlı maçtan kaldırıldı. Klasik önizleme ve ayrı mini oyun test ortamı korunur. Yeni yapıların kamera saydamlığına katılması sağlandı. Oyun kuralları, duraklar, kestirmeler, KA/KC ve City değişmedi. Geometri ve tarayıcı testi bekleniyor; ekran görüntüsü kabul edilmeden görsel tamamlanma iddia edilmez. Sonraki iş: sahil/orman detayları ve altı bölgenin görüntü denetimi. Render deploy yok.

**Harita paketi 2 (paket 24):** Paket 23 Crown geometri/birim adımı ve ayrı release QA başarılı; canlı tarayıcı koşusu kontrol sırasında sürüyordu. Korsan Sahili'nin gemisine kavisli küpeşte, güverte kamarası ve hareketli su yüzeyi; sahile kumaş tenteli pazar ve rüzgârda hareket eden biçimlendirilmiş palmiye yaprakları eklendi. Ormana farklı biçimli ikinci ağaç ve mantar bahçesi eklendi. Ek yer işaretleri aynı sürekli rota, ada sınırı ve plaza koridoru rezervasyonu ile konumlandırılıyor; yeni yapılar kamera saydamlığına dahil. Ortak geometri ve materyaller yeniden kullanılıyor. Klasik mod, sunucu, ekonomi, City ve oyun akışı değişmedi. Yeni geometri testi ve gerçek ekran görüntüsü kontrolü bekleniyor. Sonraki iş Buz Vadisi ve Kraliyet Krallığı; görsel kabulden önce altı bölgenin tamamı incelenecek.

**Harita paketi 3 (paket 25):** Paket 23 canlı lobi/maç, yeniden bağlanma ve sekiz salon WebGL koşusu başarılı; paket 24 geometri/birim adımı başarılı, canlı test kontrol sırasında sürüyordu. Buz Vadisi'nde katmanlı buzul, çatlaklı donmuş gölet, karlı köknarlar ve hafif kar animasyonu; Kraliyet Krallığı'nda altın korniş detayları, taş havuzlu hareketli çeşme ve mor çatılı açık kemerli köşk eklendi. Dört yeni konumun rota, ada sınırı ve diğer yapı mesafeleri hesaplandı. Yeni geometri/tarayıcı testi henüz doğrulanmadı. Klasik mod, sunucu, ekonomi, City ve oyun akışı değişmedi. Sonraki iş Volkan Diyarı ve Kayıp Tapınak. Görsel kabul açık, deploy yok.

**Harita paketi 4 (paket 26):** Paket 25 Crown geometri/birim adımı başarılı; canlı koşu son kontrolde sürüyordu. Volkan Diyarı'na aşınmış krater yüzeyi, hareketli lav yatağı, koyu bazalt sütunları ve sıcak ışıklı lav kıvılcımları; Kayıp Tapınak'a taş kabartmalar, güneş sunağı, yüzen kristal ve sarmaşıklı antik kalıntılar eklendi. Altı ana yapı + on iki ikincil yer işaretinin konumları sürekli rota ile mesafe, ada sınırı ve plaza koridoruna göre hesaplanıyor. Altı bölgenin ilk detaylandırma turu tamamlandı; gerçek ekran görüntüsü ve görsel bütünlük incelemesi bitmedi. Sıradaki iş: tüm haritayı tek görsel kompozisyon olarak denetlemek ve gerekirse ölçek/yerleşim düzeltmek. Oyun kuralları, City, KA/KC ve klasik mod değişmedi; Render deploy yok.

**Harita paketi 5 (paket 27):** [Paket 26 canlı tarayıcı, birim ve sekiz salon doğrulaması](https://github.com/playerpluss-debug/kekip/actions/runs/49406954138) başarılı. Gerçek masaüstü ekran görüntüsü incelendi: altı bölge ayırt ediliyor, fakat iç ada geniş ölçüde boş ve düz. İç peyzaj, bölgesel bitki örtüsü, çiçek tarhları ve kaya kümeleri eklendi; küçük nesneler ortak instanced mesh gruplarında. Göl, köprü, kale, tören meydanı, 44 duraklı rota ve yedi gerçek kestirme koridoru için mesafe denetimi eklendi. Yeni görsel kabul açık; oyun kuralları ve City değişmedi. Deploy yok.

**Harita paketi 6 (paket 28):** Paket 27 hedefli geometri ve birim adımı başarılı, canlı tarayıcı sonucu kontrol sırasında sürüyordu. Bölge renklerinin geçişi iki taraflı yumuşatıldı; lav akışı UV üzerinden hareketli sıcaklık bantlarıyla, tapınak portalı döngüsel enerji yüzeyiyle geliştirildi. İç peyzajda düşük genlikli bitki hareketi ve seçili bölgelerde sıcak fenerler eklendi. Azaltılmış hareket tercihinde yeni çevre, deniz ve şelale animasyonlarının saati sabit tutuluyor. Yeni görsel/GLSL tarayıcı doğrulaması açık; oyun kuralları ve City değişmedi; deploy yok.

**Paket 29 — Taç ve eşya görsel dili:** Paket 28 birim/geometri adımı başarılı, canlı tarayıcı sonucu son kontrolde sürüyor. Taç modeli açık altın çember, yükseltilmiş uçlar ve üç mücevher ile yeniden modellendi. On eşyanın sunucudan gelen itemCue değerine göre farklı renk ve hareketli efektler, taç satın alma, portal ve sandık efektleri eklendi. Başlangıç ve yinelenen snapshot eski efekti tetiklemez; azaltılmış hareket tercihinde parçacık gösterilmez. Eşya etkisi görsel amaçlıdır; oyuncu ekonomisine veya sürelerine müdahale etmez. Yeni birim ve tarayıcı doğrulaması bekliyor. Harita/atmosfer görsel kabulü açık; City/KC değişmedi, deploy yok.

**Paket 30 — Zar sunumu ve açılış:** Paket 29 release QA ve geometri/birim adımı başarılı; canlı tarayıcı sonucu son kontrolde bekleniyor. Mor zarların yüzlerine ince kabartmalı çerçeve, gerçek döndürülmüş hacme göre zemin teması ve çarpışmada kısa ışık halkası eklendi. Azaltılmış hareket tercihinde zar dönüşü/sıçraması ve sonuç rozetinin hareketi azaltılır. Sunucunun 2250 ms animasyon süresi, değerleri ve çift zar desteği korunur. Açılış başlığı Taç Yarışı olarak düzeltildi; ilk ekonomi snapshot'ındaki eski ses/bildirim olayları tekrar oynatılmaz. Altı zar yüzü ve iki hareket tercihi için hedefli test eklendi, yeni test sonucu bekleniyor. Görsel kabul açık; City ve ekonomi değişmedi; deploy yok.

**Paket 31 — Birleşik lobi, maç arayüzü ve salon tasarımı:** Tek kapsamlı arayüz paketi. Lobiye maç modu özeti, hazır oyuncu göstergesi ve koltuk durumları eklendi; hazır/çevrimiçi değişikliklerinde aynı karakter portresi korunur, yalnızca görünüm değişirse yeniden oluşturulur. Taç panelinde hedef, eşya ve olaylar ayrıştırıldı; mobil dokunma alanları ve sıralama iyileştirildi. Sekiz salon için bölgeye özgü ortak renk, panel, buton ve joystick görsel sistemi; gerçek salon geometrisi, kontrol davranışı ve renk testinin oyun renkleri korunur. Mevcut canlı testte portre sürekliliği ve hazır sayısı, sekiz salon görsel testinde yeni CSS doğrulanacak. Paket 30 denetimi kontrol anında sürüyordu; balance ve ice başarılı. Yeni görsel kabul ve gerçek cihaz kontrolü açık. City/KC, sunucu kuralları değişmedi; deploy yok.

**Paket 32 — Ses ve final töreni:** Özgün altı bölge melodisi, sekiz salon için ayrı motifler, Final Kaosu ve tören teması; bölgeye özgü filtreli ortam ve ek sesler, kanal ayrımı ve tema değişiminde eski müzik/ortam seslerinin kesilmesi. Eşya efekt kanalı korunur. Ses dosyası/ücretli kaynak eklenmedi. Altın çerçeveli mor katmanlı podyum, kazanan rozeti ve sonuç bağlantıları geliştirildi; 110 konfeti ayrı mesh yerine tek instanced mesh. Berabere kazananlar ve kamera yerleşimi korunur. Paket 31 release QA ve birim adımı başarılı; canlı tarayıcı son kontrolde çalışıyordu. Yeni ses birim testi ve final görsel/işitsel kabulü bekliyor. Kullanıcı gerçek dinleme ve cihaz kontrolünü henüz yapmadı. Oyun kuralları, City ve KC değişmedi, Render deploy yok.

**Paket 33 — Son bütünleşik aday:** [Paket 32 release QA](https://github.com/playerpluss-debug/kekip/actions/runs/49411299242) ve [canlı tarayıcı, sekiz salon QA](https://github.com/playerpluss-debug/kekip/actions/runs/49411298791) başarılı; ayrı Cam, Denge ve Buz koşuları da geçti. Aynı sürümden 19 gerçek tarayıcı ekran görüntüsü incelendi (16 salon, 3 lobi/harita). Mobilde ekonomi paneli haritayı fazla kapatıyordu; normal turda kapalı açılır, taç/düello/yol ayrımı kararında otomatik görünür. Haritanın genel kompozisyonu ve salonların görsel dili gözden geçirildi; profesyonel görsel kalite için kullanıcı kabulü hâlâ açık. Sekiz koltuk ve beraberlikli final sahnesi için masaüstü/mobil kamera ve ekran görüntüsü testi eklendi (temsili karakterler, gerçek maç değildir). Tüm oyunlar ve ses testleri aynı aday commit'te birleşik kapıdan geçecek. Fiziksel cihaz, gerçek arkadaşlarla maç, işitsel kalite ve üretim ortamı kabulü yapılmış sayılmaz. City ve KC değişmedi. Render deploy yok.

## Aşama takibi

Tamamlanma ölçüsü tüm kabul koşullarını geçen aşama sayısıdır. 13 aşamanın 2'si doğrulandı (%15,4). Kısmi çalışmalar bu orana dahil edilmedi.

| Aşama | Durum ve kalan kabul ölçütü |
|---|---|
| 1 Analiz ve arşiv | Tamamlandı. Git arşivi, mevcut sekiz motor, City giriş yolu ve oda bileşenleri kontrol edildi. |
| 2 Çekirdek | Sunucu ve ağ testleri tamamlandı. Zarın ve kamera takibinin tarayıcıda kabulü kaldı. |
| 3 Harita altyapısı | 44 durak, 7 kestirme, 5 saniyelik yol ayrımı, süre aşımında ana yol ve geçişte taç teklifi. Mobilde karar ekranı doğrulanacak. |
| 4 Eşyalar ve etkinlikler | 10 eşya, özgün simgeler, üç yuva, tur başına bir kullanım ve gizli hamleli düello eklendi. Eşya etkilerinin görsel kabulü açık. |
| 5 Sayısal denge | Tamamlandı. Aşağıdaki karşılaştırmalar ilk değerleri belirledi. İnsanlarla eğlence ve süre ölçümü aşama 12'de. |
| 6 Çevre | Sahil, orman, buz, krallık, volkan ve tapınak için renkler ve 3D nesneler eklendi. Eski çevreyle kesişim, çeşitlilik ve bölgesel animasyonlar kontrol edilmeli. |
| 7 Karakter ve kamera | Mevcut açılış, zar ve baloncuklar korundu. Dört City hareketi ve taç odağı bağlandı. Kombin, kamera ve animasyon doğrulaması bekliyor. |
| 8 Lobi ve arayüz | Canlı 3D lobi, kayıtlı kombinler, sohbet, oda sahibi ve süre seçimi bağlandı. Gerçek cihaz doğrulaması bekliyor. |
| 9 Mini oyunlar | Bütün motorlar yeni ödül ve tekrarsız seçim düzenine bağlandı. Salon hareketleri güncellendi. Fizik, kamera ve dokunmatik kontrollerin oyun bazında kabulü açık. |
| 10 Ses | Ortak mikser, altı bölgeye özgü ortam sesleri ve tören müziği eklendi. Dinleme ve ses dengesi kontrolü bekliyor. |
| 11 Final | İkinci taç, %50 fazla ödül, podyum, konfeti, unvanlar ve rövanş eklendi. Törenin görsel kabulü açık. |
| 12 Kalite kontrolü | Yerel testler geçti. Gerçek telefon, masaüstü, Render yükü, gerçek oyuncular ve tam City dönüşü bekliyor. |
| 13 Yayın | Teknik hazırlık sürüyor. Render yayını kullanıcıya ait. |

## Oynanış

City Oyun Merkezi → Kekipoly → oda → hazır → maça gir. İlk koltuk rastgele seçilir ve her tur döner. Zar öncesinde ana yol ya da kestirme, gerekirse eşya seçilir. Hedef numarasına basınca kamera o durağa gider. Bir taçtan geçince hareket sonunda satın alma hakkı doğar. Tur başına tek taç alınabilir. Hedef başka bir boş durağa taşınır. Taç sayısı, kalan KA, mini oyun galibiyeti sırasıyla değerlendirilir. Tam eşitlikte birincilik paylaşılır.

| Mod | Tur | Başlangıç KA | Taç KA | Final tur sayısı |
|---|---:|---:|---:|---:|
| Hızlı | 5 | 60 | 60 | 1 |
| Normal | 10 | 50 | 65 | 2 |
| Uzun | 15 | 50 | 80 | 3 |

Zar bekleme 30 saniye, satın alma kararı 20 saniye, kararsız durak geçişi 3,2 saniye. Çevrimdışı aktif koltuk için 4,5 saniye. Hazırlıkta kopan oyuncu için 30 saniye tolerans var. Hazırlık başladıktan 90 saniye sonra en az bir bağlı oyuncu hazırsa son üç saniyelik geri sayım başlar. Kimse hazır değilse oyun bekler. Odalar bellekte tutulur. Sunucu yeniden başlarsa maç kaldığı yerden dönmez.

## Doğrulama ve hatalar

- node --test --test-concurrency=3 ile 813 test geçti. Atlanan veya başarısız test yok.
- Gerçek Socket.IO bağlantıları, otomatik istemciler ve hızlandırılmış saatle 2×5, 4×10, 6×15, 8×10 maçları tamamlandı. Çift zar isteği, hazırlık ve oyun sırasında yeniden bağlantı, sonuç tutarlılığı sınandı. Sekiz mini oyunda uygun otomatik istemciler ilk eylemi gönderdi. Kalan süreler hızlandırıldı.
- Eski sonuç ekranlarındaki sabit 60/45/30/15 ödül dizisi canlı maçlarda sunucu ödülüyle değiştirildi. İlk taçtan önceki portal taşındı. Sürekli ilk oynayan koltuk etkisine karşı sıra döndürülüyor.
- İlk Astra ortamında Chromium eksikti; sonraki GitHub Actions koşularında canlı maç, sekiz salon WebGL ve sekiz mini oyunun ayrı tarayıcı senaryoları en az bir kez geçti. Sonuçlar farklı commit'lere aittir; tek güncel sürümde tümünün geçişi ve insan gözüyle görsel kabul açık. Ayrıntılı kanıtlar paket notlarında.

## Ekonomi simülasyonu

node scripts/crown-balance.cjs ile 12 oyuncu sayısı ve tur kombinasyonu, üç fiyat, her hücrede 100 maç. Toplam 3.600. Rotalar ve mini oyun sıralamaları rastgele. Botlar uygun olduğunda taç ve eşya alıyor. Her hücre sırasıyla maç başına taç, hiç taç alınmayan maç sayısı, taçsız kalan oyuncu yüzdesi ve ilk koltuğun birinci listelenme sayısıdır. Son değer eşitlikte sıralama sırasından etkilenir.

| Oyuncu | Tur | 60 KA | 65 KA | 80 KA |
|---:|---:|---:|---:|---:|
| 2 | 5 | 2.24/0/24/49 | 2.05/5/25/52 | 1.66/19/39/55 |
| 2 | 10 | 2.89/8/24/41 | 2.8/8/27/50 | 2.64/12/24/45 |
| 2 | 15 | 5.11/4/10/53 | 4.16/3/14/47 | 4.09/2/14/45 |
| 4 | 5 | 2.97/0/39/25 | 2.77/1/41/25 | 2.21/5/50/33 |
| 4 | 10 | 4.62/0/29/19 | 4.3/1/31/22 | 3.82/2/33/22 |
| 4 | 15 | 6.83/0/16/21 | 6.45/0/18/27 | 6.29/0/18/27 |
| 6 | 5 | 3.37/0/52/16 | 2.95/0/57/15 | 2.63/4/61/21 |
| 6 | 10 | 5.35/0/37/15 | 5.19/0/37/20 | 4.51/1/43/14 |
| 6 | 15 | 8.46/0/20/21 | 8.11/0/25/16 | 7.15/0/27/14 |
| 8 | 5 | 3.64/0/59/14 | 3.36/0/63/8 | 2.89/0/67/11 |
| 8 | 10 | 6.24/0/43/18 | 5.69/0/47/14 | 5.25/0/49/16 |
| 8 | 15 | 9.2/0/31/8 | 9.43/0/29/13 | 8.78/0/30/12 |

## İkinci paket · Bağlantı ve oyun akışı

Aşama 2, 7, 8 ve 12 üzerinde çalışıldı. Tam kabul sayısı 2/13. Yeniden bağlanmak hamle süresini uzatmıyor. Çevrimdışı bekleme 4,5 saniyeyi veya kalan süreyi aşmıyor. Hazırlık için 90 saniyelik sınır ve ekranda sayaç eklendi. Son geri sayımda hazır durumunu değiştirerek maçı bekletme engellendi. Kimse hazır değilken otomatik başlama yok.

Çift Zar artık her yüzü ayrı modelde gösteriyor. Geçilen duraklar sunucu saatine göre altın halkalarla işaretleniyor. Ses menüsüne otomatik, tasarruf ve yüksek grafik ayarları eklendi. Tasarruf gölgeleri kapatıyor. Ayar bu tarayıcıda saklanıyor.

İki yeni test hazırlık süresini ve bağlantı yenilemesini kapsıyor. Chromium çalıştırılabilir dosyası hâlâ eksik. Görsel kabul, insanlarla oynanış ve yayın aşamaları açık.

## Üçüncü paket · Etkileşim ve sahneler

Zardan önce kestirme seçilmediyse ilk yol ayrımında beş saniyelik karar süresi verilir. Seçim sunucuda doğrulanır. Süre sonunda ana yol kullanılır. Düelloda iki oyuncu 7,5 saniye içinde taş, kağıt veya makas seçer. Hamleler sonuç çıkana kadar gizlidir. Tek katılımcı 18 KA kazanır. Beraberlikte ödül yoktur. Ekonomi simülasyonu yeni düellolarla yenilendi.

Lobide aynı kombinler tek bir 3D sahneyi paylaşır. Görünür portreler saniyede en fazla 10 kez yenilenir. Hareket azaltma tercihinde sabit görünür. Hazırlık kartı sekiz salonun kendi geometrisini kullanır. Oyun Merkezi bağlantısı City içinde oyun seçiciyi açmayı ister.

[Harita](docs/kekipoly/harita.jpg) ve [salonlar](docs/kekipoly/salonlar.jpg) için aşağıdaki geometri kontrolleri yapıldı. Çevrimdışı çizimler Three.js üçgenleri ve yaklaşık ışıklandırma kullanır. Tarayıcı ekran görüntüsü değildir. Doku, ek varlık, arayüz, avatar ve efektlerin tümünü içermez. İlk denetimde tekrarlayan gemi ve kuleler azaltıldı, ardından köprü ve arena kameraları genişletildi.

![Harita geometrisi](docs/kekipoly/harita.jpg)

![Refleks, Renk Farkı, Hedef Boyu, Tam Zamanında, Şans Butonları, Cam Geçit, Denge Savaşı ve Buz Pistinde İtişme](docs/kekipoly/salonlar.jpg)

Açık kabul adımları arasında WebGL, gerçek oyunculu süre ölçümü, gerçek cihazlarda ses ve kontrol, sohbet kozmetikleri ve Render performansı bulunuyor. Yeni 8 salon testi Three.js geometri oluşturma ve kaynak bırakma işlemlerini basitleştirilmiş DOM ile denetler. Tarayıcıda görüntü çizmez.

## Dördüncü paket

- Sunucu sohbet balonu stilini City hesabından okuyor. İstemcinin gönderdiği sahte stil geçersiz sayılıyor. Tahtada altı stil destekleniyor.
- Lobi ve oyun aynı ses ayarlarını kullanıyor. Otomatik ses testleri ses motorunu taklit ediyor.
- Kamera yeni tacı kısa süre izliyor. Elle kontrol bu hareketi kesiyor. Beraberlikte tüm şampiyonlar podyumda taç takıyor.
- Sunucu ortak tahta verisini yayın başına bir kez hazırlıyor. Özel sorular oyuncuya göre ayrı kalıyor.
- Gerçek tarayıcıda görsel kontrol, sesleri dinleme ve insanlarla çok oyunculu maç doğrulaması bekliyor. Render yayını yapılmadı.

## Beşinci paket

Yol ayrımına varıldığında seçimler ve geri sayım panelin başına geliyor. Düelloda sıra kendisinde olmayan katılımcı da hamleleri en üstte görüyor. Seçim beklenirken panelin yanlışlıkla kapanması engellendi. Lobi sohbeti ayrı satıra taşındı. İki yeni test, basitleştirilmiş bir DOM üzerinde süreleri ve gönderilen seçimleri doğruluyor. Gerçek ekran yerleşimi henüz doğrulanmadı.

## Altıncı paket

Bekleme lobisinde bağlantı kesilince koltuk 90 saniye korunuyor. Süre dolduktan sonraki ilk kontrolde koltuk boşalıyor. Maç sırasında koltuk silinmiyor. Maç sonunda lobiye dönmeyen oda sahibinin yetkisi aynı bekleme süresinden sonra çevrimiçi bir katılımcıya geçiyor. Rövanşta hazırlık sıfırlanıyor. İki yeni sunucu testi geri dönüşü, yetki devrini ve kalan oyuncuların ikinci maça başlamasını kapsıyor. City dönüş bağlantısı kod üzerinden incelendi. Tarayıcıdaki geçiş doğrulanmadı.

## Yedinci paket

Cam, buz, denge ve şans oyunları tahtanın ses motorunu ve efekt kanalını paylaşıyor. Lobi ve tahtada tek düğmeyle tüm sesi kapatma tercihi saklanıyor. Sekme arka plana alındığında açık kanalların sesi kısılıp sıfırlanıyor. Otomatik test, ortak ses motorunu ve kanal seviyelerini taklit edilmiş Web Audio arayüzüyle denetliyor. Gerçek cihazda ses dengesi ve dinleme kontrolü bekliyor.

## Sekizinci paket

Bağlantı kesildiğinde tahta üzerinde bağlantı durumu ve lobiye dönüş seçeneği gösteriliyor. Geçici kesintide otomatik bağlantı sürüyor. Güncel durum gelince pencere kapanıyor. Yeniden deneme düğmesi 10 saniye sonra veya sunucu bağlantıyı sonlandırınca açılıyor. Pencerenin durum geçişleri basitleştirilmiş DOM ile sınandı. Tarayıcı senaryosuna hazırlık sırasında mobil istemcinin bağlantısını kesip geri dönüşünü sınayan adım eklendi. Bu senaryo henüz tarayıcıda çalıştırılamadı.

## Dokuzuncu paket · Tarayıcı QA devri

14 Aralık 2026 · [GitHub Actions önceki çalıştırması](https://github.com/playerpluss-debug/kekip/actions/runs/49387341891): Chromium kurulumu başarılı; canlı tarayıcı senaryosu ilk oyuncunun `await-roll` durumunu beklerken 30 saniyelik zaman aşımıyla başarısız oldu. Mobil lobi ekran görüntüsü arşivlendi. Bu, bütünleşik maçın başarılı olduğu anlamına gelmez.

İzole tarayıcı testinde lobi kurulduktan sonra sunucu saati test tarafından ilerletiliyor; yazılım tabanlı WebGL çizimi ve ekran görüntüsü süresi oyuncu kararlarını tüketmiyor. Açılış, hareket bitişi ve mini oyun geri sayımı ayrı adımlarla ilerletiliyor; başarısızlıkta istemci durumları ve ekran görüntüleri kaydediliyor. Üretim oyun süreleri, City ve ekonomi dosyaları değişmedi. Mevcut ücretsiz GitHub Actions akışına sekiz salonun masaüstü/mobil WebGL testi ve ortak görsel arşiv eklendi. Bu senaryo gerçek zamanlı animasyon kabulünün ya da gerçek oyunculu testin yerine geçmez.

Yeni CI sonucunun ve ekran görüntülerinin doğrulanması gerekiyor. Tam kabul sayısı 2/13 (%15,4) olarak korunuyor. Render deploy yapılmadı.

## Onuncu paket · Eski tarayıcı testlerinin uyumluluğu

Önceki CI kayıtlarında [Buz Pisti](https://github.com/playerpluss-debug/kekip/actions/runs/49387342085), [Cam Geçit](https://github.com/playerpluss-debug/kekip/actions/runs/49387342007) ve [harita önizleme](https://github.com/playerpluss-debug/kekip/actions/runs/49387341887) başlangıç zaman aşımıyla başarısız oldu. Testlerde ortak Three.js CDN adresi için yerel import-map eşlemesi eklendi. Hazırlığı bekleten mini oyun test vekilleri artık hem snapshot() hem phaseInfo() üzerinden aynı aşamayı bildiriyor; sunucunun güncel hafif durum okuması test başlangıç kapısını atlamıyor. Cam Geçit'in test bitişi eski 90 saniye varsayımı yerine sunucunun gerçek endsAt değerini izliyor (oyun süresi 150 saniye korunuyor). Cam ve buz başlangıç hatalarında teşhis çıktısı artırıldı. Bunlar test altyapısı düzeltmeleridir; önceki zaman aşımlarının tümünün kök nedeni doğrulanmış değildir.

City hareket testinde eski avatar30 pilotu beklenirken ayrı bir hata da görüldü; City dosyaları bu pakette değiştirilmedi. Paket 9 canlı tarayıcı akışı son kontrolde hâlâ çalışıyordu. Yeni testler tamamlanmadan aşama kabulü artırılmadı: 2/13. Render deploy yapılmadı.

## On birinci paket · Bağlantı güvenilirliği

Paket 10'un ekonomi, renk, hedef boyu ve zamanlama tarayıcı senaryoları sayfanın 30 saniyelik load beklemesinde başarısız oldu; diğer senaryolar son kontrolde sürüyordu. [Örnek CI kaydı](https://github.com/playerpluss-debug/kekip/actions/runs/49389988536). Oyun motorunun bozuk olduğu bu kayıtlardan tek başına çıkarılamaz. Eski mülk alım/satım UI senaryosu da Taç Yarışı'nın aktif arayüzüyle aynı kabul hedefi değildir.

İstemci artık yalnızca geçerli, kendi koltuğunu içeren ve eski olmayan maç durumu gelince bağlı kabul edilir. Durum isteği zaman aşımında bir kez tekrarlanır; önceki taşıma bağlantısından kalan yanıtlar atlanır. Sunucu bağlantıyı kapatırsa otomatik oturum devralma yapılmaz. Kesintide zar ve sosyal arayüz pasifleştirilir; modül yükleme hatasında kurtarma penceresi gösterilir. Bağlantısızken açılış yükleme bildirimi gönderilmez. İki yeni taklit soket testi eklendi; gerçek tarayıcı kabulü açık. Tam kabul 2/13; City ve oyun ekonomisi değişmedi; Render deploy yapılmadı.

## On ikinci paket · Hedef seçimi ve doğrulama

Paket 9'un [canlı tarayıcı akışı](https://github.com/playerpluss-debug/kekip/actions/runs/49389480464) başarıyla tamamlandı. Paket 10'un [Cam Geçit](https://github.com/playerpluss-debug/kekip/actions/runs/49389988736), [Denge Savaşı](https://github.com/playerpluss-debug/kekip/actions/runs/49389988535), [salon avatarları](https://github.com/playerpluss-debug/kekip/actions/runs/49389988477) ve [sekiz avatar yük](https://github.com/playerpluss-debug/kekip/actions/runs/49389988627) akışları başarılı. Paket 11'de Cam, Buz ve Denge testleri yeniden 30 saniyelik sayfa load zaman aşımına uğradı. Bu nedenle eski başarılı koşular güncel sürümün tam kabulü olarak sayılmıyor. Önceki bağlantı testleri yazılmıştı; bu pakete kadar yeni üç birim testin çalıştırıldığına ilişkin ayrı sonuç doğrulanmamıştı.

Tahtada gelen durum güncellemesi özel eşya hedefini ilk rakibe döndürebiliyor ve yol rehberini kapatabiliyordu. Artık hedef seçimleri aynı tur içinde korunuyor, yeni turda temizleniyor; geçerli olmayan hedef saklanmıyor. Yol rehberi ve sıralama açılma durumu ile normal panel kaydırma konumu korunuyor; acil yol ayrımı ve düello öncelikleri değişmedi. Bu davranış için yeni DOM birim testi eklendi. Canlı QA iş akışına Crown kontrol ve bağlantı birim testleri eklendi; yeni sonuçlar henüz doğrulanmadı. Tam kabul 2/13; City/KC dosyaları ve Render yayını değiştirilmedi.

## On üçüncü paket · Tarayıcı başlangıcı ve yükleme durumu

[Paket 11 canlı maç ve sekiz salon WebGL](https://github.com/playerpluss-debug/kekip/actions/runs/49390469139) başarıyla tamamlandı. [Paket 12 canlı QA](https://github.com/playerpluss-debug/kekip/actions/runs/49391193474) içindeki Crown kontrol ve bağlantı birim testi adımı başarılı; kalan adımlar son kontrolde sürüyordu. Bu sonuçlar önceki pakette yazılan birim testlerin çalıştırılmasını doğruluyor.

Sekiz mini oyun ve eşzamanlı tahta tarayıcı senaryolarında gezinme varsayılan 30 saniyelik load olayına bağlıydı. Ağ yanıtı alındıktan sonra mevcut gerçek oyun hazırlığı, ilk WebGL karesi ve bağlantı/oyun durumu kontrolleri çalıştırılacak şekilde gezinme düzenlendi. Bu kontroller kaldırılmadı, zaman aşımı başarı olarak sayılmıyor. Üretim oyun ekranında yükleme bildirimi artık ilk başarılı WebGL karesine kadar görünür, ilk kare süresi audit.firstFrameMs alanında kaydedilir. Üretim yükleme hızı ölçülmeden hız artışı iddia edilmiyor. Görsel ve gerçek cihaz kabulü bekliyor; tam aşama kabulü 2/13. City/KC değişmedi, Render deploy yok.

## On dördüncü paket · Mini oyun bağlantı kesintisi

Maç sayfasının bağlantı kaybı dalı mini oyunlara yeni bağlantı durumunu iletmiyordu. Sekiz salonun güncellemesi ortak fonksiyon üzerinden hem çevrimdışı hem tekrar bağlanmış durumda çağrılıyor. Cam, buz, denge salonları bağlantı değişiminde zaten mevcut olan hareket sıfırlama ve kontrol oluşturma davranışlarını çalıştırır. Şans Butonları da bağlantı kaybında basılı hareketleri ve geçici hamle durumunu temizler. Sunucu süresi, ödül ve fizik kuralları değişmedi. Yeni test sekiz salonun kesinti ve yeniden bağlanma bildirimi aldığını doğrulamak üzere eklendi; fiziksel tuş ve dokunmatik yeniden bağlantı kabulü ayrıca gereklidir.

Paket 12 Denge Savaşı [CI](https://github.com/playerpluss-debug/kekip/actions/runs/49391193039) başarılı; canlı QA sonraki gönderim nedeniyle iptal edildi. Paket 13 tarayıcı koşuları son kontrolde sürüyordu. Güncel sonuç alınmadan 2/13 kabulü artırılmadı. City/KC değişmedi, Render deploy yok.

## On beşinci paket · Final ve rövanş

Paket 13 [Refleks](https://github.com/playerpluss-debug/kekip/actions/runs/49391785243), [Renk Farkı](https://github.com/playerpluss-debug/kekip/actions/runs/49391785248), [Hedef Boyu](https://github.com/playerpluss-debug/kekip/actions/runs/49391785138) ve [Tam Zamanında](https://github.com/playerpluss-debug/kekip/actions/runs/49391785335) tarayıcı koşuları başarılı. Şans Butonları başarısız, diğer güncel koşular sürüyor. Eski başarılı koşular yeni sürüm kabulü değildir.

Maç bittiğinde tahta taşıması artık bir kez lobiyi bilgilendirir; 30 saniyelik periyodik lobi kontrolünü beklemeden final durumu ve rövanş seçeneği yayımlanır. Oda sahibi yetkisi ve mevcut koltuk koruma kuralları değişmez. Final kamerası kazanan ve diğer oyuncuların toplam yatay alanına ve ekran oranına göre ayarlanır; ortak birincilikte taç altındaki harita işaretleri gizlenir. Hareket azaltma tercihi açıkken konfeti çizilmez. Dört hızlandırılmış tam maç testine tekil final bildirimi kontrolü ve sekiz eşit şampiyonlu portre kamera testi eklendi. Release QA akışında bu testler çalıştırılacak. Henüz yeni koşular doğrulanmadı; tam aşama kabulü 2/13. City/KC ve Render yayını değişmedi.

## On altıncı paket · Sunucu giriş temizliği ve kabul kanıtları

Paket 15 [release QA](https://github.com/playerpluss-debug/kekip/actions/runs/49392655064) başarılı: 24 + 17 = 41 test, sıfır hata veya atlama. 2×5, 4×10, 6×15, 8×10 hızlandırılmış canlı ağ maçları ve sekiz eşit kazanan portre kamera testi dahil. Paket 14 [Şans Butonları](https://github.com/playerpluss-debug/kekip/actions/runs/49392088213), [Cam Geçit](https://github.com/playerpluss-debug/kekip/actions/runs/49392088020), [canlı maç ve sekiz salon WebGL](https://github.com/playerpluss-debug/kekip/actions/runs/49392088076) başarılı. Paket 13 [Buz Pisti](https://github.com/playerpluss-debug/kekip/actions/runs/49391785154), [Denge](https://github.com/playerpluss-debug/kekip/actions/runs/49391785350) de başarılı. Böylece sekiz mini oyunun her birinde en az bir başarılı tarayıcı koşusu doğrulandı. Denge'nin paket 14 tekrarı başlangıçta zaman aşımına uğradı; daha ayrıntılı başlangıç teşhisi eklendi. Tek güncel commit'te tüm tarayıcı koşuları henüz doğrulanmadı.

Şans Butonları, Cam Geçit, Denge ve Buz motorları gerçek soket kesintisinde ya da aynı koltuğun yeni soketle değişmesinde bekleyen hareket girişlerini temizler. Daha önce oluşmuş fiziksel hız, çarpışma, konum, giriş sıra numarası ve maç süresi korunur. Üç fizik motoru için birim test ve canlı ağ maçlarında Şans Butonları sırasında bağlantı koparma/geri gelme kontrolü eklendi. Yeni testler henüz çalıştırılıp doğrulanmadı. Tam aşama kabulü 2/13, ancak teknik mini oyun testleri 8/8 farklı commit'te başarılı. İnsanla görsel/ses/gerçek cihaz kabulü ve yayın ayrı kalır. City/KC değişmedi, Render deploy yok.

## On yedinci paket · Kamera takibi ve final animasyonu

Paket 16 [release QA](https://github.com/playerpluss-debug/kekip/actions/runs/49393140283), [Arena QA](https://github.com/playerpluss-debug/kekip/actions/runs/49393140276) ve [Denge Savaşı](https://github.com/playerpluss-debug/kekip/actions/runs/49393140509) başarılı. Paket 16 Şans Butonları tarayıcı tekrarında başlangıç zaman aşımı var; önceki başarılı koşu geçerliliğini korur ancak son sürüm kabulü değildir. Paket 15 Cam, Buz ve Denge tarayıcı koşuları da başarılı.

Otomatik kamera hareket sonrası aktif oyuncuda kalır; durağa odaklan düğmesi kendi karakterini takip eder, elle kamera sürükleme ve genel görünüm otomatik takibi bırakır. Final dansı ve alkış yeni bağlantı/presence snapshot'ında baştan başlamaz; ilk final zamanına göre hesaplanır. İki birim test ve canlı maçta kamera odak modu kontrolü eklendi. Klasik harita önizleme testi de gerçek WebGL hazırlığını bekleyecek şekilde gezinme kontrolü güncellendi. Yeni koşular henüz doğrulanmadı. Tam aşama kabulü 2/13; gerçek görsel/ses ve cihaz onayları açık. City/KC değişmedi, Render deploy yok.

## On sekizinci paket · Ses ve tek sürüm yayın kapısı

Paket 16 canlı maç, Cam, Buz, Denge ve release QA koşuları başarılı. Paket 17 kamera/bağlantı birim testi adımı başarılı; canlı tarayıcı koşusu son kontrolde sürüyordu. Ses motoru sessize alma ve sekme gizleme durumunda kendisine ait planlanmış müzik, ortam ve efekt kaynaklarını durdurur; sessizken yeni müzik darbeleri üretilmez. Şans Butonları kazanan sesi eklendi, ana efekt sesi sıfırken yeni şans sesi üretilmez. Bağlantı kesintisi sunum katmanına da iletiliyor. Ses seviyesi gerçek cihazda dinlenmedi; yeni testler henüz doğrulanmadı.

Kekipoly unified release gate iş akışı sekiz ayrı mini oyun, canlı maç, sekiz salon WebGL ve Crown birim/ağ testlerini aynı commit üzerinden çalıştırır. Bir senaryo başarısız olduğunda diğerleri iptal edilmez. Sadece bu iş akışının değişiminde veya manuel tetiklemede çalışır; her küçük değişimde tekrarlanan maliyetli matris başlatılmaz. Mevcut QA iş akışları korunur. Yayın için bu koşunun sonuçları değerlendirilmeli, tekrar eden zaman aşımları ayrı kaydedilmeli, fiziksel cihaz ve görsel/ses kabulü kullanıcıyla yapılmalı. Tam aşama kabulü 2/13. City/KC ve Render deploy değişmedi.

## On dokuzuncu paket · Birleşik test sonucu ve başlangıç teşhisi

Paket 18 [birleşik yayın kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49394415666) birim/ağ adımı 37/37 başarılı, sıfır atlama. Aynı commit'te [release QA](https://github.com/playerpluss-debug/kekip/actions/runs/49394415678) başarılı. Birleşik matrisin Refleks, Tam Zamanında, Denge ve Buz tarayıcı koşuları geçti; Renk Farkı ve Hedef Boyu ilk bağlantı/render hazırlığında 90 saniyelik zaman aşımı aldı. Şans Butonları ayrı koşusu da aynı aşamada zaman aşımı aldı ve birleşik koşusu başarısız olarak bildirildi. Cam ve canlı maç son kontrolde sürüyordu.

Bağlantı dinleyicileri kurulmadan soket başlatılmaz; bağlantı beklerken ilk kareden sonra görüntü döngüsü en fazla 10 FPS çalışır, bağlanınca normal akış döner. Girişlerin, oyun kurallarının ve sürelerin otoritesi değişmedi. Başlangıçta taşıma durumu ve ilk kare ölçümü denetime açık. Renk, Boy ve Şans tarayıcı senaryoları mevcut 90 saniyelik hazırlık ölçütünü korur; hata halinde ağ ve konsol kayıtları, durum ve mümkünse ekran görüntüsü alınır. Bu değişiklikler olası başlangıç yükünü azaltır; zaman aşımının kesin kaynağı teşhis çıktısı veya başarılı yeni koşu olmadan doğrulanmış sayılmaz. Tam kabul 2/13; City/KC ve Render yayını değişmedi.

## Yirminci paket · Şans Butonları yazılımsal grafik koşusu

Paket 19 [birleşik yayın kontrolü](https://github.com/playerpluss-debug/kekip/actions/runs/49395306567) tamamlandı: 7/8 ayrı mini oyun tarayıcı senaryosu, canlı maç ve sekiz salon WebGL adımı, birim/ağ adımı başarılı. Tek başarısız iş Şans Butonları. [Ayrı şans koşusu](https://github.com/playerpluss-debug/kekip/actions/runs/49395306728) ikinci istemcide 65.908 ms ilk kare, connected=true, transport=ready, assetsSettled=true, hata yok durumunu kaydettiği halde 90 saniyelik hazırlık beklemesi zaman aşımına uğradı. Birleşik şans koşusunda ikinci sayfa durum okuması bile zaman aşımına uğradı. Yazılımsal grafik yükü güçlü bir olasılık, kesin neden olarak doğrulanmadı.

Mevcut oyuncu seçilebilir Tasarruf grafik modu yerel senkron QA ekranında da kullanılabilir. Şans tarayıcı senaryosu yalnızca SwiftShader koşusunda bu modu seçer ve modun uygulandığını doğrular. Gerçek WebGL, iki istemci, gerçek karakterler, fiziksel klavye ve dokunmatik, sonuç sıralaması ve dönüş kontrolleri korunur; süre sınırı veya oyun mantığı değişmez. Üretimdeki varsayılan grafik ayarı değiştirilmedi. Bu koşu normal/yüksek grafik görsel kabulü yerine geçmez. Birleşik kapı yeniden tetiklenir. Tam aşama kabulü 2/13; gerçek cihaz, ses/görsel kabul ve kullanıcı yayını açık. City/KC değişmedi, Render deploy yok.

## Yirmi birinci paket · Geciken çizim karesinde Şans animasyonu

Paket 20 birleşik birim/ağ 37/37, Şans motoru 5/5 başarılı. [Ayrı Şans QA](https://github.com/playerpluss-debug/kekip/actions/runs/49397105989) açılışı, iki oyuncuyu, fiziksel klavye hareketini ve güvenli seçim sonucunu geçip kol uzatma kontrolünde (satır 30) zaman aşımına uğradı. İlk render gecikmesinde 680 ms'lik uzatma penceresinin bütünüyle atlanabilmesi kodda saptandı; test hatasının kesin nedeni henüz doğrulanmadı. Yerel poz saati ilk çizim karesinden başlatılır, büyük kare aralığı tepki penceresini tümüyle geçiyorsa bir gerçek poz örneği uygulanır. Sunucu fazları, süreleri, kazançlar ve seçim kuralları değişmez. Yeni birim regresyon testi eklendi; mevcut gerçek kol ve tepki kontrolleri kaldırılmadı. Yeni koşu bekleniyor. City/KC ve Render yayını değişmedi.

## Son teknik doğrulama · Yayın adayı

[Paket 20 birleşik kapısı](https://github.com/playerpluss-debug/kekip/actions/runs/49397106078) 7/8 mini oyun, canlı maç ve birim/ağ adımlarını geçti; Şans animasyonu tek başarısız mini oyun adımıydı. [Paket 21 Şans QA](https://github.com/playerpluss-debug/kekip/actions/runs/49397857619) 6/6 motor/regresyon testi ve gerçek iki istemcili tarayıcı senaryosunu geçti: klavye, dokunmatik, güvenli/kırmızı seçim, animasyon, sıralama ve haritaya dönüş. Son başarılı koşular iki commit'e ait; tek aday commit'te doğrulamak için birleşik birim adımına Şans regresyon testleri de dahil edildi ve birleşik yayın kapısı yeniden tetikleniyor. Oyun kodu bu pakette değişmedi. Tam kabul 2/13; fiziksel cihaz, görsel/ses kabulü ve kullanıcı tarafından manuel Render yayını açık. City/KC değişmedi. Bağımsız Party motion QA başarısızlığı bu oyunun yeşil sonucu olarak sayılmadı.
