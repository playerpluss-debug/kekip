# Avatar Motion 2.0 — prototip 0.1
Ücretsiz, bağımlılıksız JavaScript/SVG hareket motoru. Test: /avatar-motion-lab.html. 10 eklem, 8 örnek hareket, interpolasyon, döngü, tek seferlik hareket ve azaltılmış hareket tercihi. `node --test tests/avatar-motion.test.js`.

Mevcut Gece/Gölge portre işçisi, 480×660 katmanları tek gövde görseline birleştirir. Bu nedenle eklem motorunu mevcut portreye doğrudan bağlamak doğru değildir. Her karakter için ayrı üst kol, ön kol, el, üst bacak, alt bacak ve ayak görselleri; kıyafetlerin aynı eklem koordinatlarında karşılıkları; saç/aksesuar örtüşme ve mitik set varlıkları hazırlanmalıdır. Test mankeninin pivotları gerçek karakterlerin onaylanmış pivotları değildir. Mevcut gardırop ve canlı oyunlar bu prototipten etkilenmez.

Ücretli API, CDN, kütüphane, oyun motoru veya sunucu paketi kullanılmaz. Mevcut GitHub/Render planı korunur; ücretsiz hizmet limitleri geçerlidir.

## 0.2 Gece kalibrasyon taslağı
Gerçek temel görsel `public/part-3/` altında bulundu. `public/motion-rigs/gece.json` 480×660 koordinatlarında görsel incelemeye dayalı geçici pivotları saklar. `/avatar-gece-rig-lab.html` sürükle-bırak ve JSON dışa aktarma sağlar. Eklemler henüz onaylı değildir; bağımsız kol/bacak varlıkları, örtüşme ve kıyafet uyumu sonraki adımdır. Canlı avatar çizim hattına bağlanmadı.


## 0.2.1 Deneysel Gece parça prototipi
`/avatar-gece-motion-lab.html` orijinal temel görseli Canvas poligon maskeleriyle hareket ettirir. `motion-rigs/gece-cutout.json` parça sınırlarını, `avatar-cutout.js` eklem hiyerarşisi dönüşümlerini tanımlar. Kesitler geçici; örtüşme, kapalı bölgeler, saç ve kıyafetler gerçek poz varlıklarıyla çözülmeden canlı oyuna eklenmemeli. Ücretsiz, yeni bağımlılık yok.

## 0.2.2 Gece baş katmanları
Başlangıç saç arkası, ağız, kaş, göz, saç gölgesi, saç önü ve kurdele katmanları mevcut kaynaklarından yüklenir; baş ekleminin dönüşümünü paylaşır. Saç arkası gövdeden önce, diğerleri sonra çizilir. Dirsek ve diz kesitlerinde geçici örtüşme genişletildi. Bu, gerçek eklem çizimleri yerine geçmez; kıyafetler ve farklı saç modelleri henüz test edilmedi. Yalnızca deneysel laboratuvar etkilenir.

## 0.2.3 Örnek gardırop kombini
Kalpli tişört, mavi kargo pantolon, klasik sneaker, bileklik ve halka küpe mevcut kaynaklarından yüklenir. Ayakkabının arka katmanı, pantolon uyumlu temel gövde ve varsa eşleşmeye özel pantolon görseli orijinal gardırop sırasıyla birleştirilir. Bu bileşik gövde mevcut deneysel eklem maskeleriyle hareket eder; küpe baş dönüşümünü paylaşır. Yalnızca laboratuvar; diğer kombinler ve tüm pozlarda örtüşme görsel olarak doğrulanmadı.

## 0.2.4 Alternatif ağ deformasyonu
Sert kesit prototipi yerine sürekli üçgen ağ üzerinde ağırlıklı eklem dönüşümleri deneysel olarak eklenmiştir. Laboratuvarda iki yöntem karşılaştırılabilir. Yeni yöntemde açı genliği azaltılır, çizim hızı yaklaşık 30 FPS ile sınırlanır. Ağ katlanması, dokuda esneme, üçgen kenarları ve büyük pozların anatomik doğruluğu görsel test gerektirir. Üretim oyunlarına bağlanmaz; ücretsiz Canvas 2D kullanılır.
