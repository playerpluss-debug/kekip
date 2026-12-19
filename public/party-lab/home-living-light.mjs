// Shared texture and resource registries belong to the studio. These planes
// live outside room.children so they cannot become furniture or pick targets.
export function livingLight(T,scene,texture,materials,geometries){
 const disabled=new URLSearchParams(location.search).get('living')==='0';
 if(disabled)return {finish(){},update(){}};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function plane(name,map,w,h,x,y,z){
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const geo=new T.PlaneGeometry(w,h);
  materials.set(name,mat);geometries.set(name,geo);
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);
  m.raycast=()=>{};scene.add(m);return m;
 }
 function diamond(c,x,y,w,h,color){
  c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w*.22,y-h*.17);c.lineTo(x+w,y);
  c.lineTo(x+w*.22,y+h*.17);c.lineTo(x,y+h);c.lineTo(x-w*.22,y+h*.17);
  c.lineTo(x-w,y);c.lineTo(x-w*.22,y-h*.17);c.closePath();c.fillStyle=color;c.fill();
 }
 const silk=texture(768,224,(c,w,h)=>{
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#48245159');shade.addColorStop(.45,'#70357010');shade.addColorStop(1,'#4824514d');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  for(let i=0;i<12;i++){
   const x=32+i*64;
   for(let j=0;j<3;j++){
    const y=41+j*72;
    c.beginPath();c.moveTo(x,y-36);c.lineTo(x+32,y);c.lineTo(x,y+36);c.lineTo(x-32,y);c.closePath();
    c.strokeStyle='#ffebf36b';c.lineWidth=1.6;c.stroke();
    diamond(c,x,y,6,11,'#ffecc4b0');
   }
  }
  for(const y of [5,11,213,219]){c.fillStyle='#f9d7a9b3';c.fillRect(0,y,w,2);}
 });
 const wall=plane('silk-wall',silk,7.78,2.34,-4.902,1.97,0);
 wall.rotation.y=Math.PI/2;
 const sun=texture(512,512,(c,w,h)=>{
  const pool=c.createRadialGradient(256,190,12,256,190,237);
  pool.addColorStop(0,'#ffc68875');pool.addColorStop(1,'#f4ad7300');
  c.fillStyle=pool;c.fillRect(0,0,w,h);
  c.transform(1,0,-.24,1,62,0);
  const pane=c.createLinearGradient(0,40,0,450);
  pane.addColorStop(0,'#ffe9ac35');pane.addColorStop(.37,'#ffd892a8');pane.addColorStop(1,'#ffc37700');
  c.fillStyle=pane;c.shadowBlur=13;c.shadowColor='#ffb968';
  for(const x of [108,263])for(const y of [47,246])c.fillRect(x,y,141,185);
 });
 const pool=plane('dusk-window',sun,5.55,4.75,-.25,.029,-1.44);
 pool.rotation.x=-Math.PI/2;
 pool.material.blending=T.AdditiveBlending;
 const garland=texture(768,128,c=>{
  for(let i=0;i<4;i++){
   const x=i*192;
   c.beginPath();c.moveTo(x,9);c.quadraticCurveTo(x+96,93,x+192,9);
   c.lineWidth=3;c.strokeStyle='#744067';c.stroke();
   for(let j=0;j<5;j++){
    const u=(j+.5)/5,a=x+192*u,b=9+168*u*(1-u);
    const light=c.createRadialGradient(a,b+9,1,a,b+9,31);
    light.addColorStop(0,'#fff2ab');light.addColorStop(.35,'#ffbd7c9d');light.addColorStop(1,'#ffbb6600');
    c.fillStyle=light;c.fillRect(a-31,b-22,62,62);
    diamond(c,a,b+9,8,j===2?17:10,'#fff9ca');
   }
  }
 });
 const stars=plane('evening-stars',garland,7.62,1.2,-4.86,2.54,0);
 stars.rotation.y=Math.PI/2;
 return {
  finish(original){wall.visible=stars.visible=original;},
  update(now){
   const t=reduce.matches?0:now*.00085;
   stars.material.opacity=.93+.07*Math.sin(2*t);
   pool.material.opacity=.38+.045*Math.sin(t);
  }
 };
}
