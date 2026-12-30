# Kaynak kaydı
- Yeni kıyı, giysi, saç ve shader kodu bu proje için üretildi. Dışarıdan model, kaplama, müzik veya animasyon indirilmedi.
- Mevcut Three.js 0.170.0 bağımlılığı MIT lisanslıdır. Dağıtımda telif ve izin metni korunmalı. https://github.com/mrdoob/three.js/blob/r170/LICENSE
- Şehir GLB dosyaları ve var olan hareketler yerinde kullanılıyor. Önceki varlıkların ticari hakları bu çalışmada yeniden denetlenmedi.
- Chromium ve SwiftShader yalnızca yerel kontrol içindir. Üretim paketine eklenmedi.

## Köklerin Kalbi
- KEKIP için üretilmiş özgün geometri ve yüzeyler. Kaynaklar tools/roots_mesh.py ve public/element/v5/grove.mjs. Ek üçüncü taraf atfı yok. Blender 4.3.2 ile kökten blender -b -t 2 -P tools/roots_mesh.py komutu roots-mesh.mjs dosyasını oluşturur. Yeniden dağıtılan Blender bileşeni yok.
- Mevcut Three.js BufferGeometryUtils ve InstancedMesh aynı MIT lisansına tabidir.
- İnceleme kaynakları https://stagbeetles.ptes.org/about-stag-beetles/ ve https://polyhaven.com/a/bark_brown_01 (CC0). Fotoğraf ve dokuları alınmadı. Yeni ses veya müzik eklenmedi.
