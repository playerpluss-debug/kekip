# KEKIPOLY · Yıldız Kapısı · 16 Aralık 2026

Temel sürüm 0a9e1ae. İstemci sürümü starlight1. Render yayını kullanıcıda. City, hesap, CDN ve kayıtlı kombin verileri değişmedi.

- arena-world-crown.js iki merkez geçişinde tur başına oyuncu başına tek ödeme yapar. 5→20 ve 13→39 aynı hakkı kullanır. Normal ödül 5 KA, taçta geride kalan için 9 KA. Doğuş korumasında ödeme yok. Hasar hesabı kalkanı ve kalan canı dikkate alır.
- public/party-lab altında crown-constellation, crown-combat, crown-live-hud, crown-route-choice, arena-world-sync, arena-world-actor ve ilişkili sunum dosyaları köprüleri, hedefleri, hareketleri, isimleri ve sonuçları işler. Sekiz salon, lobi, zar ve sesler aynı pakettedir. Tam liste için bu commitin dosya farkına bak.
- test/crown-vitality.test.cjs kapı, mayın, kalkan ve son vuruşu denetler. node --test test/crown-*.test.* test/arena-world-*.test.* ile 215 kontrol geçti. Bu kapsamda 2, 4, 6 ve 8 istemcili yerel Socket.IO maçları çalıştı.
- scripts/kekipoly-halls.cjs Chromium WebGL ile 8 gerçek Gece/Gölge modeli, iki saç modeli, sekiz salon ve beraberlik içeren finali iki ekran oranında sınadı. Final paneli bu testte yer tutucudur. scripts/arena-world-live-browser.cjs ayrı iki istemcili akış testidir.
- Fiziksel telefon, WAN gecikmesi, tüm kombinler, gerçek oyuncularla uzun maç dengesi ve işitsel kabul açık. Silah ve hareket sunumları mevcut rig üzerindeki animasyonları kullanır. Sonraki adım özellikle uzak hedef, limana dönüş ve aynı anda birden fazla isabeti gerçek maçta izlemek. Haritanın dış halkası korunuyor.
