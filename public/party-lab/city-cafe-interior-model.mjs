import {attachTradeNpcRig} from './city-trade-npc-rig.mjs?v=1';
import {finishTradeInterior} from './city-trade-interior-finish.mjs?v=1';
import {createMealAssetLibrary,MEAL_KEYS} from './city-meal-assets.mjs?v=1';
export function createCafeInterior(T,L){
 const root=new T.Group(),room=new T.Group(),fixtures=new Map();root.add(room);const meal=createMealAssetLibrary(T);
 const mat=(c,e={})=>new T.MeshStandardMaterial({color:c,roughness:.75,...e});
 const m={wood:mat(0x9d633c),light:mat(0xd9aa72),dark:mat(0x55323d),wall:mat(0xe3c7bf),purple:mat(0x76468e),gold:mat(0xd5a456,{metalness:.3}),tile:mat(0xb98a63),tile2:mat(0xcfa179),cream:mat(0xffe9cf),warm:mat(0xffcb77,{emissive:0xff9e3d,emissiveIntensity:.7}),glass:mat(0xc7eaff,{transparent:true,opacity:.18,depthWrite:false}),leaf:mat(0x678942),pink:mat(0xdb8dd6),skin:mat(0xd6a17e),hair:mat(0x65402d),black:mat(0x302334),coffee:mat(0x74442c)};
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,12,9),cyl=new T.CylinderGeometry(1,1,1,24);
 function mesh(p,g,ma,x,y,z,w=1,h=1,d=1){const o=new T.Mesh(g,ma);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
 const box=(p,x,y,z,w,h,d,ma)=>mesh(p,cube,ma,x,y,z,w,h,d),ball=(p,x,y,z,w,h,d,ma)=>mesh(p,sphere,ma,x,y,z,w,h,d),disk=(p,x,y,z,r,h,ma)=>mesh(p,cyl,ma,x,y,z,r,h,r);
 function flower(p,x,y,z){disk(p,x,y+.19,z,.24,.38,m.light);ball(p,x,y+.45,z,.28,.25,.28,m.leaf);for(let i=0;i<5;i++){const a=i*2.4;ball(p,x+.18*Math.cos(a),y+.61,z+.18*Math.sin(a),.08,.08,.08,m.pink)}}
 function mug(p,x,y,z){disk(p,x,y+.12,z,.115,.23,m.cream);disk(p,x,y+.237,z,.087,.012,m.coffee);box(p,x+.14,y+.13,z,.10,.12,.06,m.cream)}
 function lamp(p,x,y,z){box(p,x,y+.18,z,.08,.32,.12,m.dark);disk(p,x,y,z+.12,.18,.08,m.gold);box(p,x,y-.15,z+.12,.24,.28,.23,m.warm);disk(p,x,y-.31,z+.12,.18,.07,m.gold)}
 function window(p,x,y,z){box(p,x,y,z,1.8,1.85,.14,m.dark);box(p,x,y,z+.085,1.59,1.64,.06,m.warm);box(p,x,y,z+.13,.08,1.65,.06,m.wood);box(p,x,y,z+.13,1.60,.08,.06,m.wood);box(p,x,y-.94,z+.15,1.98,.14,.34,m.light)}
 function counter(p,w,d){box(p,0,.52,0,w,.98,d,m.wood);box(p,0,1.05,0,w+.06,.16,d+.06,m.light);for(let i=0;i<6;i++){const x=-w/2+(i+.5)*w/6;box(p,x,.50,d/2+.01,w/6-.11,.73,.035,m.purple);box(p,x,.50,d/2+.04,w/6-.22,.58,.025,m.wood);}}
 function dish(p,key,x,y,z,s=.46){const a=meal.create(key);a.position.set(x,y,z);a.scale.set(s,s,s);p.add(a);}
 box(room,8,-.13,7,16,.26,14,m.dark);for(let z=0;z<28;z++){const shift=z%2?.75:0;for(let x=-1;x<12;x++){const a=Math.max(0,x*1.5+shift),b=Math.min(16,(x+1)*1.5+shift);if(b-a>.035)box(room,(a+b)/2,.012,z*.5+.25,b-a-.025,.024,.475,(x+z*3)%4?m.tile:m.tile2);}}
 box(room,8,1.7,.12,16,3.4,.24,m.wall);box(room,.12,1.7,7,.24,3.4,14,m.wall);
 for(const x of [.2,4.9,11.1,15.8])box(room,x,1.7,.24,.24,3.4,.28,m.dark);
 for(const z of [.2,4.5,9,13.8])box(room,.24,1.7,z,.28,3.4,.24,m.dark);
 box(room,8,3.38,.15,16.2,.23,.35,m.dark);box(room,.15,3.38,7,.35,.23,14.2,m.dark);
 for(const x of [2.8,13.2])window(room,x,2.15,.28);
 for(const x of [5.3,10.7])lamp(room,x,2.65,.4);
 
 box(room,8,.036,9.8,2.9,.025,6.8,m.purple);box(room,8,.05,9.8,2.73,.012,6.62,m.gold);box(room,8,.062,9.8,2.59,.012,6.48,m.purple);
 for(const o of L.objects){const p=new T.Group();p.position.set(o.x,0,o.y);p.name=o.id;root.add(p);fixtures.set(o.id,p);
 switch(o.kind){
 case 'checkout':counter(p,o.w,o.h);box(p,-1.3,1.22,0,.68,.14,.42,m.black);box(p,-1.3,1.42,0,.10,.35,.10,m.black);box(p,-1.3,1.64,0,.72,.43,.10,m.black);mug(p,.8,1.15,.05);flower(p,2.45,1.15,0);break;
 case 'grocer':for(const x of [-.16,.16]){box(p,x,.25,0,.20,.35,.22,m.dark);ball(p,x,.09,.06,.13,.09,.19,m.black);}ball(p,0,.65,0,.32,.37,.24,m.cream);box(p,0,.62,.20,.45,.53,.08,m.purple);box(p,0,.91,.22,.17,.09,.035,m.gold);const arms=[];for(const x of [-.34,.34]){const a=new T.Group();a.position.set(x,.92,0);p.add(a);ball(a,0,-.16,0,.13,.22,.13,m.cream);ball(a,0,-.41,.08,.10,.13,.10,m.skin);arms.push(a);}ball(p,0,1.25,0,.33,.31,.29,m.skin);ball(p,0,1.45,-.06,.34,.21,.31,m.hair);disk(p,0,1.56,0,.29,.09,m.purple);ball(p,0,1.61,-.01,.28,.10,.27,m.purple);const eyes=[];for(const x of [-.11,.11]){const eye=ball(p,x,1.28,.265,.043,.055,.025,m.black),lid=box(p,x,1.28,.285,.083,.018,.018,m.hair);lid.visible=false;eyes.push({eye,lid});}p.userData.blink=closed=>{for(const {eye,lid} of eyes){eye.visible=!closed;lid.visible=closed;}};ball(p,0,1.12,.26,.07,.022,.025,m.coffee);const prop=new T.Group();prop.position.set(0,.82,.47);p.add(prop);disk(prop,0,0,0,.38,.055,m.gold);dish(prop,MEAL_KEYS[0],0,.045,0,.45);attachTradeNpcRig(T,p,{kind:'cafe',arms,prop,blink:p.userData.blink});break;
 case 'coffee-shelf':counter(p,o.w,o.h);box(p,0,1.75,-.40,o.w,1.4,.13,m.dark);for(let j=0;j<2;j++){box(p,0,1.35+j*.58,0,o.w,.09,.85,m.light);for(let i=0;i<7;i++)mug(p,-1.35+i*.45,1.41+j*.58,.06)}box(p,0,2.54,0,o.w,.13,.9,m.wood);break;
 case 'meal-display':counter(p,o.w,o.h);for(let i=0;i<6;i++)dish(p,MEAL_KEYS[i],-.77+(i%3)*.77,1.14,-.29+Math.floor(i/3)*.58,.47);box(p,0,1.60,0,o.w,.035,o.h,m.glass);box(p,0,1.37,o.h/2,.0+o.w,.47,.028,m.glass);for(const x of [-o.w/2,o.w/2])box(p,x,1.37,0,.045,.47,o.h,m.gold);break;
 case 'cafe-table':disk(p,0,.36,0,.12,.72,m.dark);disk(p,0,.06,0,.34,.12,m.dark);disk(p,0,.77,0,.68,.13,m.light);disk(p,0,.842,0,.56,.015,m.cream);mug(p,-.33,.85,.12);dish(p,MEAL_KEYS[(o.id.endsWith('1')?0:3)],.18,.85,-.06,.37);for(const x of [-1.04,1.04]){box(p,x,.38,0,.53,.12,.53,m.purple);for(const a of [-.19,.19])for(const b of [-.19,.19])box(p,x+a,.18,b,.07,.36,.07,m.dark);box(p,x+Math.sign(x)*.24,.69,0,.10,.58,.54,m.wood);box(p,x+Math.sign(x)*.18,.72,0,.06,.32,.43,m.purple)}break;
 case 'planter':flower(p,0,0,0);break;
 default:throw Error('Unknown cafe fixture');
 }}
 root.name='KEKIP_Cafe_Interior_02';return finishTradeInterior(T,{root,room,fixtures},L,'cafe');
}
