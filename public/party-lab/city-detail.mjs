// A single worker per renderer. Transfer only copies, leaving poses,
// morph attributes, attachments and full resolution geometry intact.
export function cityDetail(stats){
 let worker,serial=0,closed=false;
 const jobs=new Map(),queue=[];
 let busy=false;
 function stop(){
  worker?.terminate();worker=null;closed=true;
  for(const finish of jobs.values())finish({});
  jobs.clear();queue.splice(0).forEach(job=>job.resolve([]));
 }
 function run(g){
  return new Promise(resolve=>{
   const id=++serial,positions=g.attributes.position.array.slice(),indices=new Uint32Array(g.index.array);
   const timer=setTimeout(stop,4000);
   jobs.set(id,({result,hit})=>{
    clearTimeout(timer);jobs.delete(id);
    if(hit)stats.detailHits=(stats.detailHits||0)+1;
    resolve(result?{g,result,index:g.index,full:g.index.array.slice(),small:false}:null);
   });
   try{worker.postMessage({id,positions,indices},[positions.buffer,indices.buffer]);}catch{stop();}
  });
 }
 async function pump(){
  if(busy)return;
  busy=true;
  try{
   while(queue.length){
    const {meshes,signal,resolve}=queue.shift(),rows=[];
    for(const g of meshes){
     if(closed||signal.aborted)break;
     const row=await run(g);
     if(row)rows.push(row);
    }
    resolve(rows);
   }
  }finally{busy=false;}
 }
 function prepare(root,signal,local){
  if(closed||typeof Worker==='undefined')return [];
  if(!worker)try{
   worker=new Worker(new URL('./city-detail-worker.mjs?v=1',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>jobs.get(data.id)?.(data);
   worker.onerror=stop;
  }catch{stop();return [];}
  const meshes=new Set();
  root.traverseVisible(o=>{
   const g=o.geometry,p=g?.attributes?.position;
   if(o.isMesh&&g.index?.count>=24000&&!g.groups.length&&!g.drawRange.start&&!Number.isFinite(g.drawRange.count)&&
      p?.itemSize===3&&p.array instanceof Float32Array&&!p.isInterleavedBufferAttribute)meshes.add(g);
  });
  return new Promise(resolve=>{queue[local?'unshift':'push']({meshes,signal,resolve});pump();});
 }
 function select(rows,small){
  for(const r of rows||[]){
   if(r.small===small||r.g.index!==r.index)continue;
   r.small=small;
   r.index.array.set(small?r.result:r.full);
   r.index.needsUpdate=true;
   r.g.setDrawRange(0,small?r.result.length:Infinity);
  }
 }
 return {prepare,select,stop};
}
