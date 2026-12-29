# Kopuk Halat · P6 | Hatıra bağı

Gece ve Gölge’nin boynundaki iki denizci bağı aynı altın düğümü taşır. İskelede Gece düğümüne dokunur. Şamandıra Ustası kurtulduğunda Gölge de bu harekete karşılık verir. Düğümün rengi kişiye aittir. Oyundaki element değişimi görev göstergeleriyle takip edilir.

## Karakter ve kamera

- İlk 53 simülasyon adımı karşılıklı yakın plan. Bir hareket veya etkileşim açılışı keser. Son çekişten sonra, şelalenin açılışında 44–90 arasındaki adımlar iki karaktere ayrıldı. Sabit kamera bu iki çekimi atlar. Oyun girişi ve bölüm süresi korunur.
- Gece'nin yüzündeki mevcut gülümseme, yanak, kaş ve bakış kanalları kullanılır. Gölge’nin mevcut modelinde aynı gülümseme kanalı bulunmuyor. Tepkileri baş, göz kapakları, gövde ve el hareketleriyle verilir. Kırpma bittikten sonra modelin doğal animasyonu sürer.
- Dilek feneri, kurtarma, çatlayan galeri, kanca ve dalga için ayrı tepkiler var. Pozlar her karede geri alınır. Boyun bağının uçları sürat ve dümen hareketini gecikmeyle izler. Saç hareketi varsayılan çift topuz ve katlı saçın belirli parçalarıyla sınırlıdır.
- P5’te şelale açılırken kurtarma evresinin sayacı sıfırda kalıyordu. Artık açılış sayacıyla eşleşiyor. Eller halatı bırakıyor ve geçiş bir kez tamamlanıyor.

## Kontrol

Yeni sekiz testi çalıştırmak için `node --test test/element-performance-v9.test.cjs` komutunu kullanın. Hareket katmanlarının geri alınması, geçiş saati, sabitlenen kumaş, eksik yüz kanalları ve açılışın kesilmesi denetlenir.

Chromium üzerinde 960×500 masaüstü, 640×360 dokunmatik düzen ve 820×390 düşük efekt görünümleri incelendi. Sabit kamerada yakın plan olmadığı kontrol edildi. Statik test sunucusunda hesap gardırobu yüklenmedi. Fiziksel telefon, kişisel kıyafetlerde kumaş kesişimi ve insan oyuncularla tempo ayrıca değerlendirilmeli.
