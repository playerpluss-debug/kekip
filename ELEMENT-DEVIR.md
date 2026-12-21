# KEKIP • Element Tapınağı V3

Oyun Merkezi giriş yolu /element/index.html. Yayını kullanıcı elle yapar.

## Oynanış

- İlk Yağmur’da su tarafındaki tohum ve lav tarafındaki kök, iki kıyıdaki plakalara bağlı. İki plaka çalışınca başlangıçtaki asansöre dönün. Üst katta yangını söndürün, ocağı yakın ve kazanı iki elementle doldurun.
- İlk oyuncu A/D, W, Q ve E ile hareket eder, zıplar, ateş eder ve tutar. R/F çapraz nişandır. Fareyle sahneyi hedefleyebilir. İkinci oyuncu sol/sağ, yukarı, aşağı ve Enter kullanır. / ve . çapraz nişandır. Mobilde hedefe dokunun veya Atış düğmesini sürükleyin.
- Plan düğmesi veya M, etkin mühürleri gösterir. Kazan iki atışı da ister. Aynada önce Ateş, sonra Su gerekir. Zorlu modda basınç daha hızlı kaybolur. Tut tuşu yakındaki eşe omuz desteği, kurtarma ve yük taşıma sağlar.
- Her bölümde bitiş, yeniden doğmadan tamamlama ve birlikte gizli mühür toplama ayrı yıldız kazandırır. İkinci bölümlerde muhafız, iki oyuncu çıkışa yaklaşınca uyanır.

## Teknik durum

engine.js sabit 60 Hz simülasyonu ve 12 koordinat haritasını içerir. Harita elemanlarındaki bağlantılar gereken düğüm indisleridir. Hareketli zeminler ve su üstü kabukları hem scene.mjs hem atlas.mjs tarafından terrain üzerinden okunur. element-live.js sonuçları sunucuda hesaplar. 20 Hz durum paketlerinde istemci konumları ara değerlerle gösterir. /element oda ve yeniden bağlantı akışı korunur.

V1 için 0–29 ve V2 için 100–111 satırları korunur. V3 yalnızca 200–211 aralığına yazar. Eski kilitler, yıldızlar ve koleksiyonlar taşınır. Farklı haritaların süreleri karşılaştırılmaz. Yerel kayıt temple-v3 kullanır, temple-v1 ve temple-v2 silinmez. Yeni harici oyun varlığı eklenmedi. Ses lisansları public/element/credits.md içindedir.

## Kontrol

node --test test/element.test.cjs test/game-center-games.test.mjs

Girdi sürücüsü 12 bölümün üç zorluğunu tamamladı. İki Socket.IO istemcisiyle ilk bölüm, bağlantı kesilmesi, dönüş ve sonuç kaydı denendi. Chromium’da ilk bölüm klavye girdileriyle bitirildi. Bu tekrar testinde kare saati denetlendi ve çizim sıklığı düşürüldü. Ayrıca normal tarayıcı akışında giriş, seçim, hareket, bölünmüş ekran, dokunmatik arayüz, davet, plan ve ortak mola kontrol edildi. On iki sahne ve altı muhafız için doğrudan sahne görüntüleri incelendi.

Gerçek hesap ve veritabanı yerine yerel test servisleri kullanıldı. Sonraki kontrol gerçek mobil donanım, iki insanla denge, yük altında ağ gecikmesi, kayıtlı kombinler, ses miksajı ve kalan bölümlerin baştan sona tarayıcı oynanışıdır.
