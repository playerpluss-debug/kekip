/* Shared visual finish for the three trade interiors. Decorative only:
   all furniture/collision coordinates remain owned by the existing layout. */
const themes={
 butcher:{title:'KEKIP KASAP',subtitle:'BALIK DİLİMLEME',floor:0x977b9a,accent:0x8c608f,wood:0x785047,gold:0xc6a06b},
 grocery:{title:'KEKIP BAKKAL',subtitle:'TAZE MUTFAK MALZEMELERİ',floor:0xc19cae,accent:0x94639b,wood:0x9e6941,gold:0xd9ae69},
 cafe:{title:'KEKIP KAFETERYA',subtitle:'EV YEMEKLERİ · SATIŞ',floor:0xa97a56,accent:0x866192,wood:0x754b36,gold:0xe2b36d}
};
export function finishTradeInterior(T,model,layout,kind){
 const theme=themes[kind];if(!theme)throw Error('Unknown trade interior');
 const {room,fixtures}=model,mat=(color,other={})=>new T.MeshStandardMaterial({color,roughness:.81,...other});
 const materials={floor:mat(theme.floor),accent:mat(theme.accent),wood:mat(theme.wood),gold:mat(theme.gold,{metalness:.18}),dark:mat(0x4a304d),cream:mat(0xffe6c4),light:mat(0xffcb8d,{emissive:0xffb061,emissiveIntensity:.32}),leaf:mat(0x638044)};
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,10,8);
 function box(p,x,y,z,w,h,d,m){const q=new T.Mesh(cube,m);q.position.set(x,y,z);q.scale.set(w,h,d);q.receiveShadow=true;p.add(q);return q}
 function ball(p,x,y,z,w,h,d,m){const q=new T.Mesh(sphere,m);q.position.set(x,y,z);q.scale.set(w,h,d);p.add(q);return q}
 // Floor perimeter inlay, flush with the floor and clear of every rug.
 for(const z of [.72,13.25]){box(room,8,.029,z,13.2,.012,.085,materials.accent);box(room,8,.033,z+.105,13.2,.008,.026,materials.gold)}
 for(const x of [.72,15.28]){box(room,x,.029,7,.085,.012,12.45,materials.accent);box(room,x+.105,.033,7,.026,.008,12.45,materials.gold)}
 // Low-opacity ambient contact shadows baked into the room instead of every live frame.
 const doc=globalThis.document;
 if(doc&&T.CanvasTexture&&T.PlaneGeometry&&T.MeshBasicMaterial){
  const canvas=doc.createElement('canvas');canvas.width=128;canvas.height=128;const c=canvas.getContext('2d');
  if(c){const g=c.createRadialGradient(64,64,14,64,64,64);g.addColorStop(0,'rgba(43,27,46,.30)');g.addColorStop(.55,'rgba(43,27,46,.20)');g.addColorStop(1,'rgba(43,27,46,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
   const tex=new T.CanvasTexture(canvas),geo=new T.PlaneGeometry(1,1),shadow=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
   for(const o of layout.objects){const p=new T.Mesh(geo,shadow);p.rotation.x=-Math.PI/2;p.position.set(o.x,.079,o.y);p.scale.set(o.w+.6,o.h+.6,1);room.add(p)}
  }
 }
 // A slim wall-mounted business sign, distinct per room. No overhead ceiling.
 const signW=kind==='grocery'?3.2:3.55,signY=3.30,signZ=.65;
 box(room,8,signY,signZ,signW,.48,.085,materials.gold);box(room,8,signY,signZ+.055,signW-.10,.38,.035,materials.dark);
 if(doc&&T.CanvasTexture&&T.PlaneGeometry&&T.MeshBasicMaterial){
  const canvas=doc.createElement('canvas');canvas.width=1024;canvas.height=144;const c=canvas.getContext('2d');
  if(c){c.clearRect(0,0,1024,144);c.fillStyle='#ffe7b4';c.textAlign='center';c.textBaseline='middle';c.font='bold 64px system-ui';c.fillText(theme.title,512,51,980);c.fillStyle='#e5c1e8';c.font='600 25px system-ui';c.fillText(theme.subtitle,512,110,980);const tex=new T.CanvasTexture(canvas);if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;const q=new T.Mesh(new T.PlaneGeometry(signW-.16,.33),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));q.position.set(8,signY,signZ+.081);room.add(q)}
 }
 // Material-specific trim on the existing counter and front of the display.
 const id=kind==='butcher'?'butcher-display':kind+'-counter',o=layout.objects.find(v=>v.id===id),counter=fixtures.get(id);
 if(counter&&o){for(const y of [.17,.72])box(counter,0,y,o.h/2+.045,o.w-.22,.035,.025,materials.gold);
 for(let i=0;i<Math.max(3,Math.floor(o.w));i++){const n=Math.max(3,Math.floor(o.w)),x=-o.w/2+(i+.5)*o.w/n;ball(counter,x,.73,o.h/2+.066,.025,.025,.018,materials.gold)}}
 // Room-specific accents, within the already occupied fixture footprints.
 if(kind==='butcher'){
  const f=fixtures.get('butcher-cutting');if(f){box(f,-.8,1.215,-.32,.43,.035,.31,materials.cream);box(f,-.8,1.24,-.32,.33,.015,.21,materials.light)}
  const display=fixtures.get('butcher-display');if(display)for(const x of [-3.7,3.7])box(display,x,1.69,-.58,.75,.025,.025,materials.light);
 }else if(kind==='grocery'){
  for(const id of ['grocery-island','grocery-market']){const island=fixtures.get(id);for(let i=0;i<3;i++){const x=(i-1)*1.14;box(island,x,.43,1.14,.34,.14,.025,materials.gold);box(island,x,.43,1.159,.28,.095,.018,materials.cream);}}
 }else{
  for(const o of layout.objects.filter(v=>v.kind==='cafe-table')){const p=fixtures.get(o.id);if(!p)continue;box(p,0,.858,0,.18,.018,.85,materials.accent);box(p,-.1,.865,-.24,.12,.02,.15,materials.cream);ball(p,-.1,.90,-.24,.035,.045,.035,materials.gold);}
  const d=fixtures.get('cafe-display');if(d)box(d,0,1.58,-.60,2.35,.025,.035,materials.light);
 }
 return model;
}
export function tradeLighting(kind){
 return kind==='butcher'?{sky:0xf6efff,ground:0x8c7b9a,ambient:1.65,key:0xffecd9,power:2.55,fill:0xc8ddff,fillPower:.60,exposure:1.03}:kind==='grocery'?{sky:0xffead8,ground:0x88637d,ambient:1.45,key:0xffd8a3,power:2.75,fill:0xc6b5ff,fillPower:.58,exposure:1.06}:{sky:0xffe6c9,ground:0x805568,ambient:1.25,key:0xffce92,power:2.85,fill:0xc6a6ff,fillPower:.62,exposure:1.08};
}
