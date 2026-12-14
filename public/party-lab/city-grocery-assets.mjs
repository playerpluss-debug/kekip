/* Original reusable grocery assets. Units: base at y=0, nominal width <=1.2, height <=1.45.
   Shared geometry/material library for shelves, previews and future cooking stations. */
export const GROCERY_KEYS=Object.freeze(['grocery_salt','grocery_lemon','grocery_flour','grocery_oil','grocery_vegetables','grocery_spice','grocery_sauce','grocery_bread']);
export function createGroceryAssetLibrary(T){
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.68,...extra});
 const m={cream:mat(0xffecd1),white:mat(0xfbf7e9),purple:mat(0x783eaa),gold:mat(0xc99b49,{metalness:.35}),dark:mat(0x52364e),bag:mat(0xd9ba86),flour:mat(0xf0d7a6),lemon:mat(0xf5cc3e),lemonLight:mat(0xffed8d),green:mat(0x678d35),leaf:mat(0x3f713a),lightLeaf:mat(0x9cbf51),carrot:mat(0xe98631),tomato:mat(0xd7453c),oil:mat(0xf0bc39,{roughness:.3}),glass:mat(0xffd365,{roughness:.24}),spice:mat(0xb94330),sauce:mat(0x9d2b40),bread:mat(0xc77b2b),crust:mat(0xe6a54c),breadCut:mat(0xffd98e)};
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,16,12),cyl=new T.CylinderGeometry(1,1,1,24),cone=new T.ConeGeometry(1,1,16),torus=new T.TorusGeometry(1,.08,8,24);
 function mesh(p,g,ma,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,ma);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 const box=(p,x,y,z,w,h,d,ma)=>mesh(p,cube,ma,x,y,z,w,h,d);
 const ball=(p,x,y,z,w,h,d,ma)=>mesh(p,sphere,ma,x,y,z,w,h,d);
 const cylinder=(p,x,y,z,r,h,ma)=>mesh(p,cyl,ma,x,y,z,r,h,r);
 function leaf(p,x,y,z,s,rot=0){const q=ball(p,x,y,z,s*.55,s*.17,s,m.leaf);q.rotation.y=rot;return q;}
 function label(p,y,z,w,h,variant){box(p,0,y,z,w,h,.018,m.cream);box(p,0,y+h*.34,z+.011,w*.89,h*.11,.012,m.purple);box(p,0,y-h*.34,z+.011,w*.89,h*.11,.012,m.gold);
 if(variant==='salt'){for(const [x,dy] of [[0,0],[-.10,.07],[.10,.07]]){const q=box(p,x,y+dy,z+.025,.10,.10,.02,m.white);q.rotation.z=.78;}}
 if(variant==='flour'){for(let i=-1;i<=1;i++){box(p,i*.055,y,z+.025,.019,h*.46,.016,m.gold);for(const a of [-1,1]){const q=ball(p,i*.055+a*.022,y+.02,z+.03,.025,.046,.012,m.gold);q.rotation.z=a*.6;}}}
 if(variant==='oil'){const q=ball(p,0,y+.02,z+.028,.075,.10,.015,m.gold);mesh(p,cone,m.gold,0,y+.065,z+.026,.055,.10,.023);}
 if(variant==='spice'){const q=ball(p,0,y,z+.026,.15,.047,.016,m.spice);q.rotation.z=.35;box(p,.12,y+.055,z+.028,.045,.07,.02,m.green);}
 if(variant==='sauce'){ball(p,0,y,z+.027,.105,.075,.019,m.tomato);leaf(p,0,y+.065,z+.04,.065,1);}
 }
 function jar(p,ma,variant,r=.32,h=.60){cylinder(p,0,h/2+.04,0,r,h,ma);ball(p,0,.065,0,r,.063,r,ma);ball(p,0,h+.02,0,r,.08,r,ma);cylinder(p,0,h+.095,0,r*.94,.12,m.gold);for(let i=0;i<24;i++){const a=i*Math.PI/12;const q=box(p,Math.cos(a)*r*.94,h+.095,Math.sin(a)*r*.94,.024,.09,.026,m.dark);q.rotation.y=-a;}label(p,h*.49,r+.012,r*1.43,h*.56,variant);}
 function make(key){if(!GROCERY_KEYS.includes(key))throw Error('Unknown grocery asset '+key);const p=new T.Group();p.name=key;
 switch(key){
 case 'grocery_salt':jar(p,m.white,'salt',.30,.53);for(let i=0;i<5;i++){const a=i*2.4;const q=box(p,Math.cos(a)*.13,.69,Math.sin(a)*.13,.035,.009,.035,m.dark);q.rotation.y=a;}break;
 case 'grocery_lemon':{ball(p,-.15,.29,0,.34,.28,.27,m.lemon);for(const x of [-.46,.16])ball(p,x,.29,0,.07,.11,.09,m.lemon);leaf(p,-.05,.54,-.03,.23,.45);const half=cylinder(p,.30,.17,.16,.25,.22,m.lemon);const flesh=cylinder(p,.30,.286,.16,.221,.013,m.lemonLight);for(let i=0;i<8;i++){const a=i*Math.PI/4;const q=box(p,.30+Math.cos(a)*.11,.295,.16+Math.sin(a)*.11,.21,.01,.012,m.white);q.rotation.y=-a;}break;}
 case 'grocery_flour':ball(p,0,.39,0,.37,.38,.24,m.flour);box(p,0,.085,0,.58,.15,.39,m.bag);ball(p,0,.70,0,.25,.12,.17,m.bag);box(p,0,.76,0,.35,.07,.23,m.purple);ball(p,0,.82,0,.23,.08,.14,m.flour);label(p,.39,.245,.35,.32,'flour');break;
 case 'grocery_oil':cylinder(p,0,.42,0,.245,.73,m.oil);ball(p,0,.79,0,.245,.16,.245,m.glass);cylinder(p,0,.94,0,.112,.25,m.glass);cylinder(p,0,1.09,0,.13,.10,m.purple);box(p,-.13,.53,.201,.045,.44,.012,m.lemonLight);label(p,.43,.251,.33,.36,'oil');break;
 case 'grocery_vegetables':{box(p,0,.085,0,.97,.17,.72,m.bag);for(const z of [-.36,.36])box(p,0,.22,z,.97,.27,.065,m.bag);for(const x of [-.48,.48])box(p,x,.22,0,.065,.27,.72,m.bag);ball(p,-.22,.43,-.06,.24,.24,.24,m.green);for(let i=0;i<6;i++){const a=i*2.4;const q=ball(p,-.22+Math.cos(a)*.13,.47,-.06+Math.sin(a)*.13,.15,.14,.15,i%2?m.lightLeaf:m.leaf);q.rotation.y=a;}ball(p,.23,.38,.19,.18,.15,.17,m.tomato);leaf(p,.23,.53,.19,.10);for(let i=0;i<2;i++){const q=mesh(p,cone,m.carrot,.16+i*.23,.42,-.12,.12,.49,.12);q.rotation.x=1.05;leaf(p,.16+i*.23,.53,-.30,.17,.3);}break;}
 case 'grocery_spice':jar(p,m.spice,'spice',.27,.49);break;
 case 'grocery_sauce':jar(p,m.sauce,'sauce',.31,.64);break;
 case 'grocery_bread':{ball(p,0,.25,0,.48,.25,.30,m.bread);ball(p,0,.29,0,.45,.23,.29,m.crust);for(let i=0;i<4;i++){const q=box(p,-.28+i*.18,.48-Math.abs(i-1.5)*.035,0,.052,.025,.34,m.breadCut);q.rotation.y=-.38;}break;}
 }return p;}
 return {create:make,dispose(){for(const g of [cube,sphere,cyl,cone,torus])g.dispose();for(const ma of Object.values(m))ma.dispose();}};
}
