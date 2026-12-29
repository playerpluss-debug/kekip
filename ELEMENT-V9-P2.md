# Kopuk Halat • P2 • İki katlı savak

P1'in 4f0168e sürümü üzerine kuruldu. Yalnızca 12 numaralı bölümde, fırlatma sonrası oyuncular iki karşı iskeleye ayak bastığında etkinleşir. P3 için başlangıç noktası bu dalın son commitidir.

## Oynanış

1. Ateş ve Su ayrı çarklara gider. Açılışta roller değiştirilebilir. Mekanizma çalışırken rol sabit kalır. Yerel etkileşim tuşları F ve L, çevrim içinde F. Mobilde aynı işlevler dokunmatik düğmelerdedir.
2. Ateş basılı tutup bakır pimi yükseltir. Pim alt çentiği geçince Su bir defa basar. Çok erken soğutma pimi indirir, fazla ısı sigortayı attırır.
3. Su basıp bırakarak debiyi 35–69 arasında tutar. Hareketli piston Ateş'i 2,4 birim yükseltir. Debi sapınca piston alçalır. Taşmada düzenek boşalır.
4. Su freni tutarken Ateş etkileşim tuşunu tutup merkeze yürür. Raydaki karşı ağırlık Su'nun basamağını 1,4 birim kaldırır. Fren bırakılırsa ağırlık geri kayar. Rayın sonunda Su tuşu bırakıp yeniden basarak mandalı kapatır.
5. İki platform tabanlarına döner. Kazan ve köprünün iki kilidi önceki akışa bağlanır. Başarılı uçuş desteği ve ilk kilit korunur.

**Yan tahliye** Isıtma öncesi iki oyuncu çarkların yanındaki ızgaralarda 90 simülasyon adımı birlikte tutabilir. Pim eşiği 55'ten 35'e iner. Debi aralığı 20–90 olur. Yükselme yavaşlar. Kazan aralıkları 25–72 ve 18–58 olur. İki yanılgıdan sonra ızgaralar için ipucu görünür. Tahliye hakkı aynı oturumdaki mekanizma sıfırlamasında korunur.

## Teknik kontrol

- sluice.mjs ortak durum geçişlerini, fiziksel platform yüksekliklerini ve oyuncu görevlerini tanımlar. tide.mjs karakteri platform yüksekliği farkı kadar taşır. Çevrim içi istemci aynı yüzeyleri mevcut bölüm anlık durumundan kurar. Yeni hesap alanı, bağımlılık veya kayıt biçimi yok.
- sluice-art.mjs bakır pistonlar, servis hattı, çarklar, camdaki yoğuşma, gösterge çentikleri ve rayı çizer. El konumu ve ağırlık aktarımı karakter iskeletinden çözülür. Yerel Web Audio efektleri ortak olaylardan tetiklenir.
- Node denemeleri iki bankayı, iki çözümü, erken soğutmayı, taşmayı, ısı sınırını, el bırakmayı, platformdan ayrılmayı ve rol değişimini kapsar. Kazan birim testleri savak sonrası durumdan başlar. Tam yolculuk testleri savaktan oynayarak geçer. Socket.IO kontrolünde iki istemciden biri yükselişte kopar ve aynı koltuktan devam eder.
- Chromium'da otomatik girdilerle 960 × 500 çift kamera ve 820 × 390 dokunmatik düzen kontrol edildi. Birinci kadrajda görülen fener engeli kamera uzaklığı düzeltilerek giderildi. Yerel statik sunucu hesap gardırobu isteğini karşılamadığı için temel karakterler kullanıldı. Fiziksel telefon, insanlarla zorluk ayarı ve canlı ağ testi açık.

## P3 bağlantısı

Köprü açıldıktan sonra mevcut optik düzenek, ortak ışık ve tekneye geçiş korunur. Fenerin iç ve dış galerileri ile çöken geçiş üzerinde çalışırken savak platformlarını tekrar etkinleştirme. Yeni bölüm içi kontrolleri ana bölüm kimliğinden ayır.
