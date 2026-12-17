# KEKIPOLY | Beş salon, stabilizasyon ve profesyonel oyun deneyimi
Karar tarihi: 17 Aralık 2026. Başlangıç: main cc3cfa34. Render yayını kullanıcıda.
Yeni hedef: önce mevcut deneyimi tamamlamak; daha sonra yeni özgün 3D mini oyun üretimine geçmek. Pummel Party, kopyalanacak içerik değil kalite referansıdır.

## 0. Kapsam ve kalite kapısı
- Aktif havuz: Renk Farkı, Şans Butonları, Cam Geçit, Denge Savaşı, Buz Pistinde İtişme.
- Refleks, Hedef Boyu ve Tam Zamanında aktif maç/antrenman havuzundan çıkarılır. Eski kod/varlıklar izole QA ve tarihsel geri dönüş için arşiv niteliğinde kalır; başka Arena oyunlarına dokunulmaz.
- 5/10/15 turluk maçlarda havuz her beş turda eksiksiz dolaşılır, tur sınırında peş peşe aynı oyun yoktur. 44 durak, altı bölge, 18 eşya, KA/KC ayrımı, avatar kozmetikleri ve mevcut denge korunur.
- Her paket: güncel main kontrolü, küçük kapsamlı atomik commit, ilgili testler, gerçek sahne görüntüsü mümkünse görsel değerlendirme; ücretsiz ve lisanslı varlıklar; manuel deploy kullanıcıda. Canlı hesap, DB ve City sistemlerine müdahale yok.
- Tamamlandı tanımı: otomatik testler, gerçek WebGL desktop/mobil ve insanlı maç doğrulaması ayrı ayrı raporlanır. Ölçülmemiş FPS veya denge başarısı iddia edilmez.

## 1. Teknik stabilizasyon, öncelik P0
- [x] Beş aktif oyun havuzu; üretim, antrenman ve paket QA.
- [x] Kaldırılan oyunların eski antrenman adresleri güvenli menüye döner.
- [x] Hazırlıkta 90 sn sonunda çevrimiçi oyuncu varsa onaysız ilerleme; 3 sn geri sayım, yeniden bağlanma süresi korunur. Tümü çevrimdışı ise mevcut oda yaşam süresi geçerli.
- [x] WebGL/başlangıç hatalarında tekrar deneme ve lobiye dönüş; antrenmanda anlaşılır mesaj.
- [x] Gecikmiş gardırop/sohbet/yetkilendirme işlemlerinde eski bağlantı ve kapatılan maç kontrolleri; eski koltuk komutlarına açık hata yanıtı.
- [x] Telefon/sekme görünür olduğunda ve ağ geri geldiğinde güncel snapshot isteği; açılış watchdog yarış durumu düzeltmesi.
- [x] Gerçek Socket.IO 2/4/6/8 koltuklu oda açılışı, yeniden bağlanma ve çift zar reddi (5/10/15 tur ayarı; CI).
- [x] Süresi dolan çevrimdışı turu yeniden bağlanma ile canlandırmama; Şans Butonları çevrimdışı sıra için 4,5 sn (çevrimiçi 30 sn korunur), hazır geri sayım sınırında iptali reddetme.
- [ ] 2/4/6/8 gerçek Socket.IO koltuğu, 5/10/15 tur; girişe, rota, eşya, mağaza, ödül ve rövanş aşamalarına yeniden bağlanma.
- [ ] Gecikme, paket kaybı, telefon arka planı, aynı anda komut, çift ödül ve AFK; izole test sunucusu. Gerçek kullanıcıların oyunu kilitlenmemeli.
- [ ] Fiziksel cihazlarda klavye/dokunmatik, dikey/yatay yön, uzun isim ve sekiz kişilik HUD/podyum.
- [x] Tamamlanan salonların GPU kaynaklarını bırakma; kopmada aktif salonu koruma ve sonraki turda yeniden kurma. Antrenmanda uyarlanabilir çözünürlük, görünürlük ve kaynak temizliği; otomatik çözünürlüğü ekran yönüne göre güncelleme.
- [x] FPS/p95 kare süresi, CPU, GPU beklemesi, geometri/doku, çizim çağrısı ve üçgen sayısı: ilk canlı QA ölçümü alındı; yazılımsal GPU sonucu fiziksel cihaz FPS değeri değildir.
- [x] Statik dekorların kamera görüşüne göre hücre bazlı örnek sıkıştırması, hareketli bitkilerin küçük ayrı bufferı, şato/köşk opak çizim grupları (saydamlaşmada orijinal geometri) ve otomatik gölgelerin 33/80 ms yenileme bütçesi; yüksek kalite modu tam gölge güncellemesini korur.
- [ ] Fiziksel cihazlarda önce/sonra FPS, kare süreleri ve 8 oyunculu harita ölçümü; uzak nesnelerde kalite değerlendirmesi.
- [ ] Ölçüm: FPS/frame zamanı, ilk yükleme, sahne geçişi, bellek/gölge/çizim çağrıları; önce taban değer, sonra bütçe. Düşük donanımda dinamik çözünürlük ve gölge profili. Ağ koparsa net geri bildirim.

## 2. Oyun temposu, strateji ve adalet (P0/P1)
- [x] Otomatik bitiş: boş güvenli durak 2,2 sn; alımdan sonra geçerli hamle kalmadıysa 2,4 sn; olay/portal sunumu 3,2 sn. Gerçek karar pencereleri, fiyat ve ödüller korunuyor. Sunucudan gelen bitiş süresi HUD'da açıkça gösterilir.
- [x] Sabit tohumlu sentetik tahta ölçümü (2/4/6/8 kişi × 5/10/15 tur, 600 tahta hamlesi). Her işlemden sonra manuel bitirmeyen test politikası, 12 senaryonun toplamında 16.427,2 sn → 6.472,2 sn; mini oyun süreleri hariç. Aynı fiyat, ödül, işlem sayısı ve final oyuncu durumları. Bu gerçek maç süresi tahmini değil; hızlı manuel bitiren oyuncular için fark daha küçüktür. Betik: `node scripts/kekipoly-tempo-audit.mjs`.
- [ ] Gerçek maçlarda ilk taç süresi, KA dağılımı, lider/sonuncu farkı, tekrar doğma, eşya hasarı ve mağaza alım oranını ölç. Kanıt olmadan fiyat/ödül değişikliği yok.
- [x] Boşta bekleyen oyuncuya eşya ve güncel hedef menzili inceleme, aktif sıraya kadar kalan hamleler, taç için en kısa yürüyüş ve can bedelsiz alternatif, bakiye ve rakip tuzakları; yalnız kendi zarından önce açık komut.
- [x] Rakip turunda elle harita/taç/karakter inceleme, rakip zarı ve durak geçişinde korunur; Takip et ile aktif oyuncuya dön; kendi sıranda otomatik takip ve rota seçim önceliği.
- [ ] Planlama ve kamera araçlarını gerçek insanlı maçta, fiziksel telefon ve masaüstünde dene.
- Eylem bloke olduğunda neden, kalan süre veya karşı hamle anlaşılır. Çevrimdışı koltuk ve maç sonu ayrılma/rövanş UX.
- İlk oyuncu için kısa interaktif öğretici ve durak işaretleri. Kapsamlı tek turluk alıştırma; botlu tam maç ancak temel akış doğrulandıktan sonra.

## 3. Harita ve ortam (P1)
- 44 durak grafiği ve sunucu koordinatlarını koru. Arazi yükseltileri, kıyı çizgisi, doğal materyaller, daha az tekrar eden geometri, bölgesel silüet ve ışık. Rotaların okunurluğu önce.
- Korsan Sahili: liman/deniz; Büyülü Orman: katmanlı bitkiler ve büyülü yapılar; Buz Vadisi: buz duvarları/kayalıklar; Kraliyet Krallığı: daha detaylı taş yapılar; Volkan: lav ve bazalt; Tapınak: doğal kalıntılar. Süs yerine mevcut durak olayını gösteren hareketli çevre.
- Kontrollü gölgeler, instancing/LOD; karakter ve hedefin önünü kapatmayan çevre. Her bölgenin yakın kamera ve genel görünüm QA'sı.

## 4. Karakter, eşya, fizik, kamera ve ses (P1)
- Gece/Gölge rig ve kozmetikleri korunur; ayak temasları, dönüş, root-motion, hız/koşu, zıplama, düşme ve toparlanma tutarlılığı.
- [x] Sunucu verisine bağlı 12 farklı temas tepkisi; temastan önce sahte darbe yok (kalkan hazırlığı hariç), yönlü görsel geri tepme, birincil takla ve ikincil sendeleme, doğuş, 560–920 ms toparlanma, kemik dönüşleri geri yükleme ve temas başına gruplanmış özgün sesler.
- [ ] Gerçek Gece/Gölge kombinlerinde ayak teması, darbe/şifa, takla ve eşyaların görsel pozlarını cihazlarda doğrula; fiziksel ragdoll gereksinimini sonra değerlendir.
- 18 eşya: silüet, 3D model, doğru el/ayak yerleşimi, fırlatma izi, temas ve ses. Bölgesel tüccarlarla özgün karşılama/alışveriş sahnesi; mevcut fiyat ve stok politikası korunur.
- [x] Manuel taç/durak/oyuncu/genel görünüm arasında 280–520 ms geçiş, kesilen olay çekiminde eski konuma sıçramama, boşta/zar/varışta 360 ms takip geçişi; yürüyüşte oyuncu kadraj dışındaysa anında kurtarma; azaltılmış hareket tercihinde doğrudan konum.
- [ ] Takip kamerası ve iki oyuncunun aynı kadraja sığması, bina saydamlığı, manuel odak, motion-reduction ve stabil HUD için cihaz kabulü. Zar, taç, sonuç ve final koreografileri.
- Ses karışımını fiziksel kulaklıkta test et; ortam, hareket, darbe, eşya, taç, mini oyun ve final ayrı seviyeler.

## 5. Beş mevcut mini oyunun son kalite turu (P1)
- Renk Farkı: ışık ve ekranlardan bağımsız renk adaleti, net dokunmatik seçim, erişilebilir alternatif açıklamalar.
- Şans Butonları: bekleme temposu, daha çeşitli özgün komik animasyon ve mekanik tepki; gizli sonuç sunucuda.
- Cam Geçit: coyote/buffer, sekiz oyuncu inişi, düşme/çatlama, kamera ve cam adaleti; güvenli rota gizliliği.
- Denge Savaşı: ağırlık/ivme/iniş dalgaları, kayma/çarpışma geri bildirimi.
- Buz Pistinde İtişme: sürtünme, kontrol, kafa kafaya temas, alan daralması, seyirci ve düşme.
- Her oyun 2/4/6/8 kişi, normal süreli gerçek maç, masaüstü ve fiziksel telefonda ölçümlenir. Yeni oyun bu fazda eklenmez.

## 6. Oyun sunumu ve final kabulü (P1)
- Lobi/antrenman: gerçek salon görselleri, açık seçim, 3D avatar/oda kimliği; form görünümünü azalt. Farklı çözünürlüklerde gereksiz boşluk yok.
- HUD: aktif sıra, portre, can, KA, taç, menzil ve eşya yuvası. Panel çakışması, hover ile yer değişimi, ekran dışı metin yok.
- Tanıtım, hazır, sonuç, final podyumu: gerçek sahne görseli, sıra/ödül, beraberlik, kazanan ve kaybeden tepkileri. Sonuçla tutarlı rövanş.
- Yayın kabulü: yeni KEKIPOLY regresyonları sıfır; City kapsam dışı açıkları ayrı raporla. 2/4/6/8 senaryolarında ödül tek kez, sahne geçişleri sorunsuz. İnsanlı maçta oynanabilirlik/tempo ve gerçek cihaz kabulü. Ölçülmüş performans bütçesi.

## 7. Yeni 3D mini oyun hattı — yalnız önceki aşamalar kabul edilince
- Paylaşılan sözleşme: kimlik, motor, komutlar, kişiye özel snapshot, hazır/sonuç/ödül akışı, kamera, kontroller, ses, kaynak temizleme, bot ve test.
- Özgün 3D arena konseptleri: hareketli parkur, takım taşıma, fiziksel arena, araç/engeller, işbirliği ve sabotaj. Önce prototip, sonra ayrı tasarım ve kalite kabulü.
- Mevcut oyunların mekanik ve varlıklarını birebir kopyalama. Yeni haritalar, botlu tam maç ve kural seçenekleri yalnız ölçülen ihtiyaçlar ve stabil temel üstünde.
