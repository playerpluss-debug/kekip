'use strict';
const {randomInt}=require('node:crypto');
const scenarios=[
{id:'island',name:'Issız Ada',intro:'Bir kazadan sonra tropik bir adada mahsur kaldınız. Geçici kampı kurup kurtarma ekibine ulaşın.',hazards:['Tropik fırtına','Gıda bozulması','Tatlı su kıtlığı'],focus:'water'},
{id:'outbreak',name:'Zombi Salgını',intro:'Terk edilmiş şehirde güvenli bir sığınak buldunuz. Kaynak toplayıp tahliye noktasına ulaşın.',hazards:['Zombi sürüsü','Elektrik kesintisi','Enfeksiyon riski'],focus:'security'},
{id:'frost',name:'Buzul Felaketi',intro:'Kar fırtınası ulaşımı kesti. Isınmayı sürdürerek yardım gelene kadar dayanın.',hazards:['Tipi','Yakıt kıtlığı','Donma riski'],focus:'energy'},
{id:'space',name:'Uzay Kazası',intro:'Araştırma geminiz yabancı bir gezegene zorunlu iniş yaptı. Üssü onarıp yardım sinyali gönderin.',hazards:['Oksijen kaçağı','Güneş fırtınası','Sistem arızası'],focus:'materials'},
{id:'bunker',name:'Nükleer Felaket',intro:'Yeraltı sığınağında yaşam destek sistemlerini çalışır tutmalı ve güvenli tahliyeyi beklemelisiniz.',hazards:['Filtre arızası','Kirli su','Havalandırma sorunu'],focus:'medicine'},
{id:'desert',name:'Çöl Yolculuğu',intro:'Kervanınız rotasını kaybetti. Suyu paylaşıp güvenli yerleşime doğru ilerleyin.',hazards:['Kum fırtınası','Sıcak hava dalgası','Su kaybı'],focus:'water'}
];
const groups=[
['food','Yiyecek üretimi',['Avcı','Aşçı','Çiftçi','Balıkçı','Botanikçi','Gıda teknisyeni']],
['water','Su temini',['Hidrolog','Su teknisyeni','Tesisatçı','Jeolog','Çevre bilimci','Arıtma uzmanı']],
['medicine','Sağlık desteği',['Doktor','Hemşire','Paramedik','Eczacı','Veteriner','Fizyoterapist']],
['materials','Onarım ve inşaat',['Mühendis','Tamirci','Marangoz','Mimar','Kaynak ustası','İnşaat teknisyeni']],
['energy','Enerji yönetimi',['Elektrikçi','Fizikçi','Enerji teknisyeni','Makine operatörü','Güneş enerjisi uzmanı','Elektronik teknisyeni']],
['security','Kamp güvenliği',['Asker','İzci','İtfaiyeci','Arama kurtarma uzmanı','Güvenlik görevlisi','Dağcı']],
['morale','Grup morali',['Psikolog','Öğretmen','Arabulucu','Lojistik uzmanı','Sosyal hizmet uzmanı','Sanatçı']]
];
const roles=groups.flatMap(([skill,label,names],i)=>names.map((name,j)=>({id:'r'+i+'_'+j,name,skill,label,bonus:20})));
const scenarioById=id=>scenarios.find(s=>s.id===id);
const roleById=id=>roles.find(s=>s.id===id);
function take(a,rng){return a.splice(rng(a.length),1)[0]}
function assign(players,rng=randomInt){const pools=groups.map(([skill])=>roles.filter(r=>r.skill===skill));const order=pools.slice();const dealt=[];while(dealt.length<players.length){if(!order.length)order.push(...pools.filter(p=>p.length));const pool=take(order,rng);dealt.push(take(pool,rng))}return {scenario:scenarios[rng(scenarios.length)].id,assignments:players.map(p=>({id:p.id,role:take(dealt,rng).id}))}}
function valid(x,players){return !!scenarioById(x.scenario)&&Array.isArray(x.assignments)&&x.assignments.length>=players.length&&x.assignments.length<=10&&new Set(x.assignments.map(a=>a?.id)).size===x.assignments.length&&new Set(x.assignments.map(a=>a?.role)).size===x.assignments.length&&x.assignments.every(a=>a&&roleById(a.role))&&players.every(p=>x.assignments.some(a=>a.id===p.id))}
module.exports={scenarios,roles,assign,valid,scenarioById,roleById};