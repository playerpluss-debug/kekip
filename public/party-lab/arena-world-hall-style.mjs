// Shared hand-built royal arcade trim, using a few reusable low-poly geometries.
export function createHallStyle(T,scene,{kind}){
 const geo=new Map(),mats=new Map();
 const material=(color,metal=0,glow=0)=>{const k=[color,metal,glow].join(':');if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,metalness:metal,roughness:.56,emissive:color,emissiveIntensity:glow}));return mats.get(k);};
 function rounded(w,h,d,r=.1){const k=[w,h,d,r].join(':');if(geo.has(k))return geo.get(k);const s=new T.Shape(),x=-w/2,y=-h/2;const R=Math.min(r,w/2-.001,h/2-.001);s.moveTo(x+R,y);s.lineTo(x+w-R,y);s.quadraticCurveTo(x+w,y,x+w,y+R);s.lineTo(x+w,y+h-R);s.quadraticCurveTo(x+w,y+h,x+w-R,y+h);s.lineTo(x+R,y+h);s.quadraticCurveTo(x,y+h,x,y+h-R);s.lineTo(x,y+R);s.quadraticCurveTo(x,y,x+R,y);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:3,steps:1});g.translate(0,0,-d/2);geo.set(k,g);return g;}
 function piece(parent,c,x,y,z,w,h,d,r=.08,metal=0,glow=0){const m=new T.Mesh(rounded(w,h,d,r),material(c,metal,glow));m.position.set(x,y,z);parent.add(m);return m;}
 const wallShift=['color','length'].includes(kind)?.48:0;
 const [body,trim,light]={
  timing:['#432535','#a76749','#ffd58d'],length:['#193a52','#417592','#81eaff'],
  color:['#163636','#357472','#91e4c8'],reflex:['#222638','#6e5163','#ffce85']
 }[kind];
 // Ornament stays behind the display; never changes signal color or silhouette.
 for(const x of [-8,-6.8,6.8,8]){piece(scene,body,x,3.1,-6.57+wallShift,.36,5.8,.26,.1);piece(scene,'#c3a179',x,5.85,-6.40+wallShift,.58,.20,.35,.06,.35);piece(scene,'#c3a179',x,.45,-6.40+wallShift,.58,.20,.35,.06,.35);}
 for(const x of [-7.4,7.4]){piece(scene,'#251b38',x,3.55,-6.19+wallShift,.68,1.6,.22,.2);piece(scene,light,x,3.55,-6.04+wallShift,.30,1.18,.09,.13,.05,.25);}
 piece(scene,'#c2a178',0,.19,-5.95,18,.10,.12,.03,.25);
 // Console fronts face the players; side accents remain muted during cues.
 function console(group,color){piece(group,body,0,.73,-.86,1.37,.76,.79,.15);piece(group,trim,0,1.14,-.86,1.55,.16,.94,.10);piece(group,light,0,1.20,-.86,1.44,.055,.88,.05,.3);piece(group,'#241b33',0,.72,-.445,1.10,.32,.045,.10);piece(group,color,0,.82,-.41,.84,.065,.035,.03,0,.22);for(const x of [-.56,.56])piece(group,'#ad8fbf',x,.63,-.40,.075,.28,.045,.025,.1);}
 const target=new T.Vector3(),motions=new WeakMap();
 function respond(group,actor,key,signal){
  const cap=group.userData.answerKey;
  if(!cap)return;
  let m=motions.get(group);
  if(!m||m.key!==key){m={key,signal:0,at:-Infinity};motions.set(group,m)}
  const now=performance.now();
  if(signal>m.signal)m.at=now;
  m.signal=signal;
  const weight=Math.sin(Math.PI*Math.min(1,(now-m.at)/460));
  cap.position.y=1.37-.11*weight;
  if(kind==='timing')cap.position.z=-.72+.24*weight;
  if(kind==='color')cap.rotation.y=Math.PI*.5*weight;
  if(kind==='length')cap.scale.x=1+.4*weight;
  if(actor?.reach){cap.getWorldPosition(target);target.y+=.08;actor.reach(target,weight)}
 }
 function answerKey(group,color,lever=false){
  const cap=piece(group,color,0,1.37,-.72,lever?.88:kind==='length'?1.08:.54,.15,lever?.18:kind==='length'?.24:.54,.065,.1,.23);
  if(lever)for(const x of [-.31,.31])piece(group,'#f7c679',x,1.29,-.74,.09,.23,.09,.025,.38);
  group.userData.answerKey=cap;
 }
 return {console,answerKey,respond,dispose(){geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}};
}
