// Room units. Furniture and boutique previews share the same constructors.
export function buildDistrict({T,g,B,C,S,mat,theme:n,kind:k,frame:f,cloth:c,gilt:m,accent:a}){
 const sides=[-1,1],pi=Math.PI,tau=2*pi,white=0xffefcf,ink=0x202237;
 const row=(count,fn)=>{for(let i=0;i<count;i++)fn(i,(i+.5)/count-.5)};
 const slab=(w,h,d,y,color=f,z=0,r=.04)=>B(w,h,d,0,y,z,color,r);
 const disc=(x,y,z,r,color,depth=.05)=>{const o=C(r,r,depth,x,y,z,color);o.rotation.x=pi/2;return o};
 const ball=(x,y,z,r,color,glow=false)=>S(r,x,y,z,color,1,1,1,glow?color:0);
 function rod(x,y,z,X,Y,Z,r,color=m){
   const dir=new T.Vector3(X-x,Y-y,Z-z);
   const o=C(r,r,dir.length(),(X+x)/2,(Y+y)/2,(Z+z)/2,color);
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o;
 }
 function ring(x,y,z,r,color,wire=.023){
   const o=new T.Mesh(new T.TorusGeometry(r,wire,6,32),mat(color));
   o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;
 }
 function base(w,d,h){
   if([0,3,4,9].includes(n)){
     const t=n===3?.62:n===4?.91:.78;
     slab(w*t,h,d*t,h/2,f,0,.13);slab(w*t+.02,.034,d*t+.02,h*.46,m,0,.02);
   }else for(const s of sides){
     if(n===1||n===7)B(w*.13,h,d*.86,s*w*.36,h/2,0,f,.014);
     else for(const t of sides){
       rod(s*w*.42,.042,t*d*.42,s*w*.34,h,t*d*.3,n===5?.045:.056,f);
       C(.057,.06,.044,s*w*.42,.022,t*d*.42,m);
     }
   }
 }
 function back(w,h,y,z){
   const panel=(x,width,height,color,angle=0)=>B(width,height,.16,x,y+height/2,z,color,.064).rotation.z=angle;
   switch(n){
    case 0:row(7,(i,t)=>panel(t*w,.23*w,h*(1-1.45*t*t),i%2?c:a,-t*.67));break;
    case 1:
     B(w,h,.11,0,y+h/2,z,c);
     row(6,(i,t)=>B(.036,h+.08,.14,t*w,y+h/2,z,f));
     for(const u of [.25,.73])B(w,.03,.15,0,y+h*u,z,f);break;
    case 2:
     row(3,(i,t)=>{
       const H=h*(i===1?1:.74);
       panel(t*w,w*.32,H,a);
       for(const s of sides)rod(t*w+s*w*.15,y+H*.62,z+.09,t*w,y+H,z+.09,.022);
       disc(t*w,y+H*.56,z+.09,.064,m);
     });break;
    case 3:
     panel(0,w,h,f);B(.81*w,.69*h,.1,0,y+h*.53,z+.09,c,.05);
     for(const s of sides)B(.045,h*.74,.06,s*w*.444,y+h*.52,z+.081,m,.02,m);break;
    case 4:
     row(5,(i,t)=>{panel(t*w,w*.212,h*.78,c);ball(t*w,y+h*.76,z,w*.099,i%2?white:c)});
     ball(0,y+h*.76+w*.105,z,.082,a);break;
    case 5:
     for(const s of sides)rod(s*w*.48,y,z,s*w*.48,y+h,z,.045);
     rod(-w*.48,y+h,z,w*.48,y+h,z,.045);
     for(const u of [.29,.7])B(w*.94,h*.31,.115,0,y+u*h,z,a);break;
    case 6:row(5,(i,t)=>S(.5,t*w*.91,y+h*.45,z,i%2?c:a,w*.34,h,.18).rotation.z=-t*1.3);break;
    case 7:row(5,(i,t)=>B(w*.2,h*(i%2?.62:1),.17,t*w,y+h*(i%2?.31:.5),z,i%2?c:a,.014));break;
    case 8:
     panel(0,w,h,c);row(6,(i,t)=>B(.028,h*.88,.04,w*t,y+h*.51,z+.08,f));
     row(7,(i,t)=>ball(w*t,y+h*.91,z+.1,.029,m));break;
    case 9:row(5,(i,t)=>S(.5,t*w,y+h*.34,z,i%2?a:c,.37*w,h*(1.31-2*t*t),.27));break;
   }
 }
 function seat(w,low){
   base(w,.77,.36);slab(w,.13,.81,.38,f);
   const count=w>1.6?(n%2?2:3):1;
   row(count,(i,t)=>B(w/count-.013,.2,.81,t*w,.52,.025,c,.096));
   back(w,low?.28:[.72,.52,.97,.8,.53,.63,.76,.52,.77,.49][n],.49,-.359);
   if(low)row(4,(i,t)=>B(.14,.013,.78,w*t,.62,0,i%2?m:a));
   if(!low&&w>1)for(const s of sides){
     const x=s*(w/2-.055);
     if(n%3===0)S(.18,x,.62,0,a,.75,1,2.35);
     else B(.17,n%2?.39:.28,.83,x,.595,0,f,.075);
     B(.34,.33,.16,x*.71,.76,-.096,a,.078).rotation.z=s*.21;
     disc(x*.71,.76,0,.045,m);
   }
 }
 function leaves(x,y,z,r,count,color){
   row(count,(i,t)=>{
     const u=i*2.4;
     const o=S(r,x+Math.cos(u)*r*.76,y+r*(.73+t),z+Math.sin(u)*r*.76,i%2?color:a,.49,1.22,.28);
     o.rotation.order='YXZ';o.rotation.y=-u;o.rotation.z=-.65+t;
   });
 }
 function screen(w,h,x,y,z){
   B(w,h,.11,x,y,z,f);B(w*.9,h*.84,.025,x,y,z+.06,ink);
   row(6,(i,t)=>{const H=h*(.15+.38*Math.abs(Math.sin(i*1.8+n)));
     const bar=B(w*.087,H,.014,x+t*w*.76,y-h*.29+H*.5,z+.08,i%2?a:m,.005,i%2?a:m);
     if(n===7)bar.onBeforeRender=()=>{bar.scale.y=.82+.18*Math.sin(i+performance.now()*.003)}});
 }
 function lamp(alt){
   const h=[1.44,1.06,1.45,1.2,.97,1.37,1.24,1.4,1.52,1.33][n]-(alt?.29:0);
   C(.22,.285,.085,0,.043,0,f);C(.185,.19,.04,0,.102,0,m);
   if(n===5&&!alt){
     rod(0,.11,0,-.34,.88,0,.046,f);rod(-.34,.88,0,0,h,0,.04);disc(-.34,.88,0,.086,m,.116);
   }else C(.032,.049,h-.1,0,(h+.1)/2,0,f);
   const bulb=(x,y,r)=>ball(x,y,0,r,white,true);
   bulb(0,h,.129);
   switch(2*n+Number(alt)){
    case 0:S(.32,0,h+.041,0,c,1,.67,1,c);row(7,(i,t)=>C(.013,.009,.28+.15*(i%2),.57*t,h-.21,.12,m));break;
    case 1:S(.25,0,h,0,a,1.38,.75,.83);disc(.16,h+.04,.177,.045,ink);rod(.09,h+.08,0,.23,h+.36,0,.018);bulb(.23,h+.36,.086);break;
    case 2:C(.24,.24,.53,0,h,0,c,c);row(6,(i,t)=>C(.247,.247,.018,0,h+t*.55,0,f));break;
    case 3:disc(0,h,0,.33,a);disc(0,h,.038,.273,m);ring(0,h,0,.379,f);break;
    case 4:C(.052,.26,.5,0,h+.13,0,a,a);row(6,i=>rod(.26*Math.cos(i*pi/3),h-.12,.26*Math.sin(i*pi/3),0,h+.48,0,.021));break;
    case 5:for(const s of sides){rod(0,h-.4,0,s*.25,h-.17,0,.025);C(.042,.053,.24,s*.25,h-.055,0,c);bulb(s*.25,h+.083,.062)}break;
    case 6:ball(0,h,0,.215,a);ring(0,h,0,.36,m,.038).rotation.set(1.15,.2,.38);break;
    case 7:row(5,(i,t)=>{rod(0,h-.37,0,t*.73,h+.15*Math.cos(i*3),0,.012);bulb(t*.73,h+.15*Math.cos(i*3),.057)});break;
    case 8:for(const s of sides){rod(0,h,0,s*.216,h-.289,0,.018);ball(s*.216,h-.3,0,.14,a,true)}break;
    case 9:S(.34,0,h+.09,0,a,1,.65,1);row(5,(i,t)=>ball(.56*t,h+.21,.21-.4*t*t,.044,white));break;
    case 10:C(.12,.27,.21,0,h+.08,0,a);break;
    case 11:row(8,i=>C(.013,.013,.52,.19*Math.cos(i*pi/4),h,.19*Math.sin(i*pi/4),m));for(const s of sides)C(.21,.21,.044,0,h+s*.26,0,f);break;
    case 12:leaves(0,h-.24,0,.186,7,c);bulb(0,h+.098,.108);break;
    case 13:row(7,i=>S(.16,.17*Math.cos(i*.898),h-.067,.17*Math.sin(i*.898),c,1,.44,1));break;
    case 14:row(5,(i,t)=>B(.093,.19+(i%3)*.116,.19,t*.49,h,0,i%2?a:m,.008,i%2?a:m));break;
    case 15:row(5,(i,t)=>B(.39-.047*i,.066,.11,0,h+.52*t,0,i%2?c:a,.012,m));break;
    case 16:disc(0,h,0,.26,f,.46);disc(0,h,.24,.215,m);bulb(0,h,.18);break;
    case 17:B(.55,.81,.17,0,h,0,c);row(5,(i,t)=>{for(const s of sides)bulb(s*.229,h+t*.83,.047)});break;
    case 18:rod(-.1,h+.35,0,.085,h,0,.055);rod(.085,h,0,-.14,h-.33,0,.048);ring(0,h,0,.39,c);break;
    case 19:ball(0,h,0,.309,c,true);for(const s of sides)rod(0,h-.53,0,s*.216,h-.2,0,.012);break;
   }
   const light=new T.PointLight(m,1.16,2.7);light.position.set(0,h,.2);g.add(light);
 }
 switch(k){
 case 'sofa':seat([2.08,1.84,2.2,1.89,1.96,2.11,1.88,2.23,2.05,2.16][n],false);break;
 case 'bench':seat(1.32+n*.084,true);break;
 case 'stool':case 'chair':{
   const low=k==='stool';
   if(!low&&[0,2,3,6,8].includes(n))seat(.83,false);
   else{
     const r=low?.336:.397;
     if(n%2)base(.68,.66,.49);
     else{C(.13,.29,.39,0,.195,0,f);C(.22,.13,.105,0,.424,0,m)}
     C(r,r*.97,.145,0,.493,0,a);S(r,0,.548,0,c,1,.195,1);
     if(!low)back(r*1.72,.22+n*.036,.49,-.31);
     else if(!n)row(8,i=>ball(.32*Math.cos(i*pi/4),.48,.32*Math.sin(i*pi/4),.048,m));
   }break;
 }
 case 'bed':
   base(1.66,2.31,.4);slab(1.76,.16,2.4,.453);back(1.75,n===2?1.26:.9,.51,-1.16);
   slab(1.64,.27,2.25,.64,c,0,.13);slab(1.7,.159,1.54,.84,a,.36,.079);
   for(const s of sides)B(.68,.174,.42,s*.401,.842,-.76,white,.084).rotation.y=s*.12;
   if([2,6,8].includes(n)){
     for(const s of sides)for(const t of sides)C(.034,.051,2.01,s*.84,1.005,t*1.14,f);
     slab(1.81,.067,2.44,2,c);
     if(n===6)for(const s of sides)leaves(s*.8,1.87,1.12,.128,5,c);
     else for(const s of sides)B(.32,1.42,.18,s*.762,1.32,-1.02,a);
   }
   row(2+n%4,(i,t)=>B(1.68,.018,.036,0,.923,.848+.383*t,i%2?c:m));break;
 case 'table':case 'side':{
   const small=k==='side',w=small?.81:1.55,h=small?.53:[.76,.42,.84,.55,.61,.8,.71,.8,.62,.48][n];
   if(n===0&&!small){
     base(w,.75,.19);slab(w,.11,.78,.212);
     for(const s of sides)B(.065,.47,.71,s*.69,.47,0,f);
     B(1.4,.47,.065,0,.47,-.31,a);
     row(7,(i,t)=>S(.108,t*1.29,.301,.02+.17*Math.cos(i),i%2?c:m,1,.57,1));
     const fish=S(.115,0,.497,.14,m,1.24,.56,.48);
     const eye=disc(.07,.515,.195,.015,ink,.015);eye.position.sub(fish.position).divide(fish.scale);fish.add(eye);
     fish.onBeforeRender=()=>{fish.position.x=.394*Math.sin(performance.now()*.00086)};
   }else if(n===5||n===1){
     for(const s of sides)for(const t of sides)rod(s*w*.39,.048,t*.302,-s*w*.39,h,t*.302,.048,f);
     for(const t of sides)disc(0,h/2,t*.336,.057,m);
   }else if([3,4,6,8].includes(n)){
     C(.21,.32,h,0,h/2,0,f);C(.293,.29,.051,0,h*.57,0,m);
   }else base(w,.69,h);
   if([3,4,6,8].includes(n)){
     const r=small?.41:.677;
     C(r,r*.97,.118,0,h,0,c);C(r*.83,r*.83,.014,0,h+.06,0,m);
     if(n===8)row(6,i=>C(.091,.091,.016,.339*Math.cos(i*pi/3),h+.07,.339*Math.sin(i*pi/3),f));
     if(n===4)C(r,r,.054,0,h-.064,0,a);
     if(n===3)ball(0,h+.184,0,.125,a);
     if(n===6)for(const r of [.269,.384])ring(0,h+.073,0,r,f,.008).rotation.x=pi/2;
   }else{
     slab(w,.1,.825,h,c,0,n===9?.05:.022);
     if(n===2)row(5,(i,t)=>B(.151,.014,.151,t*w*.9,h+.055,0,m).rotation.y=pi/4);
     if(n===7)screen(.58,.35,0,h+.22,-.32);
     if(n===9)row(3,(i,t)=>S(.26,w*t,h-.056,.25,a,1.3,.36,.92));
   }
   if(small||n===1){C(.135,.148,.035,0,h+.08,.081,f);C(.085,.066,.129,0,h+.154,.081,a);C(.076,.076,.01,0,h+.222,.081,m)}
   break;
 }
 case 'light':case 'twin':lamp(k==='twin');break;
 case 'shelf':{
   const w=[1.25,1.53,1.1,1.38,1.54,1.44,1.01,1.25,1.33,1.09][n],height=1.38+.19*(n%4),levels=n%2?5:4;
   base(w,.48,.14);
   for(const s of sides)B(.069,height,.47,s*(w/2-.036),height/2+.12,0,f);
   row(levels,(i)=>{
     const y=.17+i*(height-.05)/(levels-1);
     slab(w,.068,.5,y,i===levels-1?m:f);
     if(i===levels-1)return;
     if(n===2||n===3||n===7)B(.04,height/(levels-1),.43,(i%2?1:-1)*w*.13,y+.18,0,a);
     if(i%2===0)row(4,(j,t)=>{
       const h=.185+.029*((n+j)%4);
       B(.068,h,.24,t*.34-w*.25,y+h/2+.035,.04,[c,a,m,c][j],.009);
       B(.067,.018,.012,t*.34-w*.25,y+.112,.165,f);
     });
     if(i%2)B(w*.57,.24,.406,-w*.102,y+.156,0,c);
     if(i%2)B(.135,.028,.053,-w*.11,y+.16,.218,m);
     if(i%2===0||n===7){C(.064,.114,.18,w*.285,y+.12,.036,a);ball(w*.285,y+.245,.036,.064,m)}
   });
   if(n===5)for(const s of sides)rod(-s*w*.45,.22,-.24,s*w*.45,height,-.24,.025);
   else if(n!==3)back(w,.33,height+.08,-.165);break;
 }
 case 'cabinet':
   base(1.27,.64,.19);slab(1.25,.63,.61,.48);slab(1.32,.075,.68,.807,m);
   for(const s of sides){B(.56,.516,.083,s*.299,.466,.315,c);disc(s*.107,.483,.377,.051,m)}
   if(!n)S(.61,0,.841,0,a,1,.43,.5);break;
 case 'tech':case 'console':{
   const small=k==='console',h=small?.38:n===7?1:.65;
   base(small?.79:1.35,.61,h-.15);slab(small?.91:1.45,.18,.69,h-.09);
   if(small){
     B(.65,.32,.38,0,h+.16,0,c);
     if(n===0||n===1){disc(-.133,h+.16,.2,.121,f);row(4,(i,t)=>B(.12,.016,.023,.158,h+.169+t*.23,.2,m));rod(.22,h+.31,0,n?.39:.07,h+.68,0,.016)}
     if(n===1)back(.64,.208,h+.29,-.11);
     if(n===2){B(.67,.42,.074,0,h+.49,-.18,f);ring(0,h+.55,-.12,.137,m);ball(0,h+.45,0,.097,a)}
     if(n===3){rod(0,h+.32,0,0,h+.59,0,.032);disc(0,h+.61,0,.251,a).rotation.x=1.08;ball(0,h+.624,.111,.06,m)}
     if(n===4){disc(0,h+.163,.198,.146,f);rod(0,h+.17,.23,.086,h+.22,.23,.012);C(.23,.083,.129,0,h+.381,0,m)}
   }else if(n===7){
     slab(1.1,.99,.55,1.467,a,-.103);screen(.989,.712,0,1.48,.178);
     slab(1.24,.14,.7,1.943,m);slab(1.34,.12,.53,1.026,f,.293);
     for(const s of sides){rod(s*.37,1.07,.382,s*.37,1.242,.382,.023);ball(s*.37,1.25,.382,.066,a);C(.06,.06,.046,s*.191,1.091,.378,c)}
   }else if([0,3,6,8].includes(n)){
     if(n===0){disc(0,1.103,0,.467,f);disc(0,1.103,.04,.406,a);ring(0,1.103,.083,.298,m);rod(0,1.103,.09,.203,1.383,.09,.015)}
     if(n===3)row(3,(i,t)=>screen(.494,.616,t*1.52,1.027,-.112));
     if(n===6){screen(.76,.63,-.244,1,-.07);leaves(.42,.7,0,.18,6,c)}
     if(n===8){screen(1.65,.89,0,1.212,-.16);for(const s of sides)disc(.546*s,.751,.17,.124,ink,.235)}
     B(.53,.042,.17,0,h+.025,.211,c);
   }else if(n===2){row(9,(i,t)=>{const height=1.24-Math.abs(t);C(.054,.057,height,t*1.216,h+height/2,-.12,m)});row(14,(i,t)=>B(.072,.083,.268,t*1.192,h+.045,.144,i%3?white:ink))}
   else if(n===4){
     C(.312,.312,.045,-.203,h+.017,0,ink);C(.09,.09,.058,-.203,h+.036,0,c);
     rod(.398,h+.12,-.2,.021,h+.113,.072,.018);slab(1.325,.669,.081,h+.31,a,-.31);
   }else{
     slab(1.298,.641,.51,h+.318,c);
     for(const s of sides){disc(s*.315,h+.33,.286,.232,f);disc(s*.315,h+.33,.32,.117,m);disc(s*.315,h+.33,.36,.043,a)}
     if(n===1)row(6,(i,t)=>B(.018,.43,.036,t*.19,h+.319,.27,f));
     if(n===5)for(const s of sides){ring(s*.315,h+.33,.361,.178,a);rod(s*.317,h+.328,.382,0,h+.083,.382,.018)}
     if(n===9)for(const s of sides)rod(0,h+.61,0,s*.39,h+1,0,.022);
   }break;
 }
 case 'plant':case 'tree':{
   const tree=k==='tree',h=tree?.54:.28+.045*(n%4);
   C(.294,.211,h,0,h/2,0,n===7?ink:f);C(.313,.314,.068,0,h,0,c);C(.26,.256,.029,0,h+.029,0,0x482e30);
   const H=tree?1.83:h+[.55,.7,.69,.67,.62,.93,.88,.51,1.26,.77][n];
   if(tree||n===1||n===8){
     rod(0,h,0,-.128,H-.311,0,.058);rod(-.128,H-.311,0,.073,H,0,.046);
     if(tree&&!n)row(3,(i,t)=>ball(.207*t,H-.249,.103,.095,m));
     if(n===8||tree&&!n)leaves(.073,H,0,.294,9,c);
     else row(3,(i,t)=>{rod(-.086,H-.32,0,t*.91,H-.18*i,0,.033);S(.25,t*.91,H-.18*i,0,i%2?a:0x679352,1.15,.52,.87)});
   }else if(n===3||n===7){
     row(3,(i,t)=>{const r=H-h-.23*Math.abs(t)*3;
       if(n===7)B(.151,r,.17,t*.49,h+r/2,0,c,.019);
       else S(.119,t*.453,h+r/2,0,i%2?c:a,1,r/.212,1);
       ball(t*.453,h+r,0,.061,m)});
   }else if(n===0||n===5){
     row(n?7:11,(i,t)=>S(.093,t*.44,(H+h)/2,.121*Math.sin(i*2.3),i%2?a:c,.54,(H-h)*(4.1+Math.cos(i)),.48).rotation.z=-t*.91);
   }else{
     leaves(0,h+.031,0,(H-h)*.443,8,n===4?0x79ab63:c);
     if(n===2){for(const s of sides)row(4,(i,t)=>ball(.29*s,h-.063*i,.098,.066,i%2?c:a))}
     else if(n!==6)row(5,(i,t)=>{const y=H-.29*Math.abs(t);rod(0,h,0,t*.74,y,0,.013,0x73a865);ball(t*.74,y,0,n===9?.132:.069,n===9?white:a)});
   }break;
 }
 case 'rug':{
   if([0,2,3,6,9].includes(n)){
     C(.963,.961,.022,0,.011,0,f);
     if(n===0||n===3)row(n?4:3,(i,t)=>ring(n?t*.36:0,.028,0,.781-i*.174,i%2?m:c,.021).rotation.x=pi/2);
     else row(n===2?8:6,i=>{
       const u=tau*i/(n===2?8:6);
       S(.32,.583*Math.cos(u),.022,.583*Math.sin(u),i%2?c:a,n===9?1.27:1,.042,n===9?1:.54).rotation.y=-u;
     });
     C(.206,.206,.016,0,.03,0,m);
   }else{
     const w=n===8?1.012:2.11,d=n===8?2.61:1.41;
     slab(w,.022,d,.011,c);
     if(n===4||n===7)row(5,(i,t)=>row(3,(j,v)=>B(.344,.013,.384,w*t,.026,d*v,(i+j)%2?a:f,n===4?.052:0)));
     else for(const s of sides)B(.063,.013,d-.09,w*.409*s,.026,0,m);
     if(n===4)row(7,(i,t)=>{for(const s of sides)S(.134,t*w,.018,s*.69,m,1,.091,1)});
     if(n===5)row(6,(i,t)=>B(.114,.014,1.13,w*t*.86,.026,0,f).rotation.y=.31);
     if(n===1)row(5,(i,t)=>B(.022,.012,d,w*t,.026,0,f));
   }break;
 }
 case 'art':case 'banner':{
   const flag=k==='banner',w=flag?.809:1.24,h=flag?1.423:1.06,y=h/2+.65;
   // Movable frames for homes without wall snapping.
   slab(w*.91,.08,.34,.04);for(const s of sides)B(.054,.72,.08,s*w*.36,.39,0,f);
   slab(w+.124,h+.12,.115,y);slab(w,h,.042,y,c,.072);
   if(flag){
     rod(-.532,y+h*.551,0,.532,y+h*.551,0,.036);
     row(3,(i,t)=>{
       const Y=y+t*h;
       if(n===1)rod(.18*t,y-.63,.11,.41*t,y+.66,.11,.025,0x486640);
       else if(n===2)B(.207,.207,.034,0,Y,.104,i===1?a:m).rotation.z=pi/4;
       else if(n===0)row(6,(j,u)=>disc(u*.7,Y+.062*Math.sin(j),.107,.074,j%2?m:f,.023));
       else{disc(0,Y,.11,.176,a);if(n===3)disc(t*.25,Y,.142,.137,f);else ball(0,Y,.165,.059,m)}
     });
   }else if(n===6){
     rod(-.36,y-.374,.13,.36,y+.374,.13,.023,f);
     row(5,(i,t)=>S(.164,t*.72,y+t*.737+(i%2?.112:-.112),.128,i%2?a:f,.54,1,.128).rotation.z=i%2?.16:1.48);
   }else if(n===1||n===8){
     disc(.241,y+.186,.118,.218,a);
     row(4,(i,t)=>B(.382,.382,.038,t*.994,y-.229+.063*(i%2),.163,i%2?f:m).rotation.z=pi/4);
     if(n===8)row(6,(i,t)=>B(.107,.141,.03,t*1.095,y+.41,.139,ink).rotation.z=-.45);
   }else if(n===7){
     for(const s of sides)for(const [x,v] of [[1,2],[2,1],[3,0],[2,-1],[1,-2],[1,0],[0,-1]])B(.125,.125,.034,s*x*.127,y+v*.127,.118,a,0);
   }else if(n===9)row(4,i=>{const o=ring(0,y-.05,.121,.43-.081*i,[a,f,m,white][i]);o.scale.y=.81});
   else if(n===3){disc(0,y,.132,.424,m);disc(.079,y+.024,.17,.361,f)}
   else{
     const count=[9,0,8,0,5,12][n];
     row(count,i=>{const u=tau*i/count;
       if(n===5)B(.16,.128,.05,.364*Math.cos(u),y+.364*Math.sin(u),.139,f).rotation.z=u;
       else S(.186,.231*Math.cos(u),y+.231*Math.sin(u),.127,i%2?a:f,1,n===0?.24:n===4?.86:.55,.113).rotation.z=u});
     disc(0,y,.17,n===5?.32:.116,m);
   }break;
 }
 case 'kitchen':case 'bar':{
   const cart=k==='bar',w=cart?1.053:1.66,h=cart?.766:.9;
   if(cart)for(const s of sides)for(const t of sides)disc(s*.411,.095,t*.251,.095,ink,.071);
   else base(w,.69,.16);
   slab(w,h-.19,.635,(h+.142)/2);slab(w+.075,.086,.736,h,c);
   row(cart?2:3,(i,t)=>{B(w/(cart?2:3)-.04,h-.264,.05,w*t,(h+.154)/2,.331,i%2?a:c);B(.132,.035,.043,w*t,h-.174,.371,m)});
   if(cart){
     if(n===0){for(const s of sides)rod(s*.46,h,0,s*.46,1.51,0,.022);row(5,(i,t)=>B(.236,.061,.769,t*1.18,1.54,0,i%2?white:a))}
     if(n===1){rod(-.48,1.13,-.26,.48,1.13,-.26,.022);for(const s of sides)rod(s*.478,h,-.26,s*.478,1.13,-.26,.023);B(.73,.206,.041,0,1.011,-.26,a)}
     if(n===2)row(5,(i,t)=>{const H=.28+.09*(i%3);B(.141,H,.15,t*.864,h+H/2,-.19,i%2?c:a);B(.129,.043,.146,t*.864,h+H,-.19,m)});
     if(n===3)for(const s of sides)ring(s*.42,.921,0,.298,m).rotation.y=pi/2;
     if(n===4){for(const s of sides)C(.024,.024,.447,s*.423,h+.231,-.143,m);slab(.96,.044,.346,1.218,c,-.13);row(5,(i,t)=>ball(.78*t,1.292,-.13,.064,i%2?a:white))}
   }
   if(!cart&&[2,5,6].includes(n))back(w,.76,h,-.29);
   if(!cart&&n===5){slab(.98,.2,.41,1.69,m);C(.179,.12,.34,0,1.923,-.108,f)}
   if(!cart&&[3,4,7,8,9].includes(n)){
     const H=n===7?.944:.647;
     B(.762,H,.501,-.339,h+H/2,0,a);
     if(n===7)screen(.613,.611,-.339,h+.463,.253);
     else if(n===8)row(6,(i,t)=>ball(-.339+t*.61,h+.56+.04*(i%2),.25,.095,white));
     else{B(.572,.328,.071,-.339,h+.29,.249,ink);row(3,(i,t)=>disc(-.339+.429*t,h+.542,.276,.041,m))}
   }else{
     C(.21,.156,.172,-w*.231,h+.132,0,n===0?c:a);
     if(n===1)S(.18,-w*.231,h+.217,0,f,1,.51,1);
     if(n===2||n===3)C(.068,.133,.192,-w*.231,h+.309,0,m);
     if(n===4)row(3,(i,t)=>ball(-w*.23+t*.36,h+.242,0,.086,white));
   }
   row(n%3+2,(i,t)=>{const H=.148+.047*((i+n)%4),x=w*.245+t*.404;
     C(.067,.063,H,x,h+H/2+.045,.064,i%2?m:a);C(.044,.054,.059,x,h+H+.073,.064,f)});
   break;
 }
 case 'relic':case 'model':{
   const form=n*2+Number(k==='model');
   C(.39,.44,.142,0,.071,0,f);C(.392,.393,.041,0,.153,0,m);
   switch(form){
    case 0:C(.363,.342,.16,0,.251,0,c);ball(0,.442,0,.211,white);ring(0,.366,0,.322,m).rotation.x=pi/2;break;
    case 1:case 9:
     rod(0,.18,0,0,1.04,0,.057,form===1?a:f);
     row(form===1?6:9,(i,t)=>{const x=(i%2?1:-1)*(.231+t*.21),y=.751+t*.957;
       rod(0,y-.205,0,x,y,0,.034,a);ball(x,y,0,form===1?.054:.114,i%2?c:m)});break;
    case 2:case 13:
     row(form===2?4:6,(i,t)=>S(.288,.064*Math.sin(i),.239+i*.145,-.081,f,1.132,.442,.81));
     B(.146,form===2?.42:.71,.051,0,form===2?.433:.551,.121,0x65cbea);
     row(4,(i,t)=>ball(t*.41,.222,.213,.059,c));break;
    case 3:
     for(const s of sides)C(.054,.082,1.16,s*.287,.72,0,a);
     slab(.96,.075,.228,1.32);slab(.833,.073,.135,1.104,a);disc(0,.816,0,.151,m);rod(0,.928,0,0,1.12,0,.016);break;
    case 4:
     slab(1.23,.811,.483,.56);B(.859,.564,.049,0,.511,.24,ink);slab(1.39,.105,.55,.991,m);
     row(6,(i,t)=>{const o=S(.108,t*.694,.419,.29,i%2?m:0xff6229,.91,1.6,.43,0xfc5b21);o.onBeforeRender=()=>{o.scale.y=1.29+.54*Math.sin(performance.now()*.006+i*2)}});break;
    case 5:
     row(5,(i,t)=>{const h=.65-t*t*1.74;C(.082,.122,h,t*.65,h/2+.17,0,i%2?a:c);C(.001,.084,.243,t*.65,h+.29,0,m)});break;
    case 6:case 18:{
     C(.047,.101,.319,0,.321,0,f);ring(0,.861,0,.457,m,.046);
     if(form===6){ball(0,.867,0,.22,a);const orbit=ring(0,.866,0,.346,c);orbit.rotation.x=.87;const moon=ball(.346,0,0,.073,m);orbit.add(moon);orbit.onBeforeRender=()=>{orbit.rotation.z=performance.now()*.00054}}
     else{disc(0,.859,0,.428,a);row(3,i=>ring(0,.859,.057,.294-i*.074,i%2?white:f,.014))}
     break;
   }
   case 7:
    slab(.67,.251,.418,.391,c);for(const s of sides)for(const t of sides)disc(s*.216,.287,t*.22,.113,f,.083);
    rod(0,.451,0,0,.814,0,.026);disc(0,.799,0,.161,m);break;
   case 8:case 15:
    for(const s of sides)for(const t of sides)C(.022,.022,.716,s*.264,.521,t*.229,f);
    slab(.64,.088,.563,.895,a);
    if(form===8)row(3,i=>{C(.217-i*.038,.223-i*.038,.123,0,.238+i*.131,0,i%2?c:white);ball(.118-i*.04,.307+i*.131,.103,.038,a)});
    else{rod(0,.851,0,0,.547,0,.018);for(const s of sides)rod(0,.571,0,s*.079,.453,0,.018);row(5,(i,t)=>ball(t*.403,.248,.14*Math.cos(i),.072,i%2?c:m))}
    break;
   case 10:
    C(.319,.319,.721,0,.53,0,m);for(const s of sides)C(.339,.339,.065,0,.524+s*.283,0,f);disc(0,.622,.32,.131,white);rod(0,.62,.351,.071,.672,.351,.012,f);C(.092,.12,.29,0,1,0,a);break;
   case 11:
    C(.071,.153,.911,-.186,.626,0,m);B(.981,.103,.146,0,1.071,0,f);rod(.329,1,0,.329,.556,0,.024);B(.208,.212,.197,.329,.531,0,a);break;
   case 12:
    leaves(0,.182,0,.221,8,c);for(const t of [0,pi/2])ring(0,.514,0,.386,m,.014).rotation.y=t;ball(0,.926,0,.046,a);break;
   case 14:
    row(8,(i,t)=>{C(.216,.216,.074,.077*Math.sin(i),.212+i*.081,0,i%2?c:m)});disc(0,.998,0,.217,m);disc(0,.998,.041,.143,f);break;
   case 16:
    for(const s of sides)rod(s*.24,.161,0,0,.851,0,.038);B(.557,.373,.339,0,.878,0,f);disc(0,.876,.23,.139,m,.196);
    for(const s of sides){disc(s*.156,1.166,0,.158,a,.151);disc(s*.156,1.166,.081,.057,m)}break;
   case 17:
    row(7,(i,t)=>{const h=.263+.138*((i*5)%4);B(.106,h,.167,t*.703,h/2+.169,0,i%2?a:c);row(3,(j,u)=>B(.049,.027,.011,t*.703,h/2+.18+u*h,.089,m))});break;
   case 19:
    C(.174,.112,.204,0,.268,0,f);for(const s of sides)rod(s*.14,.342,0,s*.226,.884,0,.016);
    row(8,i=>S(.237,.183*Math.cos(i*pi/4),1,.183*Math.sin(i*pi/4),i%2?a:c,1,1.85,1));break;
   }break;
 }
 }
}
