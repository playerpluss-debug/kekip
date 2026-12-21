# KEKIP Element Tapınağı V4

Giriş yolu `/element/index.html`. Yayın elle yapılır.

## Oynanış

Gece ve Gölge her iki rolü de seçebilir. Yerel oyunda ilk oyuncu A/D ile yürür, W ile sıçrar, Q ile atış yapar, E ile tutar. R/F çapraz nişandır. İkinci oyuncu sol/sağ, yukarı, aşağı, Enter ve çapraz nişan için / ile . tuşlarını kullanır. Fareyle hedefe basılabilir. Dokunmatik ekranda Atış düğmesi sürüklenebilir. Plan düğmesi veya M ile açılan haritada hareketli yüzeyler ve mekanizmalar görünür.

Ormanda kısa atış, basılı püskürtme ve Ateş dolunca bırakılan patlama farklı davranır. Vanalar ve aynalar Su darbeleriyle kademe değiştirir. Ateş lavda yürür. Su yüzerken zıplamayı basılı tutarak yükselir. Buz ve obsidyen parçaları yerel olarak erir. Tut ile omuz verilebilir, kenardaki veya düşen eş çekilebilir ve yük taşınabilir.

## Bölüm akışı ve çözüm notları

İlk Yağmur

1. Kör savakta Su vanayı çevirir, Ateş mili ısıtır. İkinci kanal gizli mührün basamağını açar. Mühür alınırken eş zeminde Tut kullanır. Çarkın ilk kanaldan aldığı su orta asansörü çalıştırır.
2. Kabuğun iki yüzünde sağdaki kök açılınca Su dalıp vanaya erişir. Sağ platform yükselirken soldaki su çekilir. İki kıyıdaki plakalara birlikte basıp ortaya dönün.
3. Taşın hafızasında ağırlığı plakaya götürün. Zorluk yükseldiğinde ikinizin gücü gerekir. Üstteki yangını söndürün.
4. Nefes odasında kazanı besleyin. Kuru ısıtma basınç tahliyesine, yüksek zorlukta fazla su basınç kaybına yol açar.
5. Yağmur merceğinde sol üst ve sağ alt plakaları sırayla kullanın. Ayna ışığı önce sağ, sonra sol göze gönderir.

Uyuyan Koruluk

1. Aşı bahçesinde alt dalları büyütüp karşıya geçin. Üst dallar çıkışa basamak olur.
2. İkiz terazide alt sol ve üst sağ plaka karşı asansörü taşır. İki üst hazneyi eş zamanlı çalıştırın.
3. Kor yatağında üst rota veya geçici obsidyenle karşıya geçin. Kabuğu patlatıp üst tohumu büyütün.
4. Özsu kuyusunda kanalı kazana bağlayın. Üstte ışık düzenini ters yönde çözün.
5. Kök Ana, son koru korumak için suyu çekmiştir. Kök darbesini kıyıya çekip sıyrılın. Diken ve tohumu çözün. Dalga sırasında iki yükselen dalda denge kurun. Son evrede kazanı besleyip buharla iki karakteri de yükseltin. Kemerin altında buluşun.

## Teknik sınırlar

`forest.js` yapılandırmayı ve ormandaki devreleri içerir. `engine.js` aynı 60 Hz simülasyonu hem yerelde hem sunucuda çalıştırır. Bölüm kimliği sabittir. Sahne, plan ve ses için `Temple.layout(state)`, güncel su için `Temple.pool(state,index)` kullanılır. Oda numarası, basınç, yerel yüzeyler ve kontrol noktaları mevcut 20 Hz durum paketindedir. Oda geçişinde eski konum örnekleri karıştırılmaz. Kontrol noktaları aktif oturum içindir.

Ormanın sonuçları 300 ve 301 numaralı satırlara yazılır. Diğer dünyalar 202–211 aralığını kullanmayı sürdürür. Önceki kilitler, yıldızlar ve koleksiyonlar korunur. Değişen rotalarda V3 süreleri geçmiş kayıt olarak tutulur. Yerelde temple-v4 kullanılır. Önceki anahtarlar silinmez.

## Tekrar kontrolü

`node --test test/element.test.cjs` komutu iki orman bölümünü ve diğer on bölümü üç zorlukta girdilerle sınar. Socket.IO testi yerel hesap ve veritabanı taklitleriyle geç katılımı, kopmayı, geri dönüşü ve sunucu sonucunu denetler. Otomatik sürücünün çözüm süresi ilk kez oynayan iki insanın süresini ölçmez. 8–12 dakika hedefi, gerçek cihaz performansı ve canlı gecikme koşulları için ayrıca insan testi gerekir.
