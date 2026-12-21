// Fixed ticks. This module runs on the server and in the offline duet.
(function (root) {
  const worlds = [
    "Orman Tapınağı",
    "Volkan Krallığı",
    "Donmuş Saray",
    "Kumların Sırrı",
    "Gökyüzü Tapınağı",
    "Elementlerin Kalbi",
  ];
  const chronicle = [
    "İlk yağmurda iki kardeş bir yıldızı söndürdü. Şimdi küllerinden orman büyüyor.",
    "Dökümhanede yıldızın kabuğu hâlâ sıcak. Kalbi altı parçaya kim ayırdı?",
    "Buzun içinde iki el izi var. Mühür, kardeşleri birbirinden korumak için vurulmuş.",
    "Kum saati geri akıyor. Hatırla… Yıldızı söndürmeseydiniz şehir yanacaktı.",
    "Bulutların ötesinde kayıp kalp hâlâ atıyor. İki ritmi de duyabiliyor musun?",
    "Tapınak bir kilit. Kardeşlerin ayırdığı güçleri bu defa birlikte taşıyın.",
  ];
  function progress(rows) {
    let open = 0;
    const current = [];
    for (const x of rows) {
      if (x.stage >= 100 && x.stage < 112)
        current.push({ ...x, stage: x.stage - 100 });
      else if (x.stage >= 0 && x.stage < 30)
        open = Math.max(
          open,
          Math.floor(x.stage / 5) * 2 +
            (x.stage % 5 === 4 ? 2 : x.stage % 5 >= 1 ? 1 : 0),
        );
    }
    for (let i = 0; i < open; i++)
      if (!current.some((x) => x.stage === i))
        current.push({ stage: i, legacy: true, stars: 0, secrets: 0 });
    return current;
  }
  const guardians = [
    "Kök Ana",
    "Dökümcü",
    "Ayaz",
    "Kum Saati",
    "Şimşekkuş",
    "İlk Kıvılcım",
  ];
// Coordinates in metres. Slabs [left,right,top,material,travelX,travelY,circuit].
// Nodes [material,x,y,prerequisite]. Pools [left,right,surface,kind,depth].
const levels=[
{name:'İlk Yağmur',spawn:[0,0],exit:[10,5],relic:[-10,7],fall:[-6,0],
slabs:[[-12,-8,0],[-8,-3,-1.6],[-3,3,0],[3,8,-.55],[8,12,0],[-1.6,1.6,0,'lift',0,5,'0156'],[-8,-2,5,'garden'],[-12,-9,7],[2,6,5,'garden'],[7,12,5]],
pools:[[-8,-3,.05,'water',1.65],[3,8,0,'lava',.55]],
nodes:[['seed',-10,1],['vine',10,1],['fire',-6,6,'01'],['heat',4,6,'2'],['steam',8,6,'3'],['plate',-9,0,'0'],['plate',9,0,'1']],
echo:['Gece • Kökler susuz. Batıdaki ses bir nehir mi?','Gölge • Mühürde bizim izlerimiz var.','İki akıntı birleşince yıldız nefes aldı.']},
{name:'Uyuyan Koruluk',spawn:[-8,4],exit:[3,0],relic:[11,6],fall:[-2,0],
slabs:[[-11,-5,4],[-10,-6,0],[-6,-1,-1.45],[-1,10,0],[6,9,2,'garden'],[10,13,4],[8,12,6,'garden'],[-5,-2,4,'swing',4,0,'0'],[1,4,4,'garden']],
pools:[[-6,-1,.06,'water',1.51]],
nodes:[['seed',-6,5],['vine',3,5,'0'],['wheel',-8,1,'1'],['fire',11,5,'2'],['steam',4,1,'3']],
echo:['Su • Ağaç beni köklerinin altına çağırıyor.','Ateş • Kök Ana, ilk kıvılcımı saklayan sendin.','Köklerin arasından bir döküm kalıbı düştü.']},
{name:'Cüruf Ocağı',spawn:[-10,0],exit:[-8,6],relic:[13,4],
slabs:[[-13,-4,0],[-4,5,-.72],[5,11,0],[8,11,0,'lift',0,6,'12'],[12,15,4],[3,7,6],[-1,2,6,'bridge',-2,0,'3'],[-11,-4,6]],
pools:[[-4,5,0,'lava',.72]],box:[-8,0],
nodes:[['plate',-5,0],['heat',7,1,'0'],['wheel',-11,1,'1'],['steam',5,7,'12'],['charge',-9,7,'3']],
echo:['Ateş • Ağırlık kalıbın izine uyuyor.','Su • Ocak kızınca vanadaki su geri tepti.','Demirci bizi beklemiş. Kalıpta iki avuç izi var.']},
{name:'Kül Yürüyüşü',spawn:[8,5],exit:[-3,0],relic:[12,-1],
slabs:[[5,11,5],[-2,1,5,'swing',4,0,'0'],[-9,-3,5],[-12,-10,3,'rubble'],[-11,3,0],[3,9,-.8],[9,14,-1]],
pools:[[3,9,0,'lava',.8]],nodes:[['wheel',9,6],['charge',-7,6,'0'],['heat',-9,1,'1'],['steam',1,1,'2'],['wheel',11,0,'1']],
echo:['Su • Dökümcü zırhını soğutuyor.','Ateş • Kalbini körüğe zincirlemişler.','Zincir koptu. Kuzeyde bir buzul çatladı.']},
{name:'Çatlayan Göl',spawn:[0,5],exit:[11,0],relic:[-12,2],fall:[9,0],
slabs:[[-4,4,5,'ice'],[-10,-5,5,'brittle'],[5,10,5,'ice'],[-14,-11,2,'ice'],[-12,-7,0],[-7,5,-1.4],[5,13,0,'ice'],[-2,1,.02,'brittle']],
pools:[[-7,5,0,'water',1.4]],nodes:[['ice',-9,6],['wheel',8,6],['heat',-10,1,'1'],['fire',9,1,'0'],['steam',7,1,'23']],
echo:['Ateş • Gölde iki gölge, kıyıda tek ayak izi.','Su • Ayaz diğer izi buzun altına sakladı.','Buzu eritince kardeşlerin yeminini duyduk.']},
{name:'Kırağı Nöbeti',spawn:[-9,0],exit:[1,5],relic:[12,7],
slabs:[[-12,-6,0,'ice'],[-6,1,-1.3],[1,9,0],[6,9,0,'lift',0,5,'02'],[-7,5,5,'ice'],[-11,-8,5,'brittle'],[10,14,7,'brittle']],
pools:[[-6,1,.04,'water',1.34]],nodes:[['ice',-11,1],['wheel',5,1,'0'],['steam',-7,1,'1'],['ice',-9,6,'2'],['fire',3,6,'3']],
echo:['Su • Beni hatırlıyor.','Ateş • Ayaz kalbini buzla kaplamış.','Buzun içinde kum akıyor. Zaman tersine dönmüş.']},
{name:'Gölge Takvimi',spawn:[9,0],exit:[9,6],relic:[-12,5],box:[7,0],heavy:true,
slabs:[[2,13,0],[-5,2,-.48],[-11,-5,0],[-9,-6,0,'lift',0,6,'12'],[-14,-11,5],[-4,0,6],[1,5,6,'swing',1,0,'3'],[8,13,6]],
pools:[[-5,2,0,'sand',.48]],nodes:[['plate',3,0],['mirror',-8,1,'0'],['heat',11,1,'1'],['mirror',-2,7,'2'],['wheel',11,7,'3']],
echo:['Su • Taşın iki yanında da kulp var.','Ateş • Önce altın ışık, ardından mavi.','Güneş, kentin yandığı güne döndü.']},
{name:'Güneşin Borcu',spawn:[0,6],exit:[-1,0],relic:[-13,0],
slabs:[[-3,3,6],[-9,-6,6,'swing',2,0],[6,10,6],[-14,-9,0],[-9,-5,-.5],[-5,6,0],[6,11,0,'bridge',-2,0,'01']],
pools:[[-9,-5,0,'sand',.5]],nodes:[['mirror',-7,7],['wheel',9,7],['charge',-12,1,'01'],['mirror',4,1,'2']],
echo:['Ateş • İki gölge, aynı öğlen.','Su • Kum Saati zamanı durdurup şehri kurtardı.','Saat işlemeye başlayınca gök yarıldı.']},
{name:'Göğe Açılan Kapı',spawn:[-6,0],exit:[-7,11],relic:[12,8],
slabs:[[-10,0,0],[3,8,4,'garden'],[9,13,8,'garden'],[0,5,10,'garden'],[-5,-1,11,'swing',1,0,'2'],[-10,-6,11]],
pools:[],wind:[[-2,4,5,'0'],[6,11,9,'1'],[3,7,12,'2']],
nodes:[['turbine',-8,1],['heat',6,5,'0'],['turbine',11,9,'1'],['steam',2,11,'2'],['vine',-8,12,'3']],
echo:['Su • Kanatlara su taşıyorlar.','Ateş • Rüzgârı tersine çevirebiliriz.','Bulutlar açıldı. Fırtınanın içinde bir yuva var.']},
{name:'Fırtına Gözü',spawn:[0,0],exit:[0,7],relic:[-13,9],
slabs:[[-6,6,0],[-13,-8,4,'garden'],[8,13,4,'garden'],[-6,6,7,'garden'],[-15,-11,9,'garden']],
pools:[],wind:[[-10,-4,5,'0'],[4,10,5,'1'],[-12,-7,10,'2'],[6,10,8,'3']],
nodes:[['heat',-4,1],['turbine',4,1],['wheel',-11,5,'1'],['vine',11,5,'0'],['steam',0,8,'23']],
echo:['Ateş • Her yıldırımda aynı anı görüyorum.','Su • Şimşekkuş son yumurtasını ateşten korudu.','Yuvada bir yıldız parçası var. Altıncı ses bizim.']},
{name:'Kırık Yıldız',spawn:[0,0],exit:[0,10],relic:[13,6],
slabs:[[-3,3,0],[-10,-3,-1.5],[3,10,-.6],[-14,-10,0],[10,14,0],[-13,-10,0,'lift',0,6,'01'],[-9,-4,6,'ice'],[5,14,6,'garden'],[-4,4,10,'garden']],
pools:[[-10,-3,0,'water',1.5],[3,10,0,'lava',.6]],wind:[[10,14,7,'01'],[-6,7,11,'23',9]],
nodes:[['wheel',-12,1],['heat',12,1],['ice',-7,7,'01'],['turbine',9,7,'01'],['mirror',-2,11,'23'],['steam',2,11,'4']],
echo:['Su • Parçaları birleştirirsek yangın geri gelir mi?','Ateş • Onu tek başıma taşımaya çalışmıştım.','Bu kez yükü bölüştük. Mühür bizi içeri aldı.']},
{name:'Tek Kalp',spawn:[-10,6],exit:[0,0],relic:[12,8],
slabs:[[-13,-7,6],[-5,-2,6,'swing',4,0,'0'],[4,10,6,'ice'],[11,14,8],[-14,-10,0],[-10,-6,-1.2],[-6,6,0],[6,10,-.66],[10,14,0]],
pools:[[-10,-6,0,'water',1.2],[6,10,0,'lava',.66]],wind:[[-13,-10,7,'0'],[10,14,8,'1']],
nodes:[['steam',-9,7],['mirror',8,7,'0'],['seed',-12,1,'1'],['charge',12,1,'1'],['steam',0,1,'23']],
echo:['Ateş • İlk Kıvılcım hâlâ korkuyor.','Su • Onu söndürmeye gelmedik.','Altı muhafız kapıyı açtı. Şehrin üstüne ilk sıcak yağmur düştü.']}
];
levels.forEach((l,i)=>{l.world=i>>1;l.boss=!!(i%2)})
const type=s=>s.b?.hp>0?'hunt':'field'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),abs=Math.abs
function start(id,mode=0){
 const l=levels[id], [x,y]=l.spawn
 return {id,mode,t:0,p:[-1,1].map(d=>({x:x+d*.7,y,v:0,vy:0,face:d,on:-1,cd:0,cast:0,down:0,inv:0,signal:0,land:0,keys:0,grace:6,buffer:0,hang:0,haul:0})),
 n:l.nodes.map(()=>({done:false,bits:0,time:0})),ice:l.pools.map(()=>0),motion:l.slabs.map(()=>0),crack:l.slabs.map(()=>0),box:l.box&&{x:l.box[0],y:l.box[1],v:0,vy:0,on:-1},shots:[],events:[],secrets:0,deaths:0,rescues:0,won:false,stars:0}
}
const live=(s,link)=>!link||[...link].every(i=>s.n[i].done)
function terrain(s){
 const l=levels[s.id],a=l.slabs.map(([x,r,y,k,dx=0,dy=0],j)=>{
 const u=s.motion[j]
 return [x+dx*u,r+dx*u,y+dy*u,k,s.crack[j]>0]})
 l.pools.forEach(([x,r,y],j)=>a.push([x,r,y+.08,'frozen',!s.ice[j]]))
 return a
}
function burst(s,x,y,k){s.events.push({x,y,k,t:s.t})}
function hurt(s,p){
 if(p.inv||p.down)return
 p.down=[210,155,105][s.mode];p.v=p.vy=p.hang=p.haul=0;burst(s,p.x,p.y+1,'hurt')
}
const traits={vine:1,heat:1,ice:1,charge:1,fire:2,seed:2,wheel:2,turbine:2,steam:3,mirror:3}
function react(s,j,i){
 const l=levels[s.id], [k,x,y,link]=l.nodes[j],n=s.n[j]
 if(n.done||!live(s,link))return
 const need=traits[k]
 if(!need||!(need&(1<<i)))return
 if(k==='mirror'&&i!==Number(n.bits===1))return
 n.bits|=1<<i;n.time=[900,400,165][s.mode]
 if(n.bits===need){
 if(k==='steam')for(const p of s.p)if(abs(x-p.x)<1.6&&abs(y-p.y)<1.2)p.vy=8
 
 n.done=true;n.at=s.t;burst(s,x,y,k)
 if(k==='charge')s.crack.forEach((_,a)=>{if(l.slabs[a][3]==='rubble')s.crack[a]=1e9})
 }
}
function shoot(s,p,i,key){
 const angle=(key&128)?(key>>>8)*Math.PI/128:Math.atan2(!!(key&64)-!!(key&32),p.face)
 const dx=Math.cos(angle),dy=Math.sin(angle)
 if(abs(dx)>.01)p.face=Math.sign(dx)
 p.ax=dx;p.ay=dy;p.cd=i?21:25;p.cast=14
 s.shots.push({i,x:p.x+.35*dx,y:p.y+1+.3*dy,v:dx*13,vy:dy*13,life:67})
}
function advance(s,q,a){
 const l=levels[s.id],{i}=q
 if(--q.life<=0)return false
 for(let step=0;step<3;step++){
 q.x+=q.v/180;q.y+=q.vy/180
 const {x,y}=q
 if(i===2){
 for(const p of s.p)if(Math.hypot(p.x-x,p.y+.8-y)<.8){hurt(s,p);if(s.b?.style===2)p.cold=68;return false}
 }else{
 const other=s.shots.find(z=>z.i===1-i&&z.life>0&&Math.hypot(z.x-x,z.y-y)<.35)
 if(other){other.life=0;burst(s,x,y,'steam');for(const p of s.p)if(abs(p.x-x)<1.8&&abs(p.y-y)<2.3)p.vy=12;return false}
 if(hitBoss(s,q))return false
 for(let j=0;j<l.nodes.length;j++){
 const [k,u,v,link]=l.nodes[j]
 if(!s.n[j].done&&live(s,link)&&traits[k]&&Math.hypot(x-u,y-v)<.79){react(s,j,i);burst(s,x,y,i?'splash':'spark');return false}
 }
 for(let j=0;j<l.pools.length;j++){
 const [u,r,h,k,d]=l.pools[j]
 if(x>u&&x<r&&y<h+.19&&y>h-d&&k!=='sand'){
 if(!i&&k==='lava'&&!s.ice[j])continue
 s.ice[j]=i?[600,390,220][s.mode]:0;burst(s,x,h,i?(k==='lava'?'obsidian':'frost'):'steam');return false
 }
 }
 }
 if(a.some(([u,r,h,k,gone])=>!gone&&x>=u&&x<=r&&y<h&&y>h-.47)){burst(s,x,y,i===1?'splash':'spark');return false}
 }
 return true
}
function machines(s){
 const l=levels[s.id]
 l.slabs.forEach(([x,r,y,k,dx,dy,link],j)=>{
 if(s.crack[j]>0)s.crack[j]--
 if(!dx&&!dy)return
 const prev=s.motion[j]
 if(live(s,link)){
 const start=Math.max(0,...[...(link||'')].map(i=>s.n[i].at||0))
 s.motion[j]=k==='bridge'?Math.min(1,prev+.018):.5-.5*Math.cos((s.t-start)/(k==='swing'?32:56))
 }
 if(k==='lift')s.motion[j]=clamp((s.motion[j]-.07)/.86,0,1)
 const d=s.motion[j]-prev
 for(const p of [...s.p,s.box])if(p&&(p.on===j||(k==='lift'&&d>0&&p.on>=0&&abs(p.y-y-dy*prev)<.03&&p.x>x&&p.x<r))){p.x+=d*dx;p.y+=d*dy}
 })
 s.ice.forEach((n,j)=>{if(n){if(n===1)burst(s,l.pools[j][0],l.pools[j][2],'thaw');s.ice[j]--}})
 s.n.forEach((n,j)=>{
 if(n.time&&!--n.time&&!n.done)n.bits=0
 const [k,x,y,link]=l.nodes[j]
 if(k==='plate'&&!n.done&&live(s,link)&&[s.box,...s.p].some(p=>p&&p.on>=0&&abs(p.x-x)<.82&&abs(p.y-y)<.23&&(s.mode===0||p===s.box||!s.box))){
 n.at=s.t;n.done=true;burst(s,x,y,k)
 }
 })
}
function integrate(p,a,width,body){
 const old=p.y;p.x+=p.v/60;p.y+=p.vy/60;p.on=-1
 a.forEach(([x,r,h,k,gone],j)=>{
 if(gone||p.x+width<=x||p.x-width>=r)return
 if((old>=h-.001||(old>=h-.2&&p.vy>=-.41))&&p.y<=h&&p.vy<=0){if(p.vy<-5)p.land=10;p.y=h;p.on=j;p.vy=0}
 else if(!['lift','swing','bridge','garden','frozen'].includes(k)){
 const base=h-(k==='box'?1:.46)
 if(old+body<=base+.001&&p.y+body>=base&&p.vy>0){p.y=base-body;p.vy=0}
 else if(old<h-.01&&old+body>base+.01){
 if(p.x-p.v/60+width<=x+.001){p.x=x-width;p.v=0}
 else if(p.x-p.v/60-width>=r-.001){p.x=r+width;p.v=0}
 }
 }
 })
}
function cargo(s,a,keys){
 const b=s.box,l=levels[s.id]
 if(!b)return
 const hands=s.p.filter((p,i)=>!p.down&&abs(p.x-b.x)<1.48&&abs(p.y-b.y)<1.2&&(keys[i]&8))
 for(const p of s.p)p.carry=hands.includes(p)
 if(hands.length&&!b.held)burst(s,b.x,b.y,'carry')
 b.held=hands.length
 const strength=hands.length>=2||!l.heavy||!s.mode
 b.v+=(strength&&hands.length?hands.reduce((sum,p)=>sum+p.v,0)/hands.length-b.v:-b.v)*.24
 b.vy=hands.length===2?clamp((Math.min(...hands.map(p=>p.y))+.5-b.y)*10,-6,6):b.vy-.4
 integrate(b,a,.48,1)
 if(b.y<-8)Object.assign(b,{x:l.box[0],y:l.box[1],v:0,vy:0})
 a.push([b.x-.5,b.x+.5,b.y+1,'box'])
}
function move(s,p,i,key,a){
 const l=levels[s.id],mate=s.p[1-i],jump=key&4&&!(p.keys&4),dir=!!(key&2)-!!(key&1)
 p.keys=key;p.grip=!!(key&8)
 for(const k of ['cd','cast','signal','inv','cold','land','grace','buffer','haul'])if(p[k])p[k]--
 if(p.down){
 if(!--p.down){s.deaths++;const home=s.b?l.exit:l.spawn;p.x=home[0]+(i?1:-1)*.7;p.y=home[1];p.inv=100;p.on=-1}
 return
 }
 if(p.grip&&!mate.haul&&abs(mate.x-p.x)<1.85&&mate.y<p.y+.6&&mate.y>p.y-(3.5-s.mode*.5)&&(mate.down||mate.vy<-4||mate.hang)){
 if(mate.down)s.rescues++
 mate.down=mate.hang=0;mate.haul=28;mate.inv=100;burst(s,p.x,p.y,'rescue')
 }
 if(p.haul){p.v=clamp((mate.x-p.x)*6,-6,6);p.vy=(mate.y+.65-p.y)*7;integrate(p,a,.24,1.43);return}
 if(p.hang){
 if(jump){p.vy=9;p.v=p.face*3;p.hang=0}
 else if(dir===-p.face||key&64){p.hang=0;p.release=16}
 else return
 }
 if(p.release)p.release--
 
 const floor=a[p.on],slide=floor?.[3]==='ice'||floor?.[3]==='frozen'
 if(dir&&!(key&128))p.face=dir; if(key&16&&!p.cd)shoot(s,p,i,key)
 if(jump)p.buffer=8
 if(p.on>=0)p.grace=6
 const before=p.swim;p.swim=false
 for(let j=0;j<l.pools.length;j++){
 const [x,r,h,k,d]=l.pools[j]
 if(p.x<x||p.x>r||p.y>=h-.08||p.y<h-d-.15||s.ice[j])continue
 if(k==='sand')p.v-=.38
 else if((k==='water')!==!!i)hurt(s,p)
 else if(i){p.swim=true;p.v+=s.n.some((n,z)=>n.done&&l.nodes[z][0]==='wheel')?.24:-.12}
 }
 for(let j=0;j<l.nodes.length;j++){
 const [k,x,y,link]=l.nodes[j]
 if(k==='fire'&&i===1&&!s.n[j].done&&live(s,link)&&abs(x-p.x)<.56&&abs(y-p.y-1)<1)hurt(s,p)
 }
 if(p.swim&&abs(p.v)>1&&s.t%11===0)burst(s,p.x,p.y+1.32,'splash');if(p.swim!==!!before)burst(s,p.x,p.y+1,'splash')
 if(p.down)return
 p.v+=(dir*(p.cold?2:p.carry?3.4:p.swim?4.4:5.6)-p.v)*(slide?.045:p.on>=0?.45:.22)
 const boost=mate.grip&&!mate.down&&abs(mate.x-p.x)<1.18&&abs(mate.y-p.y)<1.6
 if(p.buffer&&(p.grace||p.swim||boost)){p.vy=boost?14:11;p.buffer=p.grace=0;p.on=-1}
 if(p.swim&&key&4)p.vy=Math.max(p.vy,5)
 if(l.wind?.some(([x,r,h,link,limit])=>(!limit||!s.n.every(n=>n.done)||p.y<=limit)&&p.x>x&&p.x<r&&p.y<h&&p.y>=-2&&live(s,link)))p.vy=Math.min(8,p.vy+1)
 p.vy=Math.max(-17,p.vy-(p.swim?.14:.4))
 integrate(p,a,.24,1.43)
 if(p.on>=0&&a[p.on][3]==='brittle'&&--s.crack[p.on]<-[100,50,24][s.mode]){s.crack[p.on]=180;burst(s,p.x,p.y,'thaw')}
 if(p.vy<0&&!p.release&&dir&&!p.swim)for(const [x,r,h,k,gone] of a){
 const delta=(dir>0?x-p.x:p.x-r)
 if(!gone&&delta>=.2&&delta<.37&&abs(h-p.y-1.3)<.18){p.hang=1;p.face=dir;p.v=p.vy=0;break}
 }
 if(p.land===10&&p.on>=0)burst(s,p.x,p.y,a[p.on][3]==='frozen'?'frost':'land')
 if(p.y<Math.min(-6,l.spawn[1]-7))hurt(s,p)
}
// Each exposed core changes polarity on impact. A warning locks the target
// before the attack, so moving after the cue always works.
function hitBoss(s,q){
 const b=s.b
 if(!b||!b.hp||b.age<55||Math.hypot(q.x-b.x,q.y-b.y)>.89)return false
 if(b.need===q.i&&!b.stun){
 b.hp--;b.stun=18;b.need^=1
 burst(s,b.x,b.y,b.hp?'shock':'charge')
 if(!b.hp){b.fall=s.t;s.shots.forEach(v=>{if(v.i===2)v.life=0})}
 }else burst(s,q.x,q.y,'spark')
 return true
}
function bossTick(s){
 const l=levels[s.id],w=l.world,[cx,cy]=l.exit
 if(!s.b){
 if(!s.p.every(p=>Math.abs(p.y-cy)<3&&Math.abs(p.x-cx)<8))return
 const max=[8,10,10,12,12,16][w]+s.mode*2
 s.b={x:cx,y:cy+2,max,hp:max,need:w%2,age:0,stun:0,wait:105,round:0,phase:0}
 }
 const b=s.b
 if(!b.hp){b.dead=s.t-b.fall>80;return}
 if(b.stun)b.stun--
 b.phase=Math.min(2,Math.floor((1-b.hp/b.max)*3))
 const t=++b.age/(53-b.phase*6),style=w===5?b.round%5:w
 b.style=style
 b.x=cx+[3,2,3.3,2.7,4][style]*Math.sin(t)
 b.y=cy+1.45+[.46,.37,1.36,.68,1.62][style]*Math.cos(t*1.65)
 if(style===4)b.y=Math.max(cy+1,b.y+1)
 if(b.wait>0){
 if(--b.wait===0){
 const v=s.p[(b.round+b.need)%2]
 b.tx=v.x+v.v*.16;b.ty=v.y;b.warn=62-s.mode*10-b.phase*6
 burst(s,b.tx,b.ty,'warning')
 }
 return
 }
 if(b.warn>0){
 if(!--b.warn){
 b.attack=30+b.phase*7
 burst(s,b.tx,b.ty,['vine','charge','frost','sand','bolt'][style])
 if(style===2||style===1||b.phase===2){
 const angle=Math.atan2(b.ty+.7-b.y,b.tx-b.x)
 for(let j=-b.phase;j<=b.phase;j++)s.shots.push({x:b.x,y:b.y,i:2,v:Math.cos(angle+j*.46)*6,vy:Math.sin(angle+j*.46)*6,life:150})
 }
 }
 return
 }
 if(style===4){b.x+=(b.tx-b.x)*Math.sin(Math.PI*b.attack/(30+b.phase*7));b.y=cy+1+abs(b.attack-15)*.1}
 for(const p of s.p){
 const dx=abs(p.x-b.tx),dy=p.y-b.ty
 if(style===3&&dx<5)p.v+=Math.sign(b.tx-p.x)*1.8
 if(style===4&&dx<5)p.v+=Math.sign(p.x-b.tx)*1.1
 if(style===2&&dx<2)p.cold=80
 if(dx<(style===1?2:1.04)&&dy>=-1&&dy<([1.6,.8,.46,6,8][style]))hurt(s,p)
 }
 if(!--b.attack){b.round++;b.wait=85-15*b.phase-s.mode*9}
}
function tick(s,keys){
 if(s.won)return
 s.t++;s.events=s.events.filter(e=>e.t>s.t-36)
 const l=levels[s.id]
 machines(s)
 const a=terrain(s)
 cargo(s,a,keys)
 s.p.forEach((p,i)=>move(s,p,i,keys[i],a))
 s.shots=s.shots.filter(q=>advance(s,q,a)).filter(q=>q.life>0)
 if(!s.secrets&&s.p.some(p=>!p.down&&Math.hypot(p.x-l.relic[0],p.y-l.relic[1])<1.1)){s.secrets=1;burst(s,...l.relic,'relic')}
 if(!s.n.every(n=>n.done))return
 if(l.boss)bossTick(s)
 if((!l.boss||s.b?.dead)&&s.p.every(p=>!p.down&&Math.hypot(p.x-l.exit[0],p.y-l.exit[1])<1.7)){
 s.won=true;s.stars=1+Number(!s.deaths)+s.secrets
 }
}
const api={levels,worlds,guardians,chronicle,start,tick,progress,type,terrain,live,traits}
if(typeof module!=='undefined')module.exports=api;else root.Temple=api
})(globalThis)
