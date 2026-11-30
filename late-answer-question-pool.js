'use strict';
const base=require('./late-answer-questions.json');
const {randomInt}=require('node:crypto');
const facts={
'Renkler':[['Olgun muz genellikle hangi renktir?','sarı'],['Karın rengi nedir?','beyaz'],['Patlıcanın kabuğu genellikle hangi renktir?','mor'],['Portakalın kabuğu hangi renktir?','turuncu'],['Açık havada gökyüzü hangi renktir?','mavi'],['Çimen genellikle hangi renktir?','yeşil'],['Klasik okul yazı tahtası tebeşiri hangi renktir?','beyaz'],['Olgun domates genellikle hangi renktir?','kırmızı'],['Klasik satranç taşları beyaz ve hangi renktedir?','siyah'],['Altın madeni genellikle hangi renkte görünür?','sarı']],
'Meslekler':[['Saç kesen meslek sahibine ne denir?','berber','kuaför'],['Dişleri tedavi eden doktora ne denir?','diş hekimi','diş doktoru'],['Ekmek pişirip satan kişiye ne denir?','fırıncı'],['Uçak kullanan kişiye ne denir?','pilot'],['Mahkemede karar veren kişiye ne denir?','hakim','hâkim','yargıç'],['Ayakkabı tamir eden kişiye ne denir?','ayakkabı tamircisi','kunduracı'],['Posta dağıtan kişiye ne denir?','postacı'],['Fotoğraf çeken meslek sahibine ne denir?','fotoğrafçı'],['Hayvanları tedavi eden doktora ne denir?','veteriner','veteriner hekim'],['Kitap yazan kişiye ne denir?','yazar']],
'Spor':[['Teniste topa neyle vurulur?','raket'],['Yüzme yarışı genellikle nerede yapılır?','havuz','yüzme havuzu'],['Voleybolda iki sahayı ayıran şeye ne denir?','file','ağ'],['Futbolda hakem oyunu durdurmak için ne çalar?','düdük'],['Basketbolda serbest atış kaç puandır?','bir','1'],['Satrançta korunması gereken en önemli taş nedir?','şah'],['Boksörler ellerine ne takar?','eldiven','boks eldiveni'],['Kale çizgisini tamamen geçen futbol topu kaleye girerse ne olur?','gol'],['Bisiklet yarışında başı koruyan eşya nedir?','kask'],['Bowlingde topla devrilen nesnelere ne denir?','labut','labutlar']],
'Coğrafya':[['Türkiye’nin başkenti neresidir?','Ankara'],['Fransa’nın başkenti neresidir?','Paris'],['İtalya’nın başkenti neresidir?','Roma'],['Almanya’nın başkenti neresidir?','Berlin'],['Japonya’nın başkenti neresidir?','Tokyo'],['Mısır’ın başkenti neresidir?','Kahire'],['Dünyanın doğal uydusu nedir?','Ay'],['Kuzeyin karşısındaki yön hangisidir?','güney'],['Doğunun karşısındaki yön hangisidir?','batı'],['Türkiye’nin kuzeyindeki denizin adı nedir?','Karadeniz']],
'Teknoloji':[['Bilgisayarda yazı yazmak için hangi aygıt kullanılır?','klavye'],['Bilgisayarda işaretçiyi hareket ettiren aygıt nedir?','fare','mouse'],['Kâğıda çıktı alan cihaz nedir?','yazıcı','printer'],['Ses kaydetmek için kullanılan aygıt nedir?','mikrofon'],['Telefonun şarjını doldurmak için ne kullanırız?','şarj aleti','şarj cihazı'],['Televizyonu uzaktan yönetmek için ne kullanırız?','kumanda','uzaktan kumanda'],['Bilgisayarda görüntüyü gösteren aygıt nedir?','ekran','monitör'],['Müzik dinlerken kulağa takılan cihaz nedir?','kulaklık'],['Elektrik kesilince ışık için yakılan fitilli eşya nedir?','mum'],['Bir fotoğraf çekmek için kullanılan optik cihaz nedir?','kamera','fotoğraf makinesi']],
'Müzik ve sanat':[['Piyanonun beyaz ve siyah parçalarına ne denir?','tuş','tuşlar'],['Gitar hangi tür çalgıdır, telli mi üflemeli mi?','telli'],['Resim yapmak için boyayı neyle süreriz?','fırça'],['Film gösterilen salona ne denir?','sinema','sinema salonu'],['Şarkı söyleyen kişiye ne denir?','şarkıcı'],['Tiyatroda rol yapan kişiye ne denir?','oyuncu','aktör','aktris'],['Davul çalarken kullanılan çubuklara ne denir?','baget','bagetler'],['Bir kitabın başındaki dış kaplamaya ne denir?','kapak'],['Heykel yapan sanatçıya ne denir?','heykeltıraş','heykeltraş'],['Müzikte orkestra yöneten kişiye ne denir?','şef','orkestra şefi']]
};
const generated=[];
const add=(category,question,...answers)=>generated.push({category,question,answers:answers.map(String)});
for(const [category,entries] of Object.entries(facts))for(const [question,...answers] of entries)add(category,question,...answers);
const names=['sıfır','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz','on','on bir','on iki','on üç','on dört','on beş','on altı','on yedi','on sekiz','on dokuz','yirmi'];
const number=(category,question,n)=>add(category,question,String(n),...(names[n]?[names[n]]:[]));
for(let a=1;a<=20;a++)for(let b=1;b<=20;b++){
 if(a+b<=20)number('Basit işlemler',a+' artı '+b+' kaç eder?',a+b);
 if(a>=b)number('Basit işlemler',a+' eksi '+b+' kaç eder?',a-b);
}
for(let a=1;a<=40;a++)for(let b=a+1;b<=40;b++){
 number('Sayı karşılaştırma',a+' ve '+b+' sayılarından hangisi daha büyük?',b);
 number('Sayı karşılaştırma',b+' ve '+a+' sayılarından hangisi daha küçük?',a);
}
for(let n=1;n<=99;n++){number('Sayı sırası',n+' sayısından hemen sonra hangi sayı gelir?',n+1);number('Sayı sırası',n+' sayısından hemen önce hangi sayı gelir?',n-1);}
const days=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];
for(let i=0;i<days.length;i++){add('Takvim',days[i]+' gününden sonra hangi gün gelir?',days[(i+1)%7]);add('Takvim',days[i]+' gününden önce hangi gün gelir?',days[(i+6)%7]);}
const alphabet=[...'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'];
for(let i=0;i<alphabet.length;i++){if(i>0)add('Türkçe',alphabet[i]+' harfinden önce hangi harf gelir?',alphabet[i-1]);if(i<alphabet.length-1)add('Türkçe',alphabet[i]+' harfinden sonra hangi harf gelir?',alphabet[i+1]);}
const normalize=s=>s.toLocaleLowerCase('tr-TR').normalize('NFC').trim();
const seen=new Set();
const pool=Object.freeze([...base,...generated].filter(q=>{const k=normalize(q.question);if(seen.has(k))return false;seen.add(k);return true;}));
const numeric=new Set(['Basit işlemler','Sayı karşılaştırma','Sayı sırası']);
function shuffle(arr,rng){const a=[...arr];for(let i=0;i<a.length;i++){const j=i+rng(a.length-i);[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeDeck(excluded=[],rng=randomInt){
 const skip=new Set(excluded.map(normalize));
 const available=pool.filter(q=>!skip.has(normalize(q.question)));
 const candidates=available.length?available:pool;
 const groups=new Map();
 for(const q of candidates){if(!groups.has(q.category))groups.set(q.category,[]);groups.get(q.category).push(q);}
 const fact=shuffle([...groups].filter(([k])=>!numeric.has(k)).map(([k,v])=>shuffle(v,rng)),rng);
 const maths=shuffle([...groups].filter(([k])=>numeric.has(k)).map(([k,v])=>shuffle(v,rng)),rng);
 const output=[];
 let f=0,m=0;
 const take=(queues,index)=>{for(let i=0;i<queues.length;i++){const q=queues[(index+i)%queues.length];if(q.length)return q.pop();}return null;};
 while(output.length<240){const preferMath=output.length%4===3;const q=preferMath?(take(maths,m++)||take(fact,f++)):(take(fact,f++)||take(maths,m++));if(!q)break;output.push(q);}
 return output;
}
module.exports={pool,makeDeck,normalize};
