import {attachTradeNpcRig} from './city-trade-npc-rig.mjs?v=1';
import {finishTradeInterior} from './city-trade-interior-finish.mjs?v=city-market-01';
import {createGroceryAssetLibrary,GROCERY_KEYS} from './city-grocery-assets.mjs?v=1';
/* KEKIP grocery: original reference-1 geometry, in shared layout coordinates. */
export function createGroceryInterior(T,L){
 const root=new T.Group(),room=new T.Group(),fixtures=new Map();root.add(room);
 const groceryAssets=createGroceryAssetLibrary(T);
 const mat=(color,e={})=>new T.MeshStandardMaterial({color,roughness:.76,...e});
 const m={wood:mat(0x925832),trim:mat(0xc3894e),dark:mat(0x57352d),wall:mat(0xffdfb4),stone:mat(0xb992b2),tile:mat(0xd8b686),tile2:mat(0xe6c89c),purple:mat(0x295458),violet:mat(0x48836d),gold:mat(0xdca953,{metalness:.35}),cream:mat(0xffe3bd),warm:mat(0xffd18a,{emissive:0xffa13b,emissiveIntensity:.65}),glass:mat(0xc6e5ff,{transparent:true,opacity:.19,depthWrite:false}),red:mat(0xd8443f),green:mat(0x8bac45),leaf:mat(0x4a793a),yellow:mat(0xf1c13d),orange:mat(0xe98333),bread:mat(0xd99648),bag:mat(0xe8c99b),white:mat(0xf4eadd),black:mat(0x302536),blue:mat(0x8fa6e9,{emissive:0x6d87d2,emissiveIntensity:.2}),flower:mat(0xc267d7),pink:mat(0xe99bdc),skin:mat(0xd8a27e),hair:mat(0x58382d)};
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,10,8),cyl=new T.CylinderGeometry(1,1,1,12);
 function mesh(p,g,ma,x,y,z){const o=new T.Mesh(g,ma);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function box(p,x,y,z,w,h,d,ma){const o=mesh(p,cube,ma,x,y,z);o.scale.set(w,h,d);return o;}
 function ball(p,x,y,z,w,h,d,ma){const o=mesh(p,sphere,ma,x,y,z);o.scale.set(w,h,d);return o;}
 function cylinder(p,x,y,z,r,h,ma){const o=mesh(p,cyl,ma,x,y,z);o.scale.set(r,h,r);return o;}
 function group(p,x,y,z,r=0){const o=new T.Group();o.position.set(x,y,z);o.rotation.y=r;p.add(o);return o;}
 function arch(p,x,y,z,w,h,ma,depth=.09){const s=new T.Shape(),r=w/2,rise=Math.min(r,h*.65);s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-rise);for(let i=1;i<=24;i++){const a=Math.PI*i/24;s.lineTo(r*Math.cos(a),h-rise+rise*Math.sin(a));}s.closePath();return mesh(p,new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:1}),ma,x,y,z);}
 function bloom(p,x,y,z,r=.28){cylinder(p,x,y+r*.55,z,r*.8,r,m.stone);ball(p,x,y+r*1.5,z,r,r*.8,r,m.leaf);for(let i=0;i<7;i++){const a=i*2.4;ball(p,x+Math.cos(a)*r*.7,y+r*(1.8+(i%3)*.16),z+Math.sin(a)*r*.7,r*.4,r*.4,r*.4,i%2?m.pink:m.flower);}}
 function lantern(p,x,y,z){box(p,x,y+.20,z,.06,.25,.12,m.dark);box(p,x,y+.08,z+.12,.34,.08,.3,m.dark);box(p,x,y-.08,z+.12,.24,.26,.22,m.warm);box(p,x,y-.23,z+.12,.34,.07,.31,m.dark);for(const a of [-.13,.13])for(const b of [0,.24])box(p,x+a,y-.08,z+b,.025,.32,.025,m.dark);}
 function emblem(p,x,y,z,scale=1){const g=group(p,x,y,z);g.scale.set(scale,scale,scale);arch(g,0,-.46,0,1.55,1.04,m.gold);arch(g,0,-.39,.10,1.39,.89,m.purple);box(g,0,-.05,.21,.64,.27,.08,m.gold);for(let i=0;i<4;i++)box(g,-.21+i*.14,-.05,.26,.055,.16,.025,m.purple);box(g,0,.11,.21,.76,.07,.09,m.gold);for(let i=0;i<10;i++){const a=Math.PI*i/9;const q=box(g,.25*Math.cos(a),.14+.23*Math.sin(a),.23,.08,.065,.06,m.gold);q.rotation.z=a+Math.PI/2;}return g;}
 function window(p,x,y,z,w=1.8,h=1.8){arch(p,x,y,z,w+.24,h+.2,m.dark);arch(p,x,y+.08,z+.12,w,h,m.trim);arch(p,x,y+.14,z+.23,w-.2,h-.17,m.warm);box(p,x,y+h*.51,z+.35,w-.12,.07,.06,m.dark);box(p,x,y+h*.52,z+.35,.065,h-.22,.06,m.dark);box(p,x,y-.03,z+.24,w+.3,.13,.4,m.trim);for(let i=0;i<3;i++)bloom(p,x+(i-1)*w*.27,y+.02,z+.29,.17);}
 function jar(p,x,y,z,ma=m.orange){cylinder(p,x,y+.13,z,.105,.25,ma);cylinder(p,x,y+.27,z,.12,.05,m.gold);box(p,x,y+.13,z+.106,.14,.10,.018,m.cream);}
 function bottle(p,x,y,z,ma=m.white){cylinder(p,x,y+.13,z,.105,.26,ma);cylinder(p,x,y+.30,z,.052,.12,ma);cylinder(p,x,y+.37,z,.06,.035,m.purple);box(p,x,y+.15,z+.108,.13,.10,.02,m.cream);}
 function bag(p,x,y,z){ball(p,x,y+.17,z,.14,.19,.10,m.bag);box(p,x,y+.34,z,.11,.055,.11,m.trim);box(p,x,y+.15,z+.1,.09,.12,.015,m.cream);}
 function loaf(p,x,y,z){ball(p,x,y+.12,z,.15,.13,.24,m.bread);for(let i=0;i<3;i++){const q=box(p,x,y+.245,z+(i-1)*.12,.17,.012,.025,m.cream);q.rotation.y=.35;}}
 function fruit(p,x,y,z,k){let ma=[m.red,m.green,m.yellow,m.orange,m.purple][k%5];if(k===3){const a=mesh(p,new T.ConeGeometry(.09,.30,8),ma,x,y+.12,z);a.rotation.x=1.1;ball(p,x,y+.19,z-.11,.07,.10,.07,m.leaf);}else{ball(p,x,y+.12,z,.12,.12,.12,ma);if(k===1)ball(p,x+.06,y+.15,z,.07,.09,.09,m.leaf);else box(p,x,y+.25,z,.023,.05,.024,m.dark);}}
 function crate(p,x,y,z,w,d,k){box(p,x,y+.08,z,w,.16,d,m.dark);for(const a of [-d/2,d/2])box(p,x,y+.25,z+a,w,.30,.07,m.trim);for(const a of [-w/2,w/2])box(p,x+a,y+.25,z,.07,.30,d,m.wood);const nx=Math.max(2,Math.floor(w/.28)),nz=Math.max(2,Math.floor(d/.28));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)fruit(p,x+(i-(nx-1)/2)*w*.77/nx,y+.25,z+(j-(nz-1)/2)*d*.76/nz,k);box(p,x,y+.20,z+d/2+.045,.28,.15,.025,m.gold);box(p,x,y+.20,z+d/2+.063,.24,.11,.02,m.dark);}
 function cabinet(p,w,d,h=.85){box(p,0,h/2,0,w,h,d,m.wood);box(p,0,.085,0,w+.025,.14,d+.025,m.dark);box(p,0,h,0,w+.05,.13,d+.05,m.trim);const n=Math.max(1,Math.round(w/.7));for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n;box(p,x,h*.49,d/2+.018,w/n-.07,h*.63,.038,m.dark);box(p,x,h*.49,d/2+.04,w/n-.15,h*.49,.025,m.purple);}}
 function shelf(p,w,d,mode='pantry'){cabinet(p,w-.08,d-.08,.55);box(p,0,1.61,-d*.43,w,2.2,.08,m.dark);for(const x of [-w/2+.06,w/2-.06])box(p,x,1.56,0,.12,2.1,d,m.wood);for(let j=0;j<4;j++){const y=.65+j*.48;box(p,0,y,0,w,.09,d,m.trim);const n=Math.max(2,Math.floor((w-.25)/.32));for(let i=0;i<n;i++){const x=-w/2+.21+(i+.5)*(w-.42)/n;const z=d*.29;if(i===Math.floor(n/2)&&j<3){const key=mode==='bakery'?'grocery_bread':GROCERY_KEYS[(j+Math.round(w*3))%GROCERY_KEYS.length];const item=groceryAssets.create(key);item.position.set(x,y+.055,z);item.scale.setScalar(.35);p.add(item);}else if(mode==='bakery')loaf(p,x,y+.06,z);else if((i+j)%5===0)bag(p,x,y+.055,z);else if((i+j)%5===1)bottle(p,x,y+.055,z,m.yellow);else jar(p,x,y+.055,z,[m.red,m.orange,m.green,m.purple][(i+j)%4]);}}box(p,0,2.58,0,w+.03,.15,d+.02,m.trim);}
 // Cutaway room: no foreground wall to obscure characters.
 box(room,8,-.14,7,16,.28,14,m.dark);for(let x=0;x<16;x++)for(let z=0;z<14;z++)box(room,x+.5,.013,z+.5,.975,.026,.975,(x*3+z)%4?m.tile:m.tile2);
 box(room,8,1.75,.12,16,3.5,.24,m.wall);box(room,.12,1.75,7,.24,3.5,14,m.wall);
 for(let i=0;i<16;i++)box(room,i+.5,.35,.28,.95,.66,.14,m.purple);
 for(let i=0;i<14;i++)box(room,.28,.35,i+.5,.14,.66,.95,m.purple);
 for(const x of [.18,4.9,11.1,15.82])box(room,x,1.78,.29,.24,3.56,.28,m.dark);
 for(const z of [.2,4.3,9.2,13.8])box(room,.29,1.78,z,.28,3.56,.24,m.dark);
 box(room,8,3.47,.17,16.18,.27,.42,m.dark);box(room,.17,3.47,7,.42,.27,14.18,m.dark);
 box(room,8,3.65,.17,16.18,.10,.43,m.violet);box(room,.17,3.65,7,.43,.10,14.18,m.violet);
 const side=group(room,.25,0,7,Math.PI/2);window(side,-3.7,1.34,0,1.6,1.55);window(side,3.8,1.34,0,1.6,1.55);
 for(const x of [1.1,4.9,11.1,14.9])lantern(room,x,3.06,.42);
 for(const z of [-1.6,1.6])lantern(side,z,2.85,.16);
 function rug(x,z,w,d){box(room,x,.038,z,w,.022,d,m.purple);box(room,x,.052,z,w-.12,.013,d-.12,m.gold);box(room,x,.062,z,w-.22,.012,d-.22,m.violet);}
 rug(8,8.46,2.38,5.86);rug(8,12.9,3.4,1.1);
 for(const o of L.objects){const p=group(root,o.x,0,o.y);p.name=o.id;fixtures.set(o.id,p);const w=o.w,d=o.h;
 switch(o.kind){
 case 'checkout':p.scale.y=.91;cabinet(p,w-.10,d-.10,.91);box(p,0,1.02,0,w-.04,.14,d-.04,m.trim);emblem(p,0,.49,d/2+.015,.58);box(p,-.62,1.16,0,.67,.13,.39,m.black);box(p,-.62,1.38,0,.11,.35,.12,m.black);const screen=box(p,-.62,1.62,0,.78,.47,.10,m.black);screen.rotation.x=-.15;box(p,-.62,1.62,-.057,.66,.35,.025,m.blue);bloom(p,-2.1,1.11,.02,.22);cylinder(p,1.15,1.13,0,.15,.08,m.gold);ball(p,1.15,1.21,0,.11,.12,.11,m.gold);for(let i=0;i<3;i++)bag(p,1.9+(i%2)*.21,1.10+Math.floor(i/2)*.29,0);break;
 case 'grocer':p.scale.setScalar(1.24);p.rotation.y=.44;for(const x of [-.16,.16]){ball(p,x,.1,.05,.14,.12,.21,m.dark);box(p,x,.28,0,.20,.29,.22,m.black);}ball(p,0,.66,0,.32,.38,.23,m.cream);box(p,0,.64,.19,.46,.52,.075,m.purple);const arms=[];for(const x of [-.35,.35]){const a=group(p,x,.92,0);ball(a,0,-.14,0,.13,.20,.13,m.cream);ball(a,0,-.37,.08,.10,.15,.11,m.skin);arms.push(a);}ball(p,0,1.26,0,.34,.32,.29,m.skin);ball(p,0,1.45,-.04,.35,.23,.31,m.hair);ball(p,0,1.27,-.22,.25,.30,.16,m.hair);for(const x of [-.30,.30])ball(p,x,1.24,0,.08,.12,.08,m.skin);
 const eyes=[];for(const x of [-.105,.105]){const a=group(p,x,1.28,.25);ball(a,0,0,0,.064,.075,.043,m.white);ball(a,0,0,.036,.032,.048,.018,m.black);const lid=box(a,0,0,.048,.105,.018,.016,m.hair);lid.visible=false;eyes.push({a,lid});}p.userData.blink=closed=>{for(const {a,lid} of eyes){a.children[0].visible=!closed;a.children[1].visible=!closed;lid.visible=closed;}};ball(p,0,1.18,.29,.055,.05,.05,m.skin);ball(p,0,1.10,.265,.075,.025,.022,m.red);const prop=group(p,0,.76,.44);bag(prop,0,0,0);attachTradeNpcRig(T,p,{kind:'grocery',arms,prop,blink:p.userData.blink});break;
 case 'pantry':shelf(p,w,d);break;
 case 'pantry-side':shelf(group(p,0,0,0,Math.PI/2),d,w);break;
 case 'pantry-side-right':{
  const q=group(p,0,0,0,Math.PI/2);
  shelf(q,d,w);
  break;
 }
 case 'bakery':{
  const q=group(p,0,0,0,Math.PI/2);
  cabinet(q,d-.08,w-.14,.57);
  for(let j=0;j<3;j++){
   const z=(1-j)*.46,y=.65+j*.21;
   box(q,0,y,z,d-.12,.13,.44,m.trim);
   for(let i=-2;i<=2;i++)loaf(q,i*.42,y+.07,z);
  }
  break;
 }
 case 'produce-side':{const q=group(p,0,0,0,Math.PI/2);cabinet(q,d-.10,w-.10,.55);for(let i=0;i<3;i++)for(let j=0;j<2;j++)crate(q,(i-1)*d/3,.63+j*.45,(.5-j)*w*.41,d/3-.12,w*.40,(i+j)%4);break;}
 case 'produce-island':{
   cabinet(p,w-.08,d-.08,.52);
   for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=(i-1)*w/3;
    if(j)box(p,x,.76,-.24*d,w/3-.05,.4,d*.46,m.wood);
    crate(p,x,.58+j*.40,(.5-j)*d*.48,w/3-.1,d*.43,(i+j*2+(o.x>8?3:0))%5);
   }
   for(const s of [-1,1])box(p,s*(w/2-.085),1.36,-d*.43,.085,1.64,.085,m.dark);
   for(let i=0;i<9;i++){
    const x=(i-4)*w/9,c=i%2?m.purple:m.wall;
    box(p,x,2.09,-.62,w/9,.075,.86,c).rotation.x=.32;
    ball(p,x,1.94,-.22,w/18,.118,.047,c);
   }
   break;
  }
 case 'chiller':{const q=group(p,0,0,0,-Math.PI/2),sw=d-.10,sd=w-.10;cabinet(q,sw,sd,.55);box(q,0,.67,0,sw,.12,sd,m.stone);for(let j=0;j<2;j++){const y=.76+j*.38;box(q,0,y,-.12,sw-.12,.07,sd-.3,m.cream);for(let i=0;i<5;i++)bottle(q,-sw*.37+i*sw*.185,y+.06,-.10,[m.white,m.cream,m.orange][(i+j)%3]);}const points=[[-sd*.45,1.7],[0,1.68],[sd*.35,1.42],[sd*.46,.72]];for(let j=0;j<points.length-1;j++){const [z0,y0]=points[j],[z1,y1]=points[j+1],len=Math.hypot(z1-z0,y1-y0),a=-Math.atan2(y1-y0,z1-z0);const panel=box(q,0,(y0+y1)/2,(z0+z1)/2,sw,.025,len,m.glass);panel.rotation.x=a;for(const x of [-sw/2,sw/2]){const rail=box(q,x,(y0+y1)/2,(z0+z1)/2,.06,.06,len,m.gold);rail.rotation.x=a;}}box(q,0,1.60,-sd*.38,sw-.13,.05,.05,m.blue);break;}
 case 'planter':bloom(p,0,0,0,.39);break;
 default:throw Error('Unknown grocery fixture '+o.kind);
 }}
 root.name='KEKIP_Grocery_Interior_01';root.userData={concept:1,version:'0.3',width:L.width,depth:L.depth};return finishTradeInterior(T,{root,room,fixtures},L,'grocery');
}
