# KEKIP City sakinleri

Deneysel dal. Yalnızca herkese açık şehirde ve kafe sahnesinde çalışır. Party ve ada akışları ayrı tutulur. Sunucu başına bir simülasyon vardır. Birden fazla sunucu süreci arasında durum paylaşılmaz.

## Çalıştırma

Ana uygulamada mevcut npm kurulumunu kullan. CITY_RESIDENTS=0 yeniden başlatma ile sistemi kapatır. Varsayılan üst sınır 20. Dünya, oyuncu sayısı ve saatle yoğunluğu azaltır. Ayarlar, kıyafetler, isimler ve noktalar city-residents.js içindedir. CITY_NPC_DEBUG=1 ile geliştirme ortamında /party-lab/city.html?residentDebug=1 açıp konsoldan CityResidents.debug.players ile gelen hedef ve hareket verilerini inceleyebilirsin.

Yakın kanalındaki oyuncu mesajını yakındaki gerçek oyuncular da görür. Sakin yanıtı sadece ilk mesajı gönderen istemciye gider. Özel mesaj ve genel sohbet modele iletilmez. Doğrudan isim, seçili sohbet ve yakınlık sırasıyla değerlendirilir. Grup modu ikinci bir yerel yanıt ekler. İstemciye model veya servis anahtarı gönderilmez.

## Dil modeli

Varsayılan olarak harici istek yapılmaz. Model bağlantısı olmadan kurallı Türkçe yanıtlar çalışır. Modeli yalnızca güvenilir özel ağda kullan. Oyunculara yakın sohbet işleme koşullarını açıkla. Yerel adres aynı makineyi ifade eder. Render, ev bilgisayarındaki localhost adresine ulaşamaz.

Ollama seçeneğinde kendi model sunucunda qwen3:4b yüklüyken oyun sürecine CITY_OLLAMA=http://127.0.0.1:11434 ayarla. Model adı CITY_RESIDENT_MODEL ile değişir. Süre sınırı CITY_RESIDENT_TIMEOUT ile 1000–15000 ms arasında belirlenir. Varsayılan 9000 ms. Kısa selamlar ve kimlik soruları kural tabanlıdır.

Alternatif CPU işlemi için [Qwen3-4B GGUF](https://huggingface.co/Qwen/Qwen3-4B-GGUF) Q4_K_M dosyasını kendi makinen üzerinde hazırla. Ağırlıklar GitHub deposuna dahil değildir. Test edilen dosya 2.497.280.256 bayt. Oyun süreci ile aynı makinede ayrı terminalde çalıştır.

```sh
cd tools/resident-model
npm install
CITY_GGUF=/absolute/path/Qwen3-4B-Q4_K_M.gguf npm start
```

Oyun terminalinde proje kökünde çalıştır.

```sh
CITY_OLLAMA=http://127.0.0.1:11435 CITY_RESIDENT_TIMEOUT=12000 npm start
```

CPU işlemi aynı anda tek üretim yapar. Meşgulken hızlı yedek yanıt döner. Aracı halka açık internete açma. Modelin güvenli veya doğal yanıt vereceği garanti edilmez. Şehir sözleşmesinde metin dışında model eylemi yoktur.

## Hafıza ve test

PostgreSQL city_social_memory tablosunda hesap, NPC, oyun konusu etiketi, sayaç ve zaman tutulur. Hesap başına her karakterin kaydı ayrı. 30 günden eski satırlar sorguda yok sayılır ve etkin kullanım sırasında temizlenir. Ham diyalog yalnızca işlem belleğinde, çift başına son altı mesajla sınırlıdır. Beş dakikadan eski bağlam tekrar kullanılmaz. Standart şehir sohbetinin moderasyon kayıtları bu hafızadan ayrıdır. Hafızamı sil seçeneği NPC kaydına uygulanır. Veritabanı erişimi olmayan çalıştırmada geçici belleğe düşer.

```sh
node --test --test-concurrency=2 test/city-*.test.js test/avatar*22*.test.js
node tools/resident-benchmark.cjs
```

## Living World V2

Sakinlerin adları ve 3B kombinleri bağlantı kurulunca gelir. Oyuncular ve sakinler için ayrı görünürlük sınırları vardır. Aynı anda en yakın 7 sakin, dokunmatik cihazlarda 4 sakin seçilir. Önce yerel oyuncu yüklenir. Hazırlık sırasında ve hata durumunda eski çizime geçilmez. Başarısız yükleme 2,5 saniyeden başlayarak en fazla 60 saniye aralıkla yeniden denenir. Eski avatar modunda sakinler görünmez.

Geliştirici galerisi için NODE_ENV=development CITY_NPC_DEBUG=1 npm start ile yerelde çalıştır. Oturum açıp localhost üzerinden /party-lab/city.html?residentDebug=1 sayfasına gir. Sağdaki panelde her kişinin iki kombinini karşılaştır. FPS tarayıcı kare hızıdır. Çizim istatistikleri son galeri çizimine aittir. CityResidents.debug.players üzerinden rota bölümlerini incele.

Arkadaşlık eşiği hesap ve kişi başına güvenli mesaj sayısı 3, 10 ve 30 olduğunda değişir. Bu değer para veya eşya sağlamaz. Konu etiketi ortak etkinlik kanıtı sayılmaz.

### Yayın kontrolü

1. İki farklı hesapla aynı açık şehre gir. Gece ve Gölge modellerini, saçları, yürüyüşleri, bankta oturmayı ve balık tutmayı kontrol et.
2. Kafeye daveti ve yakındaki sohbeti dene. Uzaklaşınca cevabın kesildiğini, hafızayı silince diğer hesabın etkilenmediğini doğrula.
3. Şehir ve evde ada girişlerini, eski bağlantıları ve pazar erişimini kontrol et. Normal mağazaları ve ev mobilyalarını dene.
4. Oyun merkezinde KEKIPOLY kapağını ve lobiye geçişi kontrol et. Mobil ve masaüstünde gündüz ve gece kare sürelerini ölç.
5. Sorun çıkarsa CITY_RESIDENTS=0 ile yeniden başlat. Bu ayar ada ve pazarı açmaz.

### Sunucu ölçümü

tools/resident-benchmark.cjs altı dakikayı hızlandırır. 12 gözlemci için simülasyon ve JSON üretimi dahildir. Ağ, çizim, veritabanı ve dil modeli hariçtir. Sonuçlar rastgele rota seçimine ve makineye bağlıdır.

### Karakterler

Ad | Model | Kişilik | Saç | Üst | Alt | Ayakkabı
---|---|---|---|---|---|---
Ece | gece | içten, heyecanlı | poppyCut | poppy | peach | marina
Deniz | golge | ağırbaşlı, kısa | harborCut | harbor | denim | cassette
Mert | golge | rekabetçi, takılmayı sever | circuitCut | circuit | rally | dojo
Duru | gece | meraklı, detaycı | orchidCut | orchid | lyre | lotus
Arda | golge | rahat, samimi | denimCut | denim | cassette | bamboo
Selin | gece | hızlı, neşeli | sprintCut | sprint | prism | noir
Kerem | golge | kuru mizah | cassetteCut | cassette | bamboo | harbor
İpek | gece | nazik ve ölçülü | lyreCut | lyre | lotus | poppy
Bora | golge | maceracı | groveCut | grove | tundra | grove
Ada | gece | hayalperest | marinaCut | marina | koi | sprint
Zeynep | gece | düşünceli | lotusCut | lotus | poppy | peach
Ege | golge | iddialı | rallyCut | rally | dojo | eclipse
Defne | gece | net ve özgüvenli | noirCut | noir | orchid | lyre
Can | golge | şakacı | bambooCut | bamboo | harbor | denim
Asya | gece | sıcakkanlı ve konuşkan | peachCut | peach | marina | koi
Emir | golge | utangaç | tundraCut | tundra | grove | tundra
Nehir | gece | gözlemci | koiCut | koi | sprint | prism
Alp | golge | kendisiyle dalga geçer | dojoCut | dojo | eclipse | circuit
Lara | gece | yaratıcı | prismCut | prism | noir | orchid
Kuzey | golge | az konuşur, sakin | eclipseCut | eclipse | circuit | rally
