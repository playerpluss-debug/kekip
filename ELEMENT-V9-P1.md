# Kopuk Halat · P1 uygulama ve kontrol kaydı

29 Aralık 2026 • element-v9-p1 • PR #137

## Oynama

İlk bölümde Gece ile Gölge aynı iskelede başlar. Hareket, zıplama veya etkileşim açılış kamerasını keser. Ateş sağdaki fren halkasına, Su soldaki kovaya gider. Kendi halkanda F ya da L tuşunu tut. Her iki seviye de 48 üzerinden en az 36 iken vinç 30 adımda ağı kaldırır. Erken bırakırsan birikim azalır. Kilit açıldıktan sonra yakınlaşın ve birlikte tutun. Omuzdaki oyuncu inişi yönlendirir. Taşıyan oyuncu altın halkada bırakıp yeniden basarak fırlatır.

Sağdaki çanda ilk gelen üç kere vurur. Eşi aynı aralıklarla cevap verir. Roller değişince ikinci tur başlar. İki turda eski fotoğraf açılır. İkiniz de uzaklaşırsanız yarım kayıt silinir. Batıdaki dilek feneri ayrı bir yan etkinliktir.

Yakın kurtarma 5 birim dahil, simit 5 üstü ve 8 dahil. Uzakta yüzücü simit suya oturunca basar, kıyıdaki oyuncu tutarak çeker.

## Teknik kapsam

- winch.mjs ortak simülasyonda çalışır. Kilit, çan dizisi ve fotoğraf oda durumunda tutulur. Kalıcı profil ve kayıt biçimi değişmedi.
- gantry ve rigging sahne parçalarını üretir. Örgü lifler, iki yamanmış bez, kova, fren dişleri ve ağ yerel geometri kullanır. Yeni ücretli hizmet, harici varlık veya çalışma zamanı paketi yok.
- İki oyuncu için iskelet hareketi uygulandıktan sonra yük altındaki ayak bileği yüksekliği düzeltilir. Kol çözücüsü tutamağı bilekler arasında kurar. Görsel konum düzeltmesi fizik durumunu değiştirmez.
- Vinç, her kamerada ayrı çizim aralığıyla yönetilir. Kurtarmada görüşü kapatan vinç gizlenir. İki görünüm kendi kadrajını korur.

## Doğrulama

13 test dosyasında 110 başarılı test. Çalıştırılan dizinin kapsamı aşağıdadır.

~~~sh
node --test test/element-{animation-v6,dock-v7,footing-v8,grip-v7,launch-v7,lifeline-v8,look-v6,motion-v6,tide-v7,v5-online,voyage-v8,winch-v9,wish-v8}.test.cjs
~~~

İki yerel Socket.IO istemcisiyle 7 ve 8 modlarında vinç açıldı. İkinci istemci bağlantıyı kesip geri geldiğinde açık kilit ve rol korundu. Otomatik oyuncularla iki rol sırası, çan, düşüş, kurtarma, atış ve bölüm geçişleri sınandı.

Chromium / Three.js 0.170.0 ile yerel oyun sahnesinde otomatik giriş ve seçili karelerle inceleme yapıldı. Masaüstü 960 × 500, dokunmatik düzen 820 × 390. Açılış, iki vinç istasyonu, taşıma, uçuş, kazan ve simit sekansı incelendi. İlk görüntülerde vinç kurtarmayı, soldaki direk kazanı kapatıyordu. Kamera ve çizim aralığı düzeltilip tekrar kontrol edildi. Yerel statik sunucuda hesap gardırobu POST isteği desteklenmedi, temel karakterler kullanıldı.

## Sonraki paket

P2 savak ve kazan tasarımına geçerken ilk kilidin geri dönüşünü ve V8.9 yardımlarını koru. Gerçek oyuncu çifti, fiziksel telefon, hesap kombinleri, canlı ağ, düşük donanım performansı ve kesintisiz uzun oturum ölçümleri P5 kabulünde açık. Bu çalışma canlıya yayımlanmadı.
