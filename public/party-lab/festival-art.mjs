import {games} from './festival-index.mjs'
const {sin,cos,PI,abs,max,min}=Math;
const ink=0x211d39,cream=0xfff3dc,gold=0xffc044,red=0xff405d,blue=0x34afff,mint=0x50ffbe,iron=0x8894b6,wood=0xad5939;
export const food=[red,0x91df48,0xffce39,0xa368fb];
const palettes={
 convoy:[0xff9977,0x403749,0x695467],fuse:[0x2b1445,0x403063,0x473975],market:[0x71b8cc,0x789ca6,0x90b5bc],
 rubble:[0x982937,0x983347,0xfa6234],coop:[0x99dcec,0x71a849,0x7eb64e],highway:[0x596697,0x383858,0x413f60],
 polarity:[0x0a204a,0x1c3559,0x284363],stalls:[0xe590cd,0xa065a0,0xb474a8],jets:[0x83c9ff,0x626495,0x855880],
 vault:[0x181e3b,0x344059,0x3c4d68],swap:[0x523091,0x434687,0x4d5291],den:[0x100f27,0x30304b,0x393558]
};
export function studio(T,k){
 const scene=new T.Scene(),[sky,floor,tile]=palettes[k],accent=games[k].at(-2);
 scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,38,82);
 scene.add(new T.HemisphereLight(0xfff6ee,0xbba4ff,k==='den'?1.16:1.82));
 const sun=new T.DirectionalLight(0xffecd3,2.05);sun.position.set(-8,16,6);scene.add(sun);
 const lamp=new T.PointLight(accent,90,20);lamp.position.set(0,6,0);scene.add(lamp);
 const mat=new T.MeshStandardMaterial({roughness:.68,flatShading:true}),bright=new T.MeshBasicMaterial();
 const parts={},dummy=new T.Object3D(),color=new T.Color();
 function shape(name,geo,count,material=mat){
 const batch=new T.InstancedMesh(geo,material,count);scene.add(batch);parts[name]=batch;batch.frustumCulled=false;batch.count=0;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
 return (c,x,y,z,w,h=w,b=w,rx=0,ry=0,rz=0)=>{
 if(batch.count>=count)return;
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,b);dummy.updateMatrix();
 batch.setMatrixAt(batch.count,dummy.matrix);batch.setColorAt(batch.count++,color.set(c))
 }}
 const box=shape('panel',new T.BoxGeometry(),2300),light=shape('strip',new T.BoxGeometry(),950,bright),
 orb=shape('orb',new T.SphereGeometry(.5,12,8),750),rod=shape('rim',new T.CylinderGeometry(.5,.5,1,16),560),
 cone=shape('cone',new T.CylinderGeometry(.04,.5,1,7),300),ring=shape('ring',new T.TorusGeometry(.5,.038,5,32),240,bright),
 gem=shape('stone',new T.IcosahedronGeometry(.56),500),spark=shape('spark',new T.OctahedronGeometry(.57),380,bright);
 const halo=(c,x,y,z,r)=>ring(c,x,y,z,r,r,r,PI/2);
 const shadow=(x,z,r,y=0)=>rod(0x322940,x,y+.024,z,r,.026,r*.82);
 function tree(x,z,i){
 rod(wood,x,1,z,.42,2);for(let j=0;j<3;j++)cone([0x237866,0x30a972,0x8acf58][j],x,1.6+j*.76,z,2.7-j*.41,2.4,2.7-j*.41,0,i)
 }
 function building(x,z,h,i){
 const c=[0x514977,0x756ba2,0x3d5576][i%3];
 box(c,x,h/2-10,z,3.8,h,3.8);box(ink,x,h-10,z,4,.25,4);box(iron,x+.6,h-9.6,z,1,.65,1);
 for(let j=1;j<h;j+=1.55)for(let a of [-1,0,1])light((i+a+j)%3<1?gold:0x94d8ff,x+a,h-10-j,z+1.92,.62,.56,.04)
 }
 function road(x,z,y,len,w,t){
 box(0x393749,x,y-.15,z,w,.26,len);
 for(let i=-1;i<=1;i++)for(let j=0;j<len;j+=4)light(cream,x+i*5.3+2.6,y,z-len/2+(j+t)%len,.13,.045,2)
 }
 function scenery(r,t,focus){
 const {R,L}=r.meta,race=k==='highway'||k==='swap',z0=race?-L/2:0;
 if(k==='convoy'){
 road(0,0,-3,64,27,t*12);
 for(let i=0;i<18;i++){const z=(i*4+t*12)%72-36;for(const s of [-1,1]){box(i%2?red:cream,s*12,-2.6,z,.6,.95,4);gem(i%2?0xcc7052:0xa44658,s*17,-2,z,7,6+4*sin(i),6)}}return}
 if(k==='jets'||k==='rubble')for(let i=0;i<28;i++)building(1.5*(R+3)*sin(i*PI/14),1.5*(R+3)*cos(i*PI/14),6+i%8,i);
 if(k==='jets'){
 for(let i=0;i<12;i++){const x=18*sin(i+t*.05),z=17*cos(i+t*.05);orb(cream,x,-5,z,6,2,4);orb(cream,x+1,-4,z,3,2.4,3)}
 for(const a of [-1,1]){light(accent,a*R,0,0,.12,.14,R*2);light(accent,0,0,a*R,R*2,.14,.12)}return}
 if(k==='rubble'){box(0xfe4221,0,-11,0,48,.5,48);for(let i=0;i<80;i++)orb(gold,12*sin(i*23),-10.76+.2*sin(i+t*3),12*cos(i),1,.42,1);return}
 if(k==='polarity'){
 const rad=r.meta.radius||R;rod(ink,0,-.64,0,rad*2,1.2);rod(floor,0,-.1,0,rad*2,.18);
 for(let i=0;i<4;i++)halo(i===3?accent:0x415e87,0,.03,0,rad*(i+1)*.5);
 for(let i=0;i<32;i++){const a=i*PI/16;light(i%2?blue:red,(rad-.6)*sin(a),.03,(rad-.6)*cos(a),.22,.06,.6,0,a)}return}
 const length=race?L+8:R*2+1;
 box(ink,0,-.58,z0,R*2+1,1,length);
 const cols=10,rows=Math.ceil(length/2.6),w=2*R/cols,b=length/rows;
 for(let j=0;j<rows;j++){
 const z=z0+(j-(rows-1)*.5)*b;if(abs(z-focus)>26)continue;
 for(let i=0;i<cols;i++)box((i+j)%2?tile:floor,(i-4.5)*w,-.077,z,w-.024,.15,b-.024)}
 if(race){
 for(let j=0;j<=L;j+=k==='swap'?20:9){
 if(abs(-j-focus)>28)continue;
 box(k==='swap'?0x6e429e:0x638479,0,.02,-j,R*2,.045,2.15);
 for(let i=-3;i<=3;i++)for(const a of [-1,1])light(mint,i*2+a*.21,.06,-j,.16,.035,.72,0,a*.74)}
 for(let i=0;i<20;i++)for(let j=0;j<2;j++)box((i+j)%2?cream:ink,(i-9.5)*R/10,.1,-L+j*.7,R/10,.12,.7);
 if(k==='highway')for(let j=1;j<18;j+=3)for(let x=-R;x<R;x+=3)light(cream,x,.035,-3*j-1.5,1.4,.04,.09)
 }
 for(let s of [-1,1]){
 light(accent,s*R,.04,z0,.14,.12,length);
 if(!race)light(accent,0,.05,s*R,2*R,.11,.14);
 for(let i=0;i<length;i+=3){
 const z=z0-length/2+i;if(abs(z-focus)>30)continue;
 const x=s*(R+1);
 if(k==='coop'){tree(x+s,z,i);for(const y of [.4,.93])box(wood,x,y,z,.2,.18,3);box(cream,x,.65,z, .28,1.4,.3)}
 else if(k==='den'){gem(i%2?0x543765:0x473858,x,1,z,3,4+sin(i)*2,4);cone(i%2?mint:0x9670ff,x-s,1,z,1,3,1,.2,0,s*.37)}
 else if(race){if(k==='highway')building(x+s*3,z,10+i%10,i);else{orb(0xff96df,x,1+sin(i+t),z,1.45);cone(cream,x,.18+sin(i+t),z,.3,.6)}}
 else {box(ink,x,1.3,z,1,3,3);light(accent,x-s*.54,2.32,z,.1,.18,2.8);box(tile,x-s*.55,1,z,.23,1.8,2.64)}
 }}
 if(k==='vault'){rod(iron,0,.1,0,6,.18);halo(gold,0,.22,0,5.4);for(let i=0;i<8;i++)box(ink,2*sin(i*.785),.21,2*cos(i*.785),.34,.11,1,0,i*.785)}
 if(k==='stalls'||k==='market'){box(ink,0,2,-R-1,R*2,4,.8);for(let i=-8;i<=8;i++)box(i%2?accent:cream,i,3,-R-.32,1,.6,1.6,.27)}
 if(k==='coop'||k==='den')for(let i=0;i<55;i++){const x=R*sin(i*13),z=R*cos(i*7);if(k==='coop')gem(i%2?cream:gold,x,.09,z,.23);else spark(accent,x,1.2+sin(i+t),z,.087)}
 }
 function vehicle(x,y,z,c,len,model,dir){
 const truck=model===1,bus=model===2;
 box(c,x,y+.52,z,len,.71,1.56);
 box(truck?iron:c,x+(truck?dir*(len/2-.73):0),y+1,z,truck?1.38:len*.75,.72,1.48);
 box(ink,x+(truck?dir*(len/2-.73):0),y+1.08,z,truck?1.43:len*.76,.38,1.52);
 if(bus)for(let i=-2;i<=2;i++)box(c,x+i*.85,y+1,z,.12,.63,1.57);
 for(const a of [-1,1]){light(cream,x+dir*len*.5,y+.56,z+a*.5,.11,.28,.31);
 for(const b of [-1,1]){rod(ink,x+a*len*.31,y+.32,z+b*.76,.69,.23,.69,PI/2);rod(iron,x+a*len*.31,y+.32,z+b*.89,.37,.06,.37,PI/2)}}
 }
 function hen(x,y,z,v,t,f=1){
 const c=v===3?gold:v<0?red:cream;
 orb(c,x,y+.48*f,z,.91*f,.94*f,1.13*f);
 orb(c,x,y+.91*f,z+.32*f,.72*f,.82*f,.74*f);
 for(const a of [-1,1]){
 orb(ink,x+a*.19*f,y+f,z+.6*f,.114*f);
 orb(v===1?0xffd3a4:c,x+a*.45*f,y+.57*f,z,.22*f,.6*f,.72*f,.2,0,a*sin(t*18)*.8);
 rod(gold,x+a*.17*f,y+.17*f,z+.13*f*a*sin(t*14),.08*f,.34*f)}
 cone(gold,x,y+.86*f,z+.78*f,.35*f,.38*f,.36*f,PI/2);
 for(let i=-1;i<=1;i++)orb(red,x,y+1.32*f,z+(.3+i*.14)*f,.18*f,.4*f,.19*f)
 }
 function rocket(x,y,z,a,c,t){
 rod(cream,x,y,z,.81,2.25,.81,PI/2,a);
 cone(c,x+1.4*sin(a),y,z+1.4*cos(a),.88,.85,.88,PI/2,a);
 for(let s of [-1,1])box(c,x-.71*sin(a)+s*.52*cos(a),y,z-.71*cos(a)-s*.52*sin(a),.6,.14,.83,0,a);
 for(let i=0;i<5;i++){const m=1.25+i*.28; spark(i%2?gold:red,x-m*sin(a),y+.07*sin(t*31+i),z-m*cos(a),.56-.09*i)}
 }
 function object(o,r,t,me){
 const {x,z,type}=o,y=o.y||0,u=t*4+o.id,c=o.sign>0?red:blue;
 if(o.at>r.t||o.open===true||o.level<me.level)return;
 switch(type){
 case 'truck':
 box(ink,x,-1,z,4.6,1.8,o.b*2);box(0x526989,x,-.16,z,4.5,.32,o.b*2);
 for(let i=-o.b;i<o.b;i++)box(iron,x,.004,z+i,4.3,.014,.052);
 for(let s of [-1,1]){
 light(gold,x+s*2.18,.05,z,.14,.09,o.b*2);
 for(let j of [-1,1])rod(ink,x+s*2,-1.87,z+j*(o.b-1),1.86,.78,1.86,0,0,PI/2)}
 box([red,blue,gold][o.lane],x,-.65,z-o.b-1.6,4.5,3,3);box(ink,x,.28,z-o.b-1.6,4.6,.59,3.06);break;
 case 'arch':for(let s of [-1,1])box(ink,x+s*2.35,.48,z,.28,2,.66);
 box(red,x,.56,z,4.8,.85,.58);for(let i=-2;i<=2;i++)box(cream,x+i,.55,z+.31,.4,.93,.05,0,0,.42);break;
 case 'crate':box(wood,x,.6,z,1.42,1.28,1.35,u*.55);box(gold,x,.6,z,.25,1.31,1.38,u*.55);break;
 case 'wall':case 'shutter':
 if(k==='den'){for(let i=-1;i<=1;i++)gem(0x69567c,x+i*1.22,.56,z,1.8,1.7+sin(i),1.6)}
 else{box(ink,x,.7,z,o.w*2,1.4,o.b*2);box(type==='wall'?accent:red,x,1.45,z,o.w*2,.11,o.b*2)}break;
 case 'trap':case 'soap':case 'pit':
 box(type==='soap'?0x9ceaff:ink,x,.04,z,o.w?2*o.w:2.7,.06,o.b?2*o.b:2.6);
 if(type==='soap')for(let i=0;i<5;i++)orb(cream,x+sin(i),.16,z+.8*cos(i),.21+.14*sin(i+u));
 else if(type==='trap')halo(red,x,.14,z,2.2+sin(u)*.26);
 else for(let i=-9;i<=9;i++)cone(red,x+i,.15,z,.49,.48);break;
 case 'gate':ring(0xeb74ff,x,1.4,z,3,3,3,0,t);halo(blue,x,.04,z,2.7);break;
 case 'boost':case 'repair':halo(mint,x,.12,z,1.8);for(let s of [-1,1])light(mint,x+(type==='repair'?0:s*.23),.8+.13*sin(u),z,.26,1,.25,0,0,type==='repair'?s===1?0:PI/2:s*.61);break;
 case 'shelf':
 box(0x44678c,x,.74,z,1.25,1.54,4.4);
 for(let j=0;j<3;j++){box(cream,x,.23+.6*j,z,1.78,.13,4.44);
 for(let i=-3;i<=3;i++)for(let s of [-1,1])rod(food[(i+j+3)%4],x+s*.7,.52+.6*j,z+i*.61,.35,.48)}
 break;
 case 'food':shadow(x,z,.8);orb(food[o.item],x,.64+.18*sin(u),z,.86);box(0x366340,x+.1,1.12+.18*sin(u),z,.34,.2,.22,0,0,.49);break;
 case 'till':box(gold,x,.5,z,3,1,1);box(ink,x,1.27,z,1.18,.7,.36);light(mint,x,1.3,z+.2,.82,.32,.04);halo(gold,x,.07,z,4);break;
 case 'tile':box(o.breakAt?red:o.level===0?0xa69797:o.level===1?0x8c7898:0x664f76,x,y-.24,z,2.94,.47,2.94);
 for(const s of [-1,1])box(o.breakAt?ink:iron,x+s*.76,y,z+s*.74,o.breakAt?1.87:.17,.045,.17,0,-.73);break;
 case 'pillar':box(iron,x,y+.86,z,o.w*2,1.72,1);for(let i=0;i<3;i++)box(i%2?ink:gold,x,y+.33+i*.51,z,2*o.w+.13,.25,1.12);break;
 case 'hen':if(o.carrier==null&&o.owner==null){shadow(x,z,.74);hen(x,.14*abs(sin(u*2)),z,o.value,u)}break;
 case 'rooster':hen(x,.14*abs(sin(u)),z,-1,t,2.45);halo(red,x,.05,z,3);break;
 case 'egg':orb(cream,x,1,z,.35,.51,.38,u);break;
 case 'nest':{
 const mine=o.slot===me.slot;box(wood,x,.53,z,2.45,1.12,1.7);cone(mine?gold:red,x,1.48,z,3.3,1.2,3.1);
 box(o.open>r.t?red:ink,x,.44,z+.87,.82,.95,.04);halo(mine?gold:cream,x,.08,z,3.85);
 for(let i=0;i<min(4,r.players.find(p=>p.slot===o.slot).score);i++)hen(x-1+i*.62,0,z+1.12,1,u,.58);break}
 case 'car':vehicle(x,0,z,[0xce4261,0x578cc6,0xffa836,cream,ink][o.model],o.w*2,o.model,Math.sign(o.v));if(o.model>=3)light(sin(t*15)>0?red:blue,x,1.53,z,.54,.27,1);break;
 case 'light':rod(ink,x,1,z,.22,2);orb(r.meta.until>r.t?red:mint,x,2,z,.89);halo(gold,x,.12,z,2);break;
 case 'magnet':case 'iron':rod(c,x,.62,z,1.36,1.14);rod(iron,x,1.24,z,1.41,.12);light(ink,x,1.32,z,.94,.06,.18);if(o.sign>0)light(ink,x,1.32,z,.19,.07,.89);
 if(o.active)for(let i=0;i<3;i++)halo(c,x,.25,z,2+(t*5+i*2)%7);break;
 case 'door':{
 const col=o.closed?gold:r.t<r.meta.alarm?iron:mint;
 box(ink,x,1,z-.87,2.55,2.35,.2);for(let s of [-1,1])box(0xc7a8ed,x+s*1.22,1,z,.14,2.37,1.9);
 box(col,x,2.3,z,2.56,.15,2);orb(cream,x,.44,z,1.12,.9,1.43);
 const f=o.closed?1:o.slot!=null?1-(o.close-r.t)/1350:.07;
 box(col,x-1.15+1.15*f,1,z+.93,2.3*f,2,.12);
 if(o.fake)for(let s of [-1,1])box(ink,x+s*.12,2.4,z+s*.34,.1,.07,.92,0,s*.5);
 halo(col,x,.06,z,3.2);break}
 case 'tower':building(x,z,12,o.id);light(red,x,2.3,z,.33,.41,.32);break;
 case 'jet':rocket(x,.25,z,0,blue,t);break;
 case 'van':vehicle(x,0,z,gold,4.5,2,1);halo(mint,x,.16,z,4.6);spark(gold,x,2.4+sin(u)*.31,z,.94);break;
 case 'laser':light(red,x,.61,z,8,.16,.22);for(let s of [-1,1])orb(red,x+s*4,.62,z,.51);break;
 case 'cop':orb(ink,x,.95,z,1.22,1.74,1.22);rod(blue,x,1.74,z,1.25,.38);light(red,x,1.22,z+.6,.75,.17,.1);halo(red,x,.1,z,2.55);break;
 case 'bar':box(0xf83975,x,.51,z,o.w*2,1.02,.88);for(let i=-4;i<=4;i++)box(cream,x+i,.5,z,.35,1.06,.92,0,0,.32);break;
 case 'loot':
 if(k==='den'){box(wood,x,.41,z,1.14,.71,.75);rod(gold,x,.75,z,.71,1.16,.71,0,0,PI/2);box(ink,x,.63,z,.3,.4,.81)}
 else{box(mint,x,.46,z,.98,.46,.62);box(cream,x,.46,z,.28,.51,.66)}
 spark(gold,x,1.42+sin(u)*.16,z,.31);break;
 case 'exit':ring(r.t>=80000?gold:iron,x,1.86,z,4.4,4.4,4.4);halo(gold,x,.08,z,4);break;
 case 'beast':{
 const sleep=o.mode==='sleep',h=(sleep?1:2.6)+sin(t*(sleep?2:7))*.17;
 orb(0x563479,x,h,z,4.33,3.66,3.77);orb(0x371f56,x,h-.21,z+1.43,2.94,2.1,1.32);
 for(const s of [-1,1]){
 cone(cream,x+s*1.46,h+1.57,z,.88,2,1,.35,0,-s*.56);
 light(o.mode==='rage'?red:gold,x+s*.58,h+.25,z+2.05,.68,sleep?.07:.35,.12,0,0,s*.24);
 orb(0x774598,x+s*1.86,h*.48,z+sin(u*2)*s,1.65,h+1,2);
 for(let j=0;j<3;j++)cone(cream,x+s*(1.5+j*.33),.42,z+1+sin(u*2)*s,.27,.79,.32,1.9);
 cone(cream,x+s*.56,h-.66,z+2,.4,.75,.4,PI)}
 if(!sleep)halo(red,x,.11,z,3.64);if(o.target&&o.until>r.t)halo(gold,o.target.x,.1,o.target.z,1.8+sin(u));break}
 }
 }
 function actor(p,r,t,me,own){
 const {x,z,h}=p,y=p.alt,base=-(p.level||0)*4,c=p.sign>0?red:blue,dx=sin(h),dz=cos(h);
 shadow(x,z,1.1,base);
 if(me||own||p.safe>r.t)halo(me?mint:own?gold:cream,x,base+.08,z,1.85);
 if(own)spark(gold,x,y+2.85+.14*sin(t*4),z,.42);
 if(p.bomb){orb(ink,x,y+2.54,z,.98);rod(red,x,y+3,z,.28,.3);halo(red,x,.1,z,2.58+.22*sin(t*14));spark(gold,x,y+3.22,z,.4)}
 if(k==='polarity'){halo(c,x,.13,z,2.52);orb(c,x,y+2.42,z,.51);
 if(me)for(const q of r.players)if(!q.out&&p.slot!==q.slot){
 const l=Math.hypot(x-q.x,z-q.z),a=Math.atan2(q.x-x,q.z-z);
 if(l<8)for(let i=0;i<3;i++){const m=l*((t*(p.sign===q.sign?1:-1)+i/3+200)%1);spark(c,x+m*sin(a),.38,z+m*cos(a),.19)}}}
 if(p.carry)hen(x+dx*.84,y+.93,z+dz*.84,p.carry,t,.87);
 if(p.bag){orb(k==='den'?gold:mint,x-.5*dx,y+1,z-.5*dz,.67+p.bag*.03,1,.82)}
 if(k==='rubble'){
 const a=p.action>r.t?(r.t-p.action+330)/330:0;
 rod(wood,x+dx*(.6+a*.66),y+1.2,z+dz*(.6+a*.66),.16,1.8,.16,a*1.81,h);
 box(iron,x+dx*(.63+a*1.35),y+1.92-a*1.37,z+dz*(.63+a*1.35),1.14,.75,.72,a*1.81,h)}
 if(k==='market'){
 const X=x+dx*.97,Z=z+dz*.97;
 box(iron,X,.51,Z,1.17,.13,1.39,0,h);
 for(const a of [-1,1]){
 box(red,X+a*.55*dz,1.14,Z-a*.55*dx,.08,.12,1.4,0,h);
 for(let i=-2;i<=2;i++)box(cream,X+a*.55*dz+i*.29*dx,.82,Z-a*.55*dx+i*.29*dz,.08,.62,.07,0,h);
 for(const b of [-1,1])orb(ink,X+a*.49*dz+b*.51*dx,.29,Z-a*.49*dx+b*.51*dz,.39)}
 p.cart.forEach((v,i)=>orb(food[v],X+.29*sin(i*3),.83+i*.1,Z+.32*cos(i*3),.48))}
 if(k==='jets'){
 if(!p.chute)rocket(x,y-.22,z,h,me?gold:red,t);
 else{orb(accent,x,y+3,z,3.25,1.23,3);for(const s of [-1,1])box(cream,x+s*.68,y+2.16,z,.05,1.99,.05,0,0,-s*.54)}}
 }
 function draw(r,me,own,t,poses){
 for(const o of Object.values(parts))o.count=0;
 scenery(r,t,me.z);for(const o of r.objects)if(abs(o.z-me.z)<32)object(o,r,t,me);
 for(const p of poses)if(!(p.level<me.level))actor(p,r,t,p.slot===me.slot,p.slot===own.slot);
 for(const e of r.events){const u=(r.t-e.t)/650,c=['blast','hit','roar'].includes(e.type)?red:gold;
 halo(c,e.x,e.y+.13,e.z,.45+u*3);
 for(let j=0;j<9;j++)spark(j%2?c:cream,e.x+2*u*sin(j*2.4),e.y+sin(u*PI)*(1+j%3),e.z+2*u*cos(j*2.4),.32*(1-u))}
 for(const o of Object.values(parts)){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true}
 }
 function dispose(){for(const o of Object.values(parts)){o.dispose();o.geometry.dispose()}mat.dispose();bright.dispose()}
 return {draw,scene,dispose}
}
