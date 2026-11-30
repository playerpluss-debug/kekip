'use strict';
const base=require('./late-answer-questions.json');
const {randomInt}=require('node:crypto');
const facts={
 "Ev ve mutfak": [
  [
   "Su içmek için hangi kap kullanılır?",
   "bardak"
  ],
  [
   "Yemek yerken masanın yanında neye otururuz?",
   "sandalye"
  ],
  [
   "Pencerenin önünü kapatan kumaşa ne denir?",
   "perde"
  ],
  [
   "Yere serilen büyük dokumaya ne denir?",
   "halı"
  ],
  [
   "Gece uyumak için neye yatarız?",
   "yatak"
  ],
  [
   "Ellerimizi yıkarken ne kullanırız?",
   "sabun"
  ],
  [
   "Ekmek dilimlemek için ne kullanırız?",
   "bıçak"
  ],
  [
   "Yemekleri üzerine koyduğumuz düz kap nedir?",
   "tabak"
  ],
  [
   "Çay demlerken hangi kabı kullanırız?",
   "çaydanlık",
   "demlik"
  ],
  [
   "Yemek kızartmak için kullanılan saplı kap nedir?",
   "tava"
  ],
  [
   "Kirli çamaşırları yıkayan makine nedir?",
   "çamaşır makinesi"
  ],
  [
   "Kırışık kıyafetleri düzeltmek için ne kullanırız?",
   "ütü"
  ],
  [
   "Evin zeminindeki tozu emen cihaz nedir?",
   "elektrik süpürgesi",
   "süpürge"
  ],
  [
   "Duvara çivi çakmak için ne kullanırız?",
   "çekiç"
  ],
  [
   "Vida sıkmak için hangi alet kullanılır?",
   "tornavida"
  ],
  [
   "Kapıyı çalmadan ses çıkarmak için neye basarız?",
   "zil",
   "kapı zili"
  ],
  [
   "Sıcak suyla duş aldığımız odanın adı nedir?",
   "banyo"
  ],
  [
   "Çamaşırları asarken tutturmak için ne kullanırız?",
   "mandal"
  ],
  [
   "Odanın tavanından sarkan ışık kaynağına ne denir?",
   "avize"
  ],
  [
   "Bulaşıkları elde yıkarken kullanılan yumuşak gereç nedir?",
   "sünger",
   "bulaşık süngeri"
  ],
  [
   "Yemekleri fırına koyduğumuz düz metal kap nedir?",
   "tepsi"
  ],
  [
   "Sıcak tencereyi tutmak için giyilen eşya nedir?",
   "fırın eldiveni",
   "eldiven"
  ],
  [
   "Buz yapmak için suyu nereye koyarız?",
   "buzluk",
   "dondurucu"
  ],
  [
   "Sıvıyı şişeye dökerken kullanılan konik gereç nedir?",
   "huni"
  ],
  [
   "Çorbayı tabaklara dağıtmak için kullanılan büyük kaşık nedir?",
   "kepçe"
  ],
  [
   "Sebzelerin kabuğunu ince soymaya yarayan alet nedir?",
   "soyacak",
   "sebze soyacağı"
  ],
  [
   "Mutfakta ekmeği kızartan cihaz nedir?",
   "ekmek kızartma makinesi"
  ]
 ],
 "Yiyecek ve içecek": [
  [
   "Çaya tatlılık vermek için ne atılır?",
   "şeker"
  ],
  [
   "Yemeğe tuzlu tat vermek için ne ekleriz?",
   "tuz"
  ],
  [
   "Ayranın ana malzemesi nedir?",
   "yoğurt"
  ],
  [
   "Limonata hangi meyveden yapılır?",
   "limon"
  ],
  [
   "Elma suyunun ana meyvesi nedir?",
   "elma"
  ],
  [
   "Portakal suyunun ana meyvesi nedir?",
   "portakal"
  ],
  [
   "Kahvaltıda ekmeğe sürülen meyveli tatlı nedir?",
   "reçel"
  ],
  [
   "Kakao ile yapılan tatlı kalıp yiyecek nedir?",
   "çikolata"
  ],
  [
   "Kuru üzüm hangi meyvenin kurutulmasıyla elde edilir?",
   "üzüm"
  ],
  [
   "Ekmek yapmak için kullanılan beyaz toz nedir?",
   "un"
  ],
  [
   "Mantının üzerine sıkça hangi süt ürünü dökülür?",
   "yoğurt"
  ],
  [
   "Karpuzun içinde bulunan küçük siyah taneler nedir?",
   "çekirdek",
   "çekirdekler"
  ],
  [
   "Çayı karıştırmak için kullanılan küçük kaşığa ne denir?",
   "çay kaşığı"
  ],
  [
   "Suyu dondurursak ne olur?",
   "buz"
  ],
  [
   "Pirinçle yapılan yaygın yemeğin adı nedir?",
   "pilav"
  ],
  [
   "Sarımsağın başındaki küçük parçalara ne denir?",
   "diş",
   "sarımsak dişi"
  ],
  [
   "Tostun içinde eriyen süt ürünü nedir?",
   "peynir",
   "kaşar"
  ],
  [
   "Simitin üstündeki küçük taneler genellikle nedir?",
   "susam"
  ],
  [
   "Kırmızı ve yeşil türleri olan acı sebze nedir?",
   "biber"
  ],
  [
   "Dilimlenirken göz yaşartabilen sebze nedir?",
   "soğan"
  ],
  [
   "Patlıcan genellikle hangi renktir?",
   "mor"
  ],
  [
   "Havucun rengi genellikle nedir?",
   "turuncu"
  ],
  [
   "Ekmek arasına köfte konan yuvarlak fast food nedir?",
   "hamburger",
   "burger"
  ],
  [
   "Pizza dilimleri genellikle hangi şekle benzer?",
   "üçgen"
  ]
 ],
 "Hayvanlar ve doğa": [
  [
   "Hangi hayvan anırır?",
   "eşek"
  ],
  [
   "Hangi hayvan ulumasıyla tanınır?",
   "kurt"
  ],
  [
   "Denizde yaşayan sekiz kollu hayvan nedir?",
   "ahtapot"
  ],
  [
   "Denizde yüzgeçleriyle yüzen pullu canlı nedir?",
   "balık"
  ],
  [
   "Hangi hayvanın hörgücü vardır?",
   "deve"
  ],
  [
   "Ağaçta yaşayan ve muzla anılan hayvan hangisidir?",
   "maymun"
  ],
  [
   "Süt veren ve meleyen çiftlik hayvanı hangisidir?",
   "keçi",
   "koyun"
  ],
  [
   "Kırmızı siyah benekli küçük böcek nedir?",
   "uğur böceği"
  ],
  [
   "Toprağın altında tüneller açan uzun yumuşak canlı nedir?",
   "solucan"
  ],
  [
   "Kabuğu sırtında olan ve iz bırakarak yürüyen küçük canlı nedir?",
   "salyangoz"
  ],
  [
   "Gece uçan, baş aşağı uyuyan memeli nedir?",
   "yarasa"
  ],
  [
   "Kutup bölgelerinde yaşayan uçamayan siyah beyaz kuş nedir?",
   "penguen"
  ],
  [
   "Uzun kuyruğuyla ağaçta yaşayan ve fındıkla anılan küçük hayvan nedir?",
   "sincap"
  ],
  [
   "Yengecin önündeki tutucu uzuvlara ne denir?",
   "kıskaç",
   "kıskaçlar"
  ],
  [
   "Kuşlar yumurtalarını genellikle nereye bırakır?",
   "yuva"
  ],
  [
   "Balıkların yaşadığı cam kaba ne denir?",
   "akvaryum"
  ],
  [
   "Ağaçların ilkbaharda çıkan yeşil parçalarına ne denir?",
   "yaprak",
   "yapraklar"
  ],
  [
   "Çiçekleri sulamak için ne kullanırız?",
   "su"
  ],
  [
   "Kumsalda ayağımızın altındaki küçük taneler nedir?",
   "kum"
  ],
  [
   "Ağacın toprağın altında kalan kısmı nedir?",
   "kök"
  ],
  [
   "Ağacın kalın dik kısmına ne denir?",
   "gövde"
  ],
  [
   "Yağmurda gökten düşen buz tanelerine ne denir?",
   "dolu"
  ],
  [
   "Kışın gökten beyaz beyaz ne yağar?",
   "kar"
  ],
  [
   "Gökyüzünde yağmur taşıyan beyaz veya gri kütle nedir?",
   "bulut"
  ],
  [
   "Denizin kıyıya doğru gelen hareketine ne denir?",
   "dalga"
  ],
  [
   "Suyun kaynayınca çıkardığı gaz nedir?",
   "buhar",
   "su buharı"
  ]
 ],
 "Kıyafet ve günlük yaşam": [
  [
   "Pantolonu belde tutmak için takılan eşya nedir?",
   "kemer"
  ],
  [
   "Soğukta boynumuza doladığımız giysi nedir?",
   "atkı",
   "şal"
  ],
  [
   "Güneşli havada gözümüzü koruyan aksesuar nedir?",
   "güneş gözlüğü"
  ],
  [
   "Yağmurdan korunmak için giyilen su geçirmez giysi nedir?",
   "yağmurluk"
  ],
  [
   "Evde ayağımıza giydiğimiz rahat eşya nedir?",
   "terlik"
  ],
  [
   "Yüzmek için giyilen giysi nedir?",
   "mayo",
   "bikini",
   "deniz şortu"
  ],
  [
   "Kışın başı sıcak tutan yünlü giysi nedir?",
   "bere"
  ],
  [
   "Saatimizi genellikle nereye takarız?",
   "bilek",
   "kol"
  ],
  [
   "Kulağa takılan takının adı nedir?",
   "küpe"
  ],
  [
   "Boyna takılan zincirli takıya ne denir?",
   "kolye"
  ],
  [
   "Para ve kartlarımızı koyduğumuz küçük eşya nedir?",
   "cüzdan"
  ],
  [
   "Seyahatte kıyafetleri koyduğumuz tekerlekli eşya nedir?",
   "valiz",
   "bavul"
  ],
  [
   "Okula kitap taşımak için ne takarız?",
   "çanta",
   "sırt çantası"
  ],
  [
   "Kıyafeti dolaba asmak için hangi eşya kullanılır?",
   "askı"
  ],
  [
   "Gömleğin önünü kapatan küçük yuvarlak parçalar nedir?",
   "düğme",
   "düğmeler"
  ],
  [
   "Montun iki tarafını birleştiren dişli parçaya ne denir?",
   "fermuar"
  ],
  [
   "Gece yatarken giydiğimiz rahat kıyafet nedir?",
   "pijama"
  ],
  [
   "Ayakkabının yere basan alt bölümüne ne denir?",
   "taban"
  ],
  [
   "Saçı toplamak için kullanılan lastikli aksesuar nedir?",
   "toka",
   "saç tokası",
   "saç lastiği"
  ],
  [
   "Parmakları açık ayakkabıya genellikle ne denir?",
   "sandalet",
   "terlik"
  ],
  [
   "Kıyafet üzerindeki kiri yıkamak için kullanılan madde nedir?",
   "deterjan"
  ],
  [
   "Tırnak kısaltmak için ne kullanırız?",
   "tırnak makası",
   "makas"
  ]
 ],
 "Ulaşım ve şehir": [
  [
   "Araba sürerken yön vermek için neyi çeviririz?",
   "direksiyon"
  ],
  [
   "Arabanın hızını azaltmak için hangi pedala basarız?",
   "fren"
  ],
  [
   "Arabanın geceleri yolu aydınlatan ışıklarına ne denir?",
   "far",
   "farlar"
  ],
  [
   "Arabanın yola temas eden yuvarlak parçaları nedir?",
   "tekerlek",
   "lastik",
   "tekerlekler",
   "lastikler"
  ],
  [
   "Otobüs beklediğimiz yere ne denir?",
   "durak",
   "otobüs durağı"
  ],
  [
   "Uçağın kalkıp indiği yere ne denir?",
   "havalimanı",
   "havaalanı"
  ],
  [
   "Trene bindiğimiz istasyonun adı nedir?",
   "tren istasyonu",
   "gar",
   "istasyon"
  ],
  [
   "Denizde yolcu taşıyan büyük araç nedir?",
   "gemi",
   "vapur"
  ],
  [
   "Aracın arkasında eşya taşıdığımız bölme nedir?",
   "bagaj"
  ],
  [
   "Arabada güvenlik için bağladığımız şey nedir?",
   "emniyet kemeri",
   "kemer"
  ],
  [
   "Katlar arasında düğmeyle inip çıktığımız kabin nedir?",
   "asansör"
  ],
  [
   "Hastaları taşıyan acil yardım aracının adı nedir?",
   "ambulans"
  ],
  [
   "Yangın yerine giden araç nedir?",
   "itfaiye aracı",
   "itfaiye"
  ],
  [
   "Trafik ışığında durmayı söyleyen renk nedir?",
   "kırmızı"
  ],
  [
   "Yolun karşısına geçmeye yarayan üstteki yapı nedir?",
   "üst geçit",
   "köprü"
  ],
  [
   "Yakıt almak için hangi tesise gideriz?",
   "benzinlik",
   "akaryakıt istasyonu"
  ],
  [
   "Bisikletin ayakla çevrilen parçası nedir?",
   "pedal"
  ],
  [
   "Araba sürmek için alınan belge nedir?",
   "ehliyet"
  ],
  [
   "Taksiye bindiğimizde ücreti gösteren cihaza ne denir?",
   "taksimetre"
  ]
 ],
 "Okul ve eğlence": [
  [
   "Yazı yazılan çizgili kâğıtların ciltli haline ne denir?",
   "defter"
  ],
  [
   "Kalemin ucunu açmak için kullanılan eşya nedir?",
   "kalemtıraş",
   "kalemtraş"
  ],
  [
   "Okulda öğrencilerin oturduğu masaya ne denir?",
   "sıra",
   "okul sırası"
  ],
  [
   "Kâğıtları birbirine yapıştırmak için ne kullanırız?",
   "yapıştırıcı",
   "tutkal"
  ],
  [
   "Kitapların dizildiği mobilya nedir?",
   "kitaplık",
   "raf"
  ],
  [
   "Beyaz tahtaya yazmak için kullanılan kaleme ne denir?",
   "tahta kalemi",
   "keçeli kalem"
  ],
  [
   "Okulda iki ders arasındaki dinlenme süresine ne denir?",
   "teneffüs"
  ],
  [
   "Kitap okumak veya ödünç almak için gittiğimiz yer nedir?",
   "kütüphane"
  ],
  [
   "Futbol oynarken ayağımızla neye vururuz?",
   "top"
  ],
  [
   "Teniste topa vurmak için ne kullanırız?",
   "raket"
  ],
  [
   "Yüzme yarışının yapıldığı su dolu yere ne denir?",
   "havuz"
  ],
  [
   "Masa tenisinde masanın ortasındaki şey nedir?",
   "file",
   "ağ"
  ],
  [
   "Müzik dinlemek için kulağımıza ne takarız?",
   "kulaklık"
  ],
  [
   "Fotoğraf çekerken kullanılan cihaz nedir?",
   "kamera",
   "fotoğraf makinesi",
   "telefon"
  ],
  [
   "Sinemada izlediğimiz yapımın adı nedir?",
   "film"
  ],
  [
   "Şarkı söyleyen kişiye ne denir?",
   "şarkıcı"
  ],
  [
   "Resim çizmek için kullanılan renkli sıvı nedir?",
   "boya"
  ],
  [
   "Bilgisayarda yazı yazmak için hangi aygıtı kullanırız?",
   "klavye"
  ],
  [
   "Bilgisayarda işaretçiyi hareket ettiren aygıt nedir?",
   "fare",
   "mouse"
  ],
  [
   "Telefonun pili bitince neye takarız?",
   "şarj",
   "şarj aleti",
   "şarj cihazı"
  ]
 ],
 "Meslekler": [
  [
   "Saç kesen kişiye ne denir?",
   "berber",
   "kuaför"
  ],
  [
   "Dişleri tedavi eden doktora ne denir?",
   "diş hekimi",
   "diş doktoru"
  ],
  [
   "Ekmek pişirip satan kişiye ne denir?",
   "fırıncı"
  ],
  [
   "Uçak kullanan kişiye ne denir?",
   "pilot"
  ],
  [
   "Posta dağıtan kişiye ne denir?",
   "postacı"
  ],
  [
   "Hayvanları tedavi eden doktora ne denir?",
   "veteriner",
   "veteriner hekim"
  ],
  [
   "Kitap yazan kişiye ne denir?",
   "yazar"
  ],
  [
   "Lokantada yemek pişiren kişiye ne denir?",
   "aşçı",
   "şef"
  ],
  [
   "Lokantada sipariş alan kişiye ne denir?",
   "garson"
  ],
  [
   "Hastaları muayene eden kişiye ne denir?",
   "doktor",
   "hekim"
  ],
  [
   "Duvarda boya yapan kişiye ne denir?",
   "boyacı",
   "badana ustası"
  ],
  [
   "Kıyafet diken kişiye ne denir?",
   "terzi"
  ],
  [
   "Sebze ve meyve satan dükkân sahibine ne denir?",
   "manav"
  ],
  [
   "Et satan dükkân sahibine ne denir?",
   "kasap"
  ],
  [
   "Otobüs kullanan kişiye ne denir?",
   "şoför",
   "sürücü",
   "otobüs şoförü"
  ],
  [
   "İlaç satan sağlık çalışanına ne denir?",
   "eczacı"
  ]
 ],
 "Renkler ve şekiller": [
  [
   "Olgun muz genellikle hangi renktir?",
   "sarı"
  ],
  [
   "Olgun domates genellikle hangi renktir?",
   "kırmızı"
  ],
  [
   "Çimen genellikle hangi renktir?",
   "yeşil"
  ],
  [
   "Portakalın kabuğu hangi renktir?",
   "turuncu"
  ],
  [
   "Süt hangi renktir?",
   "beyaz"
  ],
  [
   "Çilek genellikle hangi renktir?",
   "kırmızı"
  ],
  [
   "Klasik zebra çizgileri beyaz ve hangi renktedir?",
   "siyah"
  ],
  [
   "Kırmızı ile beyaz karışınca hangi renk oluşur?",
   "pembe"
  ],
  [
   "Mavi ile sarı boya karışınca hangi renk oluşur?",
   "yeşil"
  ],
  [
   "Dört eşit kenarlı şekil hangisidir?",
   "kare"
  ],
  [
   "Üç kenarlı şekil hangisidir?",
   "üçgen"
  ],
  [
   "Köşesi olmayan yuvarlak geometrik şekil nedir?",
   "daire",
   "çember"
  ],
  [
   "Bir üçgenin kaç köşesi vardır?",
   "üç",
   "3"
  ],
  [
   "Bir karenin kaç köşesi vardır?",
   "dört",
   "4"
  ],
  [
   "İki eşit parçaya ayrılan bütünün bir parçasına ne denir?",
   "yarım",
   "yarı"
  ]
 ],
 "Zıt kavramlar": [
  [
   "Sıcağın zıttı nedir?",
   "soğuk"
  ],
  [
   "Büyüğün zıttı nedir?",
   "küçük"
  ],
  [
   "Uzunun zıttı nedir?",
   "kısa"
  ],
  [
   "Gecenin zıttı nedir?",
   "gündüz"
  ],
  [
   "Açığın zıttı nedir?",
   "kapalı"
  ],
  [
   "Yukarının zıttı nedir?",
   "aşağı"
  ],
  [
   "Sağın zıttı nedir?",
   "sol"
  ],
  [
   "Islağın zıttı nedir?",
   "kuru"
  ],
  [
   "Hızlının zıttı nedir?",
   "yavaş"
  ],
  [
   "Temizin zıttı nedir?",
   "kirli"
  ],
  [
   "Dolunun zıttı nedir?",
   "boş"
  ],
  [
   "Ağırın zıttı nedir?",
   "hafif"
  ],
  [
   "Eskinin zıttı nedir?",
   "yeni"
  ],
  [
   "Sertin zıttı nedir?",
   "yumuşak"
  ],
  [
   "Önün zıttı nedir?",
   "arka"
  ],
  [
   "Girişin zıttı nedir?",
   "çıkış"
  ],
  [
   "Azın zıttı nedir?",
   "çok"
  ],
  [
   "İçinin zıttı nedir?",
   "dış"
  ],
  [
   "Yakının zıttı nedir?",
   "uzak"
  ],
  [
   "Doğrunun zıttı nedir?",
   "yanlış"
  ],
  [
   "İncenin zıttı nedir?",
   "kalın"
  ],
  [
   "Erkenin zıttı nedir?",
   "geç"
  ],
  [
   "Genişin zıttı nedir?",
   "dar"
  ]
 ]
};
const generated=[];
const add=(category,question,...answers)=>generated.push({category,question,answers:answers.map(String)});
for(const [category,entries] of Object.entries(facts))for(const [question,...answers] of entries)add(category,question,...answers);
const names=['sıfır','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz','on','on bir','on iki','on üç','on dört','on beş','on altı','on yedi','on sekiz','on dokuz','yirmi'];
const number=(category,question,n)=>add(category,question,String(n),...(names[n]?[names[n]]:[]));
for(let a=1;a<=5;a++)for(let b=1;b<=5;b++){
 if(a<=b)number('Basit işlemler',a+' artı '+b+' kaç eder?',a+b);
 if(a>=b)number('Basit işlemler',a+' eksi '+b+' kaç eder?',a-b);
}
for(let a=1;a<=10;a++)for(let b=a+1;b<=10;b++){
 number('Sayı karşılaştırma',a+' ve '+b+' sayılarından hangisi daha büyük?',b);
}
for(let n=1;n<=9;n++){number('Sayı sırası',n+' sayısından sonra hangi sayı gelir?',n+1);}
const normalize=s=>s.toLocaleLowerCase('tr-TR').normalize('NFC').trim();
const seen=new Set();
const pool=Object.freeze([...base,...generated].filter(q=>{const k=normalize(q.question);if(seen.has(k))return false;seen.add(k);return true;}));
const numeric=new Set(['Basit işlemler','Sayı karşılaştırma','Sayı sırası']);
function shuffle(arr,rng){const a=[...arr];for(let i=0;i<a.length;i++){const j=i+rng(a.length-i);[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeDeck(excluded=[],rng=randomInt){
 const skip=new Set(excluded.map(normalize));
 const available=pool.filter(q=>!skip.has(normalize(q.question)));
 const candidates=available;
 const groups=new Map();
 for(const q of candidates){if(!groups.has(q.category))groups.set(q.category,[]);groups.get(q.category).push(q);}
 const fact=shuffle([...groups].filter(([k])=>!numeric.has(k)).map(([k,v])=>shuffle(v,rng)),rng);
 const maths=shuffle([...groups].filter(([k])=>numeric.has(k)).map(([k,v])=>shuffle(v,rng)),rng);
 const output=[];
 let f=0,m=0;
 const take=(queues,index)=>{for(let i=0;i<queues.length;i++){const q=queues[(index+i)%queues.length];if(q.length)return q.pop();}return null;};
 while(output.length<240){const preferMath=output.length%8===7;const q=preferMath?(take(maths,m++)||take(fact,f++)):(take(fact,f++)||take(maths,m++));if(!q)break;output.push(q);}
 return output;
}
module.exports={pool,makeDeck,normalize};
