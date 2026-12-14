/* KEKIP Bakkal — approved reference 2. Original procedural 3D geometry.
   Front +Z, centered doorway. Four sides, no external texture or paid asset. */
export function createGroceryExterior(T){
 const root=new T.Group();root.name='KEKIP_Grocery_Exterior_01';
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.76,...extra});
 const m={wall:mat(0xf0cfbf),stone:mat(0xdcbac6),stone2:mat(0xb58da9),wood:mat(0x9b603c),wood2:mat(0x62372e),wood3:mat(0xc68b50),purple:mat(0x7c3da9),roof:mat(0x64318e),roof2:mat(0x8248b7),roof3:mat(0x9558c4),dark:mat(0x38243d),gold:mat(0xd5a15d,{metalness:.3}),cream:mat(0xffe6d4),glass:mat(0xffbf65,{emissive:0xff9f36,emissiveIntensity:.5}),jar:mat(0xe7a85c),red:mat(0xd85243),green:mat(0x83a943),leaf:mat(0x4e793d),yellow:mat(0xf4c64a),orange:mat(0xf28b38),bread:mat(0xd79a45),white:mat(0xf9efe3),flower:mat(0xb95fd5),flower2:mat(0xed9ae2)};
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,8),cyl=new T.CylinderGeometry(1,1,1,16);
 function mesh(g,material,x,y,z,p=root){const o=new T.Mesh(g,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function box(x,y,z,w,h,d,material,p=root){const o=mesh(cube,material,x,y,z,p);o.scale.set(w,h,d);return o;}
 function ball(x,y,z,w,h,d,material,p=root){const o=mesh(sphere,material,x,y,z,p);o.scale.set(w,h,d);return o;}
 function cylinder(x,y,z,r,h,material,p=root){const o=mesh(cyl,material,x,y,z,p);o.scale.set(r,h,r);return o;}
 function group(x,y,z,rot=0,p=root){const o=new T.Group();o.position.set(x,y,z);o.rotation.y=rot;p.add(o);return o;}
 function arch(x,y,z,w,h,depth,material,p=root){const s=new T.Shape(),r=w/2,rise=Math.min(r,h*.68),spring=h-rise;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,spring);for(let i=1;i<=32;i++){const a=i*Math.PI/32;s.lineTo(r*Math.cos(a),spring+rise*Math.sin(a));}s.closePath();return mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2}),material,x,y,z,p);}
 const tileShape=new T.Shape();tileShape.moveTo(-.44,-.44);tileShape.lineTo(.44,-.44);tileShape.lineTo(.44,.44);tileShape.lineTo(-.44,.44);tileShape.closePath();
 const tileGeo=new T.ExtrudeGeometry(tileShape,{depth:.8,bevelEnabled:true,bevelSize:.055,bevelThickness:.10,bevelSegments:2,steps:1});tileGeo.translate(0,0,-.4);
 // A barrel-vault silhouette, not the butcher's pitched roof.
 function barrelRoof(cx,cy,cz,half,rise,depth,rows,cols){
  const profile=[];for(let i=0;i<=40;i++){const a=i*Math.PI/40;profile.push([half*Math.cos(a),rise*Math.sin(a)]);}
  const s=new T.Shape();s.moveTo(-half,0);s.lineTo(half,0);for(const q of profile)s.lineTo(...q);s.closePath();
  mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),m.roof,cx,cy,cz-depth/2);
  for(let i=0;i<rows;i++){const a=(i+.5)*Math.PI/rows,dx=-half*Math.sin(a),dy=rise*Math.cos(a),rot=Math.atan2(dy,dx)-Math.PI;const len=Math.hypot(dx,dy)*Math.PI/rows;
   for(let j=0;j<cols;j++){const z=cz-depth/2+(j+.5)*depth/cols;
    const q=mesh(tileGeo,(i*7+j*3)%13===0?m.roof3:(i+j)%5===0?m.roof:m.roof2,cx+half*Math.cos(a),cy+rise*Math.sin(a)+.06,z);
    q.scale.set(len+.045,.15,depth/cols-.014);q.rotation.z=rot;
   }
   for(const z of [cz-depth/2-.035,cz+depth/2+.035]){const q=box(cx+half*Math.cos(a),cy+rise*Math.sin(a),z,len+.04,.20,.18,m.wood3);q.rotation.z=rot;}
  }
  for(const side of [-1,1])box(cx+side*half,cy-.02,cz,.17,.23,depth+.15,m.wood2);
 }
 function windowArch(x,y,z,w,h,p=root){arch(x,y,z,w+.23,h+.19,.10,m.wood3,p);arch(x,y+.07,z+.11,w,h,.07,m.wood2,p);arch(x,y+.13,z+.19,w-.16,h-.16,.07,m.glass,p);box(x,y+h*.51,z+.29,w-.13,.065,.09,m.wood2,p);box(x,y+h*.49,z+.29,.07,h-.19,.09,m.wood2,p);box(x,y-.04,z+.23,w+.29,.15,.40,m.wood3,p);}
 function lantern(x,y,z,p=root){box(x,y+.23,z,.09,.27,.15,m.dark,p);box(x,y+.12,z+.10,.31,.08,.30,m.dark,p);box(x,y-.04,z+.10,.23,.25,.22,m.glass,p);box(x,y-.18,z+.10,.31,.08,.30,m.dark,p);for(const dx of [-.13,.13])for(const dz of [0,.21])box(x+dx,y-.03,z+dz,.032,.31,.032,m.dark,p);mesh(new T.ConeGeometry(.22,.15,4),m.dark,x,y+.23,z+.1,p).rotation.y=Math.PI/4;}
 function flowers(x,y,z,w,p=root){box(x,y,z,w,.25,.38,m.wood,p);box(x,y+.13,z,w+.07,.07,.43,m.wood3,p);const n=Math.max(3,Math.ceil(w*6));for(let i=0;i<n;i++){const px=x-w*.43+i*w*.86/(n-1);ball(px,y+.26,z,.17,.14,.17,m.leaf,p);ball(px,y+.36+(i%3)*.035,z+.03,.105,.105,.10,i%2?m.flower:m.flower2,p);}}
 function pot(x,z,p=root){cylinder(x,.22,z,.27,.42,m.stone,p);cylinder(x,.44,z,.31,.08,m.cream,p);ball(x,.63,z,.31,.29,.31,m.leaf,p);for(let i=0;i<6;i++){const a=i*2.4;ball(x+.22*Math.cos(a),.75+(i%3)*.05,z+.22*Math.sin(a),.105,.105,.10,i%2?m.flower:m.flower2,p);}}
 function awning(x,y,z,w,p=root){const n=Math.max(4,Math.round(w/.32));for(let i=0;i<n;i++){const px=x-w/2+(i+.5)*w/n,ma=i%2?m.cream:m.purple;const a=box(px,y,z+.27,w/n+.012,.075,.76,ma,p);a.rotation.x=.23;box(px,y-.15,z+.63,w/n+.012,.19,.065,ma,p);ball(px,y-.25,z+.63,w/n*.5,.065,.045,ma,p);}box(x,y+.09,z-.11,w+.07,.12,.13,m.wood2,p);}
 function crate(x,y,z,w,d,p=root){box(x,y+.10,z,w,.20,d,m.wood2,p);for(const dz of [-d/2,d/2])for(let i=0;i<2;i++)box(x,y+.24+i*.15,z+dz,w,.13,.065,m.wood3,p);for(const dx of [-w/2,w/2])box(x+dx,y+.31,z,.085,.43,d,m.wood,p);for(const dx of [-w/2+.05,w/2-.05])for(const dz of [-d/2+.035,d/2-.035])box(x+dx,y+.28,z+dz,.10,.5,.10,m.wood2,p);}
 function produce(x,y,z,w,d,kind,p=root){crate(x,y,z,w,d,p);for(let i=0;i<3;i++)for(let j=0;j<2;j++){const xx=x+(i-1)*w*.25,zz=z+(j-.5)*d*.42;const material=kind==='apple'?m.red:kind==='lemon'?m.yellow:kind==='cabbage'?m.green:m.orange;if(kind==='carrot'){const q=mesh(new T.ConeGeometry(.095,.33,10),material,xx,y+.49,zz,p);q.rotation.x=Math.PI*.39;ball(xx,y+.55,zz-.1,.075,.12,.06,m.leaf,p);}else{ball(xx,y+.49,zz,.125,.125,.125,material,p);if(kind==='apple')box(xx,y+.62,zz,.022,.045,.022,m.wood2,p);if(kind==='cabbage')ball(xx+.05,y+.55,zz,.09,.09,.08,m.leaf,p);}}}
 function jar(x,y,z,p=root,ma=m.jar){cylinder(x,y+.13,z,.105,.24,ma,p);cylinder(x,y+.265,z,.12,.05,m.gold,p);box(x,y+.13,z+.105,.14,.095,.02,m.cream,p);}
 function storefront(x,y,z,w,p=root){box(x,y+.73,z,w+.16,1.60,.15,m.wood3,p);box(x,y+.74,z+.09,w-.07,1.42,.08,m.dark,p);box(x,y+.74,z+.14,w-.18,1.32,.04,m.glass,p);for(let j=0;j<2;j++){const yy=y+.25+j*.55;box(x,yy,z+.20,w-.2,.055,.10,m.wood2,p);for(let i=0;i<Math.floor(w/.30);i++){const xx=x-w/2+.25+i*.30;jar(xx,yy+.04,z+.23,p,[m.jar,m.red,m.green,m.cream][(i+j)%4]);}}box(x,y+.74,z+.39,.065,1.43,.07,m.wood2,p);box(x,y+.74,z+.40,w-.05,.065,.07,m.wood2,p);box(x,y-.03,z+.25,w+.26,.14,.44,m.wood3,p);}
 // Symmetrical wide shop with a taller central vault and two low wings.
 box(0,.09,0,7.55,.18,5.35,m.stone2);box(0,.23,0,7.3,.13,5.10,m.stone);
 box(0,1.57,0,6.9,2.62,4.26,m.wall);box(0,2.92,0,7.12,.20,4.45,m.wood2);
 for(const x of [-3.43,3.43])for(const z of [-2.10,2.10])for(let i=0;i<7;i++)box(x,.41+i*.38,z,.28,.35,.31,i%3?m.stone:m.stone2);
 for(const x of [-1.26,1.26]){box(x,1.60,2.16,.19,2.66,.24,m.wood2);box(x,2.82,2.22,.29,.25,.29,m.wood3);}
 barrelRoof(0,3.04,0,3.62,.85,4.70,20,10);
 // Raised central curved roof, symmetrical arched front and rear.
 arch(0,2.93,-2.24,2.95,1.72,4.48,m.wall);
 barrelRoof(0,3.12,0,1.65,1.65,4.92,18,11);
 for(const z of [-2.46,2.46])box(0,4.79,z,.34,.18,.26,m.gold);
 windowArch(0,3.35,2.27,1.32,1.10);flowers(0,3.33,2.65,1.36);
 const rear=group(0,0,-2.16,Math.PI);windowArch(0,3.35,.13,1.32,1.10,rear);flowers(0,3.33,.50,1.36,rear);
 // Centered double door, two broad product windows, three striped awnings.
 arch(0,.31,2.16,1.88,2.38,.11,m.wood3);arch(0,.38,2.29,1.68,2.22,.10,m.wood2);
 for(const dx of [-.39,.39]){arch(dx,.48,2.39,.72,1.92,.055,m.purple);arch(dx,1.11,2.46,.59,1.22,.045,m.glass);for(const yy of [1.42,1.79])box(dx,yy,2.53,.59,.045,.055,m.wood2);box(dx,1.72,2.53,.045,1.12,.045,m.wood2);ball(dx*.24,1.09,2.56,.055,.13,.045,m.gold);}
 box(0,.19,2.50,2.16,.15,.64,m.stone);box(0,.075,2.83,2.32,.14,.38,m.stone2);box(0,.28,2.70,1.58,.025,.50,m.purple);box(0,.30,2.70,1.43,.012,.35,m.gold);box(0,.31,2.70,1.34,.012,.27,m.purple);
 for(const sign of [-1,1]){storefront(sign*2.32,.86,2.17,1.86);awning(sign*2.32,2.63,2.21,2.0);lantern(sign*1.13,2.03,2.42);pot(sign*1.13,2.63);}
 awning(0,2.64,2.27,2.13);
 // Raised grocery basket emblem: apples, bread, greens; no cleavers or meat.
 arch(0,2.84,2.51,2.91,1.02,.10,m.gold);arch(0,2.90,2.64,2.69,.87,.08,m.purple);
 // Optional local canvas lettering, with the original basket geometry retained on all devices.
 if(typeof document!=='undefined'&&T.CanvasTexture&&T.PlaneGeometry&&T.MeshBasicMaterial){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  if(g){g.clearRect(0,0,512,128);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffe4bc';g.font='bold 64px Georgia,serif';g.fillText('BAKKAL',256,65);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const lettering=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false});mesh(new T.PlaneGeometry(1.34,.335),lettering,0,3.01,2.765);}
 }
 const sign=group(0,3.39,2.80);box(0,-.14,0,.99,.33,.12,m.wood3,sign);box(0,.04,.02,1.10,.09,.15,m.gold,sign);
 for(let i=0;i<7;i++)box(-.43+i*.143,-.12,.078,.036,.29,.035,m.wood2,sign);for(const yy of [-.23,-.12,-.01])box(0,yy,.09,.98,.025,.025,m.cream,sign);
 ball(-.21,.14,.02,.16,.16,.12,m.red,sign);box(-.21,.31,.02,.025,.06,.026,m.wood2,sign);ball(-.39,.20,0,.10,.19,.08,m.leaf,sign);
 const loaf=ball(.22,.22,.015,.14,.30,.11,m.bread,sign);loaf.rotation.z=-.46;for(let i=0;i<3;i++){const b=box(.18+i*.058,.12+i*.10,.13,.11,.023,.016,m.cream,sign);b.rotation.z=-.45;}
 // Side-facing window and produce shelves remain inside foundation.
 for(const dir of [-1,1]){const side=group(dir*3.46,0,0,dir*Math.PI/2);storefront(0,.89,.04,2.48,side);awning(0,2.63,.04,2.78,side);lantern(-1.53,2.1,.12,side);lantern(1.53,2.1,.12,side);}
 for(const sign of [-1,1]){
  produce(sign*2.47,.18,2.57,1.55,.66,sign<0?'apple':'cabbage');produce(sign*2.47,.72,2.43,1.44,.49,sign<0?'lemon':'carrot');
  // Slanted timber uprights support the stepped crates and keep the entry clear.
  for(const x of [sign*2.47-.66,sign*2.47+.66]){const q=box(x,.49,2.30,.10,.85,.12,m.wood2);q.rotation.x=-.13;}
  box(sign*2.47,.14,2.57,1.63,.08,.72,m.wood3);
 }
 // Corner supplies: bread and jars, visibly different from fish shop.
 const stock=group(3.45,0,-1.14,Math.PI/2);crate(0,.2,.20,1.12,.70,stock);for(let i=0;i<3;i++){const b=ball(-.32+i*.32,.75,.22,.10,.30,.10,m.bread,stock);b.rotation.z=.20;}for(let i=0;i<3;i++)jar(-.30+i*.30,.64,.44,stock,m.cream);
 for(const x of [-2.30,2.30]){windowArch(x,.87,.08,1.50,1.43,rear);flowers(x,.75,.42,1.32,rear);}
 box(-2.20,3.92,-1.12,.62,1.46,.64,m.stone2);for(let j=0;j<6;j++)for(const zz of [-1.45,-.79])box(-2.20,3.35+j*.23,zz,.63,.20,.055,j%2?m.stone:m.stone2);box(-2.20,4.67,-1.12,.84,.19,.84,m.stone);box(-2.20,4.77,-1.12,.43,.012,.43,m.dark);
 root.userData={front:'+Z',concept:2,version:'0.2',entry:{x:0,z:3.02},footprint:{width:8.1,depth:5.9}};
 return root;
}
