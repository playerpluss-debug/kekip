import * as T from "three";

// Build the overhanging vines once. Fold each leaf along its spine and
// shade the two halves separately. No alpha cards or extra shadow passes.
export function vines(group,low,anchors) {
  const p=[], colors=[], sway=[];
  let seed=1903;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  const dye=new T.Color();
  function face(a,b,c,shade,weight) {
    p.push(...a,...b,...c);
    for(const v of [.71,1,.89])colors.push(dye.r*shade*v,dye.g*shade*v,dye.b*shade*v);
    sway.push(0,weight,weight*.48);
  }
  function leaf(x,y,z,a,r,fall,c) {
    dye.setHex(c);
    const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
    const base=[x,y,z],tip=[x+dx,y-fall,z+dz];
    const fold=[x+dx*.55,y-fall*.37+r*.16,z+dz*.55];
    for(const s of [-1,1]) {
      const edge=[x+dx*.42+s*dz*.32,y-fall*.48,z+dz*.42-s*dx*.32];
      face(base,edge,fold,s<0?.91:1.18,r);
      face(tip,edge,fold,s<0?1.05:1.32,r);
    }
  }
  function cascade(x,y,z,width,length,flowers) {
    const n=low?3:7;
    for(let j=0;j<n;j++) {
      const u=j/(n-1), phase=rand()*6.28;
      const h=length*(.32+.68*rand());
      const count=low?4:7;
      for(let k=0;k<count;k++) {
        const v=k/count,angle=phase+k*2.4;
        const X=x+width*(u-.5)+.083*Math.sin(v*5+phase);
        const Z=z+.13*Math.cos(phase+v*3);
        const r=(.24+rand()*.23)*(1-.68*v);
        const c=flowers&&j%3===1&&k>1 ? (k%2?0xb28298:0xe6baa6)
         : [0x315744,0x52753c,0x75924a,0x446b4b][(j+k)%4];
        leaf(X,y-h*v,Z,angle,r,h/count+.05,c);
        if(k<2)leaf(X,y-h*v,Z,angle+Math.PI,r*1.23,-.12,c);
      }
    }
  }
  for(let j=-3;j<=3;j++) {
    cascade(6*j,6.84,21.63,2.68,2.24+rand()*2,true);
    cascade(6*j,3.35,21.66,1.68,1.4,false);
  }
  for(const [x,y,z] of anchors) cascade(x,y,z,.54,1.38,false);
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [["position",p,3],["color",colors,3],["flutter",sway,1]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.computeVertexNormals();
  const clock={value:0};
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.leafTime=clock;
    shader.vertexShader="attribute float flutter;uniform float leafTime;\n"+
      shader.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        float breeze=sin(position.x*.63+position.y*.4+leafTime*1.84);
        transformed.x+=flutter*.095*breeze;
        transformed.y+=flutter*.055*sin(position.z*1.2+leafTime*3.1);`);
  };
  group.add(new T.Mesh(g,mat));
  return t=>clock.value=t;
}
