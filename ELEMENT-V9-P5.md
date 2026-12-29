# Kopuk Halat · P5 | Görsel anlatım ve animasyon

İlk bölümün iskele, galeri, açık deniz ve Şamandıra Ustası sahneleri. P5, #141 üzerine kurulur. Hareket ve hasar kuralları ile sunucu girdileri aynı kaldı. Yeni hareketler mevcut karakter iskeletleri ve oyun içindeki mekanik model üzerinde hesaplanıyor.

## Görsel kontrol turu

1. İskelede ateş ve su işaretlerinin kumaşla birlikte kıvrıldığını kontrol edin. İki kolu çalıştırın. El konumundan başlayan sıcak akış yukarı kıvrılırken su akışı aşağı sarkar. Kolu bırakınca akış kesilir.
2. Piston ile mercekte el temasını, sallanırken bacakların hızla yön değiştirmesini kontrol edin. Tekneye binince dümen ve bilekler aynı açıyı izler. İki karakterin nefes ve denge hareketleri farklıdır.
3. Dalgalar, köpük izi ve ışık yansımaları için dar ve açık geçitleri karşılaştırın. Kanca tehlikesi su üzerinde kırmızı taramayla ve kenar işaretleriyle görünür. Sabit kamera seçiliyken saldırı yakınlaşması devre dışıdır.
4. Ustanın bakır başlığını, göz hareketlerini, pistonlu kolları ve bileğe bağlı ipleri izleyin. Kancayı bir kez kaçırın. Geri sarımda kol uzunluğu değişmemeli. Sonraki dalga eller suya inerken yükselir.
5. İkinci çekişten sonra kollar gevşer ve Gece ile Gölge birbirine döner. Şelale açılırken ek ışıklar söner. Bölümü yeniden başlattığınızda ışıklar iskeleye geri döner.

## Doğrulama

Yeni testleri çalıştırmak için `node --test test/element-sea-motion-v9.test.cjs` komutunu kullanın. Altı kontrol iki saldırı yönünü, eklem uzunluğunu, geri sarımı, akış uçlarını, pozun geri yüklenmesini ve çizimin oyun durumunu değiştirmediğini kapsar.

Yerel Chromium ve WebGL üzerinde 960×500 bölünmüş ekran ile 820×390 düşük efektli görünüm incelendi. Otomatik pilotla seçilen kareler karşılaştırıldı. Gerçek telefonda kare hızı, kişisel gardırop kombinleri ve iki insanla oynanış bu doğrulamanın dışındadır.
