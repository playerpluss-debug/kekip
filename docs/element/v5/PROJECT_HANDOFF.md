# MEGA 1 • Kopuk Halat
P14 tabanı 0884425. Yalnızca public/element/v5, bu dizin ve test/element-atelier.test.cjs değişti. Bölüm 12, yerel modlar 7 ve 8. Render dağıtımı manuel.

Dört test dosyası için proje kökünde çalıştır.

    node --test test/element-atelier.test.cjs test/element-foundry-v14.test.cjs test/element-duet-v5.test.cjs test/element-v5.test.cjs

59 test geçti. Tarayıcı kontrolü yerel statik sunucuda doğrudan play girişi ve kayıt defteriyle yapıldı. Hesap servisleri yoktu. Oyuncular vinç ve piston konumlarına test için yerleştirildi. Vinçte F ve L birlikte, sonra A, sağ ok ve boşluk kullanıldı. Bu kayıt kesintisiz oynanış sayılmaz.

Sırada karakter yüzü ve el topolojisi, omuz/dirsek birleşimi, kıyafet varyantları ve hareket boyunca tutuş sapması var. MASTER_ROADMAP açık kalemleri içeriyor. MEGA 2 başlamadı.

## Köklerin Kalbi · d326235 tabanı
Menüden Köklerin Kalbi seçilir. Çevrim içi oda ve 60 Hz simülasyon sunucuda yönetilir. İstemci oyuncu girdilerini yollar. Sunucu mod 9 ve 10 için 18 dışında bölüm kabul etmez. Yerel defterin roots anahtarı mevcut pier, garden ve tide anahtarlarından ayrıdır. 0–11 ilerleme değerleri birer güvenli başlangıçtır. Yerel devamda kısmi kova, hareket ve saldırı yeniden başlar. Yeni oda baştan açılır. Aynı odaya zamanında geri dönüş sunucudaki hareketi sürdürür.

Üretim betiği tools/roots_mesh.py. Simülasyon roots.mjs, çizim grove.mjs, oyun döngüsü play.mjs. Node 24 ile npm ci sonrası proje kökünde çalıştır.

    node --test test/element-{*v5*,atelier,foundry-v14,roots}.test.cjs

Önceki 112 teste 8 bölüm testi ve bir gerçek Socket.IO oda testi eklendi. Kalite ve performans belgelerindeki sınırlar devam ediyor. Render dağıtımı manuel.
