# Kopuk Halat · P3 | Fener galerileri

P2 köprüsünden sonra başlar. Gece ve Gölge yer değiştirirse talimatları elemente göre takip edin. Yerel oyunda etkileşim F ve L, çevrimiçi oyunda kendi ekranınızda F. Dokunmatik düzende ekrandaki eylem düğmesini kullanın.

## İki kişiyle kabul turu

1. Ateş iç galeride kolu basılı tutup dış merdiveni çevirir. Su dış balkona çıkıp camı yıkar.
2. Su yansımadaki hedefi söyler. Ateş her basışta merceği çevirir. Su eşleşmeyi onaylar. İki yanlış denemeden sonra hedef diğer ekranda da görünür.
3. Su düğmeyi bırakıp mercekte beklerken Ateş çerçeveyi kurutur. Üst geçitte karşı balkonlara geçin. Aşağıda mevcut mercek ve üç turluk ışık aktarımını tamamlayın.
4. Çatlama başlayınca Ateş 3,5 saniye içinde brandayı açmak için etkileşimi basılı tutar. Bilerek gecikin ve ağın sizi ışık aktarımını tekrarlatmadan kurtardığını kontrol edin.
5. Su brandaya atlar ve alt makarada halatı gerer. Ateş halata atlamak için basar, düğmeyi bırakır ve sol yayda atlama işaretini görünce tekrar basar. Su freni tutarak zamanlamayı kolaylaştırabilir.
6. Erken bırakıp ağdan tekrar deneyin. Uçuş hızı salınımın bırakıldığı andaki teğetten gelir. Rıhtıma varınca tekne akışı devam eder.

## Doğrulama

Seçili Node testlerini depo kökünden çalıştırın.

```sh
node --test test/element-{animation-v6,dock-v7,footing-v8,gallery-v9,grip-v7,launch-v7,lifeline-v8,look-v6,motion-v6,sluice-v9,tide-v7,v5-online,voyage-v8,winch-v9,wish-v8}.test.cjs
```

İki element dağılımı için otomatik bölüm turu ve yerel Socket.IO bağlantı kesme testleri var. Chromium görsel kontrolü 960×500 ve 820×390 boyutlarında varsayılan karakterlerle yapıldı. Statik sunucuda hesap gardırobu API’si yok. Fiziksel telefon, gerçek iki oyuncuyla tempo ve canlı sunucu ayrıca denenmeli.

P4 fırtına ve bölüm sonu karşılaşması için başlangıç noktası rıhtımdan sonraki tekne akışı. P3 bu karşılaşmayı içermez.
