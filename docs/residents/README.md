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

Performans betiği altı dakikayı zaman hızlandırmalı simüle eder. On iki gözlemci için durum oluşturma ve JSON boyutu dahil. Ağ, hesap veritabanı ve çıkarım hariç. Görseller yerel test hesabıyla Chromium üzerinde alındı. 3B yüklemesi sürerken 2B geçiş kostümleri görülebilir.

[Meydan](City-Meydan.jpg) · [Menü](City-Menu.jpg)
