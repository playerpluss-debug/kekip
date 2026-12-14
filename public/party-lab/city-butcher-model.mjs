/* Original KEKIP butcher exterior — concept 2. Real geometry, no image planes.
   Front = +Z. Ground = Y0. Footprint 6.4 x 5.0. No external textures. */
export function createButcherExterior(T){
 const root=new T.Group();root.name='KEKIP_Butcher_Exterior_01';
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.78,...extra});
 const m={wall:mat(0xcba2e6),wallSide:mat(0xb58ad2),stone:mat(0xf2d4cf),stoneDark:mat(0xc8a5bd),roof:mat(0x6731a1),roof2:mat(0x8145ba),roof3:mat(0x9251cf),trim:mat(0xa75cda),wood:mat(0x875033),woodDark:mat(0x4d2c31),woodLight:mat(0xb97842),door:mat(0x5b287e),gold:mat(0xd4a052,{metalness:.3}),dark:mat(0x392340),glass:mat(0xffbe58,{emissive:0xff9427,emissiveIntensity:.48,roughness:.27}),cream:mat(0xffe3ec),awning:mat(0x8c38c5),leaf:mat(0x538548),leaf2:mat(0x83a84e),flower:mat(0xcc68e8),flower2:mat(0xf4a8ef),floor:mat(0x9b78b4),floor2:mat(0xb692c7),fish:mat(0x7cabc9),fishBelly:mat(0xd6e6ee),meat:mat(0xe76f70),fat:mat(0xffc9aa),counter:mat(0x62415d)};
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,10,8),cyl=new T.CylinderGeometry(1,1,1,12);
 function mesh(g,material,x,y,z,parent=root){const o=new T.Mesh(g,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function box(x,y,z,w,h,d,material,parent=root){const o=mesh(cube,material,x,y,z,parent);o.scale.set(w,h,d);return o;}
 function ball(x,y,z,w,h,d,material,parent=root){const o=mesh(sphere,material,x,y,z,parent);o.scale.set(w,h,d);return o;}
 function cylinder(x,y,z,r,h,material,parent=root){const o=mesh(cyl,material,x,y,z,parent);o.scale.set(r,h,r);return o;}
 function group(x,y,z,rotation=0){const o=new T.Group();o.position.set(x,y,z);o.rotation.y=rotation;root.add(o);return o;}
 function shapeMesh(points,depth,material,x,y,z,parent=root){const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false});return mesh(g,material,x,y,z,parent);}
 function archShape(w,h){const s=new T.Shape(),r=w/2; s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s;}
 function arch(x,y,z,w,h,material,parent=root,depth=.08){return mesh(new T.ExtrudeGeometry(archShape(w,h),{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1,curveSegments:16,steps:1}),material,x,y,z,parent);}
 function windowArch(x,y,z,w,h,parent=root){arch(x,y,z,w+.22,h+.20,m.stone,parent);arch(x,y+.09,z+.11,w,h,m.woodDark,parent);arch(x,y+.15,z+.22,w-.16,h-.17,m.glass,parent);box(x,y+h*.49,z+.33,w-.12,.07,.06,m.woodDark,parent);box(x,y+h*.5,z+.33,.065,h-.22,.06,m.woodDark,parent);box(x,y-.015,z+.22,w+.3,.13,.36,m.stone,parent);}
 function lantern(x,y,z,parent=root){box(x,y+.22,z,.08,.28,.16,m.dark,parent);box(x,y+.12,z+.1,.32,.09,.3,m.dark,parent);box(x,y-.04,z+.1,.24,.25,.22,m.glass,parent);box(x,y-.18,z+.1,.32,.08,.3,m.dark,parent);for(const dx of [-.13,.13])for(const dz of [-.01,.21])box(x+dx,y-.03,z+dz,.035,.3,.035,m.dark,parent);const cap=mesh(new T.ConeGeometry(.23,.16,4),m.dark,x,y+.22,z+.1,parent);cap.rotation.y=Math.PI/4;}
 function planter(x,y,z,w=1,parent=root){box(x,y,z,w,.23,.35,m.wood,parent);box(x,y+.13,z,w+.06,.07,.39,m.woodLight,parent);for(let i=0;i<Math.ceil(w*6);i++){const a=x-w*.43+i*w*.86/Math.max(1,Math.ceil(w*6)-1);ball(a,y+.25,z,.18,.13,.17,i%2?m.leaf:m.leaf2,parent);ball(a,y+.34+(i%3)*.04,z+.04,.105,.105,.10,i%2?m.flower:m.flower2,parent);}}
 function crate(x,y,z,w=.7,parent=root){box(x,y+.25,z,w,.5,.58,m.wood,parent);for(let i=0;i<3;i++)box(x,y+.08+i*.16,z+.30,w-.04,.11,.045,m.woodLight,parent);for(const dx of [-w*.42,w*.42])box(x+dx,y+.25,z+.325,.075,.53,.06,m.woodDark,parent);box(x,y+.52,z,w+.03,.07,.62,m.woodLight,parent);}
 function fish(x,y,z,parent=root){ball(x,y,z,.27,.10,.13,m.fish,parent);ball(x,y-.035,z+.02,.23,.055,.12,m.fishBelly,parent);const tail=mesh(new T.ConeGeometry(.12,.23,3),m.fish,x-.31,y,z,parent);tail.rotation.z=-Math.PI/2;ball(x+.18,y+.025,z+.115,.027,.027,.021,m.dark,parent);}
 function steak(x,y,z,parent=root){ball(x,y,z,.23,.07,.16,m.fat,parent);ball(x,y+.035,z,.19,.06,.13,m.meat,parent);ball(x+.045,y+.089,z,.045,.009,.075,m.fat,parent);}
 function awning(x,y,z,w,parent=root){const strips=10,sw=w/strips;for(let i=0;i<strips;i++){const a=x-w/2+sw*(i+.5),material=i%2?m.cream:m.awning;const top=box(a,y,z+.22,sw+.01,.085,.84,material,parent);top.rotation.x=.19;box(a,y-.13,z+.63,sw+.01,.23,.07,material,parent);const hem=ball(a,y-.235,z+.63,sw*.51,.09,.045,material,parent);}box(x,y+.09,z-.16,w+.1,.12,.15,m.woodDark,parent);}
 // Foundation, plaster, stone pilasters, and two-sided storefront.
 box(0,.09,0,6.4,.18,5.0,m.stoneDark);box(0,.25,0,6.12,.14,4.76,m.stone);
 box(0,1.66,0,5.65,2.82,4.05,m.wall);box(0,3.27,0,5.65,.43,4.05,m.wallSide);
 for(const x of [-2.82,2.82])for(const z of [-2.02,2.02])for(let i=0;i<8;i++)box(x,.38+i*.405,z,.28,.38,.29,i%3===0?m.stoneDark:m.stone);
 box(0,2.99,0,5.98,.14,4.27,m.stone);box(0,3.18,0,6.1,.12,4.38,m.woodDark);
 // Gable roof ridge runs along Z; pitched tile rows with alternating colors.
 const half=3.16, rise=1.63, slope=Math.atan2(rise,half), sl=Math.hypot(half,rise);
 shapeMesh([[-2.82,0],[2.82,0],[0,1.55]],4.05,m.wall,0,3.43,-2.025);
 for(const sign of [-1,1]){
 const roof=box(sign*half/2,3.42+rise/2,0,sl,.19,4.65,m.roof);roof.rotation.z=-sign*slope;
 const nx=7,nz=10;
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
 const f=(i+.5)/nx;const z=-2.325+(j+.5)*4.65/nz;
 const tile=box(sign*f*half,3.42+(1-f)*rise+.13,z,sl/nx+.035,.12,4.65/nz-.025,[m.roof,m.roof2,m.roof3][(i*3+j*7)%3]);tile.rotation.z=-sign*slope;
 }
 for(const z of [-2.36,2.36]){const fascia=box(sign*half/2,3.42+rise/2+.08,z,sl+.1,.20,.15,m.trim);fascia.rotation.z=-sign*slope;}
 }
 for(let i=0;i<10;i++){const r=cylinder(0,5.13,-2.15+i*.48,.135,.47,m.roof2);r.rotation.x=Math.PI/2;}
 // Distinct arched ornamental front gable matching reference 2.
 arch(-.15,3.04,2.21,3.8,1.75,m.trim);arch(-.15,3.11,2.34,3.47,1.50,m.stone);
 arch(-.15,3.20,2.46,3.08,1.31,m.wall);
 const plaque=arch(-.15,3.18,2.62,2.55,.92,m.wood);arch(-.15,3.22,2.73,2.35,.76,m.woodDark);
 // Raised crossed cleavers + steak and fish steak emblem.
 for(const sign of [-1,1]){const handle=box(-.15+sign*.15,3.48,2.88,.13,.47,.10,m.woodLight);handle.rotation.z=sign*.65;const blade=box(-.15-sign*.20,3.80,2.90,.38,.28,.075,m.cream);blade.rotation.z=sign*.65;}
 ball(-.95,3.55,2.91,.26,.16,.04,m.fat);ball(-.95,3.55,2.95,.21,.12,.035,m.meat);
 ball(.66,3.55,2.91,.24,.16,.04,m.fat);ball(.66,3.55,2.96,.19,.12,.035,m.meat);
 // Door and windows; open entry unobstructed.
 arch(-1.55,.32,2.06,1.52,2.34,m.stone);arch(-1.55,.40,2.18,1.30,2.18,m.woodDark);arch(-1.55,.45,2.27,1.16,2.08,m.door);
 for(const dx of [-.28,.28]){arch(-1.55+dx,1.30,2.37,.49,.83,m.glass);box(-1.55+dx,1.69,2.48,.46,.06,.06,m.door);box(-1.55+dx,.83,2.39,.42,.54,.07,m.woodDark);}
 box(-1.55,1.4,2.49,.055,1.86,.06,m.woodDark);for(const dx of [-.12,.12])ball(-1.55+dx,1.23,2.49,.05,.10,.05,m.gold);
 box(-1.55,.18,2.34,1.95,.18,.63,m.stone);box(-1.55,.07,2.72,2.12,.14,.47,m.stoneDark);
 box(-1.55,.285,2.58,1.32,.03,.48,m.awning);box(-1.55,.306,2.58,1.20,.014,.36,m.gold);box(-1.55,.317,2.58,1.13,.014,.29,m.awning);
 windowArch(.95,1.01,2.07,2.02,1.45);awning(-.15,2.76,2.1,5.45);
 lantern(-2.51,2.09,2.34);lantern(.17,2.02,2.38);lantern(2.50,2.09,2.34);
 const side=group(2.86,0,0,Math.PI/2);
 windowArch(0,1.03,.035,2.62,1.49,side);awning(0,2.73,.05,3.70,side);
 box(0,.89,.42,2.85,.68,.70,m.wood,side);box(0,1.24,.42,2.92,.10,.76,m.stone,side);
 // Display glass frame with visible food; transparent top and front.
 const glass=mat(0xbfe5f1,{transparent:true,opacity:.23,roughness:.12,depthWrite:false});
 box(0,1.73,.42,2.86,.07,.72,glass,side);box(0,1.49,.78,2.86,.43,.055,glass,side);
 for(const a of [-1.42,1.42])box(a,1.49,.42,.07,.5,.76,m.gold,side);
 for(let i=0;i<5;i++){steak(-1.0+i*.5,1.35,.35,side);fish(-1.0+i*.5,1.36,.61,side);}
 crate(-1.05,0,1.14,.95,side);crate(.15,0,1.14,.95,side);
 for(let i=0;i<3;i++){fish(-1.36+i*.30,.60,1.15,side);steak(-.16+i*.30,.59,1.15,side);}
 // Side upper dormer, chimney and rear windows (fully 3D).
 const dormer=group(2.00,3.78,-.65,Math.PI/2);
 box(0,.21,0,1.35,.80,.92,m.wall,dormer);windowArch(0,-.06,.51,.75,.91,dormer);
 for(const s of [-1,1]){const q=box(s*.43,.84,0,1.03,.14,1.17,m.roof2,dormer);q.rotation.z=-s*.52;}
 planter(0,-.10,.78,.90,dormer);
 box(1.8,4.40,-1.32,.62,1.63,.64,m.stoneDark);
 for(let i=0;i<7;i++)for(const z of [-1.65,-.99])box(1.8,3.68+i*.22,z,.63,.19,.055,i%2?m.stone:m.stoneDark);
 box(1.8,5.27,-1.32,.84,.21,.85,m.stone);box(1.8,5.385,-1.32,.44,.015,.46,m.dark);
 const rear=group(0,0,-2.08,Math.PI),left=group(-2.85,0,0,-Math.PI/2);
 windowArch(-1.35,1.05,0,1.24,1.30,rear);windowArch(1.35,1.05,0,1.24,1.30,rear);
 windowArch(0,3.55,.12,1.07,1.04,rear);windowArch(0,1.02,.04,2.08,1.42,left);
 planter(0,.91,.32,2.04,left);planter(-1.35,.91,.32,1.3,rear);planter(1.35,.91,.32,1.3,rear);
 // Controlled floral accents, no vines; keep doorway and walking zone clear.
 planter(2.27,.47,2.37,.82);planter(.95,.89,2.39,1.87);
 planter(-2.54,.46,2.38,.54);planter(-.15,4.30,2.52,1.06);
 cylinder(2.49,.32,-1.82,.31,.63,m.wood);for(const y of [.15,.48])cylinder(2.49,y,-1.82,.325,.075,m.dark);
 // Removable base is kept separate for city placement.
 root.userData={front:'+Z',footprint:{width:6.4,depth:5},entry:{x:-1.55,z:2.8},version:'0.1',concept:2};
 return root;
}
