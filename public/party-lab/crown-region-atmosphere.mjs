// KEKIPOLY only. Six landmark atmospheres, one bounded point batch.
// Effects are confined to existing reserved landscape footprints.
const styles=Object.freeze([
 {count:12,color:'#b9e7e8',speed:.24,height:1.25,base:.40}, // coastal spray
 {count:18,color:'#e4b3ff',speed:.32,height:2.20,base:.55}, // fireflies
 {count:22,color:'#eefaff',speed:.28,height:2.80,base:.25}, // snow
 {count:12,color:'#ffe0a0',speed:.22,height:1.65,base:.45}, // golden pollen
 {count:18,color:'#ffae65',speed:.55,height:2.60,base:.45}, // embers
 {count:14,color:'#a2ebcf',speed:.27,height:1.75,base:.40}  // temple wisps
]);
export function regionParticles(footprints){
 const rows=[];
 for(const p of footprints){
  const s=styles[p.zone];
  if(!s||![p.x,p.z,p.radius].every(Number.isFinite)||p.radius<=0)continue;
  const scale=p.radius/2.15;
  for(let i=0;i<s.count;i++){
   const seed=(i*.61803398875+p.zone*.137)%1;
   rows.push({x:p.x,z:p.z,zone:p.zone,phase:seed,radius:p.radius*(.20+.43*((i*.41421356+.19)%1)),base:.29+s.base*scale,height:s.height*scale,speed:s.speed,color:s.color});
  }
 }
 return rows;
}
export function createRegionAtmosphere(T,footprints){
 const rows=regionParticles(footprints),positions=[],motion=[],params=[],tints=[];
 for(const r of rows){
  positions.push(r.x,r.base,r.z);motion.push(r.phase,r.radius,r.height,r.speed);
  params.push(r.zone);const color=new T.Color(r.color);tints.push(color.r,color.g,color.b);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('aMotion',new T.Float32BufferAttribute(motion,4));
 geometry.setAttribute('aRegion',new T.Float32BufferAttribute(params,1));
 geometry.setAttribute('aTint',new T.Float32BufferAttribute(tints,3));
 const clock={value:0};
 const material=new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,
  vertexShader:`
   uniform float clock;attribute vec4 aMotion;attribute float aRegion;attribute vec3 aTint;
   varying vec3 vTint;varying float vAlpha;
   void main(){
    float seed=aMotion.x;float u=fract(seed+clock*aMotion.w);
    float angle=seed*6.2831853+clock*(aRegion==5.?1.15:.35);
    float h=u;float radius=aMotion.y;
    if(aRegion==2.){h=1.-u;angle+=sin(clock*.7+seed*9.)*.28;}
    else if(aRegion==1.||aRegion==5.){h=.5+.38*sin(angle*1.7+seed*4.);}
    else if(aRegion==0.){radius*=.8+.2*sin(u*6.2831853);h=.18+.55*sin(u*3.1415926);}
    else if(aRegion==4.){radius*=1.-u*.45;}
    vec3 p=position+vec3(cos(angle)*radius,h*aMotion.z,sin(angle)*radius);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(108./max(1.,-mv.z),1.7,7.5);
    vTint=aTint;
    float fade=smoothstep(0.,.14,u)*(1.-smoothstep(.82,1.,u));
    vAlpha=(aRegion==1.||aRegion==5.)?.40+.25*sin(angle*2.+seed*11.):fade*.58;
   }`,
  fragmentShader:`
   varying vec3 vTint;varying float vAlpha;
   void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float glow=1.-smoothstep(.12,1.,r);
    gl_FragColor=vec4(vTint,glow*glow*vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const points=new T.Points(geometry,material);points.name='Regional landmark atmosphere';points.frustumCulled=false;
 return {points,geometry,material,count:rows.length,update(t){clock.value=t;}};
}
