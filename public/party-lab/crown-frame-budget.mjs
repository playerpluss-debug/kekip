// Keep at most one uncompleted board frame on the GPU. Never block the event
// loop waiting for a frame; socket callbacks and DOM input can still run.
export function frameBudget(gl){
 let sync=null,submittedAt=0,enabled=typeof gl?.fenceSync==='function';
 function release(){
  if(sync!==null){gl.deleteSync(sync);sync=null}
 }
 function ready(t){
  if(gl?.isContextLost?.()){sync=null;return false;}
  if(!enabled||sync===null)return true;
  const result=gl.clientWaitSync(sync,0,0);
  if(result===gl.TIMEOUT_EXPIRED&&t-submittedAt<1000)return false;
  release();
  if(result===gl.WAIT_FAILED)enabled=false;
  return true;
 }
 function submit(t){
  if(!enabled||sync!==null||gl.isContextLost())return;
  submittedAt=t;sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(sync===null)enabled=false;
  else gl.flush();
 }
 return {ready,submit,dispose:release};
}

export function adaptiveScale(state,delta,cap){
 if(!Number.isFinite(delta)||delta<=0||delta>250)return {...state,slow:0,fast:0};
 // A very slow GPU cannot deliver 24 frames promptly. After three extreme
 // samples lower only the 3D buffer, leaving the DOM and input in CSS pixels.
 if(delta>=140 && state.slow>=2 && state.scale>Math.min(.5,cap))
  return {scale:Math.max(Math.min(.5,cap),Math.round(state.scale*.75*1000)/1000),slow:0,fast:0};
 const slow=delta>45?state.slow+1:Math.max(0,state.slow-1),fast=delta<23?state.fast+1:0;
 if(slow>=24&&state.scale>Math.min(.75,cap))return {scale:Math.max(Math.min(.75,cap),Math.round((state.scale-.125)*1000)/1000),slow:0,fast:0};
 if(fast>=300&&state.scale<cap)return {scale:Math.min(cap,state.scale+.125),slow:0,fast:0};
 return {scale:state.scale,slow,fast};
}

// Re-evaluate the automatic cap when a phone rotates or a desktop changes
// viewport. Puzzle halls can use spare resolution; manual quality remains explicit.
export function qualityPixelCap(width,height,dpr,{quality='auto',live=true,puzzle=false}={}){
 const compact=live&&(width<=650||width/Math.max(1,height)<=17/20);
 const limit=quality==='eco'?.85:quality==='high'?2:compact&&!puzzle?1:1.5;
 const pixels=width*height;
 const memory=globalThis.navigator?.deviceMemory??8,cores=globalThis.navigator?.hardwareConcurrency??8;
 const budget=memory<=4||cores<=4?4200000:8500000;
 const ceiling=quality==='auto'&&pixels>0?Math.max(.68,Math.sqrt(budget/pixels)):Infinity;
 return Math.min(ceiling,Number.isFinite(dpr)&&dpr>0?dpr:1,limit);
}

// Bounded, local-only diagnostic samples. Separate board/hall windows so a
// transition cannot disguise one scene's cost with another's.
export function frameMonitor(){
 let scene=null,start=null,last=null,frames=0,skips=0,cpu=0,intervals=[];
 function reset(){scene=null;start=last=null;frames=skips=cpu=0;intervals=[];}
 function record(t,cpuMs,key){
  if(key!==scene){reset();scene=key;}
  if(start===null)start=t;
  if(last!==null&&t>last){intervals.push(t-last);if(intervals.length>240)intervals.shift();}
  last=t;frames++;cpu+=Math.max(0,cpuMs);
  if(t-start<1000)return null;
  const sorted=intervals.slice().sort((a,b)=>a-b),p95=sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]??0;
  const sample={scene:key,fps:Math.round(Math.max(0,frames-1)*1000/Math.max(1,t-start)),gpuWaitSkips:skips,meanCpuMs:Math.round(cpu/frames*10)/10,p95FrameMs:Math.round(p95*10)/10};
  start=t;frames=1;cpu=cpuMs;skips=0;intervals=[];
  return sample;
 }
 return {record,skip(){skips++},reset};
}

// Full quality is handled by the renderer; automatic board shadows stay
// responsive while moving, but quiet turns need not rerender every shadow pass.
export function shadowRefresh(last,t,moving,dirty=false){
 return last===null||dirty||t<last||t-last>=(moving?33:80);
}
