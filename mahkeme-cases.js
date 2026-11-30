'use strict';
const {randomInt}=require('node:crypto');
// Fictional cases; clues allow both outcomes. Hidden facts stay on the server.
const pool=Object.freeze([
 {
  "id": "case-001",
  "category": "Yiyecek",
  "title": "Son lahmacun",
  "charge": "Son lahmacunu gizlice yemek",
  "evidence": [
   "Boş ayran kutusu",
   "Yıkanmış tabak"
  ],
  "guilty": "Lahmacunu sen yedin",
  "innocent": "Ayranı sen içtin, lahmacunu arkadaşın yedi",
  "surprise": "Dolabın kapağı iki kez açılmış"
 },
 {
  "id": "case-002",
  "category": "Yiyecek",
  "title": "Pizza krizi",
  "charge": "Son pizza dilimini almak",
  "evidence": [
   "Boş kutu",
   "Masada peçete"
  ],
  "guilty": "Son dilimi sen aldın",
  "innocent": "Peçete senin, dilimi başkası aldı",
  "surprise": "Teslimat fişinde eksik dilim notu var"
 },
 {
  "id": "case-003",
  "category": "Yiyecek",
  "title": "Şekerli çay",
  "charge": "Çaydanlığa fazla şeker koymak",
  "evidence": [
   "Boş şekerlik",
   "Çok tatlı çay"
  ],
  "guilty": "Şekeri sen döktün",
  "innocent": "Şekerliği sen kullandın, çayı başkası yaptı",
  "surprise": "Çaydanlık yanında tatlı kaşığı var"
 },
 {
  "id": "case-004",
  "category": "Yiyecek",
  "title": "Patates davası",
  "charge": "Arkadaşının patatesini aşırmak",
  "evidence": [
   "Boş sos kabı",
   "Yarım patates kutusu"
  ],
  "guilty": "Patatesleri sen aldın",
  "innocent": "Sosu sen kullandın, patatesler paylaşıldı",
  "surprise": "Siparişler karışmış"
 },
 {
  "id": "case-005",
  "category": "Yiyecek",
  "title": "Ketçaplı pasta",
  "charge": "Pastaya ketçap sürmek",
  "evidence": [
   "Kırmızı sos izi",
   "Açık ketçap şişesi"
  ],
  "guilty": "Şaka için ketçap sürdün",
  "innocent": "Sos çilekli, ketçabı başka yemek için açtın",
  "surprise": "İki benzer sos şişesi var"
 },
 {
  "id": "case-006",
  "category": "Yiyecek",
  "title": "Kayıp baklava",
  "charge": "Misafir baklavasını yemek",
  "evidence": [
   "Tepside kırıntı",
   "Tabakta şerbet"
  ],
  "guilty": "Baklavayı sen yedin",
  "innocent": "Tabak eski, tatlıyı misafir yedi",
  "surprise": "Tepsideki ayırma notu düşmüş"
 },
 {
  "id": "case-007",
  "category": "Yiyecek",
  "title": "Tuzlu kahve",
  "charge": "Kahveye tuz koymak",
  "evidence": [
   "Tuzluk",
   "İki aynı fincan"
  ],
  "guilty": "Tuzu sen ekledin",
  "innocent": "Tuzluğu yemek için çıkardın, fincanlar karıştı",
  "surprise": "Fincanlar işaretlenmemiş"
 },
 {
  "id": "case-008",
  "category": "Yiyecek",
  "title": "Eriyen dondurma",
  "charge": "Dondurucunun fişini çekmek",
  "evidence": [
   "Çıkmış fiş",
   "Yumuşak dondurma"
  ],
  "guilty": "Fişi başka cihaz için çektin",
  "innocent": "Gevşek fiş kendiliğinden çıktı",
  "surprise": "Prizde arıza notu var"
 },
 {
  "id": "case-009",
  "category": "Yiyecek",
  "title": "Peynirsiz sandviç",
  "charge": "Sandviçten peynir almak",
  "evidence": [
   "Açık ambalaj",
   "Kaymış ekmek"
  ],
  "guilty": "Peyniri sen aldın",
  "innocent": "Sandviç peynirsiz hazırlandı",
  "surprise": "Sipariş kağıdında düzeltme var"
 },
 {
  "id": "case-010",
  "category": "Yiyecek",
  "title": "Acı çorba",
  "charge": "Ortak çorbaya acı sos dökmek",
  "evidence": [
   "Sos şişesi",
   "Lekeli kaşık"
  ],
  "guilty": "Sosu tencereye sen döktün",
  "innocent": "Sosu kendi kâsene koydun",
  "surprise": "Serviste kâseler karışmış"
 },
 {
  "id": "case-011",
  "category": "Günlük hayat",
  "title": "Kayıp kumanda",
  "charge": "Kumandayı saklamak",
  "evidence": [
   "Boş koltuk",
   "Yer değiştiren yastık"
  ],
  "guilty": "Yastık altına sakladın",
  "innocent": "Kumanda koltuk arasına düştü",
  "surprise": "Koltuk temizlenmiş"
 },
 {
  "id": "case-012",
  "category": "Günlük hayat",
  "title": "Alarm faciası",
  "charge": "Ortak alarmı kapatmak",
  "evidence": [
   "Sessiz telefon",
   "Çalmayan alarm"
  ],
  "guilty": "Uyumak için kapattın",
  "innocent": "Telefonun pili bitti",
  "surprise": "Şarj kablosu takılı değil"
 },
 {
  "id": "case-013",
  "category": "Günlük hayat",
  "title": "Tek çorap",
  "charge": "Tek çorabı saklamak",
  "evidence": [
   "Eşsiz çorap",
   "Açık makine"
  ],
  "guilty": "Çorabı şaka için sakladın",
  "innocent": "Çorap makinenin lastiğinde kaldı",
  "surprise": "Filtrede kumaş izi var"
 },
 {
  "id": "case-014",
  "category": "Günlük hayat",
  "title": "Boş rulo",
  "charge": "Son kağıdı kullanıp ruloyu değiştirmemek",
  "evidence": [
   "Boş rulo",
   "Açılmamış yedek"
  ],
  "guilty": "Son kağıdı sen kullandın",
  "innocent": "Rulo senden önce bitmişti",
  "surprise": "Yedek paket başka dolapta"
 },
 {
  "id": "case-015",
  "category": "Günlük hayat",
  "title": "Saksı gölü",
  "charge": "Bitkiyi fazla sulamak",
  "evidence": [
   "Dolu saksı tabağı",
   "Sulama kabı"
  ],
  "guilty": "İki kez suladın",
  "innocent": "Açık pencereden yağmur girdi",
  "surprise": "Pencere açık kalmış"
 },
 {
  "id": "case-016",
  "category": "Günlük hayat",
  "title": "Asansör maratonu",
  "charge": "Bütün düğmelere basmak",
  "evidence": [
   "Yanan kat düğmeleri",
   "Asansörde görülen sanık"
  ],
  "guilty": "Düğmelere şaka için bastın",
  "innocent": "Bindiğinde düğmeler yanıyordu",
  "surprise": "Önce bir çocuk binmiş"
 },
 {
  "id": "case-017",
  "category": "Günlük hayat",
  "title": "Ters paspas",
  "charge": "Komşunun paspasını ters çevirmek",
  "evidence": [
   "Ters paspas",
   "Ayak izi"
  ],
  "guilty": "Paspası sen çevirdin",
  "innocent": "Temizlikte ters konmuş",
  "surprise": "Temizlik kaydı var"
 },
 {
  "id": "case-018",
  "category": "Günlük hayat",
  "title": "Kayıp terlik",
  "charge": "Misafir terliğini saklamak",
  "evidence": [
   "Tek terlik",
   "Açık dolap"
  ],
  "guilty": "Terliği sakladın",
  "innocent": "Misafir yanlışlıkla çantasına koydu",
  "surprise": "İki benzer terlik çifti var"
 },
 {
  "id": "case-019",
  "category": "Günlük hayat",
  "title": "Sıcak oda",
  "charge": "Termostatı gizlice yükseltmek",
  "evidence": [
   "Yüksek derece",
   "Sıcak oda"
  ],
  "guilty": "Dereceyi sen yükselttin",
  "innocent": "Otomatik program devreye girdi",
  "surprise": "Hafta sonu programı etkin"
 },
 {
  "id": "case-020",
  "category": "Günlük hayat",
  "title": "Bulaşık dağı",
  "charge": "Kirli tabağı başkasına bırakmak",
  "evidence": [
   "Lavaboda tabak",
   "Aynı desenli tabaklar"
  ],
  "guilty": "Tabağı yıkamadan bıraktın",
  "innocent": "Kendi tabağını yıkadın, bu başkasının",
  "surprise": "Aynı desenli üç tabak var"
 },
 {
  "id": "case-021",
  "category": "Oyun dünyası",
  "title": "Kayıp kupa",
  "charge": "Turnuva kupasını saklamak",
  "evidence": [
   "Boş raf",
   "Rafta not"
  ],
  "guilty": "Kupayı sürpriz için sakladın",
  "innocent": "Kupa temizliğe götürüldü",
  "surprise": "Bakım kaydı bulunmuş"
 },
 {
  "id": "case-022",
  "category": "Oyun dünyası",
  "title": "Ganimet vakası",
  "charge": "Ortak ganimeti almak",
  "evidence": [
   "Boş sandık",
   "Benzer eşya"
  ],
  "guilty": "Ganimeti kendine aldın",
  "innocent": "Eşyayı önceki maçta kazandın",
  "surprise": "İki eşya aynı görünüyor"
 },
 {
  "id": "case-023",
  "category": "Oyun dünyası",
  "title": "Zar şüphesi",
  "charge": "Hileli zar kullanmak",
  "evidence": [
   "Yüksek sayılar",
   "Aşınmış zar"
  ],
  "guilty": "Hileli zarı bilerek seçtin",
  "innocent": "Zar normal, şanslıydın",
  "surprise": "Başka aşınmış zarlar var"
 },
 {
  "id": "case-024",
  "category": "Oyun dünyası",
  "title": "AFK davası",
  "charge": "Takımı bilerek yalnız bırakmak",
  "evidence": [
   "Duran karakter",
   "Cevapsız sohbet"
  ],
  "guilty": "Oyundan sıkılıp ayrıldın",
  "innocent": "Bağlantın koptu",
  "surprise": "Başka oyuncularda gecikme olmuş"
 },
 {
  "id": "case-025",
  "category": "Oyun dünyası",
  "title": "Yanlış kale",
  "charge": "Kendi kalene bilerek gol atmak",
  "evidence": [
   "Kendi kalesine gol",
   "Son pas sana ait"
  ],
  "guilty": "Şaka için gol attın",
  "innocent": "Pas yönü kazara karıştı",
  "surprise": "Kontrol ayarları değişmiş"
 },
 {
  "id": "case-026",
  "category": "Oyun dünyası",
  "title": "Kule sırrı",
  "charge": "Takım kulesini rakibe söylemek",
  "evidence": [
   "Rakip kuleyi bulmuş",
   "Konum mesajı"
  ],
  "guilty": "Konumu rakibe söyledin",
  "innocent": "Konumu takımına söyledin",
  "surprise": "Kule kısa süre haritada görünmüş"
 },
 {
  "id": "case-027",
  "category": "Oyun dünyası",
  "title": "Kart takası",
  "charge": "Gizlice kart değiştirmek",
  "evidence": [
   "Karışan deste",
   "Yeni kart"
  ],
  "guilty": "Kartını değiştirdin",
  "innocent": "Kurala uygun kart çektin",
  "surprise": "Bir kart dağıtımda düşmüş"
 },
 {
  "id": "case-028",
  "category": "Oyun dünyası",
  "title": "Tuzak vakası",
  "charge": "Takım arkadaşının yoluna tuzak kurmak",
  "evidence": [
   "Geçitte tuzak",
   "Sanık bölgede"
  ],
  "guilty": "Tuzağı sen kurdun",
  "innocent": "Rakip kurdu, sen geçtin",
  "surprise": "İki takım aynı yolu kullanmış"
 },
 {
  "id": "case-029",
  "category": "Oyun dünyası",
  "title": "Renkli bayrak",
  "charge": "Takım bayrağını değiştirmek",
  "evidence": [
   "Farklı renk",
   "Yakında boya"
  ],
  "guilty": "Bayrağı sen boyadın",
  "innocent": "Etkinlik teması rengi değiştirdi",
  "surprise": "Etkinlik notunda renk değişimi var"
 },
 {
  "id": "case-030",
  "category": "Oyun dünyası",
  "title": "Boş depo",
  "charge": "Ortak oyun kaynağını gereksiz harcamak",
  "evidence": [
   "Boş depo",
   "İşlem kaydında sanık"
  ],
  "guilty": "Kaynağı boş yere harcadın",
  "innocent": "Takımın istediği yükseltmeyi yaptın",
  "surprise": "Yükseltme listesi güncel değil"
 },
 {
  "id": "case-031",
  "category": "Sosyal hayat",
  "title": "Görüldü vakası",
  "charge": "Grup planını bilerek cevapsız bırakmak",
  "evidence": [
   "Görüldü işareti",
   "Değişen plan"
  ],
  "guilty": "Okuyup cevap vermedin",
  "innocent": "Bildirim açıldı, mesajı okumadın",
  "surprise": "Hesap başka cihazda açık"
 },
 {
  "id": "case-032",
  "category": "Sosyal hayat",
  "title": "Sürpriz parti",
  "charge": "Doğum günü sürprizini açıklamak",
  "evidence": [
   "Sürpriz kelimesi",
   "Haberdar misafir"
  ],
  "guilty": "Partiyi ağzından kaçırdın",
  "innocent": "Mesaj başka sürpriz içindi",
  "surprise": "Takvim daveti herkese açık"
 },
 {
  "id": "case-033",
  "category": "Sosyal hayat",
  "title": "Kayıp hediye",
  "charge": "Ortak hediyeyi saklamak",
  "evidence": [
   "Boş masa",
   "Paket kağıdı"
  ],
  "guilty": "Hediyeyi sakladın",
  "innocent": "Teslimat için taşındı",
  "surprise": "Teslimat aracı gelmiş"
 },
 {
  "id": "case-034",
  "category": "Sosyal hayat",
  "title": "Playlist krizi",
  "charge": "Ortak şarkı listesini bozmak",
  "evidence": [
   "Değişen sıra",
   "Açık hesap"
  ],
  "guilty": "Listeyi değiştirdin",
  "innocent": "Karışık çalma açıldı",
  "surprise": "Karışık çalma simgesi etkin"
 },
 {
  "id": "case-035",
  "category": "Sosyal hayat",
  "title": "Fotoğraf kaosu",
  "charge": "Grup fotoğrafında bilerek göz kırpmak",
  "evidence": [
   "Kapalı göz",
   "Tekrar çekim"
  ],
  "guilty": "Pozu bozmak için kırptın",
  "innocent": "Flaş gözünü kamaştırdı",
  "surprise": "Flaş erken patlamış"
 },
 {
  "id": "case-036",
  "category": "Sosyal hayat",
  "title": "Koltuk rezervasyonu",
  "charge": "En rahat koltuğu ayırmak",
  "evidence": [
   "Koltukta çanta",
   "Yakında sanık"
  ],
  "guilty": "Çantayla koltuğu ayırdın",
  "innocent": "Çantayı kısa süre bıraktın",
  "surprise": "Çanta sahibi yer değiştirmiş"
 },
 {
  "id": "case-037",
  "category": "Sosyal hayat",
  "title": "Karaoke sırası",
  "charge": "Şarkını gizlice öne almak",
  "evidence": [
   "Değişen liste",
   "Öne gelen şarkı"
  ],
  "guilty": "Şarkını öne taşıdın",
  "innocent": "Önceki şarkılar iptal oldu",
  "surprise": "İki iptal kaydı var"
 },
 {
  "id": "case-038",
  "category": "Sosyal hayat",
  "title": "Grup adı",
  "charge": "Grup adını komik bir adla değiştirmek",
  "evidence": [
   "Yeni ad",
   "Çevrimiçi sanık"
  ],
  "guilty": "Adı sen değiştirdin",
  "innocent": "Başka yönetici değiştirdi",
  "surprise": "Birden fazla yönetici var"
 },
 {
  "id": "case-039",
  "category": "Sosyal hayat",
  "title": "Davetiye vakası",
  "charge": "Buluşma saatini yanlış bildirmek",
  "evidence": [
   "İki farklı saat",
   "Sohbet mesajı"
  ],
  "guilty": "Saati bilerek yanlış söyledin",
  "innocent": "Eski programı paylaştın",
  "surprise": "Güncelleme geç gönderilmiş"
 },
 {
  "id": "case-040",
  "category": "Sosyal hayat",
  "title": "Balon skandalı",
  "charge": "Parti balonlarını erken patlatmak",
  "evidence": [
   "Balon parçaları",
   "Süsleme yapan sanık"
  ],
  "guilty": "Balonları sen patlattın",
  "innocent": "Güneşte ısınıp patladılar",
  "surprise": "Balonlar pencere önündeymiş"
 },
 {
  "id": "case-041",
  "category": "Okul ve iş",
  "title": "Tahta resmi",
  "charge": "Tahtaya komik çizim yapmak",
  "evidence": [
   "Çizim",
   "Sanıkta kalem"
  ],
  "guilty": "Çizimi sen yaptın",
  "innocent": "Kalemi silmek için aldın",
  "surprise": "Sınıfa başkaları girmiş"
 },
 {
  "id": "case-042",
  "category": "Okul ve iş",
  "title": "Kayıp kalem",
  "charge": "Ortak kalemi almak",
  "evidence": [
   "Boş kutu",
   "Benzer kalem"
  ],
  "guilty": "Kalemi geri vermedin",
  "innocent": "Kalem zaten senindi",
  "surprise": "Aynı model kalemler var"
 },
 {
  "id": "case-043",
  "category": "Okul ve iş",
  "title": "Sunum sürprizi",
  "charge": "Sunuma komik görsel eklemek",
  "evidence": [
   "Komik slayt",
   "Ortak dosya"
  ],
  "guilty": "Resmi bilerek ekledin",
  "innocent": "Resim eski taslaktan kaldı",
  "surprise": "Otomatik eşitleme olmuş"
 },
 {
  "id": "case-044",
  "category": "Okul ve iş",
  "title": "Fotokopi dağı",
  "charge": "Gereksiz kopya basmak",
  "evidence": [
   "Çok kağıt",
   "Son iş kaydı"
  ],
  "guilty": "Fazla kopyayı sen bastın",
  "innocent": "Makine eski kuyruğu bastı",
  "surprise": "Makine yeniden başlatılmış"
 },
 {
  "id": "case-045",
  "category": "Okul ve iş",
  "title": "Kayıp silgi",
  "charge": "Tahta silgisini saklamak",
  "evidence": [
   "Boş silgi yeri",
   "Temiz tahta"
  ],
  "guilty": "Silgiyi çekmeceye sakladın",
  "innocent": "Görevli silgiyi taşıdı",
  "surprise": "Çekmeceler düzenlenmiş"
 },
 {
  "id": "case-046",
  "category": "Okul ve iş",
  "title": "Toplantı koltuğu",
  "charge": "Koltuğu gizlice alçaltmak",
  "evidence": [
   "Alçak koltuk",
   "Koltukta sanık"
  ],
  "guilty": "Koltuğu şaka için alçalttın",
  "innocent": "Mekanizma kendi kendine indi",
  "surprise": "Mekanizma arızalıymış"
 },
 {
  "id": "case-047",
  "category": "Okul ve iş",
  "title": "Ödev karışıklığı",
  "charge": "Ortak dosyanın adını değiştirmek",
  "evidence": [
   "Farklı dosya adı",
   "Açık dosya"
  ],
  "guilty": "Adı şaka için değiştirdin",
  "innocent": "Otomatik kopya oluştu",
  "surprise": "İki benzer dosya var"
 },
 {
  "id": "case-048",
  "category": "Okul ve iş",
  "title": "Ataş dosyası",
  "charge": "Ortak ataşları saklamak",
  "evidence": [
   "Boş kutu",
   "Çekmecede kutu"
  ],
  "guilty": "Ataşları kendine ayırdın",
  "innocent": "Diğer kutu yedekti",
  "surprise": "Malzeme dolabı düzenlenmiş"
 },
 {
  "id": "case-049",
  "category": "Okul ve iş",
  "title": "Saat oyunu",
  "charge": "Duvar saatini ileri almak",
  "evidence": [
   "Yanlış saat",
   "Yakında sandalye"
  ],
  "guilty": "Saati sen ileri aldın",
  "innocent": "Saat pili zayıf, sandalyeyi başka işte kullandın",
  "surprise": "Pil değişim notu var"
 },
 {
  "id": "case-050",
  "category": "Okul ve iş",
  "title": "Mola kurabiyesi",
  "charge": "Toplantıda fazla kurabiye almak",
  "evidence": [
   "Boş tabak",
   "Peçete"
  ],
  "guilty": "İkinci porsiyonu aldın",
  "innocent": "Peçeteyi çay için kullandın",
  "surprise": "Toplantıya fazla kişi gelmiş"
 },
 {
  "id": "case-051",
  "category": "Fantastik",
  "title": "Ejderha ehliyeti",
  "charge": "Ejderhayı izinsiz sürmek",
  "evidence": [
   "Ahırda eyer",
   "Gökte ejderha"
  ],
  "guilty": "Ejderhaya izinsiz bindin",
  "innocent": "Ejderha kendi başına uçtu",
  "surprise": "Ahır kapısı rüzgarda açılıyor"
 },
 {
  "id": "case-052",
  "category": "Fantastik",
  "title": "Görünmezlik iksiri",
  "charge": "İksiri izinsiz içmek",
  "evidence": [
   "Boş şişe",
   "Görünmez adımlar"
  ],
  "guilty": "İksiri içtin",
  "innocent": "İksir döküldü, ses hayaletten geldi",
  "surprise": "Koridorda hayalet nöbeti var"
 },
 {
  "id": "case-053",
  "category": "Fantastik",
  "title": "Kralın tacı",
  "charge": "Tacı saklamak",
  "evidence": [
   "Boş taç yastığı",
   "Parlak kumaş"
  ],
  "guilty": "Tacı sakladın",
  "innocent": "Taç cilaya gönderildi",
  "surprise": "Bakım listesinde taç var"
 },
 {
  "id": "case-054",
  "category": "Fantastik",
  "title": "Büyülü süpürge",
  "charge": "Süpürgeyle yarış yapmak",
  "evidence": [
   "Çamurlu süpürge",
   "Bahçede izler"
  ],
  "guilty": "Süpürgeyle yarıştın",
  "innocent": "Süpürge kendi kendine temizledi",
  "surprise": "Otomatik temizlik büyüsü var"
 },
 {
  "id": "case-055",
  "category": "Fantastik",
  "title": "Konuşan ayna",
  "charge": "Aynaya dedikodu öğretmek",
  "evidence": [
   "Konuşan ayna",
   "Yakında sanık"
  ],
  "guilty": "Aynaya dedikodu öğrettin",
  "innocent": "Ayna diğer aynadan duydu",
  "surprise": "Aynalar arası iletişim etkin"
 },
 {
  "id": "case-056",
  "category": "Fantastik",
  "title": "Taçlı kurbağa",
  "charge": "Prensi kurbağaya çevirmek",
  "evidence": [
   "Açık büyü kitabı",
   "Taçlı kurbağa"
  ],
  "guilty": "Yanlış büyüyü okudun",
  "innocent": "Kurbağa saray maskotu",
  "surprise": "Maskotun tacı kaybolmuş"
 },
 {
  "id": "case-057",
  "category": "Fantastik",
  "title": "Uçan halı",
  "charge": "Halıyı çatıya park etmek",
  "evidence": [
   "Çatıda halı",
   "Uçuş haritası"
  ],
  "guilty": "Halıyı çatıya bıraktın",
  "innocent": "Halı rüzgarla sürüklendi",
  "surprise": "Güçlü rüzgar varmış"
 },
 {
  "id": "case-058",
  "category": "Fantastik",
  "title": "Peri tozu",
  "charge": "Fincana peri tozu dökmek",
  "evidence": [
   "Parıltı",
   "Uçan fincan"
  ],
  "guilty": "Tozu fincana serptin",
  "innocent": "Parıltı dekor, fincan büyülü",
  "surprise": "Fincan etiketi büyülü diyor"
 },
 {
  "id": "case-059",
  "category": "Fantastik",
  "title": "Kehanet tomarı",
  "charge": "Tomarı erkenden açmak",
  "evidence": [
   "Kırık mühür",
   "Masada tomar"
  ],
  "guilty": "Meraktan açtın",
  "innocent": "Mühür kendiliğinden kırıldı",
  "surprise": "Mühür bakım notu var"
 },
 {
  "id": "case-060",
  "category": "Fantastik",
  "title": "Portal vakası",
  "charge": "Saray portalının yönünü değiştirmek",
  "evidence": [
   "Yanlış bahçe",
   "Yeni harita işareti"
  ],
  "guilty": "Yönü şaka için değiştirdin",
  "innocent": "Ay döngüsü portalı kaydırdı",
  "surprise": "Ay döngüsü çizelgesi değişmiş"
 },
 {
  "id": "case-061",
  "category": "Uzay",
  "title": "Ay arsası",
  "charge": "Ay'da izinsiz arsa satmak",
  "evidence": [
   "Ay resmi olan ilan",
   "Panoda ilan"
  ],
  "guilty": "İlanı hazırlayıp sattın",
  "innocent": "İlan arkadaş şakası, satmadın",
  "surprise": "İlan yanında oyuncak para var"
 },
 {
  "id": "case-062",
  "category": "Uzay",
  "title": "Robot dansı",
  "charge": "Robota dans yüklemek",
  "evidence": [
   "Dans eden robot",
   "Açık panel"
  ],
  "guilty": "Dansı sen yükledin",
  "innocent": "Robot gösteri moduna geçti",
  "surprise": "Kılavuzda gösteri modu var"
 },
 {
  "id": "case-063",
  "category": "Uzay",
  "title": "Mars kargosu",
  "charge": "Koliyi yanlış gezegene göndermek",
  "evidence": [
   "Yanlış etiket",
   "Depoda paket"
  ],
  "guilty": "Etiketi sen değiştirdin",
  "innocent": "Yazıcı yanlış etiket bastı",
  "surprise": "Yazıcı hata kaydı var"
 },
 {
  "id": "case-064",
  "category": "Uzay",
  "title": "Uzay çayı",
  "charge": "Yerçekimsiz ortamda çayı dökmek",
  "evidence": [
   "Uçuşan damlalar",
   "Açık bardak"
  ],
  "guilty": "Bardağı şaka için açtın",
  "innocent": "Kapak titreşimle gevşedi",
  "surprise": "Titreşim uyarısı verilmiş"
 },
 {
  "id": "case-065",
  "category": "Uzay",
  "title": "Gemi alarmı",
  "charge": "Alarm melodisini değiştirmek",
  "evidence": [
   "Farklı melodi",
   "Açık menü"
  ],
  "guilty": "Melodiyi sen değiştirdin",
  "innocent": "Güncelleme değiştirdi",
  "surprise": "Güncelleme notunda melodi var"
 },
 {
  "id": "case-066",
  "category": "Uzay",
  "title": "Meteor maketi",
  "charge": "Müzedeki meteor maketini saklamak",
  "evidence": [
   "Boş vitrin",
   "Yerde etiket"
  ],
  "guilty": "Maketi koleksiyon için sakladın",
  "innocent": "Sergi için taşındı",
  "surprise": "Taşıma kaydı var"
 },
 {
  "id": "case-067",
  "category": "Uzay",
  "title": "Işınlanan çanta",
  "charge": "Arkadaşının çantasını ışınlamak",
  "evidence": [
   "Kayıp çanta",
   "Çalışan cihaz"
  ],
  "guilty": "Çantayı ışınladın",
  "innocent": "Cihaz boş test yaptı",
  "surprise": "Dolapta benzer çanta var"
 },
 {
  "id": "case-068",
  "category": "Uzay",
  "title": "Uzaylı mektubu",
  "charge": "Sahte uzaylı mektubu yazmak",
  "evidence": [
   "Tuhaf semboller",
   "Kalem"
  ],
  "guilty": "Mektubu sen yazdın",
  "innocent": "Semboller bulmacadan geldi, yazmadın",
  "surprise": "Bulmaca kitabında aynı semboller var"
 },
 {
  "id": "case-069",
  "category": "Uzay",
  "title": "Roket botu",
  "charge": "Roket botlarını koridorda çalıştırmak",
  "evidence": [
   "Koridorda iz",
   "Sıcak bot"
  ],
  "guilty": "Botları koridorda denedin",
  "innocent": "Botlar şarjdaydı, iz temizlikten",
  "surprise": "Temizlik makinesi çalışmış"
 },
 {
  "id": "case-070",
  "category": "Uzay",
  "title": "Yıldız haritası",
  "charge": "Haritayı ters çevirmek",
  "evidence": [
   "Ters harita",
   "Pusula"
  ],
  "guilty": "Haritayı bilerek çevirdin",
  "innocent": "Önceki gözlemciden ters kaldı",
  "surprise": "Defterde ters yön notu var"
 },
 {
  "id": "case-071",
  "category": "Hayvanlar ve doğa",
  "title": "Ördek kimliği",
  "charge": "Ördeğe sahte kimlik hazırlamak",
  "evidence": [
   "Ördekli kart",
   "Parkta kart"
  ],
  "guilty": "Kartı sen hazırladın",
  "innocent": "Kart oyuncak paketinden çıktı",
  "surprise": "Parkta oyuncak standı var"
 },
 {
  "id": "case-072",
  "category": "Hayvanlar ve doğa",
  "title": "Kedi tahtı",
  "charge": "Kedinin minderini taşımak",
  "evidence": [
   "Başka odada minder",
   "Yerde tüy"
  ],
  "guilty": "Minderi sen taşıdın",
  "innocent": "Kedi minderi sürükledi",
  "surprise": "Sürüklenme izi var"
 },
 {
  "id": "case-073",
  "category": "Hayvanlar ve doğa",
  "title": "Köpek düdüğü",
  "charge": "Düdüğü gereksiz çalmak",
  "evidence": [
   "Yerde düdük",
   "Toplanan köpekler"
  ],
  "guilty": "Düdüğü sen çaldın",
  "innocent": "Köpekler mama saatinde toplandı",
  "surprise": "Mama arabası gelmiş"
 },
 {
  "id": "case-074",
  "category": "Hayvanlar ve doğa",
  "title": "Kuş yemi",
  "charge": "Yemi yanlış yere dökmek",
  "evidence": [
   "Yerde yem",
   "Açık torba"
  ],
  "guilty": "Yemi sen döktün",
  "innocent": "Rüzgar torbayı devirdi",
  "surprise": "Kuvvetli rüzgar varmış"
 },
 {
  "id": "case-075",
  "category": "Hayvanlar ve doğa",
  "title": "Sincap hazinesi",
  "charge": "Sincabın fındıklarını saklamak",
  "evidence": [
   "Boş kabuklar",
   "Küçük kutu"
  ],
  "guilty": "Fındıkları kutuya sakladın",
  "innocent": "Sincap başka yere taşıdı",
  "surprise": "Ağacın diğer yanında fındık var"
 },
 {
  "id": "case-076",
  "category": "Hayvanlar ve doğa",
  "title": "Penguen atkısı",
  "charge": "Penguen maketinden atkı almak",
  "evidence": [
   "Atkısız maket",
   "Askıda atkı"
  ],
  "guilty": "Atkıyı sen çıkardın",
  "innocent": "Atkı bakım için çıkarıldı",
  "surprise": "Bakım kaydı var"
 },
 {
  "id": "case-077",
  "category": "Hayvanlar ve doğa",
  "title": "Bahçe tabelası",
  "charge": "Çiçek etiketlerini değiştirmek",
  "evidence": [
   "Yanlış levhalar",
   "Bahçede sanık"
  ],
  "guilty": "Levhaları sen değiştirdin",
  "innocent": "Bahçıvan yeni fideleri yerleştirdi",
  "surprise": "Fide etiketleri karışmış"
 },
 {
  "id": "case-078",
  "category": "Hayvanlar ve doğa",
  "title": "Akvaryum oyuncağı",
  "charge": "Akvaryuma oyuncak bırakmak",
  "evidence": [
   "Suda oyuncak",
   "Açık kutu"
  ],
  "guilty": "Oyuncağı sen bıraktın",
  "innocent": "Dekor görevlisi yerleştirdi",
  "surprise": "Dekor listesinde oyuncak var"
 },
 {
  "id": "case-079",
  "category": "Hayvanlar ve doğa",
  "title": "Kaplumbağa yarışı",
  "charge": "Oyuncak yarışının çizgisini kaydırmak",
  "evidence": [
   "Kaymış çizgi",
   "Cetvel"
  ],
  "guilty": "Çizgiyi sen kaydırdın",
  "innocent": "Örtü kaydı, çizgi taşındı",
  "surprise": "Örtünün köşesi gevşek"
 },
 {
  "id": "case-080",
  "category": "Hayvanlar ve doğa",
  "title": "Kelebek panosu",
  "charge": "Kelebek resimlerini karıştırmak",
  "evidence": [
   "Karışan pano",
   "Yakında sanık"
  ],
  "guilty": "Resimleri sen karıştırdın",
  "innocent": "Parçalar rüzgarla düştü",
  "surprise": "Yapıştırıcı zayıf"
 },
 {
  "id": "case-081",
  "category": "Şehir ve ulaşım",
  "title": "Ters durak",
  "charge": "Oyuncak durak tabelasını çevirmek",
  "evidence": [
   "Ters tabela",
   "Yakında sanık"
  ],
  "guilty": "Tabelayı sen çevirdin",
  "innocent": "Rüzgar çevirdi",
  "surprise": "Vida gevşek"
 },
 {
  "id": "case-082",
  "category": "Şehir ve ulaşım",
  "title": "Kayıp bilet",
  "charge": "Gezi biletini saklamak",
  "evidence": [
   "Boş zarf",
   "Benzer zarf"
  ],
  "guilty": "Bileti sen sakladın",
  "innocent": "Bilet elektronik gönderildi",
  "surprise": "E-posta bildirimi var"
 },
 {
  "id": "case-083",
  "category": "Şehir ve ulaşım",
  "title": "Bisiklet zili",
  "charge": "Zili komik sesle değiştirmek",
  "evidence": [
   "Farklı zil sesi",
   "Alet kutusu"
  ],
  "guilty": "Zili sen değiştirdin",
  "innocent": "Bakımda yeni zil takıldı",
  "surprise": "Bakım fişinde zil var"
 },
 {
  "id": "case-084",
  "category": "Şehir ve ulaşım",
  "title": "Müze oku",
  "charge": "Yön okunu ters çevirmek",
  "evidence": [
   "Yanlış yön",
   "Panoda sanık"
  ],
  "guilty": "Oku sen çevirdin",
  "innocent": "Sergi düzeni değişti",
  "surprise": "Yeni sergi planı var"
 },
 {
  "id": "case-085",
  "category": "Şehir ve ulaşım",
  "title": "Piknik masası",
  "charge": "Masayı gereksiz ayırmak",
  "evidence": [
   "Masada örtü",
   "Boş yer"
  ],
  "guilty": "Masayı kendine ayırdın",
  "innocent": "Örtüyü kurutmak için koydun",
  "surprise": "Örtü ıslakmış"
 },
 {
  "id": "case-086",
  "category": "Şehir ve ulaşım",
  "title": "Tren maketi",
  "charge": "Vagonları karıştırmak",
  "evidence": [
   "Farklı sıra",
   "Ray yanında kutu"
  ],
  "guilty": "Vagonları sen karıştırdın",
  "innocent": "Taşınırken sıra değişti",
  "surprise": "Taşıma listesi eksik"
 },
 {
  "id": "case-087",
  "category": "Şehir ve ulaşım",
  "title": "Kayıp şemsiye",
  "charge": "Ortak şemsiyeyi saklamak",
  "evidence": [
   "Boş şemsiyelik",
   "Kapıda şemsiye"
  ],
  "guilty": "Şemsiyeyi odana aldın",
  "innocent": "Başka biri ödünç aldı",
  "surprise": "Birkaç aynı renk şemsiye var"
 },
 {
  "id": "case-088",
  "category": "Şehir ve ulaşım",
  "title": "Harita hatası",
  "charge": "Gezi hedefini yanlış işaretlemek",
  "evidence": [
   "İki işaret",
   "Kalem"
  ],
  "guilty": "Hedefi sen değiştirdin",
  "innocent": "Eski rota da işaretli",
  "surprise": "Harita daha önce kullanılmış"
 },
 {
  "id": "case-089",
  "category": "Şehir ve ulaşım",
  "title": "Park minderi",
  "charge": "Bankın minderini taşımak",
  "evidence": [
   "Boş bank",
   "Diğer bankta minder"
  ],
  "guilty": "Minderi sen taşıdın",
  "innocent": "Görevli güneşten korudu",
  "surprise": "Bakım programı var"
 },
 {
  "id": "case-090",
  "category": "Şehir ve ulaşım",
  "title": "Taksi maketi",
  "charge": "Oyuncak taksinin plakasını değiştirmek",
  "evidence": [
   "Farklı plaka",
   "Açık sticker"
  ],
  "guilty": "Plakayı sen değiştirdin",
  "innocent": "Eski plaka düşüp yedek takıldı",
  "surprise": "Yedek kutusu açılmış"
 },
 {
  "id": "case-091",
  "category": "Absürt ve sanat",
  "title": "Rüya günlüğü",
  "charge": "Ortak rüya günlüğüne uydurma bölüm eklemek",
  "evidence": [
   "Yeni bölüm",
   "Kalem"
  ],
  "guilty": "Bölümü sen uydurdun",
  "innocent": "Eski nottan aktarıldı",
  "surprise": "Eski defterde benzer bölüm var"
 },
 {
  "id": "case-092",
  "category": "Absürt ve sanat",
  "title": "Sessiz konser",
  "charge": "Oyuncak mikrofonu kapatmak",
  "evidence": [
   "Sessiz mikrofon",
   "Kapalı düğme"
  ],
  "guilty": "Mikrofonu şaka için kapattın",
  "innocent": "Pili bitti, düğme zaten kapalıydı",
  "surprise": "Yedek piller kullanılmamış"
 },
 {
  "id": "case-093",
  "category": "Absürt ve sanat",
  "title": "Kayıp fırça",
  "charge": "Ortak resim fırçasını saklamak",
  "evidence": [
   "Boş kap",
   "Boyalı bez"
  ],
  "guilty": "Fırçayı sen sakladın",
  "innocent": "Fırça yıkamaya götürüldü",
  "surprise": "Yıkama alanında benzer fırça var"
 },
 {
  "id": "case-094",
  "category": "Absürt ve sanat",
  "title": "Heykel bıyığı",
  "charge": "Karton heykele bıyık çizmek",
  "evidence": [
   "Bıyıklı heykel",
   "Keçeli kalem"
  ],
  "guilty": "Bıyığı sen çizdin",
  "innocent": "Önceki tasarımdan kaldı",
  "surprise": "Dekor taslağında bıyık var"
 },
 {
  "id": "case-095",
  "category": "Absürt ve sanat",
  "title": "Ters tablo",
  "charge": "Tabloyu baş aşağı asmak",
  "evidence": [
   "Ters tablo",
   "Yeni askı"
  ],
  "guilty": "Tabloyu bilerek ters astın",
  "innocent": "Yön etiketi yanlışmış",
  "surprise": "Arka etikette ters ok var"
 },
 {
  "id": "case-096",
  "category": "Absürt ve sanat",
  "title": "Dans ışıkları",
  "charge": "Pist ışıklarını yanlış renge almak",
  "evidence": [
   "Farklı renk",
   "Kontrol düğmesi"
  ],
  "guilty": "Rengi sen değiştirdin",
  "innocent": "Otomatik program çalıştı",
  "surprise": "Renk geçişi etkin"
 },
 {
  "id": "case-097",
  "category": "Absürt ve sanat",
  "title": "Karton kale",
  "charge": "Karton kalenin bayrağını saklamak",
  "evidence": [
   "Boş bayrak yeri",
   "Karton parçaları"
  ],
  "guilty": "Bayrağı sen sakladın",
  "innocent": "Bayrak onarıma gönderildi",
  "surprise": "Onarım masasında bayrak var"
 },
 {
  "id": "case-098",
  "category": "Absürt ve sanat",
  "title": "Şiir dosyası",
  "charge": "Ortak şiirin son dizesini değiştirmek",
  "evidence": [
   "Farklı dize",
   "Açık taslak"
  ],
  "guilty": "Dizeyi sen değiştirdin",
  "innocent": "Eski taslak açıldı",
  "surprise": "İki dosya sürümü var"
 },
 {
  "id": "case-099",
  "category": "Absürt ve sanat",
  "title": "Erken perde",
  "charge": "Sahne perdesini erken kapatmak",
  "evidence": [
   "Kapalı perde",
   "Kumanda"
  ],
  "guilty": "Perdeyi sen kapattın",
  "innocent": "Otomatik program çalıştı",
  "surprise": "Prova saati yanlış ayarlı"
 },
 {
  "id": "case-100",
  "category": "Absürt ve sanat",
  "title": "Pandomim krizi",
  "charge": "Pandomimde bilerek ses çıkarmak",
  "evidence": [
   "Duyulan ses",
   "Ağzı açık sanık"
  ],
  "guilty": "Şaka için ses çıkardın",
  "innocent": "Ses seyirciden geldi",
  "surprise": "Seyirciler gülmüş"
 }
].map(c=>Object.freeze({...c,evidence:Object.freeze(c.evidence)})));
const RECENT_LIMIT=64;
function shuffle(items,rng){const a=[...items];for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function mix(items,rng){const groups=new Map();for(const c of items){if(!groups.has(c.category))groups.set(c.category,[]);groups.get(c.category).push(c);}const buckets=[...groups.values()].map(a=>shuffle(a,rng)),out=[];while(buckets.some(a=>a.length))for(const b of shuffle(buckets.filter(a=>a.length),rng))out.push(b.pop());return out;}
function instantiate(c,guilty){return {id:c.id,category:c.category,title:c.title,charge:c.charge,evidence:[...c.evidence],guilty,secret:guilty?c.guilty:c.innocent,surprise:c.surprise};}
function makeDeck(count,recent=[],rng=randomInt){if(!Number.isInteger(count)||count<1||count>pool.length)throw Error('Invalid case count');const used=new Set(recent);return [...mix(pool.filter(c=>!used.has(c.id)),rng),...mix(pool.filter(c=>used.has(c.id)),rng)].slice(0,count).map(c=>instantiate(c,rng(2)===1));}
module.exports={pool,RECENT_LIMIT,makeDeck,instantiate};
