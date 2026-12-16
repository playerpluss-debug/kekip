// Shared portrait camera: frame playable geometry, not the entire wide decorative room.
export function fitPortraitFrame(points,{width,height,top,bottom,left=0,right=width,padding=12}){
 const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
 const usableWidth=Math.max(1,right-left-padding*2),usableHeight=Math.max(1,bottom-top-padding*2);
 const unitsPerPixel=Math.max((maxX-minX)/usableWidth,(maxY-minY)/usableHeight);
 const halfW=unitsPerPixel*width/2,halfH=unitsPerPixel*height/2;
 const centerX=(minX+maxX)/2-((left+right)/width-1)*halfW,centerY=(minY+maxY)/2-(1-(top+bottom)/height)*halfH;
 return {left:centerX-halfW,right:centerX+halfW,bottom:centerY-halfH,top:centerY+halfH};
}
export function createHallCamera(T,{desktop,host,kind,stations,screenBounds}){
 const portrait=new T.OrthographicCamera(-1,1,1,-1,.1,120);portrait.position.set(0,kind==="reflex"?19:14,26);portrait.lookAt(0,1,-1);portrait.updateMatrixWorld(true);
 let lastMode=null,lastKey='',points=[],cached;
 const size=new T.Vector2(),v=new T.Vector3();
 let roster='';
 function layout(mobile,slots){
  const columns=mobile?2:Math.min(4,Math.ceil(slots.length/(slots.length>4?2:1)));
  for(const [slot,group] of stations){
   const i=slots.indexOf(slot);group.visible=i>=0;if(i<0)continue;
   const row=Math.floor(i/columns),n=Math.min(columns,slots.length-row*columns);
   const x=(i%columns-(n-1)/2)*(mobile?(kind==='reflex'?4.9:4.2):4);
   const start=mobile&&kind==='reflex'?(slots.length>4?-3.8:-1.6):-.65;
   group.position.set(x,0,start+row*(mobile?3.18:4.15));
  }
 }
 function sample(){points=[];const add=(x,y,z)=>{v.set(x,y,z).applyMatrix4(portrait.matrixWorldInverse);points.push({x:v.x,y:v.y});};
 for(const [x,y,z] of screenBounds)add(x,y,z);
 for(const group of stations.values())if(group.visible)for(const dx of [-1.55,1.55])for(const dy of [0,2.75])for(const dz of [-1.55,1.55])add(group.position.x+dx,dy,group.position.z+dz);
 }
 function frame(renderer,players){renderer.getSize(size);const w=size.x,h=Math.max(1,size.y),aspect=w/h,mobile=aspect<.85;
 const slots=players?.map(p=>p.slot).sort((a,b)=>a-b)??[...stations.keys()],id=slots.join(',');
 if(mobile!==lastMode||roster!==id){roster=id;layout(mobile,slots);
 portrait.position.set(0,kind==='reflex'?19:mobile?20:14,26);
 portrait.lookAt(0,1,-1);portrait.updateMatrixWorld(true);sample();lastMode=mobile;lastKey='';}
 host.dataset.cameraMode=mobile?'portrait':'desktop';
 if(!mobile&&kind==='reflex'&&slots.length>4){desktop.aspect=aspect;const z=kind==='reflex'?Math.max(23,26.5/aspect+4):Math.max(25,28/aspect);desktop.position.set(0,kind==='reflex'?13+Math.max(0,z-23)*.25:14+Math.max(0,z-25)*.2,z);desktop.lookAt(0,kind==='reflex'?1:2,-1);desktop.updateProjectionMatrix();return desktop;}
 const phase=host.dataset.phase,rect=renderer.domElement.getBoundingClientRect(),ratio=h/Math.max(1,rect.height);
 const info=host.querySelector('.reflex-info'),button=host.querySelector('#reflex-press');
 let top=0,bottom=h,left=0,right=w;
 if(phase!=='results'){
  if(kind==='reflex'){top=info?Math.max(0,(info.getBoundingClientRect().bottom-rect.top)*ratio):0;bottom=button?Math.min(h,(button.getBoundingClientRect().top-rect.top)*ratio):h;}
  else if(mobile||host.dataset.dock==='bottom'){top=document.body.classList.contains('kp-clock-visible')?Math.min(78,h*.2):12;bottom=Math.min(h,(host.getBoundingClientRect().top-rect.top)*ratio);}else{right=Math.min(w,(host.getBoundingClientRect().left-rect.left)*w/Math.max(1,rect.width));}
 }
 // Keep the stage visible even on extremely short displays.
 if(bottom-top<100){top=0;bottom=h;}if(right-left<100){left=0;right=w;}
 const key=[w,h,Math.round(top),Math.round(bottom),Math.round(left),Math.round(right)].join(':');if(key!==lastKey){cached=fitPortraitFrame(points,{width:w,height:h,top,bottom,left,right});Object.assign(portrait,cached);portrait.updateProjectionMatrix();lastKey=key;}
 return portrait;
 }
 return {frame};
}
