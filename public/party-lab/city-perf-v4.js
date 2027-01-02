(()=>{
 if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||!new URLSearchParams(location.search).has('perf4'))return;
 const frames=new Float32Array(1800),panel=document.createElement('details'),label=document.createElement('summary'),data=document.createElement('pre'),save=document.createElement('button');
 let cursor=0,last=0,next=0,tasks=0,blocked=0;
 panel.style.cssText='position:fixed;top:6px;left:6px;z-index:99999;background:#121528e8;color:white;padding:8px;max-height:60vh;max-width:90vw;overflow:auto;font:12px monospace';
 save.textContent='JSON indir';panel.append(label,save,data);document.body.append(panel);
 if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>{
  for(const e of list.getEntries()){tasks++;blocked+=Math.max(0,e.duration-50);}
 }).observe({type:'longtask',buffered:true});
 function report(){
  const a=frames.slice(0,Math.min(cursor,frames.length)).sort(),n=a.length;
  const q=f=>a[Math.ceil(n*f)-1],fps=f=>{const k=Math.ceil(n*f);return k?1000*k/a.slice(-k).reduce((s,x)=>s+x,0):0};
  const s=window.KEKIPCity30Pilot?.stats,r=s?.renderer,resources=performance.getEntriesByType('resource');
  return {fps:fps(1),low1:fps(.01),low01:fps(.001),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),samples:n,tasks,blocked,
   heap:performance.memory?.usedJSHeapSize,canvases:document.querySelectorAll('canvas').length,dpr:devicePixelRatio,quality:s?.quality,
   startup:Object.fromEntries(performance.getEntriesByType('mark').filter(e=>e.name.startsWith('kekip-city:')).map(e=>[e.name,e.startTime])),
   requests:resources.length,transfer:resources.reduce((sum,r)=>sum+r.transferSize,0),network:window.CityOnline?.metrics,
   modelCache:s?.modelCache,renderer:r&&Object.fromEntries(Object.entries(r).filter(([k,v])=>typeof v==='number'||['localPreparationStages','localModelTiming'].includes(k)))};
 }
 window.cityPerfReport=report;
 save.onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));
  a.download='city-v4.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 document.addEventListener('visibilitychange',()=>{last=0});
 function sample(t){
  if(last&&t>last)frames[cursor++%frames.length]=t-last;
  last=t;
  if(t>next&&cursor){
   next=t+1000;
   const r=report();
   label.textContent=r.fps.toFixed(1)+' RAF/s · P95 '+Math.round(r.p95)+' ms';
   if(panel.open)data.textContent=JSON.stringify(r,null,2);
  }
  requestAnimationFrame(sample);
 }
 requestAnimationFrame(sample);
})();
