// Büyülü Krallık — isolated visual prototype; no economic rules.
export const districts=Object.freeze([
 ['lavanta','Lavanta Sokakları','#ae73dc'],['gul','Gül Bahçeleri','#df83a8'],
 ['ay','Ay Gölü Evleri','#68bde8'],['orman','Büyülü Orman Mahallesi','#65b68d'],
 ['kristal','Kristal Geçit','#8e9de9'],['safak','Şafak Tepeleri','#e7a45d'],
 ['kraliyet','Kraliyet Caddesi','#d9bf72'],['yildiz','Yıldız Avlusu','#b18ae9']
].map(([id,name,color])=>Object.freeze({id,name,color})));
const P=(group,n)=>({type:'property',group,name:districts.find(d=>d.id===group).name+' '+['I','II','III'][n-1]});
const S=(type,name)=>({type,name,group:null});
const entries=[
 S('start','Kraliyet Kapısı'),P('lavanta',1),S('chance','Peri Şansı'),P('lavanta',2),S('income','Altın Pınarı'),P('lavanta',3),S('bridge','Ay Köprüsü'),
 P('gul',1),S('treasure','Hazine Sandığı'),P('gul',2),S('shop','Seyyar Pazar'),P('gul',3),S('rest','Dinlenme Bahçesi'),
 P('ay',1),S('chance','Kader Kartı'),P('ay',2),S('bridge','Gümüş Köprü'),P('ay',3),
 P('orman',1),S('tax','Sarmaşık Tuzağı'),P('orman',2),S('income','Peri Çeşmesi'),P('orman',3),S('bonus','Kraliyet Meydanı'),
 P('kristal',1),S('chance','Şans Kristali'),P('kristal',2),S('shop','Tüccar Arabası'),P('kristal',3),S('rest','Güvenli Alan'),
 P('safak',1),S('treasure','Hazine Pınarı'),P('safak',2),S('chance','Kader Kartı'),P('safak',3),
 P('kraliyet',1),S('bonus','Taç Bonusu'),P('kraliyet',2),S('tax','Saray Harcı'),P('kraliyet',3),
 P('yildiz',1),S('portal','Göksel Kapı'),P('yildiz',2),P('yildiz',3)
];
// Even arc-length spacing on an organic closed oval. Coordinates are in world units.
export const routePoint=t=>{const a=t*2*Math.PI;const r=1+.045*Math.sin(3*a)+.026*Math.cos(5*a);return {x:29*r*Math.sin(a),z:22*r*Math.cos(a)};};
const samples=[{t:0,d:0,...routePoint(0)}];for(let i=1;i<=4096;i++){const p=routePoint(i/4096),last=samples.at(-1);samples.push({t:i/4096,d:last.d+Math.hypot(p.x-last.x,p.z-last.z),...p});}
const length=samples.at(-1).d;
function sample(d){let lo=0,hi=samples.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(samples[mid].d<d)lo=mid;else hi=mid;}const a=samples[lo],b=samples[hi];return routePoint(a.t+(b.t-a.t)*(d-a.d)/(b.d-a.d));}
export const nodes=Object.freeze(entries.map((e,i)=>{const p=sample(i*length/entries.length),prev=sample(((i*length/entries.length)-.08+length)%length),next=sample((i*length/entries.length+.08)%length);const dx=next.x-prev.x,dz=next.z-prev.z,l=Math.hypot(dx,dz);const normal={x:-dz/l,z:dx/l};return Object.freeze({...e,id:i+1,next:(i+1)%entries.length+1,x:p.x,z:p.z,y:.34,yaw:Math.atan2(dx,dz),plot:e.group?Object.freeze({x:p.x+normal.x*4.8,z:p.z+normal.z*4.8,y:.12,width:3.05,depth:4.0}):null});}));
export const mapMeta=Object.freeze({id:'enchanted-kingdom',revision:'blockout-01',count:nodes.length,properties:nodes.filter(n=>n.type==='property').length,route:'single-loop',economy:false});
