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
