'use strict';
const {randomInt}=require('node:crypto');
// Hand-curated common Turkish words; no song lyrics or external services.
const pool=Object.freeze([
 {
  "word": "Aşk",
  "category": "Duygular"
 },
 {
  "word": "Sevgi",
  "category": "Duygular"
 },
 {
  "word": "Hasret",
  "category": "Duygular"
 },
 {
  "word": "Umut",
  "category": "Duygular"
 },
 {
  "word": "Acı",
  "category": "Duygular"
 },
 {
  "word": "Özlem",
  "category": "Duygular"
 },
 {
  "word": "Mutluluk",
  "category": "Duygular"
 },
 {
  "word": "Hüzün",
  "category": "Duygular"
 },
 {
  "word": "Neşe",
  "category": "Duygular"
 },
 {
  "word": "Sevinç",
  "category": "Duygular"
 },
 {
  "word": "Korku",
  "category": "Duygular"
 },
 {
  "word": "Heyecan",
  "category": "Duygular"
 },
 {
  "word": "Tutku",
  "category": "Duygular"
 },
 {
  "word": "Öfke",
  "category": "Duygular"
 },
 {
  "word": "Keder",
  "category": "Duygular"
 },
 {
  "word": "Dert",
  "category": "Duygular"
 },
 {
  "word": "Huzur",
  "category": "Duygular"
 },
 {
  "word": "Hayal",
  "category": "Duygular"
 },
 {
  "word": "Rüya",
  "category": "Duygular"
 },
 {
  "word": "Yalnızlık",
  "category": "Duygular"
 },
 {
  "word": "Özür",
  "category": "Duygular"
 },
 {
  "word": "Affet",
  "category": "Duygular"
 },
 {
  "word": "Üzül",
  "category": "Duygular"
 },
 {
  "word": "Gülümse",
  "category": "Duygular"
 },
 {
  "word": "Yağmur",
  "category": "Doğa"
 },
 {
  "word": "Deniz",
  "category": "Doğa"
 },
 {
  "word": "Güneş",
  "category": "Doğa"
 },
 {
  "word": "Rüzgar",
  "category": "Doğa"
 },
 {
  "word": "Yıldız",
  "category": "Doğa"
 },
 {
  "word": "Toprak",
  "category": "Doğa"
 },
 {
  "word": "Gökyüzü",
  "category": "Doğa"
 },
 {
  "word": "Ay",
  "category": "Doğa"
 },
 {
  "word": "Bulut",
  "category": "Doğa"
 },
 {
  "word": "Kar",
  "category": "Doğa"
 },
 {
  "word": "Dağ",
  "category": "Doğa"
 },
 {
  "word": "Çiçek",
  "category": "Doğa"
 },
 {
  "word": "Gül",
  "category": "Doğa"
 },
 {
  "word": "Ağaç",
  "category": "Doğa"
 },
 {
  "word": "Yaprak",
  "category": "Doğa"
 },
 {
  "word": "Kuş",
  "category": "Doğa"
 },
 {
  "word": "Orman",
  "category": "Doğa"
 },
 {
  "word": "Nehir",
  "category": "Doğa"
 },
 {
  "word": "Su",
  "category": "Doğa"
 },
 {
  "word": "Ateş",
  "category": "Doğa"
 },
 {
  "word": "Taş",
  "category": "Doğa"
 },
 {
  "word": "Kum",
  "category": "Doğa"
 },
 {
  "word": "Dalga",
  "category": "Doğa"
 },
 {
  "word": "Sahil",
  "category": "Doğa"
 },
 {
  "word": "Fırtına",
  "category": "Doğa"
 },
 {
  "word": "Çöl",
  "category": "Doğa"
 },
 {
  "word": "Bahçe",
  "category": "Doğa"
 },
 {
  "word": "Kelebek",
  "category": "Doğa"
 },
 {
  "word": "Mavi",
  "category": "Doğa"
 },
 {
  "word": "Yeşil",
  "category": "Doğa"
 },
 {
  "word": "Kırmızı",
  "category": "Doğa"
 },
 {
  "word": "Beyaz",
  "category": "Doğa"
 },
 {
  "word": "Siyah",
  "category": "Doğa"
 },
 {
  "word": "Gece",
  "category": "Zaman"
 },
 {
  "word": "Sabah",
  "category": "Zaman"
 },
 {
  "word": "Bugün",
  "category": "Zaman"
 },
 {
  "word": "Yarın",
  "category": "Zaman"
 },
 {
  "word": "Dün",
  "category": "Zaman"
 },
 {
  "word": "Yaz",
  "category": "Zaman"
 },
 {
  "word": "Kış",
  "category": "Zaman"
 },
 {
  "word": "Bahar",
  "category": "Zaman"
 },
 {
  "word": "Sonbahar",
  "category": "Zaman"
 },
 {
  "word": "Akşam",
  "category": "Zaman"
 },
 {
  "word": "Zaman",
  "category": "Zaman"
 },
 {
  "word": "Anı",
  "category": "Zaman"
 },
 {
  "word": "Saat",
  "category": "Zaman"
 },
 {
  "word": "Gün",
  "category": "Zaman"
 },
 {
  "word": "Yıl",
  "category": "Zaman"
 },
 {
  "word": "Ömür",
  "category": "Zaman"
 },
 {
  "word": "Geçmiş",
  "category": "Zaman"
 },
 {
  "word": "Gelecek",
  "category": "Zaman"
 },
 {
  "word": "Şimdi",
  "category": "Zaman"
 },
 {
  "word": "Son",
  "category": "Zaman"
 },
 {
  "word": "İlk",
  "category": "Zaman"
 },
 {
  "word": "Mevsim",
  "category": "Zaman"
 },
 {
  "word": "Erken",
  "category": "Zaman"
 },
 {
  "word": "Geç",
  "category": "Zaman"
 },
 {
  "word": "Eski",
  "category": "Zaman"
 },
 {
  "word": "Yeni",
  "category": "Zaman"
 },
 {
  "word": "Her",
  "category": "Zaman"
 },
 {
  "word": "Hiç",
  "category": "Zaman"
 },
 {
  "word": "Hep",
  "category": "Zaman"
 },
 {
  "word": "Bazen",
  "category": "Zaman"
 },
 {
  "word": "Artık",
  "category": "Zaman"
 },
 {
  "word": "Yine",
  "category": "Zaman"
 },
 {
  "word": "Hâlâ",
  "category": "Zaman"
 },
 {
  "word": "Anne",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Baba",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Kardeş",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Dost",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Arkadaş",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Sevgili",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Can",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Gönül",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Kalp",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Göz",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "El",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Yüz",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Saç",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Dudak",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Ten",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "İnsan",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Çocuk",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Bebek",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Sen",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Ben",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Biz",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Siz",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "O",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Kız",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Oğlan",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Kadın",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Adam",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Aile",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Birlikte",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Ayrı",
  "category": "İnsan ve ilişkiler"
 },
 {
  "word": "Yol",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Ev",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Dünya",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Hayat",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Şehir",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Sokak",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Kapı",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Pencere",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Işık",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Gölge",
  "category": "Hayat ve yerler"
 },
 {
  "word": "İstanbul",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Memleket",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Gurbet",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Vatan",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Uzun",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Yakın",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Uzak",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Köşe",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Masa",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Oda",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Duvar",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Köprü",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Tren",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Gemi",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Araba",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Para",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Kader",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Şans",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Özgürlük",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Barış",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Savaş",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Ölüm",
  "category": "Hayat ve yerler"
 },
 {
  "word": "Gel",
  "category": "Hareket"
 },
 {
  "word": "Git",
  "category": "Hareket"
 },
 {
  "word": "Sev",
  "category": "Hareket"
 },
 {
  "word": "Unut",
  "category": "Hareket"
 },
 {
  "word": "Bekle",
  "category": "Hareket"
 },
 {
  "word": "Ağla",
  "category": "Hareket"
 },
 {
  "word": "Koş",
  "category": "Hareket"
 },
 {
  "word": "Yürü",
  "category": "Hareket"
 },
 {
  "word": "Bak",
  "category": "Hareket"
 },
 {
  "word": "Dinle",
  "category": "Hareket"
 },
 {
  "word": "Söyle",
  "category": "Hareket"
 },
 {
  "word": "Oku",
  "category": "Hareket"
 },
 {
  "word": "Uyan",
  "category": "Hareket"
 },
 {
  "word": "Uyu",
  "category": "Hareket"
 },
 {
  "word": "Düşün",
  "category": "Hareket"
 },
 {
  "word": "Hatırla",
  "category": "Hareket"
 },
 {
  "word": "Kal",
  "category": "Hareket"
 },
 {
  "word": "Dön",
  "category": "Hareket"
 },
 {
  "word": "Bul",
  "category": "Hareket"
 },
 {
  "word": "Kaybol",
  "category": "Hareket"
 },
 {
  "word": "Kaç",
  "category": "Hareket"
 },
 {
  "word": "Uç",
  "category": "Hareket"
 },
 {
  "word": "Tut",
  "category": "Hareket"
 },
 {
  "word": "Bırak",
  "category": "Hareket"
 },
 {
  "word": "Sar",
  "category": "Hareket"
 },
 {
  "word": "Öp",
  "category": "Hareket"
 },
 {
  "word": "İste",
  "category": "Hareket"
 },
 {
  "word": "Ver",
  "category": "Hareket"
 },
 {
  "word": "Al",
  "category": "Hareket"
 },
 {
  "word": "Bil",
  "category": "Hareket"
 },
 {
  "word": "Gör",
  "category": "Hareket"
 },
 {
  "word": "Duy",
  "category": "Hareket"
 },
 {
  "word": "Anla",
  "category": "Hareket"
 },
 {
  "word": "Sus",
  "category": "Hareket"
 },
 {
  "word": "Konuş",
  "category": "Hareket"
 },
 {
  "word": "Yaşa",
  "category": "Hareket"
 },
 {
  "word": "İnan",
  "category": "Hareket"
 },
 {
  "word": "Başla",
  "category": "Hareket"
 },
 {
  "word": "Bitir",
  "category": "Hareket"
 },
 {
  "word": "Şarkı",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Ses",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Söz",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Müzik",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Dans",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Ritim",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Türkü",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Şiir",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Masal",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Hikaye",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Resim",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Renk",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Mektup",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Kitap",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Fotoğraf",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Ad",
  "category": "Müzik ve ifade"
 },
 {
  "word": "İsim",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Yalan",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Gerçek",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Sır",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Cevap",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Soru",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Sessiz",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Çığlık",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Nefes",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Hatıra",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Melodi",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Kahkaha",
  "category": "Müzik ve ifade"
 },
 {
  "word": "Mutlu",
  "category": "Nitelikler"
 },
 {
  "word": "Güzel",
  "category": "Nitelikler"
 },
 {
  "word": "İyi",
  "category": "Nitelikler"
 },
 {
  "word": "Kötü",
  "category": "Nitelikler"
 },
 {
  "word": "Tatlı",
  "category": "Nitelikler"
 },
 {
  "word": "Zor",
  "category": "Nitelikler"
 },
 {
  "word": "Kolay",
  "category": "Nitelikler"
 },
 {
  "word": "Büyük",
  "category": "Nitelikler"
 },
 {
  "word": "Küçük",
  "category": "Nitelikler"
 },
 {
  "word": "Çok",
  "category": "Nitelikler"
 },
 {
  "word": "Az",
  "category": "Nitelikler"
 },
 {
  "word": "Deli",
  "category": "Nitelikler"
 },
 {
  "word": "Masum",
  "category": "Nitelikler"
 },
 {
  "word": "Taze",
  "category": "Nitelikler"
 },
 {
  "word": "Sıcak",
  "category": "Nitelikler"
 },
 {
  "word": "Soğuk",
  "category": "Nitelikler"
 },
 {
  "word": "Derin",
  "category": "Nitelikler"
 },
 {
  "word": "Boş",
  "category": "Nitelikler"
 },
 {
  "word": "Dolu",
  "category": "Nitelikler"
 },
 {
  "word": "Karanlık",
  "category": "Nitelikler"
 },
 {
  "word": "Aydınlık",
  "category": "Nitelikler"
 },
 {
  "word": "Sonsuz",
  "category": "Nitelikler"
 },
 {
  "word": "Yorgun",
  "category": "Nitelikler"
 },
 {
  "word": "Kırık",
  "category": "Nitelikler"
 },
 {
  "word": "Temiz",
  "category": "Nitelikler"
 },
 {
  "word": "Yavaş",
  "category": "Nitelikler"
 },
 {
  "word": "Hızlı",
  "category": "Nitelikler"
 },
 {
  "word": "Doğru",
  "category": "Nitelikler"
 },
 {
  "word": "Yanlış",
  "category": "Nitelikler"
 },
 {
  "word": "Yalnız",
  "category": "Nitelikler"
 },
 {
  "word": "Başka",
  "category": "Nitelikler"
 },
 {
  "word": "Aynı",
  "category": "Nitelikler"
 },
 {
  "word": "Serbest",
  "category": "Nitelikler"
 },
 {
  "word": "Güçlü",
  "category": "Nitelikler"
 },
 {
  "word": "Zayıf",
  "category": "Nitelikler"
 },
 {
  "word": "Ekmek",
  "category": "Günlük hayat"
 },
 {
  "word": "Çay",
  "category": "Günlük hayat"
 },
 {
  "word": "Kahve",
  "category": "Günlük hayat"
 },
 {
  "word": "Şeker",
  "category": "Günlük hayat"
 },
 {
  "word": "Bal",
  "category": "Günlük hayat"
 },
 {
  "word": "Tuz",
  "category": "Günlük hayat"
 },
 {
  "word": "Elbise",
  "category": "Günlük hayat"
 },
 {
  "word": "Okul",
  "category": "Günlük hayat"
 },
 {
  "word": "İş",
  "category": "Günlük hayat"
 },
 {
  "word": "Film",
  "category": "Günlük hayat"
 },
 {
  "word": "Oyun",
  "category": "Günlük hayat"
 },
 {
  "word": "Top",
  "category": "Günlük hayat"
 },
 {
  "word": "Ayna",
  "category": "Günlük hayat"
 },
 {
  "word": "Bavul",
  "category": "Günlük hayat"
 },
 {
  "word": "Hediye",
  "category": "Günlük hayat"
 },
 {
  "word": "Bayram",
  "category": "Günlük hayat"
 },
 {
  "word": "Düğün",
  "category": "Günlük hayat"
 },
 {
  "word": "Yemek",
  "category": "Günlük hayat"
 },
 {
  "word": "Uyku",
  "category": "Günlük hayat"
 },
 {
  "word": "Eğlence",
  "category": "Günlük hayat"
 },
 {
  "word": "Dostluk",
  "category": "Günlük hayat"
 },
 {
  "word": "İçinde",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Dışında",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Üstünde",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Altında",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Yanında",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Ardında",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Önünde",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Karşı",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Öte",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Orada",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Burada",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Nerede",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Nasıl",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Neden",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Niçin",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Kim",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Ne",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Sanki",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Belki",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Çünkü",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Ama",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Eğer",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Kadar",
  "category": "Yön ve bağlar"
 },
 {
  "word": "İçin",
  "category": "Yön ve bağlar"
 },
 {
  "word": "İle",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Yok",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Var",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Bir",
  "category": "Yön ve bağlar"
 },
 {
  "word": "İki",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Üç",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Bin",
  "category": "Yön ve bağlar"
 },
 {
  "word": "Bütün",
  "category": "Yön ve bağlar"
 }
].map(Object.freeze));
const normalize=word=>String(word??'').trim().normalize('NFC').toLocaleLowerCase('tr').replace(/â/g,'a').replace(/î/g,'i').replace(/û/g,'u');
const RECENT_LIMIT=168;
function shuffle(items,rng){const a=[...items];for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeDeck(excluded=[],rng=randomInt){
 const recent=new Set(excluded.map(normalize)),available=pool.filter(p=>!recent.has(normalize(p.word))),fallback=pool.filter(p=>recent.has(normalize(p.word)));
 function mix(items){const groups=new Map();for(const item of items){if(!groups.has(item.category))groups.set(item.category,[]);groups.get(item.category).push(item);}const buckets=[...groups.values()].map(a=>shuffle(a,rng)),result=[];while(buckets.some(a=>a.length)){for(const b of shuffle(buckets.filter(a=>a.length),rng))result.push(b.pop().word);}return result;}
 return [...mix(available),...mix(fallback)];
}
module.exports={pool,normalize,makeDeck,RECENT_LIMIT};
