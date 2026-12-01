'use strict';
const themes=[
['Çocukluk',['oyuncak paylaşımı','resim yarışması','park gezisi','yeni arkadaş','aile pikniği']],
['Okul hayatı',['bilim projesi','spor turnuvası','okul kulübü','sınav hazırlığı','arkadaş anlaşmazlığı']],
['Gençlik',['üniversite fırsatı','staj teklifi','gönüllü proje','yeni şehir','meslek kursu']],
['Kariyer',['terfi fırsatı','iş değişikliği','ortak proje','mesleki eğitim','yoğun çalışma']],
['Olgunluk',['aile buluşması','kariyer değişimi','topluluk projesi','sağlık kontrolü','yeni hobi']],
['Emeklilik',['seyahat fırsatı','torunlarla zaman','gönüllü çalışma','yürüyüş grubu','anı yazma']]];
const contexts=['Beklenmedik bir fırsat','Yakın çevrenden gelen teklif','Uzun süredir beklediğin gelişme','Yeni bir başlangıç','Zorlu bir seçim','Sürpriz bir davet','Planlarını değiştiren haber'];
const options=[{label:'Öğrenmeye odaklan',effects:{intelligence:5,happiness:-2}},{label:'Dengeli ilerle',effects:{health:3,happiness:3}},{label:'İnsanlarla birlikte hareket et',effects:{social:5,happiness:2}},{label:'Risk al',effects:{luck:2},risk:true}];
function event(stage,rng){const group=themes.find(x=>x[0]===stage)||themes[0];const subject=group[1][rng(group[1].length)],context=contexts[rng(contexts.length)];return {title:subject,description:context+': '+subject+'. Nasıl yaklaşacaksın?',options:options.map(x=>({...x,effects:{...x.effects}}))}}
function apply(b,e,index,rng){const o=e.options[index];const effects={...o.effects};if(o.risk){const win=rng(100)<b.stats.luck;effects.happiness=win?9:-7;effects.intelligence=win?4:0}for(const [k,v] of Object.entries(effects))b.stats[k]=Math.max(0,Math.min(100,b.stats[k]+v));return effects}
module.exports={event,apply,themes,contexts};