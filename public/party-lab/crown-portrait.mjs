// Capture the loaded outfit once, before the pawn joins the world. No second GL context.
export function portrait(T,renderer,actor,slot){
 if(!renderer||!actor?.root)return;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.01,50),key=new T.DirectionalLight('#ffedda',2.5);
 key.position.set(-3,5,4);scene.background=new T.Color('#513675');
 scene.add(actor.root,key,new T.HemisphereLight('#ffefff','#9583bc',2));
 const old=renderer.getViewport(new T.Vector4()),scale=renderer.getPixelRatio(),c=document.createElement('canvas');
 try{
  const b=new T.Box3().setFromObject(actor.root),h=b.max.y-b.min.y,p=b.getCenter(new T.Vector3());
  if(!Number.isFinite(h)||h<=0)return;
  p.y=b.max.y-h*.20;cam.position.copy(p);cam.position.z+=h*.93;cam.lookAt(p);
  c.width=c.height=96;renderer.setViewport(0,0,96/scale,96/scale);renderer.render(scene,cam);
  c.getContext('2d').drawImage(renderer.domElement,0,renderer.domElement.height-96,96,96,0,0,96,96);
  document.body.style.setProperty('--face-'+slot,'url('+c.toDataURL()+')');
 }finally{renderer.setViewport(old);scene.remove(actor.root)}
}
