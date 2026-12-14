# KEKIPOLY 2.0 · Taç Yarışı

14 Aralık 2026 · Entegrasyon paketi. Görsel kabul ve yayın bekliyor.

[Klasik Kekipoly arşivi](https://github.com/playerpluss-debug/kekip/tree/archive/kekipoly-classic-50c590d) önceki ağacı 50c590de98a58b2de9aa38cabba1aade15b414e7 sürümünde korur. Geri dönüşte bu paketle değişen oyun dosyalarını seçerek geri alın. City ana dalını geçmişe taşımayın. Yeni canlı maçlar mülk ekonomisini yüklemez. Eski birim testleri için klasik yol korunur. Veri tabanı geçişi veya KC işlemi yok.

## Aşama takibi

Tamamlanma ölçüsü tüm kabul koşullarını geçen aşama sayısıdır. 13 aşamanın 2'si doğrulandı (%15,4). Kısmi çalışmalar bu orana dahil edilmedi.

| Aşama | Durum ve kalan kabul ölçütü |
|---|---|
| 1 Analiz ve arşiv | Tamamlandı. Git arşivi, mevcut sekiz motor, City giriş yolu ve oda bileşenleri kontrol edildi. |
| 2 Çekirdek | Sunucu ve ağ testleri tamamlandı. Zarın ve kamera takibinin tarayıcıda kabulü kaldı. |
| 3 Harita altyapısı | 44 durak, 7 kestirme ve geçişte taç teklifi çalışıyor. Karar zar öncesinde veriliyor. Yol ayrımında durup seçim yapma ve görsel kontrol bekliyor. |
| 4 Eşyalar ve etkinlikler | 10 eşya, üç yuva, tur başına bir kullanım, hedef ve fiyat denetimi mevcut. Düello otomatik zar karşılaştırması. Etkileşimli düello ve özgün eşya modelleri bekliyor. |
| 5 Sayısal denge | Tamamlandı. Aşağıdaki karşılaştırmalar ilk değerleri belirledi. İnsanlarla eğlence ve süre ölçümü aşama 12'de. |
| 6 Çevre | Sahil, orman, buz, krallık, volkan ve tapınak için renkler ve 3D nesneler eklendi. Eski çevreyle kesişim, çeşitlilik ve bölgesel animasyonlar kontrol edilmeli. |
| 7 Karakter ve kamera | Mevcut açılış, zar ve baloncuklar korundu. Dört City hareketi ve taç odağı bağlandı. Kombin, kamera ve animasyon doğrulaması bekliyor. |
| 8 Lobi ve arayüz | Sohbet, sahibi vurgulama, süre seçimi ve kontrol paneli eklendi. Lobi mevcut portreleri kullanıyor. Canlı 3D lobi ve küçük ekran kontrolü açık. |
| 9 Mini oyunlar | Bütün motorlar yeni ödül ve tekrarsız seçim düzenine bağlandı. Salon hareketleri güncellendi. Fizik, kamera ve dokunmatik kontrollerin oyun bazında kabulü açık. |
| 10 Ses | Mevcut mikser korunarak taç, kaos ve eşya motifleri eklendi. Dinleme, ses düzeyi ve eşya bazında çeşitlilik bekliyor. |
| 11 Final | İkinci taç, %50 fazla ödül, podyum, konfeti, unvanlar ve rövanş eklendi. Törenin görsel kabulü açık. |
| 12 Kalite kontrolü | Yerel testler geçti. Gerçek telefon, masaüstü, Render yükü, gerçek oyuncular ve tam City dönüşü bekliyor. |
| 13 Yayın | Başlanmadı. Render yayını kullanıcıya ait. |

## Oynanış

City Oyun Merkezi → Kekipoly → oda → hazır → maça gir. İlk koltuk rastgele seçilir ve her tur döner. Zar öncesinde ana yol ya da kestirme, gerekirse eşya seçilir. Hedef numarasına basınca kamera o durağa gider. Bir taçtan geçince hareket sonunda satın alma hakkı doğar. Tur başına tek taç alınabilir. Hedef başka bir boş durağa taşınır. Taç sayısı, kalan KA, mini oyun galibiyeti sırasıyla değerlendirilir. Tam eşitlikte birincilik paylaşılır.

| Mod | Tur | Başlangıç KA | Taç KA | Final tur sayısı |
|---|---:|---:|---:|---:|
| Hızlı | 5 | 60 | 60 | 1 |
| Normal | 10 | 50 | 65 | 2 |
| Uzun | 15 | 50 | 80 | 3 |

Zar bekleme 30 saniye, satın alma kararı 20 saniye, kararsız durak geçişi 3,2 saniye. Çevrimdışı aktif koltuk için 4,5 saniye. Hazırlıkta kopan oyuncu için 30 saniye tolerans var. Hazırlık başladıktan 90 saniye sonra en az bir bağlı oyuncu hazırsa son üç saniyelik geri sayım başlar. Kimse hazır değilse oyun bekler. Odalar bellekte tutulur. Sunucu yeniden başlarsa maç kaldığı yerden dönmez.

## Doğrulama ve hatalar

- node --test test/arena-world-*.test.* test/crown-*.test.cjs test/game-center-games.test.mjs ile 105 test geçti. Three.js sahne testi için yerel 0.170.0 kullanıldı. Paket yoksa yalnız bu kontrol atlanır.
- Gerçek Socket.IO bağlantıları, otomatik istemciler ve hızlandırılmış saatle 2×5, 4×10, 6×15, 8×10 maçları tamamlandı. Çift zar isteği, hazırlık ve oyun sırasında yeniden bağlantı, sonuç tutarlılığı sınandı. Oyuncuların mini oyun girdileri yerine süre sonları kullanıldı.
- Eski sonuç ekranlarındaki sabit 60/45/30/15 ödül dizisi canlı maçlarda sunucu ödülüyle değiştirildi. İlk taçtan önceki portal taşındı. Sürekli ilk oynayan koltuk etkisine karşı sıra döndürülüyor.
- WebGL tarayıcı testi çalışmadı. Chromium çalıştırılabilir dosyası eksikti ve uzak tarayıcı yerel sunucuya erişemedi. Görseller onaylanmadı. Bir sonraki adım scripts/arena-world-live-browser.cjs ve scripts/kekipoly-halls.cjs ile görsel denetim, ardından insanlarla tam maç ve rövanş.

## Ekonomi simülasyonu

node scripts/crown-balance.cjs ile 12 oyuncu sayısı ve tur kombinasyonu, üç fiyat, her hücrede 100 maç. Toplam 3.600. Rotalar ve mini oyun sıralamaları rastgele. Botlar uygun olduğunda taç ve eşya alıyor. Her hücre sırasıyla maç başına taç, hiç taç alınmayan maç sayısı, taçsız kalan oyuncu yüzdesi ve ilk koltuğun birinci listelenme sayısıdır. Son değer eşitlikte sıralama sırasından etkilenir.

| Oyuncu | Tur | 60 KA | 65 KA | 80 KA |
|---:|---:|---:|---:|---:|
| 2 | 5 | 2.31/0/25/56 | 2.3/3/22/54 | 1.5/20/44/51 |
| 2 | 10 | 2.73/8/26/58 | 2.8/8/27/50 | 2.35/13/32/59 |
| 2 | 15 | 4.57/4/10/51 | 4.59/2/13/58 | 4.17/1/10/50 |
| 4 | 5 | 3.14/0/38/29 | 2.82/1/42/25 | 2.37/4/46/28 |
| 4 | 10 | 4.36/0/30/18 | 4.51/0/30/22 | 3.79/4/34/23 |
| 4 | 15 | 6.71/2/18/20 | 6.94/0/14/31 | 5.76/0/22/29 |
| 6 | 5 | 3.46/0/50/15 | 3.33/0/52/15 | 2.59/3/59/17 |
| 6 | 10 | 5.31/0/40/14 | 4.83/0/40/23 | 4.48/2/45/21 |
| 6 | 15 | 8.2/0/22/23 | 8.23/0/25/17 | 8.03/0/21/15 |
| 8 | 5 | 3.77/0/60/10 | 3.33/0/62/10 | 2.82/1/67/15 |
| 8 | 10 | 5.97/0/45/17 | 5.69/0/46/8 | 5.3/0/48/12 |
| 8 | 15 | 9.03/0/31/15 | 9.46/0/30/12 | 8.98/0/29/10 |

## İkinci paket · Bağlantı ve oyun akışı

Aşama 2, 7, 8 ve 12 üzerinde çalışıldı. Tam kabul sayısı 2/13. Yeniden bağlanmak hamle süresini uzatmıyor. Çevrimdışı bekleme 4,5 saniyeyi veya kalan süreyi aşmıyor. Hazırlık için 90 saniyelik sınır ve ekranda sayaç eklendi. Son geri sayımda hazır durumunu değiştirerek maçı bekletme engellendi. Kimse hazır değilken otomatik başlama yok.

Çift Zar artık her yüzü ayrı modelde gösteriyor. Geçilen duraklar sunucu saatine göre altın halkalarla işaretleniyor. Ses menüsüne otomatik, tasarruf ve yüksek grafik ayarları eklendi. Tasarruf gölgeleri kapatıyor. Ayar bu tarayıcıda saklanıyor.

İki yeni test hazırlık süresini ve bağlantı yenilemesini kapsıyor. Chromium çalıştırılabilir dosyası hâlâ eksik. Görsel kabul, insanlarla oynanış ve yayın aşamaları açık.
