// Reusable visual property models. No ownership, prices or gameplay rules.
export const buildingLevels=Object.freeze(['Arsa','Ev','Villa','Malikâne']);
export const districtStyles=Object.freeze({
 lavanta:{wall:'#f1d8c6',roof:'#8860bc',trim:'#d7b7eb',detail:'flowers'},
 gul:{wall:'#f8d7da',roof:'#b95e91',trim:'#f5b4c7',detail:'flowers'},
 ay:{wall:'#e1edf3',roof:'#527fae',trim:'#a3c8e5',detail:'lantern'},
 orman:{wall:'#d8bf9e',roof:'#477b61',trim:'#947052',detail:'timber'},
 kristal:{wall:'#c6cde8',roof:'#7772b9',trim:'#b4cbfa',detail:'crystal'},
 safak:{wall:'#f3dfad',roof:'#bc8055',trim:'#e6b879',detail:'timber'},
 kraliyet:{wall:'#f4e4bf',roof:'#725097',trim:'#dbb46f',detail:'royal'},
 yildiz:{wall:'#dcd0ef',roof:'#514787',trim:'#d8b5e8',detail:'star'}
});
export function createKingdomArchitecture(T){
 const cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,12),gem=new T.OctahedronGeometry(1,0),ball=new T.IcosahedronGeometry(1,1);
 const sh=new T.Shape();sh.moveTo(-.5,0);sh.lineTo(0,1);sh.lineTo(.5,0);sh.closePath();const gable=new T.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});gable.translate(0,0,-.5);
 const mats=new Map();function material(c,e=0){const k=c+':'+e;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.76,emissive:e?c:0,emissiveIntensity:e}));return mats.get(k);}
 function add(parent,g,c,x,y,z,w,h,d,ry=0,rz=0,e=0){const o=new T.Mesh(g,material(c,e));o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,ry,rz);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 const B=(p,c,x,y,z,w,h,d)=>add(p,cube,c,x,y,z,w,h,d);
 function window(p,x,y,z,w=.29,h=.39){B(p,'#805c78',x,y,z,w+.10,h+.10,.055);add(p,cube,'#ffdda0',x,y,z+.035,w,h,.04,0,0,.85);B(p,'#d9a982',x,y,z+.065,.035,h,.022);B(p,'#d9a982',x,y,z+.065,w,.035,.022);}
 function body(p,s,x,z,w,d,h,roofH,base=0){
  B(p,s.wall,x,base+h/2,z,w,h,d);B(p,s.trim,x,base+.08,z,w+.07,.16,d+.07);
  add(p,gable,s.roof,x,base+h-.025,z,w+.20,roofH,d+.22);
  B(p,s.trim,x,base+h-.025,z,w+.22,.075,d+.24);
  B(p,s.trim,x,base+h+roofH-.025,z,.085,.085,d+.30);
  const slope=Math.atan2(roofH,(w+.20)/2),length=Math.hypot(roofH,(w+.20)/2);
  for(const end of [-1,1])for(const side of [-1,1])add(p,cube,s.trim,x+side*(w+.20)/4,base+h+roofH*.5-.015,z+end*(d+.25)/2,length,.073,.065,0,-side*slope);
  for(const side of [-1,1]){const g=new T.Group();g.position.set(x+side*(w/2+.025),base+h*.60,z);g.rotation.y=side*Math.PI/2;p.add(g);window(g,0,0,0,.30,.40);}
  B(p,s.trim,x,base+.11,z+d/2+.025,w+.05,.13,.07);
  for(const sign of [-1,1])B(p,s.trim,x+sign*(w/2-.055),base+h/2,z+d/2+.025,.10,h,.07);
 }
 function details(p,s,level){
  const z=.86;for(const x of [-1.02,1.02]){
   if(s.detail==='flowers'){B(p,'#9c765f',x,.13,z+.25,.34,.22,.29);for(let i=0;i<3;i++)add(p,ball,i%2?'#dba9e8':'#b273bd',x+(i-1)*.10,.32,z+.25,.11,.12,.11);}
   else if(s.detail==='crystal')add(p,gem,'#9dcaff',x,.30,z+.22,.17,.34,.17,0,.15,.15);
   else if(s.detail==='lantern'||s.detail==='royal'||s.detail==='star'){B(p,s.trim,x,.47,z+.25,.07,.85,.07);add(p,cube,'#ffdb91',x,.95,z+.25,.18,.22,.18,0,0,.8);}
  }
  if(s.detail==='timber'){for(const x of [-.49,.49])add(p,cube,s.trim,x,.77,.83,.07,1.1,.06,0,x>0?.40:-.40);}
  if(s.detail==='star')add(p,gem,'#e7c2fb',0,level===3?3.1:level===2?2.42:1.9,.13,.13,.22,.13,0,0,.3);
 }
 function property(level,group){
  if(!Number.isInteger(level)||level<0||level>3)throw Error('Invalid visual building level');
  const p=new T.Group();p.name=buildingLevels[level]+' · '+group;p.userData.level=level;
  const s=districtStyles[group]||districtStyles.lavanta;if(level===0)return p;
  B(p,'#c8b6ae',0,.08,0,2.62,.16,2.86);
  if(level===1){
   body(p,s,0,-.22,1.72,1.58,1.20,.74,.16);B(p,'#6f4a63',0,.54,.60,.38,.76,.08);
   for(const x of [-.55,.55])window(p,x,.91,.60,.28,.39);
   B(p,s.trim,.53,1.86,-.46,.22,.65,.22);B(p,'#96758e',.53,2.21,-.46,.31,.10,.31);
   window(p,0,1.64,.68,.19,.23);B(p,s.trim,0,1.81,.71,.29,.05,.08);
  }else if(level===2){
   body(p,s,0,-.24,2.12,1.82,1.72,.72,.16);
   B(p,s.trim,0,1.06,.69,2.15,.09,.075);B(p,'#75506b',0,.56,.69,.42,.80,.075);
   for(const x of [-.68,.68]){window(p,x,.77,.69);window(p,x,1.50,.69);}
   B(p,s.trim,0,.26,.99,1.24,.18,.48);for(const x of [-.52,.52])B(p,s.trim,x,.82,1.12,.10,1.12,.10);B(p,s.roof,0,1.40,1.02,1.28,.13,.55);
  }else{
   body(p,s,0,-.24,1.58,1.84,2.24,.78,.16);
   for(const x of [-.99,.99]){add(p,cyl,s.wall,x,1.12,-.25,.31,1.92,.31);add(p,cyl,s.trim,x,2.08,-.25,.36,.16,.36);add(p,cone,s.roof,x,2.50,-.25,.46,.76,.46);add(p,gem,s.trim,x,2.93,-.25,.09,.15,.09);}
   B(p,'#75506b',0,.70,.72,.50,1.08,.09);B(p,s.trim,0,.16,1.01,1.2,.22,.50);
   for(const x of [-.46,.46]){window(p,x,1.36,.72,.24,.40);window(p,x,1.98,.72,.24,.36);}
   B(p,s.trim,0,1.64,.75,1.55,.09,.10);
  }
  details(p,s,level);return p;
 }
 function landmark(group){
  const p=new T.Group(),s=districtStyles[group]||districtStyles.lavanta;let rotor=null;
  if(group==='kristal'){
   for(let j=0;j<9;j++){const a=j*2.399,r=j===0?0:.4+(j%3)*.34,h=j===0?3.1:1.3+(j%3)*.42,x=Math.cos(a)*r,z=Math.sin(a)*r;add(p,ball,'#777998',x,.35,z,.63,.48,.60,a);add(p,gem,['#87a6ed','#b3a0ed','#d0e5ff'][j%3],x,h*.48,z,.31,h*.54,.35,a,.12,.22);}
  }else if(group==='safak'){
   add(p,cyl,s.wall,0,1.12,0,.52,2.05,.52);add(p,cyl,s.trim,0,.14,0,.72,.28,.72);add(p,cone,s.roof,0,2.40,0,.69,.84,.69);B(p,'#815974',0,.49,.51,.26,.72,.07);window(p,0,1.45,.51,.25,.35);
   rotor=new T.Group();rotor.position.set(0,1.83,.69);p.add(rotor);for(let i=0;i<4;i++){const a=i*Math.PI/2;add(rotor,cube,'#a18166',Math.sin(a)*.64,Math.cos(a)*.64,0,.12,1.29,.10,0,-a);add(rotor,cube,'#e9d8b7',Math.sin(a)*.94,Math.cos(a)*.94,.04,.36,.58,.06,0,-a);}add(rotor,ball,s.trim,0,0,.13,.18,.18,.11);
  }else if(group==='ay'){
   add(p,cyl,'#b7c3dc',0,.16,0,.66,.32,.66);add(p,cyl,s.wall,0,1.24,0,.36,1.88,.36);
   for(let i=0;i<3;i++)add(p,cyl,s.roof,0,.6+i*.63,0,.375,.18,.375);
   add(p,cyl,s.trim,0,2.27,0,.56,.19,.56);add(p,cyl,'#ffe2a4',0,2.53,0,.32,.42,.32,0,0,.85);add(p,cone,s.roof,0,2.91,0,.65,.55,.65);
   for(let j=0;j<6;j++){const a=j*Math.PI/3;B(p,s.roof,Math.cos(a)*.40,2.50,Math.sin(a)*.40,.07,.46,.07);}
   B(p,'#72516d',0,.43,.36,.26,.65,.07);
  }else{
   p.add(property(group==='kraliyet'||group==='yildiz'?3:group==='gul'?2:1,group));
  }
  p.name='Bölge simgesi · '+group;return {root:p,rotor};
 }
 return {property,landmark};
}
