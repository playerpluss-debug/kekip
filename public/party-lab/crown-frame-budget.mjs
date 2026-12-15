// Keep at most one uncompleted board frame on the GPU. Never block the event
// loop waiting for a frame; socket callbacks and DOM input can still run.
export function frameBudget(gl){
 let sync=null,submittedAt=0,enabled=typeof gl?.fenceSync==='function';
 function release(){
  if(sync!==null){gl.deleteSync(sync);sync=null}
 }
 function ready(t){
  if(!enabled||sync===null)return true;
  if(gl.isContextLost()){sync=null;return false}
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

export function adaptiveScale(state,delta,cap,mobile=false){
 if(!Number.isFinite(delta)||delta<=0||delta>250)return {...state,slow:0,fast:0};
 const slow=delta>45?state.slow+1:Math.max(0,state.slow-1),fast=delta<23?state.fast+1:0;
 if(slow>=24&&state.scale>Math.min(.75,cap))return {scale:Math.max(Math.min(.75,cap),Math.round((state.scale-.125)*1000)/1000),slow:0,fast:0};
 if(fast>=300&&state.scale<cap)return {scale:Math.min(cap,state.scale+.125),slow:0,fast:0};
 return {scale:state.scale,slow,fast};
}
