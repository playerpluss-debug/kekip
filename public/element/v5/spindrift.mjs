import * as T from "three";

// One transparent batch shared by the bow, falls and automaton exhaust.
// Every trajectory is sampled from the simulation clock, even on a replay.
export function spindrift(scene,low) {
  const plane=new T.PlaneGeometry();
  const geo=new T.InstancedBufferGeometry();
  geo.index=plane.index;
  geo.setAttribute("position",plane.attributes.position);
  const centers=new T.InstancedBufferAttribute(new Float32Array(192*4),4);
  const shapes=new T.InstancedBufferAttribute(new Float32Array(192*4),4);
  geo.setAttribute("centerLife",centers);
  geo.setAttribute("shape",shapes);
  const mist=new T.Mesh(geo,new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    vertexShader:`
      attribute vec4 centerLife,shape;
      varying vec2 uvMist;
      varying vec3 fogData;
      void main(){
        vec4 p=viewMatrix*vec4(centerLife.xyz,1.);
        p.xy+=position.xy*shape.xy;
        gl_Position=projectionMatrix*p;
        uvMist=position.xy*2.;
        fogData=vec3(centerLife.w,shape.zw);
      }`,
    fragmentShader:`
      varying vec2 uvMist;
      varying vec3 fogData;
      void main(){
        vec2 p=uvMist;
        float u=fogData.x;
        float seed=fogData.y;
        float curl=sin(p.x*7.+seed+u*4.)*cos(p.y*6.-u*5.);
        float r=dot(p,p)+.16*curl+.08*sin(14.*p.x+seed+curl*4.);
        float alpha=(1.-smoothstep(.01,1.,r))*sin(3.14159*u)*abs(fogData.z);
        vec3 col=mix(vec3(.48,.84,1.03),vec3(1.29,1.08,.81),step(fogData.z,0.));
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`
  }));
  mist.frustumCulled=false;
  scene.add(mist);
  function puff(x,y,z,u,w,h,opacity) {
    const i=geo.instanceCount++;
    centers.setXYZW(i,x,y,z,u);
    shapes.setXYZW(i,w,h,i*7.31,opacity);
    mist.visible=true;
  }
  function reset(b,t){
    mist.visible=false;
    geo.instanceCount=0;
    centers.needsUpdate=shapes.needsUpdate=true;
    if(!b)return;
    const speed=Math.min(1,(b.lastSpeed||0)*6);
    if(speed<.03)return;
    for(let i=0;i<(low?18:42);i++){
      const u=(i*.618+t*1.65)%1;
      const side=i%2?1:-1;
      const height=.62+.27*Math.cos(i*9.);
      puff(b.x+side*(1.22+u*1.25),-.4+4*u*(1-u)*height*speed,
        -1.83+u*3.2+.33*Math.sin(i*7),u,.18+u*.38,.39+u*.67,.64*speed);
    }
  }
  function falls(t,z,part){
    for(let i=0;i<(low?24:64);i++){
      const u=(t*.69+i*.618)%1;
      const x=(i%2?1:-1)*(part*7.4+Math.abs(Math.sin(i*7.23))*(8-part*7.4));
      puff(x+.51*u*Math.sin(i),-.26+u*(1.4+.68*Math.cos(i)),z+.72+u*1.32,
        u,1.19+u,1.37+u*.85,.39);
    }
  }
  function exhaust(top,side,t,vent){
    for(let i=0;i<(low?6:13);i++){
      const u=(t*(vent?1.29:.54)+i*.618)%1;
      const size=(.45+u*1.6)*(vent?1.25:.63);
      puff(top[0]+side*(u*.92+.23*Math.sin(u*6.+t)),top[1]+u*(vent?3:1.9),
        top[2]-.18*u,u,size,size*1.38,vent?-.55:.19);
    }
  }
  function impact(end,slam,t){
    if(slam<.52)return;
    for(let i=0;i<(low?8:19);i++){
      const u=(t*2.12+i*.618)%1;
      puff(end[0]+Math.cos(i*2.4)*u*1.75,-.4+u*(1-u)*9*slam,
        end[2]+Math.sin(i*2.4)*u*1.8,u,.37+u*.84,1.64-u,(slam-.52)*1.82);
    }
  }
  return {reset,falls,exhaust,impact};
}
