'use strict';
// Keep the actual answer unchanged; these keys are used only for scoring.
// Curated synonyms are deliberately conservative, not a general semantic model.
const ALIASES=[
 'araba|otomobil','uçak|tayyare','bisiklet|velosipet','tren|şimendifer',
 'cep telefonu|mobil telefon','bilgisayar|kompüter','televizyon|tv',
 'fotoğraf makinesi|kamera fotoğraf makinesi','buzdolabı|buz dolabı',
 'ayakkabı|pabuç','pantolon|pantalon','tişört|t shirt|tshirt',
 'şemsiye|umbrella','gözlük|gözlükler','kulaklık|kulaklıklar',
 'kitaplık|kitap rafı','sırt çantası|sırtçantası',
 'patates kızartması|kızarmış patates|french fries',
 'hamburger|burger','makarna|pasta makarna','çikolata|chocolate',
 'dondurma|ice cream','limonata|lemonade','sandviç|sandwich',
 'ketçap|ketchup','mayonez|mayonnaise','kahve|coffee','çay|tea',
 'portakal suyu|orange juice','sıcak çikolata|hot chocolate',
 'karnabahar|karnıbahar','kuru fasulye|kurufasulye','karabiber|kara biber',
 'kırmızı biber|kırmızıbiber','domates salçası|domatessalçası',
 'futbol|football|soccer','basketbol|basketball','voleybol|volleyball',
 'tenis|tennis','masa tenisi|ping pong|pingpong','masa oyunu|masaüstü kutu oyunu',
 'saklambaç|saklanbaç',
 'süpermen|superman','örümcek adam|spiderman|spider man',
 'batman|bat man','demir adam|iron man','hulk|the hulk',
 'doktor|hekim','öğretmen|muallim','avukat|vekil avukat',
 'astronot|kozmonot','itfaiyeci|itfaiye eri',
 'polis|polis memuru','mimar|architect','ressam|resim sanatçısı',
 'kedi|cat','köpek|dog','tavşan|rabbit','aslan|lion','fil|elephant',
 'kaplan|tiger','zürafa|giraffe','maymun|monkey','penguen|penguin',
 'yunus|dolphin','balina|whale','ahtapot|octopus',
 'kırmızı|red','mavi|blue','yeşil|green','sarı|yellow','mor|purple',
 'turuncu|orange renk','siyah|black','beyaz|white','pembe|pink',
 'kahverengi|kahve rengi|brown','gri|gray|grey',
 'dünya|earth','mars|kızıl gezegen','jüpiter|jupiter','satürn|saturn',
 'neptün|neptune','uranüs|uranus','venüs|venus','merkür|mercury',
 'ay|moon','güneş|sun','gökkuşağı|gök kuşağı',
 'keman|violin','gitar|guitar','piyano|piano','davul|drum',
 'lunapark|luna park',
 'bilim kurgu|bilimkurgu|sci fi|scifi','komedi|güldürü',
 'korku filmi|horror filmi','aksiyon|action',
 'kamp ateşi|kampateşi','yıldız|star','uzay gemisi|uzaygemisi',
 'zaman makinesi|zamanmakinesi','ışınlanma|teleportasyon',
 'görünmez olmak|görünmezlik',
 'korsan|pirate','ejderha|dragon','hayalet|ghost','robot|android robot',
 'para|nakit para','altın|gold','gümüş|silver','yüzük|ring',
 'kolye|necklace','bavul|valiz',
 'tatil|vacation','deniz|sea','orman|forest','dağ|mountain',
 'hediye|armağan','hikâye|hikaye|öykü','anı|hatıra','cevap|yanıt',
 'soru|sual','arkadaş|dost','konuk|misafir','öneri|tavsiye',
 'fikir|düşünce','hızlı tren|yüksek hızlı tren'
];
const WORDS='elma armut muz kavun karpuz çilek kiraz vişne şeftali kayısı erik üzüm incir nar portakal mandalina limon ananas kivi avokado mango dut böğürtlen ahududu ayva hurma domates patates salatalık havuç soğan sarımsak biber kabak patlıcan brokoli ıspanak lahana bezelye mercimek nohut fasulye pirinç bulgur pilav pizza pide lahmacun döner dürüm kebap köfte mantı çorba simit poğaça börek tost menemen omlet sucuk salam sosis peynir zeytin reçel bal tereyağı yumurta ekmek kek pasta kurabiye baklava sütlaç künefe waffle profiterol puding süt ayran su kola gazoz salep espresso latte cappuccino çorap şapka eldiven atkı mont kazak gömlek ceket etek elbise şort terlik anahtar cüzdan saat kalem defter silgi cetvel makas kaşık çatal bıçak tabak bardak tencere tava süpürge fırın sandalye masa koltuk kanepe yatak yastık battaniye halı perde kapı pencere otobüs minibüs metro tramvay taksi kamyon motosiklet scooter vapur tekne gemi kayık kano helikopter roket balon kartal şahin güvercin serçe martı ördek kaz tavuk horoz baykuş papağan leylek kurt ayı tilki çakal geyik zebra at eşek inek koyun keçi fare sıçan hamster sincap kirpi panda koala kanguru timsah yılan kertenkele kurbağa kaplumbağa karınca arı kelebek sinek örümcek balık köpekbalığı sardalya hamsi somon midye karides yengeç istiridye menekşe lale gül papatya orkide sümbül nergis lavanta kaktüs çam meşe çınar kavak söğüt ardıç ladin basketbol hentbol yüzme koşu yürüyüş kayak boks güreş eskrim atletizm satranç dama tavla monopoly tabu joker futbolcu aşçı mühendis pilot kaptan şoför hemşire eczacı veteriner marangoz tesisatçı elektrikçi terzi çiftçi bahçıvan yönetmen oyuncu şarkıcı yazar şair gazeteci müzisyen ekonomist hakem kaleci garson kurye güvenlik arama araba alarm erik emir bardak bardan barda balık balon kaplan kaplumbağa kitap kutup karton kartal kakao karamel tarçın vanilya fındık fıstık ceviz badem leblebi çekirdek kahraman krallık şato kale saray müze park bahçe sahil otel restoran kafe tiyatro sinema plaj şehir köy ada göl nehir dere deniz okyanus çöl ova yayla orman dağ tepe kaya toprak kar yağmur dolu sis rüzgar fırtına gökkuşağı bulut şimşek yıldırım gece gündüz sabah akşam öğlen ilkbahar sonbahar yaz kış aşk mutluluk korku heyecan sürpriz neşe hüzün şaşkınlık uzay yıldız gezegen uydu teleskop dürbün pusula harita hazine sandık kristal zümrüt yakut safir inci elmas pırlanta kehribar mıknatıs';
function normalized(text){
 return text.normalize('NFKC').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i')
 .replace(/^[\s"'“”‘’!?.,;:()[\]{}]+|[\s"'“”‘’!?.,;:()[\]{}]+$/gu,'')
 .replace(/(?<=\p{L})[-‐‑–](?=\p{L})/gu,' ').replace(/\s+/gu,' ').trim();
}
const dictionary=new Map();
for(const word of WORDS.split(' ')){const key=normalized(word);dictionary.set(key,key);}
for(const line of ALIASES){const words=line.split('|').map(normalized),key=words[0];for(const word of words)dictionary.set(word,key);}
const lexicon=[...dictionary.keys()].filter(s=>/^[a-z]{5,}$/u.test(s));
function oneTypo(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length===b.length){const ix=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])ix.push(i);return ix.length===2&&ix[1]===ix[0]+1&&a[ix[0]]===b[ix[1]]&&a[ix[1]]===b[ix[0]];}
 const [long,short]=a.length>b.length?[a,b]:[b,a];let i=0;while(i<short.length&&long[i]===short[i])i++;return long.slice(i+1)===short.slice(i);
}
function classify(text){
 const form=normalized(text),direct=dictionary.get(form);
 if(direct!==undefined)return {key:direct,form,reason:direct===form?'normal':'synonym'};
 // Unknown words can map to a unique known concept via an insertion,
 // deletion or adjacent transposition. Never merge known different words,
 // numbers, phrases or two unknown near-neighbours.
 if(/^[a-z]{4,}$/u.test(form)){const hits=new Set();for(const word of lexicon)if(oneTypo(form,word))hits.add(dictionary.get(word));if(hits.size===1)return {key:[...hits][0],form,reason:'typo'};}
 return {key:form,form,reason:'normal'};
}
function classifyAnswer(text,question){
 if(question?.type==='player'||question?.type==='choice'||question?.type==='number')return {key:text,form:text,reason:'exact'};
 return classify(text);
}
module.exports={normalized,classify,classifyAnswer,oneTypo,aliasGroups:ALIASES.length,vocabularySize:dictionary.size};
