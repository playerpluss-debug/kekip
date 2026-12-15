// City units, +Z shop front. East-facing rotation maps local -X to street +Y.
export function marketHouse(T,kind,night=false){
 const green=kind==='grocery',W=green?8.1:8.25,D=green?5.75:6.48,F=D/2,H=3.74,door=green?0:-1.55;
 const root=new T.Group(),cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,8),mats=new Map();
 const dark=0x442441,oak=0x87444a,honey=0xd58148,ivory=0xffe2b6,gold=0xffba54,
 accent=green?0x378465:0xb33657,deep=green?0x185452:0x712042,slate=0x64426e;
 function group(parent,x,y,z,r=0){const a=new T.Group();a.position.set(x,y,z);a.rotation.y=r;parent.add(a);return a}
 function mesh(p,g,x,y,z,c){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.78,...(c===0xffa633?{emissive:0xff891c,emissiveIntensity:night?2.25:.55}:{})}));
  const o=new T.Mesh(g,mats.get(c));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;
 }
 function box(p,x,y,z,w,h,d,c){const a=mesh(p,cube,x,y,z,c);a.scale.set(w,h,d);return a}
 function oval(p,x,y,z,w,h,d,c){const a=mesh(p,sphere,x,y,z,c);a.scale.set(w,h,d);return a}
 function panel(p,x,y,z,w,h,c){
  const s=new T.Shape(),r=w/2,u=h-Math.min(h*.47,r);
  s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,u);s.absellipse(0,u,r,h-u,0,Math.PI,false);s.closePath();
  mesh(p,new T.ExtrudeGeometry(s,{depth:.08,bevelSize:.015,bevelThickness:.015,bevelSegments:2}),x,y,z,c)
 }
 function flowers(p,x,y,z,w){
  box(p,x,y,z,w,.25,.34,oak);box(p,x,y+.115,z,w+.08,.07,.4,honey);
  for(let i=0;i<w*7;i++){
   const u=x-w/2+.09+i*.143,v=y+.20+.06*Math.sin(i*7);
   oval(p,u,v,z+.08,.15,.14,.17,i%2?0x579038:0x86b733);
   oval(p,u,v+.08,z+.215,.071,.075,.064,[0xf784dd,0xab46d2,0xffd75d][i%3]);
  }
 }
 function windowBay(p,x,y,z,w,h){
  for(const [i,c] of [ivory,dark,honey,0xffa633].entries())panel(p,x,y+i*.068,z+i*.077,w-i*.146,h-i*.135,c);
  box(p,x,y+h*.49,z+.35,.066,h-.41,.07,oak);box(p,x,y+h*.56,z+.35,w-.34,.07,.07,oak);
  box(p,x,y+.04,z+.16,w+.16,.12,.46,dark);
 }
 function lamp(p,x,y,z){
  box(p,x,y+.21,z,.1,.1,.48,dark);
  for(const i of [-1,1])box(p,x,y+i*.21,z+.19,.37,.085,.36,dark);
  box(p,x,y,z+.19,.28,.36,.26,0xffa633);
  for(const i of [-1,1])box(p,x+i*.13,y,z+.325,.035,.4,.04,oak);
  oval(p,x,y-.29,z+.19,.06,.10,.06,gold);
 }
 function roof(p,w,d,y,rise){
  const half=d/2+.29,len=Math.hypot(half,rise),a=Math.atan2(rise,half);
  for(const sign of [-1,1]){
   const slope=group(p,0,y+rise/2,sign*half/2);
   slope.rotation.x=sign*a;
   box(slope,0,0,0,w+.61,.22,len+.1,0x431c53);
   const rows=Math.ceil(len/.49),cols=Math.ceil(w/.68),step=(w+.52)/cols;
   for(let j=0;j<rows;j++)for(let i=0;i<cols+(j%2);i++){
    const cut=j%2&&(i===0||i===cols),x=-((cols-1+j%2)*step)/2+i*step+(cut?(i===0?1:-1)*step/4:0);
    const tile=box(slope,x,.132,sign*(j-(rows-1)/2)*len/rows,step*(cut?.5:1)-.015,.099,len/rows+.052,
    (green?[0x7e369b,0x9244ab,0x8239a2,0x733291]:[0x682977,0x863182,0x792478,0x923787])[(i*7+j*3+i*j)%4]);
    tile.rotation.x=-sign*.112;
   }
   for(const end of [-1,1])box(slope,end*(w/2+.28),.074,0,.145,.31,len+.13,0x55215f);
  }
  for(let i=0;i<Math.ceil(w+.56);i++){
   const n=Math.ceil(w+.56),s=(w+.56)/n;
   const cap=mesh(p,new T.CylinderGeometry(.185,.185,s-.01,10),s*(i-(n-1)/2),y+rise+.13,0,0x8c3a9c);cap.rotation.z=Math.PI/2;
  }
 }
 const rise=green?1.91:2.23;
 box(root,0,H/2,0,W,H,D,green?0xf1bd8d:0xeab0a0);
 for(let j=0;j<2;j++){
  for(let i=0;i<10;i++)box(root,(i-4.5)*W/10,.133+j*.255,0,W/10-.017,.24,D+.13,j?0xb58286:slate);
  for(let i=0;i<7;i++)box(root,0,.133+j*.255,(i-3)*D/7,W+.13,.24,D/7-.018,j?0xb58286:slate);
 }
 for(const x of [-1,1])for(const z of [-1,1])box(root,x*W/2,H/2,z*F,.22,H,.22,oak);
 for(const y of [.56,H-.27,H])box(root,0,y,0,W+.22,.16,D+.22,y===H?dark:oak);
 for(const side of [-1,1]){
  const p=group(root,side*W/2,0,0,side*Math.PI/2);
  const triangle=new T.Shape();triangle.moveTo(-F,0);triangle.lineTo(F,0);triangle.lineTo(0,rise);triangle.closePath();
  mesh(p,new T.ExtrudeGeometry(triangle,{depth:.06,bevelEnabled:false}),0,H,-.05,oak);
  for(let j=-4;j<=4;j++)box(p,j*.46,H+.41,0,.105,.82,.13,honey).scale.y=Math.max(.15,rise*(1-Math.abs(j)*.46/F)*.68);
  for(const x of [-F*.47,F*.47]){windowBay(p,x,1,.02,1.54,1.95);flowers(p,x,.92,.38,1.65)}
  windowBay(p,0,H+.07,.12,1.05,1.12);flowers(p,0,H+.07,.44,1.2);
  lamp(p,0,2.36,.19);
 }
 roof(root,W,D,H,rise);
 if(green){
  // A seed merchant's dormer with a planted sill.
  const loft=group(root,2.09,H+.26,F-.77);
  box(loft,0,.56,-.52,1.81,1.20,1.41,oak);
  const pediment=new T.Shape();pediment.moveTo(-.91,0);pediment.lineTo(.91,0);pediment.lineTo(0,.76);pediment.closePath();
  mesh(loft,new T.ExtrudeGeometry(pediment,{depth:1.38,bevelEnabled:false}),0,1.12,-1.19,honey);
  for(const s of [-1,1]){const a=box(loft,s*.53,1.49,-.52,1.46,.16,1.94,0x61256e);a.rotation.z=-s*.68}
  windowBay(loft,0,.16,.21,1.12,1.25);flowers(loft,0,.18,.58,1.52);
 }
 const stack=group(root,green?-2.73:2.41,H,-.82);
 box(stack,0,1.45,0,.78,2.9,.79,0xa3768c);
 for(let i=0;i<5;i++)box(stack,0,1.69+i*.26,0,.81,.033,.82,slate);
 box(stack,0,2.89,0,.99,.22,1,0xd5a1a4);box(stack,0,3.01,0,.62,.03,.62,dark);
 const p=group(root,0,0,F);
 for(const x of [door-.94,door+.94]){box(p,x,1.83,.09,.16,3.28,.21,oak);lamp(p,x,2.17,.27)}
 panel(p,door,.15,.1,1.78,2.84,dark);panel(p,door,.21,.2,1.52,2.64,honey);panel(p,door,.25,.31,1.38,2.5,oak);
 panel(p,door,1.27,.405,1.1,1.27,0xffa633);box(p,door,1.89,.51,.066,1.26,.07,dark);box(p,door,1.96,.51,1.15,.07,.07,dark);
 for(let i=-2;i<=2;i++)box(p,door+i*.249,.73,.41,.22,.79,.08,i%2?honey:0xb66038);
 oval(p,door+.51,1.12,.55,.079,.079,.079,gold);
 const run=(green?4.2:2.95/.65)-F;
 for(let i=0;i<3;i++)box(p,door,.045+.094*i,run*(3-i)/6,2.01-.11*i,.102,run*(3-i)/3,i===1?0xb4869a:0xe4b694);
 for(const [x,w] of green?[[-2.54,2.31],[2.54,2.31]]:[[-3.27,1.05],[1.74,3.72]]){
  if(w>3)for(const i of [-1,1])windowBay(p,x+i*.91,.91,0,1.78,1.98);else windowBay(p,x,.91,0,w,1.98);
  const n=w>3?11:7;
  for(let i=0;i<n;i++){
   const dx=x+(i-(n-1)/2)*(w+.32)/n,col=i%2?ivory:accent;
   box(p,dx,2.95,.52,(w+.32)/n,.125,1.08,col).rotation.x=.38;
   oval(p,dx,2.71,1.014,(w+.32)/n*.51,.177,.068,col);
  }
  if(green){
   box(p,x,.54,.51,w,.62,.82,oak);
   for(let j=0;j<3;j++)box(p,x,.33+j*.215,.946,w,.156,.075,honey);
   for(let j=-3;j<=3;j++)for(let k=0;k<3;k++)oval(p,x+j*.30,.93+(.11*(2-k)),.35+k*.224,.15,.16,.144,[0xf25236,0xffb229,0x85b535][Math.floor((j+3)*3/7)]);
  }else flowers(p,x,.84,.46,w);
 }
 const plaque=group(p,green?0:.76,3.21,.47);
 for(const [i,c] of [dark,gold,deep].entries())panel(plaque,0,i*.065,i*.089,3.76-i*.16,1.55-i*.14,c);
 if(globalThis.document){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff4cf';ctx.textAlign='center';ctx.font='bold 50px Georgia';ctx.fillText('K E K I P',384,73);
  ctx.font='900 146px Georgia';ctx.fillText(green?'BAKKAL':'KASAP',384,212,713);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const name=new T.Mesh(new T.PlaneGeometry(3.3,1.1),new T.MeshBasicMaterial({map,transparent:true}));name.position.set(0,.72,.29);plaque.add(name);
 }
 for(const sign of [-1,1]){oval(plaque,sign*1.63,.48,.32,.062,.062,.062,gold);flowers(p,sign*3.19,3.48,.24,1.39)}
 if(!green){
  // Ceramic fish on an oval brass shop seal.
  const badge=group(p,2.93,1.83,.49);
  oval(badge,0,0,0,.58,.51,.09,gold);oval(badge,0,0,.05,.53,.46,.09,deep);
  oval(badge,-.05,0,.14,.306,.155,.048,ivory);box(badge,.256,0,.15,.19,.19,.06,ivory).rotation.z=.78;oval(badge,-.21,.035,.197,.033,.033,.025,dark);
 }
 root.userData={front:'+Z',entry:{x:door,z:F+run},footprint:{width:W,depth:D}};
 return root;
}
