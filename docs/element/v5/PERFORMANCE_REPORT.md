# Çizim maliyeti
Chromium 131, SwiftShader, Three.js 0.170.0, 900 × 530, iki yerel kamera. renderer.info.reset sonrası iki görünümün toplamı. Aynı kadrajlarda örnek kareler, ortalama değildir.

|Kare|P14 çağrı|Yeni çağrı|P14 üçgen|Yeni üçgen|
|---|---:|---:|---:|---:|
|Portre|203|219|1 243 956|1 338 252|
|Başlangıç iskelesi|293|311|1 474 046|1 574 642|
|Vinç 15/48|227|243|1 273 152|1 367 448|

İskelede 18 ek çağrı ve 100 596 ek üçgen var. Altı kıyafet parçasını tek yüzeyde birleştirmek bu maliyeti sınırladı. Düşük profilde 1280 × 720 ters roller ayrıca incelendi. Bu profilde son ışık ayarından önceki ara sürüm kullanıldı.

Yazılımsal çizim nedeniyle donanım FPS sonucu çıkarılmadı. GPU zamanı, uzun oturum belleği ve mobil cihaz sonuçları bekliyor.

## Köklerin Kalbi · 30 Aralık 2026
AMD EPYC 9V45, Chromium 131.0.6778.0, ANGLE Vulkan SwiftShader. İlk görüşte iki ekran toplamı. Bir ısınma çiziminden sonra beş sabit kare için draw başlangıcından tek piksellik eşzamanlı readPixels dönüşüne kadar geçen süre. Toplam ölçüm beklemeleri dışarıda bırakır. Bellek sütunu Chromium'un yaklaşık JS yığınıdır. VRAM ölçülmedi.

| Profil | Pencere | Çizim tamponu | 5 kare toplam ms | Medyan ms | Çağrı | Üçgen | Geometri / doku | JS MB |
|---|---|---|---:|---:|---:|---:|---|---:|
| Ekonomik | 1280×720 | 896×503 | 916 | 183 | 431 | 731684 | 90 / 22 | 157 |
| Ekonomik | 1920×1080 | 1344×756 | 1409 | 270 | 431 | 731684 | 90 / 22 | 157 |
| Dengeli | 1280×720 | 1280×720 | 7751 | 1543 | 607 | 1842890 | 96 / 23 | 131 |
| Dengeli | 1920×1080 | 1920×1080 | 10756 | 2104 | 607 | 1842890 | 96 / 23 | 131 |

Son mesafe elemesinden önce aynı açıda Ekonomik 469 çağrı ve 848652 üçgen, Dengeli 644 çağrı ve 2127490 üçgendi. Ölçümler yazılım rasterleştirme ve senkron okuma maliyeti içeriyor. Gerçek GPU kare hızı belirlenmedi.

Üç Ekonomik yükleme ve pagehide temizliğinde Three.js sayacı her seferinde 90 geometri ve 22 dokudan sıfıra indi. Her kontrol noktası ayrı ayrı 72000 adım boş girişle çalıştırıldı. Bekçi evrelerinde hareketsiz oyuncular tekrar vuruldu ve evre korundu. Uzun süreli WebGL bellek ve gerçek donanım testi açık.
