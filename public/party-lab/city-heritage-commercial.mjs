/* Original solid 3D architecture: cream masonry, violet tile roofs, deep
   window reveals and trim reference the existing City premium shop/cafe.
   Both models keep the established footprint and +Z entry anchor. */
export function createHeritageCommercial(T,kind){
 const grocery=kind==='grocery',root=new T.Group();root.name=grocery?'KEKIP_Bakkal_Heritage_04':'KEKIP_Kasap_Heritage_04';
 const W=grocery?7.2:5.7,D=grocery?4.6:4.0,H=grocery?3.5:3.65,front=D/2,doorX=grocery?0:-1.55;
 const mat=(color,more={})=>new T.MeshStandardMaterial({color,roughness:.83,...more});
 const p={cream:mat(grocery?0xe8cbb0:0xe7c4bb),stone:mat(0xb99ba9),edge:mat(0xf2dec8),wood:mat(0x75505b),dark:mat(0x47354f),roof:mat(grocery?0x644b89:0x59416f),roof2:mat(grocery?0x8262a0:0x795580),roof3:mat(grocery?0x9475aa:0x99718d),sign:mat(grocery?0x58466d:0x64394d),accent:mat(grocery?0x748e6f:0xa65b68),glass:mat(0xc89155,{emissive:0xf5b46a,emissiveIntensity:.30,roughness:.38}),glassShade:mat(0x927977,{roughness:.36}),gold:mat(0xd2aa72,{metalness:.22}),leaf:mat(0x59794c),bloom:mat(0xc084bc),fruit:mat(grocery?0xc96746:0xb86a70),fruit2:mat(grocery?0xdab16b:0xe8b0a3)};
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8),cyl=new T.CylinderGeometry(1,1,1,12);
 const mesh=(geo,material,x,y,z,parent=root)=>{const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const box=(x,y,z,w,h,d,m,parent=root)=>{const o=mesh(cube,m,x,y,z,parent);o.scale.set(w,h,d);return o;};
 const ball=(x,y,z,w,h,d,m,parent=root)=>{const o=mesh(sphere,m,x,y,z,parent);o.scale.set(w,h,d);return o;};
 const group=(x,y,z,rot=0,parent=root)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rot;parent.add(g);return g;};
 const shape=(points,depth,material,x,y,z,parent=root)=>{const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();return mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),material,x,y,z,parent);};
 function arch(w,h){const r=w/2,rise=Math.min(r,h*.62),spring=h-rise;return [[-r,0],[r,0],[r,spring],...Array.from({length:25},(_,i)=>[r*Math.cos(Math.PI*i/24),spring+rise*Math.sin(Math.PI*i/24)]),[-r,0]];}
 function archPanel(x,y,z,w,h,ma,parent){return shape(arch(w,h),.07,ma,x,y,z,parent)}
 function window(x,y,z,w,h,parent=root,store=false){archPanel(x,y-.08,z,w+.24,h+.24,p.edge,parent);archPanel(x,y,z+.08,w,h,p.dark,parent);archPanel(x,y+.10,z+.16,w-.15,h-.18,p.glass,parent);
  box(x,y+h*.44,z+.25,w-.10,.065,.06,p.wood,parent);box(x,y+h*.48,z+.25,.065,h-.18,.06,p.wood,parent);
  box(x,y-.09,z+.15,w+.35,.15,.42,p.stone,parent);box(x,y-.015,z+.15,w+.40,.06,.45,p.edge,parent);
  if(store){for(let i=0;i<5;i++){const cx=x-w*.32+i*w*.16;ball(cx,y+.28,z+.25,.10,.10,.055,i%2?p.fruit:p.fruit2,parent);}box(x,y+.17,z+.27,w-.22,.045,.065,p.wood,parent);}
 }
 function lantern(x,y,z,parent=root){box(x,y,z,.10,.36,.15,p.dark,parent);box(x,y-.13,z+.12,.26,.29,.25,p.glass,parent);for(const dx of [-.13,.13])for(const dz of [0,.24])box(x+dx,y-.13,z+dz,.035,.32,.035,p.dark,parent);box(x,y+.05,z+.12,.34,.08,.34,p.dark,parent);box(x,y-.31,z+.12,.31,.08,.31,p.dark,parent);}
 function planter(x,y,z,w,parent=root){box(x,y,z,w,.25,.35,p.wood,parent);box(x,y+.13,z,w+.06,.07,.40,p.edge,parent);for(let i=0;i<Math.ceil(w*6);i++){const xx=x-w*.43+(i+.5)*w*.86/Math.ceil(w*6);ball(xx,y+.27,z,.16,.15,.15,p.leaf,parent);ball(xx,y+.39,z,.08,.09,.09,p.bloom,parent);}}
 function plaque(text,x,y,z,w,parent=root){box(x,y,z,w+.16,.55,.19,p.wood,parent);box(x,y,z+.12,w,.42,.11,p.sign,parent);if(typeof document!=='undefined'&&T.CanvasTexture){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.font='700 65px Georgia,serif';g.fillStyle='#ffe9ca';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,67);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;mesh(new T.PlaneGeometry(w*.92,.34),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}),x,y,z+.181,parent);}}
 function gable(cx,base,cz,half,rise,depth){shape([[-half,0],[half,0],[0,rise]],depth,p.cream,cx,base,cz-depth/2);const slope=Math.atan2(rise,half),len=Math.hypot(half,rise),rows=Math.ceil(len/.40),cols=Math.ceil(depth/.38);
  for(const side of [-1,1]){const a=box(cx+side*half/2,base+rise/2+.05,cz,len+.20,.19,depth+.40,p.roof);a.rotation.z=-side*slope;
   for(let r=0;r<rows;r++)for(let j=0;j<cols;j++){const u=(r+.5)/rows,v=(j+.5)/cols;const b=box(cx+side*u*half,base+(1-u)*rise+.17,cz+(v-.5)*(depth+.27),len/rows+.025,.13,(depth+.27)/cols-.012,(r*3+j*7)%13===0?p.roof3:(r+j)%4===0?p.roof:p.roof2);b.rotation.z=-side*slope;}
   for(const z of [cz-depth/2-.18,cz+depth/2+.18]){const b=box(cx+side*half/2,base+rise/2+.025,z,len+.19,.21,.16,p.dark);b.rotation.z=-side*slope;}
  }
  const ridge=mesh(cyl,p.roof3,cx,base+rise+.18,cz);ridge.rotation.x=Math.PI/2;ridge.scale.set(.14,depth+.43,.14);
 }
 // Foundation and deep masonry belt courses, in the same proportions as the premium city shop.
 box(0,.10,0,W+.46,.20,D+.42,p.stone);box(0,.25,0,W+.28,.13,D+.26,p.edge);
 box(0,H/2+.30,0,W,H,D,p.cream);box(0,.48,0,W+.08,.35,D+.08,p.stone);
 box(0,.69,0,W+.14,.11,D+.14,p.edge);box(0,H+.29,0,W+.22,.16,D+.22,p.wood);box(0,H+.42,0,W+.34,.12,D+.34,p.edge);
 for(const side of [-1,1])for(const end of [-1,1])for(let i=0;i<8;i++)box(side*(W/2-.015),.78+i*(H-.43)/8,end*(D/2-.015),.34,.24,.35,i%2?p.stone:p.edge);
 gable(0,H+.47,0,W/2+.22,grocery?1.45:1.60,D+.34);
 // Distinct silhouettes: grocery dormer, butcher tall gabled attic and chimney.
 const atticX=grocery?0:.58,atticW=grocery?2.0:1.5;
 const attic=group(atticX,H+.52,front+.18);
 shape([[-atticW/2,0],[atticW/2,0],[atticW/2,.72],[0,1.44],[-atticW/2,.72]],.47,p.cream,0,0,-.15,attic);
 for(const side of [-1,1]){const r=box(side*atticW/4,1.08,.05,Math.hypot(atticW/2,.72)+.13,.14,.75,p.roof,attic);r.rotation.z=-side*Math.atan2(.72,atticW/2);}
 window(0,.14,.34,.66,.62,attic);if(grocery)planter(0,.09,.62,.87,attic);
 const chimneyX=grocery?-W*.29:W*.30;box(chimneyX,H+1.18,-D*.23,.57,1.57,.63,p.stone);for(let i=0;i<5;i++)box(chimneyX,H+.56+i*.26,-D*.23,.63,.05,.69,p.edge);box(chimneyX,H+2.01,-D*.23,.79,.18,.82,p.wood);box(chimneyX,H+2.11,-D*.23,.45,.02,.49,p.dark);
 // Door exactly at existing local X; porch footprint stays clear.
 archPanel(doorX,.30,front+.02,1.55,2.54,p.edge,root);archPanel(doorX,.36,front+.12,1.30,2.37,p.dark,root);archPanel(doorX,.43,front+.21,1.10,2.20,p.accent,root);
 archPanel(doorX,1.38,front+.30,.78,1.10,p.glass,root);box(doorX,1.77,front+.42,.78,.065,.065,p.wood);box(doorX,1.81,front+.42,.06,.92,.06,p.wood);ball(doorX+.36,1.13,front+.42,.075,.075,.07,p.gold);
 box(doorX,.20,front+.34,1.72,.16,.55,p.edge);box(doorX,.08,front+.57,1.87,.12,.36,p.stone);
 lantern(doorX-.91,2.25,front+.16);lantern(doorX+.91,2.25,front+.16);
 const bays=grocery?[-2.25,2.25]:[.90,2.04];
 for(const [i,x] of bays.entries()){const w=grocery?1.80:1.02;window(x,.93,front+.025,w,1.45,root,true);if(grocery)planter(x,.80,front+.35,w*.78);else if(i===1)planter(x,.80,front+.35,w*.74);}
 const signX=grocery?0:.58;plaque(grocery?'BAKKAL':'KASAP',signX,2.99,front+.12,grocery?2.80:2.54);
 // Tailored canopy only on storefront bays. No oversized flat shopfront.
 for(const x of bays){const w=grocery?2.05:1.18;for(let i=0;i<6;i++){const b=box(x-w/2+(i+.5)*w/6,2.63,front+.38,w/6+.012,.08,.66,i%2?p.accent:p.edge);b.rotation.x=.23;box(x-w/2+(i+.5)*w/6,2.47,front+.68,w/6+.008,.15,.06,i%2?p.accent:p.edge);}}
 // Four complete, inhabited faces, with shadow recess and dimensional trim.
 for(const side of [-1,1]){const face=group(side*W/2,0,0,side*Math.PI/2);for(const z of [-D*.26,D*.26]){window(z,.97,.025,1.13,1.57,face);planter(z,.83,.35,.90,face);}lantern(0,2.42,.06,face);}
 const rear=group(0,0,-D/2,Math.PI);for(const x of [-W*.27,W*.27]){window(x,.95,.025,1.4,1.55,rear);planter(x,.81,.35,1.15,rear);}
 const displayX=grocery?-2.23:2.05;box(displayX,.36,front+.30,grocery?1.38:.83,.42,.56,p.wood);for(let i=0;i<4;i++)ball(displayX+(i-1.5)*(grocery?.25:.16),.65,front+.32,.12,.11,.12,i%2?p.fruit:p.fruit2);
 root.userData={front:'+Z',concept:2,version:'1.0-heritage',entry:{x:doorX,z:grocery?3.02:2.8},footprint:grocery?{width:8.1,depth:5.9}:{width:6.4,depth:5.0}};
 return root;
}
