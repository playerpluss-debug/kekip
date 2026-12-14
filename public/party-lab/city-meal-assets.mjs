/* Original KEKIP prepared meals. Reusable Three geometry, no external assets. */
export const MEAL_KEYS=Object.freeze(['meal_grilled_fish','meal_crispy_fish','meal_fish_soup','meal_fish_sandwich','meal_baked_fish','meal_chef_fish']);
export function createMealAssetLibrary(T){
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.72,...extra});
 const m={porcelain:mat(0xffeddc),purple:mat(0x713b99),gold:mat(0xd8aa56,{metalness:.35}),dark:mat(0x6c3830),fish:mat(0xe5a77e),fishTop:mat(0xf5c49a),skin:mat(0x77555a),grill:mat(0x734035),crumb:mat(0xd38a2b),crumbLight:mat(0xf1b94c),cream:mat(0xffe1ab),soup:mat(0xe5a64f,{roughness:.3}),leaf:mat(0x4a8139),lightLeaf:mat(0x94b748),lemon:mat(0xf5cc3c),lemonLight:mat(0xffeea0),carrot:mat(0xe77b31),tomato:mat(0xd94739),sauce:mat(0xa93443,{roughness:.3}),bread:mat(0xbf7734),breadTop:mat(0xe7aa59),seed:mat(0xffe2ab),pan:mat(0x48404e,{metalness:.45}),silver:mat(0xbfb5c2,{metalness:.5})};
 const sphere=new T.SphereGeometry(1,18,12),cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,40),torus=new T.TorusGeometry(1,.075,10,48);
 const bowlGeo=new T.LatheGeometry([[0,.02],[.25,.02],[.28,.045],[.29,.09],[.38,.14],[.48,.24],[.53,.36],[.54,.39],[.51,.40],[.49,.35],[.44,.25],[.35,.15],[.24,.10],[0,.10]].map(([x,y])=>new T.Vector2(x,y)),48);
 const plateGeo=new T.LatheGeometry([[0,.035],[.38,.035],[.43,.055],[.55,.10],[.63,.16],[.65,.19],[.62,.22],[.56,.19],[.45,.13],[.36,.10],[0,.10]].map(([x,y])=>new T.Vector2(x,y)),48);
 function mesh(p,g,ma,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,ma);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
 const ball=(p,x,y,z,w,h,d,ma)=>mesh(p,sphere,ma,x,y,z,w,h,d);
 const box=(p,x,y,z,w,h,d,ma)=>mesh(p,cube,ma,x,y,z,w,h,d);
 const disk=(p,x,y,z,r,h,ma)=>mesh(p,cyl,ma,x,y,z,r,h,r);
 function ring(p,x,y,z,r,ma,flat=.18){const o=mesh(p,torus,ma,x,y,z,r,r,r*flat);o.rotation.x=-Math.PI/2;return o}
 function group(p,x=0,y=0,z=0,rot=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rot;p.add(g);return g}
 function plate(p,royal=false){mesh(p,plateGeo,royal?m.purple:m.porcelain,0,0,0);ring(p,0,.185,0,.60,m.gold);if(royal)ring(p,0,.135,0,.48,m.gold);}
 function leaf(p,x,y,z,s=.12,rot=0){const g=group(p,x,y,z,rot);ball(g,0,0,0,s*.52,s*.17,s,m.leaf);ball(g,0,.012,0,s*.055,.012,s*.76,m.lightLeaf)}
 function lemon(p,x,y,z,r=.13){disk(p,x,y,z,r,.04,m.lemon);disk(p,x,y+.025,z,r*.86,.01,m.lemonLight);for(let i=0;i<6;i++){const a=i*Math.PI/3;const q=box(p,x+Math.cos(a)*r*.40,y+.032,z+Math.sin(a)*r*.40,r*.8,.005,.009,m.cream);q.rotation.y=-a;}}
 function filet(p,x,y,z,rot=0,grilled=true,scale=1){const g=group(p,x,y,z,rot);g.scale.set(scale,scale,scale);ball(g,0,.045,0,.37,.07,.17,m.skin);ball(g,0,.085,0,.37,.11,.16,m.fish);ball(g,-.035,.12,0,.30,.086,.135,m.fishTop);for(let i=0;i<5;i++){const q=ball(g,-.23+i*.105,.184-Math.abs(i-2)*.012,0,.018,.012,.105,grilled?m.grill:m.cream);q.rotation.y=.35;}return g}
 function veg(p,x,y,z,s=1){ball(p,x,y,z,.085*s,.075*s,.08*s,m.tomato);ball(p,x+.11*s,y,z-.055*s,.075*s,.06*s,.08*s,m.carrot);leaf(p,x+.045*s,y+.06*s,z-.07*s,.11*s,.5)}
 function crispy(p,x,y,z,rot=0){const g=group(p,x,y,z,rot);ball(g,0,.07,0,.28,.13,.12,m.crumb);ball(g,0,.115,0,.25,.10,.11,m.crumbLight);for(let i=0;i<22;i++){const a=i*2.399963,xx=Math.cos(a)*(.12+.095*(i%3)/2),zz=Math.sin(a)*.077;ball(g,xx,.195-Math.abs(xx)*.19,zz,.025,.021,.025,i%3?m.crumb:m.cream)}}
 function create(key){if(!MEAL_KEYS.includes(key))throw Error('Unknown meal '+key);const p=new T.Group();p.name=key;
 switch(key){
 case 'meal_grilled_fish':plate(p);filet(p,-.07,.13,.02,-.3);lemon(p,.35,.18,-.24);lemon(p,.44,.19,-.10,.10);leaf(p,-.36,.18,.27,.14,.9);leaf(p,-.26,.18,.32,.12,1.5);break;
 case 'meal_crispy_fish':plate(p);crispy(p,-.14,.13,-.15,-.37);crispy(p,.09,.13,.03,.1);crispy(p,-.12,.13,.22,.47);lemon(p,.37,.18,-.23,.12);leaf(p,.37,.19,.24,.13,.8);break;
 case 'meal_fish_soup':mesh(p,bowlGeo,m.purple,0,0,0);ring(p,0,.39,0,.52,m.gold);disk(p,0,.315,0,.47,.045,m.soup);for(let i=0;i<9;i++){const a=i*2.4,r=.12+.20*(i%3)/2;ball(p,Math.cos(a)*r,.35,Math.sin(a)*r,.065,.032,.055,[m.fishTop,m.carrot,m.lightLeaf][i%3]);}for(let i=0;i<3;i++)leaf(p,-.1+i*.1,.37,-.08+i*.06,.09,i*.7);{const spoon=group(p,.47,.15,.15,-.6);ball(spoon,0,0,-.18,.10,.027,.15,m.silver);box(spoon,0,0,.12,.045,.035,.48,m.silver);}break;
 case 'meal_fish_sandwich':plate(p);{const g=group(p,0,.12,0,-.25);ball(g,0,.07,0,.43,.095,.23,m.bread);ball(g,0,.11,0,.42,.075,.225,m.breadTop);for(let i=0;i<6;i++)ball(g,-.33+i*.13,.18,.10*(i%2?1:-1),.12,.035,.13,m.lightLeaf);filet(g,0,.17,0,0,false,.92);for(let i=0;i<4;i++)ball(g,-.25+i*.17,.35,.05,.10,.035,.10,m.tomato);ball(g,0,.43,0,.44,.12,.235,m.breadTop);for(let i=0;i<10;i++){const a=i*2.4;const q=ball(g,Math.cos(a)*.30,.53-Math.abs(Math.cos(a))*.035,Math.sin(a)*.13,.022,.012,.045,m.seed);q.rotation.y=a}}break;
 case 'meal_baked_fish':{const pan=group(p);disk(pan,0,.075,0,.53,.14,m.pan);ring(pan,0,.17,0,.52,m.gold);for(const x of [-.62,.62]){box(pan,x,.12,0,.23,.09,.20,m.pan);box(pan,x,.17,0,.13,.02,.09,m.gold);}filet(pan,-.05,.16,0,-.1,false,1.03);for(let i=0;i<6;i++){const a=i*Math.PI/3;veg(pan,Math.cos(a)*.36,.21,Math.sin(a)*.36,.72);}break;}
 case 'meal_chef_fish':plate(p,true);for(let i=0;i<5;i++){const a=-.95+i*.37;ball(p,Math.cos(a)*.39,.135,Math.sin(a)*.39,.055,.018,.055,m.sauce);}filet(p,-.12,.15,-.10,-.48,true,.83);filet(p,.03,.23,.04,.32,false,.70);lemon(p,.34,.19,.18,.12);veg(p,-.27,.19,.28,.95);for(let i=0;i<3;i++)leaf(p,.02+i*.07,.38,-.02+i*.02,.09,i*.9);break;
 }return p}
 return {create,dispose(){for(const g of [sphere,cube,cyl,torus,bowlGeo,plateGeo])g.dispose();for(const ma of Object.values(m))ma.dispose();}};
}
