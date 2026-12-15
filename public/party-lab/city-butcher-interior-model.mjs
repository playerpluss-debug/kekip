import {attachTradeNpcRig} from './city-trade-npc-rig.mjs?v=1';
import {finishTradeInterior} from './city-trade-interior-finish.mjs?v=city-market-01';
/* KEKIP City butcher: concept 4, original geometry.
   Units match city-butcher-layout.js; X = city x, Z = city y.
   Room and fixtures are separate for sprite caching and actor depth sorting. */
export function createButcherInterior(T,layout){
 if(!layout||layout.width!==16||layout.depth!==14)throw Error('Invalid butcher layout');
 const root=new T.Group(),room=new T.Group(),fixtures=new Map();root.add(room);
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.78,...extra});
 const m={wall:mat(0xedc6b5),tile:mat(0xc4b9bd),tile2:mat(0xe4d2bc),tile3:mat(0xd8c7bc),grout:mat(0x876b89),purple:mat(0x873345),purpleLight:mat(0xbd5865),purpleDark:mat(0x402438),wood:mat(0x956040),woodDark:mat(0x573528),woodLight:mat(0xc58b50),cream:mat(0xf1d5bd),gold:mat(0xc99346,{metalness:.4,roughness:.42}),iron:mat(0x44404c,{metalness:.45}),steel:mat(0xb9c6ca,{metalness:.6,roughness:.32}),warm:mat(0xffce83,{emissive:0xff9e3f,emissiveIntensity:.65}),glass:mat(0xd0e8ed,{transparent:true,opacity:.19,depthWrite:false,roughness:.13,metalness:.05}),meat:mat(0xd8575d),meat2:mat(0xe78578),fat:mat(0xffd7ba),salmon:mat(0xf49a70),fish:mat(0x7faabf),fishLight:mat(0xc6e0e3),leaf:mat(0x588447),flower:mat(0xc16bdd),flower2:mat(0xe9a2da),skin:mat(0xd7a075),hair:mat(0x493026),white:mat(0xf7e9df),black:mat(0x29202c)};
 const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,12,10),cylGeo=new T.CylinderGeometry(1,1,1,16);
 function mesh(g,material,x,y,z,p){const o=new T.Mesh(g,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function box(p,x,y,z,w,h,d,material){const o=mesh(boxGeo,material,x,y,z,p);o.scale.set(w,h,d);return o;}
 function ball(p,x,y,z,w,h,d,material){const o=mesh(sphereGeo,material,x,y,z,p);o.scale.set(w,h,d);return o;}
 function cyl(p,x,y,z,r,h,material){const o=mesh(cylGeo,material,x,y,z,p);o.scale.set(r,h,r);return o;}
 function group(p,x=0,y=0,z=0,rotation=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rotation;p.add(g);return g;}
 function arch(p,x,y,z,w,h,depth,material){const s=new T.Shape(),r=w/2,rise=Math.min(r,h*.6),spring=h-rise;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,spring);for(let i=1;i<=20;i++){const a=i*Math.PI/20;s.lineTo(r*Math.cos(a),spring+rise*Math.sin(a));}s.closePath();return mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1}),material,x,y,z,p);}
 function flowerBox(p,x,y,z,w){box(p,x,y,z,w,.27,.42,m.wood);box(p,x,y+.15,z,w+.07,.08,.46,m.woodLight);for(let i=0;i<Math.ceil(w*6);i++){const px=x-w*.42+i*w*.84/Math.max(1,Math.ceil(w*6)-1);ball(p,px,y+.28,z,.18,.14,.17,m.leaf);ball(p,px,y+.39+(i%3)*.035,z+.025,.11,.10,.11,i%2?m.flower:m.flower2);}}
 function lantern(p,x,y,z){box(p,x,y,z,.07,.29,.12,m.iron);box(p,x,y-.16,z+.12,.33,.08,.30,m.iron);box(p,x,y-.34,z+.12,.25,.31,.23,m.warm);box(p,x,y-.52,z+.12,.33,.08,.30,m.iron);for(const dx of [-.13,.13])for(const dz of [0,.24])box(p,x+dx,y-.34,z+dz,.035,.37,.035,m.iron);mesh(new T.ConeGeometry(.22,.15,4),m.iron,x,y-.045,z+.12,p).rotation.y=Math.PI/4;}
 function window(p,x,y,z,w,h){arch(p,x,y,z,w+.23,h+.22,.08,m.purpleDark);arch(p,x,y+.08,z+.10,w,h,.08,m.woodLight);arch(p,x,y+.15,z+.20,w-.17,h-.18,.06,m.warm);box(p,x,y+h*.53,z+.30,w-.1,.07,.07,m.woodDark);box(p,x,y+h*.48,z+.30,.08,h-.2,.07,m.woodDark);box(p,x,y,z+.25,w+.32,.14,.44,m.woodLight);flowerBox(p,x,y+.17,z+.32,w*.85);}
 function jar(p,x,y,z,material=m.salmon){cyl(p,x,y+.17,z,.135,.32,material);cyl(p,x,y+.35,z,.15,.075,m.gold);box(p,x,y+.17,z+.135,.18,.13,.025,m.cream);}
 function steak(p,x,y,z,angle=0,material=m.meat){const g=group(p,x,y,z,angle);ball(g,0,0,0,.32,.095,.22,m.fat);ball(g,0,.04,0,.285,.083,.19,material);ball(g,.07,.117,0,.05,.014,.095,m.fat);}
 function fish(p,x,y,z,angle=0){const g=group(p,x,y,z,angle);ball(g,0,0,0,.39,.11,.15,m.fish);ball(g,0,-.035,.035,.33,.065,.13,m.fishLight);const tail=mesh(new T.ConeGeometry(.16,.28,3),m.fish,-.46,0,0,g);tail.rotation.z=-Math.PI/2;ball(g,.26,.03,.13,.032,.032,.025,m.black);}
 function fillet(p,x,y,z){ball(p,x,y,z,.30,.075,.22,m.fat);ball(p,x,y+.045,z,.275,.064,.195,m.salmon);for(let i=-2;i<=2;i++){const q=box(p,x+i*.085,y+.11,z,.023,.013,.27-Math.abs(i)*.03,m.fat);q.rotation.y=.48;}}
 function crate(p,x,z,w,d,fill){box(p,x,.055,z,w,.11,d,m.woodDark);for(const dx of [-w/2+.06,w/2-.06])box(p,x+dx,.31,z,.12,.51,d,m.wood);for(const dz of [-d/2+.06,d/2-.06])for(let j=0;j<3;j++)box(p,x,.14+j*.155,z+dz,w,.14,.12,m.woodLight);for(const dx of [-w/2+.08,w/2-.08])for(const dz of [-d/2+.08,d/2-.08])box(p,x+dx,.31,z+dz,.11,.56,.11,m.woodDark);if(fill){box(p,x,.45,z,w-.24,.06,d-.24,m.fishLight);for(let i=0;i<3;i++)fish(p,x,.55,z+(i-1)*d*.25,i%2?.2:-.15);}}
 function cabinet(p,w,d,h=.94){box(p,0,h/2,0,w,h,d,m.purpleDark);box(p,0,.10,0,w+.045,.15,d+.025,m.woodDark);box(p,0,h,0,w+.10,.14,d+.08,m.woodLight);const n=Math.max(1,Math.round(w/.75));for(let i=0;i<n;i++){let x=-w/2+(i+.5)*w/n;box(p,x,h*.49,d/2+.016,w/n-.08,h*.65,.045,m.purple);box(p,x,h*.49,d/2+.046,w/n-.17,h*.48,.024,m.purpleLight);ball(p,x+w/n*.23,h*.58,d/2+.08,.043,.043,.03,m.gold);}}
 // Floor and two cutaway rear walls. No foreground walls hide the player.
 box(room,8,-.13,7,16,.26,14,m.purpleDark);box(room,8,-.005,7,15.9,.025,13.9,m.grout);
 for(let x=0;x<16;x++)for(let z=0;z<14;z++){box(room,x+.5,.012,z+.5,.974,.026,.974,[m.tile,m.tile2,m.tile3][(x*13+z*7)%3]);}
 box(room,8,1.73,.12,16,3.46,.24,m.wall);box(room,.12,1.73,7,.24,3.46,14,m.wall);
 for(let i=0;i<16;i++){box(room,i+.5,.36,.26,.95,.66,.15,m.purple);box(room,i+.5,.79,.26,.96,.12,.16,m.wood);}
 for(let i=0;i<14;i++){box(room,.26,.36,i+.5,.15,.66,.95,m.purple);box(room,.26,.79,i+.5,.16,.12,.96,m.wood);}
 for(let x of [.18,4.1,8.1,12.1,15.82])box(room,x,1.74,.28,.22,3.48,.28,m.woodDark);
 for(let z of [.25,4.5,9.1,13.8])box(room,.28,1.74,z,.28,3.48,.22,m.woodDark);
 box(room,8,3.49,.16,16.24,.30,.43,m.woodDark);box(room,.16,3.49,7,.43,.30,14.24,m.woodDark);
 box(room,8,3.65,.16,16.24,.10,.45,m.purpleLight);box(room,.16,3.65,7,.45,.10,14.24,m.purpleLight);
 window(room,2.0,1.20,.26,1.62,1.93);window(room,12.7,1.20,.26,1.62,1.93);
 const left=group(room,.26,0,6.7,Math.PI/2);window(left,0,1.17,0,1.7,1.85);
 for(const x of [3.3,6.4,10.1,14.8])lantern(room,x,3.15,.43);
 // Back-wall emblem, stock rails and tools.

 for(const [a,b] of [[3.2,5.7],[10.7,14.5]]){box(room,(a+b)/2,2.66,.49,b-a,.07,.075,m.gold);for(let i=0;i<Math.floor((b-a)/.43);i++){let x=a+.23+i*.43;box(room,x,2.48,.54,.035,.27,.04,m.iron);ball(room,x,2.15,.55,.13,.32,.11,i%2?m.meat:m.meat2);ball(room,x,2.15,.665,.045,.19,.01,m.fat);}}
 for(let i=0;i<4;i++){const x=7.05+i*.4;box(room,x,2.24,.40,.12,.25,.06,m.woodDark);box(room,x,2.02,.40,.16,.24,.04,m.steel);}
 // Entrance runner, broad open central aisle. Rug is non-colliding.
 box(room,8,.039,10.2,5.1,.024,3.6,m.purpleDark);box(room,8,.054,10.2,4.95,.012,3.45,m.gold);box(room,8,.063,10.2,4.78,.011,3.29,m.purple);
 box(room,8,.040,13.53,2.8,.03,.78,m.purple);box(room,8,.060,13.53,2.62,.012,.61,m.gold);box(room,8,.071,13.53,2.48,.010,.48,m.purpleDark);
 // Each fixture uses the authoritative collision dimensions, not separate art coordinates.
 for(const o of layout.objects){
 const p=group(root,o.x,0,o.y);p.name=o.id;fixtures.set(o.id,p);const w=o.w,d=o.h;
 switch(o.kind){
 case 'curved-display':{
 // Keep the seller visible across the glass. Lower the complete case,
 // including its lighting, before the trim pass.
 p.scale.y=.78;
 cabinet(p,w-.12,d-.10,.72);box(p,0,.84,0,w-.02,.15,d-.02,m.cream);box(p,0,.95,0,w-.24,.10,d-.20,m.steel);
 const n=6,sw=(w-.34)/n;
 for(let i=0;i<n;i++){let x=-w/2+.17+sw*(i+.5);box(p,x,.997,0,sw-.10,.035,d-.31,m.cream);for(let j=0;j<3;j++){let z=-.40+j*.38;if(i===3)fish(p,x,1.13,z,.13);else if(i>=4)fillet(p,x,1.04,z);else steak(p,x,1.04,z,(j%2)*.25,i===2?m.meat2:m.meat);}box(p,x,1.10,d*.40,.39,.22,.06,m.iron);box(p,x,1.11,d*.40+.04,.26,.035,.014,m.cream);}
 const contour=[[-d*.44,1.75],[-d*.12,1.75],[d*.10,1.68],[d*.28,1.55],[d*.43,1.31],[d*.46,.96]];
 for(let j=0;j<contour.length-1;j++){let [z0,y0]=contour[j],[z1,y1]=contour[j+1],len=Math.hypot(z1-z0,y1-y0),rot=-Math.atan2(y1-y0,z1-z0);const panel=box(p,0,(y0+y1)/2,(z0+z1)/2,w-.13,.023,len+.015,m.glass);panel.rotation.x=rot;for(let i=0;i<=n;i++){const x=-w/2+.07+(w-.14)*i/n;const rib=box(p,x,(y0+y1)/2,(z0+z1)/2,.062,.052,len+.025,m.gold);rib.rotation.x=rot;}}
 box(p,0,1.75,-d*.44,w-.08,.08,.11,m.gold);box(p,0,.99,d*.46,w-.08,.07,.07,m.gold);box(p,0,1.68,-d*.39,w-.30,.045,.04,m.warm);
 box(p,0,.44,d/2,.95,.38,.06,m.gold);box(p,0,.44,d/2+.04,.83,.28,.035,m.purple);for(const a of [-.19,.19]){const k=group(p,a,.44,d/2+.07);k.rotation.z=a>0?.45:-.45;box(k,0,-.05,0,.055,.14,.04,m.woodLight);box(k,.045,.07,0,.15,.11,.035,m.steel);}break;
 }
 case 'butcher-npc':{p.scale.setScalar(1.18);p.rotation.y=.36;
 // Friendly chibi butcher; cached blink poses avoid a live renderer.
 for(const x of [-.16,.16]){ball(p,x,.11,.07,.15,.13,.22,m.black);box(p,x,.29,0,.21,.32,.22,m.iron);}
 ball(p,0,.63,0,.34,.38,.23,m.purple);box(p,0,.60,.20,.47,.49,.075,m.purpleLight);for(const x of [-.15,.15]){box(p,x,.90,.17,.085,.29,.055,m.gold);ball(p,x,.75,.26,.035,.035,.025,m.gold);}
 const arms=[];for(const x of [-.37,.37]){const a=group(p,x,.94,0);ball(a,0,-.13,0,.14,.19,.15,m.white);ball(a,0,-.35,.10,.105,.16,.11,m.skin);arms.push(a);}
 ball(p,0,1.25,0,.35,.33,.29,m.skin);ball(p,0,1.46,-.04,.35,.22,.30,m.hair);for(const x of [-.30,.30])ball(p,x,1.24,0,.09,.13,.085,m.skin);
 const eyes=[];for(const x of [-.115,.115]){const eye=group(p,x,1.28,.258);ball(eye,0,0,0,.065,.082,.045,m.white);ball(eye,0,0,.037,.031,.052,.020,m.black);const lid=box(eye,0,0,.052,.115,.018,.018,m.hair);lid.visible=false;eyes.push({eye,lid});const b=box(p,x,1.40,.258,.13,.032,.035,m.hair);b.rotation.z=x<0?-.12:.12;}p.userData.blink=closed=>{for(const {eye,lid} of eyes){eye.children[0].visible=!closed;eye.children[1].visible=!closed;lid.visible=closed;}};
 ball(p,0,1.20,.30,.07,.06,.08,m.skin);for(const x of [-.085,.085]){const b=ball(p,x,1.13,.27,.115,.045,.065,m.hair);b.rotation.z=x<0?-.20:.20;}
 cyl(p,0,1.53,0,.30,.14,m.white);ball(p,0,1.67,0,.34,.19,.30,m.white);const prop=group(arms[1],0,-.43,.12);box(prop,0,-.04,.02,.065,.18,.07,m.woodDark);box(prop,.095,-.16,.02,.23,.16,.045,m.steel);attachTradeNpcRig(T,p,{kind:'butcher',arms,prop,blink:p.userData.blink});break;
 }
 case 'cutting-block':{cabinet(p,w-.12,d-.12,1.0);box(p,0,1.10,0,w-.08,.20,d-.08,m.woodLight);for(let j=0;j<7;j++)box(p,-w/2+.21+j*(w-.42)/6,1.207,0,.012,.012,d-.16,m.woodDark);fish(p,-.40,1.32,0,.3);fillet(p,.45,1.31,-.22);const cleaver=group(p,.62,1.23,.35);cleaver.rotation.y=-.6;box(cleaver,-.23,.05,0,.28,.07,.10,m.woodDark);box(cleaver,.10,.055,0,.43,.07,.27,m.steel);break;}
 case 'sink':{cabinet(p,w-.1,d-.1,.91);box(p,0,1.0,0,w-.05,.12,d-.05,m.steel);box(p,0,1.065,0,w*.69,.045,d*.65,m.iron);box(p,0,1.075,0,w*.56,.028,d*.49,m.steel);cyl(p,0,1.22,-d*.28,.07,.34,m.gold);box(p,0,1.39,-d*.16,.10,.08,.33,m.gold);cyl(p,0,1.34,.01,.05,.12,m.gold);break;}
 case 'scale-cabinet':{cabinet(p,w-.1,d-.1,.95);box(p,0,1.10,0,.62,.18,.55,m.gold);box(p,0,1.39,0,.46,.43,.34,m.gold);ball(p,0,1.39,.18,.18,.18,.025,m.cream);const needle=box(p,0,1.43,.213,.027,.16,.02,m.iron);needle.rotation.z=-.45;box(p,0,1.65,0,.80,.10,.60,m.steel);break;}
 case 'work-cabinet':{
  cabinet(p,w-.1,d-.1);
  box(p,0,1.045,0,w,.08,d,m.steel);
  for(let i=0;i<3;i++)jar(p,-1.64+i*.34,1.09,-.24,i%2?m.meat2:m.leaf);
  box(p,.47,1.13,0,2.21,.105,.94,m.woodLight);
  fish(p,.12,1.27,-.09,.28);
  for(const z of [-.2,.17])fillet(p,1.05,1.25,z);
  for(let i=0;i<7;i++)box(p,-1.22+i*.14,1.092,.24,.055,.018,.37,m.iron);
  break;
 }
 case 'stock-shelf':{const shelf=group(p,0,0,0,Math.PI/2);const sw=d-.1,sd=w-.12;box(shelf,0,1.26,-sd*.43,sw,2.52,.10,m.woodDark);for(const x of [-sw/2+.05,sw/2-.05])box(shelf,x,1.26,0,.10,2.52,sd,m.wood);for(let j=0;j<4;j++){box(shelf,0,.17+j*.70,0,sw,.10,sd,m.woodLight);for(let i=0;i<6;i++)jar(shelf,-sw*.39+i*sw*.156,.23+j*.70,0,[m.salmon,m.leaf,m.meat2][(i+j)%3]);}break;}
 case 'fish-crates':{crate(p,0,-d*.25,w-.08,d*.47,true);crate(p,0,d*.25,w-.08,d*.47,true);break;}
 case 'barrels':{for(const z of [-d*.24,d*.24]){const r=Math.min(w*.43,d*.21);cyl(p,0,.49,z,r,.96,m.wood);for(const y of [.15,.80])cyl(p,0,y,z,r+.025,.08,m.iron);cyl(p,0,.99,z,r-.03,.05,m.woodLight);}break;}
 case 'stock-crate':{
  cabinet(p,w-.08,d-.08,.85);
  box(p,0,.97,0,w,.1,d,m.steel);
  box(p,0,1.05,0,w-.13,.09,d-.13,m.cream);
  for(let i=-1;i<=1;i++)fish(p,.01,1.17,i*.37,.22);
  for(const s of [-1,1])box(p,s*.69,1.15,0,.06,.23,d,m.wood);
  break;
 }
 case 'planter':{cyl(p,0,.22,0,.39,.42,m.wood);cyl(p,0,.43,0,.42,.08,m.woodLight);ball(p,0,.59,0,.42,.32,.42,m.leaf);for(let i=0;i<7;i++){let a=i*2.4;ball(p,Math.cos(a)*.27,.75+(i%3)*.065,Math.sin(a)*.27,.13,.12,.13,i%2?m.flower:m.flower2);}break;}
 default:throw Error('Unknown butcher fixture '+o.kind);
 }}
 root.name='KEKIP_Butcher_Interior_01';root.userData={concept:4,width:layout.width,depth:layout.depth,version:'0.2'};
 return finishTradeInterior(T,{root,room,fixtures},layout,'butcher');
}
