# Kopuk Halat • üretim planı
Temel sürüm 0884425. Her kabul için iki kamera, aynı kayıt ve sabit çözünürlükte oyun içi karşılaştırma gerekir. Durum sütunu açık işleri belirtir.

|Paket|Bağımlılık ve yöntem|Kabul ve açık işler|
|---|---|---|
|15|P14, WebGL2 ve ortak HDR tamponu|Aynı açıda yeni siluet ve yüzeyler görünür. Düşük kalite ve GPU bütçesi ölçülecek.|
|16|15, şehir iskeletine bağlı oyun kostümü|İki rolde ön, arka ve profil kontrolü. Özel saç ve mağaza kombinlerinde kesişim taranacak.|
|17|16, poz üstüne ikincil hareket|Adım, sıçrama, iniş ve çark boyunca el ve ayak sapması ölçülecek.|
|18|15, kıyıda gruplanmış geometri|Vinçten fenere rota okunmalı. Uzak ve yakın planlarda tekrar ve engeller incelenecek.|
|19|17 + 18, simülasyon durumundan görsel tepki|Ateş ve su rol değişimini izlemeli. Ortak buhar ve yüzey tepkisi sınanacak.|
|20|19, ortak sabit zaman adımı|Yük dengesi, vana ve kurtarma iki istemcide aynı sonuca ulaşmalı. Bekletme ağırlığı azaltılacak.|
|21|20, ayrı kameralar ve olay diyalogları|Yakınlaşınca ekran birleşmemeli. Tekrar denemede replik sıklığı ve kamera engelleri sınanacak.|
|22|20 + 21, liman muhafızı|Hazırlığı okunabilen üç saldırı, iki rol gerektiren savunma ve kayıt noktasından dönüş kurulacak.|
|23|22, konumsal ses katmanları|Özgün müzik ve efektlerin geçişi, sessiz mod ve lisans kaydı doğrulanacak.|
|24|15–23, beş kalite seçeneği|Yerel ve ağ oturumlarında rol, ölüm, kayıt, yeniden bağlanma ve uzun bellek testi yapılacak. Donanım belirtilerek 60 FPS hedefi ölçülecek.|

## MEGA 1 uygulama kaydı
- P15 • Ahşabın pürüzlülüğü ve yansıması su birikintisine bağlandı. Yeni kıyı için iki çizim grubu ve parçacık katmanı eklendi. Atlas, otomatik LOD ve sıkıştırma zinciri açık.
- P16 • İki iskelet için manşetli kol ve çizme profilleri, yeni pelerin kesimi ve saç tutamları eklendi. Yüz topolojisi, parmaklar ve temel gövde değişmedi.
- P17 • Koşu, sıçrama ve duruş tepkileri ayrıştı. Saç ve giyside hız sönümlemesi var. Tam vücut IK ve yeni hareket klipleri açık.
- P18 • 16 ev, duman, çift dişli, gösterge ve tahliye ağızları üretildi. Fener ve ana kaya geometrisi P14 düzeyinde.
- P19 • Rüzgâr yönü, zemin izleri, basınç, ışık ve buhar görselleştirildi. Yeni yanma, sıvı çarpışması ve fizik kuralları açık.

## Köklerin Kalbi · 30 Aralık 2026
Bağımsız bölüm 18, mod 9 ve 10. Altı bölge ve üç bekçi evresi tek simülasyonda seraya bağlandı. Yerel otomasyon ve oda testleri geçti. Kayıp İskele varsayılan kalıyor. Bir sonraki kalite kontrolü çevrede fiziksel temaslar, oyuncu yönlendirmesi, organik yüzeyler ve donanım performansını kapsıyor. Başka dünyaya geçilmedi.
