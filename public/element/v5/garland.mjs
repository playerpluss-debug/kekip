// Suspended baskets on the outer gantry uprights. Petals, folded leaves,
// trailing shoots and woven willow share the existing sightline group.
import * as T from "three";

export function garlands(low,clock) {
  const pos=[],rgb=[],freedom=[],tint=new T.Color();
  const tri=(a,b,c,color,motion=0)=>{
    tint.setHex(color);
    for(const [i,p] of [a,b,c].entries()){
      pos.push(...p);
      const l=[.73,.96,1.12][i]*(motion ? .48:.82);
      rgb.push(tint.r*l,tint.g*l,tint.b*l);
      freedom.push(motion);
    }
  };
  const tau=Math.PI*2;
  for(const side of [-1,1]){
    const x=side*5.68,z=9.56;
    const ring=(a,r,y)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r];
    const n=low?12:22;
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n;
      for(let j=0;j<5;j++){
        const r=.24+.041*j,y=1.62+j*.085;
        const l=ring(a,r,y),u=ring(a,r+.036,y+.084);
        const v=ring(b,r+.036,y+.084),w=ring(b,r,y);
        const dye=j===4?0xe2b363:(i+j)%2?0x895127:0xb87a3b;
        tri(l,u,w,dye);tri(u,v,w,dye);
      }
    }
    for(const dir of [-1,1]){
      const foot=ring(dir>0?0:Math.PI,.44,2);
      const top=[x,3.96,8.83];
      const strip=p=>[p[0]+.034,p[1],p[2]];
      tri(foot,top,strip(top),0xb68c57);
      tri(foot,strip(top),strip(foot),0xb68c57);
    }
    for(let i=0;i<(low?13:26);i++){
      const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a);
      const curve=(u,w=0)=>{
        const r=.14+.68*u+.13*u*Math.cos(i*7);
        return [x+r*dx-w*dz,2.02+.46*Math.sin(u*3.3)-u*u*(.34+.33*Math.sin(4*i)),z+r*dz+w*dx];
      };
      for(let j=0;j<5;j++){
        const u=j*.2,v=u+.2;
        const mid=curve(u),end=curve(v);
        for(const s of [-1,1]){
          const edge=curve(u+.1,.118*s*Math.sin((u+.1)*Math.PI));
          edge[1]-=.055;
          tri(mid,edge,end,[0x759439,0x418969,0xb8be4e,0x325e3a][i%4],.46);
        }
      }
      if(i%2)continue;
      const center=curve(.38+.21*Math.sin(i));
      center[1]+=.086;
      const dye=i%3===0?0xffdf9c:side<0?0xb695ff:0xff633c;
      const petal=(angle,r,h)=>[center[0]+r*Math.cos(angle),center[1]+h+r*Math.sin(angle)*.72,center[2]-r*Math.sin(angle)*.67];
      for(let j=0;j<6;j++){
        const angle=a+j*tau/6;
        const tip=petal(angle,.134,.023);
        for(const s of [-1,1])tri(center,petal(angle+s*.45,.093,.037),tip,dye,.46);
        tri(petal(angle,.04,0),petal(angle+tau/6,.04,0),[center[0],center[1]+.031,center[2]+.05],0xf4b52a,.46);
      }
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,arr,size] of [["position",pos,3],["color",rgb,3],["give",freedom,1]])
    g.setAttribute(key,new T.Float32BufferAttribute(arr,size));
  g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.86});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.basketTime=clock;
    shader.vertexShader="uniform float basketTime; attribute float give;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
      transformed.x+=give*.07*sin(basketTime*1.92+position.x*1.3+position.z);
      transformed.y+=give*.04*sin(basketTime*2.54+position.z*3.);`);
  };
  return new T.Mesh(g,mat);
}
