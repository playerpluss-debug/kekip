# KEKIP ortak 2.5D sahne v1

CSS perspektifli, sabit kameralı dekoratif sahne. WebGL veya ek bağımlılık yok. Mevcut avatar-portraits.js motoru kayıtlı kombin, kanat ve evcil hayvanı çizer; sahneye profil arka planı taşınmaz. Sunucu oyun durumu ve puanları yetkili kaynaktır.

## Kullanım
Sayfaya scene-25d.css, avatar-portraits.js ve scene-25d.js ekle. Bir kapsayıcıya `KEKIPScene.mount(host,{theme:'arena'})` çağır. Sunucudan gelen durumla `scene.sync([{id,username,self,pose,status,x,depth}])` güncelle. x 0–100, depth 0–1; varsayılan otomatik dizilim. En çok 10 aktör. Pozlar idle, ready, active, success, miss, offline, walk. Temalar arena, studio, council, portal, hall. Oda kapanınca destroy(). Oyun kontrolleri sahne dışında kalır; dekoratif sahne tıklamaları yakalamaz.

## İlk pilot
Arena oyun içi oyuncu sıralaması korunur; ayrı sahne görsel temsil sunar. Sonraki adım Gecikmeli Cevap ve Mikrofon Sende. Yeni hareketler için bağımsız poz varlıkları, yönler, oturma ve nesne etkileşimi ayrıca tasarlanacak. Mevcut walk yalnızca bütün sprite'a hafif salınımdır; gerçek yürüyüş animasyonu veya fizik değildir. Mobil ve çok oyunculu tarayıcı testi gerekir.

## Gecikmeli Cevap pilotu (v1.1)
Aktif turlarda ortak stüdyo sahnesi; yarışmacı ve okuyucu ön planda, diğer oyuncular arka planda. Asıl soru, süre, puan ve ses kontrolleri korunur. Lobi, final ve odadan çıkışta dekoratif sahne temizlenir. Tekrarlanan metin güncellemeleri azaltılır. Gerçek hareket animasyonu henüz yoktur.

## v1.2 — Sahne dekoru ve reaksiyonlar
Katmanlı stüdyo dekoru, perspektif zemini, ışıklar, podyumlar ve temaya göre renkler. Idle, active, ready, success, miss ve walk görsel tepkileri. Arena tur özetinde reactionKey ile tek seferlik tepki yeniden tetiklenir. Hareketler bütün sprite üzerinde uygulanır; eklem animasyonu değildir. Reduced-motion desteği vardır.
