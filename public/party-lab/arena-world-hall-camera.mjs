// Shared portrait camera: frame playable geometry, not the entire wide decorative room.
export function fitPortraitFrame(points,{width,height,top,bottom,left=0,right=width,padding=12}){
 const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
 const usableWidth=Math.max(1,right-left-padding*2),usableHeight=Math.max(1,bottom-top-padding*2);
 const unitsPerPixel=Math.max((maxX-minX)/usableWidth,(maxY-minY)/usableHeight);
 const halfW=unitsPerPixel*width/2,halfH=unitsPerPixel*height/2;
 const centerX=(minX+maxX)/2-((left+right)/width-1)*halfW,centerY=(minY+maxY)/2-(1-(top+bottom)/height)*halfH;
 return {left:centerX-halfW,right:centerX+halfW,bottom:centerY-halfH,top:centerY+halfH};
}
// Measure actual overlays rather than guessing from viewport orientation.
export function hallViewport({width,height,panel=null,clockBottom=0,buttonTop=null,infoBottom=0,phase='lit',kind}){
 const w=Math.max(1,width),h=Math.max(1,height),clamp=(v,max)=>Math.max(0,Math.min(max,v));
 let left=0,right=w,top=clamp(clockBottom,Math.min(100,h*.4)),bottom=h;
 if(phase==='results')return {left,right,top:0,bottom};
 if(kind==='reflex'){
  top=Math.max(top,clamp(infoBottom,h));if(buttonTop!=null)bottom=clamp(buttonTop,h);
 }else if(panel){
  const p={left:clamp(panel.left,w),right:clamp(panel.right,w),top:clamp(panel.top,h),bottom:clamp(panel.bottom,h)};
  // Prefer the largest genuinely unobstructed rectangle. Side docks and
  // compact bottom docks have different geometry even at the same aspect.
  if(p.right>p.left&&p.bottom>p.top){
   const candidates=[
    {left:0,right:p.left,top,bottom:h},{left:p.right,right:w,top,bottom:h},
    {left:0,right:w,top,bottom:p.top},{left:0,right:w,top:Math.max(top,p.bottom),bottom:h}
   ].filter(r=>r.right-r.left>=Math.min(100,w*.4)&&r.bottom-r.top>=Math.min(100,h*.4));
   candidates.sort((a,b)=>(b.right-b.left)*(b.bottom-b.top)-(a.right-a.left)*(a.bottom-a.top));
   if(candidates.length)return candidates[0];
  }
 }
 if(bottom-top<Math.min(100,h*.4)){top=0;bottom=h;}
 return {left,right,top,bottom};
}
export function measuredHallViewport(renderer,host,kind,width,height){
 const rect=renderer.domElement.getBoundingClientRect(),sx=width/Math.max(1,rect.width),sy=height/Math.max(1,rect.height);
 const bounds=el=>{if(!el||el.hidden||!el.getClientRects().length)return null;const r=el.getBoundingClientRect();return {left:(r.left-rect.left)*sx,right:(r.right-rect.left)*sx,top:(r.top-rect.top)*sy,bottom:(r.bottom-rect.top)*sy};};
 const info=bounds(host.querySelector('.reflex-info')),button=bounds(host.querySelector('#reflex-press')),clock=bounds(document.querySelector('.kp-game-clock:not([hidden])'));
 return hallViewport({width,height,kind,phase:host.dataset.phase,panel:bounds(host),infoBottom:info?.bottom??0,buttonTop:button?.top??null,clockBottom:clock?.bottom??0});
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
   const x=(i%columns-(n-1)/2)*(mobile?(kind==='reflex'?4.4:3.55):3.85);
   const start=mobile&&kind==='reflex'?(slots.length>4?-3.8:-1.6):-.65;
   group.position.set(x,0,start+row*(mobile?2.85:3.75));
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
 const {top,bottom,left,right}=measuredHallViewport(renderer,host,kind,w,h);
 const key=[w,h,Math.round(top),Math.round(bottom),Math.round(left),Math.round(right)].join(':');if(key!==lastKey){cached=fitPortraitFrame(points,{width:w,height:h,top,bottom,left,right});Object.assign(portrait,cached);portrait.updateProjectionMatrix();lastKey=key;}
 return portrait;
 }
 return {frame};
}
