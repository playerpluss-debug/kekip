// Gameplay tuning for KEKIP's fictional fishing collection; not biological data.
// Relative bite probabilities are identical in the two habitats. No economy writes.
const rarities=[
 ['common','Sıradan',50,'#b9c1cb',1],
 ['uncommon','Nadir',25,'#6dd99a',2],
 ['rare','Ender',14,'#78b9ff',3],
 ['epic','Destansı',7,'#cf9aff',4],
 ['legendary','Efsanevi',3,'#ffce70',5],
 ['mythic','Mitik',1,'#ff879e',6]
];
export const FISH_RARITIES=Object.freeze(Object.fromEntries(rarities.map(([id,label,weight,color,difficulty])=>[id,Object.freeze({id,label,weight,color,difficulty})])));
const rows=[
 ['tetra','Neon Tetra','Tetra.glb','pond','common',4,9,.004,.018],
 ['goldfish','Japon balığı','Goldfish.glb','pond','uncommon',10,28,.06,.50],
 ['betta','Beta balığı','Betta.glb','pond','rare',6,14,.012,.065],
 ['armoredcatfish','Zırhlı yayın','ArmoredCatfish.glb','pond','epic',20,48,.2,2.4],
 ['koi','Koi','Koi.glb','pond','legendary',28,78,.5,6],
 ['bluegoldfish','Mavi Japon balığı','BlueGoldfish.glb','pond','mythic',15,36,.1,.9],
 ['clownfish','Palyaço balığı','Clownfish.glb','sea','common',8,18,.025,.16],
 ['bluetang','Mavi cerrah balığı','BlueTang.glb','sea','uncommon',15,35,.1,.85],
 ['redsnapper','Kırmızı mercan balığı','RedSnapper.glb','sea','rare',24,65,.4,4.8],
 ['lionfish','Aslan balığı','Lionfish.glb','sea','epic',18,42,.15,1.3],
 ['tuna','Orkinos','Tuna.glb','sea','legendary',55,160,3,45],
 ['anglerfish','Fener balığı','Anglerfish.glb','sea','mythic',22,75,.4,8]
];
export const FISH_CATALOG=Object.freeze(rows.map(([id,name,file,waterBody,rarity,minLength,maxLength,minWeight,maxWeight])=>Object.freeze({id,name,file,waterBody,rarity,minLength,maxLength,minWeight,maxWeight,...{difficulty:FISH_RARITIES[rarity].difficulty}})));
const unit=v=>Math.max(0,Math.min(1-Number.EPSILON,Number.isFinite(v)?v:0));
export function rollCityFish(waterBody,random=Math.random){
 if(!['pond','sea'].includes(waterBody))throw Error('Unknown fishing habitat');
 const pool=FISH_CATALOG.filter(f=>f.waterBody===waterBody),total=pool.reduce((n,f)=>n+FISH_RARITIES[f.rarity].weight,0);
 let r=unit(random())*total,fish=pool[pool.length-1];
 for(const candidate of pool){r-=FISH_RARITIES[candidate.rarity].weight;if(r<0){fish=candidate;break;}}
 const size=unit(random()),lengthCm=Math.round((fish.minLength+(fish.maxLength-fish.minLength)*size)*10)/10;
 // Correlate weight and length rather than drawing unrelated extremes.
 const weightKg=Math.round((fish.minWeight+(fish.maxWeight-fish.minWeight)*Math.pow(size,2.65))*1000)/1000;
 const rarity=FISH_RARITIES[fish.rarity];
 return Object.freeze({id:fish.id,name:fish.name,file:fish.file,waterBody,rarity:rarity.id,rarityLabel:rarity.label,rarityColor:rarity.color,difficulty:rarity.difficulty,lengthCm,weightKg});
}
