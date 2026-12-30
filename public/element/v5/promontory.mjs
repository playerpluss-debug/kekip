import * as T from "three";

// An asymmetric stack of sandstone shelves. Vertex colours follow the bedding
// planes so that pale seams, wet undercuts and turf stay attached in motion.
export function stack(low) {
  const n=low?9:15, xyz=[], rgb=[], indices=[];
  const layers=[
    [-.66,1.03,0x293c44],[-.27,.89,0x395464],[-.19,1.02,0x758080],
    [.05,.92,0x687075],[.09,.79,0x454f51],[.14,.91,0xb68e66],
    [.31,.83,0x805d48],[.39,.86,0x596434],[.45,.73,0x88974d],
    [.5,.46,0x79954b]
  ];
  const color=new T.Color();
  for(const [j,[y,r,c]] of layers.entries()) {
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      const bend=.058*Math.sin(2*a+.41)+.024*Math.sin(a*5+j*.28);
      const radius=r*(.48+.041*Math.cos(3*a)+.04*Math.cos(7*a+j*.32));
      xyz.push(radius*Math.sin(a)+y*.17,y+bend,radius*Math.cos(a));
      color.setHex(c).multiplyScalar(.85+.15*Math.cos(4*a+j*.76));
      rgb.push(color.r,color.g,color.b);
      if(j){
        const k=j*n+i,l=j*n+(i+1)%n;
        indices.push(k-n,l-n,k,k,l-n,l);
      }
    }
  }
  const top=n*(layers.length-1);
  for(let j=1;j<n-1;j++) indices.push(top,top+j,top+j+1,0,j+1,j);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Each headland has a fixed river coordinate. Repeated gate transitions
// never teleport a tree or reset the debris alongside the bow.
export function headlands({put,rod,pine,rock,low},b){
  const mile=(b.index+1)*27-b.d;
  for(const side of [-1,1]){
    for(let j=0;j<31;j++){
      const z=mile-j*12.3+side*3.8;
      if(z>18 || z< -65)continue;
      const seed=j*2.73+side*3.2;
      const h=6.6+Math.cos(seed)*2.8+(j>14?3.1:0);
      const x=side*(19.4+Math.cos(seed*.7)*1.6);
      const angle=seed*.35;
      put("shelf",0xffffff,x,-.28,z,9.5,h,14,0,angle);
      const foot=side*(13.6+Math.sin(seed));
      rock(0x626059,foot,-.52,z+1.7,4.8,h*.56,6.1,.18,seed);
      if(!low)rock(0x98765d,foot-side*1.31,-.36,z-1.3,2.46,2.16,3.57,0,seed*.48);
      if(j>=26)continue;
      const slope=h*.41-.33;
      if(j%3!==1) {
        pine(x,slope,z,3.2+1.46*Math.sin(seed),j);
        if(!low)pine(x+side*.88,slope-.48,z+1.7,2.7+Math.cos(seed),j+1);
      } else {
        // Old signal masts. The two pennants share the winch colours.
        const top=[x-side*.64,slope+4.65,z];
        rod([x,slope-.95,z],top,.21,0x574135);
        for(let k=0;k<2;k++){
          put("box",k?0x248a92:0xb94428,top[0]-.82,top[1]-.5-k*.68,z,1.72,.49,.095,0,.06,.08);
        }
      }
    }
  }
}

// The wreck carries the same blue and red planking as the hull on the
// slipway. Gaps in the strakes expose the ribs and the sheared mast.
export function wreck({rod,put,low},b,t){
  const z=(b.index+1)*27-b.d-158;
  if(z>15||z< -67)return;
  const tar=0x392f2a, oak=0x95532e, rope=0xd39c58;
  const point=(u,h,s)=>{
    const beam=(1-u*u*.93)*Math.sqrt(h)*2.42;
    return [-12.4+s*beam+.99*u,-1.16+h*3.35+1.39*u*u+u+s*beam*.34,z+u*6.1];
  };
  const n=low?8:14;
  for(let i=0;i<n;i++){
    const u=i*2/n-1,v=(i+1)*2/n-1;
    for(const s of [-1,1]){
      const rim=point(u,1,s);
      rod(point(u,0,s),point(u,.35,s),.19,tar);
      rod(point(u,.35,s),rim,.2,oak);
      for(let j=1;j<=6;j++){
        if(s>0 && i>n*.26 && i<n*.56 && j>2+(i%2))continue;
        rod(point(u,j/6,s),point(v,j/6,s),j===6?.26:.51,
            [tar,tar,oak,0x205154,0x317976,0xb54b2c,rope][j]);
      }
      if(s>0&&i%2===0)rod(rim,point(u,1,-1),.17,tar);
    }
  }
  const base=[-12,.42,z+.93], top=[-9.72,9.26,z+1.28];
  rod(base,top,.39,tar);
  rod([-10.22,7.12,z-2.14],[-10.22,7.12,z+4.23],.25,oak);
  for(const s of [-1,1]){
    const end=[-10.22,7.12,z+1+s*3.17];
    rod(top,end,.075,rope);
    rod(end,point(s*.79,1,1),.074,rope);
  }
  // A salt-stained flag remains tied to the splintered mast.
  for(let i=0;i<9;i++){
    const u=i/9;
    put("box",i<2?rope:0xb13e24,-9.77-u*2.46,8.68+.23*Math.sin(t*3-u*5),
      z+1.28+.21*Math.sin(t*4-u*6),.31,1.08-.52*u,.09,0,0,.24*Math.cos(t*3-u*5));
  }
}
