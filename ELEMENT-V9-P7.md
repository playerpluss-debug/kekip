# P7 · Kopuk Halat — gün batımı ve açılış

## İlk iskele
- Ahşabın damar, kenar ve ıslaklık bilgisi artık yüzey normalini ve pürüzlülüğü etkiliyor. Fenerlerin altında sıcak ışık havuzları var.
- Dengeli ayarda 2048² güneş gölgesi iki kamera arasında paylaşılıyor. Ekonomik ayarda gölge haritası kapalı kalıyor. İki ayarda da karakterlerin altında kenarı yumuşak temas gölgesi var.
- Saatlere karşı dönüşlü dişliler, taşıyıcı ayaklar, işlemeli kollar ve renkli ışıklar eklendi. Sudaki kadran yansıması dalga normaliyle hesaplanan bir yaklaşım.
- Variller dilimli, deniz fenerinde korkuluk, payanda ve lombozlar var. Rüzgâr fenerlere, flamalara ve atkılara konumlarına göre ulaşıyor. Hizalamadan sonra karakterler sırayla başlarını eğiyor. Deniz feneri yanınca gözlerini kısıyorlar.

## Yükleme ve ölçüm
Motor oturum isteğiyle eşzamanlı başlar. Oda ve grafik kontrolünden sonra üç sürümlü model tarayıcı ön yükleme önbelleğine istenir. Veri tasarrufunda model ön yüklemesi atlanır. Dosya doğrulaması ve hesap izinleri korunur. Kalıcı çevrim dışı önbellek yok.
İlerleme çubuğu bağlantı ve grafik kontrolü, motor, iki karakter ve ilk çizim olmak üzere beş adım sayar. Performance ölçümlerinde iskele:elapsed:frame başlangıçtan ilk render çağrısının bitimine kadar geçen süredir. Çevrim içi modda oda beklemesi de buna dahildir.

## Kontrol
Yerel Chromium, sahte City yanıtı, gerçek GLB dosyaları. Bölünmüş ekran ve düşük grafik profili için kayıtlı iki oyuncu girdileriyle açılış, iskele, mercekler ve tekne geçişi kontrol edilir. Oyun kuralları ve sunucu değişmedi.
Canlı kontrolde aynı cihaz ve bağlantıda soğuk ve sıcak önbellekle ayrı ölçüm alınmalı. İki gerçek cihazda eşzamanlı oynanış, düşük bellekli telefonlarda kare süresi ve canlı indirme süreleri henüz doğrulanmadı.
