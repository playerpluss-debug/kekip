# Büyülü Krallık — ekonomi taslağı E01
**Onay bekliyor. Uygulanmış oyun kuralı değildir.** Tüm tutarlar maç içi geçici Kraliyet Altını (KA); KC, hesap cüzdanı, gerçek para ve mevcut ödüllerle bağlantısız.

## Referanslar
- Hasbro Monopoly: https://instructions.hasbro.com/en-hk/instruction/monopoly-standard-monopoly — mülk ticareti, kira, yapı yatırımı ve açık artırma.
- Feather Party: https://store.steampowered.com/app/2300230/Feather_Party/ — tahta ve mini oyun döngüsü.
- Pummel Party: https://store.steampowered.com/app/880940/Pummel_Party/ — çok oyunculu parti/mini oyun yapısı.
Aşağıdaki sayılar KEKIP'e özgü ilk denge önerileridir; referans oyunlardan kopyalanmış değildir.

## Maç yapısı
- 2–8 oyuncu, 44 durak, 24 şehir, 8 adet üçlü bölge. Her oyuncu bir kez zar atınca ortak mini oyun. Başlangıç sırası sunucuda rastgele, sonraki tur başlangıç koltuğu dönüşümlü (öneri, mevcut teknik motor henüz sabit sıra).
- Standart 16 tur; hızlı 12, uzun 20 seçenekleri. Tur sayısı maç başında sabitlenir.
- Başlangıç 600 KA. Başlangıçtan tam tur geçişi +100 KA (ilk yerleşim bonusu yok). İlk dört mini oyun derecesi 60/45/30/15 KA; diğerleri 0. 2–3 oyuncuda yalnız mevcut dereceler ödenir. Ödüller maç içidir.

## Şehir fiyatları ve kiralar
| Bölge | Şehir fiyatı | Temel kira | Ev | Villa | Malikâne |
|---|---:|---:|---:|---:|---:|
| Lavanta | 100 | 10 | 80 | 110 | 150 |
| Gül | 110 | 11 | 80 | 110 | 150 |
| Ay | 120 | 12 | 90 | 120 | 160 |
| Orman | 130 | 13 | 90 | 120 | 160 |
| Kristal | 140 | 14 | 100 | 130 | 170 |
| Şafak | 150 | 15 | 100 | 130 | 170 |
| Kraliyet | 160 | 16 | 110 | 140 | 180 |
| Yıldız | 170 | 17 | 110 | 140 | 180 |

- Sahipsiz şehre gelen oyuncu satın alabilir veya geçebilir. İlk sürümde açık artırma yok; bu ayrı onaylanabilir genişletme. Kendi şehrinde kira yok; rakip şehrine durulunca kira ödenir (üzerinden geçmeye kira yok).
- Aynı bölgedeki üç şehir aynı oyuncuya aitse yapı geliştirme açılır. Ev → villa → malikâne; tabloda belirtilen tutarlar her aşama için ayrı ek maliyettir. Bir bölgede gelişim dengeli: komşu şehirlerin seviyesi en fazla 1 farklı olabilir. Yapı geliştirme yalnız kendi turunda, bir işlemle bir kademe; ilk öneri tur başına bir yükseltme.
- Kira çarpanları: sıradan şehir ×1, tamamlanmış üçlü ama yapısız şehir ×2, ev ×3, villa ×5, malikâne ×8 (birbirine eklenmez). Lavanta örneği 10/20/30/50/80 KA.
- Takas: kendi turunda gönüllü karşılıklı şehir/KA teklifi; alıcı açıkça kabul eder. Sunucu sahiplik ve bakiye kontrolünü aynı işlemde yapar; geliştirilmiş şehirler satılmadan önce ilgili bölgedeki yapılar bankaya geri verilir. Yapılar %50 geri alım; yapısız şehir bankaya %60 geri alım (en yakın aşağı tam sayı). İpotek/kredi ilk sürümde yok.
- Borç: önce nakit, sonra isteğe bağlı satış; ödenemeyen kira için eldeki nakit aktarılır, kalan borç silinir. Oyuncu elenmez, negatif bakiye yok. Bu koruma önerisi onay ve istismar testi bekler.

## Özel duraklar (öneri)
- Gelir +35, hazine +50, bonus +40, harç/tuzak en fazla 25 KA (bakiye kadar), dinlenme 0. Şans: eşit olasılıklı -20/0/+20/+40 KA (negatif bakiye yok).
- Köprü ve portal ilk sürümde dekoratif; özel geçiş kuralları ayrıca onaylanır. Pazar ilk sürümde dekoratif, maç içi eşya sistemi daha sonra belirlenir.
- Maç sonu puanı: nakit + şehir alım fiyatı + yapılara harcanmış toplam bedelin %60'ı (aşağı yuvarlanır). En yüksek toplam kazanır; eşitlikte tamamlanmış bölge sayısı, sonra mini oyun birinciliği sayısı, sonra ortak birincilik. Farklı skor modelleri ayrıca değerlendirilebilir.

## Rota örneklemesi
Mevcut 44 durak üzerinde 2,4,8 oyuncu × 12,16,20 tur × 5000 tekrar = 45.000 örnek. Seed 123456; tek d6, herkes başlangıçtan başlar, sırayla ilerler, ilk varan her sahipsiz mülkü ücretsiz/alım gücü sınırsız varsayımıyla alır. Takas, özel duraklar, para, mini oyunlar, iflas yok. Ekonomi denge simülasyonu değil, rota ve üçlü bölge erişim ölçümü.
| Oyuncu | Tur | Ortalama alınan şehir | En az 1 turu tamamlayan oyuncu % | En az 1 tam bölge oluşan maç % |
|---:|---:|---:|---:|---:|
|2|12|11.08|40.8|8.2|
|2|16|13.36|96.5|17.9|
|2|20|15.30|100|29.7|
|4|12|16.99|39.9|6.9|
|4|16|19.17|96.7|11.6|
|4|20|20.67|100|15.9|
|8|12|21.80|39.9|3.9|
|8|16|22.93|96.6|4.9|
|8|20|23.42|100|5.5|
Çıkarım: 16 tur standart rota erişimi için iyi başlangıç; üçlü bölge oluşturmak için takas önemli. Takasın etkisi bu deneyde ölçülmedi; ekonomi onayı sonrası ayrıca senaryo simülasyonu ve oyuncu testi yapılmalı.
